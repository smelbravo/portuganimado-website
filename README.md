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

O leitor consulta a API do Internet Archive e confirma os ficheiros públicos aprovados para cada ficha.

O protótipo não é afiliado ao Canal Portuganimado; o site Wix original permanece intacto. A imagem do logótipo é referência do site original. A ilustração da página inicial foi criada para este protótipo. Não é atribuída uma licença genérica de redistribuição aos cartazes/logótipos de terceiros.

## Editor local do Internet Archive

Executa npm start e abre http://127.0.0.1:8080/editor.html. Introduz o nome e o link de detalhes, escolhe Série se necessário e gera a ficha. Confirma o ano e o ID IMDb ou escolhe apenas os dados do Archive. Se a pesquisa falhar, experimenta o título original. Para reprodução, seleciona os ficheiros autorizados e confirma os direitos antes de guardar. Revê a seleção ao editar uma ficha. Sem confirmação, a ficha fica apenas para consulta.

O editor grava catalog.js. Testa com npm test e publica as alterações por Pull Request. No GitHub Pages o catálogo é apenas de leitura. As classificações e imagens dependem das fontes externas. O leitor usa os nomes aprovados e verifica novamente a lista pública ao abrir a ficha. Não há transcodificação local.

## Aplicação de edição e publicação

No Windows, abre **Abrir Editor.cmd** com o Node.js e o Git instalados e mantém a consola aberta. O editor abre numa janela do Edge em http://127.0.0.1:8094/editor.html. Também podes usar npm start e abrir o endereço local da consola seguido de /editor.html.

Em main sincronizada, usa a pesquisa para editar uma ficha ou gera uma nova. Guarda a ficha, revê os vídeos autorizados e usa **Rever alterações**. Após confirmação, o servidor local valida e envia apenas catalog.js para main com a conta Git configurada no computador. É necessário acesso de escrita. O Pages publica o commit. Se houver divergência, sincroniza primeiro o projeto. O editor público é só de consulta. O início de sessão Git é local e cada colaborador precisa de uma cópia do projeto.

## Episódios e créditos

O leitor aceita S01E02, T1.E02 e E02. Um número sem temporada é agrupado na primeira temporada. Os restantes ficheiros conservam o nome. As marcas de visualização e o avanço automático ficam guardados no navegador. Botões anterior e seguinte usam os ficheiros aprovados disponíveis no Archive por ordem numérica.

A ficha usa Cinemeta / IMDb e oferece uma ligação para o TMDB. A chave pessoal em Fontes de metadados permite consultar os votos e detalhes do TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB. Os créditos PT-PT são consultados pela API MediaWiki da Wiki Dobragens Portuguesas através das correspondências em dubbing.js. Atribuição e ligação à página original em cada ficha. Os créditos da obra podem abranger várias edições.

## Classificações no site e no editor

O workflow ratings.yml em main consulta TMDB e OMDb às 05:27 UTC e após alterações aos dados do catálogo. Usa os segredos de Actions TMDB_API_KEY e OMDB_API_KEY. O resultado público da branch metadata é ratings.json, indexado pelo identificador IMDb. O Pages e o editor consultam o mesmo ficheiro. Se a atualização falhar, mantém-se a versão anterior. A página de fontes também permite testar chaves opcionais durante a sessão.

Fontes: https://www.themoviedb.org/ e https://www.omdbapi.com/. Em caso de mudança de repositório, atualiza o endereço público em ratings.js e os segredos do GitHub.

Os cartazes são escolhidos por país e idioma em posters.js. Uma edição PT-PT confirmada tem prioridade sobre uma correspondência por idioma.

Cartazes de Medabots e Campeões: Oliver e Benji — Desafio Europeu consultados na Wiki Dobragens Portuguesas (wikidobragens.fandom.com). Alternativa de Medabots: TVmaze (https://www.tvmaze.com/). Os créditos dos cartazes aparecem nas fichas.

### Traduzir ou corrigir um episódio

1. Abre **Abrir Editor.cmd** na cópia local. Em **Editar fichas existentes**, procura a série e prime **Episódios**. Este atalho altera só os títulos. Mantém os ficheiros, as autorizações e o histórico de visualização.
2. Escolhe a temporada. **Por traduzir** mostra os que ainda estão em inglês. **Sem título** mostra os que só têm número. A pesquisa aceita o título ou o número. Cada ligação **Pesquisar** abre uma pesquisa externa com a série, temporada, episódio e título de referência.
3. **Atualizar pela API** consulta os últimos dados da sincronização diária (TMDB e TVmaze). As novas séries com identificação IMDb entram na sincronização após a publicação. Quando houver títulos da edição PT-PT no arquivo de Homem-Aranha, esses títulos têm prioridade sobre os da API.
4. Escreve só o nome no campo personalizado. Podes mudar de temporada sem perder o texto. **Automático** remove a escolha manual desse episódio depois de guardares. Um título personalizado prevalece sobre a atualização diária.
5. Usa **Guardar títulos**, **Rever alterações** e **Publicar no GitHub e Pages**. Para novas fichas, seleciona os vídeos, abre **Títulos dos episódios**, usa **Aplicar à ficha** e guarda a ficha normalmente.

Os nomes personalizados ficam em `catalog.js` no campo `episodeTitles`, com chaves como `1x2` para T1E2. Duas versões do mesmo episódio partilham o nome. O leitor acrescenta o prefixo «Episódio N — ». Em ficheiros sem temporada e número reconhecíveis, o editor não inventa uma associação.

### Formato e tipo de produção

Em **Editar fichas existentes**, carrega no botão com o formato e o tipo por baixo do título. Em **Formato** podes escolher Filme, Série, Minissérie, Curta, Especial, OVA. Em **Tipo de produção**, tens Animação, Anime, Live-action, Misto, Documentário, Outro. Também tens estes campos ao gerar uma ficha nova.

Cada campo começa em **Automático**. Para novas fichas, a pesquisa procura filmes e séries no Cinemeta. Confirma a correspondência para usar o formato e os géneros da API. Nas edições que já constavam do catálogo, a classificação de origem ajuda a distinguir a edição portuguesa de uma série completa. Por exemplo, a edição de Tintin — O Caso Girassol aparece como filme de animação e conserva os créditos da série.

Se corrigires apenas um campo, o outro continua automático. Para retirar uma correção, volta a escolher **Automático**. O atalho guarda só a classificação e conserva direitos, vídeos, metadados e traduções. Em seguida usa **Rever alterações** e **Publicar no GitHub e Pages**.
