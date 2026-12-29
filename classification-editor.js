// Os seletores alteram a edição no catálogo, mantendo a correspondência externa.
function tmdbValue(record){
 const ref=record?.tmdbOverride;
 return ref?"https://www.themoviedb.org/"+ref.kind+"/"+ref.id:"";
}

function readTMDB(input,format){
 const value=input.value.trim();
 if(!value)return null;
 if(!/^([1-9]\d*|https?:\/\/)/i.test(value))throw Error("Indica um ID numérico ou uma ligação TMDB.");
 const match=value.match(/^(?:https?:\/\/(?:www\.)?themoviedb\.org\/(tv|movie)\/)?([1-9]\d*)(?:-[^/?#\s]+)?\/?(?:[?#].*)?$/i);
 const kind=catalogTypes.isSeries(format)?"tv":"movie";
 if(!match || !Number.isSafeInteger(Number(match[2])))throw Error("Indica um ID ou uma ligação válida do TMDB.");
 const source=match[1]?.toLowerCase()||kind;
 if(source==="tv" && kind==="movie")throw Error("Escolhe uma ficha de filme do TMDB.");
 return {kind:source,id:Number(match[2])};
}

function setupClassification(kind,category){
 const formats=field(kind),types=field(category);
 formats.add(new Option("Automático",""));
 types.add(new Option("Automático",""));
 for(const [code,label] of Object.entries(catalogTypes.formats))formats.add(new Option(label,code));
 for(const label of catalogTypes.categories)types.add(new Option(label,label));
}
function selectClassification(record,kind,category){
 field(kind).value=Object.keys(catalogTypes.formats).find(code=>catalogTypes.formats[code]===record?.format)||"";
 field(category).value=record?.category||"";
}
function classificationValues(kind,category){
 return {format:catalogTypes.formats[field(kind).value]||null,category:field(category).value||null};
}
function previewClassification(film){
 const automatic=catalogTypes.automatic(film,archiveDefaults.get(draft.id));
 const {format,category}=classificationValues("kind","category");
 field("automaticKind").textContent="No catálogo: "+(format||automatic.format)+" · "+(category||automatic.category)+
   ". Em automático: "+automatic.format+" · "+automatic.category+".";
 const isSeries=catalogTypes.isSeries(format||automatic.format);
 field("editDraftTitles").hidden=!isSeries || !episodeNames.numbered(selectedVideos()).size;
}
function updateKindShortcut(group,item){
 let button=group.querySelector(".edit-kind");
 if(!button){
   button=document.createElement("button");
   button.className="secondary edit-kind";
   group.append(button);
 }
 button.textContent=item.lang+" · "+item.format+" · "+item.type+"  ✎";
 button.setAttribute("aria-label","Formato e tipo de "+item.title);
 button.onclick=()=>openClassification(item,group);
}
function openClassification(entry,group){
 const dialog=field("classificationDialog"),save=field("saveKind"),status=field("kindStatus");
 const record=window.archiveCatalog.find(item=>item.id===entry.id);
 if(!record)return;
 const auto=catalogTypes.automatic(filmFor(entry),archiveDefaults.get(entry.id));
 const previous=structuredClone(record);
 const kind=field("quickKind"),type=field("quickCategory");
 selectClassification(record,kind.id,type.id);
 const language=field("quickLanguage");
 language.value=record.language||entry.lang||"PT-PT";
 const tmdb=field("quickLanguageTmdb");
 tmdb.value=tmdbValue(record);
 tmdb.oninput=language.oninput=refresh;
 field("kindTitle").textContent=entry.title;
 let saving=false;
 function refresh(){
   const {format,category}=classificationValues(kind.id,type.id);
   field("kindSummary").textContent="No catálogo: "+(format||auto.format)+" · "+(category||auto.category)+
     ". Em automático: "+auto.format+" · "+auto.category+".";
   save.disabled=saving||!localEditor||!language.value.trim()||(tmdb.value.trim()===tmdbValue(previous) && language.value.trim()===previous.language && format===(previous.format??null)&&category===(previous.category??null));
 }
 kind.onchange=type.onchange=refresh;
 status.textContent=localEditor?"O vídeo, as autorizações e os títulos dos episódios são preservados.":"Abre o editor local para guardar as alterações.";
 field("closeKind").onclick=()=>{if(!saving)dialog.close()};
 dialog.oncancel=event=>{if(saving)event.preventDefault()};
 save.onclick=async()=>{
   if(!localEditor || saving || save.disabled)return;
   saving=true;
   kind.disabled=type.disabled=true;
   refresh();
   try{
     const values=classificationValues(kind.id,type.id);
     const response=await fetch("/catalog",{method:"POST",headers:{"Content-Type":"application/json"},
       body:JSON.stringify({action:"classification",id:record.id,previous,tmdbOverride:readTMDB(tmdb,values.format||auto.format),language:language.value.trim(),...values})});
     if(response.status===409)throw Error("O catálogo mudou. Recarrega o editor antes de guardar.");
     if(!response.ok)throw Error("Não foi possível guardar. Confirma que abriste o editor local atualizado.");
     const saved=await response.json();
     delete record.tmdbOverride;
     delete record.format;
     delete record.category;
     Object.assign(record,saved);
     installArchive(record);
     applyRatings(filmFor(record));
     const updated=entries.find(e=>e.id===record.id);
     updateKindShortcut(group,updated);
     updateEpisodeShortcut(group,updated);
     if(!preview.hidden && draft?.id===record.id)resetPreview();
     clearReview();
     dialog.close();
     message.textContent=updated.title+" · "+updated.format+" · "+updated.type+". Classificação guardada. ";
     const link=document.createElement("a");
     link.href="./#titulo/"+encodeURIComponent(record.id);
     link.textContent="Ver ficha ↗";
     message.append(link);
     message.scrollIntoView({block:"center"});
   }catch(error){status.textContent=error.message}
   finally{saving=false;kind.disabled=type.disabled=false;refresh()}
 };
 refresh();
 dialog.showModal();
}
