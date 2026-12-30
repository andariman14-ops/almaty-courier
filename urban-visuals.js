/* ALMATY COURIER • original procedural environment assets, r128 compatible */
(function (root) {
  'use strict';
  const T = root.THREE;
  const rng = seed => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  function surface(w,h,draw, repeatX=1,repeatY=1) {
    const c = document.createElement('canvas'); c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const t = new T.CanvasTexture(c); t.encoding=T.sRGBEncoding;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);
    t.anisotropy=4;return t;
  }
  function asphalt(rx=1, ry=1) {
    return surface(512,512,(c,w,h)=>{
      const r=rng(941), im=c.createImageData(w,h);
      for(let i=0;i<w*h;i++){
        const x=i%w,y=(i/w)|0;
        const v=72+6*Math.sin(x*.025)+4*Math.sin(y*.04)+((r()-.5)*32);
        im.data.set([v+2,v+3,v+4,255],i*4);
      }
      c.putImageData(im,0,0);
      for(let i=0;i<4500;i++){const v=60+r()*60;c.fillStyle='rgba('+v+','+v+','+v+',.55)';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*2);}
      c.strokeStyle='rgba(22,24,25,.34)';c.lineWidth=1.5;
      for(let j=0;j<4;j++){let x=r()*w,y=r()*h;c.beginPath();c.moveTo(x,y);for(let k=0;k<8;k++){x+=(r()-.5)*25;y+=(r()-.5)*40;c.lineTo(x,y);}c.stroke();}
    },rx,ry);
  }
  function pavement(rx=1,ry=1) {
    return surface(512,512,(c,w,h)=>{
      const r=rng(12);c.fillStyle='#74716b';c.fillRect(0,0,w,h);
      for(let y=0;y<h;y+=32){for(let x=-48;x<w;x+=48){const v=143+Math.floor(r()*19);c.fillStyle=`rgb(${v+7},${v+3},${v-1})`;c.fillRect(x+(y%64?24:0)+1,y+1,46,30);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x+(y%64?24:0)+2,y+2,43,1);}}
      for(let i=0;i<9000;i++){c.fillStyle=r()>.5?'rgba(250,247,240,.07)':'rgba(35,33,29,.07)';c.fillRect(r()*w,r()*h,2,1);}
    },rx,ry);
  }
  function facade(wall='#c6bba4',accent='#5f6766',seed=123, floors=7) {
    return surface(512,1024,(c,w,h)=>{
      const r=rng(seed);c.fillStyle=wall;c.fillRect(0,0,w,h);
      for(let i=0;i<22000;i++){c.fillStyle=r()>.5?'rgba(36,29,22,.045)':'rgba(255,255,255,.055)';c.fillRect(r()*w,r()*h,1+r()*3,1+r()*4);}
      const top=20,bottom=150, floor=(h-top-bottom)/floors, columns=5, cw=w/columns;
      for(let row=0;row<floors;row++){
        const y=top+row*floor;
        c.fillStyle='rgba(40,30,20,.12)';c.fillRect(0,y+floor-3,w,3);
        c.fillStyle='rgba(255,255,255,.15)';c.fillRect(0,y+floor-5,w,2);
        for(let col=0;col<columns;col++){
          const x=col*cw+cw*.2, ww=cw*.60, hh=floor*.66, yy=y+floor*.14;
          c.fillStyle='rgba(43,41,35,.40)';c.fillRect(x-5,yy-4,ww+9,hh+10);
          c.fillStyle='#d8d3c9';c.fillRect(x-2,yy-2,ww+4,hh+4);
          const g=c.createLinearGradient(x,yy,x+ww,yy+hh);
          if(r()<.15){g.addColorStop(0,'#d3c3a4');g.addColorStop(1,'#8a7960');}
          else {g.addColorStop(0,'#637a84');g.addColorStop(.42,'#394c55');g.addColorStop(1,'#26343b');}
          c.fillStyle=g;c.fillRect(x,yy,ww,hh);
          c.fillStyle='rgba(198,221,229,.22)';c.beginPath();c.moveTo(x,yy);c.lineTo(x+ww*.7,yy);c.lineTo(x,yy+hh*.65);c.fill();
          c.fillStyle='#b9b8ad';c.fillRect(x+ww*.52,yy,2,hh);c.fillRect(x,yy+hh*.35,ww,2);
          c.fillStyle='rgba(30,24,20,.30)';c.fillRect(x-5,yy+hh+3,ww+10,5);
          c.fillStyle='#e0d9c9';c.fillRect(x-5,yy+hh+1,ww+10,3);
          if(r()<.23 && col>0){c.fillStyle='#aca9a1';c.fillRect(x-16,yy+hh-18,13,14);c.fillStyle='#5e6667';for(let k=0;k<4;k++)c.fillRect(x-14,yy+hh-16+k*3,9,1);}
          if(r()<.35){c.fillStyle='rgba(74,69,62,.38)';c.fillRect(x-7,yy+hh-7,ww+14,12);c.strokeStyle='rgba(210,213,206,.7)';c.lineWidth=2;c.strokeRect(x-6,yy+hh-10,ww+12,13);for(let k=0;k<5;k++)c.fillRect(x-6+k*(ww+12)/5,yy+hh-10,2,13);}
        }
      }
      c.fillStyle='#a49986';c.fillRect(0,h-bottom,w,bottom);
      c.fillStyle=accent;c.fillRect(0,h-bottom+12,w,20);
      for(let i=0;i<5;i++){const x=i*cw+9,y=h-104;
        const g=c.createLinearGradient(x,y,x+cw,y+80);g.addColorStop(0,'#78909b');g.addColorStop(.6,'#35494e');g.addColorStop(1,'#23393d');c.fillStyle=g;c.fillRect(x,y,cw-18,94);
        c.fillStyle='#c5c1b5';c.fillRect(x+cw*.4,y,3,94);c.fillRect(x,y+47,cw-18,3);
      }
      c.fillStyle='#918c81';c.fillRect(0,h-8,w,8);
    });
  }
  function sky(scene) {
    const uniforms={zenith:{value:new T.Color()},horizon:{value:new T.Color()},cloud:{value:new T.Color()},sunTint:{value:new T.Color()},sunDir:{value:new T.Vector3(.45,.64,-.38).normalize()},cloudAmount:{value:.55},sunStrength:{value:1}};
    const mat=new T.ShaderMaterial({uniforms,side:T.BackSide,depthWrite:false,fog:false,
      vertexShader:`varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 zenith,horizon,cloud,sunTint,sunDir;uniform float cloudAmount,sunStrength;varying vec3 v;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 d=normalize(v);float h=max(d.y,0.);vec3 col=mix(horizon,zenith,pow(h,.56));float s=max(dot(d,sunDir),0.);col+=sunTint*sunStrength*(pow(s,22.)*.20+pow(s,290.)*.65+smoothstep(.9997,.99995,s)*2.);
      vec2 p=d.xz/(max(h,0.)+.25)*4.;float n=noise(p)*.52+noise(p*2.02)*.26+noise(p*4.09)*.13+noise(p*8.17)*.07;float a=smoothstep(.49,.77,n)*smoothstep(.02,.22,h)*cloudAmount;col=mix(col,cloud,a);gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      }`});
    const mesh=new T.Mesh(new T.SphereGeometry(680,24,16),mat);mesh.frustumCulled=false;mesh.renderOrder=-999;scene.add(mesh);
    function apply(time,season,rain){
      const night=time==='night', dusk=time==='evening',win=season==='winter';
      const colors=night?[0x101d39,0x45576b,0x485364,0x9daac9]:dusk?[0x556c90,0xf4b58a,0xf3d4be,0xffa05c]:rain?[0x697b88,0xc2c9c8,0xb3bdc0,0xffffff]:win?[0x91b2c5,0xe0e3e2,0xf1f4f2,0xfff1dc]:[0x4b87b8,0xcbdedc,0xf8f6ef,0xffebca];
      ['zenith','horizon','cloud','sunTint'].forEach((k,i)=>uniforms[k].value.setHex(colors[i]).convertSRGBToLinear());
      uniforms.sunStrength.value=night?.0:rain?.12:dusk?.75:1;
      uniforms.cloudAmount.value=night?.14:rain?.88:.55;
      uniforms.sunDir.value.set(dusk?-.82:.35,dusk?.12:.72,-.5).normalize();
    }
    return {mesh,apply,follow(c){mesh.position.copy(c.position);}};
  }
  function mountains(scene,opts={}) {
    const g=new T.PlaneGeometry(1120,340,120,42);g.rotateX(-Math.PI/2);
    const p=g.attributes.position, colors=[], peaks=[[-435,92],[-310,137],[-195,165],[-66,198],[44,158],[155,193],[285,147],[420,171]];
    const snow=new T.Color(0xdde3e5),rock=new T.Color(0x687a83),base=new T.Color(0x557862),tmp=new T.Color();
    for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);let h=0;
      for(const [px,ph] of peaks){const d=Math.abs(x-px)/112;h=Math.max(h,ph*Math.max(0,1-d)*Math.exp(-Math.pow((z+20*Math.sin(px))/112,2)));}
      const r=(Math.sin(x*.063+z*.042)+Math.cos(x*.12-z*.073)*.6+Math.sin(x*.21+z*.17)*.24)*10;
      h=Math.max(0,(h+r)*Math.max(0,1-Math.pow(Math.abs(z)/170,2)));p.setY(i,h);
      const line=80+12*Math.sin(x*.046)+7*Math.sin(z*.08);tmp.copy(base).lerp(rock,Math.min(1,h/64)).lerp(snow,Math.max(0,Math.min(1,(h-line)/30)));colors.push(tmp.r,tmp.g,tmp.b);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));m.position.set(opts.x||0,-3,opts.z||430);scene.add(m);return m;
  }
  function batch(scene,geometry,material,instances, shadows=false) {
    const mesh=new T.InstancedMesh(geometry,material,instances.length), o=new T.Object3D();
    instances.forEach((a,i)=>{o.position.set(a[0],a[1],a[2]);o.rotation.set(0,a[6]||0,0);o.scale.set(a[3]||1,a[4]||1,a[5]||1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
    mesh.castShadow=shadows;mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);return mesh;
  }
  function trees(scene,points,seed=351){
    const r=rng(seed),trunks=[],crowns=[];
    for(const a of points){let [x,z]=a;const h=3.2+r()*2.5, width=1.8+r()*1.3;trunks.push([x,h*.52,z,.19+r()*.13,h,.19+r()*.13]);
      for(let i=0;i<6;i++){const ang=i*2.399+r()*.2, k=i===0?0:width*.52;
        crowns.push([x+Math.cos(ang)*k,h+width*(.40+r()*.45),z+Math.sin(ang)*k,width*(.65+r()*.25),width*(.74+r()*.40),width*(.65+r()*.25),ang]);}
    }
    const bark=batch(scene,new T.CylinderGeometry(1,.84,1,8),new T.MeshStandardMaterial({color:0x75634b,roughness:1}),trunks,true);
    const foliage=batch(scene,new T.IcosahedronGeometry(1,2),new T.MeshStandardMaterial({color:0xffffff,roughness:1,flatShading:false}),crowns,true);
    const randoms=crowns.map(()=>r());
    function apply(season){
      const palettes={summer:[0x4b623f,0x617c46,0x395b36,0x6a7944],spring:[0x76944e,0x8ea75a,0x6a864a,0xe3b9b6],autumn:[0xa58443,0xad6934,0x9d9549,0xbd8b45],winter:[0xd7d8d5,0xaeb8b5,0xc2c6c5,0xe1e6e6]};
      const pal=palettes[season]||palettes.summer;
      randoms.forEach((v,i)=>foliage.setColorAt(i,new T.Color(pal[Math.floor(v*pal.length)])));
      if(foliage.instanceColor)foliage.instanceColor.needsUpdate=true;
    }
    apply('summer');return {bark,foliage,apply};
  }
  function lighting(scene,renderer,sun,hemi){
    const pmrem=new T.PMREMGenerator(renderer);
    let target=null, last='';
    function update(time,season,rain){
      const id=[time,season,rain].join('|');if(id===last)return;last=id;
      const night=time==='night',dusk=time==='evening',winter=season==='winter';
      const upper=night?'#263345':dusk?'#7894b9':rain?'#a2b0b4':'#93b9d7';
      const horizon=night?'#647083':dusk?'#f3c59c':winter?'#e5e8e7':'#d8e1dc';
      const lower=night?'#21282d':'#6a6862';
      const tex=surface(256,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,upper);g.addColorStop(.48,horizon);g.addColorStop(.52,horizon);g.addColorStop(1,lower);c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle=night?'#99b1dd':'#fff1d7';c.beginPath();c.arc(w*(dusk?.25:.7),h*(dusk?.44:.24),4,0,Math.PI*2);c.fill();});
      tex.mapping=T.EquirectangularReflectionMapping;
      if(target)target.dispose();target=pmrem.fromEquirectangular(tex);tex.dispose();scene.environment=target.texture;
      hemi.intensity=night?.55:dusk?.66:.76;hemi.groundColor.setHex(night?0x343c49:0x8a8170);
      sun.intensity=night?.22:dusk?1.65:rain?.72:1.45;
      sun.color.setHex(night?0x9bb3dd:dusk?0xffc398:winter?0xe9f2ff:0xfff4e0);
      renderer.toneMappingExposure=night?.83:dusk?1.0:1.04;
      const fog=night?0x38465a:dusk?0xb2a597:rain?0x9dabb0:0xc3d2d8;
      scene.fog=new T.Fog(fog,night?40:rain?48:125,night?265:rain?320:660);
    }
    return {update};
  }
  root.AlmatyVisuals={rng,surface,asphalt,pavement,facade,sky,mountains,batch,trees,lighting};
})(window);
