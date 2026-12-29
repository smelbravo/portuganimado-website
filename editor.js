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
 const extras=document.createElement("button");
 extras.className="secondary edit-extras";
 extras.textContent="Introdução, galeria e extras";
 extras.onclick=()=>openExtras(group.dataset.id);
 group.append(extras);
 updateKindShortcut(group,item);
 field("saved").append(group);
 updateEpisodeShortcut(group,item);
}

function showMatch(){
 const film=results[matches.value] && applyRatings({...results[matches.value]});
 field("summary").textContent=film ? [film.name,film.imdb,film.imdbRating?"IMDb "+film.imdbRating+"/10":"",film.tmdbRating?"TMDB "+film.tmdbRating+"/10":"",film.rtRating?"Rotten Tomatoes "+film.rtRating:"",film.metaRating?"Metacritic "+film.metaRating:"",film.overviewPT].filter(Boolean).join(" · ") : draft.description;
 previewClassification(film);

 field("language").value=draft.previous?.language||entries.find(e=>e.id===draft.id)?.lang||"PT-PT";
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
 const record={id:draft.id,title:draft.title,files,seasonNames:draft.seasonNames??draft.previous?.seasonNames,episodeTitles:draft.episodeTitles??draft.previous?.episodeTitles};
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
   field("languageTmdb").value=tmdbValue(previous);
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
     body:JSON.stringify({...draft,tmdbOverride:readTMDB(field("languageTmdb"),classificationValues("kind","category").format||(film.type==="series"?"Série":"Filme")),language:field("language").value.trim()||"PT-PT",film,files,year,episodeTitles,...classificationValues("kind","category")})});
   if(response.status===409)throw Error("O catálogo mudou. Recarrega o editor.");
   if(!response.ok)throw Error("Abre o editor local através de npm start.");
   const record=await response.json();
   if(draft.previous)for(const key of ["tmdbOverride","episodeTitles","format","category"])delete draft.previous[key];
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
   message.textContent+=record.dubbingPage ? "Wiki Dobragens: "+record.dubbingPage.title+". " : "Sem ficha confirmada pela pesquisa automática da Wiki Dobragens. ";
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
function youtubeId(value){
 const url=new URL(value.trim());
 if(url.protocol!=="https:")throw Error();
 const parts=url.pathname.split("/");
 const host=url.hostname.replace(/^www\.|^m\./,"");
 let id;
 if(host==="youtu.be")id=parts[1];
 if(host==="youtube.com"){
   if(parts[1]==="watch")id=url.searchParams.get("v");
   if(["shorts","embed","live"].includes(parts[1]))id=parts[2];
 }
 if(!id || !/^[\w-]{11}$/.test(id))throw Error();
 return id;
}

