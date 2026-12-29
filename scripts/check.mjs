import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=['site-editor.js','site-content.js','site-schema.js','editorial.js','editorial-editor.js','index.html','editor.html','app.js','dubbing.js','sources.js','ratings-base.js','episodes.js','ratings.js','entries.js','classification.js','archive.js','catalog.js','episode-editor.js','classification-editor.js','editor.js','posters.js','metadata.js','movie-data.js','style.css','hero.png','portuganimado-logo.png','.nojekyll'];
for(const name of files){if(!fs.existsSync(path.join(root,name)))throw Error('Ficheiro em falta: '+name);}
for(const name of ['editorial.js','editorial-editor.js','site-editor.js','site-schema.js','site-content.js','scripts/site.mjs','scripts/episodes.mjs','scripts/ratings.mjs','scripts/studio.mjs','scripts/serve.mjs','scripts/publish.mjs','scripts/catalog.mjs','app.js','dubbing.js','sources.js','ratings-base.js','episodes.js','ratings.js','entries.js','classification.js','archive.js','catalog.js','episode-editor.js','classification-editor.js','editor.js','posters.js','metadata.js','movie-data.js']){
  const r=spawnSync(process.execPath,['--check',path.join(root,name)],{stdio:'inherit'});
  if(r.status!==0)throw Error('Erro de sintaxe: '+name);
}
const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'movie-data.js'),'utf8'),context);
for(const [id,item] of Object.entries(context.window.PA_MOVIE_DATA.items)){
  for(const key of ['localPoster','ptPoster'])if(item[key]&&!fs.existsSync(path.join(root,item[key])))throw Error('Cartaz em falta: '+id+' / '+item[key]);
}
console.log('OK: sintaxe, ficheiros estáticos e cartazes verificados.');
