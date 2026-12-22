/**
 * O que a CLI sabia fazer e o editor ainda não mostrava.
 *
 * Mesma regra do resto: nada é calculado aqui. Comando que só responde
 * abre um documento ao lado; o que conversa ou demora vai para uma tarefa
 * no terminal; o que publica pergunta antes.
 */

import { execFile } from 'child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';

import { documentoAtual, mostrar, salvarSePreciso } from './comandos';
import { exigirExecutavel, json, raizDe, rodar } from './dataforge';
import { executar, exigirRaiz } from './tarefas';

interface Opcao extends vscode.QuickPickItem { fazer: () => unknown }

async function escolher(titulo: string, opcoes: Opcao[]): Promise<void> {
  const o = await vscode.window.showQuickPick(opcoes, { title: titulo, matchOnDescription: true });
  await o?.fazer();
}

async function perguntar(
  prompt: string, placeHolder: string, regra: RegExp, recusa: string, value = '',
): Promise<string | undefined> {
  const r = await vscode.window.showInputBox({
    prompt, placeHolder, value,
    validateInput: (v) => (regra.test(v.trim()) ? undefined : recusa),
  });
  return r?.trim();
}

async function confirmar(pergunta: string, detalhe: string, botao: string): Promise<boolean> {
  return (await vscode.window.showWarningMessage(
    pergunta, { modal: true, detail: detalhe }, botao)) === botao;
}

// ── entender o código ──────────────────────────────────────

export async function metricasOop(): Promise<void> {
  const raiz = exigirRaiz();
  if (raiz) await mostrar(['oop', '.', '--no-color'], 'métricas de objetos', 'plaintext', raiz);
}

export async function diagramaDeClasses(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['oop', doc.fileName, '--diagrama'], 'diagrama de classes', 'markdown', raizDe(doc),
    (t) => `# Classes de ${path.basename(doc.fileName)}\n\n\`\`\`mermaid\n${t}\n\`\`\`\n`);
}

export async function ondeRoda(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['alvo', doc.fileName, '--no-color'], 'onde este programa roda');
}

export async function porDentro(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  const fase = (nome: string, detalhe: string): Opcao => ({
    label: nome, description: detalhe,
    fazer: () => mostrar(['ir', doc.fileName, `--fase=${nome}`, '--no-color'], nome),
  });
  await escolher('Ver o caminho do código', [
    { label: 'percurso', description: 'todas as fases, com o tempo de cada uma',
      fazer: () => mostrar(['percurso', doc.fileName, '--no-color'], 'percurso') },
    fase('hir', 'a árvore depois do açúcar'),
    fase('mir', 'o grafo de fluxo: blocos e laços'),
    fase('analises', 'alcance, constantes e nome não definido'),
    fase('ssa', 'uma definição por nome'),
    fase('otimizado', 'o que dá para tirar'),
    fase('lir', 'o que compilou e o que recuou'),
  ]);
}

function git(args: string[], cwd: string): Promise<string | null> {
  return new Promise((ok) => execFile('git', args,
    { cwd, maxBuffer: 12 * 1024 * 1024, timeout: 10000 },
    (falha, saida) => ok(falha ? null : saida)));
}

