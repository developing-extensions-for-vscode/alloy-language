/**
 * O 'dataforge seguranca' sublinhado no editor.
 *
 * A varredura é a da CLI. Aqui só se desenha: segredo escrito no código e
 * padrão arriscado viram aviso no painel Problemas, com a dica e a opção
 * de silenciar a regra naquela linha.
 */

import * as path from 'path';
import * as vscode from 'vscode';

import { exigirExecutavel, json } from './dataforge';
import { exigirRaiz } from './tarefas';

interface Achado {
  regra: string;
  gravidade: string;
  linha: number;
  coluna: number;
  arquivo: string;
  mensagem: string;
  dica: string;
}

const FONTE = 'DataForge segurança';
let colecao: vscode.DiagnosticCollection;

function desenhar(achados: Achado[], raiz: string): number {
  const porArquivo = new Map<string, vscode.Diagnostic[]>();
  const vistos = new Set<string>();
  for (const a of achados) {
    const arquivo = path.resolve(raiz, a.arquivo);
    // Duas regras de segredo costumam casar com a mesma chave: um aviso basta.
    const chave = `${arquivo}:${a.linha}:${a.coluna}:${a.regra}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const linha = Math.max(0, a.linha - 1);
    const coluna = Math.max(0, a.coluna - 1);
    const d = new vscode.Diagnostic(
      new vscode.Range(linha, coluna, linha, 1000),
      `${a.mensagem}\n${a.dica}`,
      a.gravidade === 'alto'
        ? vscode.DiagnosticSeverity.Warning
        : vscode.DiagnosticSeverity.Information,
    );
    d.source = FONTE;
    d.code = a.regra;
    porArquivo.set(arquivo, [...(porArquivo.get(arquivo) ?? []), d]);
  }
  for (const [arquivo, lista] of porArquivo) colecao.set(vscode.Uri.file(arquivo), lista);
  return vistos.size;
}

async function varrer(alvo: string, raiz: string): Promise<Achado[] | null> {
  const r = await json<{ achados?: Achado[] }>(['seguranca', alvo, '--json'], raiz);
  return r ? r.achados ?? [] : null;
}

async function varrerDocumento(d: vscode.TextDocument): Promise<number | null> {
  const achados = await varrer(d.uri.fsPath, path.dirname(d.uri.fsPath));
  if (!achados) return null;
  colecao.delete(d.uri);
  return desenhar(achados, path.dirname(d.uri.fsPath));
}

function contar(n: number | null, onde: string): void {
  if (n === null) {
    vscode.window.showWarningMessage('DataForge: a varredura de segurança não respondeu.');
  } else if (n === 0) {
    vscode.window.showInformationMessage(`DataForge: nada arriscado ${onde}.`);
  } else {
    vscode.window.showWarningMessage(`DataForge: ${n} ponto(s) de atenção ${onde}.`);
    void vscode.commands.executeCommand('workbench.actions.view.problems');
  }
}

export async function segurancaDoArquivo(): Promise<void> {
  const d = vscode.window.activeTextEditor?.document;
  if (!d || d.uri.scheme !== 'file') {
    vscode.window.showWarningMessage('DataForge: abra um arquivo primeiro.');
    return;
  }
  if (!(await exigirExecutavel())) return;
  if (d.isDirty) await d.save();
  contar(await varrerDocumento(d), 'neste arquivo');
}

export async function segurancaDoProjeto(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz || !(await exigirExecutavel())) return;
  await vscode.workspace.saveAll(false);
  const achados = await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Window, title: 'DataForge: procurando segredos e riscos' },
    () => varrer('.', raiz));
  colecao.clear();
  contar(achados && desenhar(achados, raiz), 'no projeto');
}

export function registrar(contexto: vscode.ExtensionContext): void {
  colecao = vscode.languages.createDiagnosticCollection('dataforge-seguranca');
  contexto.subscriptions.push(
    colecao,
    vscode.workspace.onDidSaveTextDocument((d) => {
      const ligado = vscode.workspace.getConfiguration('dataforge')
        .get<boolean>('seguranca.aoSalvar', true);
      if (ligado && d.languageId === 'dataforge') void varrerDocumento(d);
    }),
    vscode.workspace.onDidCloseTextDocument((d) => colecao.delete(d.uri)),
    vscode.languages.registerCodeActionsProvider({ language: 'dataforge' }, {
      provideCodeActions(documento, _faixa, contextoDaAcao) {
        return contextoDaAcao.diagnostics
          .filter((d) => d.source === FONTE)
          .map((d) => {
            const acao = new vscode.CodeAction(
              `Silenciar '${d.code}' nesta linha`, vscode.CodeActionKind.QuickFix);
            acao.diagnostics = [d];
            acao.edit = new vscode.WorkspaceEdit();
            acao.edit.insert(documento.uri,
              documento.lineAt(d.range.start.line).range.end,
              `    // df: permitir ${d.code}`);
            return acao;
          });
      },
    }, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
  );
}
