# Mudanças

## 1.3.0 (25/12/2026)

### Novo

- **Terceiro tema, `Alloy Meia-noite`**, em fundo azul-marinho. Os três temas (Escuro, Claro e Meia-noite) agora pintam a janela inteira: abas, listas, busca, terminal, Git, depurador, testes, sugestões e notificações.
- Os temas também servem para as outras linguagens: Python, JavaScript, JSON, HTML, CSS e Markdown deixam de sair em uma cor só.
- Cada família de palavra tem a cor dela: controle e declaração em azul, erro, importação, tarefa assíncrona, dados, contrato, tipo, Kiln e teste. Todas com contraste de pelo menos 4,5:1, conferido por teste.
- As palavras de teste do Crucible (`trial`, `expect`, `fixture`, `setup`...) ganharam cor.

### Corrigido

- O nome de uma ação, de um `blueprint`, de um `record` ou de um `server` sai com cor própria na declaração. Antes, a ação parecia uma chamada e o resto ficava sem cor.
- `x.get()`, `self.type` e `v.match()` não são mais pintados como palavra reservada: depois do ponto é sempre membro.
- `route GET` e `mark @cache` voltaram a destacar o verbo e o decorador.
- Palavras que só valem em um lugar (`final`, `type`, `route`, `meta`...) não ganham mais cor de reservada quando são nome de variável ou chave.

## 1.2.2 (24/12/2026)

- **Convive com a AL da Microsoft.** O Business Central também usa `.al`. Com as duas extensões instaladas, cada arquivo abre na linguagem em que foi escrito, pelo conteúdo e pelo projeto (`alloy.toml` ou `app.json`). Desligue em `alloy.reconhecerMicrosoft`.
- Quem definiu `files.associations` para `*.al`, ou trocou a linguagem no canto da janela, manda.
- Num projeto do Business Central, o servidor do Alloy não sobe nem avisa nada.

## 1.2.1 (24/12/2026)

Primeira versão publicada com o nome novo, em dia com o **Alloy 1.2.1**.

## 1.2.0 (24/12/2026)

A linguagem mudou de nome: esta é a antiga **DataForge Language**, agora
**Alloy Language**. Os arquivos passam de `.df` para `.al`. Se você tinha
a antiga, desinstale-a.

Em dia com o **Alloy 1.2.0**, e funcionando com a 1.0.0.

### Novo

- **Adotar um módulo**: procura entre 98 módulos pelo que fazem e escreve o `adopt` no lugar certo.
- **Rodar a seleção**, com os `adopt` do arquivo.
- **Segurança**: segredo no código e padrão arriscado sublinhados ao salvar, com correção rápida para silenciar a regra na linha.
- **Esta mudança quebra quem usa?** compara com o último commit.
- **Testes do projeto**: paralelo, só os que falharam, os mais lentos, cobertura e relatório para o CI.
- Métricas de objetos, diagrama de classes, onde o programa roda, gramática com exemplos, fases do compilador, grafo de imports.
- Menus de Telegram, versões da linguagem e publicação de pacotes; Vercel nos artefatos de DevOps.
- Tarefas do VS Code, inclusive uma para cada `[scripts]` do `alloy.toml`.
- Autocompletar no `alloy.toml` e nas regras de `// al: permitir`.
- Guia de primeiros passos na tela de boas-vindas.
- 33 snippets novos (177 no total), todos conferidos pelo parser.

### Corrigido

- O tipo de tarefa `alloy` era declarado e nada o executava.
- "Instalar" e "Acrescentar um pacote" mandavam o arquivo aberto como se fosse nome de pacote.
- "Por que isto é assim?" chamava o comando que explica pacotes.
- "Rodar os testes" rodava só o Crucible.
- Saída com códigos de cor no meio do texto.
- Comando que a versão instalada não tem agora avisa e oferece atualizar.

## 1.1.1 (21/12/2026)

- Documentação refeita, com logo, índice e a lista completa do que a extensão oferece.
- Repositório próprio no GitHub, com conferência automática e publicação pela Encaixe.

A extensão tem numeração própria, como o pacote do PyPI: o Marketplace
não aceita publicar o mesmo número duas vezes. A linguagem continua
sendo a **Alloy 1.0.0**.

## 1.1.0

Em dia com o que a linguagem ganhou desde a primeira publicação.

### Snippets (de 123 para 144)

- Tipos: `type` (refinamento com `where`), `typeu` (união de literais),
  `opaque` (tipo opaco), `tupla` (`Tuple<A, B>`), `bpgen` (blueprint
  genérico).
- Valores: `conjunto` (`{1, 2}`) e `dec` (o decimal exato `19.99d`).
- Fluxo: `cyclekv` (laço sobre chave e valor), `cyclelabel` (`halt fora`
  com rótulo), `defer` de uma linha.
- Concorrência: `parallel`, `parallelp` (`parallel processos:`, um
  processo por chamada) e `async`/`await`.
- OOP: `promises` (pós-condição), `invariant` e `overload`.
- Módulos: `adoptraiz` (`adopt @/…`), `adoptall` (`adopt * from`) e
  `relayfrom` (fachada com `relay {…} from`).
- Biblioteca: `resultado` (`Arcane.Resultado`, a falha como valor) e
  `quadro` (`Arcane.Quadro` com `onde`, `agrupar`, `resumir`, `ordenar`).

Todos são conferidos pelo parser da linguagem a cada mudança do
repositório (`tests/test_editor.py`), e os que rodam sozinhos foram
executados com `alloy run`.

### Gramática e servidor de linguagem

A coloração é gerada de `tokens.py` e já reconhece as 81 palavras
reservadas, as contextuais (Kiln, verbos do Quadro, OOP) e o sufixo
decimal. Hover, autocompletar, diagnósticos e depurador vêm do
`alloy lsp` e do `alloy dap` instalados: atualizar a linguagem
(`alloy atualizar`) atualiza o que eles sabem.

### Contagens

O README passou a dizer o que existe hoje: 113 palavras com exemplo que
roda, mais de 90 módulos, 231 funções embutidas e 219 códigos de erro.

### Empacotamento

Os arquivos `._*` que o macOS cria em volumes exFAT/FAT e o `.DS_Store`
ficam fora do `.vsix`.

## 1.0.0

Primeira publicação no Marketplace.
