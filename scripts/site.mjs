import "../editorial.js";
import "../site-schema.js";
import fs from "node:fs/promises";
const prefix="window.siteContent = ";
const file=new URL("../site-content.js",import.meta.url);
export function parseContent(source){
 const text=source.trim();
 if(!text.startsWith(prefix)||!text.endsWith(";"))throw Error("Conteúdo inválido.");
 const data=JSON.parse(text.slice(prefix.length,-1));
 if(JSON.stringify(data)!==JSON.stringify(validateSite(data)))throw Error("Revê o conteúdo do site.");
 return data;
}
let busy=false;
export async function saveContent(req,res,port){
 const host="127.0.0.1:"+port;
 if(req.method!=="POST"||req.headers.host!==host||req.headers.origin!=="http://"+host||req.headers["content-type"]!=="application/json")return res.writeHead(403).end();
 if(busy)return res.writeHead(409).end();
 busy=true;
 try{
   let raw="";
   for await(const piece of req.setEncoding("utf8")){
     raw+=piece;
     if(raw.length>150000)throw Error();
   }
   const {previous,data}=JSON.parse(raw);
   const current=parseContent(await fs.readFile(file,"utf8"));
   if(JSON.stringify(previous)!==JSON.stringify(current))return res.writeHead(409).end();
   const values=validateSite(data);
   const temp=new URL("../.site-writing",import.meta.url);
   await fs.writeFile(temp,prefix+JSON.stringify(values,null,2)+";\n",{flag:"wx"});
   try{await fs.rename(temp,file)}catch(error){await fs.unlink(temp);throw error}
   res.writeHead(200,{"Content-Type":"application/json"}).end(JSON.stringify(values));
 }catch{res.writeHead(400).end()}
 finally{busy=false}
}
