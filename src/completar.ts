/**
 * O autocompletar que o servidor de linguagem não cobre.
 *
 * Nomes, módulos e membros vêm do 'dataforge lsp'. Aqui ficam três lugares
 * fora do alcance dele: o forge.toml (que não é .df), a regra depois de
 * '// df: permitir', e o 'adopt' quando o servidor não subiu.
 */

import * as vscode from 'vscode';

import { servidorAtivo } from './servidor';

export interface Modulo {
  nome: string;
  apelido: string;
  resumo: string;
}

// Gerado por tools/gerar_modulos_editor.py. Fica fora de 'src' porque o
// arquivo é lido em execução, ao lado de 'out/'.
// eslint-disable-next-line @typescript-eslint/no-var-requires
export const modulos: Modulo[] = require('../modulos.json');

const REGRAS: [string, string][] = [
  ['segredo-no-codigo', 'chave ou senha escrita no arquivo'],
  ['sql-concatenado', 'SQL montado com texto'],
  ['senha-sem-derivacao', 'senha guardada com hash comum'],
  ['division-by-zero', 'divisão por zero provada'],
  ['point-inalcancavel', 'ramo do match que nunca é alcançado'],
  ['escrita-concorrente', 'escrita no mesmo nome por threads'],
  ['indice-fora-do-alcance', 'índice maior que o cluster'],
  ['chave-ausente', 'chave que o vault não tem'],
  ['atribuicao-escreve-global', 'atribuição que muda um nome de fora'],
  ['talvez-nao-definida', 'nome que pode não existir ali'],
  ['unknown-field', 'campo que o tipo não declara'],
  ['type-mismatch', 'tipo diferente do anotado'],
  ['index-type', 'índice do tipo errado'],
  ['generic-argument', 'genérico com o tipo errado'],
  ['camada-proibida', 'adopt que a [arquitetura] não permite'],
  ['recurso-vazado', 'recurso aberto e não solto'],
  ['ramo-morto', 'condição que nunca muda'],
];

const SECOES: Record<string, [string, string, string][]> = {
  '': [
    ['[project]', '[project]\nname = "${1:meu-app}"\nversion = "0.1.0"\nentry = "src/main.df"', 'o manifesto do projeto'],
    ['[dependencies]', '[dependencies]\n$0', 'os pacotes e as faixas de versão'],
    ['[scripts]', '[scripts]\nstart = "run ${1:src/main.df}"\ntest = "test tests/"\ncheck = "check ."', 'atalhos que viram tarefas do editor'],
    ['[build]', '[build]\nout = "dist"\ninclude = ["src"]', 'o que vai para o pacote'],
    ['[lint]', '[lint]\nstrict = false\nignore = []', 'regras silenciadas no projeto inteiro'],
    ['[arquitetura]', '[arquitetura]\ndominio = []\naplicacao = ["dominio"]\ninfra = ["dominio"]\ninterface = ["dominio", "aplicacao"]', 'quem pode adotar quem; o check cobra'],
  ],
  project: [
    ['name', 'name = "$1"', 'minúsculas, números, - e _'],
    ['version', 'version = "${1:0.1.0}"', 'versionamento semântico'],
    ['description', 'description = "$1"', 'uma linha'],
    ['authors', 'authors = ["$1"]', 'quem escreveu'],
    ['license', 'license = "${1:MIT}"', 'a licença'],
    ['keywords', 'keywords = ["$1"]', 'como o registro acha o pacote'],
    ['entry', 'entry = "${1:src/main.df}"', "o arquivo do 'dataforge run'"],
    ['dataforge', 'dataforge = ">=${1:1.0}"', 'a faixa da linguagem; o run cobra'],
  ],
  scripts: [
    ['start', 'start = "run ${1:src/main.df}"', 'roda o programa'],
    ['test', 'test = "test tests/"', 'os testes'],
    ['check', 'check = "check ."', 'a análise estática'],
    ['fmt', 'fmt = "fmt . --check"', 'confere a formatação'],
    ['lint', 'lint = "lint ."', 'estilo e higiene'],
    ['cobertura', 'cobertura = "test tests/ --cobertura --minimo=${1:70}"', 'exige um mínimo'],
    ['seguranca', 'seguranca = "seguranca . --strict"', 'reprova se houver segredo ou risco'],
  ],
  build: [
    ['out', 'out = "${1:dist}"', 'a pasta de saída'],
    ['include', 'include = ["${1:src}"]', 'o que entra no pacote'],
  ],
  lint: [
    ['strict', 'strict = ${1|true,false|}', 'aviso reprova'],
    ['ignore', 'ignore = ["$1"]', 'regras silenciadas no projeto'],
  ],
};
SECOES['package'] = SECOES['project'];

