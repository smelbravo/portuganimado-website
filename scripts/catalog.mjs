import "../classification.js";
import "../editorial.js";
import fs from "node:fs/promises";
import "../episodes.js";

export function withEpisodeTitles(record,titles){
  const values=globalThis.episodeNames.validate(titles,record.files);
  const updated={...record};
  if(Object.keys(values).length)updated.episodeTitles=values;
  else delete updated.episodeTitles;
  return updated;
}

export function withExtras(record,extras,introSeconds,episodeIntros={}){
  if(!Array.isArray(extras)||extras.length>50)throw Error();
  if(!Number.isInteger(introSeconds)||introSeconds<0||introSeconds>59999)throw Error();
  const updated={...record};
  if(introSeconds)updated.introSeconds=introSeconds;
  else delete updated.introSeconds;
  if(!episodeIntros || typeof episodeIntros!=="object" || Array.isArray(episodeIntros))throw Error();
  const overrides=Object.entries(episodeIntros);
  for(const [name,time] of overrides){
    if(!introSeconds || !record.files.includes(name) || !Number.isInteger(time) || time<0 || time>59999)throw Error();
  }
  if(overrides.length)updated.episodeIntros=Object.fromEntries(overrides);
  else delete updated.episodeIntros;
  if(extras.length)updated.extras=extras.map(({label,video})=>{
    if(typeof label!=="string"||!label.trim()||label.length>100||
       typeof video!=="string"||!/^[a-zA-Z0-9_-]{11}$/.test(video))throw Error();
    return {label:label.trim(),video};
  });
  else delete updated.extras;
  return updated;
}

function normalizeTitle(title){
  return title.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
}

