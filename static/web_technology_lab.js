(()=>{
'use strict';
const el=id=>document.getElementById(id),root=el('web-tech-lab');if(!root)return;
const section=root.dataset.section,catalog=JSON.parse(el('lab-catalog').textContent),assigned=JSON.parse(el('lab-assigned').textContent);
const source=el('lab-source'),run=el('lab-run'),reset=el('lab-reset'),assignment=el('lab-assignment'),entrySelect=el('lab-entry');
const extensions={nodejs:['js','cjs','mjs','json','txt','csv','html','css'],sql:['sql'],web:['html','js','css']};
const entryExtensions={nodejs:['js','cjs','mjs'],sql:['sql'],web:['html']};
const ext=name=>name.split('.').pop().toLowerCase(),isEntry=name=>entryExtensions[section].includes(ext(name));
const drafts=new Map();let current=null,filename='',files={},draft=null,busy=false,activeKey='';
function save(){if(filename&&Object.hasOwn(files,filename))files[filename]=source.value;}
function status(text){el('lab-status').textContent=text;}
function switchFile(name){save();filename=name;source.value=files[name];el('lab-filename').textContent=name;for(const b of el('lab-files').children){b.setAttribute('aria-pressed',String(b.dataset.file===name));b.classList.toggle('active',b.dataset.file===name);}}
function refresh(name){
  el('lab-files').replaceChildren();entrySelect.replaceChildren();
  for(const file of Object.keys(files)){
    const b=document.createElement('button');b.type='button';b.className='btn secondary small';b.style.cssText='display:block;margin:6px 0';b.dataset.file=file;b.textContent=file;b.addEventListener('click',()=>switchFile(file));el('lab-files').append(b);
    if(isEntry(file)){const o=document.createElement('option');o.value=file;o.textContent=file;entrySelect.append(o);}
  }
  if(!Object.hasOwn(files,draft.entry)||!isEntry(draft.entry))draft.entry=Object.keys(files).find(isEntry);
  entrySelect.value=draft.entry;filename='';switchFile(name||draft.entry);el('lab-add').disabled=Object.keys(files).length>=20;el('lab-delete').disabled=Object.keys(files).length===1;
}
function load(){
  const selected=assigned.find(a=>String(a.id)===assignment.value);
  current=selected?catalog.find(x=>x.number===selected.number):catalog[0];
  activeKey=selected?`assignment:${selected.id}`:'practice';
  draft=drafts.get(activeKey)||{files:{...current.files},entry:Object.keys(current.files).find(isEntry)};drafts.set(activeKey,draft);files=draft.files;filename='';refresh(draft.entry);status('Ready');
  if(el('lab-output'))el('lab-output').textContent='Run your project to see the output.';
  if(el('lab-preview'))el('lab-preview').srcdoc='';
}
function askName(old){
  const suggested=old||(section==='sql'?'new.sql':section==='web'?'script.js':'new.js');
  const value=prompt(old?'Rename file':'New filename',suggested);if(value===null)return null;
  const name=value.trim();if(name===old)return null;
  if(name.length>80||! /^[A-Za-z0-9_][A-Za-z0-9_.-]*\.[A-Za-z0-9]+$/.test(name)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(name.split('.')[0])||!extensions[section].includes(ext(name))){alert('Use a filename with letters, numbers, dots, underscores or hyphens. Allowed extensions: '+extensions[section].join(', '));return null;}
  if(Object.keys(files).some(x=>x!==old&&x.toLowerCase()===name.toLowerCase())){alert('A file with this name already exists.');return null;}
  return name;
}
el('lab-add').addEventListener('click',()=>{if(busy||Object.keys(files).length>=20)return;save();const name=askName();if(!name)return;files[name]='';refresh(name);source.focus();});
el('lab-rename').addEventListener('click',()=>{if(busy)return;save();const old=filename,name=askName(old);if(!name)return;if(isEntry(old)&&!isEntry(name)&&Object.keys(files).filter(isEntry).length===1){alert('Keep at least one valid entry file.');return;}files[name]=files[old];delete files[old];if(draft.entry===old)draft.entry=name;refresh(name);status('Renamed');});
el('lab-delete').addEventListener('click',()=>{if(busy)return;save();if(Object.keys(files).length===1||(isEntry(filename)&&Object.keys(files).filter(isEntry).length===1)){alert('Keep at least one valid entry file.');return;}if(!confirm('Delete '+filename+'?'))return;delete files[filename];refresh();status('Deleted');});
entrySelect.addEventListener('change',()=>{save();draft.entry=entrySelect.value;switchFile(draft.entry);});
assignment.addEventListener('change',()=>{save();load();});
el('lab-section').addEventListener('change',e=>{location.href=e.target.value;});
source.addEventListener('input',save);
source.addEventListener('keydown',e=>{if(e.key==='Tab'){e.preventDefault();source.setRangeText('    ',source.selectionStart,source.selectionEnd,'end');save();}});
reset.addEventListener('click',()=>{if(confirm('Reset this project to its example files?')){drafts.delete(activeKey);load();}});
function lock(value){busy=value;run.disabled=value;reset.disabled=value;source.readOnly=value;el('lab-section').disabled=value;assignment.disabled=value;entrySelect.disabled=value;el('lab-add').disabled=value||Object.keys(files).length>=20;el('lab-rename').disabled=value;el('lab-delete').disabled=value||Object.keys(files).length===1;for(const b of el('lab-files').children)b.disabled=value;}
function dataURL(mime,content){const bytes=new TextEncoder().encode(content);let raw='';for(const b of bytes)raw+=String.fromCharCode(b);return `data:${mime};base64,${btoa(raw)}`;}
function projectHTML(){
  save();if(!files[draft.entry].trim())throw Error('The entry file is empty.');
  // Parse only in inert template content; never insert student elements in the exam page.
  const template=document.createElement('template');template.innerHTML=files[draft.entry];
  const local=(value)=>{const name=(value||'').replace(/^\.\//,'');return Object.hasOwn(files,name)?name:null;};
  for(const script of template.content.querySelectorAll('script[src]')){const name=local(script.getAttribute('src'));if(name&&ext(name)==='js')script.setAttribute('src',dataURL('text/javascript',files[name]));}
  for(const link of template.content.querySelectorAll('link[rel="stylesheet"][href]')){const name=local(link.getAttribute('href'));if(name&&ext(name)==='css')link.setAttribute('href',dataURL('text/css',files[name]));}
  const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' data:; style-src 'unsafe-inline' data:; img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'">`;
  return '<!doctype html><html><head>'+policy+'</head><body>'+template.innerHTML+'</body></html>';
}
function preview(){try{el('lab-preview').srcdoc=projectHTML();status('Preview ready');}catch(e){status(e.message);}}
async function post(url,payload){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':document.querySelector('meta[name="csrf-token"]').content},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({error:'Sign in again or check the server response.'}));if(!r.ok||!d.ok)throw Error(d.error||'Request failed');return d;}
run.addEventListener('click',async()=>{if(busy)return;if(section==='web'){preview();return;}save();const id=assignment.value;const snapshot=JSON.stringify({experiment:section==='nodejs'&&!id?0:current.number,files,entry:draft.entry});const out=el('lab-output');if(!files[draft.entry].trim()||new TextEncoder().encode(snapshot).length>50000){out.textContent='Write code in the entry file and keep the project under 50 KB.';return;}lock(true);status('Queued');out.textContent='Submitting to the compiler queue…';try{const d=await post(root.dataset.runUrl,{language:section,source:snapshot,stdin:'',...(id?{practical_experiment_id:Number(id)}:{})});const start=Date.now();while(Date.now()-start<300000){await new Promise(r=>setTimeout(r,3500+Math.random()*1500));const r=await fetch(d.status_url,{cache:'no-store'});const j=await r.json();if(!r.ok||!j.ok||j.status==='failed')throw Error(j.error||'Execution failed');if(j.status==='completed'){out.textContent=j.output;status('Exit code '+j.exit_code);return;}status(j.status==='queued'?'Queued · '+(j.position||1):'Running');out.textContent=j.status==='queued'?'Waiting for the Web Lab worker…':'Executing in the isolated container…';}throw Error('The job is still waiting. Ask the administrator to check the Web Lab worker.');}catch(e){out.textContent=e.message;status('Failed');}finally{lock(false);}});
if(el('lab-download'))el('lab-download').addEventListener('click',()=>{try{const url=URL.createObjectURL(new Blob([projectHTML()],{type:'text/html'}));const a=document.createElement('a');a.href=url;a.download=draft.entry;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){status(e.message);}});
load();
})();
