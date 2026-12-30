(function(root){
'use strict';
function build({scene,renderer,camera,sun,hemi,sky,lighting,data}){
const T=THREE,V=AlmatyVisuals,D=AlmatyDetail,L=AlmatyLandmarks,G=AlmatyTerrain,A=AlmatyVehicles,S=AlmatyStreetLife,H=G.height;
let day='day',rain=false,eco=false;
const luminous=[],nightLights=[],nightPools=[];let nightUpdate=()=>{},weatherSurface=()=>{};
function segmentDist(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-(a[0]+t*dx),z-(a[1]+t*dz));}
const [lo,hi]=data.bounds, W=hi[0]-lo[0], DEP=hi[1]-lo[1];
const terrainMesh=G.nearMesh(scene);G.distant(scene,.25,690);
// Single buffered ribbon per material, actual OSM center lines with tag-derived widths.
const roads=data.roads, drive=roads.filter(r=>r.drive), segs=drive.flatMap(r=>r.segments.map(s=>({a:s[0],b:s[1],r})));
const roadMat=new T.MeshStandardMaterial({map:V.asphalt(),roughness:.92,envMapIntensity:.25});
const curbMat=D.material(0x9d998f,{roughness:.96});
const pathMat=D.material(0xa39c90,{roughness:.95});
const markMat=new T.MeshStandardMaterial({color:0xdedbd1,roughness:.85});
const rainN=410,rainRandom=V.rng(915),rainPos=new Float32Array(rainN*6),rainDrops=[];
const rainGeo=new T.BufferGeometry();rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3));
const rainMesh=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd4e7ef,transparent:true,opacity:.35,depthWrite:false,fog:false}));rainMesh.frustumCulled=false;rainMesh.visible=false;scene.add(rainMesh);
for(let i=0;i<rainN;i++)rainDrops.push({x:(rainRandom()-.5)*34,y:rainRandom()*19-3,z:(rainRandom()-.5)*32,fall:10+rainRandom()*10,len:.31+rainRandom()*.42});
weatherSurface=()=>{roadMat.roughness=rain?.24:.92;roadMat.metalness=rain?.18:0;roadMat.envMapIntensity=rain?.95:.25;roadMat.color.setHex(rain?0x71818b:0xffffff);curbMat.roughness=rain?.52:.96;pathMat.roughness=rain?.48:.95;rainMesh.visible=rain;};
function animateRain(dt){rainMesh.position.copy(camera.position);if(!rain)return;rainGeo.setDrawRange(0,eco?380:rainN*2);for(let i=0;i<rainN;i++){let q=rainDrops[i];q.y-=q.fall*dt;q.x+=dt*1.8;if(q.y<-4){q.y=15+rainRandom()*3;q.x=(rainRandom()-.5)*34;q.z=(rainRandom()-.5)*32;}const k=i*6;rainPos[k]=q.x;rainPos[k+1]=q.y;rainPos[k+2]=q.z;rainPos[k+3]=q.x+.07;rainPos[k+4]=q.y+q.len;rainPos[k+5]=q.z-.025;}rainGeo.attributes.position.needsUpdate=true;}

