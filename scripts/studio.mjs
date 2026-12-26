import {spawn} from "node:child_process";
import {existsSync} from "node:fs";
import path from "node:path";
import {setTimeout as wait} from "node:timers/promises";

const address="http://127.0.0.1:"+Number(process.env.PORT||8080)+"/editor.html";
async function running(){
  try{
    const response=await fetch(address,{signal:AbortSignal.timeout(1300)});
    return response.ok && (await response.text()).includes('id="publishPanel"');
  }catch{return false}
}
if(!(await running())){
  await import("./serve.mjs");
  for(let i=0;i<20 && !(await running());i++)await wait(150);
  if(!(await running()))throw Error("O servidor local não respondeu.");
}
const edge=path.join(process.env["ProgramFiles(x86)"]||"C:/Program Files (x86)","Microsoft/Edge/Application/msedge.exe");
const child=existsSync(edge)?spawn(edge,["--app="+address],{detached:true,stdio:"ignore"}):
  spawn("explorer.exe",[address],{detached:true,stdio:"ignore"});
child.unref();