export async function findDubbingPage(title,year){
  const query=new URLSearchParams({action:"query",format:"json",list:"search",srsearch:title,srprop:"",srlimit:"20"});
  const response=await fetch("https://wikidobragens.fandom.com/pt/api.php?"+query,{signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw Error("Wiki indisponível");
  const data=await response.json();
  const matches=data.query.search.filter(page=>{
    const name=page.title.replace(/\s*\([^()]*\b(\d{4})\)$/, (suffix,date)=>date===String(year)?"":suffix);
    return page.ns===0 && Number.isInteger(page.pageid) && normalizeTitle(name)===normalizeTitle(title);
  });
  if(matches.length===1)return {page:matches[0].pageid,title:matches[0].title};
}

const file = new URL('../catalog.js',import.meta.url);
const prefix = 'window.archiveCatalog = ';
let busy = false;

export async function save(req,res,port) {
  const local = '127.0.0.1:'+port;
  if(req.url!=='/catalog' || req.method!=='POST' || req.headers.host!==local ||
     req.headers.origin!=='http://'+local || req.headers['content-type']!=='application/json')
    return res.writeHead(403).end();
  if(busy) return res.writeHead(409).end();
  busy=true;
  try {
    let body='';
    req.setEncoding('utf8');
    for await(const chunk of req) {
      body+=chunk;
      if(body.length>500000) throw Error();
    }
    const {id,title,year,description,film,files,editorial,hidden,manualDescription,localOnly,language,seasonNames,tmdbOverride,previous,episodeTitles,episodeTitlesEN,action,format,category,gallery,extras,introSeconds,episodeIntros}=JSON.parse(body);
    if(!/^[\w][\w.-]{0,99}$/.test(id))throw Error();
    const source=(await fs.readFile(file,'utf8')).trim();
    if(!source.startsWith(prefix)) throw Error();
    const items=JSON.parse(source.slice(prefix.length,-1));
    const index=items.findIndex(x=>x.id===id);
    if(JSON.stringify(items[index]??null)!==JSON.stringify(previous)) return res.writeHead(409).end();
    let record;
    if(action==="extras"){
      if(index<0)throw Error();
      record=withExtras(items[index],extras,introSeconds,episodeIntros);
      if(gallery!==undefined){
        if(!Array.isArray(gallery)||gallery.length>50)throw Error();
        record.gallery=gallery.map(({src,label})=>{
          if(typeof src!=="string"||src.length>1500||!/^https:\/\/[^\s]+$|^(?:[\w-]+\/)*[\w.-]+\.(png|webp|jpe?g)$/i.test(src))throw Error();
          if(typeof label!=="string"||!label.trim()||label.length>120)throw Error();
          return {src,label:label.trim()};
        });
        if(!gallery.length)delete record.gallery;
      }
    }else if(action==="classification"){
      if(index<0)throw Error();
      record=globalThis.catalogTypes.classify(items[index],format,category);
    }else if(action==="episodeTitles"){
      if(index<0)throw Error();
      record=withEpisodeTitles(items[index],episodeTitles);
    }else{
      if(action!==undefined)throw Error();
      if(typeof title!=='string' || !title.trim() || title.length>160 ||
         typeof description!=='string' || !/^\d{4}$|^—$/.test(year) ||
         !Array.isArray(files) || new Set(files).size!==files.length || !files.every(x=>typeof x==='string' && /\.(mp4|webm|ogv)$/i.test(x))) throw Error();
      record=withEpisodeTitles({...items[index],id,title,year,description,film,files},episodeTitles??items[index]?.episodeTitles??{});
      if(editorial!==undefined){
        const values=globalThis.cleanEditorial(editorial);
        if(Object.keys(values).length)record.editorial=values;
        else delete record.editorial;
      }
      if(items[index]?.localOnly && files.length)throw Error();
      if(localOnly===true){
        if(files.length || (index<0 && !/^local-[a-f0-9-]{36}$/.test(id)))throw Error();
        record.localOnly=true;
      }
      if(hidden===true)record.hidden=true;
      else if(hidden===false)delete record.hidden;
      if(manualDescription!==undefined){
        if(manualDescription===null)delete record.manualDescription;
        else if(typeof manualDescription==="string" && manualDescription.length<=12000)record.manualDescription=manualDescription;
        else throw Error();
      }
      if(format!==undefined || category!==undefined)
        record=globalThis.catalogTypes.classify(record,format===undefined?record.format??null:format,category===undefined?record.category??null:category);
    }
    if(episodeTitlesEN!==undefined){
      const english=episodeNames.validate(episodeTitlesEN,record.files);
      if(Object.keys(english).length)record.episodeTitlesEN=english;
      else delete record.episodeTitlesEN;
    }
    if(tmdbOverride!==undefined){
      if(tmdbOverride===null)delete record.tmdbOverride;
      else{
        const {id,kind}=tmdbOverride;
        if(!Number.isSafeInteger(id)||id<1||!["tv","movie"].includes(kind))throw Error();
        record.tmdbOverride={kind,id};
      }
    }
    if(language!==undefined || (!action && !record.language)){
      const value=language===undefined?"PT-PT":language;
      if(typeof value!=="string" || !value.trim() || value.length>40 || /[<>\r\n]/.test(value))throw Error();
      record.language=value.trim();
    }
    if(seasonNames!==undefined || record.seasonNames){
      const available=new Set([...episodeNames.numbered(record.files).values()].map(f=>String(f.season)));
      const names=seasonNames??record.seasonNames;
      if(!names || typeof names!=="object" || Array.isArray(names))throw Error();
      const valid=[];
      for(const [key,name] of Object.entries(names)){
        if(!available.has(key))continue;
        if(typeof name!=="string" || name.length>80 || /[<>\r\n]/.test(name))throw Error();
        if(name.trim())valid.push([key,name.trim()]);
      }
      if(valid.length)record.seasonNames=Object.fromEntries(valid);
      else delete record.seasonNames;
    }
    if(record.episodeIntros){
      const valid=Object.entries(record.episodeIntros).filter(([name])=>record.files.includes(name));
      if(valid.length)record.episodeIntros=Object.fromEntries(valid);
      else delete record.episodeIntros;
    }
    if(!action){
      if(items[index]?.title!==title || items[index]?.year!==year)delete record.dubbingPage;
      if(!record.dubbingPage && !record.editorial?.wiki && !record.editorial?.dubbingCast){
        try{
          const page=await findDubbingPage(title,year);
          if(page)record.dubbingPage=page;
        }catch{
          // A indisponibilidade da Wiki não impede a gravação local.
        }
      }
    }
    if(index<0) items.unshift(record);
    else items[index]=record;
    const temp=new URL('../.catalog-writing',import.meta.url);
    await fs.writeFile(temp,prefix+JSON.stringify(items,null,2)+';\n',{flag:'wx'});
    try {await fs.rename(temp,file)}
    catch(error){await fs.unlink(temp);throw error}
    res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(record));
  } catch {res.writeHead(400).end()}
  finally {busy=false}
}
