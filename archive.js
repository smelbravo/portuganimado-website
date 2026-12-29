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

// Conservar os dados de origem para poder retirar uma escolha manual na mesma sessão.
const archiveDefaults=new Map(entries.map(e=>[e.id,e]));
function installArchive(record) {
 const {id,title,film,files} = record;
 const episodeTitles=record.episodeTitles||{};
 const base=archiveDefaults.get(id);
 const automatic=catalogTypes.automatic(film||filmData[id],base);
 const classification={editorial:record.editorial,manualDescription:record.manualDescription,hidden:record.hidden===true,dubbingPage:record.dubbingPage,episodeTitlesEN:record.episodeTitlesEN,seasonNames:record.seasonNames||{},format:record.format||automatic.format,type:record.category||automatic.category};
 const volume=record.tmdbOverride?.kind==="movie" && catalogTypes.isSeries(classification.format);
 classification.tmdbVolume=volume?record.tmdbOverride.id:null;
 const entry = {id,title,year:record.year,...classification,
   genre:film?.genres?.[0] || "Outro",desc:record.description,quality:"",seasons:1,
   tone:"#5f566c",source:"Internet Archive",lang:record.language||base?.lang||"Idioma por confirmar",live:true,
   authorized:files.length>0,approved:files,episodeTitles,i:-1};
 if((volume||!record.tmdbOverride) && filmData[id]?.tmdbOverride){
   delete filmData[id].tmdbOverride;
   delete filmData[id].tmdbId;
   delete filmData[id].tmdbRating;
 }
 if(record.tmdbOverride && !volume){
   const data={...(film||filmData[id]),tmdbOverride:record.tmdbOverride,tmdbId:record.tmdbOverride.id};
   if(film?.tmdbId!==data.tmdbId)delete data.tmdbRating;
   filmData[id]=data;
 }
 if(record.editorial?.quality)entry.quality=record.editorial.quality;
 if(record.editorial?.genres)entry.genre=record.editorial.genres.split(",")[0].trim();
 if(record.localOnly){entry.live=false;entry.source="Catálogo local";entry.approved=null}
 const index = entries.findIndex(item => item.id===id);
 if(index<0) entries.unshift(entry);
 else if(!film) {
   entries[index]={...entries[index],...classification,lang:entry.lang,authorized:files.length>0,approved:files,episodeTitles};
   return;
 }
 else entries[index]={...entries[index],title,year:record.year,desc:record.description,...classification,lang:entry.lang,authorized:entry.authorized,approved:files,episodeTitles};
 if(record.editorial?.quality)entries[index].quality=entry.quality;
 if(record.editorial?.genres)entries[index].genre=entry.genre;
 filmData[id]={...(record.tmdbOverride&&!volume?filmData[id]:film),overviewPT:film?.overviewPT||record.description};
}

function episodeInfo(file){return episodeNames.info(file)}

function episodeList(files) {
 return files.map(episodeInfo).sort((a,b)=>a.season-b.season || a.number-b.number ||
   a.name.localeCompare(b.name,"pt",{numeric:true}));
}

function episodeLabel(file,entry) {
 return file.number===null?file.name:(entry.seasonNames?.[file.season]||"T"+file.season)+" · "+episodeNames.title(entry,file);
}

function listCount(files){return files.length===1?"1 vídeo":files.length+" vídeos"}

