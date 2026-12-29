const wikiRoot="https://wikidobragens.fandom.com/pt/";
const dubPage=e=>e.editorial?.wiki?{url:e.editorial.wiki}:e.dubbingPage||dubbingPages[e.id];

function tmdbLink(e){
 if(e.tmdbVolume)return '<a class="film-rating tmdb-link" target="_blank" rel="noopener noreferrer" href="https://www.themoviedb.org/movie/'+Number(e.tmdbVolume)+'"><b>TMDB · Volume</b> ↗</a>';
 const film=filmFor(e);
 const kind=film.tmdbOverride?.kind||(film.type==="series"?"tv":"movie");
 const target=Number.isInteger(film.tmdbId)?kind+"/"+film.tmdbId+(film.tmdbSeason&&!film.tmdbOverride?"/season/"+film.tmdbSeason:""):
   "search?query="+encodeURIComponent(film.name||e.title);
 const score=film.tmdbRating?'<strong>'+esc(String(film.tmdbRating).replace(".",","))+'</strong><span>/10</span>':" ↗";
 return '<a class="film-rating tmdb-link" target="_blank" rel="noopener noreferrer" href="https://www.themoviedb.org/'+target+'"><b>TMDB</b>'+score+'</a>';
}

function wikiText(value){
 return value.replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi,"")
   .replace(/{{nota\|([^{}]+)}}/gi," ($1)").replace(/{{[^{}]*}}/g,"")
   .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(_,name,label)=>label||name)
   .replace(/<br\s*\/?>/gi," · ").replace(/<[^>]+>|'{2,}/g,"").trim();
}

