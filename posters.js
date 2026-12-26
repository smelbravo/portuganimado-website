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
 // Capas já revistas no catálogo. Evita trocar séries por capas de um episódio.
 const regionalTMDB={
  "tt0472181": "https://image.tmdb.org/t/p/w500/uu0UMXjkBQTUGX8g2Iwn6JzsTiM.jpg",
  "tt0065106": "https://image.tmdb.org/t/p/w500/lljP7K8qKopdawmrvdauxI6uISb.jpg",
  "tt0179552": "https://image.tmdb.org/t/p/w500/umlovDiFIbnR0mkFsDzmiHoxVOH.jpg",
  "tt0112175": "https://image.tmdb.org/t/p/w500/djtaj7BaymIoAwbNPGfnORUqwO9.jpg"
};
 const verified={
  "tt0293731": {
    "image": "https://static.wikia.nocookie.net/vozesportuguesas/images/3/30/Medabots.jpg/revision/latest?cb=20220620202434&path-prefix=pt",
    "backup":"https://static.tvmaze.com/uploads/images/original_untouched/19/49895.jpg","backupCredit":"https://www.tvmaze.com/shows/4096/medabots",
    "source": "https://wikidobragens.fandom.com/pt/wiki/Medabots"
  },
  "tt1569361": {
    "image": "https://static.wikia.nocookie.net/vozesportuguesas/images/0/04/Oliver_e_benji_desafio_europeu.png/revision/latest?cb=20210920181545&path-prefix=pt",
    "source": "https://wikidobragens.fandom.com/pt/wiki/Campe%C3%B5es:_Oliver_e_Benji_-_Desafio_Europeu"
  }
};
 // Edições japonesas escolhidas expressamente para os dois filmes de Doraemon.
 const originalTMDB={
  "tt10241620": "https://image.tmdb.org/t/p/w500/6II4Mf9Bgzqr6G4i6WKrN0OBhJm.jpg",
  "tt12354740": "https://image.tmdb.org/t/p/w500/3RF3n75HLIPtOaCZGqdt5OzkbFB.jpg"
};
 function url(film){
   if(originalTMDB[film.imdb])return originalTMDB[film.imdb];
   const regional=verified[film.imdb];
   if(regional && film.posterRank!==0 && !film.ptPoster)return regional.image;
   if(film.ptPoster && film.posterRank!==0)return film.ptPoster;
   if(regionalTMDB[film.imdb] && film.posterRank!==0)return regionalTMDB[film.imdb];
   return film.localizedPoster||film.ptPoster||film.localPoster||film.poster||"";
 }
 function credit(film){
   if(originalTMDB[film.imdb])return {name:"TMDB",url:"https://www.themoviedb.org/"};
   const image=verified[film.imdb];
   if(regionalTMDB[film.imdb] && url(film)===regionalTMDB[film.imdb])return {name:"TMDB",url:"https://www.themoviedb.org/"};
   if(image && image.image===url(film))return {name:"Wiki Dobragens Portuguesas",url:image.source};
   return null;
 }
 function alternative(film){
   const image=verified[film.imdb];
   if(!image || image.image!==url(film))return "";
   return image.backup || film.localizedPoster || "";
 }
 return {choose,url,credit,alternative};
})();
