"use strict";
const A="https://archive.org", profile=A+"/details/@smel733";
const titleChecks=new WeakMap();
// O editor guarda as novidades primeiro e installArchive insere cada nova ficha no inicio.
window.archiveCatalog.slice().reverse().forEach(installArchive);
for(let i=entries.length-1;i>=0;i--)if(entries[i].hidden)entries.splice(i,1);
entries.forEach((entry,index)=>{entry.i=index});
function customLink(link){
 const pair=Object.entries(siteSchema).find(([,spec])=>spec[2]==="url" && spec[1]===link.href);
 if(pair)link.href=siteCopy(pair[0]);
}
for(const link of document.querySelectorAll("footer a[href],header a[href]"))customLink(link);
const footerText=document.querySelector("footer p");
if(footerText)footerText.textContent=siteCopy("footerText");
if(siteCopy("logo")){
 for(const image of document.querySelectorAll(".brand-logo"))image.src=siteCopy("logo");
}
if(siteCopy("accent"))document.documentElement.style.setProperty("--primary",siteCopy("accent"));
const main=document.querySelector("main"),modal=document.getElementById("modal"),toast=document.getElementById("toast");
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem("pa2-"+k))??d}catch{return d}};
function write(key,value){
  try{
    localStorage.setItem("pa2-"+key,JSON.stringify(value));
    return true;
  }catch{
    notify("Não foi possível guardar neste navegador. Verifica as permissões e o espaço disponível.");
    return false;
  }
}
let favorites=read("favorites",[]),requests=read("requests",[]),votes=read("votes",[]),theme=read("theme-v2","dark")==="light"?"light":"dark",tv=read("tv",false),currentTab="",selectedSeason=1,selectedDetail=null,metaCache=new Map(),routeToken=0;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=s=>String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
function notify(msg){toast.textContent=msg;toast.classList.add("show");clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.remove("show"),2800)}
function applyTheme(){document.body.classList.toggle("light",theme==="light");document.body.classList.toggle("tv",tv);const toggle=document.getElementById("theme"),isDark=theme==="dark",label=isDark?"Ativar tema claro":"Ativar tema escuro";toggle.innerHTML='<span aria-hidden="true">'+(isDark?"☀":"☾")+'</span><span class="theme-label">'+(isDark?"Claro":"Escuro")+'</span>';toggle.title=label;toggle.setAttribute("aria-label",label);document.querySelector('meta[name="theme-color"]').content=isDark?"#101116":"#faf7ff";document.getElementById("tv").setAttribute("aria-pressed",tv)}
document.getElementById("theme").onclick=()=>{theme=theme==="dark"?"light":"dark";write("theme-v2",theme);applyTheme()};
document.getElementById("tv").onclick=()=>{tv=!tv;const stored=write("tv",tv);applyTheme();if(stored)notify(tv?"Modo TV ativado":"Modo TV desativado")};
applyTheme();
const imgURL=e=>A+"/services/img/"+encodeURIComponent(e.id);
function alternativeCover(e){
 const alt=posterRegions.alternative(filmFor(e));
 return alt?' data-alt-cover="'+esc(alt)+'"':"";
}
function retryCover(img){
 if(img.dataset.originalPoster){
   img.src=img.dataset.originalPoster;
   delete img.dataset.originalPoster;
   return;
 }
 const fallback=img.dataset.altCover;
 if(!fallback){img.remove();return}
 delete img.dataset.altCover;
 img.src=fallback;
}
function art(e,kind=true){let poster=filmPoster(e)||(e.live?imgURL(e):"");const larger=kind?poster:poster.replace("https://images.metahub.space/poster/small/","https://images.metahub.space/poster/medium/");
const original=larger!==poster?' data-original-poster="'+esc(poster)+'"':"";
return '<div class="art" style="--tone:'+e.tone+'"><span class="fallback">'+esc(e.title)+'</span>'+(poster?'<img loading="lazy" src="'+esc(larger)+'"'+original+' alt="" onload="this.parentElement.classList.add(\'has-image\')" onerror="retryCover(this)" referrerpolicy="no-referrer"'+alternativeCover(e)+'>':'')+'<span class="pt">'+esc(e.lang)+'</span>'+(kind?'<span class="kind">'+esc(e.format)+'</span>':'')+'</div>'}
function availability(e){
  const count = metaCache.get(e.id)?.playable.length;
  if(!e.authorized || !count) return "";
  if(!catalogTypes.isSeries(e.format)) return "Disponível para ver";
  return count===1 ? "1 episódio disponível" : count+" episódios disponíveis";
}

function checkAvailability(container,refresh){
  const pending = entries.filter(e=>e.authorized && e.approved?.length && !metaCache.has(e.id));
  if(!pending.length) return;
  let failed = false;
  async function checkNext(){
    while(container.isConnected && pending.length){
      try { await getMeta(pending.shift()); }
      catch { failed = true; }
    }
  }
  Promise.all(Array.from({length:3},checkNext)).then(()=>{
    if(!container.isConnected) return;
    container.textContent = failed ? "Não foi possível confirmar todos os vídeos. Volta a tentar mais tarde." : "";
    refresh();
  });
}

