# Portuganimado Website — demonstração independente

Uma proposta de redesign do catálogo de animação e dobragens em português de Portugal, preparada para continuar no Codex e publicar pelo GitHub Pages.

## Começar

Clona este repositório para o teu PC:

```powershell
cd "E:\Documentos\Meus projetos"
git clone https://github.com/smelbravo/portuganimado-website.git
cd portuganimado-website
npm test
npm start
```

Abre a pasta no Codex ou no teu editor favorito e navega até http://127.0.0.1:8080. O site não necessita de instalar pacotes ou compilar. Se já extraíste o ZIP, guarda-o como cópia de segurança antes de clonar para uma pasta vazia.

## Publicação GitHub Pages

O código está preparado para servir na raiz do repositório, sem `dist` e sem dependências do alojamento anterior.

A publicação é configurada em **Settings → Pages**, com **Deploy from a branch → main → / (root)**. Novos commits nessa branch serão publicados automaticamente.

Website: https://smelbravo.github.io/portuganimado-website/

O script `setup-github.ps1` foi mantido como ferramenta de criação inicial para uma cópia local ainda sem repositório. Como o repositório já existe, não o executes para a ligação atual: usa o comando `git clone` acima.

## Convidar o Portuganimado

No repositório GitHub, abre **Settings → Collaborators → Add people** e pesquisa a conta GitHub do membro responsável. Só ficarão com acesso de escrita depois de aceitar o convite. O teu utilizador mantém-se proprietário. Para controlo mais granular (equipas e papéis Read, Triage, Write, Maintain e Admin), considera criar uma organização GitHub e transferir o repositório quando ambos concordarem. Não foram adicionados colaboradores automaticamente.

## Estrutura

- `index.html`: estrutura HTML e navegação.
- `style.css`: responsividade, temas claro/escuro e modo TV.
- `app.js`: rotas, catálogo, fichas, favoritos, dados Archive e streaming.
- `metadata.js`: Cinemeta, TMDB e OMDb; metadados, nunca descoberta de streams.
- `movie-data.js`: informações de referência e IDs IMDb.
- `posters/`: cartazes; a ficha de cada título inclui a fonte.
- `scripts/`: servidor local e teste estático.
- `AGENTS.md`: orientações para o Codex.

## Metadados e vídeo

Cinemeta (Stremio) fornece informação por ID IMDb. O snapshot inclui dados consultados a 25/12/2026 e valores de referência de IMDb onde Cinemeta não devolveu resultados. A pontuação de Tintin — O Caso Girassol refere-se à série completa. Cartazes de Cinemeta/Metahub e versões portuguesas creditadas de SAPO Mag e Cinecartaz/Público. Sinopses editoriais em PT-PT.

O TMDB (pt-PT) e OMDb (IMDb, Rotten Tomatoes, Metacritic) podem ser configurados na página Fontes de metadados. As chaves permanecem somente na memória da página e são enviadas diretamente ao serviço respetivo. As integrações autenticadas requerem chaves do utilizador para serem testadas.

O player HTML5 integra a API do Internet Archive e permite streaming da amostra cinematográfica muda em domínio público Fred Ott Sneeze (1894). A lista de ficheiros/episódios dos títulos restantes é informação de inventário; a reprodução comercial continua por validar. Nenhum vídeo foi copiado para este repositório.

O protótipo não é afiliado ao Canal Portuganimado; o site Wix original permanece intacto. A imagem do logótipo é referência do site original. A ilustração da página inicial foi criada para este protótipo. Não é atribuída uma licença genérica de redistribuição aos cartazes/logótipos de terceiros.

## Editor local do Internet Archive

Executa npm start e abre http://127.0.0.1:8080/editor.html. Introduz o nome e o link de detalhes, escolhe Série se necessário e gera a ficha. Confirma o ano e o ID IMDb ou escolhe apenas os dados do Archive. Se a pesquisa falhar, experimenta o título original. Para reprodução, seleciona os ficheiros autorizados e confirma os direitos antes de guardar. Revê a seleção ao editar uma ficha. Sem confirmação, a ficha fica apenas para consulta.

O editor grava catalog.js. Testa com npm test e publica as alterações por Pull Request. No GitHub Pages o catálogo é apenas de leitura. As classificações e imagens dependem das fontes externas. O leitor usa os nomes aprovados e verifica novamente a lista pública ao abrir a ficha. Não há transcodificação local.
