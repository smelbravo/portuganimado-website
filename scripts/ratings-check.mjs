import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {collect} from "./ratings.mjs";

const imdb="tt0077013";
const row={imdb,type:"series"};
const results=await collect(row,async(source,path)=>{
 if(source==="omdb")return {Response:"True",imdbID:imdb,imdbRating:"8.8",apikey:"private",
   Ratings:[{Source:"Rotten Tomatoes",Value:"93%"},{Source:"Metacritic",Value:"80/100"}]};
 if(path.startsWith("find/"))return {tv_results:[{id:12}]};
 if(path==="tv/12/images")return {posters:[]};
 assert.ok(path.startsWith("tv/12?"));
 return {id:12,vote_count:20,vote_average:8.45,poster_path:"/abc.jpg",overview:"Teste"};
});
assert.equal(results.tmdb.status,"fulfilled");
assert.equal(results.omdb.status,"fulfilled");
const item={...results.tmdb.value,...results.omdb.value};
assert.ok(!JSON.stringify(item).includes("private"));
assert.equal(item.tmdbId,12);
assert.equal(item.rtRating,"93%");
assert.equal(item.metaRating,"80/100");
assert.equal(item.imdbRating,"8.8");
const missing=await collect(row,async provider=>provider==="tmdb"?{tv_results:[]}:{Response:"False",Error:"Invalid API key!"});
assert.equal(missing.tmdb.value,null);
assert.equal(missing.omdb.status,"rejected");
await assert.rejects(collect({imdb:"../x",type:"movie"},async()=>({})));

const context=vm.createContext({filmData:{sample:{imdb,overviewPT:"Editorial"}},requestJSON:async()=>({updated:"2026-01-02",items:{[imdb]:item}})});
vm.runInContext(readFileSync(new URL("../ratings.js",import.meta.url),"utf8"),context);
assert.ok(await context.loadRatings());
assert.equal(context.filmData.sample.tmdbId,12);
assert.equal(context.filmData.sample.overviewPT,"Editorial");
assert.equal(context.filmData.sample.rtRating,"93%");
assert.deepEqual(Object.keys(context.publicRatings({tmdbRating:"123",omdb:true,imdbRating:"45",metaRating:"900/100",token:"private"})),["omdb"]);
context.requestJSON=async()=>{throw Error("Offline")};
assert.equal(await context.loadRatings(),false);
assert.equal(context.filmData.sample.imdbRating,"8.8");
console.log("OK: TMDB, OMDb, dados publicados e indisponibilidade das fontes.");

assert.equal(context.useSnapshot({updated:"2000-01-01",items:{}}),false);
assert.equal(context.useSnapshot({updated:"2027-01-10",items:{[imdb]:{tmdbId:45,tmdbRating:7.6}}}),true);
assert.equal(context.filmData.sample.tmdbId,45);

const poster=(lang,country,code)=>({iso_639_1:lang,iso_3166_1:country,file_path:"/"+code+".jpg"});
const original=poster("ja","JP","jp");
const portuguese=poster("pt","PT","pt");
const spanish=poster("es","ES","es");
const choose=posters=>posterRegions.choose({original_language:"ja",poster_path:"/jp.jpg",images:{posters}});
assert.ok(choose([original,spanish,portuguese]).localizedPoster.endsWith("/pt.jpg"));
assert.ok(choose([original,poster("pt","BR","br"),spanish]).localizedPoster.endsWith("/es.jpg"));
assert.ok(choose([original]).localizedPoster.endsWith("/jp.jpg"));
assert.ok(choose([original,poster("en",null,"en")]).localizedPoster.endsWith("/en.jpg"));
assert.equal(posterRegions.url({ptPoster:"cartaz-pt",...choose([original,spanish])}),"cartaz-pt");
assert.equal(posterRegions.url({localPoster:"fallback"}),"fallback");
console.log("OK: cartazes portugueses, europeus e originais.");