function ribbonBatch(items,material,y,extra=0,mark=false){
 const vertices=[],uvs=[],idx=[];
 function quad(a,b,width){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.01)return;
  const nx=-dz/l,nz=dx/l,n=Math.max(1,Math.ceil(width/2.4));
  for(let k=0;k<n;k++){const s0=(k/n-.5)*width,s1=((k+1)/n-.5)*width,i=vertices.length/3;
   const pts=[[a[0]+nx*s0,a[1]+nz*s0],[a[0]+nx*s1,a[1]+nz*s1],[b[0]+nx*s0,b[1]+nz*s0],[b[0]+nx*s1,b[1]+nz*s1]];
   for(const [x,z] of pts)vertices.push(x,H(x,z)+y,z);
   for(const [x,z] of pts)uvs.push(x/5,z/5);idx.push(i,i+2,i+1,i+1,i+2,i+3);
  }
 }
 for(const r of items)for(const [a,b] of r.segments){
   if(mark){
      if(r.lanes<2||r.kind==='service')continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);for(let lane=1;lane<r.lanes;lane++){const off=r.width*(lane/r.lanes-.5),ox=-dz/l*off,oz=dx/l*off;for(let j=2;j<l-2;j+=8)quad([a[0]+dx*j/l+ox,a[1]+dz*j/l+oz],[a[0]+dx*Math.min(j+3,l-1)/l+ox,a[1]+dz*Math.min(j+3,l-1)/l+oz],.12);}
   }else {const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/5));for(let j=0;j<n;j++)quad([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n],r.width+extra);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeVertexNormals();
 const m=new T.Mesh(g,material);m.receiveShadow=true;material.side=T.DoubleSide;scene.add(m);return m;
}
ribbonBatch(drive,curbMat,.045,3.3);ribbonBatch(drive,roadMat,.155);
ribbonBatch(roads.filter(r=>!r.drive),pathMat,.05);ribbonBatch(drive,markMat,.205,0,true);
// Round caps fill ribbon junctions and preserve corners.
let joints=new Map();
for(const {a,b,r} of segs)for(const p of [a,b]){const k=p.join(',');joints.set(k,Math.max(joints.get(k)||0,r.width/2));}
{
 const xyz=[],uv=[],ids=[];
 for(const [k,rad] of joints){const [x,z]=k.split(',').map(Number),n=16,idx=xyz.length/3;xyz.push(x,H(x,z)+.145,z);uv.push(.5,.5);for(let j=0;j<=n;j++){const ang=j*2*Math.PI/n,a=x+Math.cos(ang)*rad,b=z+Math.sin(ang)*rad;xyz.push(a,H(a,b)+.145,b);uv.push(.5+.5*Math.cos(ang),.5+.5*Math.sin(ang));if(j<n)ids.push(idx,idx+j+2,idx+j+1);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();const m=new T.Mesh(g,roadMat);m.receiveShadow=true;scene.add(m);
}
function shapeGeometry(poly,y,holes=[],drape=false){
 const outer=poly.map(p=>new T.Vector2(p[0],-p[1]));
 const shape=new T.Shape(outer);
 for(const h of holes)shape.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],-p[1]))));
 const geo=new T.ShapeGeometry(shape);geo.rotateX(-Math.PI/2);geo.translate(0,y,0);if(drape){const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,H(p.getX(i),p.getZ(i))+y);geo.computeVertexNormals();}return geo;
}
const grassMat=D.material(0x668054,{roughness:1});
{const chunks=new Map();for(const p of data.green){if(p.polygon.length<3)continue;const g=shapeGeometry(p.polygon,.02,[],true),key=Math.floor(p.polygon[0][0]/120)+','+Math.floor(p.polygon[0][1]/120);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(g);}
 for(const list of chunks.values()){const xyz=[],ids=[];for(const g of list){const p=g.attributes.position,off=xyz.length/3;for(let i=0;i<p.count;i++)xyz.push(p.getX(i),p.getY(i),p.getZ(i));if(g.index)for(let i=0;i<g.index.count;i++)ids.push(off+g.index.getX(i));else for(let i=0;i<p.count;i++)ids.push(off+i);g.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ids);g.computeVertexNormals();const m=new T.Mesh(g,grassMat);m.receiveShadow=true;scene.add(m);}}
