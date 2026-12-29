// O atalho das fichas existentes não precisa de voltar a consultar ou aprovar vídeos.
function titlesForFiles(titles,files){
 const allowed=episodeNames.numbered(files);
 const kept=Object.entries(titles||{}).filter(([id])=>allowed.has(id));
 return episodeNames.validate(Object.fromEntries(kept),files);
}

function updateEpisodeShortcut(group,item){
 group.querySelector(".edit-episodes")?.remove();
 const record=window.archiveCatalog.find(x=>x.id===item.id);
 if(!record || !catalogTypes.isSeries(item.format))return;
 const count=episodeNames.numbered(record.files).size;
 if(!count)return;
 const edit=document.createElement("button");
 edit.className="secondary edit-episodes";
 edit.textContent="Episódios · "+count;
 edit.setAttribute("aria-label","Editar episódios de "+item.title);
 edit.onclick=()=>openEpisodeEditor(record,filmFor(item));
 group.append(edit);
}

function selectedVideos(){
 return Array.from(document.querySelectorAll("#videos input:checked"),input=>input.value);
}
function updateDraftTitles(){
 if(draft && results)previewClassification(results[matches.value]);
}

function openEpisodeEditor(record,film,inDraft=false){
 const seriesTitle=record.title||entries.find(e=>e.id===record.id)?.title||film?.name||record.id;
 const dialog=field("episodeEditor"),rows=field("episodeRows"),season=field("episodeSeason");
 const search=field("episodeSearch"),filter=field("episodeFilter");
 const save=field("saveEpisodes"),refresh=field("episodeRefresh"),feedback=field("episodeFeedback");
 const numbered=episodeNames.numbered(record.files);
 const initial=titlesForFiles(record.episodeTitles,record.files);
 const edits={...initial};
 const originals=titlesForFiles(record.episodeTitlesEN,record.files);
 const english={...originals};
 const names={...record.seasonNames};
 const nameField=field("seasonName");
 const changesCount=()=>changed().length+[...seasons].filter(n=>names[n]!==record.seasonNames?.[n]).length;
 const item=applyRatings({...film});
 const lines=[];
 let saving=false;
 const changed=()=>Array.from(numbered.keys()).filter(key=>initial[key]!==edits[key]||english[key]!==originals[key]);
 const fold=value=>value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
 const section=document.createElement("div");
 field("episodesSeries").textContent=seriesTitle;
 search.value=filter.value="";
 season.replaceChildren();
 const seasons=new Set(Array.from(numbered.values(),f=>f.season));
 for(const n of [...seasons].sort((a,b)=>a-b))season.add(new Option(episodeNames.displaySeason(record,n),n));
 if(seasons.size>1)season.add(new Option("Todas as temporadas",""));
 rows.replaceChildren(section);
 feedback.textContent=localEditor?"":"Pré-visualização. Abre o atalho local para guardar as alterações.";
 save.textContent=inDraft?"Aplicar à ficha":"Guardar títulos";
 refresh.disabled=false;

 function updateCount(){
   const changes=changesCount();
   const shown=lines.filter(line=>!line.row.hidden).length;
   field("episodeCount").textContent=shown+" de "+lines.length+" episódios · "+changes+(changes===1?" alteração":" alterações");
   save.disabled=saving || !changes || !localEditor;
 }
 function showSeasonName(){
   nameField.disabled=!season.value || !localEditor;
   nameField.value=names[season.value]||"";
   nameField.placeholder=season.value?"Temporada "+season.value:"Escolhe uma temporada";
 }
 nameField.oninput=()=>{
   const n=season.value;
   if(!n)return;
   if(nameField.value.trim())names[n]=nameField.value.trim();
   else delete names[n];
   season.selectedOptions[0].textContent=names[n]||"Temporada "+n;
   updateCount();
 };
 showSeasonName();
 function filterRows(){
   const query=fold(search.value.trim());
   for(const line of lines){
     const {key,file,source,row}=line;
     const manual=edits[key];
     const category=filter.value;
     const matchesFilter=!category ||
        category==="manual" && manual ||
        category==="translate" && !manual && source.text && source.source.endsWith("EN") ||
        category==="missing" && !manual && !source.text ||
        category==="changed" && (manual!==initial[key]||english[key]!==originals[key]);
     const searchable=fold([key,"Episódio "+file.number,source.text,manual,english[key],file.name].join(" "));
     row.hidden=!!(season.value && Number(season.value)!==file.season) || !matchesFilter || !( /^\d+$/.test(query) ? Number(query)===file.number : searchable.includes(query));
   }
   empty.hidden=lines.some(line=>!line.row.hidden);
   updateCount();
 }
 function lookupLink(file,source){
   const code="S"+String(file.season).padStart(2,"0")+"E"+String(file.number).padStart(2,"0");
   const q=[seriesTitle,code,source.text,"Portugal"].filter(Boolean).join(" ");
   return "https://www.google.com/search?q="+encodeURIComponent(q);
 }
 for(const [key,file] of [...numbered].sort(([,a],[,b])=>a.season-b.season || a.number-b.number)){
   const row=document.createElement("div");
   row.className="title-line";
   row.innerHTML='<div class="episode-reference"><strong></strong><span></span><small></small></div>'+
     '<div class="episode-edit"><input type="text" maxlength="180" autocomplete="off" placeholder="Escrever título em PT-PT"><div>'+
     '<button type="button" class="episode-reset">Automático</button><a target="_blank" rel="noopener noreferrer">Pesquisar ↗</a></div></div>';
   const label=episodeNames.displaySeason(record,file.season)+" · Episódio "+file.number;
   const input=row.querySelector("input"),reset=row.querySelector("button");
   row.querySelector("strong").textContent=label;
   input.setAttribute("aria-label","Título personalizado · "+label);
   input.value=edits[key]||"";
   reset.setAttribute("aria-label","Automático · "+label);
   const original=document.createElement("input");
   original.lang="en";
   original.maxLength=180;
   original.setAttribute("aria-label","Original em inglês · "+label);
   original.placeholder="Título em inglês (opcional)";
   original.value=english[key]||"";
   input.after(original);
   original.oninput=()=>{
     if(original.value.trim())english[key]=original.value.trim();
     else delete english[key];
     render();
     updateCount();
   };
   const line={file,key,row,input};
   function render(){
     line.source=episodeNames.automatic(record,file,item);
     row.querySelector("span").textContent=line.source.text || "Sem título";
     row.querySelector("small").textContent=(edits[key]?"Personalizado · ":"")+line.source.source;
     row.querySelector("a").href=lookupLink(file,line.source);
     row.querySelector("a").setAttribute("aria-label","Pesquisar · "+label);
     reset.disabled=!edits[key];
     row.classList.toggle("changed-title",edits[key]!==initial[key]||english[key]!==originals[key]);
     row.title=file.name;
   }
   input.oninput=()=>{
     if(input.value.trim())edits[key]=input.value.trim();
     else delete edits[key];
     render();
     updateCount();
   };
   reset.onclick=()=>{input.value="";input.oninput();input.focus()};
   line.render=render;
   render();
   lines.push(line);
   section.append(row);
 }
 const empty=document.createElement("p");
 empty.textContent="Não há episódios para este filtro.";
 rows.append(empty);
 search.oninput=filter.onchange=season.onchange=()=>{showSeasonName();filterRows()};
 refresh.onclick=async()=>{
   refresh.disabled=true;
   feedback.textContent="A consultar os títulos das APIs…";
   try{
     if(!item.imdb)throw Error("Escolhe primeiro a série correspondente no Cinemeta.");
     const snapshot=await requestJSON(ratingsURL+"?episodes="+Date.now());
     if(!dialog.open || rows.firstChild!==section)return;
     const data=snapshot?.items?.[item.imdb];
     if(!data?.episodes || !useSnapshot(snapshot))throw Error("Sem dados novos. As novas séries são consultadas após a publicação.");
     applyRatings(item);
     lines.forEach(line=>line.render());
     filterRows();
     feedback.textContent="Títulos atualizados a partir das APIs. As traduções personalizadas foram mantidas.";
   }catch(error){
     if(rows.firstChild===section)feedback.textContent=error.message.startsWith("Escolhe")||error.message.startsWith("Sem dados")?error.message:"A consulta falhou. Mantive os títulos disponíveis e as tuas alterações.";
   }finally{if(rows.firstChild===section)refresh.disabled=false}
 };
 function leave(){
   if(!saving && (!changesCount() || confirm("Descartar os títulos que ainda não guardaste?")))dialog.close();
 }
 dialog.oncancel=event=>{event.preventDefault();leave()};
 field("leaveEpisodes").onclick=leave;
 save.onclick=async()=>{
   if(saving || !localEditor || !changesCount())return;
   let titles,episodeTitlesEN;
   try{
     titles=episodeNames.validate(edits,record.files);
     episodeTitlesEN=episodeNames.validate(english,record.files);
   }
   catch{feedback.textContent="Usa um título de até 180 caracteres, sem quebras de linha.";return}
   const count=changesCount();
   if(inDraft){
     draft.episodeTitlesEN={...draft.previous?.episodeTitlesEN,...draft.episodeTitlesEN};
     for(const key of numbered.keys())delete draft.episodeTitlesEN[key];
     Object.assign(draft.episodeTitlesEN,episodeTitlesEN);
     draft.seasonNames=names;
     draft.episodeTitles={...draft.previous?.episodeTitles,...draft.episodeTitles};
     for(const key of numbered.keys())delete draft.episodeTitles[key];
     Object.assign(draft.episodeTitles,titles);
     message.textContent="Títulos aplicados. Guarda a ficha para manter as alterações.";
     dialog.close();
     return;
   }
   saving=true;
   updateCount();
   section.inert=true;
   feedback.textContent="A guardar os títulos…";
   try{
     const response=await fetch("/catalog",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({action:"episodeTitles",id:record.id,previous:record,seasonNames:names,episodeTitlesEN,episodeTitles:titles})});
     if(response.status===409)throw Error("O catálogo mudou. Copia as traduções e recarrega o editor antes de guardar.");
     if(!response.ok)throw Error("Não foi possível guardar. Confirma que abriste o editor local atualizado.");
     const saved=await response.json();
     delete record.episodeTitles;
     delete record.episodeTitlesEN;
     delete record.seasonNames;
     Object.assign(record,saved);
     const entry=entries.find(e=>e.id===record.id);
     entry.seasonNames=record.seasonNames||{};
     entry.episodeTitlesEN=record.episodeTitlesEN||{};
     entry.episodeTitles=record.episodeTitles||{};
     clearReview();
     dialog.close();
     const open=document.createElement("a");
     open.href="./#titulo/"+encodeURIComponent(record.id);
     open.textContent="Ver ficha ↗";
     message.textContent=seriesTitle+" · "+count+(count===1?" título guardado. ":" títulos guardados. ");
     message.append(open);
     message.scrollIntoView({block:"center"});
   }catch(error){feedback.textContent=error.message}
   finally{saving=false;section.inert=false;updateCount()}
 };
 filterRows();
 dialog.showModal();
 field("leaveEpisodes").focus({preventScroll:true});
}
