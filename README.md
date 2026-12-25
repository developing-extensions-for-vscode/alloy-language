<p align="center">
  <img src="icone.png" alt="Logo Alloy para VS Code" width="128">
</p>

<h1 align="center">Alloy para VS Code</h1>

<p align="center">Suporte completo à linguagem Alloy (<code>.al</code>): realce, servidor de linguagem, custo de cada ação e depuração.</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=EstevamSouza.alloy-language"><img alt="Visual Studio Marketplace" src="https://img.shields.io/badge/Marketplace-1.3.0-0078D4"></a>
  <a href="https://github.com/estevam5s/alloy-language/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/estevam5s/alloy-language/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="VS Code" src="https://img.shields.io/badge/VS%20Code-1.75.0%2B-2C2C32">
  <img alt="Licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-2C2C32">
</p>

<p align="center">
  <a href="https://marketplace.visualstudio.com/items?itemName=EstevamSouza.alloy-language">Marketplace</a> ·
  <a href="https://lojaextensoes.sysresearch.com.br/itens/EstevamSouza.alloy-language">Encaixe</a> ·
  <a href="CHANGELOG.md">Mudanças</a> ·
  <a href="https://github.com/estevam5s/alloy-language/issues">Problemas</a>
</p>

## Índice

- [Em números](#em-números)
- [Instalação](#instalação)
- [O princípio: ela não reimplementa a linguagem](#o-princípio-ela-não-reimplementa-a-linguagem)
- [Enquanto você escreve](#enquanto-você-escreve)
- [Rodar e medir](#rodar-e-medir)
- [Depurar: F5](#depurar-f5)
- [Os 83 comandos](#os-83-comandos)
- [O painel lateral](#o-painel-lateral)
- [Atalhos](#atalhos)
- [177 snippets](#177-snippets)
- [Tarefas e alloy.toml](#tarefas-e-forgetoml)
- [Três temas de cor](#três-temas-de-cor)
- [A barra de status](#a-barra-de-status)
- [Os testes no painel do editor](#os-testes-no-painel-do-editor)
- [Configuração](#configuração)
- [Se algo não funcionar](#se-algo-não-funcionar)
- [O que ela não faz](#o-que-ela-não-faz)
- [Como funciona](#como-funciona)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Perguntas frequentes](#perguntas-frequentes)
- [Desenvolvimento](#desenvolvimento)
- [Publicação e CI](#publicação-e-ci)
- [Outras extensões do autor](#outras-extensões-do-autor)
- [Problemas e sugestões](#problemas-e-sugestões)
- [Licença](#licença)

## Em números

| | |
|---|---|
| Atalhos de código | 177 |
| Linguagens dos atalhos | Alloy |
| Comandos | 83 |
| Temas de cor | 3 (1 claro, 2 escuros) |
| Definições de ícone | 1 |
| Extensões de arquivo reconhecidas | 1 |
| Configurações | 18 |
| Bibliotecas de terceiros | 1 |
| Roda código no editor | sim |
| VS Code mínimo | 1.75.0 |
| Versão | 1.2.1 |

## Instalação

No VS Code, abra o painel de extensões (`Ctrl+Shift+X`), procure por **Alloy Language** e clique em **Instalar**. Pelo terminal:

```bash
code --install-extension EstevamSouza.alloy-language
```

Também dá para baixar o `.vsix` nas [releases](https://github.com/estevam5s/alloy-language/releases) ou na [página da extensão na Encaixe](https://lojaextensoes.sysresearch.com.br/itens/EstevamSouza.alloy-language) e usar **Instalar do VSIX** no menu do painel de extensões.

## O princípio: ela não reimplementa a linguagem

Toda análise, erro, complexidade, custo, formatação, autocompletar, é
feita pela **CLI**, e a extensão só desenha o resultado.

Não é preguiça: é a única forma de o editor, o terminal e o CI nunca
discordarem. Uma segunda implementação em TypeScript divergiria da
primeira no dia em que a linguagem ganhasse um nó novo, e você veria um
erro no editor que o `alloy check` não confirma, ou, pior, o
contrário. **Há um teste que proíbe um lexer ou um parser aparecer
aqui.**

## Enquanto você escreve

### Erro sublinhado, a cada tecla

O servidor de linguagem (`alloy lsp`) analisa a cada mudança, e
guarda a última análise boa, então autocompletar e hover continuam
funcionando **no meio de um erro de sintaxe**, que é justamente quando
você mais precisa deles.

O código do erro (`AL0601`) vira link para a explicação, e há correção
rápida onde o analisador sabe o que fazer.

### Hover com exemplo que roda

Parar o mouse numa palavra reservada mostra o que ela faz **e três
linhas de código**. Dizer é metade, os 113 exemplos são executados por
um teste a cada mudança do repositório, porque um exemplo de
documentação que não compila ensina errado.

O mesmo vale para os mais de 90 módulos e as 231 funções embutidas: hover traz a
assinatura e o que a função faz, lido do próprio código.

### Big-O acima de cada ação

`O(n²)` aparece enquanto se escreve, com o motivo no hover, *"dois
laços aninhados, linhas 4 e 7"*, e a sugestão do que fazer. Configure o
limiar em `alloy.complexidade.avisarAcimaDe`.

### Quanto cada `adopt` custa

Ao lado da linha: `Arcane.Math` traz 52 símbolos, e um programa que só
queria `sqrt` paga por todos. Use `adopt Arcane.Math.{sqrt}` e veja o
número cair.

## Rodar e medir

| | |
|---|---|
| `Ctrl+F5` | roda no terminal |
| `Ctrl+Shift+F5` | roda capturando tudo, com cronômetro |
| | `--debug`: tokens, AST e traceback completo |
| | repetir N vezes: média, **mediana e p95** |

A mediana e o p95 estão lá porque a média sozinha esconde a pausa do
coletor de lixo, uma execução em vinte que demora dez vezes mais
desaparece na média e aparece no p95.

E há `Observar e reexecutar ao salvar`, para quem itera.

## Depurar: F5

Clique na margem e aperte **F5**. Não é preciso escrever `launch.json`.

| No painel | O que se vê |
|---|---|
| **Variáveis** | o escopo onde você parou, do mais próximo ao global, vault e cluster abrem em árvore |
| **Pilha de chamadas** | quem chamou quem; clicar leva ao lugar certo do arquivo certo |
| **Console de depuração** | qualquer expressão Alloy, avaliada **no quadro onde você parou** |
| `F11` · `F10` · `Shift+F11` | entrar · passar por cima · sair da ação |

```alloy
// Pare na linha do 'yield' e escreva no console:
total * 2 + len(nome)
[n * n cycle n in itens]
```

Três coisas que ele faz e que não são óbvias:

- **Uma parada em comentário é movida** para a próxima linha
  executável, e o painel mostra onde ficou. Uma parada que nunca
  dispara, mostrada acesa, é o pior dos dois mundos. A pergunta "o que
  é linha executável" é respondida pelo mesmo módulo que a cobertura
  usa, duas definições divergiriam.
- **As 228 embutidas não aparecem** no painel de variáveis. Elas vivem
  no escopo global, e despejá-las enterra as três variáveis que você
  parou para ver.
- **Avaliar usa o quadro escolhido**, e não o global: é justamente para
  as variáveis locais que a diferença importa.

O adaptador é `alloy dap`, um processo que fala **Debug Adapter
Protocol** no stdio, o mesmo protocolo que qualquer editor moderno
fala. A extensão só diz ao VS Code qual processo iniciar; a máquina de
depuração mora na linguagem, e por isso serve Neovim, Helix e Emacs
também.

Para depurar onde não há interface gráfica, por `ssh`, num container ,
o comando **Depurar no terminal** roda `alloy debug`, que é passo a
passo em texto.

## Os 83 comandos

Abra a paleta (`Ctrl+Shift+P`) e digite **Alloy**.

**Novidades da 1.2.0** · abra **Alloy: Novidades da 1.2.0** para ver
tudo num menu.

| Comando | Para quê |
|---|---|
| **Adotar um módulo…** | procura entre 98 módulos pelo que cada um faz ("planilha", "bot") e escreve o `adopt` no lugar certo |
| **Rodar a seleção** | só o trecho marcado, com os `adopt` do arquivo |
| **Segurança** (arquivo ou projeto) | sublinha chave escrita no código, SQL concatenado e outros riscos, com a opção de silenciar a regra na linha |
| **Esta mudança quebra quem usa?** | compara o arquivo com o último commit e diz se a versão precisa subir |
| **Testes do projeto…** | todos, em paralelo, só os que falharam, os mais lentos, com cobertura ou com relatório para o CI |
| **Métricas de objetos** e **Diagrama de classes** | cheiros de SOLID e o desenho em Mermaid |
| **Onde este programa roda?** | servidor, navegador, WASI, função ou placa |
| **Como se escreve?** | a gramática, com exemplo aceito pelo parser |
| **Por dentro do compilador…** | percurso, HIR, MIR, SSA e LIR |
| **Quem adota quem** · **Pacotes da árvore e conflitos** | imports, ciclos e faixas incompatíveis |
| **Bot de Telegram…** | criar, conversar no terminal sem token, rodar, diagnosticar |
| **Versões da linguagem…** | ver, atualizar, instalar outra ao lado, fixar no projeto |
| **Publicar um pacote…** | empacotar, assinar, publicar e retirar uma versão |
| **Rodar um script do alloy.toml…** · **Empacotar o programa** · **Por que este pacote está instalado?** | o dia a dia do projeto |

Alguns pedem o Alloy 1.2.0. Se a versão instalada não tiver o
comando, a extensão avisa e oferece atualizar.

**Executar**, rodar · rodar e medir · rodar com `--debug` · medir N
execuções · depurar · observar e reexecutar · avaliar expressão ·
perfilar (tempo por ação) · medir desempenho (bench)

**Aprender**, **abrir a documentação do símbolo sob o cursor**
(`Shift+F1`) · **as 113 palavras da linguagem** (com o exemplo que roda,
e o botão de inserir) · **usar o tema de cores do Alloy** ·
**idioma das mensagens** (português / inglês)

**Qualidade**, verificar erros · formatar · lint · corrigir o que dá ·
rodar os testes · rodar o Crucible · **cobertura** (quais linhas os
testes rodaram) · **cobertura mínima** (reprova abaixo de N%) · analisar
complexidade · tabela de referência do Big-O · *por que isto é assim?*

**Servidor**, **subir o servidor** (Kiln ou Vitrine, descobrindo a
entrada pelo `alloy.toml` ou pelo arquivo aberto) · **parar** ·
**reiniciar** · **abrir no navegador**. O servidor ganha terminal
próprio e um indicador na barra de status: o terminal do `run` é
reaproveitado entre execuções, e um servidor morando nele seria morto
pela próxima execução sem avisar.

**Converter**, **este arquivo**, **a seleção** ou **uma pasta inteira**
de Python, JavaScript ou TypeScript para Alloy. O resultado abre ao
lado, e a notificação conta quantos `TODO(converter)` ficaram, uma
tradução com doze buracos anunciada como "pronta" ensina a confiar no
que não devia. Converter a seleção não grava arquivo nenhum.

**Vitrine**, subir o painel recarregando ao salvar · *por que não
sobe?* (o diagnóstico, da causa mais provável para a menos)

**DevOps**, **gerar artefatos** (Dockerfile, compose, CI, Kubernetes,
Helm, Terraform, nginx, Prometheus, SBOM, segredos) · *o que falta para
subir?*

**Projeto**, novo projeto (os modelos vêm da própria CLI) ·
inventário · gerar documentação · ver o `alloy.toml` · limpar caches

**Pacotes**, instalar dependências · acrescentar · procurar no registro
· instalados · desatualizados · árvore de dependências

**Bancos**, nova conexão · testar · atualizar · remover · inserir o
código no editor

**Entender**, explicar um código de erro · todos os 219 códigos · ver
os tokens · ver a árvore sintática · abrir o REPL · abrir a documentação
· reiniciar o servidor de linguagem

## O painel lateral

Um ícone do Alloy na barra de atividades, com duas árvores:

**Conexões**, seus bancos, testados pelo `Arcane.Forge`, o mesmo módulo
que o seu código usa. **A senha vai para o cofre do sistema**, nunca
para o `settings.json`, que costuma acabar num repositório.

**Ferramentas**, nove grupos, a um clique: Executar, Qualidade,
Vitrine, Telegram, DevOps, Complexidade, Pacotes, Inspecionar e Projeto.

A árvore é **estática** de propósito: nada nela consulta o disco nem
roda processo ao abrir. Um painel que trava enquanto o editor carrega é
pior que um painel ausente. E o que precisa de um `.al` aberto fica
**apagado** em vez de sumir, um item que desaparece parece defeito, um
item apagado ensina quando ele serve.

## Atalhos

| | |
|---|---|
| `Ctrl+F5` | rodar |
| `Ctrl+Shift+F5` | rodar e medir |
| `Ctrl+Alt+O` | analisar complexidade |
| `Ctrl+Alt+T` | rodar os testes deste arquivo |
| `Ctrl+Alt+Enter` | rodar só a seleção |
| `Ctrl+Alt+A` | adotar um módulo |
| `Shift+F1` | abrir a documentação do símbolo sob o cursor |

No macOS, `Cmd` no lugar de `Ctrl`.

## 177 snippets

Cobrem a linguagem inteira: `action`, `blueprint` com visibilidade e
sobrecarga de operadores, `record`, `enum`, `trait`, `match`/`point`,
pipelines, `stream action`, rotas do Kiln, suítes do Crucible e modelos
do Forge.

E o que a linguagem ganhou desde a primeira versão da extensão:

| Digite | Sai |
|---|---|
| `type` · `typeu` · `opaque` | tipo com regra (`where`), união de literais e tipo opaco |
| `tupla` · `conjunto` · `dec` | `Tuple<A, B>`, o literal `{1, 2}` e o decimal exato `19.99d` |
| `cyclekv` · `cyclelabel` | laço sobre chave e valor; `halt fora` com rótulo |
| `defer` · `parallel` · `parallelp` · `async` | limpeza na saída; threads; processos; `async`/`await` |
| `promises` · `invariant` · `overload` · `bpgen` | contrato, invariante, sobrecarga e blueprint genérico |
| `adoptraiz` · `adoptall` · `relayfrom` | `adopt @/…`, `adopt * from`, fachada com `relay {…} from` |
| `resultado` · `quadro` | a falha como valor; `>> onde`/`agrupar`/`resumir`/`ordenar` |

Os que chegaram com a 1.2.0:

| Digite | Sai |
|---|---|
| `resto` · `recordinv` · `genericofuncao` | parâmetro do resto, `record` com invariante, itens conferidos pelo tipo |
| `kseguro` · `khttps` · `ksessoes` · `kproxy` · `kwsgi` · `kcors` · `ktest` | Kiln: cabeçalhos e CSRF, certificado automático, sessão que dura, proxy, WSGI, CORS, teste de rota |
| `tgbot` · `tgconversa` · `tgbanco` | bot de Telegram, conversa em etapas, memória no banco |
| `assinar` · `fichaacesso` · `passkey` · `openid` · `csp` · `auditarsite` · `certificado` · `dependencias` | assinatura, token, chave de acesso, login com Google, política de conteúdo e auditorias |
| `cfuzz` · `cidaevolta` · `cequivale` · `ccarga` · `cpares` · `couro` | testes que procuram o erro sozinhos |
| `fnuvem` · `vsoma` · `env` · `permitir` · `principal` · `adoptmod` | banco na nuvem, contador atômico, ambiente, silenciar regra |

Os que economizam mais tempo:

| Digite | Sai |
|---|---|
| `vitrine` | um painel completo, título, filtro, métricas, gráfico |
| `vcache` | `mark @V.cache`, obrigatório num painel, que roda inteiro a cada clique |
| `vform` | um formulário, cujos valores só chegam no envio |
| `vteste` | testar uma página sem navegador |
| `kupload` | receber arquivo, com as três recusas de segurança |
| `ksse` | uma resposta que não termina (o servidor empurra) |
| `kws` | WebSocket com sala |
| `btrans` | a operação inteira, ou nenhuma |
| `bupsert` | insere ou atualiza, sem duplicar |
| `bincr` | a baixa de estoque **no banco**, não na memória |
| `bagg` | relatório agrupado, sem escrever SQL |
| `bpag` | listagem paginada, com total e número de páginas |
| `bbusca` | busca textual FTS5, `LIKE %x%` varre a tabela inteira |
| `bmig` | uma migração, com ida e volta |
| `snapshot` | instantâneo, para o que é grande demais para escrever à mão |
| `cbanco` | um teste que grava e não é visto pelo seguinte |

Digite o começo e `Tab`.

**Há um teste que compila os 177.** Um snippet que não compila é pior
que um snippet ausente: ele ensina sintaxe errada, e quem o usa
acredita.

## Tarefas e alloy.toml

Cada `[scripts]` do `alloy.toml` aparece em **Terminal, Executar tarefa**,
junto de conferir, testar, formatar e varrer a segurança. No
`tasks.json`:

```json
{ "type": "alloy", "comando": "test", "argumentos": ["--paralelo"] }
```

No próprio `alloy.toml` o editor completa as seções e as chaves, e depois
de `// al: permitir` ele oferece o nome das regras.

## Três temas de cor

`Alloy Escuro`, `Alloy Claro` e `Alloy Meia-noite`, na lista de temas do
VS Code ou pela paleta, em *usar o tema de cores do Alloy*. O azul é a cor
principal, e cada família de palavra reservada tem a cor dela.

![Os três temas: Escuro, Claro e Meia-noite](https://raw.githubusercontent.com/estevam5s/alloy-language/main/docs/temas.png)

Eles pintam a janela inteira (abas, busca, terminal, Git, depurador e
testes) e também servem para as outras linguagens.

Eles são **gerados da gramática**, e o gerador recusa rodar se um dos 49
escopos ficar sem cor. Um tema escrito à mão pinta o que o autor lembrou,
e o que ele esquece herda a cor do tema anterior: o sintoma é `record` e
`enum` saindo cinza no meio de código colorido, o mesmo defeito que a
gramática gerada existe para não ter.

Três escolhas que se notam ao usar:

- as **onze palavras do Kiln** têm cor própria. Elas são contextuais, e
  quem lê precisa ver num relance que aquele `route` é a palavra do
  framework e não o nome de uma variável, que continua permitido.
- o **pipeline** (`>>`) não tem a cor de `+`. É a sintaxe que mais
  distingue a linguagem, e ela merece o destaque.
- o **claro não é o escuro invertido**. O azul claro do código dá contraste
  2,2:1 sobre branco, onde a WCAG pede 4,5:1; ali ele vira `#1450B8`. É a
  mesma decisão que a Vitrine já tinha tomado.

## A barra de status

Antes havia um botão de rodar, e mais nada, os 83 comandos viviam na
paleta, e **a paleta só serve a quem já sabe que o comando existe**.

Agora ela responde cinco perguntas que se fazem o tempo todo:

| item | pergunta |
|---|---|
| `Alloy 1.0.0` | qual interpretador está sendo usado? |
| `▷` | rodar este arquivo |
| `sem erros` / `⊗ 2 5` | este arquivo está limpo? |
| `O(n²)` | a ação onde o cursor está custa quanto? |
| `12/12` | os testes passam? |

Três decisões:

**O item principal abre um menu, e não um comando.** Ele é o índice do
que a extensão faz, o lugar onde se *descobre*, que é o que a paleta
não é. São seis grupos: Rodar, Conferir, Testar, Entender, Projeto e
Ajuda.

**A complexidade é a da ação do cursor, e não do arquivo.** "Este
arquivo tem um O(n²) em algum lugar" não ajuda ninguém; "a ação onde
você está é O(n²)" muda o que se escreve na linha seguinte.

**O fundo vermelho é só para erro.** Um aviso que pinta a barra de
vermelho ensina a ignorar o vermelho.

A dica do item principal mostra o **caminho do interpretador**. Ela
resolve a dúvida mais cara da extensão: por que o editor discorda do
terminal, quase sempre uma instalação velha no PATH.

## Os testes no painel do editor

O `alloy test` já existia e já era bom. O que faltava era ele
aparecer **onde se olha**: o painel de testes, com o triângulo ao lado
de cada `trial` e o erro na linha que falhou.

**Um item por `trial`, e não por arquivo.** "1 de 2 falhou" sem dizer
qual não serve para nada.

**A descoberta é por leitura, e não por execução.** Um painel que
precisa rodar a suíte para saber o que existe não serve: rodar é o que
se quer decidir *depois* de ver a lista.

**Um processo por arquivo.** O corredor do Alloy já roda o arquivo
inteiro, e subir um processo por teste custaria mais que os testes.

Um arquivo sem nenhum `trial` não vira item, um painel com trinta
arquivos vazios esconde os que importam.

## Configuração

| opção | padrão | |
|---|---|---|
| `alloy.caminho` | `""` | onde está o executável, se não estiver no PATH |
| `alloy.idioma` | `automatico` | idioma das mensagens (`pt` ou `en`), vale para o sublinhado E para o terminal |
| `alloy.reconhecerMicrosoft` | `true` | Entrega os `.al` do Business Central à extensão da Microsoft |
| `alloy.verificar` | `true` | sublinhar erros |
| `alloy.seguranca.aoSalvar` | `true` | procurar segredo e risco a cada vez que o arquivo é salvo |
| `alloy.servidor.ativo` | `true` | o servidor de linguagem |
| `alloy.servidor.log` | `""` | `verbose` para depurar o próprio LSP |
| `alloy.complexidade.mostrar` | `true` | Big-O acima das ações |
| `alloy.servidor.porta` | `8000` | a porta em que o servidor sobe |
| `alloy.servidor.host` | `127.0.0.1` | onde ele escuta, dentro de um container use `0.0.0.0`, senão o log diz "no ar" e o navegador não recebe nada |
| `alloy.servidor.abrirNavegador` | `true` | abrir o navegador depois de subir |
| `alloy.complexidade.avisarAcimaDe` | `O(n log n)` | a partir de onde marcar |
| `alloy.custoDeImport` | `true` | tamanho ao lado do `adopt` |
| `alloy.formatarAoSalvar` | `false` | `alloy fmt` ao salvar |
| `alloy.barra.principal` | `true` | o item que abre o menu com tudo |
| `alloy.barra.diagnosticos` | `true` | quantos erros e avisos há no arquivo |
| `alloy.barra.complexidade` | `true` | o custo da ação onde o cursor está |
| `alloy.barra.rodar` | `true` | o botão de rodar |
| `alloy.barra.testes` | `true` | o resultado da última execução |

Uma barra cheia é uma barra que ninguém lê, desligue o que não usar.

## Se algo não funcionar

**O arquivo `.al` é da Microsoft ou do Alloy?** A AL, do Business Central
(`ms-dynamics-smb.al`), usa a mesma extensão. Com as duas instaladas, cada
arquivo abre na linguagem em que foi escrito: decide o conteúdo e, num
arquivo vazio, o projeto (`alloy.toml` ou `app.json`). Para fixar uma
resposta só, escreva no `settings.json`:

```json
{ "files.associations": { "*.al": "alloy" } }
```

**"O projeto não foi criado"**, a mensagem agora traz o motivo real, e
o botão *Ver a saída completa* abre o que a CLI imprimiu.

**Sem autocompletar**, o painel de saída (canal `Alloy`) diz se o
servidor subiu. `Alloy: Reiniciar o servidor de linguagem` costuma
resolver.

**Sem Big-O**, ele só aparece em ações; um arquivo só de código de topo
não tem o que medir.

## O que ela não faz

- **Não formata enquanto você digita.** `alloy.formatarAoSalvar`
  liga a formatação ao salvar, e ela é desligada por padrão: formatador
  que reorganiza no meio da frase atrapalha mais que ajuda.
- **Não renomeia através de arquivos.** O `rename` do servidor vale
  dentro de um arquivo; o `adopt` cruzando módulos ainda é manual.
- **Não tem refatorações automáticas** além das correções rápidas que o
  analisador sabe provar.
- **Não depura mais de uma thread por vez.** A linguagem tem `thread` e
  `parallel`, mas o depurador sombreia `execute` no interpretador
  inteiro: apresentar N threads sem poder pará-las uma a uma seria uma
  interface que promete o que não cumpre.
- **Não tem breakpoint condicional** nem watchpoint. Parar e avaliar no
  console cobre o caso; a condição ainda é um `given` com `out`.

## Como funciona

É só um arquivo de dados que o VS Code aplica. Nenhum código roda.

```mermaid
flowchart LR
  A[Você escolhe na lista] --> B[VS Code lê o arquivo JSON]
  B --> C[Cores do editor, do código e do terminal]
```

## Estrutura do repositório

```text
alloy-language/
├── .github/               integração e publicação (1 arquivo)
├── guia/                  passo a passo da tela de boas-vindas (5 arquivos)
├── scripts/               conferência antes de publicar (1 arquivo)
├── snippets/              atalhos em JSON (1 arquivo)
├── src/                   código da extensão (22 arquivos)
├── syntaxes/              realce de sintaxe (1 arquivo)
├── themes/                temas de cor (3 arquivos)
├── CHANGELOG.md           o que mudou em cada versão
├── LICENSE                licença MIT
└── package.json           manifesto: nome, versão e o que a extensão oferece
```

## Perguntas frequentes

**Funciona no Cursor, Windsurf ou VSCodium?**

Esses editores usam outra loja. Baixe o `.vsix` nas [releases](https://github.com/estevam5s/alloy-language/releases) e use **Instalar do VSIX**. Não é testada neles.

**Como atualizo?**

O VS Code atualiza sozinho. Para forçar, abra a extensão no painel e clique em **Atualizar**.

**Como removo?**

`code --uninstall-extension EstevamSouza.alloy-language`

## Desenvolvimento

```bash
git clone https://github.com/estevam5s/alloy-language.git
cd alloy-language
npm install
node scripts/verificar.mjs   # confere arquivos, JSON, comandos e chaves esquecidas
npm run empacotar             # gera o .vsix
```

Para testar no editor, abra a pasta no VS Code e aperte `F5`, ou instale o `.vsix` gerado com `code --install-extension alloy-language-1.2.0.vsix`.

## Publicação e CI

Cada envio para a `main` passa pelo [GitHub Actions](.github/workflows/ci.yml): confere a extensão, compila e gera o pacote.

Uma tag de versão publica:

```bash
npm version patch            # sobe a versão e cria a tag
git push --follow-tags
```

Se a versão do `package.json` ainda não saiu, crie só a tag: `git tag v1.2.0 && git push origin v1.2.0`.

O fluxo envia o `.vsix` e o código para a [Encaixe](https://lojaextensoes.sysresearch.com.br), que publica no Visual Studio Marketplace, e cria a release aqui com o pacote anexado. O repositório não guarda senha: a loja confere a identidade que o próprio GitHub assina em cada execução e só aceita a extensão deste repositório. Antes de criar a tag, escreva a versão nova no [CHANGELOG.md](CHANGELOG.md).

## Outras extensões do autor

| Grupo | Extensões |
|---|---|
| Atalhos de código | [NestJS Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nestjs-snippets-for-vscode) · [Fastify Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.fastify-snippets-for-vscode) · [Apollo Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.apollo-snippets) · [Ultimate Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.js-ultimate-snippets) · [CodeCraft C/C++ Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.codecraftcplusplussnippets) · [C and C++ Snippets](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.csnippetsforvscode) · [Emoji Programming Languages Badges](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.emoji-programming-languages-badges) |
| Temas e ícones | [The Best Themes for Programmers](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-themes-for-programmers) · [NestJS Full Color Theme](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nestjs-codes-vscode-theme) · [Slick Icon Theme](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.slick-icon-theme) · [PyTrack Themes](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pytrack-themes) |
| Python | [Python Project API](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.generate-python-project) · [Python Project Creator API Master](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pp-ai-api) · [PyTrack para VS Code](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pytrack) · [PyTrack Autocomplete](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pytrack-autocomplete) |
| Pacotes | [Nest Essentials](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nest-essentials) · [Pack Essentials](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.pack-extension-essentials) · [Node.js Full Pack](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.nodejs-full-pack) |
| Ferramentas | [Algorithm Complexity Analyzer Pro](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.algorithm-complexity-analyzer-pro) · [Emoji Commits](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.the-best-commited-for-vscode) · [TypeScript Docstrings](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.snippets-ts-docstrings) · [JavaScript Docstrings](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.snippets-js-docstrings) · [Barreira ._](https://marketplace.visualstudio.com/items?itemName=EstevamSouza.barreira-appledouble) |

## Problemas e sugestões

Abra uma [issue](https://github.com/estevam5s/alloy-language/issues) com a versão do VS Code, o que você fez e o que esperava ver. O que mudou em cada versão está no [CHANGELOG.md](CHANGELOG.md).

## Licença

[MIT](LICENSE).
