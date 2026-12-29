// O mesmo identificador de temporada/episódio é usado no editor, no leitor e no Actions.
globalThis.episodeNames=(()=>{
 // Manter a chave original para os metadados da franquia e os títulos do editor.
 function displaySeason(record,season){
   return record.seasonNames?.[season] || "Temporada "+season;
 }
 function info(file){
   const match=file.name.match(/(?:^|[^a-z0-9])(?:[st](\d{1,3})[._ -]*)?e(\d{1,4})(?!\d)/i)
     ||file.name.match(/(?:^|[^\d])(\d{1,3})x(\d{1,4})(?!\d)/i);
   return {...file,season:match?Number(match[1]||1):0,number:match?Number(match[2]):null};
 }
 function clean(text){
   if(typeof text!=="string")return "";
   const title=text.replace(/\s+/g," ").trim().replace(/^(?:episode|episódio|episodio|ep\.?)\s*\d+\s*[-:–—.]\s*/i,"");
   if(!title || title.length>250 || /^(?:(?:episode|epis[oó]dio|ep\.?|chapter|capítulo|part(?:e)?|folge)\s*#?\s*)?\d+[.:]?$/i.test(title)
      ||/^(tba|tbd|n\/a|untitled|null|sem título)$/i.test(title))return "";
   return title;
 }
 function archivePT(entry,file){
   // Estes registos PT-PT trazem o nome da edição portuguesa depois de SxEy.
   if(!/^homem-aranha-1994-pt-pt$/i.test(entry.id))return "";
   const value=file.name.match(/[st]\d+[._ -]*e\d+[_ -]+(.+?)\s*[_ ]*\[[a-f0-9]{8}\]\.\w+$/i)?.[1];
   if(!value)return "";
   return clean(value.replaceAll("_"," ").replace(/Assassinsos/i,"Assassinos"));
 }
 function key(file){return file.season+"x"+file.number}
 function automatic(entry,file,film){
   const record=film?.episodes?.[key(file)];
   const archiveName=archivePT(entry,file);
   if(archiveName)return {text:archiveName,source:"Arquivo PT-PT"};
   const pt=clean(record?.pt);
   if(pt)return {text:pt,source:"TMDB · PT-PT"};
   const en=clean(record?.en);
   if(en)return {text:en,source:(record.source==="tvmaze"?"TVmaze":"TMDB")+" · EN"};
   return {text:"",source:"Sem título confirmado"};
 }
 function title(entry,file){
   if(file.number===null)return file.name;
   const manual=entry.episodeTitles?.[key(file)];
   let name=typeof manual==="string" && manual.trim() || automatic(entry,file,filmFor(entry)).text;
   // Algumas listas importadas já incluem o número, por exemplo «3. O Primeiro Amigo».
   const numberedTitle=name.match(/^(?:episódio\s+)?(\d+)(?:\.|:|\s*[-–—])\s+(.+)$/i);
   if(numberedTitle && Number(numberedTitle[1])===file.number)name=numberedTitle[2];
   return "Episódio "+file.number+(name?" — "+name:"");
 }
 function numbered(files){
   return new Map(files.map(name=>info({name})).filter(f=>f.number!==null).map(f=>[key(f),f]));
 }
 function validate(titles,files){
   if(!titles || typeof titles!=="object" || Array.isArray(titles))throw Error("Lista de títulos inválida.");
   const allowed=numbered(files);
   const result={};
   for(const [id,value] of Object.entries(titles)){
     if(!allowed.has(id) || typeof value!=="string" || value.trim().length>180 || /[\x00-\x1f\x7f]/.test(value))throw Error("Título de episódio inválido.");
     if(value.trim())result[id]=value.trim();
   }
   return result;
 }
 // O editor publica uma atribuição com um array JSON. Nunca executar o texto recebido.
 function readTitles(source,entry){
   const data=source.trim().match(/^window\.archiveCatalog\s*=\s*(\[[\s\S]*\])\s*;$/);
   if(!data)throw Error("Catálogo inválido");
   const item=JSON.parse(data[1]).find(row=>row.id===entry.id);
   if(!item)return null;
   return validate(item.episodeTitles??{},entry.approved);
 }
 return {displaySeason,info,clean,key,automatic,title,numbered,validate,readTitles};
})();