function item(
  rotulo: string, corpo: string, detalhe: string, tipo: vscode.CompletionItemKind,
): vscode.CompletionItem {
  const i = new vscode.CompletionItem(rotulo, tipo);
  i.insertText = new vscode.SnippetString(corpo);
  i.detail = detalhe;
  return i;
}

/** A seção do forge.toml em que a linha está. */
function secaoDe(d: vscode.TextDocument, linha: number): string {
  for (let n = linha - 1; n >= 0; n--) {
    const m = /^\s*\[([^\]]+)\]/.exec(d.lineAt(n).text);
    if (m) return m[1].trim();
  }
  return '';
}

export function registrar(contexto: vscode.ExtensionContext): void {
  contexto.subscriptions.push(
    vscode.languages.registerCompletionItemProvider({ pattern: '**/forge.toml' }, {
      provideCompletionItems(d, p) {
        const antes = d.lineAt(p.line).text.slice(0, p.character);
        if (/[=#]/.test(antes)) return [];
        const cabecalho = /^\s*\[?[\w-]*$/.exec(antes);
        if (!cabecalho) return [];
        const faixa = new vscode.Range(p.line, antes.length - antes.trimStart().length, p.line, p.character);
        const secoes = SECOES[''].map(([r, c, t]) => {
          const i = item(r, c, t, vscode.CompletionItemKind.Module);
          i.range = faixa;
          i.filterText = r;
          return i;
        });
        if (antes.trimStart().startsWith('[')) return secoes;
        const chaves = (SECOES[secaoDe(d, p.line)] ?? [])
          .map(([r, c, t]) => item(r, c, t, vscode.CompletionItemKind.Property));
        return [...chaves, ...secoes];
      },
    }, '['),

    vscode.languages.registerCompletionItemProvider({ language: 'dataforge' }, {
      provideCompletionItems(d, p) {
        const antes = d.lineAt(p.line).text.slice(0, p.character);
        if (/\/\/\s*df:\s*permitir\s+[\w-]*$/.test(antes)) {
          return REGRAS.map(([r, t]) => item(r, r, t, vscode.CompletionItemKind.EnumMember));
        }
        const adopt = /^\s*adopt\s+([\w.]*)$/.exec(antes);
        if (adopt && !servidorAtivo()) {
          const faixa = new vscode.Range(p.line, p.character - adopt[1].length, p.line, p.character);
          return modulos.map((m) => {
            const i = item(m.nome, `${m.nome} as ${m.apelido}`, m.resumo, vscode.CompletionItemKind.Module);
            i.range = faixa;
            i.filterText = m.nome;
            return i;
          });
        }
        return [];
      },
    }, ' ', '.'),
  );
}

/** Onde entra um 'adopt' novo: depois do último do topo do arquivo. */
export function linhaDoAdopt(texto: string): number {
  const linhas = texto.split(/\r?\n/);
  let destino = 0;
  for (let n = 0; n < linhas.length; n++) {
    const l = linhas[n].trim();
    if (/^(adopt|bridge)\b/.test(l)) destino = n + 1;
    else if (l === '' || l.startsWith('//') || l.startsWith('#')) {
      if (destino === 0 && l !== '') destino = n + 1;
    } else break;
  }
  return destino;
}

export async function adotarModulo(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  if (!editor || editor.document.languageId !== 'dataforge') {
    vscode.window.showWarningMessage('DataForge: abra um arquivo .df primeiro.');
    return;
  }
  const escolha = await vscode.window.showQuickPick(
    modulos.map((m) => ({ label: m.apelido, description: m.nome, detail: m.resumo, m })),
    { title: `Adotar um módulo (${modulos.length})`, placeHolder: 'planilha, bot, banco, criptografia…',
      matchOnDescription: true, matchOnDetail: true });
  if (!escolha) return;
  const { m } = escolha;
  const texto = editor.document.getText();
  const ja = new RegExp(`^\\s*adopt\\s+${m.nome.replace(/\./g, '\\.')}(?![\\w.])`, 'm').test(texto);
  if (ja) {
    vscode.window.showInformationMessage(`${m.nome} já está adotado neste arquivo.`);
    return;
  }
  const linha = linhaDoAdopt(texto);
  const frase = m.nome === m.apelido ? `adopt ${m.nome}` : `adopt ${m.nome} as ${m.apelido}`;
  await editor.edit((e) => {
    if (linha < editor.document.lineCount) e.insert(new vscode.Position(linha, 0), `${frase}\n`);
    else e.insert(editor.document.lineAt(editor.document.lineCount - 1).range.end, `\n${frase}`);
  });
}
