/* Original approximate visual reconstruction informed by OSM geometry and architectural references. */
(function(root){
'use strict';
const T=THREE,V=AlmatyVisuals,D=AlmatyDetail;
const lin=D.linear,mat=D.material;
function canvasPair(seed,kind='facade'){
 const r=V.rng(seed),w=512,h=512,a=document.createElement('canvas'),e=document.createElement('canvas');a.width=e.width=w;a.height=e.height=h;
 const c=a.getContext('2d'),m=e.getContext('2d');
 const wall=['#aa9a82','#b5ac99','#a9a393','#aaaeb0','#8e8376','#b9a77e'][seed%6];
 c.fillStyle=kind==='hotel'?'#585f61':kind==='office'?'#6b8993':kind==='masonry'?['#a18b74','#baa793','#a78267'][seed%3]:wall;c.fillRect(0,0,w,h);
 if(kind==='masonry'){for(let y=0;y<h;y+=16){c.strokeStyle='rgba(50,37,25,.18)';c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();for(let x=y%32?16:0;x<w;x+=32)c.fillRect(x,y,1,16);}}
 if(kind==='residential'){for(let y=0;y<h;y+=128){c.fillStyle='rgba(42,37,32,.14)';c.fillRect(0,y,w,3);}}
 if(kind==='office'){for(let y=0;y<h;y+=128){c.fillStyle='#5a676c';c.fillRect(0,y,w,7);}}m.fillStyle='#000';m.fillRect(0,0,w,h);
 for(let i=0;i<5000;i++){c.fillStyle=r()<.5?'rgba(35,24,15,.07)':'rgba(250,244,220,.07)';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*3);}
 const rows=4,cols=kind==='hotel'?2:kind==='office'?4:kind==='masonry'?5:4,fw=w/cols,fh=h/rows;
 for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
  const x=k*fw,y=j*fh,pad=kind==='hotel'?6:kind==='office'?5:kind==='masonry'?21:24,top=kind==='hotel'?4:kind==='office'?7:21,ww=fw-pad*2,hh=fh-top-(kind==='office'?5:kind==='residential'?32:23);
  c.fillStyle='#504a3e';c.fillRect(x+pad-3,y+top-3,ww+6,hh+6);
  const g=c.createLinearGradient(x,y,x+fw,y+fh);g.addColorStop(0,'#789cae');g.addColorStop(.42,'#426779');g.addColorStop(.55,'#344d59');g.addColorStop(1,'#1c343c');c.fillStyle=g;c.fillRect(x+pad,y+top,ww,hh);
  c.fillStyle='rgba(205,228,237,.25)';c.beginPath();c.moveTo(x+pad,y+top);c.lineTo(x+fw-pad,y+top);c.lineTo(x+pad,y+top+hh*.75);c.fill();
  c.fillStyle='#c5c0ac';c.fillRect(x+fw*.49,y+top,2,hh);c.fillRect(x+pad,y+top+hh*.38,ww,2);
  if(r()<.35){c.fillStyle='rgba(225,215,188,.46)';c.fillRect(x+pad+1,y+top+2,ww*.27,hh-3);}
  if(r()<.30){m.fillStyle=r()<.5?'#ffbf73':'#ffe4b2';m.fillRect(x+pad+2,y+top+2,ww-4,hh-4);m.fillStyle='#191510';m.fillRect(x+fw*.49,y+top,3,hh);m.fillRect(x+pad,y+top+hh*.38,ww,2);}
  c.fillStyle='#d1c1a5';c.fillRect(x+pad-3,y+top+hh+3,ww+6,3);c.fillStyle='rgba(37,30,22,.19)';c.fillRect(x,y+fh-5,fw,3);
  if(kind==='residential'&&r()<.60){c.fillStyle='#b9b4a8';c.fillRect(x+pad-4,y+top+hh-7,ww+8,7);c.fillStyle='#6d706c';for(let p=0;p<6;p++)c.fillRect(x+pad-3+p*(ww+5)/6,y+top+hh-15,2,10);}
 }
 function tex(x){const t=new T.CanvasTexture(x);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
 return [tex(a),tex(e)];
}
function facadeMat(seed,kind='facade'){
 const [map,emissiveMap]=canvasPair(seed,kind);
 return new T.MeshStandardMaterial({map,emissiveMap,emissive:0xffffff,emissiveIntensity:0,side:T.DoubleSide,roughness:['hotel','office'].includes(kind)?.30:.70,metalness:['hotel','office'].includes(kind)?.22:.01,envMapIntensity:['hotel','office'].includes(kind)?.5:.12});
}
function signTexture(s,bg='#d7c4a0',color='#2a2925'){
 const c=document.createElement('canvas');c.width=768;c.height=120;const ctx=c.getContext('2d');
 ctx.fillStyle=bg;ctx.fillRect(0,0,768,120);ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 58px system-ui,sans-serif';ctx.fillText(s,384,60,730);
 const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t;
}
function crown(scene,cx,cz,base,rx=15.4,rz=25.1){
 const geos=[[],[]],n=32;
 function point(t,r,y){return [cx+Math.cos(t)*rx*r,base+y,cz+Math.sin(t)*rz*r];}
 for(let i=0;i<n;i++){
  const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n,mid=(a+b)/2;
  const p=point(a,.95,89.5),q=point(b,.95,89.5),s=point(a,1.03,93.1),t=point(b,1.03,93.1),top=point(mid,.98,101.8),inset=point(mid,.76,94.2);
  geos[0].push(...p,...q,...s,...q,...t,...s,...s,...t,...top);
  geos[1].push(...s,...top,...inset,...top,...t,...inset);
 }
 const gold=mat(0xc4a35d,{metalness:.55,roughness:.35,side:T.DoubleSide,emissive:0xc49336,emissiveIntensity:0});
 const bronze=mat(0x8b713a,{metalness:.48,roughness:.42,side:T.DoubleSide});
 for(let i=0;i<2;i++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(geos[i],3));g.computeVertexNormals();const m=new T.Mesh(g,i?bronze:gold);m.castShadow=true;m.receiveShadow=true;scene.add(m);}
 return gold;
}
function hotelTower(scene,b,ground){
 const pts=b.polygon,cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cz=pts.reduce((s,p)=>s+p[1],0)/pts.length;
 // Preserve actual mapped roof proportions, model a 26-storey tower with deep sunshade bays.
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]),rx=(Math.max(...xs)-Math.min(...xs))/2*.93,rz=(Math.max(...zs)-Math.min(...zs))/2*.94;
 const center=[(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2],n=40,wallBase=ground+10.2,wallTop=ground+86.2,points=[];
 const tilt=-.09;
 for(let i=0;i<n;i++){const a=i*2*Math.PI/n,x=Math.cos(a)*rx,z=Math.sin(a)*rz;points.push([center[0]+x*Math.cos(tilt)-z*Math.sin(tilt),center[1]+x*Math.sin(tilt)+z*Math.cos(tilt)]);}
 const glass=facadeMat(81,'hotel'),endwall=facadeMat(54),sand=mat(0xcbbea3,{roughness:.78}),trim=mat(0xc5b590,{roughness:.65}),baseMat=mat(0x9b8b6d);
 const group=[{mat:glass,xyz:[],uv:[],id:[]},{mat:endwall,xyz:[],uv:[],id:[]}];
 const slabs=[],fins=[],band=[],roofPoints=points.map(p=>new T.Vector2(p[0],-p[1]));
 for(let i=0;i<n;i++){
  const a=points[i],b=points[(i+1)%n],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  const side=Math.abs(Math.cos((i+.5)*2*Math.PI/n))>.47, bucket=group[side?0:1],idx=bucket.xyz.length/3;
  bucket.xyz.push(a[0],wallBase,a[1],b[0],wallBase,b[1],a[0],wallTop,a[1],b[0],wallTop,b[1]);bucket.uv.push(0,0,length/(side?6.3:12),0,0,(wallTop-wallBase)/12.25,length/(side?6.3:12),(wallTop-wallBase)/12.25);bucket.id.push(idx,idx+1,idx+2,idx+1,idx+3,idx+2);
  const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2,angle=Math.atan2(-dz,dx),radx=(mx-center[0])/Math.max(1,Math.hypot(mx-center[0],mz-center[1])),radz=(mz-center[1])/Math.max(1,Math.hypot(mx-center[0],mz-center[1]));
  for(let y=wallBase+2.95;y<wallTop;y+=3.05)slabs.push([mx+radx*.10,y,mz+radz*.10,length+.08,.15,.40,angle]);
  if(side){const nx=(a[0]-center[0])/Math.hypot(a[0]-center[0],a[1]-center[1]),nz=(a[1]-center[1])/Math.hypot(a[0]-center[0],a[1]-center[1]);fins.push([a[0]+nx*.18,(wallBase+wallTop)/2,a[1]+nz*.18,.32,wallTop-wallBase,1.25,angle]);}
  band.push([mx,ground+85.9,mz,length+.1,1.2,.8,angle]);
 }
 for(const q of group){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));g.setIndex(q.id);g.computeVertexNormals();const m=new T.Mesh(g,q.mat);m.castShadow=true;m.receiveShadow=true;scene.add(m);}
 D.inst(scene,new T.BoxGeometry(1,1,1),trim,slabs,true);D.inst(scene,new T.BoxGeometry(1,1,1),sand,fins,true);D.inst(scene,new T.BoxGeometry(1,1,1),sand,band,true);
 for(const y of [ground+10.2,ground+13.25,ground+16.3,ground+86.2]){
  const q=points.map(p=>new T.Vector2(center[0]+(p[0]-center[0])*1.045,-(center[1]+(p[1]-center[1])*1.045)));
  const g=new T.ShapeGeometry(new T.Shape(q));g.rotateX(-Math.PI/2);g.translate(0,y,0);const m=new T.Mesh(g,y>ground+80?baseMat:trim);m.castShadow=true;m.receiveShadow=true;scene.add(m);
 }
 const sign=new T.Mesh(new T.PlaneGeometry(17,1.55),new T.MeshBasicMaterial({map:signTexture('QAZAQSTAN','#c2a15f','#282a28'),side:T.DoubleSide}));
 sign.position.set(-113.9,ground+7.75,-86);sign.rotation.y=-Math.PI/2;scene.add(sign);
 return {glass,endwall};
}

