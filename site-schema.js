globalThis.siteSchema={
  "eyebrow": [
    "Destaque",
    "Animação e dobragens PT-PT",
    "text"
  ],
  "headline": [
    "Título principal",
    "As histórias que\nnos fizeram crescer.",
    "area"
  ],
  "lead": [
    "Apresentação",
    "Explora animação, anime e cinema em português de Portugal. Redescobre clássicos e acompanha o trabalho de preservação da comunidade.",
    "area"
  ],
  "explore": [
    "Botão do catálogo",
    "Explorar catálogo",
    "text"
  ],
  "more": [
    "Botão do arquivo",
    "Conhecer o arquivo",
    "text"
  ],
  "wallpaper": [
    "Imagem de fundo · HTTPS ou ficheiro do site",
    "",
    "image"
  ],
  "page0": [
    "Catálogo · título",
    "Catálogo",
    "text"
  ],
  "page0Intro": [
    "Catálogo · introdução",
    "Pesquisa por título, tipo de produção, formato, género ou década.",
    "area"
  ],
  "page1": [
    "Internet Archive · título",
    "Internet Archive",
    "text"
  ],
  "page1Intro": [
    "Internet Archive · introdução",
    "Metadados e reprodução online",
    "area"
  ],
  "page2": [
    "Fontes de metadados · título",
    "Fontes de metadados",
    "text"
  ],
  "page2Intro": [
    "Fontes de metadados · introdução",
    "Classificações, informações e cartazes de cinema e televisão.",
    "area"
  ],
  "page3": [
    "Projetos · título",
    "Projetos",
    "text"
  ],
  "page3Intro": [
    "Projetos · introdução",
    "Exemplos de um roteiro público de preservação. Os estados são simulados.",
    "area"
  ],
  "page4": [
    "Pedidos da comunidade · título",
    "Pedidos da comunidade",
    "text"
  ],
  "page4Intro": [
    "Pedidos da comunidade · introdução",
    "Sugere um título, informa-nos sobre uma dobragem ou identifica material em falta.",
    "area"
  ],
  "page5": [
    "Novidades · título",
    "Novidades",
    "text"
  ],
  "page5Intro": [
    "Novidades · introdução",
    "Registos mais recentes observados no Tuga Archive e publicações de referência.",
    "area"
  ],
  "page6": [
    "Os meus favoritos · título",
    "Os meus favoritos",
    "text"
  ],
  "page6Intro": [
    "Os meus favoritos · introdução",
    "A tua lista privada, guardada neste dispositivo.",
    "area"
  ],
  "aboutText": [
    "Sobre · descrição",
    "O Portuganimado é um canal português de YouTube onde podes rever gratuitamente séries que marcaram várias gerações em Portugal. A equipa prepara e edita os vídeos e dá crédito aos autores das obras.",
    "area"
  ],
  "footerText": [
    "Rodapé · apresentação",
    "Uma proposta independente para preservar e descobrir as dobragens portuguesas.",
    "area"
  ],
  "social0": [
    "Discord",
    "https://discord.gg/SYaYMhuEaq",
    "url"
  ],
  "social1": [
    "Site oficial",
    "https://portuganimado.wixsite.com/portuganimado-1",
    "url"
  ],
  "social2": [
    "YouTube",
    "https://www.youtube.com/@CanalPortuganimadoOficial",
    "url"
  ],
  "social3": [
    "Instagram",
    "https://instagram.com/portuganimado/",
    "url"
  ],
  "social4": [
    "X / Twitter",
    "https://twitter.com/portuganimado",
    "url"
  ],
  "projects": [
    "Projetos · título | descrição | estado | progresso (%)",
    "Inventário de séries dos anos 90 | Mapear temporadas e episódios de dobragens portuguesas. | Em pesquisa | 30\nFichas de dobragem PT-PT | Organizar elenco, estúdios, canais e datas de emissão. | Em preparação | 50\nIntegração de fontes externas | Validar metadados e reprodução de materiais autorizados. | Em teste | 75",
    "projects"
  ],
  "creditText1": [
    "Sobre · Segue o canal",
    "Segue o canal",
    "text"
  ],
  "creditText2": [
    "Sobre · Créditos",
    "Créditos",
    "text"
  ],
  "creditText3": [
    "Sobre · Equipa do Portuganimado",
    "Equipa do Portuganimado",
    "text"
  ],
  "creditText5": [
    "Sobre · O segundo canal do Portuganimado pas",
    "O segundo canal do Portuganimado passou a ser o canal principal.",
    "text"
  ],
  "creditText6": [
    "Sobre · smel",
    "smel",
    "text"
  ],
  "creditText7": [
    "Sobre · Conceção, design, desenvolvimento e ",
    "Conceção, design, desenvolvimento e manutenção deste site. Criador do TugaRetro TV e responsável pelo perfil Tuga Archive no Internet Archive.",
    "area"
  ],
  "creditText8": [
    "Sobre · Sugestões para o site",
    "Sugestões para o site",
    "text"
  ],
  "creditText9": [
    "Sobre · Estas ideias orientam o desenvolvime",
    "Estas ideias orientam o desenvolvimento do projeto. Algumas ainda estão por implementar.",
    "area"
  ],
  "logo": [
    "Logótipo · imagem HTTPS ou caminho no site",
    "",
    "image"
  ],
  "accent": [
    "Cor dos botões principais · #RRGGBB",
    "",
    "color"
  ],
  "railText0": [
    "Início · Adicionados recentemente",
    "Adicionados recentemente",
    "text"
  ],
  "railText1": [
    "Início · Anime e séries de outras gerações",
    "Anime e séries de outras gerações",
    "text"
  ],
  "railText2": [
    "Início · Filmes de animação",
    "Filmes de animação",
    "text"
  ],
  "requests": [
    "Pedidos de exemplo · título | mensagem | tipo | votos",
    "Dobragens de séries dos anos 90 | Identificar episódios e dados sobre a emissão em Portugal. | Série | 12\nArquivo de genéricos portugueses | Reunir informações sobre versões e intérpretes autorizados. | Extras | 8",
    "requests"
  ]
};

globalThis.siteCopy=key=>globalThis.siteContent?.[key]??siteSchema[key][1];
globalThis.siteRows=key=>siteCopy(key).split(/\r?\n/).filter(s=>s.trim()).map(line=>line.split("|").map(cell=>cell.trim()));
globalThis.validateSite=function(data){
 if(!data || typeof data!=="object" || Array.isArray(data))throw Error("Conteúdo inválido.");
 const result={};
 for(const [key,raw] of Object.entries(data)){
   if(!Object.hasOwn(siteSchema,key)||typeof raw!=="string")throw Error("Campo desconhecido.");
   const [label,defaultValue,kind]=siteSchema[key];
   const value=raw.trim();
   if(!value||value===defaultValue)continue;
   if(value.length>10000)throw Error(label+": texto demasiado longo.");
   if(kind==="url"||kind==="image"){
     const field=kind==="image"?"cover":"reference";
     cleanEditorial({[field]:value});
   }
   if(kind==="color"&&!/^#[a-f0-9]{6}$/i.test(value))throw Error("Usa uma cor no formato #7848d1.");
   if(kind==="projects"||kind==="requests"){
     for(const row of value.split(/\r?\n/).filter(line=>line.trim())){
       const fields=row.split("|").map(s=>s.trim());
       if(fields.length!==4||fields.some(x=>!x)||!/^([0-9]{1,2}|100)$/.test(fields[3]))throw Error("Projetos: usa título | descrição | estado | 0 a 100.");
     }
   }
   result[key]=value;
 }
 return result;
};
