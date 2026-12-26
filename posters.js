// O TMDB identifica o idioma do texto, mas nem sempre indica o país da edição.
globalThis.posterRegions=(()=>{
 const countries="PT ES FR GB IE DE IT BE NL AT CH LU DK NO SE FI IS PL CZ SK HU GR CY RO BG HR SI LV LT EE MT AD LI MC SM VA AL BA ME RS MK MD UA BY RU TR".split(" ");
 const languages="es fr it de ca gl eu nl sv da fi no nb nn pl cs sk hr sl hu el ro bg et lv lt is uk sr bs mk sq mt cy ga ru tr".split(" ");
 const valid=path=>/^\/[a-zA-Z0-9_-]+\.jpg$/.test(path);
 function rank(image,original){
   const country=image.iso_3166_1;
   const lang=image.iso_639_1;
   if(country==="PT")return 0;
   if(lang==="pt" && !country)return 1;
   if(countries.includes(country))return 2;
   if(country || lang===original)return 9;
   if(languages.includes(lang))return 3;
   if(lang==="en")return 4;
   if(!lang)return 5;
   return 9;
 }
 function choose(details){
   const options=(details.images?.posters||[]).filter(p=>valid(p.file_path));
   const score=p=>Number(p.vote_average||0)*Math.min(Number(p.vote_count||0),10);
   options.sort((a,b)=>rank(a,details.original_language)-rank(b,details.original_language)
       || score(b)-score(a) || Number(b.width||0)-Number(a.width||0));
   const first=options[0];
   const image=first && rank(first,details.original_language)<9?first:
     options.find(p=>p.iso_639_1===details.original_language)||first;
   const path=image?.file_path||details.poster_path;
   if(!valid(path))return {};
   return {
     localizedPoster:"https://image.tmdb.org/t/p/w500"+path,
     posterRank:image?rank(image,details.original_language):9
   };
 }
 function url(film){
   if(film.ptPoster && film.posterRank!==0)return film.ptPoster;
   return film.localizedPoster||film.ptPoster||film.localPoster||film.poster||"";
 }
 return {choose,url};
})();
