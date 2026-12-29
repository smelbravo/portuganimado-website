// As correções ficam separadas dos dados automáticos para poderem ser retiradas.
globalThis.editorialFields={
 name:["Título original",220],
 releaseInfo:["Ano ou período de emissão",40],
 runtime:["Duração",55],
 country:["País de origem",120],
 genres:["Géneros",300,"lista"],
 director:["Realização",1000,"lista"],
 cast:["Elenco original",3000,"lista"],
 creator:["Criação",600],
 studio:["Estúdio de produção",300],
 network:["Canal de origem",200],
 certification:["Classificação etária",60],
 quality:["Qualidade da edição",50],
 imdb:["IMDb · ID",14,"imdb"],
 cover:["Cartaz · ligação HTTPS ou caminho no site",1500,"imagem"],
 credit:["Crédito do cartaz",150],
 creditUrl:["Fonte do cartaz",1000,"url"],
 trailer:["Trailer · ligação YouTube",500,"youtube"],
 wiki:["Dobragem · ligação à Wiki Dobragens",650,"wiki"],
 dubbingStudio:["Estúdio de dobragem",300],
 dubbingDirector:["Direção de dobragem",300],
 dubbingCast:["Personagem | Voz portuguesa (uma por linha)",9000,"linhas"],
 guide:["Guia de episódios sem vídeo · uma linha por episódio",16000,"linhas"],
 notes:["Notas da edição",2500,"linhas"],
 reference:["Ligação de referência",1000,"url"]
};

globalThis.cleanEditorial=function(values){
 if(!values || typeof values!=="object" || Array.isArray(values))throw Error("Ficha inválida.");
 const output={};
 for(const [key,raw] of Object.entries(values)){
   if(!Object.hasOwn(editorialFields,key) || typeof raw!=="string")throw Error("Campo inválido.");
   const [label,limit,kind]=editorialFields[key];
   const value=raw.trim();
   if(!value)continue;
   if(value.length>limit || (kind!=="linhas" && /[\r\n]/.test(value)))throw Error(label+": verifica o tamanho do texto.");
   if(kind==="imdb" && !/^tt\d{7,10}$/.test(value))throw Error("Indica o ID IMDb no formato tt1234567.");
   if(!value.includes("..") && kind==="imagem" && /^(?:[\w-]+\/)*[\w.-]+\.(webp|png|jpe?g)$/i.test(value)){output[key]=value;continue}
   if(["imagem","url","wiki","youtube"].includes(kind)){
     let url;
     try{url=new URL(value)}catch{throw Error(label+": ligação inválida.")}
     if(url.protocol!=="https:"||url.username||url.password)throw Error(label+": usa HTTPS.");
     if(kind==="wiki" && (url.origin!=="https://wikidobragens.fandom.com"||!url.pathname.startsWith("/pt/wiki/")))throw Error("Indica a página da Wiki Dobragens Portuguesas.");
     if(kind==="youtube" && !/^(?:www\.|m\.)?(?:youtube\.com|youtu\.be)$/.test(url.hostname))throw Error("Indica uma ligação do YouTube.");
   }
   if(key==="dubbingCast" && value.split(/\r?\n/).some(line=>line.trim()&&(line.split("|").length!==2 || line.split("|").some(x=>!x.trim()))))throw Error("Usa o formato Personagem | Voz portuguesa.");
   output[key]=value;
 }
 return output;
};

globalThis.editorialFilm=function(film,values){
 if(!values)return film;
 const result={...film};
 for(const [key,value] of Object.entries(values)){
   const spec=editorialFields[key];
   if(!spec)continue;
   result[key]=spec[2]==="lista"?value.split(",").map(x=>x.trim()).filter(Boolean):value;
 }
 return result;
};