const wallMats=Array.from({length:12},(_,i)=>L.facadeMat(i+25, ['facade','residential','masonry','office'][i%4]));luminous.push(...wallMats);const hotelGlass=L.facadeMat(81,'hotel');luminous.push(hotelGlass);
const roofMat=D.material(0x626761,{roughness:.94,side:T.DoubleSide});
function wallGeometry(poly,height,base=0,us=12,vs=12.4){
 const vertices=[],uv=[],ind=[];
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),j=vertices.length/3;if(l<.04)continue;
  vertices.push(a[0],base,a[1],b[0],base,b[1],a[0],height,a[1],b[0],height,b[1]);const u=Math.max(.02,l/us),v=(height-base)/vs;
  uv.push(0,0,u,0,0,v,u,v);ind.push(j,j+1,j+2,j+1,j+3,j+2);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
}
const batches=new Map(), materialCache=new Map();
function addBatch(geo,mat){
 if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(geo);
}
function taggedMaterial(hex,isGlass=false){
 const c=/^#[0-9a-f]{6}$/i.test(hex)?hex:'#d3c7b0', k=c+'|'+isGlass;
 if(!materialCache.has(k)){materialCache.set(k,D.material(c,{roughness:isGlass?.22:.77,metalness:isGlass?.45:.05,envMapIntensity:isGlass?.6:.13,side:T.DoubleSide}));}
 return materialCache.get(k);
}
const hotelBase=H(-68.2,-83.7);let hotelParts=0;
function hotelPart(b){return b.part&&/^(w142099|w145307|w145390)/.test(b.id);}
for(let i=0;i<data.buildings.length;i++){
 const b=data.buildings[i],p=b.polygon,h=b.height,base=Math.min(h-.05,b.minHeight||0);
 if(p.length<3||b.render===false)continue;
 const cx=p.reduce((v,q)=>v+q[0],0)/p.length,cz=p.reduce((v,q)=>v+q[1],0)/p.length,hotel=hotelPart(b);
 const floor=hotel?hotelBase:H(cx,cz),bottom=base>.01?floor+base:Math.min(floor-.25,...p.map(q=>H(q[0],q[1])-.12));
 if(b.id==='w53280121'){const pal=L.palace(scene,b,floor);luminous.push(pal.glass,pal.roofGold);continue;}
 const classIdx=b.kind==='apartments'?(i%3)*4+1:b.kind==='office'||h>27?(i%3)*4+3:h<12?(i%3)*4+2:(i%3)*4;
 let wall=wallMats[classIdx];if(hotel){hotelParts++;if(h>=80)continue;wall=b.material==='glass'?hotelGlass:taggedMaterial(b.color||'#c8b995');}else if(b.material==='glass')wall=hotelGlass;
 const roof=b.part&&b.roofColor?taggedMaterial(b.roofColor):roofMat,us=hotel&&b.material==='glass'?6.4:12;
 addBatch(wallGeometry(p,floor+h,bottom,us,12.4),wall);
 for(const hole of b.holes||[])addBatch(wallGeometry(hole,floor+h,bottom,us,12.4),wall);
 addBatch(shapeGeometry(p,floor+h,b.holes),roof);
}
for(const [mat,list] of batches){
 const xyz=[],uv=[],indices=[];
 for(const g of list){const p=g.attributes.position,u=g.attributes.uv,off=xyz.length/3;for(let i=0;i<p.count;i++){xyz.push(p.getX(i),p.getY(i),p.getZ(i));uv.push(u?u.getX(i):0,u?u.getY(i):0);}
  if(g.index)for(let i=0;i<g.index.count;i++)indices.push(off+g.index.getX(i));else for(let i=0;i<p.count;i++)indices.push(off+i);g.dispose();}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;scene.add(m);
}
const tower=L.hotelTower(scene,data.buildings.find(b=>b.id==='w1420996634'),hotelBase);const crownMat=L.crown(scene,-68.2,-83.7,hotelBase);luminous.push(crownMat,tower.glass,tower.endwall);
const r=V.rng(721),treePositions=[...data.trees];
function inPoly(pos,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if(((a[1]>pos[1])!==(b[1]>pos[1]))&&(pos[0]<(b[0]-a[0])*(pos[1]-a[1])/(b[1]-a[1])+a[0]))yes=!yes;}return yes;}
for(const {polygon:p} of data.green){const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]),x0=Math.min(...xs),z0=Math.min(...zs),x1=Math.max(...xs),z1=Math.max(...zs);
 const n=Math.min(10,Math.floor((x1-x0)*(z1-z0)/140));for(let k=0;k<n;k++){const q=[x0+r()*(x1-x0),z0+r()*(z1-z0)];if(inPoly(q,p)&&!data.buildings.some(b=>inPoly(q,b.polygon)))treePositions.push(q);}}
