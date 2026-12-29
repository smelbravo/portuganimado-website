"use strict";
// Metadata only. No stream discovery or playback endpoints are used here.
const filmSnapshot=window.PA_MOVIE_DATA||{items:{},updated:""};
const filmData=structuredClone(filmSnapshot.items);
const metadataKeys={tmdb:"",omdb:""};
const filmRequests=new Map();
const filmGenres={Animation:"Animação",Adventure:"Aventura",Comedy:"Comédia",Action:"Ação",Family:"Família",Fantasy:"Fantasia",Drama:"Drama",Mystery:"Mistério",Romance:"Romance","Sci-Fi":"Ficção científica",Sport:"Desporto",Western:"Western",Short:"Curta"};
const ptSynopsis={
"medabots-1999-temporadas-1-e-2-pt-pt":"Ikki sonha tornar-se um grande treinador de Medabots. Quando consegue o seu próprio robô, Metabee, começa uma jornada de combates, torneios e novas amizades, onde aprende que a confiança é tão importante como a vitória.",
"megaman-nt-warrior-2002-temporada-1-pt-pt":"Lan Hikari e o seu parceiro digital MegaMan enfrentam ameaças no mundo virtual, enquanto tentam impedir que a organização World Three use a tecnologia para os seus próprios fins.",
"os-smurfs-2011-pt-pt-720p":"Ao fugirem do feiticeiro Gargamel, os Smurfs atravessam um portal que os leva da sua aldeia encantada até Nova Iorque. Perdidos numa cidade enorme e desconhecida, têm de encontrar o caminho de regresso antes de Gargamel os apanhar.",
"ratatui-ratatouille-2007-pt-pt-720p":"Remy é um rato com um talento extraordinário para a cozinha. Em Paris, cruza-se com Linguini, um jovem empregado de restaurante, e os dois estabelecem uma parceria improvável que desafia as regras da gastronomia francesa.",
"kubo-e-as-duas-cordas-2016-pt-pt":"Kubo, um rapaz dotado de poderes mágicos, vê-se obrigado a deixar a sua aldeia e a procurar a armadura do seu pai. Com companheiros inesperados, enfrenta forças sobrenaturais e descobre segredos sobre a sua família.",
"bolt-2008-pt-pt-720p":"Bolt é a estrela canina de uma série de televisão e acredita que os seus superpoderes são reais. Separado da sua dona, atravessa os Estados Unidos na companhia de uma gata e de um hamster, aprendendo o verdadeiro significado de ser um herói.",
"asterix-o-dominio-dos-deuses-2014-pt-pt-720p":"Júlio César decide construir um complexo residencial romano junto à aldeia gaulesa, na esperança de acabar com a resistência dos seus habitantes. Astérix e Obélix terão de encontrar uma maneira de travar os planos do imperador.",
"rango-2011-pt-pt-720p":"Um camaleão doméstico perde-se no deserto e acaba numa povoação do Oeste com uma grave falta de água. Ao assumir o papel de xerife, Rango precisa de enfrentar perigos reais e resolver um mistério que ameaça toda a cidade.",
"dartacao-e-os-tres-moscaoteiros-2021-pt-pt":"D'Artacão parte para Paris com o sonho de se juntar aos mosqueteiros do rei. Ao lado dos seus novos amigos, tenta impedir uma conspiração do cardeal Richelieu e descobre o valor da coragem e da lealdade.",
"tintin-e-o-templo-do-sol-1969-pt-pt":"Tintin, Milu e o capitão Haddock seguem uma pista até ao Peru, onde procuram desvendar uma misteriosa maldição e resgatar os seus amigos arqueólogos.",
"tintin-o-caso-girassol-pt-pt":"Uma invenção do professor Girassol coloca-o no centro de uma disputa internacional. Tintin, Milu e o capitão Haddock tentam encontrá-lo e compreender o que está por detrás do desaparecimento.",
"Homem-Aranha-1994-pt-pt":"Depois de adquirir poderes aracnídeos, Peter Parker tenta conciliar a vida de estudante e os seus relacionamentos com a responsabilidade de proteger Nova Iorque de perigosos vilões.",
"demo-doraemon":"Esta curta acompanha a origem do gato robótico Doraemon no futuro, antes de conhecer Nobita e de se tornar o seu companheiro.",
"demo-regresso":"Nobita tem de aprender a viver sem Doraemon enquanto o seu amigo se prepara para regressar ao futuro.",
"demo-oliver":"A equipa japonesa viaja até à Europa para disputar um encontro internacional, onde Oliver e os seus colegas descobrem adversários com uma técnica e capacidade que ainda não conheciam."
};
function filmFor(e){
 const data=filmData[e.id]||{};
 return e.editorial?editorialFilm(data,e.editorial):data;
}
function filmDescription(e){return e.manualDescription??filmFor(e).overviewPT??ptSynopsis[e.id]??e.desc}
function filmPoster(e){return e.editorial?.cover||posterRegions.url(filmFor(e))}
function filmRating(e){let f=filmFor(e),n=Number(f.imdbRating);return n>0&&n<=10?n.toLocaleString("pt-PT",{minimumFractionDigits:1,maximumFractionDigits:1}):""}
function posterCredit(e){
 const manual=e.editorial;
 if(manual?.cover || manual?.credit || manual?.creditUrl)return {name:manual.credit||"Cartaz editorial",url:manual.creditUrl||manual.cover||filmPoster(e)};
 let f=filmFor(e);const verified=posterRegions.credit(f);if(verified)return verified;if(f.localizedPoster && filmPoster(e)===f.localizedPoster)return {name:"TMDB",url:"https://www.themoviedb.org/"};if(f.ptPoster)return {name:f.ptPosterCredit,url:f.ptPosterSource};if(f.localPoster||f.poster)return {name:"Cinemeta / Metahub",url:"https://www.stremio.com/"};return null}
