const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const source=fs.readFileSync(require('path').join(__dirname,'../mvp-analytics.js'),'utf8');
(async()=>{
 const rows=[], store=new Map();
 const host={crypto:{randomUUID:crypto.randomUUID},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},fetch:async(url,opts)=>{assert(url.endsWith('/rest/v1/courier_mvp_events'));assert.equal(opts.headers.Prefer,'return=minimal');rows.push(JSON.parse(opts.body));return {ok:true};}};
 vm.runInNewContext(source,{window:host,URLSearchParams,Promise});
 const create=()=>host.CourierMVP.create({config:{url:'https://test.invalid',key:'public'},tg:{platform:'android',initDataUnsafe:{start_param:'threads_ru',user:{id:123,first_name:'secret',username:'secret'}}}});
 const a=create();a.track('open');a.track('open');a.track('loaded');a.track('play');a.track('order_start');a.track('pickup');a.track('order_complete');a.track('not_allowed');
 for(let i=0;i<120;i++)a.tick(.25,true);
 for(let i=0;i<480;i++)a.tick(.25,false);
 await new Promise(r=>setImmediate(r));
 assert.deepEqual(rows.map(r=>r.event),['open','loaded','play','order_start','pickup','order_complete','active_15','active_30']);
 assert(rows.every(r=>r.source==='threads_ru'&&r.platform==='android'&&r.version==='9.22'));
 assert(!JSON.stringify(rows).includes('secret'));assert.equal(new Set(rows.map(r=>r.session_id)).size,1);
 const b=create();b.track('open');await new Promise(r=>setImmediate(r));assert.equal(rows.at(-1).device_id,rows[0].device_id);assert.notEqual(rows.at(-1).session_id,rows[0].session_id);
 b.toggle();b.track('loaded');const c=create();assert(!c.enabled);c.track('open');await new Promise(r=>setImmediate(r));assert.equal(rows.length,9);
 console.log('MVP analytics: event deduplication, tagged sources, no personal fields, same-device retention, active time, opt-out passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
