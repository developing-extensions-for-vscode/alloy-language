/**
 * Alloy no VS Code.
 *
 * A extensão não reimplementa nada da linguagem: ela chama a CLI e
 * desenha o resultado. Isso é o que garante que o sublinhado no editor,
 * a saída do terminal e o que quebra o CI sejam sempre a mesma coisa.
 *
 * O que ela acrescenta é o que só faz sentido dentro do editor:
 * complexidade acima de cada ação, custo ao lado de cada import, um
 * botão para rodar, e o painel de conexões.
 */

import * as vscode from 'vscode';
import { anotar } from './custo';
import { ArvoreDeConexoes, Item } from './conexoes';
import { ArvoreDeFerramentas } from './ferramentas';
import { LenteDeComplexidade, acoesDe, explicar } from './complexidade';
import { abrirCurvas, medirComplexidade } from './bigo';
import { criarProjeto } from './projetos';
import { esquecerExecutavel, exigirExecutavel, raizDe, rodar } from './alloy';
import { Verificador } from './diagnosticos';
import * as depuracao from './depuracao';
import { iniciarServidor, reiniciarServidor, servidorAtivo } from './servidor';
import * as cmd from './comandos';
import {
  fecharTerminal,
  formatarTempo,
  medirRepetido,
  obterCanal,
  rodarEMostrarTempo,
  rodarNoTerminal,
} from './executar';
import { converterArquivo, converterPasta, converterSelecao }
  from './converter';
import { prepararIndicador, pararTudo, servidorAbrirNavegador,
         servidorIniciar, servidorParar, servidorReiniciar }
  from './kiln';
import { abrirMenu, Barra } from './barra';
import * as testes from './testes';
import * as aprender from './aprender';
import * as av from './avancado';
import * as completar from './completar';
import * as seg from './seguranca';
import * as tarefas from './tarefas';
import * as vizinha from './vizinha';

let barra: Barra;

