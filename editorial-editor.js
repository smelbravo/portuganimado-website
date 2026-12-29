// Os valores vindos dos fornecedores são sugestões, nunca correções gravadas implicitamente.
const editorialInputs=new Map();
field("manualStart").title="Abrir sem esperar pelas APIs";
const editorialGroups={name:"Dados gerais",director:"Ficha artística",imdb:"Identificadores, cartaz e trailer",wiki:"Dobragem portuguesa",guide:"Episódios, notas e fontes"};
let editorialGroup;
for(const [key,[label,limit,kind]] of Object.entries(editorialFields)){
 if(editorialGroups[key]){
   const section=document.createElement("details");
   const summary=document.createElement("summary");
   summary.textContent=editorialGroups[key];
   editorialGroup=document.createElement("div");
   editorialGroup.className="editorial-grid";
   section.open=key==="name";
   section.append(summary,editorialGroup);
   field("editorialFields").append(section);
 }
 const wrapper=document.createElement("label");
 const input=document.createElement(kind==="linhas"?"textarea":"input");
 input.id="manual-"+key;
 input.maxLength=limit;
 if(kind==="linhas")input.rows=4;
 input.setAttribute("aria-label",label);
 const auto=document.createElement("button");
 auto.className="secondary";
 auto.type="button";
 auto.textContent="Automático";
 auto.setAttribute("aria-label","Repor "+label);
 function update(){
   draft.edits[key]=input.value;
   field("editorialFeedback").textContent="";
   auto.disabled=!input.value;
   if(key==="cover"){
     try{
       field("poster").src=cleanEditorial({cover:input.value}).cover||field("poster").dataset.auto;
     }catch{field("poster").src=field("poster").dataset.auto}
   }
 }
 input.oninput=update;
 auto.onclick=()=>{input.value="";update();input.focus()};
 const line=document.createElement("div");
 line.className="editorial-line";
 line.append(input,auto);
 wrapper.append(label,line);
 editorialGroup.append(wrapper);
 editorialInputs.set(key,{input,auto});
}
function renderEditorial(film){
 for(const section of field("editorialFields").children){
   if(Array.from(section.querySelectorAll("input,textarea")).some(input=>draft.edits[input.id.slice(7)]))section.open=true;
 }
 for(const [key,{input,auto}] of editorialInputs){
   const value=key==="cover"?posterRegions.url(film):film[key];
   input.value=draft.edits[key]||"";
   input.placeholder=(Array.isArray(value)?value.join(", "):value)||"Automático";
   auto.disabled=!input.value;
 }
}
field("description").oninput=()=>{draft.descriptionTouched=true};
field("year").oninput=()=>{draft.yearTouched=true};
field("autoSynopsis").onclick=()=>{
 draft.descriptionTouched=false;
 draft.automaticSynopsis=true;
 field("description").value=results[matches.value]?.overviewPT||draft.baseDescription;
};
field("autoFields").onclick=()=>{
 if(!confirm("Limpar as correções dos dados da ficha? Podes cancelar antes de guardar."))return;
 draft.edits={};
 renderEditorial(results[matches.value]||{});
 field("poster").src=field("poster").dataset.auto;
};
