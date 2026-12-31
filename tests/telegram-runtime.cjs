const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const script=fs.readFileSync(path.join(__dirname,'../telegram-runtime.js'),'utf8');
function setup(tg){
  const css={}, events={}, calls=[], classes=[];
  const screen={innerHeight:720,Telegram:tg?{WebApp:tg}:undefined, document:{documentElement:{style:{setProperty:(k,v)=>css[k]=v},classList:{add:c=>classes.push(c)}}}};
  if(tg){
    tg.onEvent=(e,f)=>events[e]=f;
    for(const method of ['ready','expand','disableVerticalSwipes','requestFullscreen','enableClosingConfirmation','setHeaderColor','setBackgroundColor','setBottomBarColor'])tg[method]=(...a)=>calls.push([method,...a]);
  }
  const context={window:screen,URLSearchParams};vm.runInNewContext(script,context);
  return {factory:screen.CourierTelegram,css,events,calls,classes};
}
const plain=setup({initData:'',initDataUnsafe:{user:{id:123}}});
const p=plain.factory.create();
assert.equal(p.isTelegram,false);
const gate={innerHTML:''};p.showRequired(gate);assert.match(gate.innerHTML,/Telegram Mini App/);assert.doesNotMatch(gate.innerHTML,/href=/);
const b=plain.factory.create({botUsername:'test_courier_bot'});b.showRequired(gate);assert.match(gate.innerHTML,/https:\/\/t.me\/test_courier_bot\?startapp/);
const tg={initData:'auth_date=123&hash=unverified_test_only',initDataUnsafe:{user:{id:123,username:'test'}},viewportStableHeight:690,safeAreaInset:{top:24,bottom:15},contentSafeAreaInset:{top:48,bottom:4}};
const env=setup(tg),a=env.factory.create();
assert.equal(a.isTelegram,true);
let inactive=0,active=0,resize=0;
a.init({onResize:()=>resize++,onInactive:()=>inactive++,onActive:()=>active++});a.ready();a.enter();a.enter();
assert.equal(env.css['--courier-height'],'690px');assert.equal(env.css['--courier-inset-top'],'72px');assert.equal(env.css['--courier-inset-bottom'],'19px');
assert.equal(env.calls.filter(c=>c[0]==='requestFullscreen').length,1);assert.ok(env.calls.some(c=>c[0]==='ready'));
env.events.deactivated();assert.equal(a.active,false);assert.equal(inactive,1);
tg.viewportStableHeight=610;env.events.viewportChanged({isStateStable:false});assert.equal(env.css['--courier-height'],'690px');
env.events.viewportChanged({isStateStable:true});assert.equal(env.css['--courier-height'],'610px');assert.equal(resize,1);
env.events.activated();assert.equal(a.active,true);assert.equal(active,1);
console.log('Telegram runtime: launch UX, stable viewport, safe insets, fullscreen, lifecycle passed (mock SDK; not a live Telegram authentication test).');