export function activate(contexto: vscode.ExtensionContext) {
  const saida = vscode.window.createOutputChannel('Alloy');
  contexto.subscriptions.push(saida);

  // Antes de tudo: um `.al` da Microsoft não pode chegar ao analisador.
  vizinha.registrar(contexto, saida);

  // A depuração no painel do editor. O adaptador é `alloy dap`:
  // aqui não há lógica de depuração nenhuma.
  depuracao.registrar(contexto);

  const verificador = new Verificador(contexto);
  const lente = new LenteDeComplexidade();
  const conexoes = new ArvoreDeConexoes(contexto);

  // O servidor de linguagem assume os diagnósticos: ele analisa a cada
  // tecla, e o Verificador só ao salvar. Com os dois ligados, o mesmo
  // erro apareceria duas vezes no painel de problemas — e um deles
  // ficaria desatualizado, que é pior que não estar lá.
  // Num projeto do Business Central não há o que analisar, e avisar que
  // falta o executável do Alloy seria ruído para quem não o usa ali.
  const subir = vizinha.soDaMicrosoft()
    ? Promise.resolve(false) : iniciarServidor(contexto, saida);
  subir.then((subiu) => {
    if (subiu) {
      verificador.desligar();
    } else {
      saida.appendLine('sem servidor: os erros vêm do check ao salvar');
    }
  });

  // ── barra de status ──
  //
  // Antes havia um botão de rodar, e mais nada. Os 60 comandos viviam
  // na paleta — e a paleta só serve a quem já sabe que o comando
  // existe. Agora ela responde cinco perguntas que se fazem o tempo
  // todo: qual interpretador, o arquivo está limpo, a ação do cursor
  // custa quanto, rodar, e os testes passam.
  barra = new Barra(contexto);
  contexto.subscriptions.push(barra);
  barra.atualizar();

  // ── os testes no painel do editor ──
  //
  // O `alloy test` já era bom; o que faltava era ele aparecer onde
  // se olha, com o triângulo ao lado de cada `trial`.
  testes.registrar(contexto, (passaram, total) =>
    barra.contarTestes(passaram, total));

  tarefas.registrar(contexto);
  seg.registrar(contexto);
  completar.registrar(contexto);

  // ── comandos ──
  const comandos: [string, (...a: any[]) => any][] = [
    ['alloy.reiniciarServidor', () => reiniciarServidor(contexto, saida)],

    // Os que faltavam entre a CLI e o editor. Descobrir um comando de
    // CLI exige ler '--help', e ler '--help' exige já suspeitar que ele
    // existe — a paleta é onde se descobre.
    ['alloy.verTokens', cmd.verTokens],
    ['alloy.verAst', cmd.verAst],
    ['alloy.verEstatisticas', cmd.verEstatisticas],
    ['alloy.perfilar', cmd.perfilar],
    ['alloy.porQue', cmd.porQue],
    ['alloy.lint', cmd.lint],
    ['alloy.corrigir', cmd.corrigir],
    ['alloy.gerarDoc', cmd.gerarDoc],
    ['alloy.crucible', cmd.crucible],
    ['alloy.depurarNoEditor', cmd.depurarNoEditor],
    ['alloy.depurar', cmd.depurar],
    ['alloy.avaliar', cmd.avaliar],
    ['alloy.medirDesempenho', cmd.medirDesempenho],
    ['alloy.observarArquivo', cmd.observarArquivo],
    ['alloy.instalarPacotes', cmd.instalarPacotes],
    ['alloy.acrescentarPacote', cmd.acrescentarPacote],
    ['alloy.procurarPacote', cmd.procurarPacote],
    ['alloy.listarPacotes', cmd.listarPacotes],
    ['alloy.pacotesDesatualizados', cmd.pacotesDesatualizados],
    ['alloy.arvoreDeDependencias', cmd.arvoreDeDependencias],
    ['alloy.infoDoProjeto', cmd.infoDoProjeto],
    ['alloy.limpar', cmd.limpar],
    ['alloy.listarErros', cmd.listarErros],
    ['alloy.rodar', () => comEditor((d) => rodarNoTerminal(d))],
    ['alloy.rodarComTempo', () => comEditor((d) => rodarEMostrarTempo(d))],
    ['alloy.rodarDepurando', () => comEditor((d) => rodarNoTerminal(d, ['--debug']))],
    ['alloy.medirRepetido', () => comEditor((d) => medirRepetido(d))],
    ['alloy.verificar', () => comEditor((d) => verificador.verificar(d))],
    ['alloy.formatar', () => comEditor(formatar)],
    ['alloy.testar', () => comEditor((d) => rodarNoTerminal(d, ['test']))],
    ['alloy.complexidade', () => comEditor(mostrarComplexidade)],
    ['alloy.explicarComplexidade', (a) => explicar(a)],
    ['alloy.escalaBigO', mostrarEscala],
    ['alloy.custo', () => anotar(vscode.window.activeTextEditor)],
    ['alloy.novoProjeto', criarProjeto],
    ['alloy.repl', abrirRepl],
    ['alloy.explicarErro', explicarErro],
    ['alloy.conexoes.adicionar', () => conexoes.adicionar()],
    ['alloy.conexoes.atualizar', () => conexoes.atualizar()],
    ['alloy.conexoes.remover', (i: Item) => conexoes.remover(i)],
    ['alloy.conexoes.testar', (i: Item) => i.conexao && conexoes.testar(i.conexao)],
    ['alloy.conexoes.inserir', (i: Item) => conexoes.inserirCodigo(i)],
    ['alloy.cobertura', cmd.cobertura],
    ['alloy.coberturaMinima', cmd.coberturaMinima],
    ['alloy.vitrineDev', cmd.vitrineDev],
    ['alloy.vitrineDoctor', cmd.vitrineDoctor],
    ['alloy.devops', cmd.devops],
    ['alloy.devopsDoctor', cmd.devopsDoctor],
    ['alloy.bigoMedido', medirComplexidade],
    ['alloy.bigoCurvas', abrirCurvas],
    ['alloy.menu', abrirMenu],
    ['alloy.documentacao', () =>
      vscode.env.openExternal(
        vscode.Uri.parse('https://alloy.estevamsouza.com.br/docs'))],
    // ── aprender: o passo seguinte ao hover ──
    ['alloy.abrirDocDoSimbolo', aprender.abrirDocDoSimbolo],
    ['alloy.palavrasReservadas', aprender.palavrasReservadas],
    ['alloy.temaDeCores', aprender.temaDeCores],
    ['alloy.idioma', aprender.idioma],
    // ── converter de outra linguagem ──
    ['alloy.converterArquivo', converterArquivo],
    ['alloy.converterSelecao', converterSelecao],
    ['alloy.converterPasta', converterPasta],
    // ── o servidor ──
    ['alloy.servidorIniciar', servidorIniciar],
    ['alloy.servidorParar', () => servidorParar()],
    ['alloy.servidorReiniciar', servidorReiniciar],
    ['alloy.servidorAbrir', servidorAbrirNavegador],
    // ── o que chegou na 1.2.0 ──
    ['alloy.adotarModulo', completar.adotarModulo],
    ['alloy.rodarSelecao', av.rodarSelecao],
    ['alloy.rodarScript', tarefas.rodarScript],
    ['alloy.testarProjeto', av.testarProjeto],
    ['alloy.seguranca', seg.segurancaDoArquivo],
    ['alloy.segurancaProjeto', seg.segurancaDoProjeto],
    ['alloy.oop', av.metricasOop],
    ['alloy.oopDiagrama', av.diagramaDeClasses],
    ['alloy.mudancaQuebra', av.mudancaQuebra],
    ['alloy.ondeRoda', av.ondeRoda],
    ['alloy.porDentro', av.porDentro],
    ['alloy.grafoDeImports', av.grafoDeImports],
    ['alloy.workspace', av.pacotesDaArvore],
    ['alloy.gramatica', av.consultarGramatica],
    ['alloy.telegram', av.telegram],
    ['alloy.versoes', av.versoes],
    ['alloy.publicarPacote', av.publicarPacote],
    ['alloy.porQuePacote', av.porQuePacote],
    ['alloy.empacotar', av.empacotarPrograma],
    ['alloy.novidades', av.novidades],
  ];
  for (const [nome, fn] of comandos) {
    contexto.subscriptions.push(vscode.commands.registerCommand(nome, fn));
  }

  // ── análise contínua ──
  contexto.subscriptions.push(
    vscode.languages.registerCodeLensProvider(
      { language: 'alloy' },
      lente,
    ),
    vscode.languages.registerHoverProvider({ language: 'alloy' }, {
      provideHover: (documento, posicao) => hoverDeComplexidade(documento, posicao),
    }),
    vscode.window.registerTreeDataProvider('alloyFerramentas',
                                            new ArvoreDeFerramentas()),
    vscode.window.registerTreeDataProvider('alloyConexoes', conexoes),

    vscode.workspace.onDidSaveTextDocument((d) => {
      verificador.agendar(d, 0);
      lente.atualizar();
      if (vscode.window.activeTextEditor?.document === d) {
        void anotar(vscode.window.activeTextEditor);
      }
    }),
    vscode.workspace.onDidChangeTextDocument((e) =>
      verificador.agendar(e.document)),
    vscode.workspace.onDidCloseTextDocument((d) => verificador.limpar(d)),
    vscode.window.onDidChangeActiveTextEditor((e) => {
      barra.atualizar();
      if (e) {
        verificador.agendar(e.document, 0);
        void anotar(e);
      }
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('alloy.caminho')) esquecerExecutavel();
      lente.atualizar();
      void anotar(vscode.window.activeTextEditor);
    }),
    vscode.window.onDidCloseTerminal(() => fecharTerminal()),
  );

  // Analisa o que já está aberto: sem isto, o primeiro arquivo da
  // sessão fica sem sublinhado até alguém digitar nele.
  if (vscode.window.activeTextEditor) {
    verificador.agendar(vscode.window.activeTextEditor.document, 0);
    void anotar(vscode.window.activeTextEditor);
  }

  prepararIndicador(contexto);

  void avisarSeFaltaOExecutavel();
}

