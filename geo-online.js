/* ALMATY COURIER v9.17. Supabase Auth + isolated RLS-protected browser online beta.
   No service-role key, no automatic migration of legacy PIN accounts, no real-money transactions. */
(function(root){
'use strict';
const SESSION='almaty.courier.cloud.session.v17';
const safeNum=(n,max)=>Math.min(max,Math.max(0,Math.floor(Number(n)||0)));
const validSave=p=>p&&typeof p==='object'&&!Array.isArray(p)&&p.career&&typeof p.career==='object'&&Number.isFinite(p.credits)&&Number.isFinite(p.deliveries)&&Number.isFinite(p.races)&&JSON.stringify(p).length<60000;
function create(config,{fetcher=root.fetch.bind(root),storage}={}){
 if(!storage){try{storage=root.sessionStorage;}catch(_){storage={getItem:()=>null,setItem(){},removeItem(){}};}}
 let session=null;try{const s=JSON.parse(storage.getItem(SESSION)||'null');if(s?.access_token&&s?.refresh_token&&s?.user?.id)session=s;}catch(_){}
 const base=config.url.replace(/\/$/,'');
 function store(s){session=s;try{s?storage.setItem(SESSION,JSON.stringify(s)):storage.removeItem(SESSION);}catch(_){}}
 async function request(path,opt={},token=null){const headers={'apikey':config.key,'Content-Type':'application/json',...opt.headers};if(token)headers.Authorization='Bearer '+token;
  const res=await fetcher(base+path,{method:opt.method||'GET',headers,...(opt.body!==undefined?{body:JSON.stringify(opt.body)}:{})});const data=await res.json().catch(()=>null);
  if(!res.ok){const e=new Error(data?.msg||data?.message||data?.error_description||data?.error||('HTTP '+res.status));e.status=res.status;e.code=data?.code||data?.error_code;throw e;}return data;}
 function normalize(data){const a=data?.session||data;if(!a?.access_token||!a?.refresh_token||!a?.user?.id)return null;return {access_token:a.access_token,refresh_token:a.refresh_token,expires_at:a.expires_at||Math.floor(Date.now()/1000)+(a.expires_in||3600),user:{id:a.user.id}};}
 async function authenticate(email,password,signup=false){const data=await request(signup?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});const s=normalize(data);if(s)store(s);return {confirmed:!!s};}
 let refreshing=null;async function refresh(){if(!session)throw Error('Войдите в аккаунт');
  if(session.expires_at>Math.floor(Date.now()/1000)+60)return session;
  if(!refreshing)refreshing=(async()=>{try{const s=normalize(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}));if(!s)throw Error('Сессия истекла');store(s);return s;}catch(e){if(e.status===400||e.status===401)store(null);throw e;}finally{refreshing=null;}})();
  return refreshing;
 }
 async function rest(path,opt={}){const s=await refresh();try{return await request('/rest/v1/'+path,opt,s.access_token);}catch(e){if(e.status===401){store(null);throw Error('Сессия истекла. Войдите заново.');}throw e;}}
 async function logout(){const s=session;store(null);if(s)try{await request('/auth/v1/logout',{method:'POST'},s.access_token);}catch(_){}}
 const own=()=>session?.user?.id, q=()=>encodeURIComponent(own());
 async function getSave(){const a=await rest('courier_v17_saves?user_id=eq.'+q()+'&select=payload,revision,updated_at');return a?.[0]||null;}
 async function upload(payload,expected){if(!validSave(payload))throw Error('Локальное сохранение не соответствует формату');
  let rows;try{rows=expected===null?await rest('courier_v17_saves?select=revision,updated_at',{method:'POST',headers:{Prefer:'return=representation'},body:{user_id:own(),payload}}):await rest('courier_v17_saves?user_id=eq.'+q()+'&revision=eq.'+encodeURIComponent(expected)+'&select=revision,updated_at',{method:'PATCH',headers:{Prefer:'return=representation'},body:{payload}});}catch(e){if(e.status===409)throw Error('В облаке появилось другое сохранение. Обновите список и проверьте его.');throw e;}
  if(!rows?.length)throw Error('Облачное сохранение изменилось. Обновите и проверьте его перед записью.');return rows[0];
 }
 async function publishProfile(nickname,profile,level){nickname=String(nickname).trim();if(nickname.length<2||nickname.length>24)throw Error('Псевдоним должен содержать 2–24 символа.');
  const body={nickname,deliveries:safeNum(profile.deliveries,1000000),races:safeNum(profile.races,1000000),level:Math.max(1,safeNum(level,30))};
  const existing=await rest('courier_v17_profiles?user_id=eq.'+q()+'&select=nickname');if(existing?.length)return rest('courier_v17_profiles?user_id=eq.'+q(),{method:'PATCH',headers:{Prefer:'return=representation'},body});
  return rest('courier_v17_profiles',{method:'POST',headers:{Prefer:'return=representation'},body:{user_id:own(),...body}});
 }
 async function myProfile(){const rows=await rest('courier_v17_profiles?user_id=eq.'+q()+'&select=nickname');return rows?.[0]||null;}
 async function ranks(){return rest('courier_v17_profiles?select=nickname,deliveries,races,level&order=deliveries.desc,races.desc,level.desc,user_id.asc&limit=50');}
 async function messages(){return rest('courier_v17_chat?select=id,message,created_at,courier_v17_profiles(nickname)&order=id.desc&limit=40');}
 async function send(message){message=String(message).trim();if(!message||message.length>240)throw Error('Сообщение должно содержать 1–240 символов.');return rest('courier_v17_chat',{method:'POST',headers:{Prefer:'return=minimal'},body:{user_id:own(),message}});}
 return {authenticate,logout,getSave,upload,publishProfile,myProfile,ranks,messages,send,get authenticated(){return !!session;},validSave};
}
root.AlmatyOnline={create,validSave};
})(window);
