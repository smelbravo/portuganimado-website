import {readFileSync} from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {withExtras} from "./catalog.mjs";
import {changes} from "./publish.mjs";

const scope=vm.createContext({window:{},structuredClone});
for(const name of ["editorial","movie-data","ratings-base","episodes","ratings","posters","metadata","entries","catalog","classification","archive","dubbing","sources"]){
  vm.runInContext(readFileSync(new URL("../"+name+".js",import.meta.url),"utf8"),scope);
}
const evaluate=source=>vm.runInContext(source,scope);
evaluate("window.archiveCatalog.forEach(installArchive)");
const records=scope.window.archiveCatalog;
assert.equal(new Set(records.map(r=>r.id)).size,records.length);
for(const item of records){
  assert.equal(new Set(item.files).size,item.files.length);
  assert.match(item.id,/^[\w][\w.-]{0,99}$/);
  assert.ok(item.files.every(file=>/\.(webm|mp4|ogv)$/i.test(file) && !file.split("/").some(part=>!part||part==="."||part==="..")));
}
const conan=records.find(item=>item.id.startsWith("conan-o-"));
assert.ok(conan?.film.imdb && conan.film.type==="series");
assert.equal(evaluate("entries.filter(e=>e.id==="+JSON.stringify(conan.id)+").length"),1);
const sorted=scope.episodeList(["S02E01","T1.E10","S01E02","E01"].map(name=>({name})));
assert.deepEqual(Array.from(sorted,x=>[x.season,x.number]),[[1,1],[1,2],[1,10],[2,1]]);
assert.equal(scope.episodeInfo({name:"Filme.2021.mp4"}).number,null);
assert.equal(scope.publicVideos({metadata:{"access-restricted-item":"true"},files:[{name:"a.mp4"}]}).length,0);
assert.equal(scope.publicVideos({files:[{name:"a.mp4",private:true},{name:"b.mp4"},{name:"../c.mp4"}]}).length,1);
assert.deepEqual(changes(records,records),[]);
assert.equal(changes([],records).length,records.length);
assert.throws(()=>changes(records,[]));
assert.equal(scope.dubFields("|estudio=[[Teste]]<br>[[Outro]]")[0][1],"Teste · Outro");
console.log("OK: catálogo, ordenação de episódios, disponibilidade, dobragem e revisão de alterações.");

evaluate("useSnapshot(window.publicFilmRatings);");
assert.ok(!evaluate("entries.some(e=>e.year===1894)"));
const featured=evaluate("entries.filter(e=>/Medabots|Doraemon|Oliver e Benji/i.test(e.title))");
assert.equal(featured.length,4);
for(const entry of featured){
 const selected=evaluate("filmPoster("+JSON.stringify({id:entry.id})+")");
 assert.ok(selected && !selected.includes("undefined"),entry.title);
}

// As duas escolhas editoriais resistem às próximas atualizações automáticas.
assert.equal(evaluate('posterRegions.url({imdb:"tt10241620",posterRank:0,localizedPoster:"/outra.jpg"})'),"https://image.tmdb.org/t/p/w500/6II4Mf9Bgzqr6G4i6WKrN0OBhJm.jpg");
assert.equal(evaluate('posterRegions.url({imdb:"tt12354740",posterRank:0,localizedPoster:"/outra.jpg"})'),"https://image.tmdb.org/t/p/w500/3RF3n75HLIPtOaCZGqdt5OzkbFB.jpg");

