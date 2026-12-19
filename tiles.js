export const modelPath = p => typeof p === 'string' && /^(?:models\/)?[a-z0-9][a-z0-9-]*\.glb$/i.test(p);
export const posterPath = p => typeof p === 'string' && /^(?:models\/)?[a-z0-9][a-z0-9-]*\.(?:png|jpe?g|webp)$/i.test(p);
export function readCatalog(data) {
  if (!Array.isArray(data)) throw Error('Каталог повреждён.');
  const ids = new Set();
  for (const x of data) {
    if (!x || typeof x.id !== 'string' || ids.has(x.id) || typeof x.name !== 'string' || !x.name.trim() ||
        !modelPath(x.model) || (x.poster != null && !posterPath(x.poster))) throw Error('Каталог повреждён.');
    ids.add(x.id);
  }
  return data;
}
export function tileVisual(host, entry) {
  if (entry.poster) {
    const img = document.createElement('img');
    img.src = entry.poster; img.alt = ''; img.loading = 'lazy';
    img.addEventListener('error', () => { img.remove(); icon(host); }, {once:true});
    host.append(img);
  } else icon(host);
}
function icon(host) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg'), path = document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 32 32'); svg.setAttribute('aria-hidden','true');
  path.setAttribute('d','M16 3 28 9.5V22.5L16 29 4 22.5V9.5L16 3ZM4 9.5 16 16l12-6.5M16 16v13');
  path.setAttribute('fill','none'); path.setAttribute('stroke','currentColor'); path.setAttribute('stroke-width','1.4');
  svg.append(path); host.append(svg);
}
