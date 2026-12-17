# Painel Cia Group · fluxo de caixa e fechamento

Aplicativo só de consulta para a diretoria. Ele mostra:

- o **Resultado**, lido da planilha do fluxo de caixa;
- o **Fechamento**, lido do Demonstrativo do Pacto.

Os números aparecem por **Cia Group** (as unidades Caxangá, Espinheiro e Casa Forte somadas), por unidade e pela **Ciabox**.

O desenho das telas é o do mockup aprovado.

## Como funciona

```
Celular ou computador  →  site (GitHub Pages)  →  servidor (Google Apps Script)  →  as duas planilhas
                          telas, sem números      confere a senha e lê              só leitura
```

- O **site** fica no GitHub. Ele não guarda senha nem números.
- O **servidor** é um projeto do Google Apps Script. Ele faz três coisas:
  - confere o usuário e a senha;
  - lê as duas planilhas;
  - devolve os números ao aplicativo.

  O servidor só tem permissão de **leitura**. Ele não consegue alterar as planilhas, nem por engano.
- As planilhas continuam sendo a base:
  - **CIA - Fluxo B2f CIA e B2F Negócios** (abas "Fluxo MMAAAA");
  - **Cia Group · Demonstrativo** (uma aba por empresa e a aba Classificações).

## O que tem nesta pasta

| Pasta / arquivo | Para que serve |
|---|---|
| `apps-script/Codigo.gs` | Servidor: login, sessão e leitura das planilhas |
| `apps-script/appsscript.json` | Permissões do servidor (só leitura) e fuso horário |
| `docs/` | O site que vai para o GitHub Pages |
| `docs/config.js` | Onde se cola o endereço do servidor (único ajuste obrigatório no site) |
| `docs/telas/` | As telas Resultado e Fechamento: o modelo (`.html`) e a lógica (`.js`) |
| `docs/sw.js` | Guarda os arquivos do site para abrir sem internet |

---

## Implantação, passo a passo

### 1. Servidor (Google Apps Script)

Faça tudo com uma **conta Google da empresa** que tenha acesso de leitura às duas planilhas. Use, de preferência, uma conta que não vai sair junto com uma pessoa.

1. Abra <https://script.google.com> e clique em **Novo projeto**. Dê o nome *Painel Cia Group · servidor*.
2. Apague o que estiver no arquivo `Código.gs` e cole todo o conteúdo de `apps-script/Codigo.gs`.
3. Ligue o arquivo de manifesto:
   1. Clique na engrenagem (**Configurações do projeto**).
   2. Marque **Mostrar o arquivo de manifesto "appsscript.json" no editor**.
   3. Volte ao editor, abra `appsscript.json` e troque o conteúdo pelo de `apps-script/appsscript.json`.
   4. Salve. Em **Serviços**, no menu da esquerda do editor, deve aparecer **Sheets**. É o serviço do Google que lê as planilhas só com permissão de leitura. Se não aparecer, clique no **+** ao lado de **Serviços**, escolha **Google Sheets API** e clique em **Adicionar**.
4. Crie o acesso:
   1. Em **Configurações do projeto → Propriedades do script**, clique em **Adicionar propriedade do script**.
   2. Crie `USUARIO` com o nome de usuário da diretoria (por exemplo `diretoria`).
   3. Crie `SENHA_NOVA` com a senha escolhida.
   4. Clique em **Salvar propriedades do script**.
5. Guarde a senha:
   1. No editor, escolha a função **configurarSenha** na lista do topo e clique em **Executar**.
   2. Na primeira vez, o Google pede autorização. Aceite: são só permissões de leitura das planilhas e do Drive.
   3. O registro deve mostrar *"Senha nova guardada"*. A propriedade `SENHA_NOVA` some sozinha, e fica guardado só um código da senha.
6. Confira a leitura:
   1. Escolha a função **testar** e clique em **Executar**.
   2. O registro mostra os meses lidos, o resultado do último mês e os avisos da planilha.
7. Publique:
   1. Clique em **Implantar → Nova implantação**.
   2. Na engrenagem, escolha o tipo **App da Web**.
   3. Em **Executar como**, deixe **Eu**.
   4. Em **Quem pode acessar**, escolha **Qualquer pessoa**.
   5. Clique em **Implantar**.
   6. Copie o **URL do app da Web** (termina em `/exec`).

   *Quem pode acessar = Qualquer pessoa* não deixa ninguém ver os números. Só significa que o aplicativo consegue falar com o servidor sem pedir conta Google. Os números só saem depois que o servidor confere usuário e senha.

