/* ALMATY COURIER — original procedural road vehicles, no external model or trademark.
   Z=-front, local Y=0 ground. Shared geometry/materials within each model. */
(function(root){
'use strict';
const T=THREE,D=AlmatyDetail;
const M=(c,o={})=>D.material(c,o);
function windowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,128,128);g.addColorStop(0,'#8ca5ae');g.addColorStop(.36,'#537580');g.addColorStop(.5,'#354b56');g.addColorStop(1,'#263943');x.fillStyle=g;x.fillRect(0,0,128,128);x.fillStyle='rgba(235,247,252,.10)';x.beginPath();x.moveTo(0,0);x.lineTo(128,0);x.lineTo(0,68);x.fill();let t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;}
const shared={
 rubber:M(0x212328,{roughness:.98}),rim:M(0xbcc5cc,{metalness:.8,roughness:.36}),
 rimDark:M(0x45494d,{metalness:.45,roughness:.63}),trim:M(0x182025,{roughness:.57,metalness:.12}),
 chrome:M(0xc8cacc,{metalness:.8,roughness:.26}), glass:M(0xffffff,{map:windowTexture(),metalness:.25,roughness:.21,envMapIntensity:.72,side:T.DoubleSide}),
 head:M(0xdfeaf4,{emissive:0xc8e5ff,emissiveIntensity:0,roughness:.24}),
 red:M(0xb82d35,{emissive:0xff1923,emissiveIntensity:.08,roughness:.35}),
 orange:M(0xb86f2b,{emissive:0xff942b,emissiveIntensity:.1,roughness:.3}),
 white:M(0xe3e6df,{roughness:.75}), black:M(0x141c22),
};
const lights=[shared.head,shared.red,shared.orange];
const boxg=new T.BoxGeometry(1,1,1),sphereg=new T.SphereGeometry(1,12,8);
function mesh(g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;return o;}
function box(g,m,x,y,z,sx,sy,sz,ry=0){let o=mesh(boxg,m,x,y,z,sx,sy,sz,ry);g.add(o);return o;}
function patch(parent,mat,verts,idx=[0,1,2,0,2,3]){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,mat);parent.add(m);return m;
}
function batch(parent){
 const mats=new Map();parent.updateMatrixWorld(true);
 for(const m of parent.children.slice()){
  if(!m.isMesh)continue;let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();g.applyMatrix4(m.matrix);
  const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  if(!mats.has(m.material))mats.set(m.material,[[],[],[]]);
  let b=mats.get(m.material);for(let i=0;i<p.count;i++){b[0].push(p.getX(i),p.getY(i),p.getZ(i));b[1].push(n?n.getX(i):0,n?n.getY(i):1,n?n.getZ(i):0);b[2].push(u?u.getX(i):0,u?u.getY(i):0);}g.dispose();parent.remove(m);
 }
 for(const [mat,[p,n,u]] of mats){
  let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));let o=new T.Mesh(g,mat);o.castShadow=true;o.receiveShadow=true;parent.add(o);
 }
}
function plateText(text){
 let c=document.createElement('canvas');c.width=256;c.height=64;let ctx=c.getContext('2d');ctx.fillStyle='#e9e8e3';ctx.fillRect(0,0,256,64);ctx.fillStyle='#242f39';ctx.fillRect(0,0,36,64);ctx.fillStyle='#5dbedc';ctx.fillRect(6,9,24,15);ctx.fillStyle='#fff';ctx.font='bold 13px sans-serif';ctx.fillText('KZ',7,51);ctx.fillStyle='#20262b';ctx.font='bold 34px sans-serif';ctx.textAlign='center';ctx.fillText(text,147,45);let t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
}
const plateMat=M(0xffffff,{map:plateText('071 AC 02'),roughness:.76});
let taxiSignMat=null;function signMat(){if(taxiSignMat)return taxiSignMat;let c=document.createElement('canvas');c.width=128;c.height=48;let x=c.getContext('2d');x.fillStyle='#e9bf4a';x.fillRect(0,0,128,48);x.fillStyle='#22291e';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText('TAXI',64,35);let t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;taxiSignMat=M(0xffffff,{map:t,emissive:0xc3a04d,emissiveIntensity:.12});return taxiSignMat;}
function interp(points,x){let i=0;while(i<points.length-2&&points[i+1][0]<x)i++;let a=points[i],b=points[i+1],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));return a.slice(1).map((n,j)=>n+(b[j+1]-n)*t);}
function make(color,kind='sedan',taxi=false){
 const outer=new T.Group(),body=new T.Group();outer.add(body);
 const paint=M(color,{metalness:.43,roughness:.29,envMapIntensity:.88,side:T.DoubleSide});
 const suv=kind==='suv',bus=kind==='bus',van=kind==='van',sport=kind==='sport',muscle=kind==='muscle',compact=kind==='compact',len=bus?9.0:van?5.7:compact?3.75:suv?4.68:muscle?4.95:4.65,w=bus?1.23:van?1.06:suv?.98:sport?1.02:compact?.83:.91,rad=bus?.49:van?.39:suv?.365:sport?.35:.34,wheelZ=bus?[-2.75,2.75]:van?[-1.8,1.8]:compact?[-1.16,1.16]:[-1.43,1.43],height=bus?2.85:van?2.49:suv?1.82:sport?1.19:muscle?1.34:compact?1.55:1.49;
 if(bus||van){
  if(van){box(body,paint,0,1.29,.72,w*1.99,2.30,len*.71);box(body,paint,0,.72,-len*.33,w*1.98,.95,len*.34);box(body,shared.glass,0,1.69,-len*.45,w*1.74,.75,.08);for(const q of [-1,1]){box(body,shared.glass,q*w,1.69,-1.7,.05,.65,.76);box(body,shared.trim,q*w,.6,0,.06,.15,len*.95);box(body,shared.head,q*.77,.75,-len*.505,.32,.20,.06);box(body,shared.red,q*.91,1.4,len*.501,.19,.68,.06);}box(body,shared.trim,0,.46,-len*.505,w*1.8,.19,.11);box(body,shared.trim,0,1.4,len*.507,.028,1.88,.05);box(body,shared.white,0,.68,len*.507,.55,.15,.05);}
  else {
  box(body,shared.trim,0,.57,0,w*1.99,.29,len*.96);
  box(body,paint,0,1.58,0,w*1.98,2.5,len*.99);
  box(body,shared.glass,0,1.97,0,w*2.005,1.12,len*.95);
  box(body,paint,0,2.63,0,w*2.01,.22,len*.97);
  box(body,paint,0,1.19,0,w*2.015,.30,len*.975);
  for(const s of [-1,1]){
    for(let z=-3.9;z<4.1;z+=1.25)box(body,shared.trim,s*w*1.015,1.96,z,.06,1.1,.065);
    box(body,shared.trim,s*(w+.05),.47,-2.75,.16,.34,.74);box(body,shared.trim,s*(w+.05),.47,2.75,.16,.34,.74);
  }
  box(body,shared.trim,0,1.93,-len*.504,w*1.74,1.15,.05);box(body,shared.glass,0,2.0,-len*.510,w*1.58,.99,.018);
  box(body,shared.trim,0,1.02,-len*.503,w*1.55,.15,.036);
  for(const s of [-1,1]){box(body,shared.head,s*.89,.80,-len*.51,.30,.15,.055);box(body,shared.red,s*.99,1.05,len*.507,.18,.50,.055);}
  box(body,shared.black,0,2.53,-len*.507,1.38,.22,.045);box(body,shared.white,0,2.53,-len*.515,.82,.10,.012);}
 }else{
  // Rounded longitudinal sections, including true wheel-arch cutouts on both sides.
  const profile=[[-len/2,.74,.70,.50],[-len/2+.18,.94,.81,.66],[-1.78,1,.86,.72],[-.9,1,.89,.75],[.7,1,.91,.76],[1.65,.99,.85,.72],[len/2-.12,.90,.77,.62],[len/2,.74,.69,.53]];
  const zlist=[...profile.map(p=>p[0])];for(const z of wheelZ)for(let k=0;k<=18;k++)zlist.push(z-(rad+.065)+k*(rad+.065)*2/18);
  for(let z=-len/2;z<len/2;z+=.16)zlist.push(z);
  const zs=[...new Set(zlist.map(v=>+v.toFixed(4)))].sort((a,b)=>a-b);let xyz=[],ind=[];
  for(const z of zs){
   const [wf,top,shoulder]=interp(profile,z),x=wf*w;
   let arch=.22;for(const wz of wheelZ){let u=(z-wz)/(rad+.065);if(Math.abs(u)<1)arch=Math.max(arch,rad+(rad+.05)*Math.sqrt(1-u*u));}
   const ring=[[-x*.74,.19],[-x*.98,arch],[-x,Math.max(shoulder,arch+.02)],[-x*.93,top-.065],[-x*.62,top-.012],[0,top],[x*.62,top-.012],[x*.93,top-.065],[x,Math.max(shoulder,arch+.02)],[x*.98,arch],[x*.74,.19],[0,.18]];
   for(const [xx,y] of ring)xyz.push(xx,y,z);
  }
  let nr=12;for(let i=0;i<zs.length-1;i++)for(let j=0;j<nr;j++){let a=i*nr+j,b=i*nr+(j+1)%nr,c=a+nr,d=b+nr;ind.push(a,c,b,b,c,d);}
  for(let i=1;i<nr-1;i++){ind.push(0,i,i+1);const a=(zs.length-1)*nr;ind.push(a,a+i+1,a+i);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ind);g.computeVertexNormals();body.add(new T.Mesh(g,paint));
  // Trapezoidal passenger cabin, separated windshield, roof and side glazing.
  const front=suv?-1.28:compact?-1.1:sport?-.98:muscle?-.80:-1.20,rf=suv?-.74:sport?-.40:-.61,rr=suv?1.09:compact?.85:sport?.55:.57,back=suv?1.98:compact?1.65:sport?1.52:1.29,base=.87,roof=height,rw=w*.72,bw=w*.87;
  const f0=[-bw,base,front],f1=[bw,base,front],r0=[-bw,base,back],r1=[bw,base,back],
    t0=[-rw,roof-.06,rf],t1=[rw,roof-.06,rf],t2=[rw,roof-.07,rr],t3=[-rw,roof-.07,rr];
  const shrink=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const inset=(a,b,c,d,mat)=>{const mid=a.map((v,i)=>(v+b[i]+c[i]+d[i])/4),aa=new T.Vector3(...a),n=new T.Vector3(...b).sub(aa).cross(new T.Vector3(...c).sub(aa)).normalize(),out=new T.Vector3(mid[0],mid[1]-1.06,mid[2]);if(n.dot(out)<0)n.negate();return patch(body,mat,[a,b,c,d].map(q=>shrink(q,mid,.07).map((v,i)=>v+[n.x,n.y,n.z][i]*.018)));};
  patch(body,shared.trim,[f0,t0,t1,f1]);inset(f0,t0,t1,f1,shared.glass);
  patch(body,shared.trim,[r1,t2,t3,r0]);inset(r1,t2,t3,r0,shared.glass);
  patch(body,paint,[t0,t3,t2,t1]);box(body,paint,0,roof-.035,(rr+rf)/2,rw*1.95,.08,rr-rf);
  for(const side of [-1,1]){
    const a=[side*bw,base,front],b=[side*rw,roof-.06,rf],c=[side*rw,roof-.07,rr],d=[side*bw,base,back];
    patch(body,shared.trim,[a,b,c,d]);const u=shrink(a,d,.47),v=shrink(b,c,.46);
    inset(a,b,v,u,shared.glass);inset(u,v,c,d,shared.glass);
    box(body,paint,side*(bw+.025),.89,(front+back)/2,.06,.055,back-front);
    for(let z of [-.35,.55])box(body,shared.chrome,side*(w*.99),.70,z,.035,.028,.15);for(const z of [-.79,.43,1.02])box(body,shared.trim,side*(w*.987),.53,z,.012,.38,.012);
    const mirror=mesh(sphereg,paint,side*(w+.11),1.03,front+.22,.14,.09,.17);body.add(mirror);box(body,shared.trim,side*(w+.055),.96,front+.22,.18,.055,.08);
    for(const wz of wheelZ){const archg=new T.TorusGeometry(rad+.064,.025,5,20,Math.PI);const m=mesh(archg,shared.trim,side*(w*.975),rad,wz,1,1,1,Math.PI/2);body.add(m);}
    box(body,shared.trim,side*w*.95,.30,0,.055,.11,1.87);
  }
  // Fitted bumpers, lights, air intakes, license recess and mirrors.
  const hz=-len/2-.01,tz=len/2+.01;
  box(body,shared.trim,0,.49,hz,w*1.24,.20,.10);for(let j=0;j<4;j++)box(body,shared.chrome,0,.43+j*.042,hz-.056,w*1.16,.012,.018);
  box(body,paint,0,.31,hz,w*1.56,.12,.12);box(body,shared.trim,0,.25,hz,w*1.35,.08,.12);
  for(const s of [-1,1]){
    box(body,shared.trim,s*w*.67,.67,hz,w*.57,.19,.135);
    box(body,shared.head,s*w*.67,.68,hz-.07,w*.51,.10,.023);
    box(body,shared.orange,s*w*.86,.65,hz-.073,.08,.048,.025);
    box(body,shared.trim,s*w*.67,.66,tz,w*.59,.18,.12);
    box(body,shared.red,s*w*.67,.69,tz+.075,w*.54,.092,.035);
    box(body,shared.white,s*w*.67,.62,tz+.081,w*.42,.031,.025);
    box(body,shared.red,s*w*.70,.31,tz+.01,w*.22,.05,.06);
  }
  box(body,shared.trim,0,.48,tz,w*.85,.22,.09);
  box(body,shared.trim,0,.28,tz,w*1.46,.095,.11);
  box(body,shared.chrome,w*.62,.25,tz+.05,.17,.07,.14);
  const plate1=mesh(new T.PlaneGeometry(.48,.13),plateMat,0,.49,tz+.053);body.add(plate1);
  const plate2=mesh(new T.PlaneGeometry(.48,.13),plateMat,0,.43,hz-.073,1,1,1,Math.PI);body.add(plate2);
  if(sport){box(body,shared.trim,0,.87,len*.42,w*1.85,.10,.32);for(const q of [-1,1])box(body,shared.trim,q*.57,.79,len*.42,.065,.16,.1);}if(muscle){box(body,shared.trim,0,.83,-1.35,.58,.10,.58);box(body,shared.white,0,.84,-1.35,.10,.017,.57);}
  if(taxi){box(body,shared.trim,0,roof+.013,0,.63,.06,.24);box(body,signMat(),0,roof+.16,0,.67,.22,.20);}
 }
 batch(body);
 const wheelGroups=[];
 const tireGeo=new T.CylinderGeometry(rad,rad,bus?.30:.205,24,1);tireGeo.rotateZ(Math.PI/2);
 const discGeo=new T.CylinderGeometry(rad*.71,rad*.71,.05,20);discGeo.rotateZ(Math.PI/2);
 for(const side of [-1,1])for(const z of wheelZ){
  const steer=new T.Group();steer.position.set(side*(w-(bus?.14:.075)),rad,z);outer.add(steer);
  const spin=new T.Group();steer.add(spin);
  spin.add(mesh(tireGeo,shared.rubber));spin.add(mesh(discGeo,shared.rimDark,side*(bus?.16:.107),0,0));
  spin.add(mesh(discGeo,shared.rim,side*(bus?.174:.126),0,0,.5,.77,.77));
  for(let k=0;k<7;k++){const a=k*2*Math.PI/7,m=box(spin,shared.rim,side*(bus?.194:.14),Math.cos(a)*rad*.36,Math.sin(a)*rad*.36,.028,rad*.57,rad*.102);m.rotation.x=a;}
  batch(spin);wheelGroups.push({steer,spin,front:z<0});
 }
 function update(v,turn,dt){for(const q of wheelGroups){q.spin.rotation.x-=v*dt/rad;if(q.front)q.steer.rotation.y=turn*.32;}}
 return {obj:outer,update,kind,length:len,paint};
}

