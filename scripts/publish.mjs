import {parseContent} from "./site.mjs";
const allowedFiles=["catalog.js","site-content.js"];
function safeDiff(diff){
 const files=diff.split("\n");
 return files.every(file=>allowedFiles.includes(file));
}
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

const run=promisify(execFile);
const cwd=fileURLToPath(new URL('../',import.meta.url));
const repository="smelbravo/portuganimado-website";
const url="https://github.com/"+repository+".git";
const prefix="window.archiveCatalog = ";
let publishing=false;

async function git(...args){
  const result=await run("git",args,{cwd,timeout:30000,windowsHide:true,
    env:{...process.env,GIT_TERMINAL_PROMPT:"0"}});
  return result.stdout.trim();
}

function records(source){
  const text=source.trim();
  if(!text.startsWith(prefix)||!text.endsWith(";"))throw Error("Catálogo inválido.");
  return JSON.parse(text.slice(prefix.length,-1));
}

export function changes(before,after){
  const old=new Map(before.map(item=>[item.id,item]));
  const result=[];
  for(const item of after){
    const previous=old.get(item.id);
    if(JSON.stringify(previous)!==JSON.stringify(item)){
      const keys=new Set([previous,item].flatMap(record=>[
        ...Object.keys(record?.episodeTitles||{}),...Object.keys(record?.episodeTitlesEN||{})
      ]));
      const titles=[...keys].filter(key=>previous?.episodeTitles?.[key]!==item.episodeTitles?.[key] ||
        previous?.episodeTitlesEN?.[key]!==item.episodeTitlesEN?.[key]).length;
      const titlesOnly=titles>0 && JSON.stringify({...previous,episodeTitles:null,episodeTitlesEN:null})===JSON.stringify({...item,episodeTitles:null,episodeTitlesEN:null});
      const classification=[["format","Formato"],["category","Tipo"],["language","Idioma"]]
        .filter(([key])=>previous?.[key]!==item[key])
        .map(([key,label])=>label+": "+(previous?.[key]||"Automático")+" → "+(item[key]||"Automático"));
      if(!!previous?.hidden!==!!item.hidden)classification.push(item.hidden?"Ocultar":"Voltar a mostrar");
      const dataKeys=new Set([...Object.keys(previous?.editorial||{}),...Object.keys(item.editorial||{})]);
      for(const field of dataKeys){
        if(previous?.editorial?.[field]!==item.editorial?.[field])classification.push(editorialFields[field]?.[0]||field);
      }
      result.push({id:item.id,title:item.title||item.id,classification,action:titlesOnly?"Títulos":previous?"Editar":"Adicionar",
        videos:item.files.length,was:previous?.files.length||0,titles});
    }
    old.delete(item.id);
  }
  if(old.size)throw Error("Há remoções. Revê o catálogo no Git.");
  return result;
}

async function inspect(){
  const branch=await git("branch","--show-current");
  if(branch!=="main")throw Error("Para publicar, abre o projeto em main.");
  if(await git("remote","get-url","--push","origin")!==url)
    throw Error("Confirma o endereço de origin antes de publicar.");
  const head=await git("rev-parse","HEAD");
  const remote=(await git("ls-remote","--exit-code","origin","refs/heads/main")).split(/\s/)[0];
  const pending=head!==remote;
  if(pending){
    const parent=await git("rev-parse","HEAD^");
    if(parent!==remote || await git("log","-1","--format=%s")!=="Atualizar catálogo pelo editor" ||
       !safeDiff(await git("diff","--name-only",remote,head)))
      throw Error("O GitHub e a cópia local divergem. Sincroniza main antes de publicar.");
  }
  if(await git("diff","--cached","--name-only"))throw Error("Há alterações preparadas no Git. Revê-as antes de publicar.");
  const before=records(await git("show",remote+":catalog.js"));
  const after=records(await readFile(new URL('../catalog.js',import.meta.url),"utf8"));
  const hash=await git("hash-object","catalog.js");
  const siteHash=await git("hash-object","site-content.js");
  const original=parseContent(await git("show",remote+":site-content.js"));
  const edited=parseContent(await readFile(new URL("../site-content.js",import.meta.url),"utf8"));
  const items=changes(before,after);
  const fields=Object.keys(siteSchema).filter(key=>original[key]!==edited[key]).map(key=>siteSchema[key][0]);
  if(fields.length)items.push({id:"site",title:"Conteúdo do site",classification:fields,action:"Site",videos:0,was:0,titles:0});
  return {version:[remote,head,hash,siteHash].join(":"),items,pending,head,hash,siteHash};
}

export async function publish(req,res,port){
  const host="127.0.0.1:"+port;
  if(req.method!=="POST"||req.headers.host!==host||req.headers.origin!=="http://"+host||
     req.headers["content-type"]!=="application/json")return res.writeHead(403).end();
  if(publishing)return res.writeHead(409).end();
  publishing=true;
  res.setHeader("Content-Type","application/json");
  try{
    let raw="";
    for await(const part of req){
      raw+=part;
      if(raw.length>512)throw Error("Pedido inválido.");
    }
    const body=JSON.parse(raw);
    const plan=await inspect();
    if(body.action==="preview")return res.end(JSON.stringify(plan));
    if(body.action!=="publish" || body.version!==plan.version || (!plan.items.length&&!plan.pending))
      throw Error("Volta a rever as alterações antes de publicar.");
    await run(process.execPath,["scripts/check.mjs"],{cwd,timeout:30000,windowsHide:true});
    if(await git("hash-object","site-content.js")!==plan.siteHash || await git("hash-object","catalog.js")!==plan.hash)throw Error("A ficha mudou. Revê as alterações.");
    if(await git("rev-parse","HEAD:site-content.js")!==plan.siteHash || await git("rev-parse","HEAD:catalog.js")!==plan.hash){
      await git("commit","--only","-m","Atualizar catálogo pelo editor","--",...allowedFiles);
    }
    const commit=await git("rev-parse","HEAD");
    if(await git("rev-parse","HEAD:site-content.js")!==plan.siteHash || await git("rev-parse","HEAD:catalog.js")!==plan.hash ||
       await git("rev-parse","HEAD^")!==plan.version.split(":")[0] ||
       !safeDiff(await git("diff","--name-only","HEAD^","HEAD")))
      throw Error("O histórico mudou. Confirma o commit antes de enviar.");
    await git("push","origin",commit+":refs/heads/main");
    res.end(JSON.stringify({commit}));
  }catch(error){
    res.writeHead(409).end(JSON.stringify({error:error.cmd?
      "Falha na validação ou no Git. Verifica a ligação e as permissões e volta a rever as alterações.":error.message}));
  }finally{publishing=false}
}