### 2. Site (GitHub Pages)

1. Crie um repositório na conta ou organização da empresa, por exemplo `painel-cia-group`, e envie todos os arquivos desta pasta.
2. Abra `docs/config.js` e troque `COLE_AQUI_O_ENDERECO_DO_APPS_SCRIPT` pelo endereço `/exec` copiado no passo 1.7. Salve com um commit.
3. Ligue o Pages:
   1. No repositório, vá em **Settings → Pages**.
   2. Em **Build and deployment**, escolha **Deploy from a branch**.
   3. Escolha a branch `main` e a pasta `/docs`.
   4. Clique em **Save**.

   Em um ou dois minutos o endereço aparece no topo da página, no formato `https://NOME-DA-CONTA.github.io/painel-cia-group/`.
4. Abra o endereço, entre com o usuário e a senha e confira os números.

> **Repositório público ou privado?** No plano gratuito do GitHub, o Pages só funciona com repositório **público**.
>
> O código deste aplicativo não tem senha nem números, então pode ficar público. Quem vê o código não consegue ver os dados.
>
> Se a empresa quiser o repositório privado, há duas saídas:
> - assinar o **GitHub Team**;
> - publicar a mesma pasta `docs` no **Cloudflare Pages**, que é gratuito com repositório privado.

### 3. Instalar nos aparelhos

- **Android (Chrome):** abra o endereço, toque no menu de três pontos e em **Instalar aplicativo**.
- **iPhone (Safari ou Chrome):** toque em **Compartilhar** e escolha **Adicionar à Tela de Início**.
- **Computador (Chrome ou Edge):** clique no ícone de instalar, no fim da barra de endereço.

O botão **Instalar aplicativo**, na barra lateral, mostra essas instruções. No Android e no computador, ele abre a instalação direto.

---

## Rotina da planilha (diretora financeira)

Nada muda na forma de trabalhar. O painel relê as planilhas sozinho sempre que o arquivo é alterado.

- **Fluxo de caixa:** cada mês tem uma aba `Fluxo MMAAAA` (por exemplo `Fluxo 012027`).
  - Para criar o mês novo, copie a aba do mês anterior e renomeie.
  - O painel procura as linhas pelo nome que está na coluna A (Saldo Anterior, Saldo Atual, Resultado, Previsto fechamento, Resultado s/ retirada, C/C e Caixa, Aplicação, Titulo e Garantia e os bancos de cada bloco).
  - Procura as colunas pelo nome da unidade (Grupo Cia, Cia Caxangá, Cia Espinheiro, Cia Casa Forte, Ciabox).
  - Por isso, mudar a posição de uma coluna não atrapalha. Trocar o nome de uma linha ou coluna atrapalha.
- **Demonstrativo do Pacto:** cole o relatório de cada empresa na aba dela, nas colunas A a D, como explica a aba *Como preencher*.
  - Se aparecer um código novo, classifique-o na aba **Classificações** (grupo).
- **Mês parcial:** o mês corrente aparece como *Parcial* até terminar. O painel abre sempre no último mês encerrado.
- O **Fechamento** só aparece quando o demonstrativo de todos os meses do período está colado. Nada é estimado.

Quando algo foge do padrão, o painel não trava: mostra **Avisos da planilha** na barra lateral, com a explicação. Por exemplo:

- uma célula com erro (`#REF!`);
- uma aba de mês faltando;
- o total do grupo diferente da soma das unidades;
- um código sem classificação.

## Trocar a senha

1. No Apps Script, vá em **Configurações do projeto → Propriedades do script**.
2. Crie de novo a propriedade `SENHA_NOVA` com a senha nova e salve.
3. Rode a função **configurarSenha**. Se não rodar, a troca acontece no próximo acesso de qualquer pessoa.

Todo mundo é desconectado e entra com a senha nova.

Troque a senha sempre que alguém deixar a diretoria. Não mande a senha em grupo de mensagens.

O nome de usuário fica na propriedade `USUARIO`. Ele não diferencia maiúsculas nem acentos. A senha diferencia.

## Segurança, em resumo

