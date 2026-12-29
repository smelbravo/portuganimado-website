// O Pages só lê dados públicos. As chaves automáticas ficam no GitHub Actions.
const ratingsURL="https://raw.githubusercontent.com/smelbravo/portuganimado-website/metadata/ratings.json";
let ratingsDate="";
const sharedRatings=new Map();

function publicRatings(data){
 const item={};
 if(!data || typeof data!=="object")return item;
 if(Number.isSafeInteger(data.tmdbId) && data.tmdbId>0)item.tmdbId=data.tmdbId;
 if(item.tmdbId && Number.isSafeInteger(data.tmdbSeason) && data.tmdbSeason>0)item.tmdbSeason=data.tmdbSeason;
 if(item.tmdbId && Number(data.tmdbRating)>0 && Number(data.tmdbRating)<=10)
   item.tmdbRating=Number(data.tmdbRating).toFixed(1);
 if(item.tmdbId && /^https:\/\/image\.tmdb\.org\/t\/p\/w500\/[\w-]+\.jpg$/.test(data.localizedPoster))
   {item.localizedPoster=data.localizedPoster;item.posterRank=[0,1,2,3,4,5,9].includes(data.posterRank)?data.posterRank:9}
 if(item.tmdbId && typeof data.overviewPT==="string" && data.overviewPT.trim()){
   item.overviewPT=data.overviewPT.slice(0,4000);
   item.fromTMDB=true;
 }
 if(data.omdb===true){
   item.omdb=true;
   if(Number(data.imdbRating)>0 && Number(data.imdbRating)<=10)item.imdbRating=String(Number(data.imdbRating));
   if(/^(100|\d{1,2})%$/.test(data.rtRating))item.rtRating=data.rtRating;
   if(/^(100|\d{1,2})\/100$/.test(data.metaRating))item.metaRating=data.metaRating;
 }
 if(data.episodes && typeof data.episodes==="object"){
   item.episodes={};
   for(const [key,record] of Object.entries(data.episodes)){
     if(!/^\d{1,3}x\d{1,4}$/.test(key))continue;
     const pt=episodeNames.clean(record?.pt),en=episodeNames.clean(record?.en);
     if(pt)item.episodes[key]={pt};
     else if(en)item.episodes[key]={en,source:record.source==="tvmaze"?"tvmaze":"tmdb"};
   }
 }

 return item;
}

function applyRatings(film){
 if(!film?.imdb)return film;
 const data=sharedRatings.get(film.imdb);
 if(!data)return film;
 const update={...data};
 if(film.tmdbSeason && !film.tmdbOverride && film.tmdbSeason!==data.tmdbSeason){
   delete update.tmdbId;
   delete update.tmdbRating;
 }
 if(film.tmdbOverride){
   delete update.tmdbId;
   if(data.tmdbId!==film.tmdbOverride.id || film.tmdbOverride.kind!==(film.type==="series"?"tv":"movie")){
     for(const key of ["tmdbRating","localizedPoster","overviewPT","fromTMDB"])delete update[key];
   }
 }
 if(film.scope==="series" || film.overviewPT && !film.fromTMDB){
   delete update.overviewPT;
   delete update.fromTMDB;
 }
 return Object.assign(film,update,{ratingsDate});
}

function useSnapshot(snapshot){
   if(!snapshot || typeof snapshot.updated!=="string" || snapshot.updated<ratingsDate)return false;
   if(!/^\d{4}-\d\d-\d\d$/.test(snapshot.updated) || !snapshot.items)return false;
   ratingsDate=snapshot.updated;
   for(const [id,value] of Object.entries(snapshot.items)){
     if(/^tt\d{7,10}$/.test(id))sharedRatings.set(id,publicRatings(value));
   }
   Object.values(filmData).forEach(applyRatings);
   return true;
}

async function loadRatings(){
 try{
   const url=ratingsURL+"?v=season15&day="+new Date().toISOString().slice(0,10);
   return useSnapshot(await requestJSON(url));
 }catch{return false}
}

function sourceStatus(){
 if(!ratingsDate)return "A usar os dados de referência do catálogo.";
 return "TMDB e OMDb · atualização de "+ratingsDate.split("-").reverse().join("/")+".";
}

function resetSessionFilms(){
 for(const id of Object.keys(filmData))delete filmData[id];
 Object.assign(filmData,structuredClone(filmSnapshot.items));
 for(const item of window.archiveCatalog){
   if(item.film)filmData[item.id]={...structuredClone(item.film),overviewPT:item.description};
   const film=filmData[item.id];
   if(film && item.tmdbOverride && !entries.find(e=>e.id===item.id)?.tmdbVolume){
     film.tmdbOverride=item.tmdbOverride;
     film.tmdbId=item.tmdbOverride.id;
   }
 }
 Object.values(filmData).forEach(applyRatings);
}
