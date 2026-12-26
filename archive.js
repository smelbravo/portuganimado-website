function archiveId(link) {
 const url = new URL(link);
 const id = decodeURIComponent(url.pathname.split("/")[2] || "");
 if (url.protocol !== "https:" || !["archive.org","www.archive.org"].includes(url.hostname)
     || !/^\/(details|download|embed)\//.test(url.pathname) || !/^[\w][\w.-]{0,99}$/.test(id))
   throw Error("Usa um link https://archive.org/details/…");
 return id;
}

function publicVideos(item) {
 if (item.is_dark || item.metadata?.["access-restricted-item"] === true ||
     /^(true|1|yes)$/i.test(item.metadata?.["access-restricted-item"])) return [];
 return (item.files || []).filter(file => !file.private && !file.restricted &&
   /\.(mp4|webm|ogv)$/i.test(file.name) && !file.name.split("/").some(part => !part || part==="." || part===".."));
}

function installArchive(record) {
 const {id,title,film,files} = record;
 const series = film?.type === "series";
 const entry = {id,title,year:record.year,type:"Live-action",format:series?"Série":"Filme",
   genre:film?.genres?.[0] || "Outro",desc:record.description,quality:"",seasons:1,
   tone:"#5f566c",source:"Internet Archive",lang:"Idioma por confirmar",live:true,
   authorized:files.length>0,approved:files,i:-1};
 const index = entries.findIndex(item => item.id===id);
 if(index<0) entries.unshift(entry);
 else if(!film) {
   entries[index]={...entries[index],authorized:files.length>0,approved:files};
   return;
 }
 else entries[index]={...entries[index],title,year:record.year,desc:record.description,format:entry.format,authorized:entry.authorized,approved:files};
 filmData[id]={...film,overviewPT:record.description};
}

async function playArchive(entry) {
 const host=document.getElementById("watch");
 if(!host || host.dataset.loading) return;
 host.scrollIntoView({block:"center"});
 if(host.querySelector("video")) return;
 const status=document.getElementById("streamStatus");
 host.dataset.loading="true";
 status.textContent="A verificar os vídeos no Internet Archive…";
 try {
   const meta=await getMeta(entry);
   if(!host.isConnected) return;
   const files=meta.playable.slice().sort((a,b)=>a.name.localeCompare(b.name,"pt",{numeric:true}));
   if(!files.length) throw Error("Nenhum vídeo aprovado disponível.");
   const video=document.createElement("video");
   video.className="player";
   video.controls=true;
   video.playsInline=true;
   video.preload="metadata";
   video.setAttribute("aria-label",entry.title);
   const select=document.createElement("select");
   select.setAttribute("aria-label","Escolher vídeo");
   select.style.maxWidth="100%";
   files.forEach(file=>select.add(new Option(episodeLabel(file.name),file.name)));
   function start() {
     const file=select.value.split("/").map(encodeURIComponent).join("/");
     video.src=A+"/download/"+encodeURIComponent(entry.id)+"/"+file;
     status.textContent=select.value;
     video.play().catch(()=>{if(!video.error) status.textContent="Carrega em Reproduzir para começar."});
   }
   video.onerror=()=>{status.textContent="Não foi possível reproduzir este ficheiro. Verifica a ligação ou escolhe outro formato."};
   select.onchange=start;
   host.querySelector(".stream-placeholder").replaceWith(video);
   if(files.length>1) video.before(select);
   start();
 } catch(error) {
   status.textContent=error.message+" Tenta novamente mais tarde.";
 } finally {delete host.dataset.loading}
}

function episodeLabel(name) {
 const match=name.match(/[ST](\d+)[._ -]*E(\d+)/i);
 return match ? 'Temporada '+Number(match[1])+' · Episódio '+Number(match[2]) : name;
}
