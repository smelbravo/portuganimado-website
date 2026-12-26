// O formato da edição publicada é independente do tipo usado nos serviços de cinema.
globalThis.catalogTypes=(()=>{
 const formats={movie:"Filme",series:"Série",mini:"Minissérie",short:"Curta",special:"Especial",ova:"OVA"};
 const categories=["Animação","Anime","Live-action","Misto","Documentário","Outro"];
 const isSeries=format=>format==="Série" || format==="Minissérie";
 const provider=key=>isSeries(formats[key])?"series":"movie";
 function classify(record,format,category){
   const result={...record};
   if(format===null)delete result.format;
   else if(Object.values(formats).includes(format))result.format=format;
   else throw Error("Formato inválido.");
   if(category===null)delete result.category;
   else if(categories.includes(category))result.category=category;
   else throw Error("Tipo inválido.");
   return result;
 }
 function automatic(film,base){
   const genres=Array.isArray(film?.genres)?film.genres:[];
   const animated=genres.includes("Animation") || genres.includes("Animação");
   const anime=genres.includes("Anime") || (animated && (film?.originalLanguage==="ja" || /^(japan|japão|jp)$/i.test(film?.country||"")));
   const category=base?.type || (anime?"Anime":animated?"Animação":genres.includes("Documentary")?"Documentário":genres.length?"Live-action":"Outro");
   // A classificação da série de origem pode descrever uma edição publicada como filme.
   const format=base && (film?.scope==="series" || !film?.type || isSeries(base.format)===(film.type==="series"))
     ?base.format:film?.type==="series"?"Série":"Filme";
   return {format,category};
 }
 return {formats,categories,isSeries,provider,classify,automatic};
})();
