import "../episodes.js";

const {info,clean}=globalThis.episodeNames;

function translation(rows,language,country){
  const valid=rows.filter(t=>t.iso_639_1===language && clean(t.data?.name));
  const preferred=valid.find(t=>t.iso_3166_1===country);
  return clean((preferred || (language==="en" && valid[0]))?.data?.name);
}

export function translatedEpisode(data){
  const rows=Array.isArray(data?.translations)?data.translations:[];
  const pt=translation(rows,"pt","PT");
  if(pt)return {pt};
  const en=translation(rows,"en","US");
  return en?{en}:null;
}

async function tvId(film,item,get){
  if(Number.isSafeInteger(item.tmdbId))return item.tmdbId;
  // Só aceitar uma correspondência inequívoca pelo nome e ano de estreia.
  const year=String(film.releaseInfo||"").match(/^\d{4}/)?.[0];
  if(!film.name || !year)return null;
  const query=encodeURIComponent(film.name);
  const data=await get("tmdb","search/tv?language=en-US&first_air_date_year="+year+"&query="+query);
  const normalize=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,"");
  const matches=data.results?.filter(row=>row.first_air_date?.startsWith(year+"-") &&
    [row.name,row.original_name].some(name=>normalize(name)===normalize(film.name)));
  if(matches?.length!==1 || !Number.isSafeInteger(matches[0].id))return null;
  return matches[0].id;
}

export async function collectEpisodes(film,item,files,get){
  const keys=new Map();
  for(const name of files){
    const file=info({name});
    if(file.number!==null)keys.set(file.season+"x"+file.number,file);
  }
  if(!keys.size || film.type!=="series")return;
  const id=await tvId(film,item,get);
  const episodes={};
  if(id){
    item.tmdbId=id;
    const queue=Array.from(keys);
    async function worker(){
      while(queue.length){
        const [key,file]=queue.shift();
        const path="tv/"+id+"/season/"+(item.tmdbSeason||file.season)+"/episode/"+file.number+"/translations";
        const data=await get("tmdb",path);
        const title=translatedEpisode(data);
        if(title)episodes[key]=title;
        await new Promise(resolve=>setTimeout(resolve,150));
      }
    }
    await Promise.all([worker(),worker(),worker()]);
  }

  // A edição de 2002 tem mais do que uma ordem de emissão. Só usar a série verificada.
  if(film.name==="MegaMan: NT Warrior" && String(film.releaseInfo).startsWith("2002") &&
     [...keys.keys()].some(key=>!episodes[key])){
    const show=await get("tvmaze","5469");
    if(show?.name===film.name && show.premiered?.startsWith("2002-")){
      for(const row of show._embedded?.episodes||[]){
        const key=row.season+"x"+row.number;
        const en=clean(row.name);
        if(en && keys.has(key) && !episodes[key])episodes[key]={en,source:"tvmaze"};
      }
    }
  }
  if(Object.keys(episodes).length)item.episodes=episodes;
  const pt=Object.values(episodes).filter(r=>r.pt).length;
  console.log(film.imdb,"PT-PT:",pt,"EN:",Object.keys(episodes).length-pt,"Ficheiros numerados:",keys.size);
}