function card(e){let saved=favorites.includes(e.id),score=filmRating(e);return '<article class="card"><a href="#titulo/'+encodeURIComponent(e.id)+'" aria-label="Ver ficha de '+esc(e.title)+(availability(e)?' · '+availability(e):'')+'">'+art(e)+'<div class="card-text"><span class="card-title">'+esc(e.title)+'</span><span class="small">'+e.year+' · '+esc(e.type)+(e.quality?' · '+esc(e.quality):'')+'</span>'+(availability(e)?'<span class="small playable" style="display:block">'+availability(e)+'</span>':'')+(score?'<span class="card-rating"><span aria-hidden="true">★</span> '+score+' <span>IMDb</span></span>':'')+'</div></a><button type="button" class="save '+(saved?'saved':'')+'" data-save="'+esc(e.id)+'" aria-label="'+(saved?'Remover dos favoritos':'Adicionar aos favoritos')+'" aria-pressed="'+saved+'">'+(saved?'♥':'♡')+'</button></article>'}
function rail(title,list,link){const id="rail-"+Math.random().toString(36).slice(2,8);return '<section class="group"><div class="heading"><h2>'+esc(title)+'</h2><div class="rail-actions">'+(link?'<a href="'+link+'">Ver todos</a>':'')+'<button class="arrow" data-scroll="'+id+'" data-dir="-1" aria-label="Anterior"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6 L9 12 L15 18"/></svg></button><button class="arrow" data-scroll="'+id+'" data-dir="1" aria-label="Seguinte"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 L15 12 L9 18"/></svg></button></div></div><div class="rail" id="'+id+'">'+list.map(card).join("")+'</div></section>'}
function pageHead(t,p){return '<div class="page-head"><h1>'+esc(t)+'</h1><p>'+esc(p)+'</p></div>'}
function resumeRail(){
  const saved = read("progress", {});
  const links = entries.filter(e=>e.authorized && e.approved?.includes(saved[e.id]?.file))
    .sort((a,b)=>saved[b.id].updated-saved[a.id].updated)
    .map(e=>{
      const item=saved[e.id];
      const label=catalogTypes.isSeries(e.format)?episodeLabel(episodeInfo({name:item.file}),e):"";
      return '<a class="box" style="overflow-wrap:anywhere" href="#titulo/'+encodeURIComponent(e.id)+'?retomar=1"><strong>'+esc(e.title)+'</strong><br>'+esc(label)+' <span class="small">'+Math.floor(item.time/60)+' min '+Math.floor(item.time%60)+' s</span></a>';
    });
  return links.length?'<section class="group"><h2>Continuar a ver</h2><div class="rail">'+links.join("")+'</div></section>':"";
}
function home(){return '<section class="hero"><div class="hero-inner"><div class="hero-copy"><div class="eyebrow">'+esc(siteCopy('eyebrow'))+'</div><h1>'+esc(siteCopy('headline')).replaceAll("\n","<br>")+'</h1><p>'+esc(siteCopy('lead'))+'</p><div class="actions"><a class="primary" href="#catalogo">'+esc(siteCopy('explore'))+'</a><a class="secondary" href="#integracao">'+esc(siteCopy('more'))+'</a></div></div></div></section><div class="wrap"><form class="quick-search" id="homeSearch" role="search"><label for="homeQuery">Pesquisar no catálogo</label><div><input id="homeQuery" type="search" placeholder="O que queres encontrar?" autocomplete="off"><button class="primary" type="submit">Pesquisar</button></div></form><div class="meta-strip"><span><b>'+entries.filter(e=>e.live).length+'</b> registos do Tuga Archive</span><span><b>PT-PT</b> dobragens portuguesas</span><span>Protótipo independente</span></div>'+resumeRail()+rail(siteCopy("railText0"),entries.slice(0,8),"#novidades")+'<div class="heading"><h2>Explora por categoria</h2></div><div class="categories">'+[["Animação","Filmes e séries","✦"],["Anime","Animação japonesa","メ"],["Live-action","Filmes e séries","▣"],["Todos","Toda a biblioteca","▤"]].map(([t,d,i])=>'<a class="category" href="#catalogo?tipo='+encodeURIComponent(t)+'"><strong>'+t+'</strong><span class="small">'+d+'</span><span class="cat-icon" aria-hidden="true">'+i+'</span></a>').join("")+'</div>'+rail(siteCopy("railText1"),entries.filter(e=>catalogTypes.isSeries(e.format)||e.type==="Anime"),"#catalogo?tipo=Anime")+rail(siteCopy("railText2"),entries.filter(e=>e.type==="Animação"&&e.format==="Filme"),"#catalogo?tipo=Animação")+'<section class="box"><h2>Preservar também é participar.</h2><p>Ajuda a identificar dobragens, indicar títulos em falta e acompanhar os projetos da comunidade.</p><div class="actions"><a class="primary" href="#pedidos">Fazer um pedido</a><a class="secondary" href="#projetos">Ver projetos</a></div></section></div>'}
function catalog(params){let type=params.get("tipo")||"Todos"; main.innerHTML='<div class="wrap">'+pageHead(siteCopy("page0"),siteCopy("page0Intro"))+'<div class="filters"><label>Pesquisar<input id="search" type="search" placeholder="Filme, série, anime…" autocomplete="off"></label><label>Tipo<select id="type">'+["Todos",...catalogTypes.categories].map(t=>'<option '+(type===t?'selected':'')+'>'+t+'</option>').join("")+'</select></label><label>Formato<select id="format"><option>Todos</option>'+Object.values(catalogTypes.formats).map(label=>'<option>'+esc(label)+'</option>').join("")+'</select></label><label>Género<select id="genre"><option>Todos</option>'+[...new Set(entries.map(x=>x.genre))].sort().map(g=>'<option>'+esc(g)+'</option>').join("")+'</select></label><label>Década<select id="decade"><option>Todos</option>'+[...new Set(entries.map(x=>Math.floor(x.year/10)*10))].sort((a,b)=>b-a).map(d=>'<option>'+d+'</option>').join("")+'</select></label><label>Voz portuguesa<input id="voice" type="search" placeholder="Nome do dobrador"></label><label>Disponibilidade<select id="availability"><option>Todos</option><option value="ver">Disponível para ver</option></select></label><label>Ordenar<select id="sort"><option value="recent">Mais recentes</option><option value="az">A–Z</option><option value="za">Z–A</option><option value="new">Ano recente</option><option value="old">Ano antigo</option><option value="rating">Melhor classificação IMDb</option></select></label><button class="secondary" id="reset">Limpar</button></div><div id="creditsStatus" class="small" role="status"></div><div id="checking" class="small" role="status"></div><p class="small" id="count" aria-live="polite"></p><div class="grid" id="results"></div><p class="notice">Os registos Tuga Archive são metadados consultáveis; os títulos do site original são referências demonstrativas. A reprodução não está autorizada por defeito.</p></div>';
const el=id=>document.getElementById(id);el("search").value=params.get("q")||"";
const voices = new Map();
for(const e of entries)if(e.editorial?.dubbingCast)voices.set(e.id,e.editorial.dubbingCast.split("\n").map(line=>line.split("|")[1]?.trim()).filter(Boolean));
const creditStatus = el("creditsStatus");
el("voice").value=params.get("voz")||"";
let requested=false, loadingCredits=false;
function searchVoices(){
  if(requested)return;
  requested=true;
  loadingCredits=true;
  const queue=entries.filter(e=>dubPage(e)&&!e.editorial?.dubbingCast);
  let failed=false;
  async function load(){
    while(creditStatus.isConnected && queue.length){
      const entry=queue.shift();
      try{
        const rows=await dubbingCredits(dubPage(entry));
        voices.set(entry.id,rows.filter(([label])=>label.startsWith("Voz")).map(([,name])=>name));
      }catch{ failed=true; }
    }
  }
  creditStatus.textContent="A consultar créditos de dobragem…";
  Promise.all([load(),load(),load()]).then(()=>{
    if(!creditStatus.isConnected)return;
    loadingCredits=false;
    creditStatus.textContent=failed?"Algumas fichas de dobragem ficaram indisponíveis.":"Pesquisa limitada às vozes identificadas na Wiki Dobragens Portuguesas.";
    filter();
  });
}
const filters = {voice:"voz",search:"q", type:"tipo", format:"formato", genre:"genero", decade:"decada", sort:"ordem", availability:"disponivel"};
for(const [id,key] of Object.entries(filters)){
  const control = el(id);
  const value = params.get(key);
  if(control.options && Array.from(control.options).some(option=>option.value===value)){
    control.value = value;
  }
}
function filter(){
  const query = new URLSearchParams();
  for(const [id,key] of Object.entries(filters)){
    const value = el(id).value;
    const fallback = id==="search" || id==="voice" ? "" : id==="sort" ? "recent" : "Todos";
    if(value!==fallback) query.set(key,value);
  }
  const hash = "#catalogo" + (query.size ? "?" + query : "");
  if(location.hash!==hash) history.replaceState(history.state,"",hash);
  const actor=norm(el("voice").value.trim());
  creditStatus.hidden=!actor;
  if(actor)searchVoices();
  let q=norm(el("search").value),t=el("type").value,f=el("format").value,g=el("genre").value,d=el("decade").value,s=el("sort").value;let results=entries.filter(e=>(!actor||voices.get(e.id)?.some(name=>norm(name).includes(actor)))&&(el("availability").value==="Todos"||availability(e))&&(!q||norm(e.title+" "+(e.editorial?.cast||"")+" "+(e.editorial?.director||"")+" "+(e.editorial?.genres||"")+" "+filmDescription(e)+" "+e.year+" "+e.lang+" "+(filmFor(e).name||"")).includes(q))&&(t==="Todos"||e.type===t)&&(f==="Todos"||e.format===f)&&(g==="Todos"||e.genre===g)&&(d==="Todos"||Math.floor(e.year/10)*10===+d));results.sort((a,b)=>s==="az"?a.title.localeCompare(b.title,"pt"):s==="za"?b.title.localeCompare(a.title,"pt"):s==="new"?b.year-a.year:s==="old"?a.year-b.year:s==="rating"?(Number(filmFor(b).imdbRating)||0)-(Number(filmFor(a).imdbRating)||0)||a.i-b.i:a.i-b.i);el("count").textContent=results.length+" "+(results.length===1?"resultado":"resultados");if(actor && loadingCredits){
    el("results").innerHTML="";
    el("count").textContent="A pesquisar…";
    return;
  }
  el("results").innerHTML=results.length?results.map(card).join(""):'<div class="empty">Nenhum título encontrado. Experimenta outros filtros.</div>';}
Object.keys(filters).forEach(i=>el(i).addEventListener(i==="search"||i==="voice"?"input":"change",filter));el("reset").onclick=()=>{el("voice").value="";el("search").value="";["type","format","genre","decade","availability"].forEach(i=>el(i).value="Todos");el("sort").value="recent";filter()};
filter();
restoreCatalog();
const checking=el("checking");
if(entries.some(e=>e.authorized && e.approved?.length && !metaCache.has(e.id))){
  checking.textContent="A confirmar vídeos disponíveis…";
  checkAvailability(checking,()=>{
    const focused=document.activeElement?.closest("#results a");
    filter();
    if(focused) Array.from(el("results").querySelectorAll("a")).find(a=>a.hash===focused.hash)?.focus({preventScroll:true});
    else if(!el("results").contains(document.activeElement) && document.activeElement===document.body) restoreCatalog();
  });
}
}
async function getMeta(e){if(!e.live)return null;if(metaCache.has(e.id))return metaCache.get(e.id);let controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),9000);try{const r=await fetch(A+"/metadata/"+encodeURIComponent(e.id),{signal:controller.signal,credentials:"omit"});if(!r.ok)throw Error("HTTP "+r.status);const j=await r.json();if(j.metadata?.identifier!==e.id)throw Error("Registo inválido");const result={title:j.metadata.title,creator:j.metadata.creator,date:j.metadata.publicdate,license:j.metadata.licenseurl,sound:j.metadata.sound,playable:e.approved?publicVideos(j).filter(file=>e.approved.includes(file.name)):[],files:(j.files||[]).filter(f=>f.source==="original"&&/\.(mkv|mp4|avi|webm|mov|mpeg|mpg|ogv)$/i.test(f.name)).map(f=>({name:f.name,length:Number(f.length)||0,format:f.format,size:Number(f.size)||0})),thumbs:(j.files||[]).filter(f=>f.format==="Thumbnail"&&/\.jpg$/i.test(f.name)).slice(0,6).map(f=>f.name)};metaCache.set(e.id,result);return result}finally{clearTimeout(timeout)}}
function archiveLink(e,cls="secondary"){return e.live?'<a class="'+cls+'" href="'+A+'/details/'+encodeURIComponent(e.id)+'" target="_blank" rel="noopener noreferrer">Abrir registo no Internet Archive</a>':''}
function ratingRow(e){let f=filmFor(e),score=filmRating(e),t=[];if(score)t.push('<a class="film-rating imdb" href="https://www.imdb.com/title/'+esc(f.imdb)+'/" rel="noopener noreferrer" target="_blank"><b>IMDb</b><strong>'+score+'</strong><span>/10</span></a>');if(f.rtRating)t.push('<span class="film-rating"><b>Rotten Tomatoes</b><strong>'+esc(f.rtRating)+'</strong></span>');if(f.metaRating)t.push('<span class="film-rating"><b>Metacritic</b><strong>'+esc(f.metaRating)+'</strong></span>');t.push(tmdbLink(e));return t.join("")}
function pictureViewer(e,large=false){
  const poster=filmPoster(e)||(e.live?imgURL(e):"");
  const extra=window.archiveCatalog.find(item=>item.id===e.id)?.gallery||[];
  const slides=[];
  if(!large || poster){
    const cover=large?'<img src="'+esc(poster)+'" alt="Cartaz de '+esc(e.title)+'" onerror="retryCover(this)" referrerpolicy="no-referrer"'+alternativeCover(e)+'>':art(e,false);
    slides.push(cover+coverSource(e));
  }
  for(const image of extra){
    slides.push('<img src="'+esc(image.src)+'" alt="'+esc(e.title+" — "+image.label)+'"><span class="small">'+esc(image.label)+'</span>');
  }
  if(!slides.length)return '<p>Cartaz ainda não disponível.</p>';
  if(!large && slides.length===1)return slides[0];
  const frames=slides.map((slide,i)=>'<div class="picture-frame" '+(i?'hidden':'')+'>'+slide+'</div>').join("");
  const controls=slides.length>1?
    '<button type="button" class="pic-prev" aria-label="Imagem anterior"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6 L9 12 L15 18"/></svg></button>'+
    '<button type="button" class="pic-next" aria-label="Imagem seguinte"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 L15 12 L9 18"/></svg></button>'+
    '<span class="small" aria-live="polite">1 / '+slides.length+'</span>':"";
  return '<div class="pictures '+(large?'large-pictures':'')+'">'+frames+controls+'</div>';
}

