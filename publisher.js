import {readCatalog} from './tiles.js';
const root = 'https://api.github.com/repos/arbyzenok/3d-portfolio';
const MAX = 25_000_000;
export class ApiFailure extends Error {constructor(status){super('GitHub API: '+status);this.status=status;}}
export function createPublisher(token, send=fetch) {
  async function api(path,method='GET',body) {
    const r = await send(root+path,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},credentials:'omit',cache:'no-store',redirect:'error',...(body?{body:JSON.stringify(body)}:{})});
    if(!r.ok) throw new ApiFailure(r.status);
    return r.json();
  }
  async function state() {
    const branch = (await api('/git/ref/heads/main')).object.sha;
    const file = await api('/contents/catalog.json?ref='+encodeURIComponent(branch));
    const binary = atob(file.content.replace(/\s/g,''));
    const bytes = Uint8Array.from(binary,c=>c.charCodeAt(0));
    return {branch,catalog:readCatalog(JSON.parse(new TextDecoder().decode(bytes)))};
  }
  async function save(change) {
    const old = await state();
    const {catalog,files=[]} = await change(old.catalog);
    readCatalog(catalog);
    const base = (await api('/git/commits/'+old.branch)).tree.sha;
    const tree = [{path:'catalog.json',mode:'100644',type:'blob',content:JSON.stringify(catalog,null,2)+'\n'}];
    for(const {path,file} of files) {
      const bytes=new Uint8Array(await file.arrayBuffer()); const pieces=[];
      for(let i=0;i<bytes.length;i+=0x4000) pieces.push(String.fromCharCode(...bytes.subarray(i,i+0x4000)));
      const blob = await api('/git/blobs','POST',{encoding:'base64',content:btoa(pieces.join(''))});
      tree.push({path,mode:'100644',type:'blob',sha:blob.sha});
    }
    const next = await api('/git/trees','POST',{base_tree:base,tree});
    const commit = await api('/git/commits','POST',{message:'Update portfolio gallery',tree:next.sha,parents:[old.branch]});
    await api('/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
    return catalog;
  }
  return {state,save};
}
export async function inspectGLB(file) {
  if(!file || !/\.glb$/i.test(file.name) || file.size<24 || file.size>MAX) throw Error('Нужен файл .glb не больше 25 МБ.');
  const view=new DataView(await file.slice(0,20).arrayBuffer());
  const jsonSize=view.getUint32(12,true);
  if(view.getUint32(0,true)!==0x46546c67 || view.getUint32(4,true)!==2 || view.getUint32(8,true)!==file.size ||
    view.getUint32(16,true)!==0x4e4f534a || jsonSize<2 || jsonSize%4 || jsonSize>file.size-20 || jsonSize>5_000_000) throw Error('Файл не похож на корректный GLB 2.0.');
  let model;
  try {model=JSON.parse(await file.slice(20,20+jsonSize).text());} catch {throw Error('Не удалось прочитать GLB.');}
  if(model?.asset?.version!=='2.0' || !Array.isArray(model.meshes) || model.meshes.length===0) throw Error('В файле нет 3D-сетки.');
  const allowed = uri=> typeof uri==='string' && /^data:(?:application\/(?:octet-stream|gltf-buffer)|image\/(?:png|jpeg|webp|ktx2));base64,/i.test(uri);
  if([...(model.buffers??[]),...(model.images??[])].some(x=>x?.uri!=null&&!allowed(x.uri))) throw Error('Экспортируй GLB со встроенными текстурами и геометрией.');
}
export async function posterExtension(file) {
  if(!file) return null;
  if(file.size>5_000_000 || file.size<12) throw Error('Обложка должна быть PNG, JPG или WebP до 5 МБ.');
  const h=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if([137,80,78,71,13,10,26,10].every((v,i)=>h[i]===v)) return 'png';
  if(h[0]===255&&h[1]===216&&h[2]===255) return 'jpg';
  if(String.fromCharCode(...h.slice(0,4))==='RIFF'&&String.fromCharCode(...h.slice(8))==='WEBP') return 'webp';
  throw Error('Обложка должна быть PNG, JPG или WebP.');
}
