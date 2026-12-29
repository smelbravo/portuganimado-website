import {collectEpisodes} from "./episodes.mjs";
import "../posters.js";
import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function collect(film,get){
  const {imdb,type}=film;
  if(!/^tt\d{7,10}$/.test(imdb) || !["series","movie"].includes(type))throw Error("IMDb ou formato inválido");
  const kind=type==="series"?"tv":"movie";
  const season=film.tmdbOverride?null:film.tmdbSeason;
  const external=season?film.tmdbParentImdb:imdb;
  const [tmdb,omdb]=await Promise.allSettled([
    (film.tmdbOverride ? Promise.resolve(null) : get("tmdb","find/"+external+"?external_source=imdb_id&language=pt-PT")).then(async data=>{
      const hit=film.tmdbOverride||data[kind+"_results"]?.[0];
      if(!Number.isSafeInteger(hit?.id))return null;
      if(season){
        const info=await get("tmdb","tv/"+hit.id+"/season/"+season+"?language=pt-PT");
        if(info.season_number!==season || !info.air_date?.startsWith(String(film.releaseInfo)))throw Error("Temporada errada");
        const result={tmdbId:hit.id,tmdbSeason:season};
        if(info.vote_average>0 && info.vote_average<=10)result.tmdbRating=Number(info.vote_average).toFixed(1);
        return result;
      }
      const details=await get("tmdb",kind+"/"+hit.id+"?language=pt-PT");
      if(details.id!==hit.id)throw Error("TMDB inválido");
      const result={tmdbId:details.id};
      if(details.vote_count>0 && details.vote_average>0 && details.vote_average<=10)
        result.tmdbRating=Number(details.vote_average).toFixed(1);
      const images=await get("tmdb",kind+"/"+hit.id+"/images");
      Object.assign(result,posterRegions.choose({...details,images}));
      if(typeof details.overview==="string" && details.overview.trim() && film.scope!=="series")
        result.overviewPT=details.overview.slice(0,4000);
      return result;
    }),
    get("omdb",imdb).then(data=>{
      if(data.Response==="False" && data.Error==="Movie not found!")return null;
      if(data.Response!=="True" || data.imdbID!==imdb)throw Error("OMDb inválido");
      const result={omdb:true};
      if(/^\d(?:\.\d)?$|^10(?:\.0)?$/.test(data.imdbRating) && Number(data.imdbRating)>0)
        result.imdbRating=String(data.imdbRating);
      for(const row of data.Ratings||[]){
        if(row.Source==="Rotten Tomatoes" && /^(?:100|\d{1,2})%$/.test(row.Value))result.rtRating=row.Value;
        if(row.Source==="Metacritic" && /^(?:100|\d{1,2})\/100$/.test(row.Value))result.metaRating=row.Value;
      }
      return result;
    })
  ]);
  return {tmdb,omdb};
}

async function request(provider,path){
  if(provider==="tvmaze"){
    const response=await fetch("https://api.tvmaze.com/shows/"+path+"?embed=episodes",{signal:AbortSignal.timeout(12000),redirect:"error"});
    if(!response.ok)return null;
    return response.json();
  }
  const url=provider==="tmdb"?new URL("https://api.themoviedb.org/3/"+path):
    new URL("https://www.omdbapi.com/?i="+path);
  url.searchParams.set(provider==="tmdb"?"api_key":"apikey",process.env[provider.toUpperCase()+"_API_KEY"].trim());
  const response=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:"error"});
  if(response.status===404 && path.endsWith("/translations"))return null;
  if(!response.ok)throw Error("Fornecedor indisponível");
  return response.json();
}

async function parse(file,prefix){
  const source=(await readFile(new URL("../"+file,import.meta.url),"utf8")).trim();
  if(!source.startsWith(prefix)||!source.endsWith(";"))throw Error("Dados inválidos em "+file);
  return JSON.parse(source.slice(prefix.length,-1));
}

async function update(){
  if(!process.env.TMDB_API_KEY || !process.env.OMDB_API_KEY)throw Error("Faltam os segredos do GitHub.");
  const base=await parse("movie-data.js","window.PA_MOVIE_DATA=");
  const catalog=await parse("catalog.js","window.archiveCatalog = ");
  for(const record of catalog){
    const film=record.film||base.items[record.id];
    if(!film)continue;
    if(record.tmdbOverride?.kind===(film.type==="series"?"tv":"movie"))film.tmdbOverride=record.tmdbOverride;
    base.items[record.id]=film;
  }
  const filesByImdb=new Map();
  for(const record of catalog){
    const film=base.items[record.id];
    if(film?.type!=="series" || !film.imdb)continue;
    if(!filesByImdb.has(film.imdb))filesByImdb.set(film.imdb,[]);
    filesByImdb.get(film.imdb).push(...record.files);
  }
  const films=new Map(Object.values(base.items).filter(f=>f.imdb).map(f=>[f.imdb,f]));
  const snapshot={updated:new Date().toISOString().slice(0,10),items:{}};
  const counts={tmdb:0,omdb:0};
  for(const [imdb,film] of films){
    const results=await collect(film,request);
    const item={};
    for(const [provider,result] of Object.entries(results)){
      if(result.status==="rejected")throw Error("Erro de "+provider+" para "+imdb+". A versão anterior mantém-se.");
      if(result.value){counts[provider]++;Object.assign(item,result.value)}
    }
    const files=filesByImdb.get(imdb);
    if(files)await collectEpisodes(film,item,files,request);
    snapshot.items[imdb]=item;
  }
  if(!counts.tmdb || !counts.omdb)throw Error("Uma das fontes não devolveu resultados.");
  const body=JSON.stringify(snapshot,null,2);
  if([process.env.TMDB_API_KEY,process.env.OMDB_API_KEY].some(key=>body.includes(key.trim())))
    throw Error("Dados privados na resposta.");
  await writeFile("ratings.json",body+"\n");
  console.log("TMDB:",counts.tmdb,"OMDb:",counts.omdb,"Total:",films.size);
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  update().catch(error=>{console.error(error.message);process.exitCode=1});
}
