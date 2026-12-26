// O mesmo identificador de temporada/episódio é usado no editor, no leitor e no Actions.
globalThis.episodeNames=(()=>{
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
 function title(entry,file){
   if(file.number===null)return file.name;
   const prefix="Episódio "+file.number;
   const key=file.season+"x"+file.number;
   const record=filmFor(entry).episodes?.[key];
   const name=archivePT(entry,file)||clean(record?.pt)||clean(record?.en);
   return name?prefix+" — "+name:prefix;
 }
 return {info,clean,title};
})();