function changePicture(viewer,step){
  const frames=Array.from(viewer.querySelectorAll(".picture-frame"));
  const current=frames.findIndex(frame=>!frame.hidden);
  const next=(current+step+frames.length)%frames.length;
  frames[current].hidden=true;
  frames[next].hidden=false;
  viewer.querySelector("[aria-live]").textContent=(next+1)+" / "+frames.length;
}
document.addEventListener("click",event=>{
  const arrow=event.target.closest(".pic-prev,.pic-next");
  if(arrow)changePicture(arrow.closest(".pictures"),arrow.matches(".pic-next")?1:-1);
});
document.addEventListener("keydown",event=>{
  const viewer=event.target.closest(".pictures");
  if(!viewer?.querySelector(".pic-next") || !["ArrowLeft","ArrowRight"].includes(event.key))return;
  event.preventDefault();
  changePicture(viewer,event.key==="ArrowRight"?1:-1);
});

function coverSource(e){const credit=posterCredit(e);return credit?'<a class="small cover-source" href="'+esc(credit.url)+'" target="_blank" rel="noopener noreferrer">Cartaz: '+esc(credit.name)+'</a>':''}
function detail(e){selectedDetail=e;selectedSeason=1;currentTab=catalogTypes.isSeries(e.format)&&!e.authorized?"Episódios":"Informações";
 const f=filmFor(e);
 main.innerHTML='<div class="wrap"><a class="small" href="'+esc(lastCatalog?.href===location.hash?lastCatalog.hash:"#catalogo")+'">‹ Voltar ao catálogo</a><div class="details-top"><div id="detailCover">'+pictureViewer(e)+'</div><div><span class="tag">'+esc(e.source)+'</span><span class="tag">'+esc(e.lang)+'</span><h1>'+esc(e.title)+'</h1><div class="small" id="detailLine">'+e.year+' · '+e.type+' · '+esc(e.genre)+' · '+e.format+(e.quality?' · '+esc(e.quality):'')+(f.runtime?' · '+esc(f.runtime):'')+'</div><div id="filmRatings" class="rating-row">'+ratingRow(e)+'</div><div class="actions">'+(e.authorized?'<button class="primary" data-play>▶ Ver agora</button>':e.live?archiveLink(e,"primary"):'<button class="primary" data-tabjump="Informações">Consultar ficha</button>')+'<button id="detailSave" class="secondary" data-save="'+esc(e.id)+'">'+(favorites.includes(e.id)?'♥ Guardado':'♡ Guardar')+'</button>'+(e.live||e.editorial?.reference?'<button class="secondary" data-tabjump="Fonte">Fonte e metadados</button>':'')+'</div><p id="filmSynopsis">'+esc(filmDescription(e))+'</p>'+(!e.authorized&&e.live?'<p class="stream-status">Reprodução no site ainda indisponível para este título.</p>':'')+'</div></div>'+(e.authorized?'<div id="watch" class="box stream-panel"><h2>Ver no Portuganimado</h2><p class="small">Streaming direto através da API do Internet Archive.</p><div class="stream-placeholder"><button class="primary" data-play>▶ Começar a ver</button></div><p id="streamStatus" aria-live="polite" class="small">Escolhe um vídeo para começar.</p></div>':'')+'<div class="tabs" role="tablist">'+(catalogTypes.isSeries(e.format)&&!e.authorized?["Episódios"]:[]).concat(["Informações","Galeria","Extras","Fonte"]).map(t=>'<button role="tab" data-tab="'+t+'">'+t+'</button>').join("")+'</div><section id="detailContent" role="tabpanel"></section></div>';
 mountEpisodes(e);
 syncOpenTitles();
 renderTab();let token=routeToken;refreshFilm(e).then(()=>{if(token!==routeToken||selectedDetail!==e)return;updateFilmDetails(e)});
}
function updateFilmDetails(e){
 let r=document.getElementById("filmRatings");if(r)r.innerHTML=ratingRow(e);let h=document.getElementById("filmSynopsis");if(h)h.textContent=filmDescription(e);let c=document.getElementById("detailCover");if(c)c.innerHTML=pictureViewer(e);if(currentTab==="Informações"||currentTab==="Galeria")renderTab()
}
function infoTab(e){
 let f=filmFor(e),genres=(f.genres||[]).map(g=>filmGenres[g]||g).join(", ");
 const row=(k,v)=>v?'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>':'';
 let src=f.imdb?'<a href="https://www.imdb.com/title/'+esc(f.imdb)+'/" target="_blank" rel="noopener noreferrer">IMDb</a> · '+(f.manual?'Dados de referência IMDb':'<a href="https://www.stremio.com/" target="_blank" rel="noopener noreferrer">Cinemeta</a>')+(f.tmdbId?' · <a href="https://www.themoviedb.org/" target="_blank" rel="noopener noreferrer">TMDB</a>':'')+(f.omdb?' · <a href="https://www.omdbapi.com/" target="_blank" rel="noopener noreferrer">OMDb</a>':''):'Dados editoriais de referência';
 return '<div class="split"><div class="box"><h3>Ficha artística</h3><p class="small">'+(f.fromTMDB&&!e.manualDescription?'Sinopse: TMDB (pt-PT solicitado).':'Sinopse editorial em português de Portugal.')+'</p><dl class="movie-info">'+row("Título original",f.name)+row("Realização",(f.director||[]).join(", "))+row("Elenco original",(f.cast||[]).join(", "))+row("Géneros",genres)+row("Criação",f.creator)+row("Estúdio",f.studio)+row("Canal",f.network)+'</dl></div><div class="box"><h3>Informação técnica</h3><dl class="movie-info">'+row("Idioma da edição",e.lang)+row("Ano",e.editorial?.releaseInfo||e.year)+row("Formato",e.format)+row("Tipo de produção",e.type)+row("Duração",f.runtime)+row("País",f.country)+row("Classificação etária",f.certification)+row("Notas",f.notes)+(f.reference?'<div><dt>Fonte editorial</dt><dd><a target="_blank" rel="noopener noreferrer" href="'+esc(f.reference)+'">Consultar ↗</a></dd></div>':'')+row("Qualidade indicada",e.quality||"Por confirmar")+row("Estúdio de dobragem",f.dubbingStudio)+row("Direção de dobragem",f.dubbingDirector)+row("Dobragem portuguesa",dubPage(e)||f.dubbingCast?"Ver ficha PT-PT abaixo":"Por confirmar")+'</dl>'+ (f.scope==="series"||f.type==="series"&&!catalogTypes.isSeries(e.format)?'<p class="notice">Os dados e as classificações das fontes externas referem-se à série de origem. O formato apresentado corresponde à edição disponível neste catálogo.</p>':'')+'<p class="small">Fontes: '+src+'. '+(f.ratingsDate?'TMDB e OMDb consultados a '+esc(f.ratingsDate)+'.':f.live?'Classificação atualizada via API.':f.imdb?'Dados consultados a '+esc(filmSnapshot.updated)+'.':'')+'</p><a class="secondary" href="#metadados">Configurar fontes de cinema</a></div></div>';
}
function selectTab(t){currentTab=t;renderTab()}
async function renderTab(){const e=selectedDetail,dc=document.getElementById("detailContent");if(!e||!dc)return;let tab=currentTab,token=routeToken,requestedSeason=selectedSeason;document.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===tab);b.setAttribute("aria-selected",b.dataset.tab===tab)});if(tab==="Informações"){dc.innerHTML=infoTab(e);loadDubbing(e,dc);return}
if(tab==="Extras"){
  const videos=window.archiveCatalog.find(record=>record.id===e.id)?.extras??[];
  const links=videos.map(({label,video})=>
    '<a class="secondary" href="https://youtu.be/'+encodeURIComponent(video)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>'
  ).join("");
  dc.innerHTML='<div class="box"><h3>Extras</h3>'+
    (links?'<p class="small">Abrir no YouTube</p><div class="actions">'+links+'</div>':'')+
    (e.editorial?.trailer?'<p><a class="secondary" target="_blank" rel="noopener noreferrer" href="'+esc(e.editorial.trailer)+'">Ver trailer no YouTube ↗</a></p>':'<p class="small">Ainda não há trailer aprovado para este título.</p>')+'<a class="secondary" href="#pedidos">Sugerir material</a></div>';
  return;
}
if(tab==="Galeria"){
  dc.innerHTML='<div class="box"><h3>Galeria</h3>'+pictureViewer(e,true)+'</div>';
  return;
}
if(tab==="Fonte" && !e.live){
 dc.innerHTML='<div class="box"><h3>Fontes</h3><p>Ficha informativa sem reprodução.</p>'+(e.editorial?.reference?'<a class="secondary" href="'+esc(e.editorial.reference)+'" target="_blank" rel="noopener noreferrer">Consultar referência ↗</a>':'')+'</div>';
 return;
}
if(tab==="Fonte"){dc.innerHTML='<div class="box"><h3>Integração Internet Archive</h3><p>'+esc(e.source)+'</p>'+(e.live?'<p class="small" id="apiState">A consultar os metadados públicos…</p>':'<p>Referência de exemplo, sem ligação a ficheiros de reprodução.</p>')+'<p class="notice">A existência de um registo público não confirma por si só direitos de distribuição. A reprodução integrada está disponível para os conteúdos validados.</p>'+(e.authorized?'<div class="actions"><button class="primary" data-play>▶ Reproduzir</button><a class="secondary" target="_blank" rel="noopener" href="'+A+'/details/'+e.id+'">Página original e downloads</a></div>':e.live?'<div class="actions">'+archiveLink(e,"primary")+'<a class="secondary" target="_blank" rel="noopener" href="'+profile+'">Consultar perfil de origem</a></div>':'<a class="secondary" target="_blank" rel="noopener" href="https://portuganimado.wixsite.com/portuganimado-1">Consultar site original</a>')+'</div>';if(!e.live)return;try{let m=await getMeta(e);if(token!==routeToken||tab!==currentTab)return;const st=document.getElementById("apiState");if(st)st.textContent="API ligada · "+m.files.length+" ficheiros de vídeo identificados nos metadados · "+(m.creator||"Criador por confirmar")}catch{if(token===routeToken&&tab===currentTab&&document.getElementById("apiState"))document.getElementById("apiState").textContent="API temporariamente indisponível neste navegador. O catálogo de referência continua acessível."}return}
if(tab==="Episódios" && e.editorial?.guide && !e.authorized){
 dc.innerHTML='<div class="box"><h3>Guia de episódios</h3><ol>'+e.editorial.guide.split(/\r?\n/).filter(Boolean).map(line=>'<li>'+esc(line)+'</li>').join("")+'</ol></div>';
 return;
}
if(tab==="Episódios" && !e.live){
 dc.innerHTML='<div class="box"><p>Guia de episódios ainda por preencher.</p></div>';
 return;
}
if(tab==="Episódios"){dc.innerHTML='<div class="box"><div class="heading"><h3>Temporadas e episódios</h3><label>Temporada<select id="season">'+Array.from({length:Math.max(1,e.seasons)},(_,i)=>'<option value="'+(i+1)+'" '+(selectedSeason===i+1?"selected":"")+'>'+ (i+1)+'</option>').join("")+'</select></label></div><p id="episodes">A consultar a lista de ficheiros…</p><p class="notice">Os nomes e durações são metadados de inventário. Os episódios são organizados através dos metadados do Internet Archive. A disponibilidade de reprodução é verificada separadamente.</p></div>';document.getElementById("season").onchange=x=>{selectedSeason=+x.target.value;renderTab()};let list=[],state="";try{let m=await getMeta(e);list=m?.files||[];state="Metadados atualizados através da API."}catch{if(e.id==="medabots-1999-temporadas-1-e-2-pt-pt"){list=Array.from({length:8},(_,i)=>({name:"Medabots.S01E"+String(i+1).padStart(2,"0")+".DVDRip",length:1282}));state="Cópia de referência: os 8 ficheiros observados durante a análise. API indisponível."}else state="API indisponível. Não existem episódios confirmados neste momento."}if(token!==routeToken||tab!==currentTab||requestedSeason!==selectedSeason)return;let box=document.getElementById("episodes");if(!box)return;let rows=list.map(file=>{const parsed=episodeInfo(file);return {...parsed,season:parsed.season||1,episode:parsed.number}}).filter(f=>f.season===selectedSeason).sort((a,b)=>(a.episode??9999)-(b.episode??9999)||a.name.localeCompare(b.name,"pt",{numeric:true}));box.outerHTML='<div id="episodes"><p class="small">'+esc(state)+'</p>'+(rows.length?rows.map((f,i)=>'<div class="episode"><span class="ep-num">'+String(f.episode||i+1).padStart(2,"0")+'</span><div class="ep-name"><strong>'+(f.episode!==null?esc(episodeNames.title(e,f)):"Ficheiro "+(i+1))+'</strong><div class="small">'+esc(f.name)+' '+(f.length?' · '+Math.round(f.length/60)+' min':'')+'</div></div><span class="small episode-state">Sem streaming</span></div>').join(""):'<div class="empty">Ainda não foi identificado nenhum episódio desta temporada.</div>')+'</div>'}}
function showPlayer(){if(selectedDetail?.approved)return playArchive(selectedDetail)}
function integration(){main.innerHTML='<div class="wrap">'+pageHead(siteCopy("page1"),siteCopy("page1Intro"))+'<div class="split"><div class="box"><h3>Tuga Archive</h3><p>Consulta o inventário de publicações e os dados técnicos obtidos através da API.</p><div class="actions"><button class="primary" id="testAPI">Testar API</button><a class="secondary" href="'+profile+'" target="_blank" rel="noopener">Perfil de origem</a></div><p class="small" id="apiTest" role="status">O teste faz um pedido real ao serviço externo.</p></div><div class="box"><h3>Ver no site</h3><p>Escolhe uma ficha com reprodução disponível. Nas séries, podes escolher a temporada e o episódio.</p><a class="primary" href="#catalogo">Explorar catálogo</a></div></div><div class="box"><h3>Fontes de cinema</h3><p>Classificações, cartazes e informação sobre filmes e séries são tratados separadamente dos ficheiros de reprodução.</p><a class="secondary" href="#metadados">Consultar fontes</a></div></div>';document.getElementById("testAPI").onclick=async()=>{let el=document.getElementById("apiTest");el.textContent="A consultar…";try{let m=await getMeta(entries[0]);el.textContent="API ligada: "+m.title+" · "+m.files.length+" ficheiros de vídeo identificados."}catch{el.textContent="Não foi possível contactar o Archive a partir deste navegador. Tenta novamente mais tarde."}}}
function metadataPage(){main.innerHTML='<div class="wrap">'+pageHead(siteCopy("page2"),siteCopy("page2Intro"))+'<div class="split"><div class="box"><h3>Cinemeta / IMDb</h3><p>Fonte predefinida sem chave. As fichas são atualizadas quando são consultadas; se o serviço não responder, é utilizada a informação de referência guardada.</p><a class="secondary" href="https://www.stremio.com/" target="_blank" rel="noopener noreferrer">Cinemeta</a></div><div class="box"><h3>TMDB e OMDb</h3><p id="publicSources" role="status">'+esc(sourceStatus())+'</p><p>O site consulta diariamente as duas fontes pelo GitHub Actions. As classificações e os cartazes disponíveis aparecem nas fichas para todos os visitantes.</p><details><summary>Testar chaves pessoais nesta sessão</summary><p>Opcional. Envia as chaves diretamente ao serviço correspondente até recarregares a página.</p><form class="req-form" id="metadataForm"><label>Chave ou token TMDB<input id="tmdbKey" type="password" autocomplete="off" placeholder="Opcional" value="'+esc(metadataKeys.tmdb)+'"></label><label>Chave OMDb<input id="omdbKey" type="password" autocomplete="off" placeholder="Opcional" value="'+esc(metadataKeys.omdb)+'"></label><div class="actions"><button class="primary" type="submit">Aplicar nesta sessão</button><button class="secondary" id="clearKeys" type="button">Limpar chaves</button></div><p class="small" id="metadataStatus" role="status"></p></form></details><p class="small"><a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener noreferrer">Criar chave TMDB</a> · <a href="https://www.omdbapi.com/apikey.aspx" target="_blank" rel="noopener noreferrer">Criar chave OMDb</a></p><p class="small">This product uses the TMDB API but is not endorsed or certified by TMDB.</p></div></div></div>';
 const form=document.getElementById("metadataForm"),status=document.getElementById("metadataStatus");form.onsubmit=async ev=>{ev.preventDefault();metadataKeys.tmdb=document.getElementById("tmdbKey").value.trim();metadataKeys.omdb=document.getElementById("omdbKey").value.trim();filmRequests.clear();status.textContent="A verificar fontes…";const e=entries.find(x=>x.id==="os-smurfs-2011-pt-pt-720p"),results=await refreshFilm(e);let states=[];if(metadataKeys.tmdb)states.push("TMDB: "+(filmFor(e).tmdbId&&results?.[1]?.status==="fulfilled"?"ligado":"não foi possível confirmar a chave"));if(metadataKeys.omdb)states.push("OMDb: "+(filmFor(e).omdb?"ligado":"não foi possível confirmar a chave"));status.textContent=states.join(" · ")||"Fonte predefinida ativa.";};document.getElementById("clearKeys").onclick=()=>{metadataKeys.tmdb=metadataKeys.omdb="";filmRequests.clear();resetSessionFilms();metadataPage();notify("Chaves removidas")};
}
const projects=siteRows("projects");
function proj(){return '<div class="wrap">'+pageHead(siteCopy("page3"),siteCopy("page3Intro"))+'<div class="split">'+projects.map(([t,d,s,p])=>'<article class="box"><span class="tag">'+esc(s)+'</span><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p><div class="progress"><span style="width:'+p+'%"></span></div><p class="small">'+p+'% · progresso demonstrativo</p></article>').join("")+'</div><a class="primary" href="#pedidos">Contribuir com uma sugestão</a></div>'}
const exampleRequests=siteRows("requests").map(([title,message,type,count],i)=>({id:"r"+(i+1),title,message,type,count:Number(count)}));
function req(){main.innerHTML='<div class="wrap">'+pageHead(siteCopy("page4"),siteCopy("page4Intro"))+'<div class="split"><div class="box"><h3>Novo pedido</h3><p class="small">Demonstração: guardado apenas neste dispositivo, sem envio ao Portuganimado.</p><form class="req-form" id="reqForm"><label>Título<input name="title" required maxlength="100" placeholder="Nome da série, filme ou projeto"></label><label>Categoria<select name="type"><option>Série</option><option>Filme</option><option>Anime</option><option>Extras</option><option>Informação de dobragem</option></select></label><label>Detalhes<textarea name="message" maxlength="500" required placeholder="O que gostarias de encontrar ou ajudar a preservar?"></textarea></label><button class="primary" type="submit">Guardar pedido de teste</button></form></div><div><h2>Pedidos existentes</h2>'+[...requests,...exampleRequests].map(r=>'<article class="box"><span class="tag">'+esc(r.type)+'</span><h3>'+esc(r.title)+'</h3><p>'+esc(r.message)+'</p><button class="secondary" data-vote="'+esc(r.id)+'">'+(votes.includes(r.id)?"✓ Votado":"♡ Votar")+' · '+(r.count+(votes.includes(r.id)?1:0))+'</button><p class="small">'+(r.id.startsWith("local-")?"Guardado neste dispositivo":"Pedido ilustrativo")+'</p></article>').join("")+'</div></div></div>';document.getElementById("reqForm").onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);requests.unshift({id:"local-"+Date.now(),title:String(f.get("title")).trim(),type:String(f.get("type")),message:String(f.get("message")).trim(),count:0});if(!write("requests",requests))return;req();notify("Pedido guardado neste dispositivo")}}
function about(){
 return `<div class="wrap about-page">
   <section class="about-intro" aria-labelledby="aboutTitle">
     <div>
       <p class="about-label">Canal português de animação</p>
       <h1 id="aboutTitle">Sobre o <span>Portuganimado</span></h1>
       <p>${esc(siteCopy('aboutText'))}</p>
       <div class="actions">
         <a class="primary" href="https://www.youtube.com/@CanalPortuganimadoOficial" target="_blank" rel="noopener noreferrer">YouTube principal <span aria-hidden="true">↗</span></a>
         <a class="secondary" href="https://portuganimado.wixsite.com/portuganimado-1" target="_blank" rel="noopener noreferrer">Site oficial <span aria-hidden="true">↗</span></a>
       </div>
     </div>
     <div class="about-emblem" aria-hidden="true"><img src="portuganimado-logo-296.webp" alt="" width="148" height="148"></div>
   </section>
   <section class="about-social">
     <h2>${esc(siteCopy('creditText1'))}</h2>
     <div class="actions"><a class="secondary" href="https://discord.gg/SYaYMhuEaq" target="_blank" rel="noopener noreferrer">Discord <span aria-hidden="true">↗</span></a><a class="secondary" href="https://instagram.com/portuganimado/" target="_blank" rel="noopener noreferrer">Instagram <span aria-hidden="true">↗</span></a><a class="secondary" href="https://twitter.com/portuganimado" target="_blank" rel="noopener noreferrer">X / Twitter <span aria-hidden="true">↗</span></a></div>
   </section>
   <section id="creditos" class="about-credits" tabindex="-1">
     <h2>${esc(siteCopy('creditText2'))}</h2>
     <div class="about-grid">
       <article class="box">
         <h3>${esc(siteCopy('creditText3'))}</h3>
         <p>Criação do canal, identidade visual e edição dos vídeos. O site original inspirou esta demonstração independente.</p>
         <p class="small">${esc(siteCopy('creditText5'))}</p>
       </article>
       <article class="box">
         <h3>${esc(siteCopy('creditText6'))}</h3>
         <p>${esc(siteCopy('creditText7'))}</p>
         <div class="actions"><a class="secondary" href="https://www.youtube.com/@TugaArchive" target="_blank" rel="noopener noreferrer">YouTube · Tuga Archive <span aria-hidden="true">↗</span></a><a class="secondary" href="https://tugaretrotv.github.io/" target="_blank" rel="noopener noreferrer">TugaRetro TV <span aria-hidden="true">↗</span></a><a class="secondary" href="https://archive.org/details/@smel733" target="_blank" rel="noopener noreferrer">Internet Archive <span aria-hidden="true">↗</span></a></div>
       </article>
     </div>
     <h2>${esc(siteCopy('creditText8'))}</h2>
     <p class="about-note">${esc(siteCopy('creditText9'))}</p>
     <dl class="about-ideas">
       <div><dt>smel</dt><dd>Pesquisa e filtros, temas claro e escuro, modo TV e favoritos. Cartazes portugueses e europeus, episódios por temporada, controlos de reprodução, avanço automático e marcação de episódios vistos. Integrações com o Internet Archive, IMDb, TMDB, OMDb e a Wiki Dobragens Portuguesas. Editor para criar, editar e publicar fichas, atualização diária dos dados e página Sobre com créditos da comunidade.</dd></div>
       <div><dt>Harlock <small>Discord</small></dt><dd>Imagem de fundo discreta, menu junto ao topo e estantes horizontais de filmes e séries. Imagens dos episódios, arte conceptual das personagens, trailers e anúncios nas fichas. Secções de pedidos, projetos em curso e futuros e novidades. Ordenação alfabética e por data de entrada no site, em ambos os sentidos.</dd></div>
       <div><dt>Kellykay <small>Discord</small></dt><dd>Organização por categorias como anime, animação e ficção científica, com subdivisões para séries, filmes, curtas-metragens e OVAs.</dd></div>
     </dl>
   </section>
   <aside class="about-foot"><p>Esta proposta é independente do Canal Portuganimado. Os favoritos, pedidos, votos e preferências ficam guardados neste navegador.</p>
     <div class="actions"><a href="#integracao">Internet Archive</a><a href="#metadados">Fontes de metadados</a></div>
   </aside>
 </div>`;
}
window.addEventListener("pagehide",()=>document.getElementById("watch")?.savePosition?.());
let lastCatalog;
document.addEventListener("click",event=>{
  const link=event.target.closest("#results a[href]");
  if(link) lastCatalog={hash:location.hash,href:link.hash,top:window.scrollY};
});
function restoreCatalog(){
  if(lastCatalog?.hash!==location.hash)return;
  const target=lastCatalog;
  requestAnimationFrame(()=>{
    if(location.hash!==target.hash)return;
    const link=Array.from(document.querySelectorAll("#results a")).find(a=>a.hash===target.href);
    if(!link)return;
    link.focus({preventScroll:true});
    window.scrollTo({top:target.top,behavior:"instant"});
    if(link.getBoundingClientRect().bottom<0 || link.getBoundingClientRect().top>innerHeight){
      link.scrollIntoView({block:"center"});
    }
  });
}
function mergeProgress(imported){
  if(!imported || typeof imported!=="object" || Array.isArray(imported))throw Error();
  const progress=read("progress",{});
  let added=0;
  for(const entry of entries){
    if(!entry.authorized || !Object.hasOwn(imported,entry.id))continue;
    const item=imported[entry.id];
    if(!item || typeof item.file!=="string" || !entry.approved?.includes(item.file))continue;
    const {file,time,updated}=item;
    if(!Number.isFinite(time) || time<=0 || !Number.isSafeInteger(updated) || updated<=0)continue;
    if(progress[entry.id]?.updated>=updated)continue;
    progress[entry.id]={file,time,updated};
    added++;
  }
  return {progress,added};
}