import {translatedEpisode,collectEpisodes} from "./episodes.mjs";
const translations=[
 {iso_639_1:"pt",iso_3166_1:"BR",data:{name:"Teste BR"}},
 {iso_639_1:"en",iso_3166_1:"US",data:{name:"English title"}},
 {iso_639_1:"pt",iso_3166_1:"PT",data:{name:"Episódio 7 - Título português"}}
];
assert.deepEqual(translatedEpisode({translations}),{pt:"Título português"});
assert.deepEqual(translatedEpisode({translations:translations.slice(0,2)}),{en:"English title"});
assert.equal(translatedEpisode({translations:[{iso_639_1:"en",iso_3166_1:"US",data:{name:"Episode 7"}}]}),null);
const record={tmdbId:12};
const requested=[];
await collectEpisodes({imdb:"tt0077013",type:"series"},record,["T2.E07.mp4","S2E07.webm","trailer.mp4"],async(source,path)=>{
 assert.equal(source,"tmdb");
 requested.push(path);
 return {translations};
});
assert.deepEqual(requested,["tv/12/season/2/episode/7/translations"]);
assert.deepEqual(record.episodes,{"2x7":{pt:"Título português"}});
const seriesEntry={...evaluate("entries.find(e=>e.approved?.length>5)"),episodeTitles:{}};
const fileInfo=scope.episodeInfo({name:"S02E07.mp4"});
const filmEntry=scope.filmFor(seriesEntry);
const oldEpisodeData=filmEntry.episodes;
filmEntry.episodes=record.episodes;
assert.equal(scope.episodeLabel(fileInfo,seriesEntry),"T2 · Episódio 7 — Título português");
assert.equal(scope.episodeLabel({...fileInfo,season:1},seriesEntry),"T1 · Episódio 7");
filmEntry.episodes=oldEpisodeData;
console.log("OK: títulos PT-PT, inglês, temporadas, ficheiros repetidos e títulos em falta.");

const shows=evaluate("entries.filter(e=>e.approved?.length>1)");
for(const show of shows){
 const data=scope.filmFor(show);
 if(!data.episodes)continue;
 for(const name of show.approved){
   const file=scope.episodeInfo({name});
   const key=file.season+"x"+file.number;
   const sourceTitle=data.episodes[key];
   if(!sourceTitle)continue;
   const label=scope.episodeLabel(file,show);
   assert.ok(label.includes(" — "),show.id+" "+key);
   if(/1994-pt-pt$/i.test(show.id) && key==="1x1" && !show.episodeTitles?.[key])assert.match(label,/Lagarto/i);
 }
}

import {withEpisodeTitles} from "./catalog.mjs";

// A edição altera apenas o texto. Duas temporadas e dois formatos do mesmo episódio.
const originalShow={id:"serie-teste",title:"Série de teste",files:["S01E01.mp4","S01E01.webm","T2.E01.mp4"],film:{imdb:"tt1234567",type:"series"},year:"1999"};
const customShow=withEpisodeTitles(originalShow,{"1x1":"  A ilha perdida  ","2x1":"A segunda ilha"});
assert.deepEqual(customShow.episodeTitles,{"1x1":"A ilha perdida","2x1":"A segunda ilha"});
assert.deepEqual(customShow.files,originalShow.files);
assert.equal(originalShow.episodeTitles,undefined);
assert.equal(changes([originalShow],[customShow])[0].titles,2);
assert.equal(changes([customShow],[withEpisodeTitles(customShow,{"2x1":"A segunda ilha"})])[0].titles,1);
assert.deepEqual(withEpisodeTitles(customShow,{}),originalShow);
assert.throws(()=>withEpisodeTitles(originalShow,{"3x1":"Não existe"}));
assert.throws(()=>withEpisodeTitles(originalShow,{"1x1":"A".repeat(181)}));
assert.throws(()=>withEpisodeTitles(originalShow,{"1x1":42}));
assert.throws(()=>withEpisodeTitles(originalShow,{"1x1":"linha\nextra"}));

scope.testSeries=customShow;
evaluate("installArchive(testSeries)");
const entryForEdit=evaluate("entries.find(e=>e.id===testSeries.id)");
const filmForEdit=scope.filmFor(entryForEdit);
filmForEdit.episodes={"1x1":{en:"First Island"}};
const labelForEdit=name=>scope.episodeLabel(scope.episodeInfo({name}),entryForEdit);
assert.equal(labelForEdit("S01E01.mp4"),"T1 · Episódio 1 — A ilha perdida");
filmForEdit.episodes["1x1"]={pt:"Novo título da API"};
assert.equal(labelForEdit("S01E01.webm"),"T1 · Episódio 1 — A ilha perdida");
assert.equal(labelForEdit("T2.E01.mp4"),"T2 · Episódio 1 — A segunda ilha");
entryForEdit.episodeTitles={};
assert.equal(labelForEdit("S01E01.mp4"),"T1 · Episódio 1 — Novo título da API");
console.log("OK: títulos personalizados, revisão, temporadas e reposição automática.");