// Nearby spatial buckets keep collision and sidewalk tests inexpensive on the expanded sector.
const gridSize=32,buildingGrid=new Map(),roadGrid=new Map(),cell=(x,z)=>Math.floor(x/gridSize)+','+Math.floor(z/gridSize);
function indexBox(grid,item,x0,z0,x1,z1){for(let x=Math.floor(x0/gridSize);x<=Math.floor(x1/gridSize);x++)for(let z=Math.floor(z0/gridSize);z<=Math.floor(z1/gridSize);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(item);}}
for(const b of data.buildings){if(b.render===false||b.minHeight>=2)continue;const xs=b.polygon.map(q=>q[0]),zs=b.polygon.map(q=>q[1]);indexBox(buildingGrid,b,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs));}
for(const q of segs){const r=q.r.width/2+6;indexBox(roadGrid,q,Math.min(q.a[0],q.b[0])-r,Math.min(q.a[1],q.b[1])-r,Math.max(q.a[0],q.b[0])+r,Math.max(q.a[1],q.b[1])+r);}
const clearAt=q=>!(buildingGrid.get(cell(...q))||[]).some(b=>inPoly(q,b.polygon)&&!(b.holes||[]).some(h=>inPoly(q,h)));
const farFromRoad=(q,clearance=1.2)=>!(roadGrid.get(cell(...q))||[]).some(({a,b,r})=>segmentDist(q[0],q[1],a,b)<r.width/2+clearance);
const inside=(q,margin=0)=>q[0]>=lo[0]+margin&&q[0]<=hi[0]-margin&&q[1]>=lo[1]+margin&&q[1]<=hi[1]-margin;
function safeFootprint(q,radius=.6){
 if(!inside(q,radius+.5)||!farFromRoad(q,radius+.35)||!clearAt(q))return false;
 // Sample the complete boundary as well as centre; radius covers the object horizontally.
 for(let j=0;j<16;j++){const a=j*Math.PI/8;for(const k of [.5,1])if(!clearAt([q[0]+Math.cos(a)*radius*k,q[1]+Math.sin(a)*radius*k]))return false;}
 return true;
}
const fixedProps=[];
function reserveProp(q,radius,kind){if(!safeFootprint(q,radius))return false;fixedProps.push({x:q[0],z:q[1],radius,kind});return true;}
const lamps=[],arms=[],heads=[],vergeTrees=[];
for(const {a,b,r:rd} of segs){if(rd.width<10)continue;const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<8)continue;
 for(let u=6;u<l-4;u+=13){
  for(const side of [-1,1]){
   const off=side*(rd.width/2+3.4),q=[a[0]+dx*u/l-dz/l*off,a[1]+dz*u/l+dx/l*off];
   if(!clearAt(q)||!farFromRoad(q)||treePositions.some(p=>Math.hypot(q[0]-p[0],q[1]-p[1])<6))continue;
   vergeTrees.push(q);treePositions.push(q);
   if(Math.round(u/13)%3===0){const t=[q[0]+dx/l*3,q[1]+dz/l*3];if(reserveProp(t,.22,"фонарь")){lamps.push([t[0],3.9,t[1],.075,7.8,.075]);const angle=Math.atan2(-dz*side,dx*side);arms.push([t[0]+dz/l*side*.7,7.6,t[1]-dx/l*side*.7,.085,.085,1.7,angle]);heads.push([t[0]+dz/l*side*1.5,7.55,t[1]-dx/l*side*1.5,.35,.16,.65,angle]);}}
  }
 }
}
const safeTrees=treePositions.filter(q=>reserveProp(q,.32,"дерево"));const trees=V.trees(scene,safeTrees.map(q=>[q[0],q[1],H(q[0],q[1])]));
const lampMetal=D.material(0x585f61,{metalness:.35,roughness:.5}),lampBulb=D.material(0xe5d8b9,{emissive:0xffbd6f,emissiveIntensity:0});luminous.push(lampBulb);
for(const arr of [lamps,arms,heads])for(const a of arr)a[1]+=H(a[0],a[2]);
D.inst(scene,new T.CylinderGeometry(1,1,1,6),lampMetal,lamps);D.inst(scene,new T.BoxGeometry(1,1,1),lampMetal,arms);D.inst(scene,new T.BoxGeometry(1,1,1),lampBulb,heads);
// Ground-projected illumination for all mapped street lamps; actual local lights are pooled.
const glow=L.glowTexture(),gx=[],gu=[],gi=[];
for(const a of heads){const [x,_,z]=a,rad=8,idx=gx.length/3;gx.push(x,H(x,z)+.24,z);gu.push(.5,.5);for(let i=0;i<=20;i++){const t=i*2*Math.PI/20,dx=Math.cos(t),dz=Math.sin(t);gx.push(x+dx*rad,H(x+dx*rad,z+dz*rad)+.24,z+dz*rad);gu.push(.5+dx*.5,.5+dz*.5);if(i<20)gi.push(idx,idx+i+2,idx+i+1);}}
if(gx.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(gx,3));g.setAttribute('uv',new T.Float32BufferAttribute(gu,2));g.setIndex(gi);const m=new T.Mesh(g,new T.MeshBasicMaterial({map:glow,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending,side:T.DoubleSide}));m.visible=false;scene.add(m);nightPools.push(m);}
const localLights=[];for(let i=0;i<3;i++){const ll=new T.PointLight(0xffc180,1.6,24,1.7);ll.visible=false;scene.add(ll);localLights.push(ll);nightLights.push(ll);}
const headlight=new T.SpotLight(0xffefd2,3,30,Math.PI/6,.5,1.4);headlight.visible=false;scene.add(headlight,headlight.target);nightLights.push(headlight);