function favoriteTools(){
  const tools=document.createElement("div");
  tools.className="actions favorite-tools";
  tools.innerHTML='<p class="small" style="flex-basis:100%;margin:0">O ficheiro inclui os favoritos e «Continuar a ver». Ao importar, fica guardado o progresso mais recente de cada título.</p><button class="secondary" id="exportList">Exportar favoritos</button><button class="secondary" id="importList">Importar favoritos</button><input hidden type="file" accept=".json,application/json" id="favoriteFile">';
  const file=tools.querySelector("input");
  tools.querySelector("#exportList").onclick=()=>{
    const blob=new Blob([JSON.stringify({favorites,progress:read("progress",{})},null,2)],{type:"application/json"});
    const link=document.createElement("a");
    link.href=URL.createObjectURL(blob);
    link.download="portuganimado-favoritos.json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  tools.querySelector("#importList").onclick=()=>file.click();
  file.onchange=async()=>{
    const chosen=file.files[0];
    file.value="";
    if(!chosen)return;
    try{
      if(chosen.size>2000000)throw Error();
      const {favorites:ids,progress:incoming={}}=JSON.parse(await chosen.text());
      const {progress,added:resumed}=mergeProgress(incoming);
      if(!Array.isArray(ids)||ids.some(id=>typeof id!=="string"))throw Error();
      const known=new Set(entries.map(e=>e.id));
      const merged=[...new Set([...favorites,...ids.filter(id=>known.has(id))])];
      const added=merged.length-favorites.length;
      const previous=localStorage.getItem("pa2-favorites");
      localStorage.setItem("pa2-favorites",JSON.stringify(merged));
      try{
        if(resumed) localStorage.setItem("pa2-progress",JSON.stringify(progress));
      }catch(error){
        if(previous===null)localStorage.removeItem("pa2-favorites");
        else localStorage.setItem("pa2-favorites",previous);
        throw error;
      }
      favorites=merged;
      if(tools.isConnected)route();
      notify("Novos favoritos: "+added+" · Retomas atualizadas: "+resumed+" · Desconhecidos: "+ids.filter(id=>!known.has(id)).length);
    }catch{
      notify("Não foi possível importar. Verifica o ficheiro JSON e o espaço disponível.");
    }
  };
  main.querySelector(".wrap").append(tools);
}

function route(){
  document.getElementById("watch")?.savePosition?.();
routeToken++;if(modal.open)modal.close();const raw=location.hash.slice(1)||"inicio",parts=raw.split("?"),path=parts[0],params=new URLSearchParams(parts[1]||"");document.querySelectorAll("nav a").forEach(a=>{let active=a.getAttribute("href")==="#"+(path.startsWith("titulo/")?"catalogo":path);a.classList.toggle("active",active);if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});selectedDetail=null;
if(path==="inicio"){main.innerHTML=home();document.getElementById("homeSearch").onsubmit=e=>{e.preventDefault();location.hash="#catalogo?q="+encodeURIComponent(document.getElementById("homeQuery").value.trim())}}else if(path==="catalogo")catalog(params);else if(path==="novidades")main.innerHTML='<div class="wrap">'+pageHead(siteCopy("page5"),siteCopy("page5Intro"))+'<div class="grid">'+entries.map(card).join("")+'</div></div>';else if(path==="projetos")main.innerHTML=proj();else if(path==="pedidos")req();else if(path==="integracao")integration();else if(path==="metadados")metadataPage();else if(path==="sobre"){main.innerHTML=about();if(params.get("secao")==="creditos")requestAnimationFrame(()=>document.getElementById("creditos")?.focus())}else if(path==="favoritos")main.innerHTML='<div class="wrap">'+pageHead(siteCopy("page6"),siteCopy("page6Intro"))+(favorites.length?'<div class="grid">'+entries.filter(e=>favorites.includes(e.id)).map(card).join("")+'</div>':'<div class="empty">Ainda não guardaste títulos.<p><a class="primary" href="#catalogo">Explorar catálogo</a></p></div>')+'</div>';else if(path.startsWith("titulo/")){
let titleId;
try {
  titleId = decodeURIComponent(path.slice(7));
} catch {
  // Um endereço mal formado segue o mesmo percurso de um título desconhecido.
}
const e = titleId && entries.find(x=>x.id===titleId);if(e){
  detail(e);
  if(params.get("retomar")==="1") document.getElementById("watch")?.beginPlayback?.();
}else main.innerHTML='<div class="wrap"><div class="empty">Título não encontrado. <a href="#catalogo">Voltar</a></div></div>'}else main.innerHTML='<div class="wrap"><div class="empty">Página não encontrada. <a href="#inicio">Início</a></div></div>';if(path==="favoritos")favoriteTools();
for(const link of document.querySelectorAll(".about-page a[href]"))customLink(link);
 const banner=main.querySelector(".hero");
 if(banner && siteCopy("wallpaper"))banner.style.setProperty("--hero-image","url("+JSON.stringify(siteCopy("wallpaper"))+")");
 if(siteCopy("logo") && main.querySelector(".about-emblem img"))main.querySelector(".about-emblem img").src=siteCopy("logo");
 const heading=main.querySelector("h1")||main;
const pageTitle=selectedDetail?.title||heading.textContent.trim();
document.title=path==="inicio"?"Portuganimado 2.0":pageTitle+" · Portuganimado";
if(!params.has("retomar") && params.get("secao")!=="creditos"){
  heading.tabIndex=-1;
  heading.focus({preventScroll:true});
}
window.scrollTo({top:0,behavior:"instant"})}
window.addEventListener("hashchange",route);
document.addEventListener("click",event=>{let b=event.target.closest("button");if(!b)return;if(b.dataset.save){let id=b.dataset.save,yes=!favorites.includes(id);const next=yes?[...favorites,id]:favorites.filter(x=>x!==id);
const parent=b.closest(".actions,.card")||b.parentElement;
parent.querySelector(".save-error")?.remove();
if(!write("favorites",next)){
  const warning=document.createElement("span");
  warning.className="save-error";
  warning.setAttribute("role","alert");
  warning.textContent="Não foi possível atualizar os favoritos neste navegador.";
  parent.append(warning);
  return;
}
favorites=next;
document.querySelectorAll("[data-save]").forEach(x=>{if(x.dataset.save===id){x.classList.toggle("saved",yes);x.setAttribute("aria-pressed",yes);if(x.id!=="detailSave")x.setAttribute("aria-label",yes?"Remover dos favoritos":"Adicionar aos favoritos");x.textContent=x.id==="detailSave"?(yes?"♥ Guardado":"♡ Guardar"):(yes?"♥":"♡")}});notify(yes?"Guardado nos favoritos":"Removido dos favoritos");if(location.hash==="#favoritos")route()}else if(b.dataset.scroll){let rail=document.getElementById(b.dataset.scroll);rail.scrollBy({left:Number(b.dataset.dir)*rail.clientWidth*.85,behavior:"smooth"})}else if(b.dataset.tab)selectTab(b.dataset.tab);else if(b.dataset.tabjump){selectTab(b.dataset.tabjump);document.querySelector(".tabs").scrollIntoView({behavior:"smooth",block:"start"})}else if(b.hasAttribute("data-play"))showPlayer();else if(b.dataset.vote){let id=b.dataset.vote;votes=votes.includes(id)?votes.filter(x=>x!==id):[...votes,id];const stored=write("votes",votes);req();if(stored)notify("Voto de teste atualizado")}});
document.getElementById("closeModal").onclick=()=>modal.close();modal.addEventListener("close",()=>{document.getElementById("modalBody").innerHTML=""});modal.addEventListener("click",e=>{if(e.target===modal)modal.close()});
document.addEventListener("keydown",ev=>{if(ev.defaultPrevented||!tv||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(ev.key))return;
const cur = document.activeElement;
if(cur.matches("textarea,video") || ev.altKey || ev.ctrlKey || ev.metaKey) return;
// As setas horizontais editam texto e as verticais mudam a opção.
if(cur.matches("input") && ["ArrowLeft","ArrowRight"].includes(ev.key)) return;
if(cur.matches("select") && ["ArrowUp","ArrowDown"].includes(ev.key)) return;
const scope = modal.open ? modal : document;
const els = Array.from(scope.querySelectorAll("a[href],button:enabled,input:enabled,select:enabled"))
  .filter(e=>e.getClientRects().length && e.offsetWidth>0);
if(!els.includes(cur)){
  ev.preventDefault();
  els[0]?.focus();
  return;
}
let r=cur.getBoundingClientRect(),cx=r.x+r.width/2,cy=r.y+r.height/2;let horizontal=ev.key==="ArrowLeft"||ev.key==="ArrowRight",sign=ev.key==="ArrowLeft"||ev.key==="ArrowUp"?-1:1;let candidates=els.filter(x=>x!==cur).map(x=>{let t=x.getBoundingClientRect(),dx=t.x+t.width/2-cx,dy=t.y+t.height/2-cy;return{x,primary:(horizontal?dx:dy)*sign,secondary:Math.abs(horizontal?dy:dx)}}).filter(x=>x.primary>8).sort((a,b)=>(a.primary+a.secondary*3)-(b.primary+b.secondary*3));if(candidates.length){ev.preventDefault();candidates[0].x.focus({preventScroll:true});candidates[0].x.scrollIntoView({block:"nearest",inline:"nearest"})}});
useSnapshot(window.publicFilmRatings);
route();
loadRatings().then(ready=>{
 const status=document.getElementById("publicSources");
 if(status)status.textContent=sourceStatus();
 if(!ready)return;
 document.getElementById("watch")?.refreshEpisodeNames?.();
 for(const card of document.querySelectorAll(".card")){
   const id=card.querySelector("[data-save]")?.dataset.save;
   const entry=entries.find(e=>e.id===id);
   const rating=card.querySelector(".card-rating");
   if(entry && rating && filmRating(entry))rating.innerHTML='<span aria-hidden="true">★</span> '+filmRating(entry)+' <span>IMDb</span>';
 }
 if(selectedDetail && document.getElementById("filmRatings"))updateFilmDetails(selectedDetail);
});

// Uma publicação pelo editor altera catalog.js sem recarregar os separadores abertos.

async function syncOpenTitles(){
 const entry=selectedDetail;
 const host=document.getElementById("watch");
 if(!entry?.approved?.length || !catalogTypes.isSeries(entry.format) || !host?.refreshEpisodeNames ||
    location.protocol==="file:" || document.hidden || Date.now()-(titleChecks.get(host)||0)<15000)return;
 const checkedTitlesAt=Date.now();
 titleChecks.set(host,checkedTitlesAt);
 try{
   const url="catalog.js?rev="+Math.floor(checkedTitlesAt/60000);
   const response=await fetch(url,{cache:"no-store",signal:AbortSignal.timeout(9000)});
   if(!response.ok)return;
   const titles=episodeNames.readTitles(await response.text(),entry);
   if(!titles || selectedDetail!==entry || !host.isConnected || JSON.stringify(titles)===JSON.stringify(entry.episodeTitles||{}))return;
   entry.episodeTitles=titles;
   host.refreshEpisodeNames();
   if(currentTab==="Episódios")renderTab();
 }catch{
   // A cópia incluída na página continua disponível durante uma falha de ligação.
 }
}
document.addEventListener("visibilitychange",syncOpenTitles);
window.addEventListener("focus",syncOpenTitles);
window.addEventListener("pageshow",syncOpenTitles);
setInterval(syncOpenTitles,60000);
