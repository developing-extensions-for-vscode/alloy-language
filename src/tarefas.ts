/**
 * Tarefas do VS Code e a execução no terminal sem passar pelo shell.
 *
 * O manifesto declarava o tipo de tarefa 'dataforge' desde a primeira
 * versão, e nada o resolvia: quem escrevia um tasks.json recebia "não há
 * provedor". Aqui ele passa a existir, e lê os [scripts] do forge.toml.
 *
 * 'ProcessExecution', e não 'sendText': os argumentos vão direto para o
 * processo, então espaço, aspas e acento no caminho não quebram nada.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

import { ambienteExtra, exigirExecutavel, projetoDe } from './dataforge';

const TIPO = 'dataforge';

/** A pasta do forge.toml mais próximo do arquivo aberto, ou a do espaço. */
export function raizDoTrabalho(): string | undefined {
  const doc = vscode.window.activeTextEditor?.document;
  if (doc?.uri.scheme === 'file') {
    return projetoDe(doc.uri.fsPath)
      ?? vscode.workspace.getWorkspaceFolder(doc.uri)?.uri.fsPath
      ?? path.dirname(doc.uri.fsPath);
  }
  return vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
}

export function exigirRaiz(): string | undefined {
  const raiz = raizDoTrabalho();
  if (!raiz) {
    vscode.window.showWarningMessage('DataForge: abra a pasta do projeto primeiro.');
  }
  return raiz;
}

/** Separa "run src/main.df --porta 80" respeitando aspas. */
export function separar(linha: string): string[] {
  const partes = linha.match(/"[^"]*"|'[^']*'|\S+/g) ?? [];
  const limpas = partes.map((p) => p.replace(/^(['"])(.*)\1$/, '$2'));
  return limpas[0] === 'dataforge' ? limpas.slice(1) : limpas;
}

/** Os [scripts] do forge.toml. Só a forma nome = "comando", que é a única. */
export function lerScripts(raiz: string): { nome: string; comando: string }[] {
  let texto: string;
  try {
    texto = fs.readFileSync(path.join(raiz, 'forge.toml'), 'utf8');
  } catch {
    return [];
  }
  const achados: { nome: string; comando: string }[] = [];
  let dentro = false;
  for (const linha of texto.split(/\r?\n/)) {
    const secao = /^\s*\[([^\]]+)\]/.exec(linha);
    if (secao) {
      dentro = secao[1].trim() === 'scripts';
      continue;
    }
    const par = dentro && /^\s*["']?([\w-]+)["']?\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(linha);
    if (par) achados.push({ nome: par[1], comando: par[2].replace(/\\"/g, '"') });
  }
  return achados;
}

function montar(
  exe: string,
  nome: string,
  args: string[],
  cwd: string | undefined,
  definicao: vscode.TaskDefinition,
): vscode.Task {
  const tarefa = new vscode.Task(
    definicao,
    vscode.TaskScope.Workspace,
    nome,
    'DataForge',
    new vscode.ProcessExecution(exe, args, { cwd, env: ambienteExtra() }),
    '$dataforge',
  );
  if (args[0] === 'test' || args[0] === 'crucible') tarefa.group = vscode.TaskGroup.Test;
  if (args[0] === 'check') tarefa.group = vscode.TaskGroup.Build;
  return tarefa;
}

/** Roda um comando da CLI num terminal de tarefa. */
export async function executar(
  nome: string,
  args: string[],
  cwd = raizDoTrabalho(),
): Promise<void> {
  const exe = await exigirExecutavel();
  if (!exe) return;
  await vscode.workspace.saveAll(false);
  const tarefa = montar(exe, nome, args, cwd, { type: TIPO, comando: args[0] });
  tarefa.presentationOptions = { clear: false, showReuseMessage: false };
  await vscode.tasks.executeTask(tarefa);
}

const FIXAS: [string, string[]][] = [
  ['conferir o projeto', ['check', '.']],
  ['testes', ['test']],
  ['testes em paralelo', ['test', '--paralelo']],
  ['formatação', ['fmt', '.', '--check']],
  ['segurança', ['seguranca', '.']],
];

export function registrar(contexto: vscode.ExtensionContext): void {
  contexto.subscriptions.push(
    vscode.tasks.registerTaskProvider(TIPO, {
      async provideTasks() {
        const raiz = raizDoTrabalho();
        if (!raiz || !fs.existsSync(path.join(raiz, 'forge.toml'))) return [];
        const exe = await exigirExecutavel();
        if (!exe) return [];
        const scripts = lerScripts(raiz).map((s) =>
          montar(exe, s.nome, separar(s.comando), raiz, { type: TIPO, comando: `script:${s.nome}` }));
        const fixas = FIXAS.map(([nome, args]) =>
          montar(exe, nome, args, raiz, { type: TIPO, comando: args[0], argumentos: args.slice(1) }));
        return [...scripts, ...fixas];
      },
      async resolveTask(tarefa) {
        const d = tarefa.definition as vscode.TaskDefinition & {
          comando?: string; arquivo?: string; argumentos?: string[];
        };
        const exe = d.comando ? await exigirExecutavel() : null;
        if (!exe || !d.comando) return undefined;
        const raiz = raizDoTrabalho();
        let args: string[];
        if (d.comando.startsWith('script:')) {
          const s = raiz && lerScripts(raiz).find((x) => `script:${x.nome}` === d.comando);
          if (!s) return undefined;
          args = separar(s.comando);
        } else {
          args = [d.comando, ...(d.argumentos ?? []), ...(d.arquivo ? [d.arquivo] : [])];
        }
        // A definição volta IGUAL: o VS Code compara para saber que é a mesma.
        return montar(exe, tarefa.name, args, raiz, tarefa.definition);
      },
    }),
  );
}

/** Escolher e rodar um script do forge.toml. */
export async function rodarScript(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz) return;
  const scripts = lerScripts(raiz);
  if (!scripts.length) {
    vscode.window.showInformationMessage('DataForge: o forge.toml daqui não tem [scripts].');
    return;
  }
  const escolha = await vscode.window.showQuickPick(
    scripts.map((s) => ({ label: s.nome, description: s.comando, s })),
    { title: 'Scripts do forge.toml' });
  if (escolha) await executar(escolha.s.nome, separar(escolha.s.comando), raiz);
}
