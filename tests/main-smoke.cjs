const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.resolve(__dirname,'..');
const THREE=require(dir+'/vendor/three.min.js');
class StubRenderer{constructor(){this.shadowMap={};this.info={render:{}}} setPixelRatio(){}setSize(){}render(){}}
class StubPMREM{fromEquirectangular(){return {texture:new THREE.Texture(),dispose(){}}}}
class StubLoader{load(url,on,progress,err){if(err)err(new Error('no GPU test asset'))}parse(data,path,on,err){if(err)err(new Error('mock GLB'))}}
THREE.WebGLRenderer=StubRenderer;THREE.PMREMGenerator=StubPMREM;THREE.GLTFLoader=StubLoader;
const context2d = new Proxy({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:40})},{get:(o,k)=>k in o?o[k]:(()=>{})});
const listeners={},els={},frames=[],errors=[],store=new Map();let reloads=0;
const makeEl=(id)=>({id,querySelector(){return makeEl('child')},querySelectorAll(){return []},focus(){},style:{},dataset:{},children:[],classList:{add(){},remove(){},toggle(){},contains(){return false}},getContext:()=>context2d,appendChild(el){this.children.push(el)},addEventListener(e,f){this['on'+e]=f},setPointerCapture(){},value:'',textContent:'',innerHTML:'',width:180,height:180});
const s={THREE,document:{body:makeEl('body'),getElementById(id){return els[id]??=makeEl(id)},querySelectorAll(){return []},createElement:makeEl},innerWidth:1000,innerHeight:700,devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame:f=>frames.push(f),addEventListener:(e,f)=>listeners[e]=f,fetch:async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(dir+'/geo/abay-dostyk.json','utf8'))}),console:{...console,error:e=>errors.push(String(e))},setTimeout:()=>0,clearTimeout,Math,URLSearchParams,location:{search:'?preview=1',href:'http://local.test/?preview=1',reload(){reloads++}},localStorage:{getItem(k){return store.get(k)??null},setItem(k,v){store.set(k,v)}},navigator:{},setInterval:()=>1,clearInterval:()=>{},atob,ArrayBuffer,Uint8Array};
s.window=s;vm.createContext(s);
vm.runInContext(fs.readFileSync(dir+'/urban-visuals.js','utf8'),s);
vm.runInContext(fs.readFileSync(dir+'/city-detail.js','utf8'),s);
for(const f of ['geo/terrain-data.js','geo-terrain.js','landmarks.js','vehicles.js','street-life.js','geo/expanded-data.js','classic-world.js','geo-online-config.js','geo-online.js','telegram-runtime.js','mvp-analytics.js','local-profiles.js'])vm.runInContext(fs.readFileSync(dir+'/'+f,'utf8'),s);
(async()=>{
 const html=fs.readFileSync(dir+'/index.html','utf8');const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length);
 // Verify the actual production URL refuses ordinary browser play, even with ?preview=1.
 vm.runInContext(scripts[0],s);
 if(!els.app?.innerHTML.includes('https://t.me/almaty_courier_3d_bot/Play')||s.onload)throw Error('public launch guard or Play link failed');
 // Use a mock Telegram client; only enable QA inspection in the VM, never in shipped source.
 const tgEvents={};
 s.Telegram={WebApp:{initData:'auth_date=123&hash=mock_test_only',initDataUnsafe:{user:{id:123,username:'VisualTest'}},viewportStableHeight:700,onEvent:(e,callback)=>tgEvents[e]=callback,ready(){},expand(){},disableVerticalSwipes(){},requestFullscreen(){}}};
 const qaScript=scripts[0].replace('if(previewMode) window.visualQA=','window.visualQA=').replace('renderer,scene,camera,player,state,cityFill','renderer,scene,camera,player,get state(){return state},cityFill');
 vm.runInContext(qaScript,s);
 s.onload();
 if(!s.visualQA)throw Error('main init failed '+errors);
 await els.playStartBtn.onclick();
 for(let t=16;t<400;t+=16)frames.shift()(t);
 if(!s.visualQA.state.loggedIn)throw Error('Telegram local profile login');
 if(s.visualQA.world.data.buildings.length<500)throw Error('missing real city');
 const q=s.visualQA;
 const assert=(x,m)=>{if(!x)throw Error(m)};
 assert(q.aiCars.length>5&&q.peds.length>=52,'real-map traffic/peds');
 const props=[...q.world.fixedProps,...q.world.streets.propFootprints];
 for(const p of props)assert(q.world.safeFootprint([p.x,p.z],p.radius),'road obstruction: '+JSON.stringify(p));
 for(const p of [...q.ATMS,...q.STO_SPOTS,...q.SERGEK_CAMS])assert(p.propScale>0&&q.world.safeFootprint([p.x,p.z],p.propRadius),'missing or obstructing fixture: '+p.name);
 for(const p of q.barriers)assert(q.world.farFromRoad([p.x,p.z],p.radius),'barrier obstructs road');
 const near=q.peds.filter(p=>Math.hypot(p.x-q.player.x,p.z-q.player.z)<125).length;
 assert(near>=18,'too few pedestrians near spawn: '+near);
 function auditWalkers(){for(const p of q.peds){assert(q.world.walkable([p.x,p.z]),'pedestrian in road or building');const w=p.walk;for(let i=0;i<=Math.ceil(w.l/.5);i++){const t=i/Math.ceil(w.l/.5);assert(q.world.walkable([w.a[0]+(w.b[0]-w.a[0])*t,w.a[1]+(w.b[1]-w.a[1])*t]),'walking path crosses road/building');}}}
 auditWalkers();

 for(const p of [...q.PICKUPS,...q.DROPOFFS,...q.ATMS,...q.STO_SPOTS])assert(q.world.clearAt([p.x,p.z]),'blocked gameplay target: '+p.name);
 let t=400;const run=(n)=>{for(let i=0;i<n;i++){t+=16;frames.shift()(t);}};
 const init={...q.player};
 q.keys.gas=true;tgEvents.deactivated();assert(!q.keys.gas,'background release');const paused={...q.player};run(8);assert(q.player.x===paused.x&&q.player.z===paused.z,'background simulation must pause');tgEvents.activated();
 q.keys.gas=true;run(45);q.keys.gas=false;assert(Math.hypot(q.player.x-init.x,q.player.z-init.z)>.2,'gas movement');
 q.keys.brake=true;run(35);q.keys.brake=false;assert(Math.abs(q.player.speed)<5,'brake');auditWalkers();
 q.toggleMount();assert(!q.onBike,'dismount');q.toggleMount();assert(q.onBike,'mount');
 const ord=q.availableOrders().find(o=>!o.d.barrier&&!o.d.indoor);
 if(ord){const before=q.state.deliveries;q.acceptOrder(ord);q.player.x=ord.p.x;q.player.z=ord.p.z;q.handleAction();assert(q.activeOrder.stage==='deliver','pickup');q.player.x=ord.d.x;q.player.z=ord.d.z;q.handleAction();assert(q.state.deliveries===before+1,'delivery payout');}
 else throw Error('no street order');
 for(const tab of ['orders','garage','business','story','quests','bank','atms','chat','top','life','profile'])q.openPhone(tab);
 // Exercise actual menu handlers across simulated fresh documents.
 const firstName=q.state.nick,firstWallet=q.state.wallet,firstDeliveries=q.state.deliveries,firstXp=q.state.xp;
 q.state.bank=2000;q.state.ownedVehicles.push('sport_moto');
 els.logoutCourierBtn.onclick();assert(reloads===1,'logout must reset runtime');
 function freshDocument(){for(const k of Object.keys(els))delete els[k];frames.length=0;vm.runInContext(qaScript,s);s.onload();return s.visualQA;}
 const empty=freshDocument();assert(!empty.state.loggedIn&&empty.state.wallet===5000&&empty.state.deliveries===0,'sign-out should not expose prior state');
 els.tabNewCourier.onclick();els.regNick.value='SecondCourier';await els.playStartBtn.onclick();
 assert(empty.state.nick==='SecondCourier'&&empty.state.wallet===5000&&empty.state.bank===0&&empty.state.xp===0&&empty.state.deliveries===0&&!empty.state.ownedVehicles.includes('sport_moto'),'new profile inherited previous data');
 // This new save is independent, even after a second switch and reload.
 empty.state.wallet=7777;els.logoutCourierBtn.onclick();assert(reloads===2,'second logout');
 const selector=freshDocument();els.tabLoginCourier.onclick();els.regNick.value=firstName;await els.playStartBtn.onclick();assert(reloads===3,'existing profile must reload');
 const original=freshDocument();
 assert(original.state.nick===firstName&&original.state.wallet===firstWallet&&original.state.deliveries===firstDeliveries&&original.state.xp===firstXp&&original.state.bank===2000&&original.state.ownedVehicles.includes('sport_moto'),'first save failed to restore');
 assert(original.mode==='play','selected profile did not resume');
 assert(!errors.length,'browser JS errors');
 console.log(JSON.stringify({buildings:q.world.data.buildings.length,roads:q.world.segs.length,traffic:q.aiCars.length,pedestrians:q.peds.length,nearSpawn:near,roadsideFixtures:props.length,trafficSignals:q.world.streets.signals.length,verified:['Telegram Play link','public launch guard','Telegram profile','separate profile wallets/XP/bank/vehicles, restored old save after switching','background suspension','gas','brake','mount','dismount','order pickup','delivery payout','11 phone tabs','reachable targets','roadside fixtures','pedestrian paths'],mainSceneChildren:q.scene.children.length,errors}));
})().catch(e=>{console.error(e);process.exitCode=1});