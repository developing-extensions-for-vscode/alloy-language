/**
 * Os comandos que faltavam entre a CLI e o editor.
 *
 * A CLI tem 40 comandos; a extensão expunha 20. Os que faltavam não
 * eram menos úteis — eram os que ninguém descobre, porque descobrir um
 * comando de CLI exige ler `--help`, e ler `--help` exige já suspeitar
 * que ele existe.
 *
 * Nem todos entram: `lsp` é iniciado pela própria extensão, e `help`
 * não faz sentido numa paleta que já lista tudo.
 */

import * as vscode from 'vscode';

import { exigirExecutavel, raizDe, rodar } from './dataforge';
import { rodarNoTerminal } from './executar';
import { executar, exigirRaiz } from './tarefas';

/** Roda e mostra a saída num documento novo, sem sujar o terminal. */
export async function mostrar(
  args: string[],
  titulo: string,
  linguagem = 'plaintext',
  cwd?: string,
  ajustar: (texto: string) => string = (t) => t,
): Promise<void> {
  const binario = await exigirExecutavel();
  if (!binario) return;

  await vscode.window.withProgress(
    { location: vscode.ProgressLocation.Window, title: `DataForge: ${titulo}` },
    async () => {
      const r = await rodar(binario, args, 30000, cwd);
      const texto = ajustar((r.saida || r.erro || '(sem saída)')
        .replace(/\x1b\[[0-9;]*m/g, '').trimEnd());
      // Quem tem a linguagem mais antiga que a extensão não pode receber
      // um "não é um comando" como se fosse o resultado.
      if (/n[aã]o [eé] um comando do DataForge/i.test(texto)) {
        const atualizar = await vscode.window.showWarningMessage(
          `O DataForge instalado ainda não tem '${args[0]}'.`, 'Atualizar');
        if (atualizar) await executar('atualizar', ['atualizar']);
        return;
      }
      const doc = await vscode.workspace.openTextDocument({
        content: texto,
        language: linguagem,
      });
      // 'Beside' e não 'Active': o que se olha é a saída COM o código
      // do lado, e substituir o arquivo obrigaria a voltar.
      await vscode.window.showTextDocument(doc, {
        viewColumn: vscode.ViewColumn.Beside,
        preview: true,
      });
    },
  );
}

export function documentoAtual(): vscode.TextDocument | undefined {
  const doc = vscode.window.activeTextEditor?.document;
  if (!doc || doc.languageId !== 'dataforge') {
    vscode.window.showWarningMessage('DataForge: abra um arquivo .df primeiro.');
    return undefined;
  }
  return doc;
}

export async function salvarSePreciso(doc: vscode.TextDocument): Promise<void> {
  // A CLI lê do DISCO. Sem salvar, ela analisaria a versão anterior — e
  // o resultado apontaria para linhas que já mudaram.
  if (doc.isDirty) await doc.save();
}

// ── inspecionar o arquivo ──────────────────────────────────

export async function verTokens(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['tokens', doc.fileName], 'tokens');
}

export async function verAst(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['ast', doc.fileName], 'árvore sintática');
}

export async function verEstatisticas(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['stats', raizDe(doc)], 'inventário', 'plaintext', raizDe(doc));
}

export async function perfilar(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['profile', doc.fileName], 'tempo por ação');
}

export async function porQue(): Promise<void> {
  const escolha = await vscode.window.showInputBox({
    prompt: 'Por que isto é assim, no DataForge?',
    placeHolder: 'yield, ~/, monitor, given…',
  });
  if (!escolha) return;
  // 'why' explica PACOTE instalado; a decisão da linguagem está na gramática.
  await mostrar(['gramatica', escolha, '--no-color'], `por que '${escolha}'`);
}

// ── qualidade ──────────────────────────────────────────────

export async function lint(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['lint', doc.fileName], 'lint');
}

export async function corrigir(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  const binario = await exigirExecutavel();
  if (!binario) return;
  const r = await rodar(binario, ['fix', doc.fileName], 30000, raizDe(doc));
  vscode.window.showInformationMessage(
    `DataForge: ${(r.saida || 'nada a corrigir').split('\n')[0]}`);
}

export async function gerarDoc(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await mostrar(['doc', doc.fileName], 'documentação', 'markdown');
}

export async function crucible(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await rodarNoTerminal(doc, ['crucible']);
}

// ── depurar ────────────────────────────────────────────────

/**
 * A depuração do painel — o mesmo que F5.
 *
 * Existe como comando para ser achável na paleta e na árvore de
 * ferramentas: quem não sabe que F5 funciona num `.df` não descobre por
 * tentativa.
 */
