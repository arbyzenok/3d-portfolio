import {tileVisual} from './tiles.js';
import {createPublisher,ApiFailure,inspectGLB,posterExtension} from './publisher.js';
const get = id => document.getElementById(id);
let editor, entries=[], busy=false;
const status = s => {get('editor-status').textContent=s;};
function explain(e) {
  if(e instanceof ApiFailure){
    if(e.status===401) return 'Ключ GitHub недействителен или просрочен. Открой редактор заново.';
    if(e.status===403||e.status===404) return 'Проверь, что у ключа есть Contents: Read and write именно для 3d-portfolio.';
    if(e.status===409||e.status===422) return 'GitHub не принял изменение. Возможно, каталог параллельно обновился. Попробуй ещё раз.';
    return 'GitHub не сохранил правку (код '+e.status+').';
  }
  if(e instanceof TypeError) return 'Не удалось связаться с GitHub. Проверь интернет и попробуй снова.';
  return e.message;
}
function draw() {
  const grid=get('grid'); grid.replaceChildren();
  for(const entry of entries){
    const card=document.createElement('div'), cover=document.createElement('div'), field=document.createElement('input');
    cover.className='tile'; tileVisual(cover,entry);
    field.className='name-input'; field.value=entry.name; field.maxLength=100;
    field.setAttribute('aria-label','Название: '+entry.name);
    field.addEventListener('keydown', e=>{if(e.key==='Enter'){e.preventDefault();field.blur();}});
    field.onchange=async()=>{
      const name=field.value.trim();
      if(!name){field.value=entry.name;status('Название не может быть пустым.');return;}
      if(name===entry.name) return;
      if(busy){field.value=entry.name;return;}
      await update(old=>{
        if(!old.some(x=>x.id===entry.id)) throw Error('Этой модели больше нет в каталоге.');
        return {catalog:old.map(x=>x.id===entry.id?{...x,name}:x)};
      },()=>{field.value=entry.name;});
    };
    card.append(cover,field); grid.append(card);
  }
  const add=document.createElement('button');add.type='button';add.className='tile plus';
  add.textContent='+';add.setAttribute('aria-label','Добавить модель');
  add.onclick=()=>{get('add').hidden=false;get('glb').click();};
  grid.append(add);
}
async function update(change, failed=()=>{}) {
  busy=true;
  const elements=[...get('tools').querySelectorAll('input,button')];elements.forEach(x=>x.disabled=true);
  status('Сохраняю на GitHub…');
  try{entries=await editor.save(change);draw();status('Сохранено. GitHub Pages обновляет публичную витрину.');return true;}
  catch(e){status(explain(e));failed();return false;}
  finally{elements.forEach(x=>x.disabled=false);busy=false;}
}
get('unlock').onsubmit=async e=>{
  e.preventDefault(); if(busy)return;
  const field=get('key'), token=field.value.trim(); field.value='';
  if(!/^github_pat_[A-Za-z0-9_]+$/.test(token)){status('Нужен ключ GitHub типа Fine-grained, начинающийся с github_pat_.');return;}
  busy=true;status('Проверяю доступ…');
  const session=createPublisher(token);
  try{
    entries=(await session.state()).catalog;editor=session;
    get('unlock').hidden=true;get('setup').hidden=true;get('tools').hidden=false;draw();status('');
  } catch(e){status(explain(e));} finally{busy=false;}
};
get('glb').onchange=()=>{
  const f=get('glb').files[0];
  if(f&&!get('new-name').value.trim())get('new-name').value=f.name.replace(/\.glb$/i,'').replace(/[_-]+/g,' ').slice(0,100);
};
get('cancel').onclick=()=>{get('add').reset();get('add').hidden=true;};
get('add').onsubmit=async e=>{
  e.preventDefault(); if(busy||!editor)return;
  const file=get('glb').files[0], poster=get('poster').files[0], name=get('new-name').value.trim();
  if(!name){status('Введи название.');return;}
  const ok=await update(async old=>{
    await inspectGLB(file);
    const extension=await posterExtension(poster), id=crypto.randomUUID();
    const model='models/'+id+'.glb', cover=extension?'models/'+id+'.'+extension:null;
    return {catalog:[...old,{id,name,model,poster:cover}],files:[{path:model,file},...(cover?[{path:cover,file:poster}]:[])]};
  });
  if(ok){get('add').reset();get('add').hidden=true;}
};
