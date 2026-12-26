const field=id=>document.getElementById(id);
const message=field("message");
const lookup=field("lookup");
const preview=field("preview");
const matches=field("matches");
let draft,results,version=0;
setupClassification("kind","category");
setupClassification("quickKind","quickCategory");

function resetPreview(){
 version++;
 preview.hidden=true;
 message.textContent="";
 field("rights").checked=false;
}
lookup.oninput=event=>{
 if(event.target===field("kind") || event.target===field("category")){
   if(!preview.hidden)previewClassification(results[matches.value]);
   return;
 }
 resetPreview();
};
window.archiveCatalog.forEach(installArchive);
useSnapshot(window.publicFilmRatings);
entries.filter(e=>e.live).forEach(addEditButton);
function addEditButton(item){
 const edit=document.createElement("button");
 edit.dataset.id=item.id;
 edit.className="secondary";
 edit.textContent="Editar ficha";
 edit.setAttribute("aria-label","Editar · "+item.title);
 edit.onclick=()=>{
   const item=entries.find(e=>e.id===edit.dataset.id);
   field("titleInput").value=item.title;
   field("linkInput").value="https://archive.org/details/"+item.id;
   selectClassification(window.archiveCatalog.find(r=>r.id===item.id),"kind","category");
   lookup.dataset.editing=item.id;
   location.hash="edit";
   showView();
   lookup.requestSubmit();
 };
 const group=document.createElement("div");
 group.className="saved-record";
 group.dataset.id=item.id;
 const cover=document.createElement("img");
 cover.alt="";
 cover.loading="lazy";
 cover.referrerPolicy="no-referrer";
 cover.onerror=()=>cover.removeAttribute("src");
 if(filmPoster(item))cover.src=filmPoster(item);
 const title=document.createElement("strong");
 title.textContent=item.title;
 group.append(cover,title,edit);
 updateKindShortcut(group,item);
 field("saved").append(group);
 updateEpisodeShortcut(group,item);
}

function showMatch(){
 const film=results[matches.value] && applyRatings({...results[matches.value]});
 field("summary").textContent=film ? [film.name,film.imdb,film.imdbRating?"IMDb "+film.imdbRating+"/10":"",film.tmdbRating?"TMDB "+film.tmdbRating+"/10":"",film.rtRating?"Rotten Tomatoes "+film.rtRating:"",film.metaRating?"Metacritic "+film.metaRating:"",film.overviewPT].filter(Boolean).join(" · ") : draft.description;
 previewClassification(film);
 field("description").value=draft.description;
 field("year").value=String(film?.releaseInfo||"").match(/^\d{4}/)?.[0]||"—";
 const image=field("poster");
 image.referrerPolicy="no-referrer";
 image.onerror=()=>{
   image.onerror=null;
   const alternative=posterRegions.alternative(film||{});
   if(alternative)image.src=alternative;
 };
 image.src=posterRegions.url(film||{}) || "https://archive.org/services/img/"+draft.id;
}
matches.onchange=showMatch;
field("videos").onchange=updateDraftTitles;
field("editDraftTitles").onclick=()=>{
 const film=results[matches.value]||{type:"series"};
 const files=selectedVideos();
 const record={id:draft.id,title:draft.title,files,episodeTitles:draft.episodeTitles??draft.previous?.episodeTitles};
 openEpisodeEditor(record,film,true);
};

