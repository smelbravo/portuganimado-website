import {saveContent} from "./site.mjs";
import { publish } from './publish.mjs';
import { save } from './catalog.mjs';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 8080);
const mime = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.svg':'image/svg+xml','.ico':'image/x-icon' };
http.createServer(async (req,res)=>{
  if(req.headers.host!=="127.0.0.1:"+port && req.headers.host!=="localhost:"+port)return res.writeHead(403).end();
  res.setHeader("X-Frame-Options","DENY");
  res.setHeader("X-Content-Type-Options","nosniff");
  if(req.url==="/site")return saveContent(req,res,port);
  if(req.url==="/publish")return publish(req,res,port);
  if(req.method!=="GET" && req.method!=="HEAD") return save(req,res,port);
  try {
    let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(pathname==='/'||pathname.endsWith('/'))pathname+='index.html';
    const target=path.resolve(root,'.'+pathname);
    if(pathname.includes('\\') || !target.startsWith(root+path.sep)||pathname.split('/').some(x=>x.startsWith('.')))throw Error('Forbidden');
    const data=await fs.readFile(target);
    res.writeHead(200,{'Content-Type':mime[path.extname(target)]||'application/octet-stream','Cache-Control':'no-cache'});
    res.end(data);
  } catch {res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('Ficheiro não encontrado.')}
}).listen(port,'127.0.0.1',()=>console.log('Portuganimado: http://127.0.0.1:'+port));
