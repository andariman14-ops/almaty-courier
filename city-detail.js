/* ALMATY COURIER v9.12 — original, mobile-oriented environment meshes */
(function(root){
'use strict';
const T=THREE,V=AlmatyVisuals;
const linear=hex=>new T.Color(hex).convertSRGBToLinear();
const random=V.rng(83934);
function inst(scene,geo,mat,items,cast=false){
 if(!items.length)return null;
 const mesh=new T.InstancedMesh(geo,mat,items.length),o=new T.Object3D();
 items.forEach((a,i)=>{
  o.position.set(a[0],a[1],a[2]);o.scale.set(a[3],a[4],a[5]);o.rotation.set(a[7]||0,a[6]||0,a[8]||0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
  if(a[9]!==undefined)mesh.setColorAt(i,linear(a[9]));
 });
 mesh.castShadow=cast;mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);return mesh;
}
function material(hex,opts={}){return new T.MeshStandardMaterial({color:linear(hex),roughness:.83,...opts});}
function foliageTexture(seed){
 const r=V.rng(seed),c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d');
 const points=[];
 // irregular lobes, each drawn from hundreds of small individual leaves.
 for(let i=0;i<13;i++){
  const a=i*2.399963,radius=(i===0?0:55+r()*98);
  const x=256+Math.cos(a)*radius,y=258+Math.sin(a)*radius*.83;
  const w=45+r()*34,h=38+r()*30;
  for(let j=0;j<100;j++){
   let t=r()*Math.PI*2,z=Math.sqrt(r());points.push([x+Math.cos(t)*z*w,y+Math.sin(t)*z*h,3+r()*7]);
  }
 }
 for(const [x,y,s] of points){
  const shade=45+Math.floor(r()*70), g=shade+Math.floor(r()*45),b=24+Math.floor(r()*32);
  ctx.fillStyle='rgb('+shade+','+g+','+b+')';ctx.beginPath();ctx.ellipse(x,y,s*1.3,s*.58,r()*Math.PI,0,Math.PI*2);ctx.fill();
  if(r()<.35){ctx.fillStyle='rgba(180,199,96,.35)';ctx.beginPath();ctx.ellipse(x-1,y-1,s*.65,s*.26,r()*Math.PI,0,Math.PI*2);ctx.fill();}
 }
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t;
}
function barkTexture(){
 return V.surface(128,256,(ctx,w,h)=>{const r=V.rng(988);
 ctx.fillStyle='#615647';ctx.fillRect(0,0,w,h);
 for(let i=0;i<170;i++){let x=r()*w;ctx.strokeStyle=r()<.5?'rgba(34,28,20,.55)':'rgba(151,135,108,.4)';ctx.lineWidth=.5+r()*3;ctx.beginPath();ctx.moveTo(x,0);for(let y=0;y<h;y+=12){x+=(r()-.5)*5;ctx.lineTo(x,y);}ctx.stroke();}
 },1,2);
}
function trees(scene,points,seed=351){
 const r=V.rng(seed),trunks=[],branches=[],cards=[];
 const colors=[0xd9eac2,0xc4dfa9,0xe1e9c2,0xc9d9aa];
 const seasonal=[0x9bbaa0,0xb7c9a4,0xd3d1b6];
 for(let i=0;i<points.length;i++){
  const [x,z,by=0]=points[i],h=3.5+r()*3.4,rad=1.6+r()*1.7;
  trunks.push([x,by+h*.53,z,.17+r()*.05,h*1.05,.17+r()*.05,0]);
  for(let j=0;j<5;j++){
   const a=j*Math.PI*2/5+r()*.4, bx=Math.cos(a)*rad*.56,bz=Math.sin(a)*rad*.56;
   const y=by+h*.67,dy=h*.36;const len=Math.hypot(bx,bz,dy);
   branches.push([x+bx*.5,y+dy*.5,z+bz*.5,.07,len,.07,a-Math.PI/2,Math.atan2(Math.hypot(bx,bz),dy),0]);
  }
  // Three-dimensional clusters of textured leaf cards, with gaps for sunlight.
  for(let j=0;j<13;j++){
   const a=j*2.39996+r()*.25, rr=j===0?0:rad*(.32+r()*.62);
   const yy=by+h*.79+rad*(.18+r()*.7),xx=x+Math.cos(a)*rr,zz=z+Math.sin(a)*rr;
   const w=rad*(1.05+r()*.49);
   cards.push([xx,yy,zz,w,w*(.85+r()*.35),1,a,(r()-.5)*1.1,(r()-.5)*.7,colors[Math.floor(r()*colors.length)]]);
   cards.push([xx,yy,zz,w,w,1,a+Math.PI/2,(r()-.5)*.7,0,colors[Math.floor(r()*colors.length)]]);
  }
 }
 const barkMat=material(0xffffff,{map:barkTexture()});
 const bark=inst(scene,new T.CylinderGeometry(.68,1,1,8),barkMat,trunks,true);
 inst(scene,new T.CylinderGeometry(.35,1,1,5),barkMat,branches,true);
 const tex=foliageTexture(seed+14);
 const folMat=material(0xffffff,{map:tex,side:T.DoubleSide,alphaTest:.42,transparent:false,envMapIntensity:.08});
 const foliage=inst(scene,new T.PlaneGeometry(1,1),folMat,cards,true);
 if(foliage){foliage.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:tex,alphaTest:.42,side:T.DoubleSide});}
 const pal={summer:0xffffff,spring:0xcaffb5,autumn:0xffb879,winter:0xb4aaa1};
 function apply(season){folMat.color.copy(linear(pal[season]||pal.summer));}
 apply('summer');return {bark,foliage,apply};
}
function mountains(scene,opts={}){
 const baseZ=opts.z||430;
 const r=V.rng(775),peaks=[];
 for(let i=0;i<19;i++)peaks.push([-780+i*86+(r()-.5)*32,90+r()*170,65+r()*80,(r()-.5)*100]);
 const mountainGeo=new T.PlaneGeometry(1700,430,212,66);mountainGeo.rotateX(-Math.PI/2);
 const pos=mountainGeo.attributes.position,co=[],p0=linear(0x2f5947),p1=linear(0x485e65),p2=linear(0xc5d4da),p3=linear(0xe7e9e7),c=new T.Color();
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i);let h=0;
  for(const [a,b,w,off] of peaks){const dx=Math.abs(x-a)/w;h=Math.max(h,b*Math.exp(-dx*dx*1.18-Math.pow((z-off)/133,2)));}
  const ridge=Math.abs(Math.sin(x*.034+z*.055+Math.sin(x*.017)*2.1));
  const detail=(Math.sin(x*.061+z*.05)+Math.cos(x*.11-z*.096)*.55+Math.sin(x*.19+z*.12)*.28+Math.cos(x*.34-z*.23)*.16);
  h=Math.max(0,(h*(.74+ridge*.25)+detail*9)*Math.max(0,1-Math.pow(Math.abs(z)/215,4)));
  pos.setY(i,h);
  const snowline=125+25*Math.sin(x*.027)+23*Math.cos(x*.043+z*.032);
  c.copy(p0).lerp(p1,Math.min(1,h/85));let snow=Math.max(0,Math.min(1,(h-snowline)/27));c.lerp(p2,snow).lerp(p3,snow*Math.max(0,detail*.12));
  co.push(c.r,c.g,c.b);
 }
 mountainGeo.setAttribute('color',new T.Float32BufferAttribute(co,3));mountainGeo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.1,fog:false});
 const mesh=new T.Mesh(mountainGeo,mat);mesh.position.set(opts.x||0,-8,baseZ+110);scene.add(mesh);
 return mesh;
}
function facadeTexture(seed,kind){
 const r=V.rng(seed),wall=['#a59480','#b4aa97','#ada89b','#9caaad','#82796e','#bbab8a'][kind%6];
 return V.surface(512,1024,(c,w,h)=>{
  c.fillStyle=wall;c.fillRect(0,0,w,h);
  for(let i=0;i<13000;i++){c.fillStyle=r()<.5?'rgba(23,21,19,.07)':'rgba(255,243,220,.06)';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*3);}
  const rows=8,cols=5,fh=112,cw=w/cols; 
  for(let k=0;k<rows;k++){
   const yy=k*fh+10;c.fillStyle='rgba(22,21,18,.18)';c.fillRect(0,yy+fh-4,w,3);
   for(let j=0;j<cols;j++){
    const x=j*cw+13,y=yy+12,ww=cw-26,hh=73;
    c.fillStyle='#4b4841';c.fillRect(x-4,y-4,ww+8,hh+8);
    c.fillStyle='#c9c7bd';c.fillRect(x-1,y-1,ww+2,hh+3);
    const grad=c.createLinearGradient(x,y,x+ww,y+hh);grad.addColorStop(0,'#6b8c9d');grad.addColorStop(.44,'#3f5863');grad.addColorStop(.47,'#344a55');grad.addColorStop(1,'#1e333b');
    c.fillStyle=grad;c.fillRect(x+2,y+2,ww-4,hh-4);
    if(r()<.27){c.fillStyle='rgba(217,208,176,.63)';c.fillRect(x+ww*.62,y+2,ww*.29,hh-6);}
    c.fillStyle='#b4b7b5';c.fillRect(x+ww*.49,y+1,2,hh-2);
    c.fillStyle='rgba(188,205,211,.28)';c.beginPath();c.moveTo(x+3,y+3);c.lineTo(x+ww*.75,y+3);c.lineTo(x+3,y+hh*.7);c.fill();
    c.fillStyle='#817b6e';c.fillRect(x-4,y+hh+4,ww+8,6);c.fillStyle='#d1c2a7';c.fillRect(x-4,y+hh+4,ww+8,2);
    if(kind%3!==1&&r()<.34){c.fillStyle='#7a7b76';c.fillRect(x-7,y+hh-4,ww+14,19);c.fillStyle='#b0a796';c.fillRect(x-7,y+hh+12,ww+14,5);for(let i=0;i<8;i++){c.fillStyle='#c3c3bc';c.fillRect(x-6+(ww+12)*i/8,y+hh-3,2,16);}}
   }
  }
  c.fillStyle='#776e60';c.fillRect(0,910,w,114);
  for(let j=0;j<5;j++){const x=j*cw+8;const gr=c.createLinearGradient(x,925,x+cw,1015);gr.addColorStop(0,'#678390');gr.addColorStop(.5,'#354b4e');gr.addColorStop(1,'#253d3e');c.fillStyle=gr;c.fillRect(x,925,cw-16,90);c.fillStyle='#b4b3a9';c.fillRect(x+cw*.4,925,3,90);}
 },1,1);
}
function urbanFill(scene,colliders,roads,bounds,reserved){
 const r=V.rng(439),houseMats=Array.from({length:6},(_,i)=>material(0xffffff,{map:facadeTexture(392+i,i),envMapIntensity:.12}));
 const roofs=material(0x575e5b),trim=material(0xb5aa95),glass=material(0x56727f,{roughness:.27,metalness:.25,envMapIntensity:.5});
 const filled=[],rows=Array.from({length:6},()=>[]),roof=[],ledges=[],base=[],glassList=[];
 const inRoad=(x,z,w,d)=>roads.some(a=>Math.abs(x-a)<7+w/2+4||Math.abs(z-a)<7+d/2+4);
 const blocked=(x,z,w,d)=>colliders.some(c=>x+w/2+3>c.minX&&x-w/2-3<c.maxX&&z+d/2+3>c.minZ&&z-d/2-3<c.maxZ)||reserved.some(p=>Math.abs(x-p.x)<w/2+6&&Math.abs(z-p.z)<d/2+6);
 // Fill otherwise empty perimeter parcels, preserving mission and vehicle paths.
 for(let z=-181;z<=183;z+=24)for(let x=-180;x<=182;x+=24){
  if(Math.abs(x)<28&&Math.abs(z)<28)continue;
  if(Math.abs(x)<130&&Math.abs(z)<130&&r()<.65)continue;
  const w=11+r()*8,d=12+r()*7,h=12+r()*16;
  if(inRoad(x,z,w,d)||blocked(x,z,w,d))continue;
  const k=Math.floor(r()*6);rows[k].push([x,h/2,z,w,h,d]);
  roof.push([x,h+.17,z,w+.35,.33,d+.35]);
  base.push([x,.35,z,w+.18,.7,d+.18]);
  for(let y=3.1;y<h-1;y+=3.25)ledges.push([x,y,z,w+.17,.135,d+.17]);
  // Recessed storefront glazing expressed as real shallow mesh.
  const streetSide=roads.reduce((p,a)=>Math.abs(x-a)<Math.abs(x-p)?a:p,roads[0]); 
  const sx=Math.sign(streetSide-x)||1;
  glassList.push([x+sx*(w/2+.04),1.65,z,.075,2.7,d*.68]);
  colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});
  filled.push([x,z,w,d,h]);
 }
 const box=new T.BoxGeometry(1,1,1);
 for(let i=0;i<rows.length;i++)inst(scene,box,houseMats[i],rows[i],true);
 inst(scene,box,roofs,roof,true);inst(scene,box,trim,base);inst(scene,box,trim,ledges);inst(scene,box,glass,glassList);
 return filled;
}
function grassTexture(){
 return V.surface(256,256,(c,w,h)=>{const r=V.rng(194),im=c.createImageData(w,h);for(let i=0;i<w*h;i++){const t=r();im.data.set([50+t*44,72+t*52,32+t*37,255],i*4);}c.putImageData(im,0,0);for(let i=0;i<4000;i++){c.fillStyle=r()<.5?'rgba(29,39,19,.29)':'rgba(155,162,94,.48)';c.fillRect(r()*w,r()*h,1,1+r()*3);}},1,1);
}
function roadTexture(){
 return V.surface(512,512,(c,w,h)=>{
  const r=V.rng(994),im=c.createImageData(w,h);
  for(let i=0;i<w*h;i++){const x=i%w,y=(i/w)|0;let v=56+(r()-.5)*35+Math.sin(x*.09+y*.07)*2+Math.cos(x*.025-y*.031)*3;im.data.set([v+2,v+3,v+4,255],i*4);}c.putImageData(im,0,0);
  for(let i=0;i<18000;i++){const v=60+r()*60;c.fillStyle='rgba('+v+','+v+','+v+',.4)';c.fillRect(r()*w,r()*h,1,1);}
  // Fine, irregular hairline cracks; no repeating wide dark bands.
  for(let j=0;j<8;j++){let x=r()*w,y=r()*h;c.strokeStyle='rgba(22,22,22,.28)';c.lineWidth=.65;c.beginPath();c.moveTo(x,y);for(let k=0;k<8;k++){x+=(r()-.5)*20;y+=(r()-.5)*25;c.lineTo(x,y);}c.stroke();}
 });
}
function grade(scene,renderer,sun,hemi,time,season,rain){
 const night=time==='night',dusk=time==='evening',winter=season==='winter';
 renderer.toneMappingExposure=night?.9:dusk?.96:rain?.9:.84;
 hemi.color.copy(linear(night?0x7297ca:dusk?0xc4c9f1:0xb8d7eb));
 hemi.groundColor.copy(linear(night?0x313745:0x776e56));
 hemi.intensity=night?.36:dusk?.72:.83;
 sun.color.copy(linear(night?0x94b5db:dusk?0xffb477:0xffefd7));
 sun.intensity=night?.35:dusk?2.3:rain?.7:2.3;
 scene.fog=new T.Fog(linear(night?0x36455b:dusk?0xb8a898:0xbbd2dd),night?85:150,night?410:900);
}
V.trees=trees;V.mountains=mountains;V.asphalt=roadTexture;
root.AlmatyDetail={inst,material,linear,urbanFill,grassTexture,grade,facadeTexture};
})(window);