function dubFields(raw){
 const fields=[];
 for(const [key,label] of [["estudio","Estúdio"],["dirdobragem","Direção de dobragem"],["ano_pt","Estreia em Portugal"],["canal","Canal"]]){
   const value=raw.match(new RegExp("^\\|\\s*"+key+"\\s*=([^\\n]+)","im"))?.[1];
   if(value && wikiText(value)) fields.push([label,wikiText(value)]);
 }
 let edition="",columns=[],cells=[],pending=new Map(),inTable=false;
 function finishRow(){
   if(!cells.length)return;
   const values=[];
   for(let i=0;i<columns.length;i++){
     if(pending.has(i)){
       const span=pending.get(i);
       values.push(span.value);
       if(--span.left===0)pending.delete(i);
     }else{
       const cell=cells.shift()||"";
       const span=Number(cell.match(/rowspan\s*=\s*["']?(\d+)/i)?.[1]);
       const value=wikiText(cell.replace(/^[^|[\]]*=[^|]*\|/,""));
       values.push(value);
       if(span>1)pending.set(i,{value,left:span-1});
     }
   }
   cells=[];
   const character=values[columns.findIndex(c=>/personage|papel|função/i.test(c))];
   columns.forEach((column,i)=>{
     if(!/^(voz|vozes|dobrador|ator|actriz|atriz|intérprete|elenco)/i.test(column)||!values[i])return;
     const label=["Voz",edition,column.replace(/^voz(es)?\s*/i,"")].filter(Boolean).join(" · ");
     fields.push([label,values[i],character||""]);
   });
 }
 for(const line of raw.split(/\r?\n/).map(x=>x.trim())){
   const heading=line.match(/^={2,}\s*([^=]+?)\s*={2,}$/);
   if(heading)edition=wikiText(heading[1]);
   if(line.startsWith("{|")){
     inTable=true;
     columns=[];
     pending.clear();
   }else if(inTable && /^\|[-}]/.test(line)){
     finishRow();
     if(line.startsWith("|}"))inTable=false;
   }else if(inTable && line.startsWith("!") && !cells.length){
     for(const header of line.slice(1).split(/!!|\|\|/)){
       columns.push(wikiText(header.replace(/^[^|]*=[^|]*\|/,"")));
     }
   }else if(inTable && /^\|(?!\+)/.test(line)){
     cells.push(...line.slice(1).split("||"));
   }
 }
 finishRow();
 return fields;
}

const dubRequests=new Map();
async function dubbingCredits(page){
 if(page.url){
   const title=decodeURIComponent(new URL(page.url).pathname.slice("/pt/wiki/".length)).replaceAll("_"," ");
   const data=await requestJSON(wikiRoot+"api.php?action=parse&prop=wikitext&format=json&origin=*&redirects=1&page="+encodeURIComponent(title));
   return dubFields(data.parse.wikitext["*"]);
 }
 try{
   if(!dubRequests.has(page.page)){
     const url=wikiRoot+"api.php?action=parse&prop=wikitext&format=json&origin=*&pageid="+page.page;
     dubRequests.set(page.page,requestJSON(url).then(data=>{
       if(data.parse?.title!==page.title)throw Error();
       return dubFields(data.parse.wikitext["*"]);
     }));
   }
   return await dubRequests.get(page.page);
 }catch(error){
   if(page)dubRequests.delete(page.page);
   throw error;
 }
}
async function loadDubbing(e,container){
 const page=dubPage(e);
 const castText=e.editorial?.dubbingCast;
 if(!page && !castText)return;
 const box=document.createElement("section");
 box.className="box dub-sheet";
 box.innerHTML='<h3>Dobragem portuguesa</h3><p class="small">A consultar a versão portuguesa…</p><dl class="movie-info"></dl><a class="secondary" target="_blank" rel="noopener noreferrer">Wiki Dobragens Portuguesas ↗</a>';
 if(!page)box.querySelector("a").hidden=true;
 else box.querySelector("a").href=page.url||wikiRoot+"wiki/"+encodeURIComponent(page.title.replaceAll(" ","_"));
 container.append(box);
 const status=box.querySelector("p");
 try{
   const rows=castText?castText.split(/\r?\n/).filter(line=>line.trim()).map(line=>{
     const [character,voice]=line.split("|");
     return ["Voz",voice.trim(),character.trim()];
   }):await dubbingCredits(page);
   if(!box.isConnected)return;
   status.textContent=castText?"Elenco português indicado na ficha editorial.":rows.length?"Créditos da obra por edição, segundo a Wiki Dobragens Portuguesas. A edição do vídeo pode variar.":"Consulta a ficha da Wiki para ver os créditos.";
   const toggle=document.createElement("button");
   toggle.className="secondary";
   toggle.type="button";
   const cast=document.createElement("dl");
   cast.className="movie-info cast-list";
   for(const [key,value,character] of rows){
     const dt=document.createElement("dt"),dd=document.createElement("dd");
     const voice=key.startsWith("Voz");
     dt.textContent=voice ? character || "Personagem por identificar" : key;
     if(voice && key!=="Voz"){
       const note=document.createElement("small");
       note.textContent=key.slice(6);
       dt.append(note);
     }
     dd.textContent=value;
     const row=document.createElement("div");
     row.append(dt,dd);
     (voice?cast:box.querySelector("dl")).append(row);
   }
   if(cast.childElementCount){
     const title=document.createElement("h4");
     title.textContent="Personagem e voz portuguesa";
     box.querySelector("a").before(title,cast);
   }
   const extra=[...box.querySelectorAll(".dub-sheet dl:first-of-type > div")].slice(2);
   extra.push(...Array.from(cast.children).slice(3));
   if(extra.length){
     function expand(open){
       for(const row of extra)row.hidden=!open;
       toggle.setAttribute("aria-expanded",String(open));
       toggle.textContent=open?"Ver menos":"Ver mais";
     }
     expand(false);
     toggle.onclick=()=>expand(toggle.getAttribute("aria-expanded")!=="true");
     box.querySelector("a").before(toggle);
   }
 }catch{
   if(page)dubRequests.delete(page.page);
   status.textContent="A API está indisponível. Consulta a ficha na Wiki.";
 }
}
