import "../classification.js";
import fs from "node:fs/promises";
import "../episodes.js";

export function withEpisodeTitles(record,titles){
  const values=globalThis.episodeNames.validate(titles,record.files);
  const updated={...record};
  if(Object.keys(values).length)updated.episodeTitles=values;
  else delete updated.episodeTitles;
  return updated;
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
    const {id,title,year,description,film,files,previous,episodeTitles,action,format,category}=JSON.parse(body);
    if(!/^[\w][\w.-]{0,99}$/.test(id))throw Error();
    const source=(await fs.readFile(file,'utf8')).trim();
    if(!source.startsWith(prefix)) throw Error();
    const items=JSON.parse(source.slice(prefix.length,-1));
    const index=items.findIndex(x=>x.id===id);
    if(JSON.stringify(items[index]??null)!==JSON.stringify(previous)) return res.writeHead(409).end();
    let record;
    if(action==="classification"){
      if(index<0)throw Error();
      record=globalThis.catalogTypes.classify(items[index],format,category);
    }else if(action==="episodeTitles"){
      if(index<0)throw Error();
      record=withEpisodeTitles(items[index],episodeTitles);
    }else{
      if(action!==undefined)throw Error();
      if(typeof title!=='string' || !title.trim() ||
         typeof description!=='string' || !/^\d{4}$|^—$/.test(year) ||
         !Array.isArray(files) || !files.every(x=>typeof x==='string' && /\.(mp4|webm|ogv)$/i.test(x))) throw Error();
      record=withEpisodeTitles({...items[index],id,title,year,description,film,files},episodeTitles??items[index]?.episodeTitles??{});
      if(format!==undefined || category!==undefined)
        record=globalThis.catalogTypes.classify(record,format===undefined?record.format??null:format,category===undefined?record.category??null:category);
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
