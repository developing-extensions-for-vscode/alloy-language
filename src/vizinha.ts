/**
 * A outra linguagem que usa `.al`.
 *
 * A AL da Microsoft, do Business Central, tem a mesma extensão de arquivo.
 * Quem trabalha com as duas não pode ter de escolher: cada arquivo abre
 * na linguagem em que foi escrito, e quem decide é o conteúdo.
 *
 * O VS Code associa por nome, e `*.al` é uma resposta só. Aqui se olha o
 * começo do arquivo e, quando ele está vazio, o projeto: `alloy.toml` é
 * nosso, `app.json` com `publisher` e `platform` é do Business Central.
 *
 * Quem escreveu `files.associations` à mão já decidiu, e nada muda. Quem
 * troca a linguagem no canto da janela também: cada arquivo é corrigido
 * no máximo uma vez.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

export type Dona = 'alloy' | 'microsoft' | undefined;

/** Um espaço por vez: `(\s+)*` explode num arquivo com muita linha vazia. */
const ANTES = String.raw`^\uFEFF?(?:\s|//[^\n]*(?:\n|$)|/\*[\s\S]*?\*/|#(?:pragma|region|if)\b[^\n]*(?:\n|$)|\[[^\]\n]*\]\s*\n)*`;

const DA_MICROSOFT = new RegExp(
  ANTES + '(?:' +
  String.raw`(?:table|tableextension|page|pageextension|codeunit|report|reportextension|query|xmlport|enum|enumextension|permissionset|permissionsetextension)\s+\d+\s+["\w]` +
  String.raw`|(?:interface|controladdin|profile|profileextension|pagecustomization|entitlement|permissionset|dotnet)\b[^\n:{]*\s*\{` +
  String.raw`|namespace\s+[\w.]+\s*;|using\s+[\w.]+\s*;` +
  ')', 'i');

/** Só comentário e espaço: o conteúdo não diz nada. */
const VAZIO = new RegExp(ANTES + '$');

/** Uma linha que só existe no Alloy: vale mesmo dentro de um projeto dela. */
const DO_ALLOY = /^(?:adopt\s+[\w."]|(?:async\s+)?action\s+\w+\s*\(|blueprint\s+\w|record\s+\w+[^\n]*:|(?:given|cycle|persist|trial)\b[^\n]*:|monitor\s*:|out\s+[\w"$[({]|[A-Za-z_]\w*\s*:=(?![^\n]*;\s*$))/m;

/** De quem é o texto. `undefined` quando ele não deixa claro. */
export function donaDoTexto(texto: string): Dona {
  const comeco = texto.slice(0, 20000);
  if (DA_MICROSOFT.test(comeco)) return 'microsoft';
  return DO_ALLOY.test(comeco) ? 'alloy' : undefined;
}

/** Há código no arquivo, mesmo que não dê para saber de quem? */
export function temCodigo(texto: string): boolean {
  return !VAZIO.test(texto.slice(0, 20000));
}

/** De quem é o projeto, subindo da pasta do arquivo até a raiz aberta. */
export function donaDaPasta(pasta: string, raiz: string): Dona {
  for (let atual = pasta; ; atual = path.dirname(atual)) {
    if (fs.existsSync(path.join(atual, 'alloy.toml'))) return 'alloy';
    try {
      const app = JSON.parse(
        fs.readFileSync(path.join(atual, 'app.json'), 'utf8').replace(/^\uFEFF/, ''));
      if (app.publisher && (app.platform || app.application || app.runtime)) {
        return 'microsoft';
      }
    } catch { /* sem app.json, ou de outra ferramenta */ }
    if (atual === raiz || atual === path.dirname(atual)) return undefined;
  }
}

function donaDo(documento: vscode.TextDocument): Dona {
  const peloTexto = donaDoTexto(documento.getText());
  if (peloTexto || documento.uri.scheme !== 'file') return peloTexto;
  const pasta = path.dirname(documento.uri.fsPath);
  const raiz = vscode.workspace.getWorkspaceFolder(documento.uri)?.uri.fsPath;
  return donaDaPasta(pasta, raiz ?? pasta)
    ?? (temCodigo(documento.getText()) ? 'alloy' : undefined);
}

/** A pessoa escreveu a associação de `.al` nas configurações dela? */
function jaDecidiu(uri: vscode.Uri): boolean {
  const i = vscode.workspace.getConfiguration('files', uri)
    .inspect<Record<string, string>>('associations');
  return [i?.globalValue, i?.workspaceValue, i?.workspaceFolderValue]
    .some((v) => Object.keys(v ?? {}).some((k) => /\.al$/i.test(k)));
}

/** A janela aberta é só de Business Central? Então o Alloy não se apresenta. */
export function soDaMicrosoft(): boolean {
  const pastas = vscode.workspace.workspaceFolders ?? [];
  return pastas.length > 0 && pastas.every((p) =>
    donaDaPasta(p.uri.fsPath, p.uri.fsPath) === 'microsoft');
}

export function registrar(
  contexto: vscode.ExtensionContext, saida: vscode.OutputChannel) {
  const vistos = new Set<string>();
  let avisou = false;

  const conferir = async (documento: vscode.TextDocument) => {
    const chave = documento.uri.toString();
    if (!/\.al$/i.test(documento.uri.path) || vistos.has(chave)) return;
    if (!['alloy', 'al'].includes(documento.languageId)) return;
    if (!vscode.workspace.getConfiguration('alloy', documento.uri)
      .get<boolean>('reconhecerMicrosoft', true)) return;
    if (jaDecidiu(documento.uri)) return;

    const dona = donaDo(documento);
    if (!dona) return;
    vistos.add(chave);
    if (dona === 'alloy') {
      if (documento.languageId !== 'alloy') {
        await vscode.languages.setTextDocumentLanguage(documento, 'alloy');
      }
      return;
    }
    if (documento.languageId === 'al') return;

    const tem = (await vscode.languages.getLanguages()).includes('al');
    await vscode.languages.setTextDocumentLanguage(
      documento, tem ? 'al' : 'plaintext');
    saida.appendLine(
      `${documento.uri.fsPath}: é AL da Microsoft (Business Central); ` +
      (tem ? 'aberto com a extensão dela' : 'aberto como texto'));
    if (!tem && !avisou) {
      avisou = true;
      const ver = 'Ver a extensão AL Language';
      const escolha = await vscode.window.showInformationMessage(
        'Este .al é da linguagem AL da Microsoft (Business Central), e não do Alloy.', ver);
      if (escolha === ver) {
        vscode.commands.executeCommand('extension.open', 'ms-dynamics-smb.al');
      }
    }
  };

  // Uma recusa (documento fechado no meio) não pode virar erro solto.
  const tentar = (d: vscode.TextDocument) => { conferir(d).catch(() => undefined); };
  contexto.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(tentar),
    // Um arquivo que nasceu vazio só diz de quem é depois de escrito.
    vscode.workspace.onDidSaveTextDocument(tentar),
    vscode.workspace.onDidCloseTextDocument((d) => {
      // Trocar a linguagem também fecha e abre: só esquece quem saiu mesmo.
      setTimeout(() => {
        const aberto = vscode.workspace.textDocuments
          .some((o) => o.uri.toString() === d.uri.toString());
        if (!aberto) vistos.delete(d.uri.toString());
      }, 1000);
    }));
  vscode.workspace.textDocuments.forEach(tentar);
}
