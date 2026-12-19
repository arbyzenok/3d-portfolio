import {modelPath,posterPath} from './tiles.js';
const params=new URLSearchParams(location.search), path=params.get('model'), poster=params.get('poster');
const feedback=document.getElementById('feedback'), still=params.get('still')==='1';
if(still) document.body.classList.add('still-frame');
if(!modelPath(path)||(poster&&!posterPath(poster))) {
  feedback.textContent='Некорректная ссылка на модель.';
} else try {
  await import('https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js');
  const mv=document.createElement('model-viewer');
  mv.alt=(params.get('name')||'3D-модель').slice(0,100);
  if(still){
    mv.setAttribute('interaction-prompt','none');
    mv.setAttribute('camera-orbit','35deg 70deg auto');
    mv.setAttribute('shadow-intensity','0');
  } else {
    mv.setAttribute('camera-controls','');mv.setAttribute('interaction-prompt','none');
  }
  mv.addEventListener('load',()=>{feedback.textContent='';},{once:true});
  mv.addEventListener('error',()=>{mv.remove();feedback.textContent='Не удалось открыть 3D-модель.';},{once:true});
  if(poster) mv.poster=poster;
  mv.src=path;document.body.append(mv);
} catch {
  feedback.textContent='Не удалось загрузить 3D-просмотрщик.';
}
