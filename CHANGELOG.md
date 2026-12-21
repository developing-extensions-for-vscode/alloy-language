# Mudanças

## 1.1.1 (21/12/2026)

- Documentação refeita, com logo, índice e a lista completa do que a extensão oferece.
- Repositório próprio no GitHub, com conferência automática e publicação pela Encaixe.

A extensão tem numeração própria, como o pacote do PyPI: o Marketplace
não aceita publicar o mesmo número duas vezes. A linguagem continua
sendo a **DataForge 1.0.0**.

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
executados com `dataforge run`.

### Gramática e servidor de linguagem

A coloração é gerada de `tokens.py` e já reconhece as 81 palavras
reservadas, as contextuais (Kiln, verbos do Quadro, OOP) e o sufixo
decimal. Hover, autocompletar, diagnósticos e depurador vêm do
`dataforge lsp` e do `dataforge dap` instalados: atualizar a linguagem
(`dataforge atualizar`) atualiza o que eles sabem.

### Contagens

O README passou a dizer o que existe hoje: 113 palavras com exemplo que
roda, mais de 90 módulos, 231 funções embutidas e 219 códigos de erro.

### Empacotamento

Os arquivos `._*` que o macOS cria em volumes exFAT/FAT e o `.DS_Store`
ficam fora do `.vsix`.

## 1.0.0

Primeira publicação no Marketplace.
