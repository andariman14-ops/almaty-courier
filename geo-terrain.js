/* Real terrain data sampled from Mapzen Terrain Tiles, loaded offline. */
(function(root){
'use strict';
const T=THREE,D=AlmatyDetail,V=AlmatyVisuals,data=root.AlmatyTerrainData;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function sample(grid,x,z){
 const [x0,z0,x1,z1]=grid.bounds, u=clamp((x-x0)/(x1-x0)*(grid.nx-1),0,grid.nx-1),v=clamp((z-z0)/(z1-z0)*(grid.nz-1),0,grid.nz-1);
 const i=Math.min(grid.nx-2,Math.floor(u)),j=Math.min(grid.nz-2,Math.floor(v)),a=u-i,b=v-j,k=j*grid.nx+i,f=grid.values;
 return (f[k]*(1-a)+f[k+1]*a)*(1-b)+(f[k+grid.nx]*(1-a)+f[k+grid.nx+1]*a)*b;
}
const h=(x,z)=>sample(data.near,x,z);
function nearMesh(scene){
 const q=data.near,[x0,z0,x1,z1]=q.bounds,geo=new T.PlaneGeometry(x1-x0,z1-z0,q.nx-1,q.nz-1);geo.rotateX(-Math.PI/2);const p=geo.attributes.position,uv=geo.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i)+(x0+x1)/2,z=p.getZ(i)+(z0+z1)/2;p.setXYZ(i,x,h(x,z)-.17,z);uv.setXY(i,x/5,z/5);}
 geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,D.material(0xb0a99a,{map:V.pavement(),roughness:.95}));mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
function distant(scene,scale=.25,inner=690){
 const q=data.far,[x0,z0,x1,z1]=q.bounds,geo=new T.PlaneGeometry((x1-x0)*scale,(z1-z0)*scale,q.nx-1,q.nz-1);geo.rotateX(-Math.PI/2);
 const p=geo.attributes.position,colors=[],low=D.linear(0x81959b),forest=D.linear(0x5e7975),rock=D.linear(0x889ca4),snow=D.linear(0xe2e7e8),haze=D.linear(0xa9c6d4),c=new T.Color(),indices=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+(x0+x1)*scale/2,z=p.getZ(i)+(z0+z1)*scale/2;
  const el=sample(q,x/scale,z/scale),alt=el+data.originElevation,r=Math.hypot(x,z);
  p.setXYZ(i,x,el*scale-5,z);
  c.copy(low).lerp(forest,clamp((alt-1000)/800,0,1)).lerp(rock,clamp((alt-2050)/700,0,1));
  c.lerp(snow,clamp((alt-(3250+120*Math.sin(x*.007)*Math.cos(z*.008)))/520,0,1));
  c.lerp(haze,clamp(r/14000,.12,.52));colors.push(c.r,c.g,c.b);
 }
 const old=geo.index;
 for(let i=0;i<old.count;i+=3){const a=old.getX(i),b=old.getX(i+1),c=old.getX(i+2);if([a,b,c].every(k=>Math.hypot(p.getX(k),p.getZ(k))>inner))indices.push(a,b,c);}
 geo.setIndex(indices);geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.04,fog:false}));mesh.name='ZAILE_ALATAU_DEM';mesh.frustumCulled=false;scene.add(mesh);return mesh;
}
root.AlmatyTerrain={height:h,nearMesh,distant,originElevation:data.originElevation,source:data.source};
})(window);
