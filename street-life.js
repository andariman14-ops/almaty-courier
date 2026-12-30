/* ALMATY COURIER — signalized street props and animated pedestrians.
   Positions for crossings, signals and bus stops originate in local OSM data.
   Models/sign designs/traffic timings are original gameplay approximations. */
(function(root){
'use strict';
const T=THREE,V=AlmatyVisuals,D=AlmatyDetail,M=D.material;
function project(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(l*l)));return{x:a[0]+dx*t,z:a[1]+dz*t,d:Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t),dx:dx/l,dz:dz/l,l,t};}
function nearest(p,segs,minWidth=0){let v=null;for(const s of segs){if(s.r.width<minWidth)continue;let q=project(p,s.a,s.b);if(!v||q.d<v.d)v={...q,s};}return v;}
function texture(text,bg='#225887',fg='#fff',w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;let x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.font='bold '+Math.min(h*.53,w/(text.length*.58))+'px system-ui,sans-serif';x.fillText(text,w/2,h/2,w-16);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
function city(scene,data,segs,H,clearAt,farFromRoad,safeFootprint=(q,r)=>clearAt(q)&&farFromRoad(q,r+.35)){
 const r=V.rng(429),poles=[],housings=[],backs=[],stripePts=[],stripeIdx=[],white=M(0xefe9d5,{roughness:.87,side:T.DoubleSide}),metal=M(0x596063,{roughness:.7,metalness:.42}),black=M(0x24292b,{roughness:.85}),paving=M(0xa8a59d),bench=M(0x927352,{roughness:.92}),glass=M(0x91b7c9,{roughness:.25,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false}),blue=M(0x2872aa),roof=M(0x697d88,{metalness:.4,roughness:.6});
 const signalMats=[M(0x481b18,{emissive:0xff2a15,emissiveIntensity:0}),M(0x4e431a,{emissive:0xffb124,emissiveIntensity:0}),M(0x174b29,{emissive:0x34ff66,emissiveIntensity:0})];
 const signalObjs=[],signals=[],crossings=[],stops=[],benches=[],shelterLegs=[],shelterRoofs=[],glassPanels=[],bins=[],signs=[],propFootprints=[];
 const quad=(x,z,dx,dz,along,across,y=.229)=>{let nx=-dz,nz=dx,k=stripePts.length/3;for(const [u,v] of [[-along/2,-across/2],[-along/2,across/2],[along/2,-across/2],[along/2,across/2]]){let px=x+dx*u+nx*v,pz=z+dz*u+nz*v;stripePts.push(px,H(px,pz)+y,pz);}stripeIdx.push(k,k+2,k+1,k+1,k+2,k+3);};
 function register(x,z,radius,kind){if(!safeFootprint([x,z],radius))return false;propFootprints.push({x,z,radius,kind});return true;}
 function roadside(q,side,radius,kind,preferred=1.1){const {x,z,dx,dz,s}=q,nx=-dz,nz=dx,w=s.r.width;for(const shift of [0,-2.5,2.5,-5,5,-8,8,-12,12])for(const extra of [preferred,preferred+1.2,preferred+2.8]){const off=w*.5+Math.max(radius+.5,extra),px=x+dx*shift+nx*side*off,pz=z+dz*shift+nz*side*off;if(propFootprints.some(v=>Math.hypot(v.x-px,v.z-pz)<v.radius+radius+.25))continue;if(register(px,pz,radius,kind))return [px,pz];}return null;}
 function poleAt(x,z,y=3){poles.push([x,H(x,z)+y/2,z,.07,y,.07]);}
 function box(x,y,z,a,b,c,m,angle=0){let o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.rotation.y=angle;scene.add(o);return o;}
 function sign(x,z,h,txt,angle,w=1.7,hh=.37){const mat=new T.MeshBasicMaterial({map:texture(txt),side:T.FrontSide}),g=new T.PlaneGeometry(w,hh);for(const side of [-1,1]){let q=new T.Mesh(g,mat);q.position.set(x+Math.sin(angle)*side*.012,H(x,z)+h,z+Math.cos(angle)*side*.012);q.rotation.y=angle+(side<0?Math.PI:0);scene.add(q);signs.push(q);}}
 for(const o of data.streetObjects||[]){
  const p=o.pos,q=nearest(p,segs,4);if(!q||q.d>18)continue;const {x,z,dx,dz,s}=q,nx=-dz,nz=dx,ry=Math.atan2(dx,dz),w=s.r.width;
  if(o.kind==='crossing'&&q.d<Math.max(4,w*.65)&&!crossings.some(c=>Math.hypot(c.x-x,c.z-z)<5)){
   crossings.push({x,z,signal:o.signal,dx,dz,width:w});
   // White bars oriented in driving direction, distributed across the road.
   for(let v=-w/2+.45;v<w/2-.20;v+=1.08)quad(x+nx*v,z+nz*v,dx,dz,3.2,.51,.245);
   if(o.signal){for(const d of [-1,1])quad(x+dx*d*3.2,z+dz*d*3.2,dx,dz,.20,w*.88,.25);}
   // Blue crossing signs on both verges.
   if(w>=6)for(const side of [-1,1]){const pos=roadside(q,side,.55,'знак перехода');if(!pos)continue;const [px,pz]=pos;poleAt(px,pz,2.6);sign(px,pz,2.45,'▲',ry,.50,.49);}
  }
  if(o.kind==='traffic_signals'&&q.d<14){
   const axis=Math.abs(dx)>Math.abs(dz)?0:1;
   // Own clocks synchronize by approach orientation, not claimed as actual traffic signal schedules.
   const state={x,z,dx,dz,axis,width:w,phase:'green',bulbs:[]};
   for(const side of [-1,1]){
    const pos=roadside(q,side,.6,"светофор");if(!pos)continue;const [px,pz]=pos;
    poleAt(px,pz,3.85);const y=H(px,pz)+3.25,angle=ry+(side>0?Math.PI:0);
    housings.push([px,y,pz,.34,.92,.30,angle]);let frontX=Math.sin(angle)*.168,frontZ=Math.cos(angle)*.168;
    for(let i=0;i<3;i++){
      let mat=signalMats[i].clone(),mesh0=new T.Mesh(new T.SphereGeometry(.112,10,6),mat);mesh0.scale.z=.45;mesh0.rotation.y=angle;
      mesh0.position.set(px+frontX,y+.27-i*.27,pz+frontZ);scene.add(mesh0);state.bulbs.push({i,mat});
    }
   }
   if(state.bulbs.length)signals.push(state);
  }
  if(o.kind==='bus_stop'&&q.d<20){
   if(q.d<1.5&&stops.some(st=>st.name===o.name&&Math.hypot(st.roadX-x,st.roadZ-z)<14))continue;
   let side=Math.sign((p[0]-x)*nx+(p[1]-z)*nz)||1,off=Math.max(w/2+2.3,Math.min(15,q.d));
   const actualShelter=!!o.shelter,pos=roadside(q,side,actualShelter?3.4:2.95,'остановка',Math.max(2.3,off-w/2));if(!pos)continue;const [px,pz]=pos;
   const y=H(px,pz),angle=Math.atan2(-dz,dx),along=(u,v)=>[px+dx*u+nx*v,pz+dz*u+nz*v];
   stops.push({x:px,z:pz,roadX:x,roadZ:z,dx,dz,width:w,name:o.name||'Автобусная остановка'});
   const [sx,sz]=along(2.6,0);poleAt(sx,sz,2.85);sign(sx,sz,2.65,'BUS',ry,.61,.42);
   if(actualShelter){
    shelterRoofs.push([px,y+2.65,pz,4.9,.17,1.62,angle]);
    for(const u of [-2.15,2.15])for(const v of [-.59,.59]){const [a,b]=along(u,v);shelterLegs.push([a,H(a,b)+1.32,b,.10,2.65,.10,angle]);}
    const [bx,bz]=along(0,side*.50);glassPanels.push([bx,y+1.45,bz,4.45,1.94,.046,angle]);
    const [ax,az]=along(0,side*.30);benches.push([ax,y+.54,az,2.95,.14,.48,angle]);for(const u of [-1.19,1.19]){const [a,b]=along(u,side*.30);shelterLegs.push([a,y+.27,b,.13,.54,.23,angle]);}
    let [nx0,nz0]=along(-2.9,side*.2);bins.push([nx0,y+.47,nz0,.38,.92,.42,angle]);
    sign(px-nx*side*.80,pz-nz*side*.80,2.37,o.name||'Аялдама',angle+(side>0?Math.PI:0),4.2,.38);
   }
  }
 }
 // Additional urban furniture along sidewalks, not mapped as real-world objects.
 const propCandidates=segs.filter(s=>s.r.width>=8);
 for(let i=0;i<propCandidates.length;i+=8){
  const s=propCandidates[i],dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=Math.hypot(dx,dz);
  if(l<10)continue;for(const side of [-1,1]){const x=(s.a[0]+s.b[0])/2-dz/l*side*(s.r.width/2+3),z=(s.a[1]+s.b[1])/2+dx/l*side*(s.r.width/2+3);
   if(!register(x,z,.35,"урна"))continue;bins.push([x,H(x,z)+.47,z,.40,.94,.40,Math.atan2(-dz,dx)]);}
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(stripePts,3));geom.setIndex(stripeIdx);geom.computeVertexNormals();const stripe=new T.Mesh(geom,white);stripe.receiveShadow=true;scene.add(stripe);
 D.inst(scene,new T.CylinderGeometry(1,1,1,8),metal,poles,true);
 D.inst(scene,new T.BoxGeometry(1,1,1),black,housings,true);
 D.inst(scene,new T.BoxGeometry(1,1,1),metal,shelterLegs,true);
 D.inst(scene,new T.BoxGeometry(1,1,1),roof,shelterRoofs,true);
 D.inst(scene,new T.BoxGeometry(1,1,1),glass,glassPanels);
 D.inst(scene,new T.BoxGeometry(1,1,1),bench,benches,true);
 D.inst(scene,new T.BoxGeometry(1,1,1),metal,bins,true);
 let elapsed=0;function update(dt){
  elapsed+=dt;for(const s of signals){let cycle=(elapsed+(s.axis?17:0)+5)%34;const phase=cycle<14?'green':cycle<17?'amber':'red';s.phase=phase;
   for(const b of s.bulbs){const active=(phase==='red'?0:phase==='amber'?1:2)===b.i;b.mat.emissiveIntensity=active?2.5:0;b.mat.color.setHex(active?[0xef3b23,0xffcb32,0x36df68][b.i]:[0x31100e,0x352d0d,0x0b3118][b.i]);}}
 }
 function stopAhead(x,z,dx,dz,speed){
  let d=Infinity;
  for(const s of signals){if(s.phase==='green'||Math.abs(dx*s.dx+dz*s.dz)<.73)continue;
   const vx=s.x-x,vz=s.z-z,along=vx*dx+vz*dz,lateral=Math.abs(-vx*dz+vz*dx);if(along>1&&along<Math.max(13,speed*1.7)&&lateral<s.width/2+1.5)d=Math.min(d,along);
  }return d;
 }
 update(0);return {signals,crossings,stops,update,stopAhead,signs,propFootprints};
}
// Independent bone mapping for provided skinned GLB characters.
function cloneSkin(source){
 const clone=source.clone(true),a=[],b=[];source.traverse(o=>a.push(o));clone.traverse(o=>b.push(o));const map=new Map(a.map((o,i)=>[o,b[i]]));
 a.forEach((o,i)=>{if(o.isSkinnedMesh){let m=b[i];m.skeleton=o.skeleton.clone();m.skeleton.bones=o.skeleton.bones.map(k=>map.get(k));m.bind(m.skeleton,o.bindMatrix);m.frustumCulled=false;}});return clone;
}
function pedestrians(scene,data,segs,H,clearAt,farFromRoad,stops,spawn){
 const r=V.rng(538),paths=[],people=[],walkable=q=>clearAt(q)&&farFromRoad(q,.55);
 // Prefer mapped pedestrian ways; place paths only when sampled points stay outside road/buildings.
 for(const rd of data.roads.filter(s=>!s.drive&&['footway','pedestrian','path'].includes(s.kind)))for(const [a,b] of rd.segments){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<12||l>100)continue;
  if(Array.from({length:Math.ceil(l/3)+1},(_,i)=>Math.min(1,i*3/l)).every(t=>walkable([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])))paths.push({a,b,l,mapped:true});
 }
 // Where OSM sidewalk geometry is incomplete, use a constrained verge path.
 for(const s of segs){if(s.r.width<7)continue;const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=Math.hypot(dx,dz);if(l<15||l>120)continue;
   for(const side of [-1,1]){const off=side*(s.r.width/2+2.5),a=[s.a[0]+dx/l*3-dz/l*off,s.a[1]+dz/l*3+dx/l*off],b=[s.b[0]-dx/l*3-dz/l*off,s.b[1]-dz/l*3+dx/l*off],ll=l-6;
    if(ll>10&&Array.from({length:Math.ceil(ll/3)+1},(_,i)=>Math.min(1,i*3/ll)).every(t=>walkable([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])))paths.push({a,b,l:ll,mapped:false});}
 }
 paths.sort((p,q)=>Math.hypot((p.a[0]+p.b[0])/2-spawn.x,(p.a[1]+p.b[1])/2-spawn.z)-Math.hypot((q.a[0]+q.b[0])/2-spawn.x,(q.a[1]+q.b[1])/2-spawn.z));
 const selected=[];for(const p of paths){if(selected.length>=10)break;const mid=[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2];if(!selected.some(q=>Math.hypot(mid[0]-q.mid[0],mid[1]-q.mid[1])<9))selected.push({...p,mid});}
 // Several waiting passengers at mapped stops.
 for(const s of stops.slice(0,4)){const a=[s.x+s.dx*1.9,s.z+s.dz*1.9];if(walkable(a))selected.push({a,b:a,l:0,mid:a,waiting:true});}
 const assets=['male_1','female_1','male_2','female_2'];
 assets.forEach((asset,i)=>new T.GLTFLoader().load(window.ALMT_STANDALONE_MODELS?.[asset]||'models/'+asset+'.glb',gltf=>{
  const source=gltf.scene;source.updateMatrixWorld(true);const bound=new T.Box3().setFromObject(source),sz=bound.getSize(new T.Vector3()),center=bound.getCenter(new T.Vector3());
  if(sz.y<.01)return;
  for(let j=i;j<selected.length;j+=assets.length){
   const path=selected[j],obj=new T.Group(),model=cloneSkin(source),scale=(1.66+r()*.18)/sz.y;
   model.scale.multiplyScalar(scale);model.position.x-=center.x*scale;model.position.y-=bound.min.y*scale;model.position.z-=center.z*scale;obj.add(model);
   model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
   const mixer=new T.AnimationMixer(model),clip=gltf.animations.find(a=>new RegExp(path.waiting?'_Idle$':'_Walk$').test(a.name));
   if(clip){const action=mixer.clipAction(clip);action.play();action.time=r()*clip.duration;}
   const d=path.l*(.23+.5*r()),dir=j%2?1:-1,speed=.78+r()*.55,person={obj,model,mixer,path,d,dir,speed,clip:!!clip};scene.add(obj);people.push(person);
  }
 },undefined,()=>{}));
 function update(dt,camera,player){
  for(const p of people){const path=p.path;if(path.l>0){p.d+=p.dir*p.speed*dt;if(p.d<0){p.d=0;p.dir=1;}if(p.d>path.l){p.d=path.l;p.dir=-1;}}
   const t=path.l?p.d/path.l:0,x=path.a[0]+(path.b[0]-path.a[0])*t,z=path.a[1]+(path.b[1]-path.a[1])*t;
   p.obj.position.set(x,H(x,z)+.09,z);p.obj.rotation.y=path.l?Math.atan2((path.b[0]-path.a[0])*p.dir,(path.b[1]-path.a[1])*p.dir):Math.PI*.6;
   const d=Math.hypot(x-(camera.position.lengthSq()<.1?player.x:camera.position.x),z-(camera.position.lengthSq()<.1?player.z:camera.position.z));p.obj.visible=d<135;if(p.obj.visible)p.mixer.update(dt);
  }
 }
 return {people,paths,selected,update};
}
// Ground-floor facade inserts: generic fictional local-language stores, not representations of actual tenants.
function commerce(scene,data,segs,H,clearAt){
 const mats=[],labels=['ДӘРІХАНА','ДҮКЕН','КОФЕ','НАУБАЙХАНА','КАФЕ','MARKET','АСХАНА','ГҮЛДЕР'];
 const r=V.rng(195);let count=0;
 for(const b of data.buildings){
  if(b.part||b.render===false||b.height<5||b.height>32||b.polygon.length<4||b.id==='w53280121'||b.name)continue;
  const p=b.polygon,cx=p.reduce((a,q)=>a+q[0],0)/p.length,cz=p.reduce((a,q)=>a+q[1],0)/p.length;
  if(Math.hypot(cx+130,cz+40)>230)continue;
  let candidates=[];for(let i=0;i<p.length;i++){let a=p[i],q=p[(i+1)%p.length],len=Math.hypot(a[0]-q[0],a[1]-q[1]);if(len<7)continue;
   const x=(a[0]+q[0])/2,z=(a[1]+q[1])/2,near=nearest([x,z],segs,6);if(!near||near.d>near.s.r.width/2+15)continue;
   const dx=(q[0]-a[0])/len,dz=(q[1]-a[1])/len,nx=-dz,nz=dx,side=clearAt([x+nx*.6,z+nz*.6])?1:clearAt([x-nx*.6,z-nz*.6])?-1:0;
   if(!side)continue;candidates.push({x,z,len,nx:nx*side,nz:nz*side,near});}
  candidates.sort((a,b)=>a.near.d-b.near.d);const v=candidates[0];if(!v)continue;
  const {x,z,len,nx,nz}=v;if(count>=30)break;
  const width=Math.min(len*.82,11),ground=H(cx,cz),c=document.createElement('canvas');c.width=512;c.height=256;
  const ctx=c.getContext('2d'),colors=['#1f4d49','#5b4036','#304f72','#826947','#644537'],bg=colors[count%colors.length];
  ctx.fillStyle='#b0aaa1';ctx.fillRect(0,0,512,256);ctx.fillStyle=bg;ctx.fillRect(0,0,512,60);ctx.fillStyle='#f5eddb';ctx.textAlign='center';ctx.font='bold 30px sans-serif';ctx.fillText(labels[count%labels.length],256,41);
  for(let i=0;i<5;i++){const gx=i*102+5,gr=ctx.createLinearGradient(gx,64,gx+90,250);gr.addColorStop(0,'#a3bbc3');gr.addColorStop(.44,'#54727e');gr.addColorStop(1,'#253a40');ctx.fillStyle=gr;ctx.fillRect(gx,68,91,183);ctx.fillStyle='rgba(255,235,180,.25)';ctx.fillRect(gx+8,110,68,75);ctx.fillStyle='#30383e';ctx.fillRect(gx+44,69,3,181);ctx.fillRect(gx,153,91,3);}
  ctx.fillStyle='#aeb5b1';ctx.fillRect(258,165,4,27);let tex=new T.CanvasTexture(c);tex.encoding=T.sRGBEncoding;
  const mat=M(0xffffff,{map:tex,roughness:.68,side:T.DoubleSide});let obj=new T.Mesh(new T.PlaneGeometry(width,2.75),mat);obj.position.set(x+nx*.045,ground+1.55,z+nz*.045);obj.rotation.y=Math.atan2(nx,nz);obj.receiveShadow=true;scene.add(obj);count++;
 }
 return count;
}
root.AlmatyStreetLife={city,pedestrians,commerce,nearest};
})(window);
