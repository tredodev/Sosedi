/* Демо-рантайм прототипа: та же база, что на claude.ai, но в браузере.
   Данные хранятся в localStorage этого браузера; кнопка «Сбросить демо» возвращает исходные. */
(()=>{
const AUD=window.__protoAud||'all';const SFX=AUD==='all'?'':'-'+AUD;
const KEY='sosedi-proto-db-v1'+SFX,RKEY='sosedi-proto-role'+SFX;
const ROLESETS={resident:['resident','tenant','neighbor','newbie'],ksk:['osi','acc','staff'],all:['resident','tenant','neighbor','staff','osi','acc','newbie','admin']};
window.__protoKeys={KEY,RKEY,SFX,AUD,roles:ROLESETS[AUD]||ROLESETS.all};
const ROLES={resident:'u_res',tenant:'u_ten',neighbor:'u_nb',staff:'u_staff',osi:'u_osi',acc:'u_acc',newbie:'u_new',admin:'u_admin'};
const allowed=ROLESETS[AUD]||ROLESETS.all;
const role=(()=>{let r;try{r=localStorage.getItem(RKEY)}catch(e){}return allowed.includes(r)?r:allowed[0]})();
if(['osi','acc'].includes(role)&&!/^#(osi|admin)/.test(location.hash)&&AUD==='ksk'){try{history.replaceState(null,'','#osi')}catch(e){}}
window.__protoRole=role;window.__protoRoles=ROLES;
let store=new Map();
try{const raw=localStorage.getItem(KEY);if(raw)store=new Map(JSON.parse(raw))}catch(e){}
window.__protoStore=store;
let saveT=null;const persist=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify([...store]))}catch(e){console.warn('Демо-данные не сохранены',e)}},120)};
window.__protoPersist=persist;
const listeners=new Set();const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const parent=p=>p.split('/').slice(0,-1).join('/');
const notify=()=>{persist();setTimeout(()=>listeners.forEach(l=>{try{l()}catch(e){console.error(e)}}),0)};
const snap=path=>{const d=store.get(path);return{id:path.split('/').pop(),exists:!!d,data:()=>clone(d)}};
const docRef=path=>({id:path.split('/').pop(),path,get:async()=>snap(path),
  set:async d=>{store.set(path,clone(d));notify()},
  update:async d=>{if(!store.has(path))throw Object.assign(new Error('not found'),{code:'not_found'});store.set(path,{...store.get(path),...clone(d)});notify()},
  delete:async()=>{store.delete(path);notify()},acquire:async()=>({acquired:true}),
  onSnapshot:(n)=>{const l=()=>n(snap(path));listeners.add(l);setTimeout(l,0);return()=>listeners.delete(l)}});
const colRef=(path,q={})=>{const run=()=>{let docs=[...store.keys()].filter(k=>parent(k)===path).map(snap);
    if(q.order){const [f,dir]=q.order;docs.sort((a,b)=>((a.data()[f]??0)>(b.data()[f]??0)?1:-1)*(dir==='desc'?-1:1))}if(q.limit)docs=docs.slice(0,q.limit);return{docs,size:docs.length,empty:!docs.length}};
  return{path,add:async d=>{const r=docRef(path+'/p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));await r.set(d);return r},
    orderBy:(f,dir)=>colRef(path,{...q,order:[f,dir||'asc']}),limit:n=>colRef(path,{...q,limit:n}),where:()=>colRef(path,q),
    get:async()=>run(),onSnapshot:(n)=>{const l=()=>n(run());listeners.add(l);setTimeout(l,0);return()=>listeners.delete(l)}}};
const uid=ROLES[role]||'u_res';
const db={doc:docRef,collection:colRef};
const user={id:async()=>uid,canEdit:async()=>role==='admin',isOwner:async()=>role==='admin',can:async()=>true};
const toDataURL=b=>new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(b)});
const assets={upload:async b=>{const id='a'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);store.set('_assets/'+id,{url:await toDataURL(b)});notify();return{id}}};
window.__protoBlob=id=>store.get('_assets/'+id)?.url||'';
const downloads={save:async r=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([r.data],{type:'text/plain;charset=utf-8'}));a.download=r.filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);return'saved'}};
const sample=async(input,o)=>{if(o&&o.images)return{text:'{"title":"Детский велосипед","text":"Синий, колёса целые, есть звонок.","price":15000}'};
  const t='В демо-режиме пересказ не подключён: на claude.ai здесь будет краткая сводка сообщений.';o?.onText?.({text:t});return{text:t}};
sample.limits=async()=>({maxInputBytes:262144,images:{maxCount:5,maxBytes:20000000,mediaTypes:['image/jpeg','image/png']}});
window.__protoClaude={use:async n=>({db,user,assets,downloads,sample}[n]||null)};
})();