assert.equal(changes([originalShow],[customShow])[0].action,"Títulos");

// Simular uma ficha aberta com títulos da API enquanto chega um novo catálogo.
const stalePage={id:"serie-cache",approved:["T1.E03.mp4","S01E06.mp4"]};
const latest='window.archiveCatalog = '+JSON.stringify([{id:stalePage.id,episodeTitles:{"1x3":"3. O Primeiro Amigo","1x6":"6. A Traição de Dyce"}}])+';';
const readPublished=source=>scope.episodeNames.readTitles(source,stalePage);
stalePage.episodeTitles=readPublished(latest);
const asSeen=(n,title)=>scope.episodeNames.title({episodeTitles:{["1x"+n]:title}},{season:1,number:n});
assert.equal(asSeen(3,stalePage.episodeTitles["1x3"]),"Episódio 3 — O Primeiro Amigo");
assert.equal(asSeen(6,stalePage.episodeTitles["1x6"]),"Episódio 6 — A Traição de Dyce");
assert.equal(asSeen(6,"3. As regras"),"Episódio 6 — 3. As regras");
assert.equal(asSeen(1,"3.14"),"Episódio 1 — 3.14");
assert.equal(Object.keys(readPublished('window.archiveCatalog = [{"id":"serie-cache"}];')).length,0);
assert.throws(()=>readPublished(latest+'alert(1);'));
assert.throws(()=>readPublished(latest.replace("1x3","1x8")));
assert.equal(readPublished("window.archiveCatalog = [];"),null);
for(const item of records){
 if(!item.episodeTitles)continue;
 const saved=scope.episodeNames.readTitles(readFileSync(new URL("../catalog.js",import.meta.url),"utf8"),{id:item.id,approved:item.files});
 assert.deepEqual({...saved},{...item.episodeTitles});
}
console.log("OK: releitura das edições guardadas e apresentação sem numeração duplicada.");

const caseStudy=evaluate('entries.find(e=>e.id==="tintin-o-caso-girassol-pt-pt")');
assert.equal(caseStudy.format,"Filme");
assert.equal(caseStudy.type,"Animação");
assert.equal(caseStudy.authorized,true);
assert.equal(caseStudy.approved.length,1);
const kinds=scope.catalogTypes;
const original={id:"teste-auto",film:{type:"series",genres:["Animation"],country:"Japan"},files:["S01E01.mp4"],episodeTitles:{"1x1":"A partida"}};
const automatic=kinds.classify(original,null,null);
assert.deepEqual({...automatic},original);
assert.equal(kinds.automatic(original.film).category,"Anime");
assert.equal(kinds.automatic({type:"movie",genres:["Animation"]}).category,"Animação");
assert.equal(kinds.automatic({type:"series",genres:["Drama"]}).format,"Série");
assert.equal(kinds.automatic({type:"movie",genres:["Drama"]}).category,"Live-action");
assert.equal(kinds.provider("mini"),"series");
assert.equal(kinds.provider("movie"),"movie");
assert.throws(()=>kinds.classify(original,"inexistente",null));
assert.throws(()=>kinds.classify(original,null,"<img>"));
const classifyInCatalog=(fmt,category)=>{
 scope.classificationTest=kinds.classify(original,fmt,category);
 evaluate("installArchive(classificationTest)");
 return evaluate("entries.find(e=>e.id===classificationTest.id)");
};
assert.equal(classifyInCatalog("Filme",null).format,"Filme");
assert.equal(classifyInCatalog("Filme",null).type,"Anime");
assert.equal(classifyInCatalog(null,"Animação").format,"Série");
assert.equal(classifyInCatalog(null,"Animação").type,"Animação");
const restored=classifyInCatalog(null,null);
assert.equal(restored.format,"Série");
assert.equal(restored.type,"Anime");
assert.deepEqual([...restored.approved],original.files);
assert.equal(restored.episodeTitles["1x1"],"A partida");
console.log("OK: formato e produção independentes, reposição da API, Tintin e preservação dos episódios.");