function mountEpisodes(entry) {
 const host=document.getElementById("watch");
 if(!host || !entry.approved?.length) return;
 const grid=document.createElement("section");
 grid.className="episodes-ui";
 host.querySelector("h2").textContent=entry.title;
 host.querySelector("p").textContent="Internet Archive · "+entry.lang+(catalogTypes.isSeries(entry.format)?" · "+listCount(entry.approved):"");
 host.querySelector(".stream-placeholder").after(grid);
 if(catalogTypes.isSeries(entry.format)){
   const credit=document.createElement("p");
   credit.className="small episode-sources";
   credit.innerHTML='Títulos dos episódios: <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">TMDB</a> · <a href="https://www.tvmaze.com/" target="_blank" rel="noopener noreferrer">TVmaze</a> · <a href="https://archive.org/details/'+encodeURIComponent(entry.id)+'" target="_blank" rel="noopener noreferrer">Internet Archive</a>';
   grid.append(credit);
 }
 const status=document.getElementById("streamStatus");
 let list=episodeList(entry.approved.map(name=>({name})));
 const titleNodes=new Map();
 host.refreshEpisodeNames=()=>{
   for(const [file,{label,toggle}] of titleNodes){
     label.textContent=episodeNames.title(entry,file);
     toggle.setAttribute("aria-label","Visto · "+episodeLabel(file,entry));
   }
   if(video){
     const current=episodeLabel(list[index],entry);
     video.setAttribute("aria-label",entry.title+" · "+current);
     if(!video.error && !video.paused)status.textContent=current;
   }
 };
 let index=0,season=list[0].season,video,removeIntro;
 grid.innerHTML=`<div class="episode-controls">
   <button class="secondary" data-prev>‹ Anterior</button>
   <button class="primary" data-next>Seguinte ›</button>
   <label><input type="checkbox" data-auto> Avançar automaticamente</label>
 </div><div class="season-list" aria-label="Temporadas"></div>
 <div class="episode-grid"></div>`;
 const prev=grid.querySelector("[data-prev]"),next=grid.querySelector("[data-next]");
 const auto=grid.querySelector("[data-auto]");
 auto.checked=read("autoplay",false)===true;
 auto.onchange=()=>write("autoplay",auto.checked);
 const seenKey="seen:"+entry.id;
 const watched=new Set(read(seenKey,[]));
 function mark(name,done){
   if(done)watched.add(name);
   else watched.delete(name);
   write(seenKey,[...watched]);
 }
 const seasons=grid.querySelector(".season-list"),cards=grid.querySelector(".episode-grid");
 function draw(){
   prev.disabled=index===0;
   next.disabled=index===list.length-1;
   grid.hidden=list.length===1 && !catalogTypes.isSeries(entry.format);
   seasons.replaceChildren();
   titleNodes.clear();
   cards.replaceChildren();
   for(const n of new Set(list.map(f=>f.season))){
     const tab=document.createElement("button");
     tab.textContent=n?episodeNames.displaySeason(entry,n):"Vídeos";
     tab.setAttribute("aria-pressed",n===season);
     tab.onclick=()=>{season=n;draw();seasons.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
     seasons.append(tab);
   }
   list.forEach((f,i)=>{
     if(f.season!==season)return;
     const card=document.createElement("button");
     card.title=f.name;
     card.setAttribute("aria-pressed",i===index && !!video);
     const label=document.createElement("strong");
     label.textContent=episodeNames.title(entry,f);
     const note=document.createElement("small");
     const duration=Number(f.length);
     note.textContent=(i===index && video?"▶ Em reprodução":"▶ Ver")+(duration>0?" · "+Math.round(duration/60)+" min":"");
     card.append(label);
     const original=entry.episodeTitlesEN?.[episodeNames.key(f)];
     if(original){
       const english=document.createElement("small");
       english.lang="en";
       english.textContent=original;
       card.append(english);
     }
     card.append(note);
     const tile=document.createElement("div");
     tile.className="episode-tile";
     const toggle=document.createElement("button");
     toggle.className="seen-toggle";
     titleNodes.set(f,{label,toggle});
     toggle.setAttribute("aria-label","Visto · "+episodeLabel(f,entry));
     toggle.innerHTML=`<svg width="23" height="23" viewBox="0 0 24 24" fill="none"
       stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
       <g class="eye-closed">
         <path d="M3 9Q12 18 21 9M5.5 11l-2 3M9.5 13l-.7 3.4M14.5 13l.7 3.4M18.5 11l2 3"/>
       </g>
       <g class="eye-open">
         <path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/>
         <circle cx="12" cy="12" r="3.3" fill="currentColor" stroke="none"/>
       </g>
     </svg>`;
     function updateMark(){
       const seen=watched.has(f.name);
       toggle.setAttribute("aria-pressed",seen);
       toggle.title=seen?"Marcar como não visto":"Marcar como visto";
     }
     updateMark();
     toggle.onclick=()=>{mark(f.name,!watched.has(f.name));updateMark()};
     tile.append(card,toggle);
     card.onclick=()=>start(i);
     cards.append(tile);
   });
 }
 async function start(i){
   if(host.dataset.loading || !list[i])return;
   const name=list[i].name;
   if(!video){
     host.dataset.loading="true";
     status.textContent="A confirmar a disponibilidade no Archive…";
     try{
       const meta=await getMeta(entry);
       if(!host.isConnected)return;
       const available=episodeList(meta.playable);
       i=available.findIndex(f=>f.name===name);
       if(i<0){metaCache.delete(entry.id);status.textContent="Vídeo indisponível. Escolhe outro episódio ou tenta novamente.";return}
       list=available;
       video=document.createElement("video");
       video.className="player";
       video.controls=true;
       setupFullscreenControls(video);
       video.playsInline=true;
       let lastTime=0;
       function savePosition(){
         if(video.ended || video.currentTime<1 || !host.isConnected)return;
         const progress=read("progress",{});
         progress[entry.id]={file:list[index].name,time:video.currentTime,updated:Date.now()};
         write("progress",progress);
         lastTime=video.currentTime;
       }
       video.ontimeupdate=()=>{
         if(Math.abs(video.currentTime-lastTime)>=5)savePosition();
       };
       video.onpause=savePosition;
       host.savePosition=savePosition;
       video.onended=()=>{
         const progress=read("progress",{});
         if(progress[entry.id]?.file===list[index].name){
           delete progress[entry.id];
           write("progress",progress);
         }
         if(catalogTypes.isSeries(entry.format))mark(list[index].name,true);
         if(auto.checked && index+1<list.length)start(index+1);
         else {draw();status.textContent="Reprodução terminada."}
       };
       video.onerror=()=>{status.textContent="Não foi possível reproduzir este vídeo. Tenta novamente ou escolhe outro episódio."};
       host.querySelector(".stream-placeholder").replaceWith(video);
     }catch(error){status.textContent="Não foi possível consultar o Archive. Tenta novamente.";return}
     finally{delete host.dataset.loading}
   }
   host.savePosition?.();
   index=i;
   season=list[i].season;
   draw();
   video.setAttribute("aria-label",entry.title+" · "+episodeLabel(list[i],entry));
   const saved=read("progress",{})[entry.id];
   video.onloadedmetadata=()=>{
     if(saved?.file===name && saved.time>0 && saved.time<video.duration){
       video.currentTime=saved.time;
     }
   };
   removeIntro?.();
   if(catalogTypes.isSeries(entry.format))removeIntro=attachIntro(video,entry,name);
   video.src=A+"/download/"+encodeURIComponent(entry.id)+"/"+name.split("/").map(encodeURIComponent).join("/");
   status.textContent=list.length===1?entry.title:episodeLabel(list[i],entry);
   video.play().catch(error=>{if(error.name==="NotAllowedError")status.textContent="Carrega no vídeo para iniciar a reprodução."});
   video.scrollIntoView({block:"nearest"});
 }
 prev.onclick=()=>start(index-1);
 next.onclick=()=>start(index+1);
 host.beginPlayback=()=>{
   if(video)return video.scrollIntoView({block:"center"});
   const saved=read("progress",{})[entry.id];
   start(Math.max(0,list.findIndex(file=>file.name===saved?.file)));
 };
 draw();
}

// O foco de teclado pode impedir a ocultação dos controlos nativos no Chromium.
// Mantemos o foco no vídeo para que os atalhos continuem a funcionar.
function setupFullscreenControls(video){
 let timer;
 function show(){
   clearTimeout(timer);
   video.classList.remove("idle-controls");
 }
 function schedule(){
   show();
   if(!video.matches(":fullscreen") || video.ended || video.error)return;
   timer=setTimeout(()=>{
     if(video.matches(":fullscreen") && !video.ended && !video.error){
       video.classList.add("idle-controls");
     }
   },2500);
 }
 video.addEventListener("keydown",event=>{
   if(["ArrowLeft","ArrowRight"," ","k","K"].includes(event.key))schedule();
   else show();
 });
 // Os controlos nativos podem consumir as setas na barra de tempo.
 video.addEventListener("seeking",()=>{
   if(!video.matches(":active"))schedule();
 });
 for(const type of ["play","pause","fullscreenchange","pointerup","pointermove"]){
   video.addEventListener(type,schedule);
 }
 for(const type of ["ended","pointerdown","focus","blur","error"]){
   video.addEventListener(type,show);
 }
}

function playArchive(){
 document.getElementById("watch")?.beginPlayback?.();
}


function attachIntro(video,entry,file){
  const record=window.archiveCatalog.find(item=>item.id===entry.id);
  if(!record?.introSeconds)return;
  const end=record.episodeIntros?.[file]??record.introSeconds;
  if(!Number.isInteger(end) || end<=0)return;
  const skip=document.createElement("button");
  skip.className="primary intro-tools";
  skip.hidden=true;
  skip.textContent="Passar introdução · "+Math.floor(end/60)+":"+String(end%60).padStart(2,"0");
  video.after(skip);
  function refresh(){
    skip.hidden=!(end<video.duration && video.currentTime<end);
  }
  skip.onclick=()=>{
    video.currentTime=end;
    video.focus();
    refresh();
  };
  video.addEventListener("timeupdate",refresh);
  video.addEventListener("loadedmetadata",refresh);
  return ()=>{
    video.removeEventListener("timeupdate",refresh);
    video.removeEventListener("loadedmetadata",refresh);
    skip.remove();
  };
}