lookup.onsubmit=async event=>{
 event.preventDefault();
 resetPreview();
 const token=version;
 message.textContent="A consultar o Archive e o Cinemeta…";
 try {
   const id=archiveId(field("linkInput").value.trim());
   const title=field("titleInput").value.trim();
   if(!title) throw Error("Indica o título.");
   const kind=field("kind").value;
   const previous=window.archiveCatalog.find(item=>item.id===id)||null;
   const base=entries.find(e=>e.id===id);
   const current=base && filmFor(base);
   const types=kind?[catalogTypes.provider(kind)]:["movie","series"];
   const search=type=>requestJSON("https://v3-cinemeta.strem.io/catalog/"+type+"/top/search="+encodeURIComponent(title)+".json")
     .then(data=>(data?.metas||[]).map(m=>({...m,type}))).catch(()=>[]);
   const [item,data]=await Promise.all([
     requestJSON("https://archive.org/metadata/"+id),
     Promise.all(types.map(search))
   ]);
   if(token!==version)return;
   if(item.metadata?.identifier!==id) throw Error("Registo do Archive não encontrado.");
   draft={id,title,previous,description:String(item.metadata.description||"").replace(/<[^>]*>/g," ").trim().slice(0,2000)};
   results=data.flat().filter(m=>/^tt\d+$/.test(m.imdb_id||m.id)).map(m=>({
     type:m.type,imdb:m.imdb_id||m.id,name:m.name,releaseInfo:m.releaseInfo,
     overviewPT:undefined,imdbRating:Number(m.imdbRating)>0 && Number(m.imdbRating)<=10?String(m.imdbRating):"",
     poster:/^https:\/\/images\.metahub\.space\//.test(m.poster)?m.poster:"",
     country:typeof m.country==="string"?m.country:"",
     genres:Array.isArray(m.genres)?m.genres.map(String):[]
   }));
   if(current?.imdb && (!kind || current.type===catalogTypes.provider(kind))){
     results=results.filter(item=>item.imdb!==current.imdb || item.type!==current.type);
     results.unshift(current);
   }
   matches.replaceChildren(new Option("Usar apenas dados do Archive",""));
   results.forEach((film,i)=>matches.add(new Option([film.name,film.type==="series"?"Série":"Filme",film.releaseInfo,film.imdb].filter(Boolean).join(" · "),i)));
   const exact=results.filter(f=>f.name?.toLowerCase()===title.toLowerCase());
   if(current?.imdb && (!kind || current.type===catalogTypes.provider(kind))) matches.value="0";
   else if(exact.length===1) matches.value=String(results.indexOf(exact[0]));
   const videos=publicVideos(item);
   field("license").textContent="Licença indicada pelo Archive · "+(item.metadata.licenseurl||"por confirmar");
   field("videos").replaceChildren();
   for(const file of videos){
     const label=document.createElement("label");
     label.style.display="block";
     const input=document.createElement("input");
     input.type="checkbox";
     input.value=file.name;
     input.checked=previous?previous.files.includes(file.name):true;
     label.append(input," "+file.name);
     field("videos").append(label);
   }
   if(!videos.length)field("videos").textContent="Sem vídeos públicos MP4, WebM ou OGV. Podes guardar a ficha.";
   draft.description=base?filmDescription(base):draft.description;
   showMatch();
   if(base) field("year").value=base.year;
   preview.hidden=false;
   updateDraftTitles();
   message.textContent=matches.value===""?"Confirma a correspondência ou guarda só com dados do Archive.":"Confirma o título e o ano antes de guardar.";
 } catch(error){message.textContent="Não foi possível gerar a ficha. "+error.message}
};

field("save").onclick=async()=>{
 const button=field("save");
 const film=results[matches.value]||{type:catalogTypes.provider(field("kind").value)};
 if(!field("rights").checked && draft.previous?.files.length && document.querySelector("#videos input:checked")){message.textContent="Confirma a autorização para manter a reprodução ou desmarca os vídeos.";return}
 const files=field("rights").checked?Array.from(document.querySelectorAll("#videos input:checked"),input=>input.value):[];
 const allTitles=draft.episodeTitles??draft.previous?.episodeTitles??{};
 const episodeTitles=titlesForFiles(allTitles,files);
 const removed=Object.keys(allTitles).length-Object.keys(episodeTitles).length;
 if(removed && !confirm("Os vídeos removidos têm "+removed+" títulos personalizados. Guardar a ficha sem esses títulos?"))return;
 const year=field("year").value.trim();
 if(!field("year").reportValidity() || !year){message.textContent="Indica um ano válido.";return}
 draft.description=field("description").value;
 button.disabled=true;
 try{
   const response=await fetch("/catalog",{method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({...draft,film,files,year,episodeTitles,...classificationValues("kind","category")})});
   if(response.status===409)throw Error("O catálogo mudou. Recarrega o editor.");
   if(!response.ok)throw Error("Abre o editor local através de npm start.");
   const record=await response.json();
   if(draft.previous)for(const key of ["episodeTitles","format","category"])delete draft.previous[key];
   if(draft.previous) Object.assign(draft.previous,record);
   else window.archiveCatalog.push(record);
   installArchive(record);
   applyRatings(filmFor(record));
   const savedButton=Array.from(field("saved").children).find(button=>button.dataset.id===record.id);
   if(savedButton){
     savedButton.querySelector("strong").textContent=record.title;
     savedButton.querySelector("button").setAttribute("aria-label","Editar · "+record.title);
     updateEpisodeShortcut(savedButton,entries.find(e=>e.id===record.id));
     updateKindShortcut(savedButton,entries.find(e=>e.id===record.id));
   }
   else addEditButton(entries.find(e=>e.id===record.id));
   message.textContent=files.length?"Ficha guardada com reprodução. ":"Ficha guardada sem reprodução. ";
   const link=document.createElement("a");
   link.href="./#titulo/"+encodeURIComponent(draft.id);
   link.textContent="Abrir ficha";
   message.append(link);
   clearReview();
   preview.hidden=true;
 }catch(error){message.textContent=error.message}
 finally{button.disabled=false}
};