export function deactivate() {
  pararTudo();
  fecharTerminal();
}

// ─────────────────────────────────────────────────────────────

function comEditor(acao: (d: vscode.TextDocument) => any) {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'alloy') {
    vscode.window.showInformationMessage('Abra um arquivo .al primeiro.');
    return;
  }
  return acao(editor.document);
}

async function avisarSeFaltaOExecutavel() {
  // Só avisa se houver um .al aberto: quem instalou a extensão e ainda
  // não usou a linguagem não precisa de um popup.
  if (vscode.window.activeTextEditor?.document.languageId !== 'alloy') return;
  await exigirExecutavel();
}

async function formatar(documento: vscode.TextDocument) {
  const exe = await exigirExecutavel();
  if (!exe) return;
  await documento.save();
  await rodar(exe, ['fmt', documento.uri.fsPath], 20000, raizDe(documento));
  vscode.window.setStatusBarMessage('Alloy: formatado', 3000);
}

async function abrirRepl() {
  const exe = await exigirExecutavel();
  if (!exe) return;
  const t = vscode.window.createTerminal({
    name: 'Alloy REPL',
    iconPath: new vscode.ThemeIcon('terminal'),
  });
  t.show();
  t.sendText(`${exe} repl`, true);
}

async function mostrarComplexidade(documento: vscode.TextDocument) {
  const exe = await exigirExecutavel();
  if (!exe) return;
  await documento.save();

  const saida = obterCanal();
  saida.show(true);
  const { saida: texto } = await rodar(
    exe,
    ['big-o', documento.uri.fsPath, '-v', '--no-color'],
    30000,
    raizDe(documento),
  );
  saida.appendLine('');
  saida.appendLine(texto.trimEnd());
}