function tube(g,mat,a,b,r=.035){const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u);let m=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),mat);m.position.copy(u.add(v).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.add(m);return m;}
function twoWheeler(v,color){
 const outer=new T.Group(),body=new T.Group();outer.add(body);
 const paint=M(color,{metalness:.46,roughness:.34}),rider=M(0xc66b32,{roughness:.88}),pants=M(0x283745),skin=M(0xc99a72),bag=M(0xb1d86a),helmet=M(0x26333c,{metalness:.22,roughness:.3});
 const pedal=v.kind==='bike'||v.kind==='sportbike'||v.kind==='ebike',standing=v.kind==='escooter',moto=v.kind==='moto',moped=v.kind==='scooter'||v.kind==='moped';
 const rad=standing?.19:pedal?.34:moto?.36:.29,wb=standing?.65:pedal?.69:.77,seat=pedal?.97:standing?.45:.82,bar=pedal?1.11:standing?1.16:.98,barZ=-wb+.13;
 const wheels=[];
 for(const z of [-wb,wb]){let pivot=new T.Group(),spin=new T.Group();pivot.position.set(0,rad,z);pivot.add(spin);outer.add(pivot);
  const tire=new T.Mesh(new T.TorusGeometry(rad*.85,rad*.15,10,28),shared.rubber);tire.rotation.y=Math.PI/2;spin.add(tire);
  const rim=new T.Mesh(new T.TorusGeometry(rad*.72,rad*.045,6,24),shared.chrome);rim.rotation.y=Math.PI/2;spin.add(rim);
  if(pedal||standing){for(let k=0;k<12;k++){let a=k*Math.PI/6;tube(spin,shared.rim,[0,0,0],[0,Math.cos(a)*rad*.72,Math.sin(a)*rad*.72],.009);}}
  else{const disc=new T.Mesh(new T.CylinderGeometry(rad*.72,rad*.72,.09,20),shared.rimDark);disc.rotation.z=Math.PI/2;spin.add(disc);for(let k=0;k<5;k++){let a=k*2*Math.PI/5;tube(spin,shared.rim,[.05,0,0],[.05,Math.cos(a)*rad*.64,Math.sin(a)*rad*.64],.03);}}
  wheels.push({pivot,spin,front:z<0});}
 if(pedal){
  const crank=[0,.39,.10],head=[0,.83,-wb+.18],saddle=[0,seat-.08,.24],rear=[0,rad,wb],front=[0,rad,-wb];
  for(const [a,b,r] of [[crank,head,.045],[crank,saddle,.047],[saddle,head,.036],[rear,saddle,.032],[rear,crank,.034],[head,front,.034],[head,[0,bar,barZ],.025]])tube(body,paint,a,b,r);
  box(body,shared.trim,0,seat,.24,.18,.08,.28);
  if(v.kind==='ebike')box(body,shared.trim,0,.56,-.05,.17,.18,.43,-.13);
  tube(body,shared.chrome,[-.27,bar,barZ],[.27,bar,barZ],.025);
  if(v.kind==='sportbike')for(const q of [-1,1])tube(body,shared.trim,[q*.26,bar,barZ],[q*.29,bar-.14,barZ-.10],.025);
  const crankset=new T.Mesh(new T.CylinderGeometry(.12,.12,.045,18),shared.trim);crankset.rotation.z=Math.PI/2;crankset.position.set(0,.39,.10);body.add(crankset);
 }else if(standing){box(body,paint,0,.22,.03,.26,.10,1.19);tube(body,paint,[0,.24,-wb+.04],[0,bar,barZ],.04);tube(body,shared.trim,[-.29,bar,barZ],[.29,bar,barZ],.025);box(body,shared.head,0,.89,barZ-.035,.12,.08,.06);}
 else{
  const tank=mesh(sphereg,paint,0,.67,moto?-.25:.03,moto?.31:.25,moto?.30:.24,moto?.52:.58);body.add(tank);
  box(body,shared.trim,0,.48,.06,.40,.28,.65);box(body,shared.trim,0,seat,.32,.37,.14,.64);
  box(body,paint,0,.44,.45,.38,.17,.55);tube(body,shared.chrome,[0,rad,-wb],[0,.88,barZ],.051);tube(body,shared.trim,[-.34,bar,barZ],[.34,bar,barZ],.025);
  if(moto){const fair=mesh(sphereg,paint,0,.66,-.68,.33,.28,.42);body.add(fair);box(body,shared.glass,0,1.01,-.78,.24,.20,.06);}
  else if(moped){const fair=mesh(sphereg,paint,0,.64,-.56,.25,.39,.21);body.add(fair);}
  box(body,shared.head,0,.77,-wb-.09,.22,.13,.06);box(body,shared.red,0,.75,wb+.07,.21,.09,.08);box(body,shared.chrome,.25,.36,.43,.095,.10,.64);
 }
 const riderGroup=new T.Group();outer.add(riderGroup);
 // Original courier, visibly seated/standing with limbs, delivery pack and helmet.
 const hipY=standing?1.13:seat+.14,hipZ=standing?.15:.20,shoulderY=hipY+.52,lean=moto?.37:pedal?.15:.08,sz=hipZ-lean;
 tube(riderGroup,rider,[0,hipY,hipZ],[0,shoulderY,sz],.18);
 const shoulders=mesh(sphereg,rider,0,shoulderY-.13,sz,.25,.30,.17);riderGroup.add(shoulders);
 for(const q of [-1,1]){tube(riderGroup,rider,[q*.16,shoulderY,sz],[q*.25,bar+.03,barZ+.22],.067);tube(riderGroup,skin,[q*.25,bar+.03,barZ+.22],[q*.25,bar,barZ],.05);const knee=[q*.15,standing?.74:hipY-.30,standing?.12:-.19],foot=[q*.13,standing?.29:.36,standing?.2:.12];tube(riderGroup,pants,[q*.11,hipY,hipZ],knee,.086);tube(riderGroup,pants,knee,foot,.068);box(riderGroup,shared.trim,foot[0],foot[1]-.04,foot[2]-.04,.13,.09,.25);}
 const head=mesh(sphereg,helmet,0,shoulderY+.23,sz-.02,.15,.17,.16);riderGroup.add(head);box(riderGroup,shared.glass,0,shoulderY+.24,sz-.15,.24,.12,.038);
 box(riderGroup,bag,0,shoulderY-.16,sz+.25,.42,.42,.29);box(riderGroup,shared.trim,0,shoulderY+.04,sz+.25,.42,.045,.29);
 batch(body);batch(riderGroup);return {obj:outer,setRiderVisible(b){riderGroup.visible=b;},length:2,kind:v.kind,paint,update(speed,steer,dt){for(const w of wheels){w.spin.rotation.x-=speed*dt/rad;if(w.front)w.pivot.rotation.y=steer*.32;}body.rotation.z=steer*Math.min(.15,Math.abs(speed)*.018);}};
}
function careerVehicle(v,color){return v.cycle?twoWheeler(v,color):make(color,v.kind==='taxi'?'sedan':v.kind,v.kind==='taxi');}

function illumination(night,dusk){shared.head.emissiveIntensity=night?2.7:dusk?.7:0;shared.red.emissiveIntensity=night?1.25:dusk?.45:.08;shared.orange.emissiveIntensity=night?.6:.1;}
root.AlmatyVehicles={make,careerVehicle,illumination,lights};
})(window);
