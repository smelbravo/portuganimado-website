import fs from 'node:fs/promises';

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
    const {id,title,year,description,film,files,previous}=JSON.parse(body);
    if(!/^[\w][\w.-]{0,99}$/.test(id) || typeof title!=='string' || !title.trim() ||
       typeof description!=='string' || !/^\d{4}$|^—$/.test(year) ||
       !Array.isArray(files) || !files.every(x=>typeof x==='string' && /\.(mp4|webm|ogv)$/i.test(x))) throw Error();
    const source=(await fs.readFile(file,'utf8')).trim();
    if(!source.startsWith(prefix)) throw Error();
    const items=JSON.parse(source.slice(prefix.length,-1));
    const index=items.findIndex(x=>x.id===id);
    if(JSON.stringify(items[index]??null)!==JSON.stringify(previous)) return res.writeHead(409).end();
    const record={...items[index],id,title,year,description,film,files};
    if(index<0) items.unshift(record);
    else items[index]=record;
    const temp=new URL('../.catalog-writing',import.meta.url);
    await fs.writeFile(temp,prefix+JSON.stringify(items,null,2)+';\n',{flag:'wx'});
    try {await fs.rename(temp,file)}
    catch(error){await fs.unlink(temp);throw error}
    res.writeHead(200).end();
  } catch {res.writeHead(400).end()}
  finally {busy=false}
}