export async function depurarNoEditor(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);

  const pasta = vscode.workspace.getWorkspaceFolder(doc.uri);
  await vscode.debug.startDebugging(pasta, {
    type: 'dataforge',
    request: 'launch',
    name: 'Depurar este arquivo',
    program: doc.fileName,
    cwd: pasta?.uri.fsPath,
    stopOnEntry: false,
  });
}

/**
 * O depurador de TERMINAL.
 *
 * Não é o mesmo que o de cima, e a diferença importa: este roda em
 * qualquer terminal, inclusive por ssh, onde interface gráfica nenhuma
 * chega. O painel do editor é melhor quando ele está disponível.
 */
export async function depurar(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);

  // As paradas do editor viram '--parar': é o que liga o que a pessoa
  // clicou na margem ao depurador que roda no terminal.
  const paradas = vscode.debug.breakpoints
    .filter((b): b is vscode.SourceBreakpoint =>
      b instanceof vscode.SourceBreakpoint)
    .filter((b) => b.location.uri.fsPath === doc.fileName)
    .map((b) => b.location.range.start.line + 1);

  const args = paradas.length ? [`--parar=${paradas.join(',')}`] : [];
  await rodarNoTerminal(doc, ['debug', ...args]);
}

// ── pacotes ────────────────────────────────────────────────

export async function instalarPacotes(): Promise<void> {
  // Na raiz e sem arquivo: 'install src/main.df' pediria um pacote com esse nome.
  const raiz = exigirRaiz();
  if (raiz) await executar('install', ['install'], raiz);
}

export async function acrescentarPacote(): Promise<void> {
  const nome = await vscode.window.showInputBox({
    prompt: 'Qual pacote?',
    placeHolder: 'validador, tabela, datas, cofre…',
  });
  if (!nome) return;
  const raiz = exigirRaiz();
  if (raiz) await executar('add', ['add', ...nome.trim().split(/\s+/)], raiz);
}

export async function procurarPacote(): Promise<void> {
  const termo = await vscode.window.showInputBox({
    prompt: 'Procurar no registro',
    placeHolder: 'validação, data, tabela…',
  });
  if (!termo) return;
  await mostrar(['search', termo], `pacotes: ${termo}`);
}

export async function listarPacotes(): Promise<void> {
  const raiz = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
  await mostrar(['list'], 'pacotes instalados', 'plaintext', raiz);
}

export async function pacotesDesatualizados(): Promise<void> {
  const raiz = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
  await mostrar(['outdated'], 'pacotes desatualizados', 'plaintext', raiz);
}

export async function arvoreDeDependencias(): Promise<void> {
  const raiz = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
  await mostrar(['tree'], 'árvore de dependências', 'plaintext', raiz);
}

// ── projeto ────────────────────────────────────────────────

export async function infoDoProjeto(): Promise<void> {
  const raiz = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
  await mostrar(['info'], 'o manifesto', 'plaintext', raiz);
}

export async function limpar(): Promise<void> {
  const raiz = vscode.workspace.workspaceFolders?.[0].uri.fsPath;
  const escolha = await vscode.window.showWarningMessage(
    'Apagar caches e artefatos de build?', { modal: true }, 'Apagar');
  if (escolha !== 'Apagar') return;
  await mostrar(['clean'], 'limpeza', 'plaintext', raiz);
}

export async function listarErros(): Promise<void> {
  await mostrar(['erros'], 'os códigos de erro', 'markdown');
}

export async function avaliar(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  const selecao = editor?.document.getText(editor.selection).trim();
  const expressao = selecao || await vscode.window.showInputBox({
    prompt: 'Avaliar uma expressão DataForge',
    placeHolder: '2 + 2  ·  [1,2,3] >> morph n: n * 2',
  });
  if (!expressao) return;
  const binario = await exigirExecutavel();
  if (!binario) return;
  const r = await rodar(binario, ['eval', expressao]);
  const saida = (r.saida || r.erro || '').trim();
  vscode.window.showInformationMessage(`${expressao} = ${saida}`);
}

export async function medirDesempenho(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await rodarNoTerminal(doc, ['bench']);
}

export async function observarArquivo(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await rodarNoTerminal(doc, ['watch']);
}

// ── cobertura ──────────────────────────────────────────────

export async function cobertura(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  // No terminal, e não num documento: o relatório tem barras coloridas
  // que só existem com ANSI, e ver a barra vermelha ao lado do arquivo
  // é o que faz alguém olhar duas vezes.
  await rodarNoTerminal(doc, ['test', '--cobertura', '--linhas']);
}

export async function coberturaMinima(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  const minimo = await vscode.window.showInputBox({
    prompt: 'Cobertura mínima exigida (%)',
    value: '80',
    placeHolder: '80',
    validateInput: (v) =>
      /^\d{1,3}$/.test(v.trim()) && Number(v) <= 100
        ? undefined
        : 'um número de 0 a 100',
  });
  if (!minimo) return;
  await salvarSePreciso(doc);
  await rodarNoTerminal(doc, ['test', `--minimo=${minimo.trim()}`]);
}