const streets=S.city(scene,data,segs,H,clearAt,farFromRoad,safeFootprint),shops=S.commerce(scene,data,segs,H,clearAt);
// Graph routing from actual shared OSM road vertices. A pilot delivery uses reachable road junctions.
const graph=new Map(),verts=new Map();
function edge(a,b){const ka=a.join(','),kb=b.join(',');verts.set(ka,a);verts.set(kb,b);if(!graph.has(ka))graph.set(ka,[]);graph.get(ka).push([kb,Math.hypot(a[0]-b[0],a[1]-b[1])]);}
const routeSegs=segs.filter(({a,b,r})=>r.kind!=='service'&&r.name&&Array.from({length:Math.max(2,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3)+1)},(_,i)=>i/Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3))).every(t=>clearAt([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])));
for(const {a,b,r} of routeSegs){edge(a,b);if(!r.oneway)edge(b,a);}
const nearest=(p)=>[...verts].sort((a,b)=>Math.hypot(a[1][0]-p[0],a[1][1]-p[1])-Math.hypot(b[1][0]-p[0],b[1][1]-p[1]))[0][0];
const originKey=nearest([-149.7,-73.36]),start=verts.get(originKey), dist=new Map([[originKey,0]]),previous=new Map(),pending=new Set([originKey]);
while(pending.size){let u=[...pending].sort((a,b)=>dist.get(a)-dist.get(b))[0];pending.delete(u);for(const [v,w] of graph.get(u)||[]){let d=dist.get(u)+w;if(d<(dist.get(v)??Infinity)){dist.set(v,d);previous.set(v,u);pending.add(v);}}}
const segKey=(a,b)=>a.join(',')+'|'+b.join(','),roadLookup=new Map();
for(const {a,b,r} of routeSegs){roadLookup.set(segKey(a,b),r);if(!r.oneway)roadLookup.set(segKey(b,a),r);}
function makePath(points){
 const cumulative=[0],lookups=[];for(let i=1;i<points.length;i++){cumulative.push(cumulative[i-1]+Math.hypot(points[i][0]-points[i-1][0],points[i][1]-points[i-1][1]));lookups.push(roadLookup.get(segKey(points[i-1],points[i])));}
 return {points,cumulative,lookups,length:cumulative[cumulative.length-1]};
}
function pathPoint(path,distance,offset=null){
 const {points,cumulative,lookups,length}=path;let d=Math.max(0,Math.min(length,distance)),i=0;while(i<cumulative.length-2&&cumulative[i+1]<d)i++;
 const a=points[i],b=points[i+1],l=cumulative[i+1]-cumulative[i]||1,t=(d-cumulative[i])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,rd=lookups[i];
 const width=rd?.width||6.8;
 const laneOff=r=>{const w=r?.width||6.8,n=r?.lanes||2;return n===1?0:Math.max(0,Math.min(w*.5-1.05,w*.5-w/n*.5));};
 let off=offset??laneOff(rd),ux=dx,uz=dz;
 // Retain full lane spacing at ordinary intermediate OSM vertices.
 if(i>0){const prev=points[i-1],ll=Math.hypot(a[0]-prev[0],a[1]-prev[1])||1,m=.5*Math.max(0,1-(d-cumulative[i])/7);
  ux+=m*((a[0]-prev[0])/ll-dx);uz+=m*((a[1]-prev[1])/ll-dz);if(offset===null)off+=m*(laneOff(lookups[i-1])-off);}
 if(i<lookups.length-1){const after=points[i+2],ll=Math.hypot(after[0]-b[0],after[1]-b[1])||1,m=.5*Math.max(0,1-(cumulative[i+1]-d)/7);
  ux+=m*((after[0]-b[0])/ll-dx);uz+=m*((after[1]-b[1])/ll-dz);if(offset===null)off+=m*(laneOff(lookups[i+1])-off);}
 const norm=Math.hypot(ux,uz)||1;ux/=norm;uz/=norm;
 const x=a[0]+(b[0]-a[0])*t-uz*off,z=a[1]+(b[1]-a[1])*t+ux*off;
 return{x,z,a:Math.atan2(-ux,-uz),dx:ux,dz:uz,width};
}
const random=V.rng(1400),nodes=[...graph.keys()].filter(k=>(graph.get(k)||[]).some(([v,d])=>(roadLookup.get(k+'|'+v)?.width||0)>=6));
function newPath(first,last=null){
 let keys=[first],at=first,prev=last,meters=0;
 for(let i=0;i<100&&meters<390;i++){
  let options=(graph.get(at)||[]).filter(([v,d])=>(roadLookup.get(at+'|'+v)?.width||0)>=5.2&&v!==prev);
  if(!options.length){options=(graph.get(at)||[]).filter(([v,d])=>(roadLookup.get(at+'|'+v)?.width||0)>=5.2);}
  if(!options.length)break;
  let chosen=options[Math.floor(random()*options.length)];if(options.length>1&&keys.includes(chosen[0]))chosen=options.find(x=>!keys.includes(x[0]))||chosen;
  prev=at;at=chosen[0];keys.push(at);meters+=chosen[1];
 }
 if(keys.length<2)return null;return makePath(keys.map(k=>verts.get(k)));
}
function alignVehicle(obj,x,z,angle,wb=1.43,width=.86){
 const dx=-Math.sin(angle),dz=-Math.cos(angle),rx=Math.cos(angle),rz=-Math.sin(angle);
 const fy=H(x+dx*wb,z+dz*wb),by=H(x-dx*wb,z-dz*wb),ry=H(x+rx*width,z+rz*width),ly=H(x-rx*width,z-rz*width);
 obj.position.set(x,(fy+by+ry+ly)*.25+.21,z);obj.rotation.order='YXZ';obj.rotation.y=angle;obj.rotation.x=Math.atan2(fy-by,2*wb);obj.rotation.z=Math.atan2(ry-ly,2*width);
}