/** Compara o arquivo com o último commit e diz se a mudança quebra quem usa. */
export async function mudancaQuebra(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  const pasta = path.dirname(doc.fileName);
  const antes = await git(['show', `HEAD:./${path.basename(doc.fileName)}`], pasta);
  if (antes === null) {
    vscode.window.showWarningMessage('DataForge: este arquivo ainda não está em nenhum commit.');
    return;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dataforge-'));
  try {
    const velho = path.join(tmp, path.basename(doc.fileName));
    fs.writeFileSync(velho, antes);
    await mostrar(['abi', velho, doc.fileName, '--no-color'], 'quebra quem usa?', 'plaintext', pasta);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

export async function grafoDeImports(): Promise<void> {
  const raiz = exigirRaiz();
  if (raiz) await mostrar(['deps', '.', '--no-color'], 'quem adota quem', 'plaintext', raiz);
}

export async function pacotesDaArvore(): Promise<void> {
  const raiz = exigirRaiz();
  if (raiz) await mostrar(['workspace', '.', '--no-color'], 'pacotes e conflitos', 'plaintext', raiz);
}

interface Producao { nome: string; grupo: string; ebnf: string; exemplo: string; nota: string }

export async function consultarGramatica(): Promise<void> {
  const exe = await exigirExecutavel();
  if (!exe) return;
  let regras: Producao[] = [];
  try {
    const { saida } = await rodar(exe, ['gramatica', '--json']);
    regras = JSON.parse(saida.slice(saida.indexOf('['), saida.lastIndexOf(']') + 1));
  } catch {
    vscode.window.showWarningMessage('DataForge: a gramática não respondeu nesta versão.');
    return;
  }
  const e = await vscode.window.showQuickPick(
    regras.map((r) => ({ label: r.nome, description: r.grupo, detail: r.exemplo.split('\n')[0], r })),
    { title: 'Como se escreve?', matchOnDescription: true, matchOnDetail: true });
  if (!e) return;
  const doc = await vscode.workspace.openTextDocument({
    language: 'markdown',
    content: `# ${e.r.nome}\n\n${e.r.nota}\n\n\`\`\`dataforge\n${e.r.exemplo}\n\`\`\`\n\n\`\`\`ebnf\n${e.r.ebnf}\n\`\`\`\n`,
  });
  await vscode.window.showTextDocument(doc, { viewColumn: vscode.ViewColumn.Beside, preview: true });
}

// ── rodar ──────────────────────────────────────────────────

/** Roda só o trecho selecionado, com os 'adopt' do arquivo. */
export async function rodarSelecao(): Promise<void> {
  const doc = documentoAtual();
  const editor = vscode.window.activeTextEditor;
  if (!doc || !editor) return;
  if (editor.selection.isEmpty) {
    vscode.window.showInformationMessage('DataForge: selecione o trecho que quer rodar.');
    return;
  }
  const exe = await exigirExecutavel();
  if (!exe) return;
  // A primeira linha pode ter sido selecionada pela metade: usa linhas inteiras.
  const inteiras = new vscode.Range(editor.selection.start.line, 0,
    editor.selection.end.line,
    editor.selection.end.character === 0 ? 0 : doc.lineAt(editor.selection.end.line).text.length);
  const linhas = doc.getText(inteiras).split(/\r?\n/);
  const recuo = Math.min(...linhas.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
  const trecho = linhas.map((l) => l.slice(recuo)).join('\n');
  const adopts = doc.getText().split(/\r?\n/).filter((l) => /^(adopt|bridge)\b/.test(l) && !trecho.includes(l));

  // Na mesma pasta, para que 'adopt vizinho' continue achando o vizinho.
  const tmp = path.join(path.dirname(doc.fileName), `.df-trecho-${process.pid}-${Date.now()}.df`);
  try {
    fs.writeFileSync(tmp, `${adopts.join('\n')}\n${trecho}\n`);
    await mostrar(['run', tmp, '--no-color'], 'trecho', 'plaintext', path.dirname(doc.fileName),
      (t) => t.split(tmp).join('trecho.df').split(path.basename(tmp)).join('trecho.df'));
  } finally {
    fs.rmSync(tmp, { force: true });
  }
}

export async function testarProjeto(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz) return;
  const opcao = (label: string, description: string, args: string[]): Opcao => ({
    label, description, fazer: () => executar('testes', ['test', ...args], raiz) });
  await escolher('Testes do projeto', [
    opcao('Todos', 'dataforge test', []),
    opcao('Em paralelo', 'usa os núcleos da máquina', ['--paralelo']),
    opcao('Só os que falharam', 'da última vez', ['--falhas']),
    opcao('Os mais lentos', 'os 10 que mais demoram', ['--lentos=10']),
    opcao('Com cobertura', 'e as linhas descobertas', ['--cobertura', '--linhas']),
    opcao('Relatório para o CI', 'grava relatorio.xml', ['--junit=relatorio.xml']),
  ]);
}

// ── Telegram ───────────────────────────────────────────────

export async function telegram(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz) return;
  const t = (label: string, description: string, args: string[]): Opcao => ({
    label, description, fazer: () => executar('telegram', ['telegram', ...args], raiz) });
  await escolher('Bot de Telegram', [
    { label: 'Novo bot…', description: 'cria o projeto', fazer: async () => {
      const nome = await perguntar('Nome do projeto', 'meubot', /^[a-z][a-z0-9_-]*$/,
        'minúsculas, números, - e _; começando por letra');
      if (nome) await executar('telegram', ['telegram', 'new', nome], raiz);
    } },
    t('Conversar aqui', 'simula no terminal, sem token (1.2.0)', ['simular']),
    t('Rodar', 'long polling; lê TELEGRAM_TOKEN do ambiente', ['run']),
    t('Por que não responde?', 'pergunta ao próprio Telegram', ['doctor']),
    { label: 'Registrar o webhook…', description: 'o endereço público do bot', fazer: async () => {
      const url = await perguntar('Endereço do webhook', 'https://meusite.com/bot',
        /^https:\/\/\S+$/, 'precisa começar com https://');
      if (url) await executar('telegram', ['telegram', 'webhook', url], raiz);
    } },
    t('Desligar o webhook', 'volta ao long polling', ['off']),
  ]);
}

// ── versões e pacotes ──────────────────────────────────────

const VERSAO = /^\d+\.\d+(\.\d+)?$/;

export async function versoes(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz) return;
  const v = await json<{ rodando: string; exigido: string }>(['versions', '--json'], raiz);
  await escolher(v ? `DataForge ${v.rodando}${v.exigido ? `, o projeto pede ${v.exigido}` : ''}` : 'Versões', [
    { label: 'Ver as instaladas', fazer: () => mostrar(['versions', '--no-color'], 'versões', 'plaintext', raiz) },
    { label: 'Atualizar a linguagem', description: 'do jeito que ela foi instalada',
      fazer: () => executar('atualizar', ['atualizar'], raiz) },
    { label: 'Instalar outra ao lado…', description: 'não mexe na atual', fazer: async () => {
      const n = await perguntar('Qual versão? Vazio pega a mais nova', '1.2.0', /^$|^\d+\.\d+(\.\d+)?$/, 'algo como 1.2.0');
      if (n !== undefined) await executar('upgrade', n ? ['upgrade', n] : ['upgrade'], raiz);
    } },
    { label: 'Fixar neste projeto…', description: 'grava no forge.toml', fazer: async () => {
      const n = await perguntar('Versão que este projeto exige', '1.2.0', VERSAO, 'algo como 1.2.0');
      if (n) await executar('use', ['use', n], raiz);
    } },
  ]);
}

export async function publicarPacote(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz) return;
  const r = (label: string, description: string, args: string[]): Opcao => ({
    label, description, fazer: () => executar(args[0], args, raiz) });
  await escolher('Publicar um pacote', [
    r('Empacotar', 'gera o arquivo, sem enviar nada', ['pack']),
    r('Criar a chave de assinatura', 'fica só nesta máquina', ['chave', 'criar']),
    r('Ver a chave pública', 'para quem confere', ['chave', 'mostrar']),
    r('Entrar no registro', 'o terminal pede o token', ['login']),
    r('Quem sou eu', 'de quem é o token guardado', ['whoami']),
    { label: 'Publicar numa pasta…', description: 'registro interno', fazer: async () => {
      const p = await vscode.window.showOpenDialog({ canSelectFolders: true, canSelectFiles: false, openLabel: 'Publicar aqui' });
      if (p?.length) await executar('publish', ['publish', `--registry=${p[0].fsPath}`], raiz);
    } },
    { label: 'Publicar para a comunidade', description: 'usa o gh e entra na fila de revisão', fazer: async () => {
      if (await confirmar('Publicar para a comunidade?',
        'O pacote fica público num release do seu GitHub e entra na fila de revisão.', 'Publicar')) {
        await executar('publish', ['publish', '--remoto', '--github'], raiz);
      }
    } },
    { label: 'Retirar uma versão…', description: 'continua valendo para quem já fixou (1.2.0)', fazer: async () => {
      const alvo = await perguntar('Pacote e versão', 'tabela@1.2.0', /^[a-z][\w-]*@\d+\.\d+\.\d+$/, 'no formato pacote@1.2.0');
      if (!alvo) return;
      const motivo = await perguntar('Motivo, mostrado a quem usa', 'perde linha com aspas', /\S{3,}/, 'escreva o motivo');
      if (motivo && await confirmar(`Retirar ${alvo}?`, `Motivo: ${motivo}`, 'Retirar')) {
        await executar('yank', ['yank', alvo, `--motivo=${motivo}`], raiz);
      }
    } },
  ]);
}

