const {chromium}=require('playwright');
const fs=require('fs'),http=require('http'),path=require('path');
const root=process.cwd(),out=path.join(root,'gameplay-frames');
fs.mkdirSync(out,{recursive:true});
const mime={'.js':'application/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.glb':'model/gltf-binary','.css':'text/css','.webp':'image/webp'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1'),rel=decodeURIComponent(u.pathname).replace(/^\//,'')||'index.html',f=path.resolve(root,rel);
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');
 if(rel==='index.html'){
  // Local capture-only QA inspection, no production code changes.
  const body=fs.readFileSync(f,'utf8').replace('if(previewMode) window.visualQA=','window.visualQA=');
  res.end(body);
 }else fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(8777,'127.0.0.1',r));
 const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 const ctx=await b.newContext({viewport:{width:480,height:960},deviceScaleFactor:1,hasTouch:true,isMobile:true});
 const page=await ctx.newPage();
 page.on('pageerror',e=>console.log('ERR',String(e)));
 await page.route('**/*',async r=>{
  const url=r.request().url();
  if(url.includes('telegram.org/js/telegram-web-app.js'))return r.fulfill({contentType:'application/javascript',body:''});
  if(url.startsWith('http://127.0.0.1:8777/')||url.startsWith('data:')||url.startsWith('blob:'))return r.continue();
  return r.abort();
 });
 await page.addInitScript(()=>{
  window.Telegram={WebApp:{initData:'auth_date=123&hash=local_capture_only',initDataUnsafe:{user:{id:777,username:'CourierDemo',first_name:'Courier'}},platform:'android',viewportStableHeight:960,viewportHeight:960,onEvent(){},offEvent(){},ready(){},expand(){},disableVerticalSwipes(){},requestFullscreen(){},enableClosingConfirmation(){},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};
  const orig=window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame=f=>{if(f.name==='loop'){window.__raf=f;return 1;}return orig(f)};
  window.__clock=0;
  window.__step=(n=1,ms=1000/24)=>{
   const f=window.__raf,q=window.visualQA;if(!f||!q)return;
   if(!window.__clock)window.__clock=performance.now();
   const ren=q.renderer,render=ren.render;
   try{for(let i=0;i<n;i++){ren.render=i<n-1?()=>{}:render;window.__clock+=ms;f(window.__clock)}}finally{ren.render=render}
  };
 });
 await page.goto('http://127.0.0.1:8777/',{waitUntil:'load',timeout:90000});
 await page.waitForFunction('!!window.visualQA && !!window.__raf',{},{timeout:90000});
 console.log('READY',await page.evaluate(()=>({webgl:!!document.createElement('canvas').getContext('webgl2'),release:document.title,player:visualQA.player,renderer:visualQA.renderer.getContext().getParameter(7937)})));
 await page.locator('#playStartBtn').click();
 await page.waitForFunction("visualQA.mode==='play'",{},{timeout:15000});
 // Real game inputs and real physics, with deterministic gameplay clocks to record a smooth run even on a slow CPU.
 await page.evaluate(()=>{window.__step(6,50);});
 const fps=12;let n=0; let held={};
 async function press(key,down){if(held[key]===down)return;held[key]=down;if(down)await page.keyboard.down(key);else await page.keyboard.up(key);}
 async function release(){for(const k of Object.keys(held))await press(k,false);}
 async function frame(label){
  await page.evaluate(()=>window.__step(2,1000/24));
  await page.screenshot({path:path.join(out,`frame-${String(n++).padStart(5,'0')}.jpg`),type:'jpeg',quality:92,timeout:90000});
  if(n%24===0)console.log('FRAME',n,label,await page.locator('#speedNum').innerText());
 }
 const scenes=[];async function record(label,count,drive=null){
  const from=n;for(let j=0;j<count;j++){if(drive)await drive(j);await frame(label);}
  scenes.push({label,from,to:n});fs.writeFileSync(path.join(out,'scenes.json'),JSON.stringify({fps,scenes},null,2));
 }
 function routeFn(to){
  const q=visualQA,p=q.player,w=q.world;const start=[p.x,p.z];
  // Shortest path over the same OSM road graph the game uses; no teleport/movement substitution.
  const segs=w.segs.filter(s=>s.r.name&&s.r.kind!=='service'&&s.r.width>=5&&
    Array.from({length:5},(_,i)=>i/4).every(t=>w.clearAt([s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t])));
  const nodes=new Map(),edges=new Map();
  for(const s of segs){const a=s.a.join(','),b=s.b.join(',');for(const [k,v] of [[a,s.a],[b,s.b]]){nodes.set(k,v);if(!edges.has(k))edges.set(k,[])}
   const dist=Math.hypot(s.a[0]-s.b[0],s.a[1]-s.b[1]);edges.get(a).push([b,dist]);if(!s.r.oneway)edges.get(b).push([a,dist]);}
  const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const near=(v)=>[...nodes.keys()].sort((a,b)=>dist(nodes.get(a),v)-dist(nodes.get(b),v))[0];
  let s=near(start),g=near(to),ds=new Map([[s,0]]),pr=new Map(),pending=new Set([s]);
  while(pending.size){let k=[...pending].sort((a,b)=>ds.get(a)-ds.get(b))[0];pending.delete(k);if(k===g)break;
   for(const [v,d] of edges.get(k)||[]){const nd=ds.get(k)+d;if(nd<(ds.get(v)??Infinity)){ds.set(v,nd);pr.set(v,k);pending.add(v);}}}
  if(!ds.has(g))return [start,to];
  let route=[g];while(route[0]!==s){const prev=pr.get(route[0]);if(!prev)break;route.unshift(prev)}
  return [start,...route.map(k=>nodes.get(k)),to].filter((a,i,arr)=>i===0||dist(arr[i-1],a)>1.2);
 }
 let dest=null,route=[],lastGoal='',lastPos=null;
 const autopilot=async j=>{
  // Inputs go through original keydown/keyup handlers. Goal from the existing order and road network.
  const data=await page.evaluate(()=>{
    const q=visualQA,p=q.player,a=q.activeOrder;
    const target=a?(a.stage==='pickup'?a.p:a.d):null;
    let front=999;
    for(const c of q.aiCars){let obj=c.obj||c.mesh||c.car;if(!obj?.position)continue;let dx=obj.position.x-p.x,dz=obj.position.z-p.z;
      let f=-Math.sin(p.angle)*dx-Math.cos(p.angle)*dz,side=Math.abs(Math.cos(p.angle)*dx-Math.sin(p.angle)*dz);if(f>0&&side<2.7)front=Math.min(f,front)}
    return {x:p.x,z:p.z,a:p.angle,v:p.speed,target:target?{x:target.x,z:target.z,name:target.name,stage:a.stage}:null,front};
  });
  if(data.target){
   const d=Math.hypot(data.x-data.target.x,data.z-data.target.z);
   if(d<8.5){await release();await page.keyboard.press('e');route=[];lastGoal='';return;}
   const id=data.target.name+data.target.stage;
   if(id!==lastGoal||!route.length){lastGoal=id;dest=[data.target.x,data.target.z];route=await page.evaluate(routeFn,dest);console.log('ROUTE',id,route.length,'d',Math.round(d));}
  }
  if(!data.target&&!route.length){
   // Continue along the current named arterial for free driving.
   dest=[data.x-Math.sin(data.a)*180,data.z-Math.cos(data.a)*180];route=await page.evaluate(routeFn,dest);
  }
  if(!route.length)return;
  while(route.length>1&&Math.hypot(data.x-route[0][0],data.z-route[0][1])<5)route.shift();
  const goal=route[0];const wanted=Math.atan2(data.x-goal[0],data.z-goal[1]);const delta=Math.atan2(Math.sin(wanted-data.a),Math.cos(wanted-data.a));
  // A route behind the player can be reached with slow, physically simulated turns.
  const speed=Math.abs(delta)>.7?3.2:Math.abs(delta)>.30?6.8:Math.min(16, data.front<11?Math.max(2,(data.front-3)*.7):16);
  await press('ArrowLeft',delta>.055);await press('ArrowRight',delta<-.055);
  await press('ArrowUp',data.v<speed-.25);await press('ArrowDown',data.v>speed+1.1);
 };
 // Scene 1: actual riding from spawn, with movement immediately visible.
 await press('ArrowUp',true);
 await record('bike-driving',66,async j=>{if(j===41)await page.locator('#camBtn').click();if(j===54)await page.locator('#camBtn').click();});
 await release();
 // Scene 2: actual phone / available orders.
 await page.locator('#phoneBtn').click();
 await record('smartphone-orders',30);
 // Choose the shortest pickup with a non-indoor outside delivery if possible, exactly via the original order card.
 let idx=await page.evaluate(()=>{
  const q=visualQA,p=q.player;return q.availableOrders().map((o,i)=>({i,d:Math.hypot(o.p.x-p.x,o.p.z-p.z)+(o.d.indoor?40:0)+(o.d.barrier?25:0)+o.dist*.2})).sort((a,b)=>a.d-b.d)[0].i;
 });
 await page.locator('#phoneBody .item-row').nth(idx).click();
 route=[];lastGoal='';
 await record('delivery-driving',120,autopilot);
 await release();
 // Scene 4: actual garage and switching to a free starter taxi, using the game UI.
 await page.locator('#phoneBtn').click();
 await page.locator('.ptab[data-tab="garage"]').click();
 await record('garage',20);
 const garage=page.locator('#phoneBody .item-row').filter({hasText:'Такси Алматы 02'});
 if(await garage.count()){
  const select=garage.locator('button').first();
  if(await select.count())await select.click();
 }
 const close=page.locator('#phoneOverlay .close-btn');
 if(await close.count())await close.first().click();else await page.evaluate(()=>{ const el=document.getElementById('phoneOverlay');const b=[...el.querySelectorAll('button')].find(b=>b.textContent.includes('Закрыть')||b.textContent.includes('✕'));b?.click()});
 if(await page.evaluate(()=>visualQA.mode)==='menu'){
  console.log('MENU retained',await page.locator('#phoneOverlay').innerText().then(s=>s.slice(0,350)));
  await page.locator('#phoneOverlay').evaluate(e=>e.classList.add('hidden'));
 } 
 route=[];lastGoal='';
 await record('last-driving',72,autopilot);
 await release();
 console.log('CAPTURED',n,'frames',scenes);
 await b.close();server.close();
})().catch(e=>{ console.error(e);process.exit(1)});