const review=field("review");
const publishButton=field("publish");
const publication=field("publishState");
const localEditor=location.hostname==="127.0.0.1";
field("publishPanel").hidden=!localEditor;
field("localOnly").hidden=localEditor;
field("save").disabled=!localEditor;
function filterList(){
 const query=field("filterSaved").value.trim().toLocaleLowerCase("pt-PT");
 let count=0;
 for(const row of field("saved").children){
   row.hidden=!row.querySelector("strong").textContent.toLocaleLowerCase("pt-PT").includes(query);
   if(!row.hidden)count++;
 }
 field("total").textContent=count;
 field("emptyList").hidden=count>0;
}
field("filterSaved").oninput=filterList;
function showView(){
 const editing=location.hash==="#edit" && lookup.dataset.editing;
 const page=editing?"#edit":["#new","#publication"].includes(location.hash)?location.hash:"#saved";
 field("library").hidden=page!=="#saved";
 field("publicationView").hidden=page!=="#publication";
 field("formView").hidden=page!=="#new" && !editing;
 for(const link of document.querySelectorAll(".studio-nav a")){
   if(link.hash===(editing?"#saved":page))link.setAttribute("aria-current","page");
   else link.removeAttribute("aria-current");
 }
 if(page==="#new" && lookup.dataset.editing){
   delete lookup.dataset.editing;
   lookup.reset();
   resetPreview();
   draft=null;
 }
 field("formTitle").textContent=editing?"Editar ficha · "+field("titleInput").value:"Nova ficha";
 filterList();
 window.scrollTo({top:0,behavior:"instant"});
}
window.addEventListener("hashchange",showView);
showView();

function clearReview(){
 publishButton.hidden=true;
 field("changes").replaceChildren();
 publication.textContent="Revê as alterações antes de publicar.";
}
let reviewedVersion;
async function syncCatalog(action){
 review.disabled=publishButton.disabled=true;
 publication.textContent=action==="preview"?"A comparar com o GitHub…":"A validar e enviar as fichas…";
 try {
   const response=await fetch("/publish",{method:"POST",headers:{"Content-Type":"application/json"},
     body:JSON.stringify({action,version:reviewedVersion})});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||"Recarrega o editor e tenta de novo.");
   clearReview();
   if(action==="preview"){
     reviewedVersion=data.version;
     publication.textContent=data.items.length?"Confirma os títulos e o número de vídeos.":"O catálogo está sincronizado.";
     for(const item of data.items){
       const row=document.createElement("li");
       row.textContent=item.action+" · "+item.title+(item.action==="Títulos"?"":" · "+item.was+" → "+item.videos+" vídeos")+(item.titles?" · "+item.titles+(item.titles===1?" título alterado":" títulos alterados"):"");
       if(item.classification?.length)row.textContent+=" · "+item.classification.join(" · ");
       field("changes").append(row);
     }
     publishButton.hidden=!data.items.length && !data.pending;
   }else{
     publication.textContent="GitHub atualizado. O Pages está a publicar. ";
     const link=document.createElement("a");
     link.href="https://github.com/smelbravo/portuganimado-website/actions";
     link.target="_blank";
     link.rel="noopener noreferrer";
     link.textContent="Acompanhar publicação ↗";
     publication.append(link);
   }
 }catch(error){clearReview();publication.textContent=error.message}
 finally{review.disabled=publishButton.disabled=false}
}
review.onclick=()=>syncCatalog("preview");
publishButton.onclick=()=>{
 if(confirm("Publicar as alterações revistas no site público?"))syncCatalog("publish");
};

loadRatings().then(ready=>{
 if(!ready || preview.hidden)return;
 const film=applyRatings(results[matches.value]);
 if(!film)return;
 const ratings=[film.tmdbRating?"TMDB "+film.tmdbRating+"/10":"",film.rtRating?"Rotten Tomatoes "+film.rtRating:"",film.metaRating?"Metacritic "+film.metaRating:""].filter(Boolean);
 if(ratings.length)field("summary").textContent=[film.name,film.imdb,film.imdbRating?"IMDb "+film.imdbRating+"/10":"",...ratings].filter(Boolean).join(" · ");
 if(posterRegions.url(film))field("poster").src=posterRegions.url(film);
});
