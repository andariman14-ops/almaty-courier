/* Local save slots, not server authentication. Telegram ID only namespaces browser storage. */
(function(root){
'use strict';
const LEGACY='almaty_courier_ow_v1', BASE='almaty_courier_profiles_v2', CLAIM=BASE+':legacy-owner';
const clone=v=>JSON.parse(JSON.stringify(v));
const nameOf=v=>String(v??'').normalize('NFKC').trim().replace(/^@+/,'').replace(/[<>&"'\u0000-\u001f\u007f]/g,'').trim().slice(0,18);
const keyOf=v=>nameOf(v).toLowerCase();
function create({storage,accountId,legacyKey=LEGACY}={}){
 const scope=/^[0-9]{1,20}$/.test(String(accountId??''))?String(accountId):'local';
 const key=BASE+':'+scope, claimKey=legacyKey===LEGACY?CLAIM:CLAIM+':'+legacyKey;
 let memory={version:2,active:null,last:null,resume:false,profiles:[]},durable=true,stored=false,sessionOnly=false;
 function raw(k){try{return storage.getItem(k);}catch(_){durable=false;return null;}}
 function read(){
  if(!sessionOnly){try{const v=JSON.parse(raw(key)||'null');if(v?.version===2&&Array.isArray(v.profiles)){memory=v;stored=true;}}catch(_){}}
  return clone(memory);
 }
 function write(next){
  if(sessionOnly){memory=clone(next);return false;}
  try{storage.setItem(key,JSON.stringify(next));memory=clone(next);stored=true;durable=true;return true;}
  catch(_){durable=false;if(!stored){memory=clone(next);sessionOnly=true;}return false;}
 }
 function clean(saved,nick){return {...clone(saved),nick,pin:'',loggedIn:true};}
 function find(d,id){return d.profiles.find(p=>p.id===id);}
 // Preserve the old key verbatim as backup; import its latest named save once.
 const initial=read();
 if(!initial.profiles.length&&!raw(claimKey)){
  try{
   const legacy=JSON.parse(raw(legacyKey)||'null');
   if(legacy&&typeof legacy==='object'&&!Array.isArray(legacy)){
    const nick=nameOf(legacy.nick)||(legacy.deliveries>0||legacy.wallet!==5000&&Number.isFinite(legacy.wallet)?'Курьер':'');
    if(nick.length>=2){
     const id=keyOf(nick);
     initial.profiles.push({id,nick,state:clean(legacy,nick)});
     initial.last=id;initial.active=legacy.loggedIn?id:null;
     if(write(initial)){try{storage.setItem(claimKey,scope);}catch(_){}}
    }
   }
  }catch(_){}
 }
 function register(value,district,defaults){
  const nick=nameOf(value),id=keyOf(nick),d=read();
  if(nick.length<2)return {ok:false,reason:'name'};
  if(find(d,id))return {ok:false,reason:'exists'};
  const state=clean({...clone(defaults),district:district||defaults.district},nick);
  d.profiles.push({id,nick,state});d.active=id;d.last=id;d.resume=false;
  const saved=write(d);if(!saved&&!sessionOnly)return {ok:false,reason:'storage'};return {ok:true,id,state:clone(state),durable:saved};
 }
 function select(value){
  const id=keyOf(value),d=read(),p=find(d,id);
  if(!p)return {ok:false,reason:'missing'};
  d.active=id;d.last=id;d.resume=true;
  if(!write(d))return {ok:false,reason:'storage'};
  return {ok:true,id};
 }
 function save(id,state){
  if(!id)return false;
  const d=read(),p=find(d,id); if(!p)return false;
  // The record's name is authoritative. Late pagehide from a different slot
  // cannot change either this profile's identity or the selected active slot.
  p.state=clean(state,p.nick);return write(d);
 }
 function signOut(){
  const d=read();d.active=null;d.resume=false;return write(d);
 }
 function popResume(){
  const d=read(),resume=Boolean(d.resume&&find(d,d.active));
  if(resume){d.resume=false;write(d);}return resume;
 }
 function sessionStorageFor(sessionStorage,id){
  const prefix=key+':online:'+encodeURIComponent(id||'no-profile')+':';
  return {getItem:k=>{try{return sessionStorage.getItem(prefix+k);}catch(_){return null;}},
    setItem:(k,v)=>{try{sessionStorage.setItem(prefix+k,v);}catch(_){}},
    removeItem:k=>{try{sessionStorage.removeItem(prefix+k);}catch(_){}}};
 }
 return {register,select,save,signOut,popResume,sessionStorageFor,
  get active(){const d=read();return find(d,d.active)?.id||null;},
  get last(){const d=read();return find(d,d.last)?.nick||'';},
  list(){return read().profiles.map(({id,nick})=>({id,nick}));},
  load(id){const p=find(read(),id);return p?clone(p.state):null;},
  get durable(){return durable;},get sessionOnly(){return sessionOnly;},nameOf};
}
root.CourierProfiles={create};
})(window);
