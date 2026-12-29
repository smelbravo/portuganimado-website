// Os campos são apresentados com o texto atual e podem regressar aos originais.
const siteControls=new Map();
const contentForm=field("contentForm");
const contentStatus=field("contentMessage");
let originalSite=structuredClone(window.siteContent);
let section;
const groups={logo:"Imagem e cor",requests:"Pedidos",eyebrow:"Início",page0:"Páginas",aboutText:"Sobre e rodapé",social0:"Ligações",projects:"Projetos"};
for(const [key,[title,initial,type]] of Object.entries(siteSchema)){
 if(groups[key]){
   const h=document.createElement("h3");
   h.textContent=groups[key];
   section=document.createElement("div");
   section.className="site-fields";
   field("siteFields").append(h,section);
 }
 const label=document.createElement("label");
 const input=document.createElement(["area","projects","requests"].includes(type)?"textarea":"input");
 input.setAttribute("aria-label",title);
 input.value=siteCopy(key);
 input.placeholder=initial||"Automático";
 if(type==="projects"||type==="requests"){label.style.gridColumn="1/-1";input.rows=7}
 if(type==="url")input.type="url";
 const reset=document.createElement("button");
 reset.type="button";
 reset.className="secondary";
 reset.textContent="Repor original";
 reset.onclick=()=>{input.value=initial};
 label.append(title,input,reset);
 section.append(label);
 siteControls.set(key,input);
}
field("saveContent").disabled=!localEditor;
contentForm.onsubmit=async event=>{
 event.preventDefault();
 if(!localEditor)return;
 const button=field("saveContent");
 button.disabled=true;
 try{
   const data=validateSite(Object.fromEntries([...siteControls].map(([key,input])=>[key,input.value])));
   const response=await fetch("/site",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({previous:originalSite,data})});
   if(response.status===409)throw Error("O conteúdo mudou. Recarrega o editor.");
   if(!response.ok)throw Error("Erro ao guardar. Reinicia o editor local e verifica os campos.");
   originalSite=await response.json();
   window.siteContent=originalSite;
   for(const [key,input] of siteControls)input.value=siteCopy(key);
   clearReview();
   contentStatus.textContent="Conteúdo guardado localmente. Recarrega o site para ver o resultado.";
 }catch(error){contentStatus.textContent=error.message}
 finally{button.disabled=false}
};