async function mostrarEscala() {
  const exe = await exigirExecutavel();
  if (!exe) return;
  const saida = obterCanal();
  saida.show(true);
  const { saida: texto } = await rodar(exe, ['big-o', '--escala', '--no-color']);
  saida.appendLine(texto.trimEnd());
}

/** O código do erro sob o cursor, explicado. */
async function explicarErro() {
  const editor = vscode.window.activeTextEditor;
  if (!editor) return;

  const selecionado = editor.document.getText(editor.selection).trim();
  const codigo =
    /^AL\d{4}$/i.test(selecionado)
      ? selecionado
      : await vscode.window.showInputBox({
          title: 'Código do erro',
          placeHolder: 'AL0601, ou o nome da classe (KeyError)',
        });
  if (!codigo) return;

  const exe = await exigirExecutavel();
  if (!exe) return;

  const saida = obterCanal();
  saida.show(true);
  const { saida: texto } = await rodar(exe, ['explain', codigo, '--no-color']);
  saida.appendLine(texto.trimEnd());
}

/** O hover mostra o porquê da complexidade da ação sob o cursor. */
function hoverDeComplexidade(
  documento: vscode.TextDocument,
  posicao: vscode.Position,
): vscode.Hover | undefined {
  const acoes = acoesDe(documento.uri);
  const acao = acoes.find((a) => a.linha - 1 === posicao.line);
  if (!acao) return undefined;

  const md = new vscode.MarkdownString();
  md.appendMarkdown(`**${acao.tempo.notacao}** de tempo — ${acao.tempo.nome}\n\n`);
  md.appendMarkdown(`**${acao.espaco.notacao}** de espaço\n\n`);
  if (acao.tempo.motivos.length) {
    acao.tempo.motivos.forEach((m) => md.appendMarkdown(`- ${m}\n`));
  }
  for (const aviso of acao.avisos) {
    md.appendMarkdown(`\n⚠ **${aviso.texto}**\n\n${aviso.sugestao}\n`);
  }
  md.isTrusted = true;
  return new vscode.Hover(md);
}