export async function porQuePacote(): Promise<void> {
  const raiz = exigirRaiz();
  if (!raiz) return;
  const nome = await perguntar('Por que este pacote está instalado?', 'tabela', /^[a-z][\w-]*$/, 'o nome do pacote');
  if (nome) await mostrar(['why', nome, '--no-color'], `por que '${nome}'`, 'plaintext', raiz);
}

export async function empacotarPrograma(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await executar('empacotar', ['empacotar', doc.fileName], raizDe(doc));
}

/** Um menu com o que chegou nesta versão. */
export async function novidades(): Promise<void> {
  const c = (label: string, description: string, comando: string): Opcao => ({
    label, description, fazer: () => vscode.commands.executeCommand(comando) });
  await escolher('Novidades da 1.2.0', [
    c('Adotar um módulo…', 'procure pelo que ele faz', 'dataforge.adotarModulo'),
    c('Rodar a seleção', 'só o trecho, com os adopt do arquivo', 'dataforge.rodarSelecao'),
    c('Segurança do projeto', 'segredos e padrões arriscados', 'dataforge.segurancaProjeto'),
    c('Esta mudança quebra quem usa?', 'compara com o último commit', 'dataforge.mudancaQuebra'),
    c('Testes do projeto…', 'paralelo, falhas, lentos, cobertura', 'dataforge.testarProjeto'),
    c('Métricas de objetos', 'cheiros de SOLID', 'dataforge.oop'),
    c('Bot de Telegram…', 'criar, simular, rodar', 'dataforge.telegram'),
    c('Como se escreve?', 'a gramática, com exemplos', 'dataforge.gramatica'),
  ]);
}