const reachable=routeSegs.filter(s=>dist.has(s.a.join(','))&&dist.has(s.b.join(',')));
const candidates=[];for(const s of reachable){const {a,b,r}=s,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1)continue;for(let t=.15;t<=.85;t+=Math.min(.35,8/len)){let x=a[0]+dx*t,z=a[1]+dz*t;if(x<lo[0]+12||x>hi[0]-12||z<lo[1]+12||z>hi[1]-12)continue;for(const off of [0,Math.min(3,r.width*.3),-Math.min(3,r.width*.3)]){const q={x:x-dz/len*off,z:z+dx/len*off,a:Math.atan2(-dx,-dz),s};if(clearAt([q.x,q.z]))candidates.push(q);}}}
function nearestPoint(x,z,street=null){let pool=street?candidates.filter(c=>c.s.r.name?.toLowerCase().includes(street)):candidates;if(!pool.length)pool=candidates;return pool.reduce((best,q)=>!best||Math.hypot(q.x-x,q.z-z)<Math.hypot(best.x-x,best.z-z)?q:best,null);}
const spawn=nearestPoint(-149.7,-73.36,'достык')||nearestPoint(-149.7,-73.36);
function relocate(o,{street=null,x=o.x*2.45,z=o.z*2.45}={}){const q=nearestPoint(x,z,street);if(q){o.x=q.x;o.z=q.z;}return o;}
// All gameplay fixtures are placed off the union of every roadway, including junctions.
function placeVerge(o,radius=.6,kind='точка',options={}){
 const x=options.x??o.x*2.45,z=options.z??o.z*2.45,street=options.street||null;
 const pool=reachable.map(s=>{const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1],l=Math.hypot(dx,dz)||1,t=Math.max(0,Math.min(1,((x-s.a[0])*dx+(z-s.a[1])*dz)/(l*l)));return {s,dx:dx/l,dz:dz/l,l,t,d:segmentDist(x,z,s.a,s.b)+(street&&!s.r.name?.toLowerCase().includes(street)?45:0)};}).sort((a,b)=>a.d-b.d);
 let best=null;
 for(const v of pool){if(best&&v.d>best.score+20)break;if(v.l<2)continue;
  const {s,dx,dz,l,t}=v;
  for(const shift of [0,-3,3,-7,7,-12,12,-18,18]){
   const u=Math.max(.04,Math.min(.96,t+shift/l)),px=s.a[0]+dx*l*u,pz=s.a[1]+dz*l*u;
   for(const side of [-1,1])for(const extra of [.55,1.5,2.8,4.5]){
    const off=s.r.width*.5+radius+extra,q=[px-dz*side*off,pz+dx*side*off];
    if(!safeFootprint(q,radius))continue;
    // Do not overlap other fixed fixtures or signal poles.
    const occupied=[...fixedProps,...streets.propFootprints];
    if(occupied.some(p=>Math.hypot(p.x-q[0],p.z-q[1])<p.radius+radius+.25))continue;
    const score=Math.hypot(q[0]-x,q[1]-z)+(street&&!s.r.name?.toLowerCase().includes(street)?45:0);
    if(!best||score<best.score)best={q,score,angle:Math.atan2(dx,dz),side};
   }
  }
 }
 if(!best)return false;
 o.x=best.q[0];o.z=best.q[1];o.propAngle=best.angle;
 reserveProp(best.q,radius,kind);return true;
}

