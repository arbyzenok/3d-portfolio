import {readCatalog,tileVisual} from './tiles.js';
const get = id => document.getElementById(id);
const dialog = get('viewer'), view = get('view');
let launcher;
get('close').onclick = () => dialog.close();
dialog.addEventListener('click', e => { if(e.target === dialog) {const r=dialog.getBoundingClientRect(); if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close();} });
dialog.addEventListener('close', () => {view.replaceChildren();launcher?.focus();});
function open(entry,button) {
  launcher=button; get('name').textContent=entry.name;
  dialog.setAttribute('aria-label',entry.name);
  const viewer=document.createElement('iframe');
  viewer.title='3D: '+entry.name; viewer.setAttribute('sandbox','allow-scripts');
  const params=new URLSearchParams({model:entry.model,name:entry.name});
  if(entry.poster) params.set('poster',entry.poster);
  viewer.src='./preview.html?'+params;
  view.replaceChildren(viewer); dialog.showModal();
}
try {
  const response = await fetch('./catalog.json',{cache:'no-cache'});
  if(!response.ok) throw Error();
  for(const entry of readCatalog(await response.json())) {
    const button=document.createElement('button');
    button.className='tile'; button.type='button'; button.title=entry.name;
    button.setAttribute('aria-label',entry.name);
    tileVisual(button,entry); button.onclick=()=>open(entry,button); get('grid').append(button);
  }
} catch { get('status').textContent='Не удалось загрузить галерею.'; }