const independentlySaved=kinds.classify(original,"Filme",null);
assert.deepEqual(changes([original],[independentlySaved])[0].classification,["Formato: Automático → Filme"]);
assert.deepEqual(changes([independentlySaved],[original])[0].classification,["Formato: Filme → Automático"]);
assert.deepEqual(kinds.classify(independentlySaved,null,null).episodeTitles,original.episodeTitles);

const sample={files:["a.mp4","b.mp4"],episodeTitles:{"1x1":"Teste"}};
const custom=withExtras(sample,[{label:"Abertura",video:"32L8EaTb4VE"}],57,{"a.mp4":110,"b.mp4":0});
assert.equal(custom.episodeIntros["a.mp4"],110);
assert.equal(custom.episodeIntros["b.mp4"],0);
const general=withExtras(custom,custom.extras,57);
assert.equal(general.episodeIntros,undefined);
const off=withExtras(custom,custom.extras,0);
assert.equal(off.introSeconds,undefined);
assert.equal(off.episodeIntros,undefined);
assert.deepEqual(off.extras,custom.extras);
assert.deepEqual(off.episodeTitles,sample.episodeTitles);
assert.throws(()=>withExtras(sample,[],57,{"outro.mp4":45}));
assert.throws(()=>withExtras(sample,[],0,{"a.mp4":20}));
assert.throws(()=>withExtras(sample,[],57,{"a.mp4":-1}));
assert.throws(()=>withExtras(sample,[{label:"Vídeo",video:"invalido"}],0));
console.log("OK: salto geral, exceções por episódio, desativação e extras.");

// Uma correção editorial continua ativa depois de uma nova resposta do fornecedor.
const manualFields=cleanEditorial({cast:"Ana, Pedro",cover:"posters/exemplo.webp",name:" Título apiFilmTest ",dubbingCast:"Eva | Rita"});
const apiFilmTest={name:"Automático",cast:["Paulo"]};
assert.equal(editorialFilm(apiFilmTest,manualFields).name,"Título apiFilmTest");
assert.deepEqual(editorialFilm(apiFilmTest,manualFields).cast,["Ana","Pedro"]);
assert.deepEqual(apiFilmTest.cast,["Paulo"]);
assert.equal(editorialFilm(apiFilmTest,cleanEditorial({name:""})).name,"Automático");
assert.throws(()=>cleanEditorial({cover:"javascript:alert(1)"}));
assert.throws(()=>cleanEditorial({dubbingCast:"Sem personagem"}));
assert.throws(()=>cleanEditorial({imdb:"1234"}));
assert.throws(()=>cleanEditorial({reference:"http://example.org"}));
assert.throws(()=>cleanEditorial({unexpected:"teste"}));
assert.deepEqual(validateSite({headline:"  Novos títulos  "}),{headline:"Novos títulos"});
assert.throws(()=>validateSite({projects:"Série | Texto | Em curso | 101"}));
assert.throws(()=>validateSite({social0:"javascript:alert(1)"}));
assert.throws(()=>validateSite({accent:"red;display:none"}));
const overdrive=records.find(item=>item.id.startsWith("power-rangers-operacao-overdrive-"));
assert.ok(overdrive.files.length>=32);
for(let i=15;i<=32;i++){
 const code="15x"+i;
 assert.ok(overdrive.episodeTitles[code] && overdrive.episodeTitlesEN[code]);
 assert.ok(overdrive.files.some(file=>file.includes("S15E"+i+".")));
}
console.log("OK: dados editoriais, reposição automática, conteúdo do site e títulos de Overdrive.");