function nearestStreet(x,z){let best=null,d=Infinity;for(const s of segs){if(!s.r.name)continue;const dd=segmentDist(x,z,s.a,s.b);if(dd<d){d=dd;best=s;}}return best?.r.name||'Городской проезд';}
function paintMap(ctx,S,toM){ctx.strokeStyle='rgba(148,163,184,0.45)';ctx.lineWidth=Math.max(.6,S/125);ctx.beginPath();for(const {a,b} of segs){ctx.moveTo(toM(a[0]),toM(a[1]));ctx.lineTo(toM(b[0]),toM(b[1]));}ctx.stroke();}
function atmosphere(state){day=state.timeOfDay;rain=state.rain&&state.season!=='winter';eco=state.gfx==='low';const season=state.season;sky.apply(day,season,state.rain);lighting.update(day,season,state.rain);D.grade(scene,renderer,sun,hemi,day,season,state.rain);weatherSurface();trees?.apply(season);if(trees?.foliage)trees.foliage.castShadow=!eco;terrainMesh.material.color.copy(D.linear(season==='winter'?0xe1e7e9:season==='autumn'?0xbbaa90:0xb0a99a));if(season==='winter')roadMat.color.setHex(0xcbd3d9);const night=day==='night',dusk=day==='evening';for(const m of luminous)m.emissiveIntensity=night?1.2:dusk?.25:0;for(const q of nightPools){q.visible=night||dusk;q.material.opacity=night?.62:.24;}for(const light of nightLights)light.visible=night||dusk;A.illumination(night,dusk);}
let lastLights=0;
function tick(dt,player){streets.update(dt);animateRain(dt);const px=player.x,pz=player.z,py=H(px,pz);headlight.position.set(px-Math.sin(player.angle)*1.8,py+.9,pz-Math.cos(player.angle)*1.8);headlight.target.position.set(px-Math.sin(player.angle)*18,H(px-Math.sin(player.angle)*18,pz-Math.cos(player.angle)*18),pz-Math.cos(player.angle)*18);lastLights+=dt;if(lastLights>.25&&day!=='day'){lastLights=0;const near=[...heads].sort((a,b)=>Math.hypot(a[0]-px,a[2]-pz)-Math.hypot(b[0]-px,b[2]-pz)).slice(0,3);near.forEach((a,i)=>localLights[i].position.set(a[0],a[1]-.3,a[2]));}}
function newTrafficPath(){for(let i=0;i<40;i++){const p=newPath(nodes[Math.floor(random()*nodes.length)]);if(p&&p.length>40)return p;}return null;}
const walkPaths=[];
function walkable(q){return inside(q,.7)&&clearAt(q)&&farFromRoad(q,.52);}
function addWalk(a,b,mapped){
 const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<5||l>140)return;
 // Split long segments into contiguous walkable stretches, rather than losing a whole sidewalk at crossings.
 const steps=Math.ceil(l/1.25);let start=null;
 for(let j=0;j<=steps;j++){const t=j/steps,q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];const ok=walkable(q);
  if(ok&&start===null)start=t;
  if((!ok||j===steps)&&start!==null){const end=ok?t:(j-1)/steps,span=(end-start)*l;if(span>=7){const p=[a[0]+(b[0]-a[0])*start,a[1]+(b[1]-a[1])*start],v=[a[0]+(b[0]-a[0])*end,a[1]+(b[1]-a[1])*end];walkPaths.push({a:p,b:v,l:span,mapped,mid:[(p[0]+v[0])/2,(p[1]+v[1])/2]});}start=null;}
 }
}
for(const rd of roads.filter(r=>!r.drive&&['footway','pedestrian','path'].includes(r.kind)))for(const [a,b] of rd.segments)addWalk(a,b,true);
for(const {a,b,r} of segs){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<9||r.width<4.2)continue;
 for(const side of [-1,1]){const off=(r.width*.5+1.8)*side,nx=-dz/l,nz=dx/l;addWalk([a[0]+nx*off,a[1]+nz*off],[b[0]+nx*off,b[1]+nz*off],false);}
}
function sidewalk(origin=null,min=0,max=Infinity,avoid=[]){
 const choices=walkPaths.filter(p=>{const d=origin?Math.hypot(p.mid[0]-origin.x,p.mid[1]-origin.z):0;return d>=min&&d<=max&&!avoid.includes(p);});
 if(!choices.length)return null;
 return choices[Math.floor(random()*choices.length)];
}
return {H,lo,hi,segs,clearAt,farFromRoad,safeFootprint,fixedProps,walkable,walkPaths,placeVerge,relocate,nearestPoint,nearestStreet,paintMap,spawn,atmosphere,tick,streets,shops,newTrafficPath,pathPoint,newPath,alignVehicle,sidewalk,data};
}
root.AlmatyClassicWorld={build};
})(window);
