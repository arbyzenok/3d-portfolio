import {readCatalog} from './tiles.js';
const get = id => document.getElementById(id);
const dialog = get('viewer'), view = get('view');
let launcher;
get('close').onclick = () => dialog.close();
dialog.addEventListener('click', e => { if(e.target === dialog) {const r=dialog.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();} });
dialog.addEventListener('close', () => {view.replaceChildren();launcher?.focus();});
function makeFrame(entry, thumbnail=false) {
  const iframe=document.createElement('iframe');
  iframe.title='3D: '+entry.name;
  iframe.setAttribute('sandbox','allow-scripts');
  const params=new URLSearchParams({v:'glb-cards',model:entry.model,name:entry.name});
  if(thumbnail){
    params.set('still','1');
    iframe.loading='lazy';
    iframe.tabIndex=-1;
    iframe.setAttribute('aria-hidden','true');
  }
  iframe.src='./preview.html?'+params;
  return iframe;
}
function open(entry,button) {
  launcher=button; get('name').textContent=entry.name;
  dialog.setAttribute('aria-label',entry.name);
  view.replaceChildren(makeFrame(entry)); dialog.showModal();
}
try {
  const response = await fetch('./catalog.json',{cache:'no-cache'});
  if(!response.ok) throw Error();
  for(const entry of readCatalog(await response.json())) {
    const card=document.createElement('div'), button=document.createElement('button');
    card.className='tile still';
    button.className='hit'; button.type='button'; button.title=entry.name;
    button.setAttribute('aria-label',entry.name);
    card.append(makeFrame(entry,true),button); button.onclick=()=>open(entry,button); get('grid').append(card);
  }
} catch { get('status').textContent='Не удалось загрузить галерею.'; }