function openExtras(id){
 const record=window.archiveCatalog.find(item=>item.id===id);
 if(!record)return;
 const previous=structuredClone(record);
 const dialog=field("extrasDialog"),rows=field("extraRows"),status=field("extrasStatus");
 const enabled=field("enableSkip"),time=field("skipTime"),save=field("saveExtras");
 const series=catalogTypes.isSeries(entries.find(e=>e.id===id).format);
 field("extrasName").textContent=record.title;
 field("introOptions").hidden=!series;
 enabled.checked=series && !!record.introSeconds;
 const custom=field("customIntros"),list=field("introList");
 const entry=entries.find(item=>item.id===id);
 const files=episodeList(record.files.map(name=>({name})));
 const formatTime=value=>Math.floor(value/60)+":"+String(value%60).padStart(2,"0");
 time.value=enabled.checked?formatTime(record.introSeconds):"";
 custom.checked=enabled.checked && Object.keys(record.episodeIntros??{}).length>0;
 list.replaceChildren();
 const inputs=new Map();
 function refreshIntroOptions(){
   time.disabled=!enabled.checked;
   field("overrideOptions").hidden=!enabled.checked;
   custom.disabled=!enabled.checked;
   const show=enabled.checked && custom.checked;
   field("introRows").hidden=!show;
   if(show && !inputs.size){
     for(const file of files){
       const label=document.createElement("label");
       label.textContent=episodeLabel(file,entry);
       const input=document.createElement("input");
       input.pattern=time.pattern;
       const seconds=record.episodeIntros?.[file.name];
       input.value=seconds===undefined?"":formatTime(seconds);
       label.append(input);
       list.append(label);
       inputs.set(file.name,input);
     }
   }
   for(const input of inputs.values()){
     input.disabled=!show;
     input.placeholder=time.value||"Geral";
   }
 }
 enabled.onchange=()=>{
   refreshIntroOptions();
   if(enabled.checked)time.focus();
 };
 custom.onchange=refreshIntroOptions;
 time.oninput=refreshIntroOptions;
 refreshIntroOptions();
 rows.replaceChildren();
 const galleryRows=field("galleryRows");
 galleryRows.replaceChildren();
 function addPicture(image){
   const row=document.createElement("fieldset");
   const preview=document.createElement("img");
   preview.width=90;
   preview.alt="Pré-visualização";
   preview.referrerPolicy="no-referrer";
   const url=document.createElement("input"),caption=document.createElement("input");
   function addField(label,input,value,max){
     const wrapper=document.createElement("label");
     wrapper.textContent=label;
     input.required=true;
     input.maxLength=max;
     input.value=value||"";
     wrapper.append(input);
     row.append(wrapper);
   }
   row.append(preview);
   addField("Imagem",url,image?.src,1500);
   addField("Legenda",caption,image?.label,120);
   function refreshPicture(){
     const src=url.value.trim();
     const valid=/^https:\/\/[^\s]+$|^(?:[\w-]+\/)*[\w.-]+\.(png|webp|jpe?g)$/i.test(src);
     url.setCustomValidity(valid?"":"Indica uma ligação HTTPS ou uma imagem local.");
     if(valid)preview.src=src;
     else preview.removeAttribute("src");
   }
   url.oninput=refreshPicture;
   refreshPicture();
   function control(label,action){
     const button=document.createElement("button");
     button.type="button";
     button.className="secondary";
     button.textContent=label;
     button.onclick=action;
     row.append(button);
   }
   control("Subir",()=>{if(row.previousElementSibling)galleryRows.insertBefore(row,row.previousElementSibling)});
   control("Descer",()=>{if(row.nextElementSibling)galleryRows.insertBefore(row.nextElementSibling,row)});
   control("Remover imagem",()=>row.remove());
   galleryRows.append(row);
 }
 for(const image of record.gallery||[])addPicture(image);
 field("addImage").onclick=()=>addPicture();
 function addRow(item){
   const row=document.createElement("div");
   row.className="extra-row";
   row.innerHTML='<label>Nome<input required maxlength="100" placeholder="Abertura · Temporada 1"></label><label>Link do YouTube<input required type="url" placeholder="https://youtu.be/…"></label><button type="button" class="secondary">Remover</button>';
   const [label,url]=row.querySelectorAll("input");
   label.value=item?.label??"";
   url.value=item?"https://youtu.be/"+item.video:"";
   row.querySelector("button").onclick=()=>row.remove();
   rows.append(row);
   if(!item)label.focus();
 }
 for(const item of record.extras??[])addRow(item);
 field("addExtra").onclick=()=>addRow();
 field("closeExtras").onclick=()=>dialog.close();
 save.disabled=!localEditor;
 status.textContent=localEditor?"O salto fica desligado até definires um tempo.":"Abre o editor local para guardar.";
 field("extrasForm").onsubmit=async event=>{
   event.preventDefault();
   if(save.disabled)return;
   const [minutes,seconds]=time.value.split(":").map(Number);
   const introSeconds=enabled.checked?minutes*60+seconds:0;
   if(enabled.checked && !(introSeconds>0)){
     status.textContent="Indica um tempo superior a 0:00.";
     return;
   }
   const episodeIntros={};
   if(enabled.checked && custom.checked){
     for(const [name,input] of inputs){
       if(!input.value)continue;
       const [min,sec]=input.value.split(":").map(Number);
       episodeIntros[name]=min*60+sec;
     }
   }
   let extras;
   try{
     extras=Array.from(rows.children,row=>{
       const [label,url]=row.querySelectorAll("input");
       if(!label.value.trim())throw Error();
       return {label:label.value.trim(),video:youtubeId(url.value)};
     });
   }catch{
     status.textContent="Verifica os nomes e os links dos vídeos do YouTube.";
     return;
   }
   save.disabled=true;
   try{
     const response=await fetch("/catalog",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({id,previous,action:"extras",extras,introSeconds,episodeIntros,
         gallery:Array.from(galleryRows.children,row=>{
           const [src,label]=row.querySelectorAll("input");
           return {src:src.value.trim(),label:label.value.trim()};
         })})});
     if(response.status===409)throw Error("O catálogo mudou. Recarrega o editor.");
     if(!response.ok)throw Error("Não foi possível guardar. Verifica os dados e o servidor local.");
     const updated=await response.json();
     const index=window.archiveCatalog.findIndex(item=>item.id===id);
     window.archiveCatalog[index]=updated;
     dialog.close();
     message.textContent="Introdução, galeria e extras guardados em "+updated.title+".";
   }catch(error){
     status.textContent=error.message;
     save.disabled=false;
   }
 };
 dialog.showModal();
}