function palace(scene,b,ground){
 const p=b.polygon,cx=p.reduce((s,a)=>s+a[0],0)/p.length,cz=p.reduce((s,a)=>s+a[1],0)/p.length;
 // Main roof outline follows the OSM footprint. Inset glazed mass sits beneath the cantilevered roof.
 const shrink=(s)=>p.map(q=>[cx+(q[0]-cx)*s,cz+(q[1]-cz)*s]);
 const shape=(pts,y)=>{const g=new T.ShapeGeometry(new T.Shape(pts.map(q=>new T.Vector2(q[0],-q[1]))));g.rotateX(-Math.PI/2);g.translate(0,y,0);return g;};
 const box=(pts,y0,y1,material,scaleU=4,scaleV=4)=>{
  const xyz=[],uv=[],ids=[];
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=xyz.length/3;xyz.push(a[0],y0,a[1],b[0],y0,b[1],a[0],y1,a[1],b[0],y1,b[1]);uv.push(0,0,l/scaleU,0,0,(y1-y0)/scaleV,l/scaleU,(y1-y0)/scaleV);ids.push(k,k+1,k+2,k+1,k+3,k+2);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();const mesh=new T.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
 };
 const stone=mat(0xa48e75),glass=facadeMat(67,'hotel'),roofGold=mat(0xe3c994,{map:V.surface(256,128,(c,w,h)=>{c.fillStyle='#a97e3b';c.fillRect(0,0,w,h);for(let y=5;y<h;y+=11){c.fillStyle='#dbc088';c.fillRect(0,y,w,2);for(let x=4;x<w;x+=23){c.fillStyle='#f0d8a3';c.fillRect(x,y+3,12,4);}}}),metalness:.36,roughness:.48,side:T.DoubleSide,emissive:0xaa7724,emissiveIntensity:0}),roofTop=mat(0x8b8980,{side:T.DoubleSide});
 const stepped=shrink(.92),body=shrink(.84),roofBottom=shrink(.88);
 const plinth=new T.Mesh(shape(stepped,ground+1.2),stone);plinth.receiveShadow=true;scene.add(plinth);box(stepped,ground-.4,ground+1.2,stone);
 box(body,ground+1.2,ground+10.5,glass,8,12);
 // Broad golden sloped cantilever, not an ordinary vertical box.
 const xyz=[],ids=[],uv=[];
 for(let i=0;i<p.length;i++){let j=(i+1)%p.length,k=xyz.length/3; xyz.push(roofBottom[i][0],ground+10.2,roofBottom[i][1],roofBottom[j][0],ground+10.2,roofBottom[j][1],p[i][0],ground+14.7,p[i][1],p[j][0],ground+14.7,p[j][1]);const len=Math.hypot(p[j][0]-p[i][0],p[j][1]-p[i][1]);uv.push(0,0,len/8,0,0,1,len/8,1);ids.push(k,k+1,k+2,k+1,k+3,k+2);}
 const roofg=new T.BufferGeometry();roofg.setAttribute('position',new T.Float32BufferAttribute(xyz,3));roofg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));roofg.setIndex(ids);roofg.computeVertexNormals();const roof=new T.Mesh(roofg,roofGold);roof.castShadow=true;scene.add(roof);
 const top=new T.Mesh(shape(p,ground+14.7),roofTop);top.castShadow=true;scene.add(top);
 // Roof fascia ribs and wide stone columns, visible at pedestrian level.
 const ribs=[],columns=[],darkLines=[];
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<12)continue;const dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,ang=Math.atan2(-dz,dx);
  for(let k=1;k<l-1;k+=1.8){const t=k/l,x=a[0]+dx*k,z=a[1]+dz*k;const sx=roofBottom[i][0]+(roofBottom[(i+1)%p.length][0]-roofBottom[i][0])*t,sz=roofBottom[i][1]+(roofBottom[(i+1)%p.length][1]-roofBottom[i][1])*t;const len=Math.hypot(x-sx,z-sz,4.5);const midx=(x+sx)/2,midz=(z+sz)/2;ribs.push([x,ground+14.65,z,.12,.11,.38,ang]);}
  for(let k=8;k<l-8;k+=13){const t=k/l,a0=body[i],a1=body[(i+1)%p.length];columns.push([a0[0]+(a1[0]-a0[0])*t,ground+5.7,a0[1]+(a1[1]-a0[1])*t,1.05,9.2,1.05,ang]);}
 }
 D.inst(scene,new T.BoxGeometry(1,1,1),stone,columns,true);D.inst(scene,new T.BoxGeometry(1,1,1),mat(0xd8c58c,{metalness:.34}),ribs);
 return {glass,roofGold};
}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'rgba(255,218,157,0.85)');g.addColorStop(.25,'rgba(255,199,113,0.42)');g.addColorStop(.65,'rgba(231,148,66,0.16)');g.addColorStop(1,'rgba(220,130,40,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
root.AlmatyLandmarks={facadeMat,hotelTower,crown,palace,signTexture,glowTexture};
})(window);