async function requestJSON(url,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{let r=await fetch(url,{...options,signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(timer)}
}
function tmdbRequest(path){const key=metadataKeys.tmdb;let url=new URL("https://api.themoviedb.org/3/"+path);const token=key.length>40; if(!token)url.searchParams.set("api_key",key);return requestJSON(url,{headers:token?{Authorization:"Bearer "+key}:{}})}
async function refreshFilm(e){
 let f=filmData[e.id]||{};if(!f.imdb&&!f.tmdbOverride)return;
 const cacheKey=e.id+"|"+Boolean(metadataKeys.tmdb)+"|"+Boolean(metadataKeys.omdb);
 if(filmRequests.has(cacheKey))return filmRequests.get(cacheKey);
 const work=(async()=>{
  const results=await Promise.allSettled([
    f.imdb && requestJSON("https://v3-cinemeta.strem.io/meta/"+f.type+"/"+f.imdb+".json").then(j=>{
      let m=j.meta;if(!m||m.id!==f.imdb&&m.imdb_id!==f.imdb)return;
      if(!f.omdb&&Number(m.imdbRating)>0&&Number(m.imdbRating)<=10)f.imdbRating=String(m.imdbRating);
      for(const k of ["name","releaseInfo","genres","director","cast"])if(m[k]&&!f[k])f[k]=m[k];
      if(!f.poster&&/^https:\/\/images\.metahub\.space\//.test(m.poster||""))f.poster=m.poster;
      f.live=true;
    }),
    metadataKeys.tmdb?(f.tmdbOverride?Promise.resolve(null):tmdbRequest("find/"+(f.tmdbParentImdb||f.imdb)+"?external_source=imdb_id&language=pt-PT")).then(async j=>{
      let result=f.tmdbOverride||(f.type==="series"?j.tv_results:j.movie_results)?.[0];if(!result)return;
      let kind=f.tmdbOverride?.kind||(f.type==="series"?"tv":"movie"),d=await tmdbRequest(kind+"/"+result.id+"?language=pt-PT");
      if(f.tmdbSeason&&!f.tmdbOverride){
        const season=await tmdbRequest("tv/"+result.id+"/season/"+f.tmdbSeason+"?language=pt-PT");
        if(season.season_number!==f.tmdbSeason)return;
        f.tmdbId=result.id;
        if(season.vote_average>0 && season.vote_average<=10)f.tmdbRating=Number(season.vote_average).toFixed(1);
        return;
      }
      f.tmdbId=d.id;
      if(d.overview&&f.scope!=="series"){f.overviewPT=d.overview;f.fromTMDB=true}
      if(Number(d.vote_count)>0&&Number(d.vote_average)>0)f.tmdbRating=Number(d.vote_average).toFixed(1);
      const images=await tmdbRequest(kind+"/"+result.id+"/images");
      Object.assign(f,posterRegions.choose({...d,images}));
    }):Promise.resolve(),
    f.imdb&&metadataKeys.omdb?requestJSON("https://www.omdbapi.com/?i="+encodeURIComponent(f.imdb)+"&apikey="+encodeURIComponent(metadataKeys.omdb)).then(d=>{
      if(d.Response!=="True"||d.imdbID!==f.imdb)return;
      if(Number(d.imdbRating)>0&&Number(d.imdbRating)<=10)f.imdbRating=String(d.imdbRating);
      let rt=d.Ratings?.find(r=>r.Source==="Rotten Tomatoes")?.Value;if(/^\d{1,3}%$/.test(rt||"")&&parseInt(rt)<=100)f.rtRating=rt;
      let mc=d.Ratings?.find(r=>r.Source==="Metacritic")?.Value;if(/^\d{1,3}\/100$/.test(mc||""))f.metaRating=mc;
      f.omdb=true;
    }):Promise.resolve()
  ]);
  return results;
 })();
 filmRequests.set(cacheKey,work);return work;
}
