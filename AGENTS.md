# Portuganimado Website

Projeto independente de redesign do Canal Portuganimado, mantido por Samuel Bravo (Smel).

## Trabalhar neste repositório
- Aplicação estática HTML, CSS e JavaScript; sem dependências nem backend obrigatório.
- Executar `npm start` para pré-visualizar em http://127.0.0.1:8080 e `npm test` antes de publicar.
- Manter os caminhos relativos, a publicação GitHub Pages na raiz de `main`, o tema escuro predefinido, o tema claro opcional, a interface PT-PT e o modo TV.
- Preservar favoritos, pedidos, votos e preferências locais; não são contas nem dados partilhados.
- `app.js` gere catálogo, rotas hash, episódios e reprodutor. `metadata.js` contém fornecedores de dados. `movie-data.js` contém o snapshot de referência e os IDs IMDb. `posters/` contém os cartazes existentes.
- Usar as APIs públicas documentadas e creditar as fontes. Não inventar classificações, episódios, dobradores ou estados de disponibilidade.
- As chaves TMDB/OMDb são opcionais, exclusivamente fornecidas pelo utilizador, nunca comprometidas em Git ou incluídas na publicação.
- Reproduzir apenas fontes autorizadas e validadas; o exemplo de streaming atual é um filme mudo em domínio público. Não inferir autorização pela existência de um registo no Internet Archive.
- Manter o aviso de demonstração independente enquanto não houver autorização expressa da equipa do Portuganimado.
- Usar branches para mudanças grandes e Pull Requests; manter `main` publicável.

## Próximos passos
- Melhorar catálogo e filtros, capas PT-PT, dados editoriais e identificação das temporadas.
- Quando existirem fontes autorizadas, acrescentar suporte de reprodução e navegação entre episódios com tratamento de formatos e erros.
- Rever acessibilidade, comandos de TV, desempenho e comportamento responsivo.
- Antes de alterar arquitetura, ler a documentação atual e preservar as funcionalidades existentes.
