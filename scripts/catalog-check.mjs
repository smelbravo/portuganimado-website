import {readFileSync} from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
import {changes} from "./publish.mjs";

const scope=vm.createContext({window:{},structuredClone});
for(const name of ["movie-data","ratings-base","ratings","posters","metadata","entries","catalog","archive","dubbing","sources"]){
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
