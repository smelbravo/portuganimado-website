const wikiRoot="https://wikidobragens.fandom.com/pt/";
const dubPage=e=>dubbingPages[e.id];

function tmdbLink(e){
 const film=filmFor(e);
 const kind=film.type==="series"?"tv":"movie";
 const target=Number.isInteger(film.tmdbId)?kind+"/"+film.tmdbId:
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
 let edition="",table=false;
 for(const line of raw.split("\n")){
   const heading=line.match(/^===\s*([^=]+?)\s*===$/);
   if(/^==[^=]/.test(line))edition="";
   if(heading) edition=wikiText(heading[1]);
   if(/^!\s*(voz|dobrador|ator|actriz|atriz)/i.test(line))table=true;
   if(/^\|}/.test(line))table=false;
   if(!table || !/^\|(?:\s*rowspan="\d+"\s*\|)?\s*\[\[/.test(line))continue;
   const actor=wikiText(line.replace(/^\|(?:\s*rowspan="\d+"\s*\|)?/,""));
   if(actor && !fields.some(([,v])=>v===actor)) fields.push([edition?"Voz · "+edition:"Voz",actor]);
   if(fields.length>=200)break;
 }
 return fields;
}

const dubRequests=new Map();
async function dubbingCredits(page){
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
   dubRequests.delete(page.page);
   throw error;
 }
}
async function loadDubbing(e,container){
 const page=dubPage(e);
 if(!page)return;
 const box=document.createElement("section");
 box.className="box dub-sheet";
 box.innerHTML='<h3>Dobragem portuguesa</h3><p class="small">A consultar a versão portuguesa…</p><dl class="movie-info"></dl><a class="secondary" target="_blank" rel="noopener noreferrer">Wiki Dobragens Portuguesas ↗</a>';
 box.querySelector("a").href=wikiRoot+"wiki/"+encodeURIComponent(page.title.replaceAll(" ","_"));
 container.append(box);
 const status=box.querySelector("p");
 try{
   const rows=await dubbingCredits(page);
   if(!box.isConnected)return;
   status.textContent=rows.length?"Créditos da obra por edição, segundo a Wiki Dobragens Portuguesas. A edição do vídeo pode variar.":"Consulta a ficha da Wiki para ver os créditos.";
   for(const [key,value] of rows.slice(0,12)){
     const dt=document.createElement("dt"),dd=document.createElement("dd");
     dt.textContent=key;
     dd.textContent=value;
     const row=document.createElement("div");
     row.append(dt,dd);
     box.querySelector("dl").append(row);
   }
 }catch{
   dubRequests.delete(page.page);
   status.textContent="A API está indisponível. Consulta a ficha na Wiki.";
 }
}
