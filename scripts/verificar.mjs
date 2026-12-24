#!/usr/bin/env node
// Confere a extensão antes de empacotar. Sem dependências: node scripts/verificar.mjs
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import path from "node:path";

const raiz = path.resolve(import.meta.dirname, ".."), erros = [], avisos = [];
const pkg = JSON.parse(readFileSync(path.join(raiz, "package.json"), "utf8")), c = pkg.contributes ?? {};
const existe = (p) => existsSync(path.join(raiz, p));

/** JSON com comentários e vírgula sobrando, como o VS Code aceita. */
function lerJson(p) {
  const t = readFileSync(path.join(raiz, p), "utf8").replace(/^\uFEFF/, "");
  try { return JSON.parse(t); } catch { /* tenta sem comentários */ }
  const s = t.replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_, a) => a ?? "").replace(/("(?:\\.|[^"\\])*")|,(\s*[}\]])/g, (_, a, b) => a ?? b);
  return JSON.parse(s);
}
function* arquivos(dir = "") {
  for (const d of readdirSync(path.join(raiz, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${d.name}` : d.name;
    if (d.isDirectory()) { if (![".git", "node_modules", "dist", "out", "_encaixe"].includes(d.name)) yield* arquivos(rel); }
    else yield rel;
  }
}

for (const k of ["name", "publisher", "version", "displayName", "description", "engines", "repository", "icon"]) if (!pkg[k]) erros.push(`package.json sem "${k}"`);
if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) erros.push(`versão inválida: ${pkg.version}`);
const tag = process.env.GITHUB_REF?.match(/^refs\/tags\/v(.+)$/)?.[1];
if (tag && tag !== pkg.version) erros.push(`a tag v${tag} não bate com a versão ${pkg.version} do package.json`);
if (pkg.icon && !existe(pkg.icon)) erros.push(`ícone não encontrado: ${pkg.icon}`);
for (const f of ["README.md", "CHANGELOG.md"]) if (!existe(f)) erros.push(`falta ${f}`);
if (existe("CHANGELOG.md") && !readFileSync(path.join(raiz, "CHANGELOG.md"), "utf8").includes(pkg.version)) erros.push(`CHANGELOG.md não fala da versão ${pkg.version}`);
if (pkg.main && !["", ".js", "/index.js"].some((x) => existe(pkg.main + x))) erros.push(`main não encontrado: ${pkg.main} (falta compilar?)`);
if (c.commands?.length && !pkg.main) erros.push("há comandos declarados, mas nenhum código (main)");

let snippets = 0;
for (const grupo of ["snippets", "themes", "iconThemes", "grammars", "productIconThemes"]) for (const x of c[grupo] ?? []) {
  if (!existe(x.path)) { erros.push(`${grupo}: não encontrado ${x.path}`); continue; }
  try {
    const j = lerJson(x.path);
    if (grupo === "snippets") for (const [nome, s] of Object.entries(j)) { snippets++; if (!s.prefix || !s.body) erros.push(`${x.path}: "${nome}" sem prefix ou body`); }
    if (grupo === "iconThemes") for (const [k, d] of Object.entries(j.iconDefinitions ?? {})) if (d.iconPath && !existe(path.join(path.dirname(x.path), d.iconPath))) erros.push(`${x.path}: ícone de ${k} não existe`);
  } catch (e) { erros.push(`${x.path}: JSON inválido (${e.message})`); }
}

const SEGREDOS = [/AIza[0-9A-Za-z_-]{35}/, /gh[pousr]_[A-Za-z0-9]{36}/, /github_pat_\w{40,}/, /sk-(proj-|ant-)?[A-Za-z0-9_-]{32,}/, /[sr]k_live_\w{10,}/, /AKIA[0-9A-Z]{16}/, /eyJ[\w-]{15,}\.eyJ[\w-]{15,}\.[\w-]{10,}/, /-----BEGIN [A-Z ]*PRIVATE KEY/, /npm_[A-Za-z0-9]{36}/];
let js = 0;
for (const f of arquivos()) {
  const base = path.basename(f);
  if (base.startsWith("._") || base === ".DS_Store") { erros.push(`lixo do macOS: ${f}`); continue; }
  if (/^\.env($|\.(?!example$))/.test(base)) { erros.push(`arquivo de ambiente no repositório: ${f}`); continue; }
  if (/\.(png|jpe?g|gif|webp|ico|vsix|woff2?|ttf|pdf)$/i.test(f)) continue;
  const t = readFileSync(path.join(raiz, f), "utf8");
  if (SEGREDOS.some((r) => r.test(t))) erros.push(`parece haver uma chave em ${f}`);
  if (/\.(js|cjs)$/.test(f)) { js++; const r = spawnSync(process.execPath, ["--check", path.join(raiz, f)], { encoding: "utf8" }); if (r.status) erros.push(`erro de sintaxe em ${f}: ${r.stderr.split("\n").find((l) => l.includes("Error")) ?? ""}`); }
}

// comando declarado que nenhum arquivo registra não faz nada quando é clicado
if (pkg.main && c.commands?.length) {
  const require = createRequire(import.meta.url);
  let codigo = ""; try { codigo = readFileSync(require.resolve(path.join(raiz, pkg.main)), "utf8"); } catch { /* já avisado */ }
  for (const f of arquivos()) if (/\.(js|ts)$/.test(f)) codigo += readFileSync(path.join(raiz, f), "utf8");
  for (const x of c.commands) if (!codigo.includes(x.command)) erros.push(`o comando ${x.command} está declarado, mas nenhum código o registra`);
}

console.log(`${pkg.publisher}.${pkg.name} ${pkg.version}: ${js} arquivos JS, ${snippets} snippets, ${(c.themes ?? []).length} temas, ${(c.commands ?? []).length} comandos`);
for (const a of avisos) console.log(`aviso: ${a}`);
for (const e of erros) console.error(process.env.GITHUB_ACTIONS ? `::error::${e}` : `erro: ${e}`);
if (erros.length) process.exit(1);
console.log("tudo certo");