- A senha nunca fica no GitHub, no site, na planilha ou no aparelho. O servidor guarda só um código dela.
- Depois de entrar, o aparelho recebe uma sessão assinada que vale **7 dias**.
- O servidor só tem permissão de leitura nas planilhas.
- Para abrir sem internet, o aparelho guarda a última leitura. O botão **Sair** apaga essa leitura e a sessão.

### Bloqueio por senha errada

O bloqueio foi pensado para muitas pessoas usando o mesmo acesso:

- **Por aparelho:** depois de **5 erros seguidos**, fica bloqueado **só o aparelho de quem errou**, por **15 minutos** contados do último erro. As outras pessoas entram normalmente.
- **Limite geral:** se somarem **40 erros em uma hora**, de todos os aparelhos juntos, novas entradas param até a hora seguinte. Isso só acontece se alguém estiver tentando adivinhar a senha.
- **Quem já entrou** continua usando o painel durante qualquer bloqueio. O bloqueio vale só para entrar.
- Faltando 2 tentativas, o aplicativo avisa quantas restam naquele aparelho.

Os números podem ser mudados sem mexer no código e sem publicar de novo:

1. No Apps Script, vá em **Configurações do projeto → Propriedades do script**.
2. Crie a propriedade com o número desejado.

Sem a propriedade, vale o padrão.

| Propriedade | Padrão | O que faz |
|---|---|---|
| `TENTATIVAS_POR_APARELHO` | 5 | erros seguidos antes de bloquear o aparelho |
| `MINUTOS_BLOQUEIO` | 15 | tempo de bloqueio do aparelho |
| `LIMITE_GERAL_POR_HORA` | 40 | erros de todos os aparelhos numa hora antes de parar novas entradas |
| `DIAS_SESSAO` | 7 | dias até o aplicativo pedir a senha de novo |

A função **configurarSenha** mostra no registro os números em uso.

## Atualizar o aplicativo

- **Servidor:**
  1. Cole o `Codigo.gs` novo.
  2. Vá em **Implantar → Gerenciar implantações** e clique no lápis.
  3. Em **Versão**, escolha **Nova versão** e clique em **Implantar**.

  Assim o endereço `/exec` continua o mesmo. Uma *Nova implantação* criaria outro endereço.
- **Site:**
  1. Altere os arquivos no GitHub.
  2. Aumente a versão em `docs/sw.js` (linha `VERSAO`) para os aparelhos instalados pegarem a versão nova.
- **Telas:** o modelo de cada tela está em `docs/telas/*.html` e a lógica em `docs/telas/*.js`. A explicação da sintaxe está no começo de `docs/dc.js`.

## Problemas comuns

| O que aparece | O que fazer |
|---|---|
| "Falta configurar o endereço do servidor no arquivo config.js" | Cole o endereço `/exec` em `docs/config.js` (passo 2.2). |
| "O acesso ainda não foi configurado" | Crie `USUARIO` e `SENHA_NOVA` nas Propriedades do script e rode `configurarSenha`. |
| "Sua sessão terminou" | Passaram os dias da sessão ou a senha foi trocada. Entre de novo. |
| "Muitas tentativas erradas neste aparelho" | Espere o tempo do bloqueio (15 minutos, se não foi mudado). Os outros aparelhos não são afetados. |
| "ReferenceError: Sheets is not defined" ao rodar `testar` | Falta ligar o serviço Sheets: veja o passo 1.3. |
| "O servidor não conseguiu ler as planilhas agora" | A conta que publicou o Apps Script precisa ter acesso às duas planilhas. Rode `testar` para ver o motivo no registro. |
| A opção "Qualquer pessoa" não aparece ao publicar | O Google Workspace da empresa está bloqueando. O administrador precisa liberar apps da Web para acesso externo, ou o servidor precisa ser publicado por outra conta com acesso às planilhas. |
| Os aparelhos instalados não mostram uma mudança no site | Aumente a versão em `docs/sw.js` e abra o aplicativo de novo. |

## Ainda não faz (próximas etapas)

- Guardar uma cópia de cada mês fechado e avisar quando a planilha mudar depois do fechamento. Esta versão mostra só a data da última alteração do arquivo.
- Avisar quando a planilha passar do prazo combinado sem atualização.
- Ler as abas antigas "Saldo MMAAAA", anteriores a out/2025.
