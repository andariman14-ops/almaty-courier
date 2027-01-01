/* Low-volume anonymous MVP analytics, never identity, payment, or anti-cheat data. */
(function(root){
'use strict';
const DEVICE='courier.mvp.device.v1', OPT='courier.mvp.optout.v1';
const events=new Set(['open','loaded','play','order_start','pickup','order_complete','webgl_error','context_lost','runtime_error','active_15','active_30','active_60','active_120','active_300','active_600','active_900']);
const sources=new Set(['threads_ru','threads_kk','tiktok','instagram','telegram','youtube','blogger','qa']);
const platforms=new Set(['android','android_x','ios','tdesktop','macos','web','weba','webk','webcatalog']);
const thresholds=[15,30,60,120,300,600,900];
const uuidRE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function create({config,tg,host=root,version='9.22'}){
 const nop={track(){},tick(){},toggle(){},get enabled(){return false;}};
 try{
 if(!tg||!config?.url||!config?.key||typeof host.crypto?.randomUUID!=='function'||typeof host.fetch!=='function')return nop;
 const storage=host.localStorage;
 let enabled=true, device;
 try{enabled=storage.getItem(OPT)!=='1';device=storage.getItem(DEVICE);}catch(_){}
 if(!uuidRE.test(device||'')){device=host.crypto.randomUUID();try{storage.setItem(DEVICE,device);}catch(_){}}
 const session=host.crypto.randomUUID();
 const param=String(tg.initDataUnsafe?.start_param||new URLSearchParams(tg.initData||'').get('start_param')||'');
 const source=param?(sources.has(param)?param:'other'):'direct';
 const platform=platforms.has(tg.platform)?tg.platform:'unknown';
 const base=config.url.replace(/\/$/,'')+'/rest/v1/courier_mvp_events';
 const sent=new Set();let seconds=0,started=false;
 function track(event){
  if(!enabled||!events.has(event)||sent.has(event))return;
  sent.add(event);
  const payload={session_id:session,device_id:device,event,source,platform,version};
  const submit=()=>host.fetch(base,{method:'POST',headers:{apikey:config.key,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify(payload),keepalive:true});
  // Never retry each animation frame on a failing connection. One request per event/session.
  Promise.resolve().then(submit).catch(()=>{});
  if(event==='play'||event==='order_start')started=true;
 }
 function tick(dt,active){if(!started||!enabled||!active)return;seconds+=Math.min(.25,Math.max(0,Number(dt)||0));for(const n of thresholds){if(seconds>=n)track('active_'+n);}}
 function toggle(){enabled=!enabled;try{storage.setItem(OPT,enabled?'0':'1');}catch(_){}if(enabled)track('open');}
 return {track,tick,toggle,get enabled(){return enabled;}};
 }catch(_){return nop;}
}
root.CourierMVP={create};
})(window);