// ── Vitrine ────────────────────────────────────────────────

export async function vitrineDev(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await salvarSePreciso(doc);
  await rodarNoTerminal(doc, ['vitrine', 'dev']);
  // O 'dev' recarrega ao salvar e não termina: o link é o que falta
  // para a pessoa não ter de copiar a porta do log.
  const abrir = await vscode.window.showInformationMessage(
    'Vitrine no ar em http://127.0.0.1:8501', 'Abrir no navegador');
  if (abrir) {
    await vscode.env.openExternal(
      vscode.Uri.parse('http://127.0.0.1:8501'));
  }
}

export async function vitrineDoctor(): Promise<void> {
  const doc = documentoAtual();
  if (!doc) return;
  await mostrar(['vitrine', 'doctor', '--no-color'],
                'diagnóstico da Vitrine', 'plaintext', raizDe(doc));
}

// ── DevOps ─────────────────────────────────────────────────

/** O que 'dataforge devops' sabe gerar, e o que cada um resolve. */
const ARTEFATOS: { rotulo: string; sub: string; detalhe: string }[] = [
  { rotulo: 'Tudo o que faz sentido', sub: 'init',
    detalhe: 'Docker, CI, e k8s se for servidor' },
  { rotulo: 'Docker', sub: 'docker',
    detalhe: 'Dockerfile, .dockerignore, compose' },
  { rotulo: 'Vercel', sub: 'vercel',
    detalhe: 'o site do Kiln sem servidor (1.2.0)' },
  { rotulo: 'CI (GitHub Actions)', sub: 'ci',
    detalhe: '.github/workflows/ci.yml' },
  { rotulo: 'Kubernetes', sub: 'k8s',
    detalhe: 'deployment, service, ingress, hpa' },
  { rotulo: 'Helm', sub: 'helm', detalhe: 'um chart' },
  { rotulo: 'Terraform', sub: 'terraform', detalhe: 'o esqueleto' },
  { rotulo: 'nginx', sub: 'nginx',
    detalhe: 'proxy reverso com TLS, WebSocket e SSE' },
  { rotulo: 'Observabilidade', sub: 'observar',
    detalhe: 'Prometheus, Grafana, OpenTelemetry' },
  { rotulo: 'SBOM', sub: 'sbom', detalhe: 'o inventário, em CycloneDX' },
  { rotulo: 'Segredos', sub: 'secrets',
    detalhe: '.env.example e o .gitignore' },
];

export async function devops(): Promise<void> {
  const raiz = raizDoProjeto();
  if (!raiz) return;

  const escolha = await vscode.window.showQuickPick(
    ARTEFATOS.map((a) => ({
      label: a.rotulo,
      description: a.detalhe,
      sub: a.sub,
    })),
    { placeHolder: 'O que gerar? (arquivo que já existe é preservado)' },
  );
  if (!escolha) return;

  const binario = await exigirExecutavel();
  if (!binario) return;

  // '--seco' PRIMEIRO, sempre. O comando não sobrescreve nada sem
  // '--forcar', mas ver a lista antes é o que evita a surpresa de
  // descobrir um k8s/ inteiro num projeto onde ninguém queria um.
  const previa = await rodar(binario,
                             ['devops', escolha.sub, '--seco', '--no-color'],
                             30000, raiz);
  const linhas = (previa.saida || previa.erro || '')
    .split('\n')
    .filter((l) => l.trim().startsWith('+') || l.includes('já existe'))
    .map((l) => l.trim());

  if (linhas.length === 0) {
    vscode.window.showInformationMessage(
      'DataForge: nada a gerar aqui.');
    return;
  }

  const seguir = await vscode.window.showInformationMessage(
    `Gerar ${linhas.length} arquivo(s)?`,
    { modal: true, detail: linhas.join('\n') },
    'Gerar',
  );
  if (seguir !== 'Gerar') return;

  await mostrar(['devops', escolha.sub, '--no-color'],
                `devops ${escolha.sub}`, 'plaintext', raiz);
}

export async function devopsDoctor(): Promise<void> {
  const raiz = raizDoProjeto();
  if (!raiz) return;
  await mostrar(['devops', 'doctor', '--no-color'],
                'o que falta para subir', 'plaintext', raiz);
}

/** A raiz do projeto, ou avisa e devolve undefined. */
function raizDoProjeto(): string | undefined {
  const doc = vscode.window.activeTextEditor?.document;
  if (doc && doc.uri.scheme === 'file') return raizDe(doc);
  const pasta = vscode.workspace.workspaceFolders?.[0];
  if (pasta) return pasta.uri.fsPath;
  vscode.window.showWarningMessage(
    'DataForge: abra a pasta do projeto primeiro.');
  return undefined;
}
