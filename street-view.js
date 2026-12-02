import * as THREE from './vendor/three.module.min.js';
import {makeNameSculpture,createInstallation} from './island-details.js?v=coast-3';
import {createNameBlocks} from './name-blocks.js';
import {makeCoastVan} from './coast-van.js';
import {coastline,groundHeight,hills,oceanDepth} from './district.js?v=coast-2';

// The street-level scene and the illustrated atlas share a road, curbs and
// destinations. X/Z are metres on the ground. Y is elevation.
const toWorld = ({x,y}) => new THREE.Vector3((x-768)*0.145, 0, (y-480)*0.215);

const halfRoad = 4.25;


function canvasTexture(w,h,paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function nameBlock(text) {
  const width=Math.min(830,Math.max(380,text.length*66+72));
  return canvasTexture(width,168,ctx=>{
    ctx.fillStyle='#204c50';ctx.fillRect(0,0,width,168);
    ctx.fillStyle='#e9be7d';for(const x of [13,width-13])for(const y of [15,153]){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#fff5db';ctx.font='700 92px "Space Grotesk", sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text.toUpperCase(),width/2,90,width-56);
  });
}

export function createStreetView(canvas,road,district) {
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const scene=new THREE.Scene();
  scene.background=canvasTexture(4,256,ctx=>{
    const sky=ctx.createLinearGradient(0,0,0,256);
    sky.addColorStop(0,'#4c3c95');sky.addColorStop(0.40,'#9d679a');sky.addColorStop(0.72,'#de9eaa');sky.addColorStop(1,'#edb596');
    ctx.fillStyle=sky;ctx.fillRect(0,0,4,256);
  });
  scene.fog=new THREE.Fog('#af82ab',70,245);
  const atlasCamera=new THREE.OrthographicCamera(-1,1,1,-1,0.1,600);
  const camera=new THREE.PerspectiveCamera(25,1,0.15,560);
  scene.add(new THREE.HemisphereLight('#c5bfff','#9365b7',1.42));
  const sun=new THREE.DirectionalLight('#ffd3ad',1.70);
  sun.position.set(-49,65,35);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-125,right:125,top:125,bottom:-125,near:1,far:280});
  const shadowSize = Math.min(2048,renderer.capabilities.maxTextureSize);
  sun.shadow.mapSize.set(shadowSize,shadowSize);
  sun.shadow.normalBias=0.035;
  sun.shadow.bias=-0.0003;
  scene.add(sun);
  const blueHour=new THREE.DirectionalLight('#a4b1ff',1.15);
  blueHour.position.set(27,19,-18);scene.add(blueHour);
  const boxGeo=new THREE.BoxGeometry(1,1,1);
  const leafGeo=new THREE.IcosahedronGeometry(0.5,0);
  const shrubGeo=new THREE.IcosahedronGeometry(0.5,0);
  const roundGeo=new THREE.CylinderGeometry(0.5,0.5,1,16);
  const grassGeo=new THREE.ConeGeometry(0.5,1,3);
  const pineGeo=new THREE.ConeGeometry(0.5,1,6);
  const plain=new THREE.MeshLambertMaterial({color:0xffffff});
  const leaves=new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true});
  const worldTime={value:0},coastDriver={value:new THREE.Vector2(999,999)};
  leaves.onBeforeCompile=shader=>{
    shader.uniforms.islandTime=worldTime;shader.uniforms.coastDriver=coastDriver;
    shader.vertexShader='uniform float islandTime; uniform vec2 coastDriver;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec2 origin=instanceMatrix[3].xz;
      float gust=sin(islandTime*1.5+dot(origin,vec2(0.19,0.12)))+0.42*sin(islandTime*3.2+origin.y*0.47);
      transformed.x+=gust*(position.y+0.52)*0.13;
      transformed.z+=gust*(position.y+0.52)*0.045;
      vec2 apart=origin-coastDriver;float gap=length(apart);
      vec2 push=apart/max(.15,gap)*(1.-smoothstep(.45,2.65,gap));
      transformed.xz+=push*(position.y+.52)*.57;
    `);
  };
  const blockers={value:new THREE.Vector3()},cutout={value:0};
  function keepDriverVisible(material){
    const original=material.onBeforeCompile.bind(material);
    material.onBeforeCompile=shader=>{
      original(shader);
      shader.uniforms.driverView=blockers;shader.uniforms.driverCutout=cutout;
      shader.vertexShader='varying vec3 sceneryView;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nsceneryView=mvPosition.xyz;');
      shader.fragmentShader='varying vec3 sceneryView;uniform vec3 driverView;uniform float driverCutout;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
        #include <alphatest_fragment>
        if(driverCutout>.5 && sceneryView.z>driverView.z+.48){
          vec2 local=(sceneryView.xy*driverView.z/sceneryView.z-driverView.xy)/vec2(2.9,2.0);
          float coverage=smoothstep(.64,1.14,length(local));
          vec2 pixel=floor(gl_FragCoord.xy);
          float threshold=fract(dot(mod(pixel,4.0),vec2(.25,.4375)));
          if(coverage<threshold)discard;
        }
      `);
    };
    // Wind and still meshes have different vertex programs.
    material.customProgramCacheKey=()=>material===leaves || material.vertexColors?'coastal-foliage-'+material.vertexColors:'coastal-cutout';
  }
  const batches=new Map();
  const dummy=new THREE.Object3D();
  const installations=[];
  const start=district.roadPose(0);
  const nameX=start.x+5.0,nameZ=start.z+4.7;
  // Leave a view corridor from the opening camera to the name sculpture.
  function openingSightline(x,z){
    const dx=x-nameX,dz=z-nameZ;
    return (dx+dz)>.3 && (dx+dz)<21 && Math.abs(dx-dz)<12.4;
  }
  let seed=72653;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function instance(geo,mat,x,y,z,w,h,d,angle,color) {
    const key=geo.uuid+'-'+mat.uuid+'-'+Math.floor(x/27)+','+Math.floor(z/27);
    if(!batches.has(key)) batches.set(key,{geo,mat,items:[]});
    dummy.position.set(x,y,z);
    dummy.rotation.set(0,angle,0);
    dummy.scale.set(w,h,d);
    dummy.updateMatrix();
    batches.get(key).items.push([dummy.matrix.clone(),new THREE.Color(color)]);
  }
  const block=(x,y,z,w,h,d,color,angle=0)=>instance(boxGeo,plain,x,y,z,w,h,d,angle,color);
  const ball=(x,y,z,w,h,d,color)=>instance(leafGeo,leaves,x,y,z,w,h,d,0,color);
  function groundPoint(distance,lane=0){return toWorld(road.pose(distance,lane));}
  function direction(distance) {
    return groundPoint(distance+2).sub(groundPoint(distance-2)).normalize();
  }
  function ribbonPoint(distance,side) {
    const p=groundPoint(distance), dir=direction(distance);
    return p.addScaledVector(new THREE.Vector3(-dir.z,0,dir.x),side);
  }

  // Sweep each strip along the very same spline sampled by the steering code.
  function ribbon(start,end,left,right,y,color,map=null) {
    const n=Math.max(1,Math.ceil((end-start)/5));
    const vertices=[], indices=[], uvs=[];
    for(let i=0;i<=n;i++){
      const at=start+(end-start)*i/n;
      const a=ribbonPoint(at,left), b=ribbonPoint(at,right);
      vertices.push(a.x,y,a.z,b.x,y,b.z);
      uvs.push(a.x/6,a.z/6,b.x/6,b.z/6);
      if(i<n){const k=i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3);}
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,new THREE.MeshLambertMaterial({color,map,side:THREE.DoubleSide}));
    mesh.receiveShadow=true;
    scene.add(mesh);
  }
  // Continuous rings form a faceted island with a sandy lip and a turquoise
  // shelf. The land edge is also the boundary used by the driving physics.
  block(0,-1.59,0,1150,0.8,1150,'#295c9c');
  const shoreGeometry=new THREE.BufferGeometry(),verts=[],tints=[],indices=[];
  const rim=[[0,-0.06,'#87ad90'],[0.82,-0.06,'#9eb589'],[0.935,-0.065,'#ceb679'],
    [0.974,-0.075,'#e5ad85'],[1,-0.22,'#f7c89e'],[1.04,-0.84,'#4bd6c7'],[1.12,-1.16,'#299fac']];
  const sides=96;
  for(const [r,y,color] of rim)for(let i=0;i<sides;i++){
    const a=i/sides*2*Math.PI,dist=coastline(a)*r;
    verts.push(Math.cos(a)*dist,y,Math.sin(a)*dist);
    const c=new THREE.Color(color);tints.push(c.r,c.g,c.b);
  }
  for(let ring=0;ring<rim.length-1;ring++)for(let i=0;i<sides;i++){
    const a=ring*sides+i,b=ring*sides+(i+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  shoreGeometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  shoreGeometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  shoreGeometry.setIndex(indices);shoreGeometry.computeVertexNormals();
  const meadow=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
  meadow.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 meadowXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmeadowXZ=position.xz;');
    shader.fragmentShader='varying vec2 meadowXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float landTint=sin(meadowXZ.x*0.36+sin(meadowXZ.y*0.27)*2.0)*cos(meadowXZ.y*0.33);
      float broad=sin(dot(meadowXZ,vec2(.10,.14)));
      diffuseColor.rgb*=vec3(.93,.89,.96)+landTint*.045+broad*.052;
    `);
  };
  const island=new THREE.Mesh(shoreGeometry,meadow);
  island.receiveShadow=true;scene.add(island);
  ribbon(0,road.length,-halfRoad-1.1,halfRoad+1.1,0.052,'#c79e82');
  const paving=canvasTexture(512,512,ctx=>{
    ctx.fillStyle='#c9abb4';ctx.fillRect(0,0,512,512);
    for(let row=0;row<8;row++)for(let col=-1;col<8;col++){
      const x=col*80+row%2*40,y=row*64;
      ctx.fillStyle=['#e4c7c4','#dec1c4','#d7baca','#e7c9c5'][Math.floor(random()*4)];
      ctx.fillRect(x+1,y+1,78,62);
    }
    for(let i=0;i<1700;i++){
      ctx.fillStyle=i%2?'rgba(104,70,104,0.12)':'rgba(250,219,190,0.16)';
      ctx.fillRect(random()*512,random()*512,random()*2.8,1.4);
    }
  });
  paving.wrapS=paving.wrapT=THREE.RepeatWrapping;paving.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  ribbon(0,road.length,-halfRoad,halfRoad,0.089,'#c5b4c2',paving);
  function marking(at,side,w,d,color,y=0.115) {
    const p=ribbonPoint(at,side), dir=direction(at);
    block(p.x,y,p.z,w,0.019,d,color,-Math.atan2(dir.z,dir.x));
  }
  let travelled=0, previous=groundPoint(0);
  for(let at=2;at<road.length;at+=2){
    const p=groundPoint(at);
    travelled+=previous.distanceTo(p);previous=p;
    if(travelled>8.5){
      if(at>90)marking(at,0,0.73,0.09,'#edbea1');
      travelled=0;
    }
  }

  // A single tree crown combines a soft faceted core with hundreds of little
  // overlapping leaves. The outer silhouette breaks up against the sky.
  const crownGeo=new THREE.BufferGeometry(),crownVerts=[],crownTints=[];
  for(let i=0;i<580;i++){
    const y=random()*2-1,a=random()*Math.PI*2,spread=Math.sqrt(1-y*y);
    const rr=.44+random()*.10+.036*Math.cos(a*5+y*3);
    const x=rr*spread*Math.cos(a),z=rr*spread*Math.sin(a);
    const rad=.027+random()*.052,tilt=.16+random()*.76;
    const l=.67+random()*.37;
    for(const [u,v] of [[-1,0],[0,-.66],[1,0],[1,0],[0,.76],[-1,0]]){
      crownVerts.push(x+rad*(Math.cos(a)*v+Math.sin(a)*u),y*.46+rad*tilt*v,z+rad*(Math.sin(a)*v-Math.cos(a)*u));
      crownTints.push(l*(1+.035*v),l*(.95+.03*v),l*(.94+.02*u));
    }
  }
  crownGeo.setAttribute('position',new THREE.Float32BufferAttribute(crownVerts,3));crownGeo.setAttribute('color',new THREE.Float32BufferAttribute(crownTints,3));crownGeo.computeVertexNormals();
  const crownMat=leaves.clone();crownMat.onBeforeCompile=leaves.onBeforeCompile;crownMat.vertexColors=true;crownMat.side=THREE.DoubleSide;
  function tree(x,z,size,variant=0) {
    if(openingSightline(x,z))return;
    district.obstacle(x,z,0.42*size,0.42*size);
    instance(roundGeo,plain,x,1.15*size,z,0.38*size,2.4*size,0.38*size,0,'#796547');
    const tints=['#a5b657','#579b88','#c7b252','#e69762','#d280ac'];
    const tint=tints[variant%tints.length];
    const spread = 1 + (variant%3)*0.11;
    for(let j=0;j<4;j++){
      const a=variant+j*2.39996,offset=j?.76:0;
      const px=x+size*Math.cos(a)*offset,pz=z+size*Math.sin(a)*offset;
      const y=size*(j?3.10+(j%2)*.35:3.83),diam=size*(j?2.05:2.46)*spread;
      instance(shrubGeo,leaves,px,y,pz,diam*.79,diam*.77,diam*.79,a,tint);
      instance(crownGeo,crownMat,px,y,pz,diam,diam*.97,diam,a,tint);
    }
  }
  function localFrame(x,z,a) {
    const c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>({x:x+c*u+s*v,z:z-s*u+c*v});
    const brick=(u,y,v,w,h,d,color,turn=0)=>{
      const p=point(u,v);block(p.x,y,p.z,w,h,d,color,a+turn);
    };
    return {point,brick,a};
  }
  const folded=new THREE.MeshLambertMaterial({color:0xffffff,flatShading:true,side:THREE.DoubleSide});
  function gateSign(site,cfg) {
    const size=Math.max(3.5,Math.min(5.3,cfg.name.length*.36+1.18));
    const front=localFrame(cfg.gate.x,cfg.gate.z,Math.PI*.20+Math.sin(site.a)*.27);
    for(const x of [-size*0.34,size*0.34])front.brick(x,.91,0,.15,1.82,.15,'#8e6552');
    front.brick(0,1.89,0,size+.12,.98,.25,'#815c51');
    const label=new THREE.Mesh(new THREE.PlaneGeometry(size,.88),new THREE.MeshBasicMaterial({map:nameBlock(cfg.name),side:THREE.DoubleSide}));
    const p=front.point(0,0.16);label.position.set(p.x,1.89,p.z);label.rotation.y=front.a;scene.add(label);
    const rear=label.clone(),back=front.point(0,-.16);rear.position.set(back.x,1.89,back.z);rear.rotation.y+=Math.PI;scene.add(rear);
  }

  for(const [i,cfg] of district.campuses.entries()){
    const site=localFrame(cfg.x,cfg.z,cfg.a);
    const tick=createInstallation(cfg,site,scene,district,keepDriverVisible);
    tick(0,0);installations.push({cfg,tick});
    gateSign(site,cfg);
    const garden=site.point(cfg.w/2+2,-cfg.d*.30);
    tree(garden.x,garden.z,1.04,(i+1)%5);
  }

  const centreline=[];
  for(let at=0;at<road.length;at+=16)centreline.push(groundPoint(at));
  function lawn(x,z) {
    return Math.hypot(x,z)<coastline(Math.atan2(z,x))-5 &&
      district.clear(x,z,2.8) && centreline.every(p=>(p.x-x)**2+(p.z-z)**2>95);
  }
  // Group the plants and rocks into groves, leaving broad clearings to drive in.
  for(let i=0;i<62;i++){
    const x=(random()-0.5)*196,z=(random()-0.5)*158;
    if(!lawn(x,z))continue;
    const tone=i%7===0?4:i%4;
    for(let n=0;n<3;n++){
      const px=x+(random()-0.5)*9,pz=z+(random()-0.5)*8;
      if(lawn(px,pz))tree(px,pz,0.9+random()*0.74,tone);
    }
    for(let n=0;n<2;n++){
      const px=x+(random()-0.5)*10,pz=z+(random()-0.5)*10;
      if(!lawn(px,pz) || district.campuses.some(c=>Math.hypot(c.x-px,c.z-pz)<c.w*.59))continue;
      instance(shrubGeo,folded,px,0.58,pz,2.1+random(),1.65,2.0,i*0.6,'#876f95');
    }
  }
  for(let i=0;i<270;i++){
    const at=random()*road.length, p=ribbonPoint(at,halfRoad+1.8+random()*5.5);
    const size=0.28+random()*0.36;
    for(let j=0;j<3;j++)instance(grassGeo,leaves,p.x+j*0.15,size*0.46,p.z+(j%2)*0.11,size*0.64,size*(0.75+random()*0.45),size*0.55,j*1.8,['#b5ab66','#94af65','#cad084'][i%3]);
  }
  function pine(x,z,size) {
    if(!lawn(x,z)||openingSightline(x,z))return;
    district.obstacle(x,z,0.55*size,0.55*size);
    instance(roundGeo,plain,x,1.15*size,z,0.42*size,2.3*size,0.42*size,0,'#966d53');
    for(let tier=0;tier<3;tier++){
      const breadth=(3.8-tier*0.72)*size;
      instance(pineGeo,leaves,x,(2.6+tier*1.25)*size,z,breadth,(3.0-tier*0.32)*size,breadth,tier*0.4,['#4f8e76','#689f79','#80ac78'][tier]);
    }
  }
  for(const site of district.campuses){
    const f=localFrame(site.x,site.z,site.a);
    for(const [u,v,size] of [[-site.w*0.75,-site.d*0.45,1.15],[-site.w*0.9,-site.d*0.80,0.91],[site.w*0.65,-site.d,1.26]]){
      const p=f.point(u,v);pine(p.x,p.z,size);
    }
  }
  // Low grassy mounds and outcrops break the skyline without another row of buildings.
  const hillGeo=new THREE.ConeGeometry(1,1,12,1,false);
  for(const [x,z,rx,rz,h] of hills){
    instance(hillGeo,folded,x,h/2-0.03,z,rx,h,rz,0,'#9a985a');
    for(let j=0;j<4;j++){
      const px=x+(j-1.5)*rx*0.45,pz=z+Math.sin(j*2)*rz*0.45;
      const w=2.55+j*0.45;
      instance(shrubGeo,folded,px,groundHeight(px,pz)+0.35,pz,w,2.3+j*0.45,w*0.95,j,'#816e99');
      district.obstacle(px,pz,w*0.6,w*0.6);
    }
  }
  // Mark just the outside of three bends with short painted kerb blocks.
  for(const start of [road.stops[2].at+54,road.stops[4].at+105,road.stops[6].at+28]){
    for(let i=0;i<10;i++)marking(start+i*6,-halfRoad+0.10,1.04,0.45,i%2?'#f2cc96':'#c97964',0.115);
  }
  for(let i=0;i<9;i++){
    const a=i*Math.PI*2/9;
    instance(leafGeo,folded,Math.cos(a)*179,-6,Math.sin(a)*179,66,27+random()*21,55,a,i%2?'#98a2ad':'#aa9fa9');
  }
  // A shallow pond and a little timber crossing form a single park landmark.
  const stream=new THREE.CatmullRomCurve3([[-32,-14],[-22,-8],[-8,-6],[0,-1],[9,3],[17,10],[30,13]]
    .map(([x,z])=>new THREE.Vector3(x,0,z)));
  function creekStrip(expand,y,color){
    const points=[],faces=[];
    for(let i=0;i<=40;i++){
      const t=i/40,p=stream.getPoint(t),dir=stream.getTangent(t);
      const radius=(1.2+5.3*Math.sin(t*Math.PI)**1.4+1.6*Math.sin(t*Math.PI*3)**2)*Math.min(1,(t+0.01)*32,(1.01-t)*32)+expand;
      points.push(p.x-dir.z*radius,y,p.z+dir.x*radius,p.x+dir.z*radius,y,p.z-dir.x*radius);
      if(i<40){const k=i*2;faces.push(k,k+2,k+1,k+2,k+3,k+1);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    g.setIndex(faces);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({color,side:THREE.DoubleSide}));
    mesh.receiveShadow=true;scene.add(mesh);
  }
  creekStrip(1.12,0.006,'#e8b380');creekStrip(0.45,0.012,'#5ad3c1');creekStrip(0,0.021,'#399eb9');
  for(let i=1;i<15;i++){
    const p=stream.getPoint(i/16);
    block(p.x+(i%3-1)*1.5,0.035,p.z,0.7+(i%3)*0.3,0.014,0.08,'#9ed2ca');
  }
  const bridge=localFrame(-1,-1,0.1);
  for(let i=-12;i<=12;i++)bridge.brick(0,0.24,i*0.6,3.5,0.22,0.56,'#bd9067');
  for(const x of [-1.62,1.62]){
    for(const z of [-7.1,-2.4,2.4,7.1])bridge.brick(x,0.82,z,0.21,1.5,0.21,'#966f58');
    bridge.brick(x,1.46,0,0.20,0.19,14.6,'#b78760');
  }
  // Narrow unmarked sand trails leave the loop and meet at the crossing.
  function sandTrail(points){
    const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)));
    const vertices=[],ix=[];
    for(let i=0;i<=58;i++){
      const p=curve.getPoint(i/58),t=curve.getTangent(i/58);
      const width=1.03+.30*Math.sin(i*.35);
      for(const side of [-1,1])vertices.push(p.x+side*t.z*width,-.017,p.z-side*t.x*width);
      if(i<58){const k=i*2;ix.push(k,k+1,k+2,k+2,k+1,k+3);}
    }
    const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geom.setIndex(ix);geom.computeVertexNormals();
    const mesh=new THREE.Mesh(geom,new THREE.MeshLambertMaterial({color:'#cdbb96',side:THREE.DoubleSide}));mesh.receiveShadow=true;scene.add(mesh);
  }
  sandTrail([[start.x+3,start.z+5],[-35,-22],[-19,-23],[-10,-17],[-3,-11],[-1,-7]]);
  sandTrail([[-1,7],[-6,14],[-4,22],[14,27],[31,32],[45,30]]);
  // Low tidal rocks sit in uneven shelves with grass between the slabs.
  for(let n=0;n<125;n++){
    const u=random(),p=stream.getPoint(u),dir=stream.getTangent(u),side=n%2?1:-1;
    const r=3.2+random()*1.45,x=p.x+dir.z*side*r,z=p.z-dir.x*side*r;
    const w=.4+random()*.98;
    instance(shrubGeo,folded,x,.11,z,w*1.6,w*.76,w,n*.5,['#86959e','#bfa59a','#8c9099'][n%3]);
    if(n%4===0)for(let reed=0;reed<5;reed++)instance(grassGeo,leaves,x+reed*.10,.43,z-.2+random()*.45,.19,.70+random()*.8,.22,reed,'#b3b26f');
  }
  // Patches are distinct facets of meadow rather than a repeating grass texture.
  for(const [x,z,w,d,tint] of [[-26,-21,29,12,'#a1b168'],[22,-17,22,10,'#99b26b'],[-18,13,17,9,'#b4bf74'],[47,7,17,12,'#99b778'],[-63,-46,19,8,'#acbd70']]){
    const patch=new THREE.Mesh(new THREE.CircleGeometry(1,9).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:tint}));
    patch.position.set(x,-0.045,z);patch.scale.set(w*0.5,1,d*0.5);patch.receiveShadow=true;scene.add(patch);
  }
  const lanterns=[];
  const glowTexture=canvasTexture(64,64,ctx=>{
    const gradient=ctx.createRadialGradient(32,32,1,32,32,32);
    gradient.addColorStop(0,'rgba(255,226,155,0.55)');gradient.addColorStop(.25,'rgba(255,171,98,0.26)');
    gradient.addColorStop(.54,'rgba(253,104,115,0.11)');gradient.addColorStop(1,'rgba(243,112,125,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  });
  const glowMaterial=new THREE.SpriteMaterial({map:glowTexture,depthWrite:false,blending:THREE.AdditiveBlending});
  function addLantern(p,height=1.78){
    // Ceramic harbor lights have a ribbed opal lens and a spun brass cap.
    const h=height;
    instance(roundGeo,plain,p.x,h*.07,p.z,.56,h*.14,.56,0,'#356e76');
    instance(roundGeo,plain,p.x,h*.29,p.z,.26,h*.45,.26,0,'#60a99e');
    instance(roundGeo,plain,p.x,h*.55,p.z,.42,h*.10,.42,0,'#e8b87c');
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(.21,.23,h*.32,12),new THREE.MeshBasicMaterial({color:'#ffe3a1'}));
    lens.position.set(p.x,h*.75,p.z);scene.add(lens);
    for(const level of [.62,.69,.80,.88])instance(roundGeo,plain,p.x,h*level,p.z,.49,.026,.49,0,'#b8936b');
    instance(pineGeo,folded,p.x,h*.99,p.z,.67,h*.15,.67,0,'#649d99');
    const halo=new THREE.Sprite(glowMaterial.clone());halo.position.set(p.x,h*.75,p.z);halo.scale.setScalar(2.7);scene.add(halo);
    lanterns.push({x:p.x,z:p.z,halo});district.obstacle(p.x,p.z,.43,.43);
  }
  function addBench(p,angle){
    const frame=localFrame(p.x,p.z,angle);
    for(const side of [-1,1]){
      frame.brick(side*.91,.33,0,.24,.66,.68,'#548b85');
      frame.brick(side*.91,.75,-.31,.13,.92,.13,'#548b85');
    }
    for(let n=0;n<4;n++)frame.brick(0,.62,-.28+n*.18,2.70,.095,.154,'#d69e76');
    for(let n=0;n<2;n++)frame.brick(0,.89+n*.23,-.32,2.7,.17,.10,'#e5b180');
    district.obstacle(p.x,p.z,2.7,.7,angle);
  }
  for(let at=96;at<road.length;at+=207)addLantern(ribbonPoint(at,halfRoad+1.18));
  for(const cfg of district.campuses){
    const site=localFrame(cfg.x,cfg.z,cfg.a);
    addBench(site.point(-cfg.w*.35,cfg.d/2+1.95),cfg.a+.13);
    addLantern(site.point(-cfg.w*.35-1.95,cfg.d/2+1.65),1.58);
  }
  addBench({x:4.7,z:-5.7},-.6);
  // A carved name in the foreground anchors the first playable frame.
  const plaza=localFrame(start.x+5.0,start.z+4.7,.64);
  const name=makeNameSculpture();
  name.name="Tyler Le sculpture";name.position.set(nameX,.15,nameZ);name.rotation.y=plaza.a;name.scale.setScalar(1.42);scene.add(name);
  name.updateMatrixWorld();
  const glyphs=[...name.children];
  const contactTexture=canvasTexture(64,64,ctx=>{
    const gradient=ctx.createRadialGradient(32,32,7,32,32,32);
    gradient.addColorStop(0,'rgba(39,40,54,.65)');gradient.addColorStop(1,'rgba(39,40,54,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
  });
  const contactMaterial=new THREE.MeshBasicMaterial({map:contactTexture,transparent:true,depthWrite:false});
  const contacts=[];
  const blocks=createNameBlocks(glyphs.map(mesh=>{
    const geo=mesh.geometry;geo.computeBoundingBox();
    const center=geo.boundingBox.getCenter(new THREE.Vector3()),size=geo.boundingBox.getSize(new THREE.Vector3());
    geo.translate(-center.x,0,-center.z);mesh.position.x+=center.x;mesh.position.z+=center.z;
    const world=name.localToWorld(mesh.position.clone());
    mesh.castShadow=false;
    const shade=new THREE.Mesh(new THREE.PlaneGeometry(size.x*2.48,1.51).rotateX(-Math.PI/2),contactMaterial);
    shade.position.set(world.x,.111,world.z);shade.rotation.y=plaza.a;scene.add(shade);contacts.push(shade);
    return {x:world.x,z:world.z,angle:plaza.a,hw:size.x*name.scale.x/2,hd:size.z*name.scale.z/2};
  }));
  const letterPoint=new THREE.Vector3();
  function placeLetters(){
    for(const [i,b] of blocks.blocks.entries()){
      const mesh=glyphs[i];
      letterPoint.set(b.x,name.position.y,b.z);name.worldToLocal(letterPoint);
      mesh.position.copy(letterPoint);mesh.rotation.set(b.rock,b.angle-plaza.a,0,'YXZ');
      contacts[i].position.set(b.x,.111,b.z);contacts[i].rotation.y=b.angle;
    }
  }
  const terrace=new THREE.Mesh(new THREE.CircleGeometry(1,22).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:'#bcb2db',map:paving}));
  terrace.material.map=paving.clone();terrace.material.map.repeat.set(3.3,2.5);
  terrace.scale.set(8.5,1,5.0);terrace.rotation.y=plaza.a;terrace.position.set(name.position.x,.097,name.position.z);
  terrace.receiveShadow=true;scene.add(terrace);
  for(const side of [-1,1]){
    const post=plaza.point(side*6.9,-1.8);addLantern(post,side<0?1.75:1.46);
    const benchPos=plaza.point(side*8.2,1.3);addBench(benchPos,plaza.a+side*.45+Math.PI);
  }
  const haloMap=canvasTexture(64,64,ctx=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,187,94,0.50)');g.addColorStop(1,'rgba(255,156,72,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  });
  const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(4.7,4.7).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:haloMap,transparent:true,depthWrite:false}),lanterns.length);
  for(const [i,p] of lanterns.entries())pools.setMatrixAt(i,new THREE.Matrix4().makeTranslation(p.x,0.106,p.z));
  scene.add(pools);

  const turnSigns=[];
  // Consistent small arrows on the exit side of each stop establish direction
  // at a glance. Only the sign at the most recently explored stop is lit.
  for(const cfg of district.campuses){
    const at=cfg.at+61,post=ribbonPoint(at,halfRoad+.58),tangent=direction(at);
    const angle=-Math.atan2(tangent.z,tangent.x);
    const frame=localFrame(post.x,post.z,angle);
    frame.brick(0,.65,0,.14,1.25,.14,'#89635e');
    const arrow=new THREE.Shape([[-.76,-.23],[.29,-.23],[.29,-.40],[.91,0],[.29,.40],[.29,.23],[-.76,.23]].map(([x,y])=>new THREE.Vector2(x,y)));
    const material=new THREE.MeshStandardMaterial({color:'#f9cd85',emissive:'#ffab56',emissiveIntensity:0.08,roughness:.85});
    const board=new THREE.Mesh(new THREE.ExtrudeGeometry(arrow,{depth:.12,bevelEnabled:false}),material);
    board.rotation.y=angle;board.position.set(post.x,1.35,post.z);board.castShadow=true;scene.add(board);turnSigns.push(material);
    const next=district.campuses[(turnSigns.length)%district.campuses.length];
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(1.72,.42),new THREE.MeshBasicMaterial({map:nameBlock(next.name),side:THREE.DoubleSide}));
    plate.position.set(post.x+.09*Math.sin(angle),.93,post.z+.09*Math.cos(angle));plate.rotation.y=angle;scene.add(plate);
    const reverse=plate.clone();reverse.rotation.y+=Math.PI;reverse.position.x-=.18*Math.sin(angle);reverse.position.z-=.18*Math.cos(angle);scene.add(reverse);
  }
  function setGuide(id){
    const current=district.campuses.findIndex(site=>site.id===id);
    turnSigns.forEach((material,i)=>{material.emissiveIntensity=i===current ? .68 : .06;});
  }

  const tuft=new THREE.BufferGeometry(),blades=[],bladeColors=[];
  for(let j=0;j<13;j++){
    const a=random()*Math.PI*2,r=Math.sqrt(random())*.46,x=Math.cos(a)*r,z=Math.sin(a)*r;
    const b=random()*Math.PI,width=.045+random()*.063,h=.38+random()*.62,dx=Math.sin(b)*width,dz=Math.cos(b)*width;
    blades.push(x-dx,0,z-dz,x+dx,0,z+dz,x+.09,h,z+.065);
    bladeColors.push(.57,.45,.48,.68,.57,.55,1,.98,.84);
  }
  tuft.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));tuft.setAttribute('color',new THREE.Float32BufferAttribute(bladeColors,3));tuft.computeVertexNormals();
  const bladeMat=leaves.clone();bladeMat.onBeforeCompile=leaves.onBeforeCompile;bladeMat.side=THREE.DoubleSide;bladeMat.vertexColors=true;
  const grasses=['#baa45c','#ccab63','#929960','#adb06c','#c4a676'];
  function meadowBed(p,rx,rz,count,flowers=false){
    for(let i=0;i<count;i++){
      const a=random()*Math.PI*2,r=Math.sqrt(random()),x=p.x+Math.cos(a)*r*rx,z=p.z+Math.sin(a)*r*rz;
      const dx=x-nameX,dz=z-nameZ;
      if(Math.abs(dx*Math.cos(plaza.a)-dz*Math.sin(plaza.a))<5.85 && Math.abs(dx*Math.sin(plaza.a)+dz*Math.cos(plaza.a)-.72)<1.28)continue;
      const size=.47+random()*.49,y=groundHeight(x,z);
      instance(tuft,bladeMat,x,y,z,size*1.55,size*(1.13-.25*r),size*1.55,random()*6.28,grasses[i%5]);
      if(flowers && i%5===0){
        const color=['#ffae38','#ffcb5a','#f49559'][i%3];
        for(let k=0;k<3;k++)instance(shrubGeo,leaves,x+.14*k,y+size*.73,z+(k%2)*.18,.23,.18,.22,a,color);
      }
    }
  }
  for(const cfg of district.campuses){
    const f=localFrame(cfg.x,cfg.z,cfg.a);
    for(const flank of [-1,1])meadowBed(f.point(flank*(cfg.w/2+.95),cfg.d*.32),2.45,4.3,58,true);
  }
  for(let i=0;i<165;i++){
    const at=random()*road.length;
    const p=ribbonPoint(at,(i%2?1:-1)*(halfRoad+3.9+random()*2.5));
    meadowBed(p,2.15,1.75,21,i%3===0);
  }
  for(const side of [-1,1]){
    const bed=plaza.point(side*6.85,2.05);meadowBed(bed,1.75,2.0,65,true);
    const outside=plaza.point(side*12.0,4.10);
    tree(outside.x,outside.z,side<0?.79:.99,side<0?4:1);
  }
  const mill=localFrame(-7.4,2.6,.4);
  const timber='#945d5b';
  instance(new THREE.CylinderGeometry(.72,1.25,1,8),plain,-7.4,2.43,2.6,1,4.86,1,0,'#dca78c');
  instance(pineGeo,folded,-7.4,5.35,2.6,3.35,1.3,3.35,.3,'#7e6283');
  mill.brick(0,1.00,1.04,.8,1.85,.13,timber);
  const axle=new THREE.Group(),pivot=mill.point(0,.98);
  axle.position.set(pivot.x,4.18,pivot.z);axle.rotation.y=mill.a;scene.add(axle);
  const sails=new THREE.Group();axle.add(sails);
  const sparMaterial=new THREE.MeshLambertMaterial({color:timber}),cloth=new THREE.MeshLambertMaterial({color:'#f3bc93'});
  for(let i=0;i<4;i++){
    const arm=new THREE.Group();arm.rotation.z=i*Math.PI/2;sails.add(arm);
    const beam=new THREE.Mesh(boxGeo,sparMaterial);beam.position.y=1.4;beam.scale.set(.10,2.82,.12);arm.add(beam);
    for(let slat=0;slat<6;slat++){
      const panel=new THREE.Mesh(boxGeo,cloth);panel.scale.set(.46+slat*.035,.18,.075);panel.position.set(.22,1.11+slat*.30,.08);arm.add(panel);
    }
  }
  district.obstacle(-7.4,2.6,2.4,2.4);
  const pennants=[];
  for(const idx of [0,4]){
    const cfg=district.campuses[idx],p=localFrame(cfg.x,cfg.z,cfg.a).point(cfg.w/2+.8,cfg.d/2+1.1);
    instance(roundGeo,plain,p.x,2.42,p.z,.12,4.84,.12,0,'#775b71');
    const flag=new THREE.BufferGeometry();
    flag.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,-.69,0,1.68,-.18,.02],3));flag.computeVertexNormals();
    const mesh=new THREE.Mesh(flag,new THREE.MeshLambertMaterial({color:idx?'#e87864':'#f6ae65',side:THREE.DoubleSide}));
    mesh.position.set(p.x,4.72,p.z);scene.add(mesh);pennants.push(mesh);
  }
  const glints=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:'#a7e0da'}),52);
  const rippleSeeds=Array.from({length:52},(_,i)=>{const p=stream.getPoint((i+.25)/52);return {x:p.x+(random()-.5)*2.55,z:p.z+(random()-.5)*2.5,phase:random()*6.28};});
  glints.frustumCulled=false;scene.add(glints);
  const petalGeo=new THREE.BufferGeometry();petalGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,0,.14,.23,.5,0,0,-.5,0,0,.5,0,0,0,-.06,-.27],3));petalGeo.computeVertexNormals();
  const petals=new THREE.InstancedMesh(petalGeo,new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),36);
  petals.frustumCulled=false;scene.add(petals);
  for(let i=0;i<petals.count;i++)petals.setColorAt(i,new THREE.Color(['#ffd592','#ea97aa','#c3aa71'][i%3]));
  function updateWorld(t,driver,dt=0){
    placeLetters();
    coastDriver.value.set(driver.x,driver.z);
    for(const {x,z,halo} of lanterns){
      const near=Math.max(0,1-Math.hypot(driver.x-x,driver.z-z)/10);
      halo.material.opacity=.48+near*.52;halo.scale.setScalar(1.75+near*1.5);
    }
    for(const {cfg,tick} of installations){
      const near=Math.max(0,1-Math.hypot(driver.x-cfg.x,driver.z-cfg.z)/24);
      tick(dt,near);
    }
    sails.rotation.z=-t*.58+.24;
    pennants.forEach((p,i)=>{p.rotation.y=.42+.28*Math.sin(t*2.6+i);p.rotation.x=.19*Math.sin(t*3.7+i);});
    for(const [i,r] of rippleSeeds.entries()){
      const wave=.5+.5*Math.sin(t*1.4+r.phase);
      dummy.position.set(r.x+.32*Math.sin(t*.67+r.phase),.042,r.z);
      dummy.rotation.set(0,-.48,0);dummy.scale.set(.17+wave*.86,.012,.032+wave*.025);
      dummy.updateMatrix();glints.setMatrixAt(i,dummy.matrix);
    }
    glints.instanceMatrix.needsUpdate=true;
    // Petals travel on a repeating world-space grid. Moving the camera never
    // drags a leaf along with it, even on an abrupt change of direction.
    for(let i=0;i<petals.count;i++){
      const phase=i*2.39996,span=26;
      const wrap=(v,centre)=>v-Math.floor((v-centre+span/2)/span)*span;
      const x=wrap(i*11.23+t*.75,driver.x),z=wrap(i*7.61+t*.28+Math.sin(t*.8+phase)*.25,driver.z);
      const size=.14+.10*(i%4)/3;
      dummy.position.set(x,.33+Math.pow(.5+.5*Math.sin(t*.44+phase),1.5)*2.2,z);
      dummy.rotation.set(t*1.8+phase,t+phase,t*1.2);dummy.scale.setScalar(size);
      dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
  }
  updateWorld(0,start);
  for(const mat of [plain,leaves,crownMat,bladeMat,folded])keepDriverVisible(mat);
  for(const {geo,mat,items} of batches.values()){
    const mesh=new THREE.InstancedMesh(geo,mat,items.length);
    for(const [i,[matrix,color]] of items.entries()){mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);}
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
  }

  // The vehicle stays in local car coordinates (+Z is forward). Wheel spin,
  // steering and body roll are driven by the visitor's actual movement.
  const car=new THREE.Group(),body=new THREE.Group();
  car.name="Coast van";scene.add(car);car.add(body);
  function part(geo,color,x,y,z,parent=body) {
    const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:0.66,metalness:0.05}));
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function cuboid(x,y,z,w,h,d,color,parent=body){
    const mesh=part(boxGeo,color,x,y,z,parent);mesh.scale.set(w,h,d);return mesh;
  }
  const steerVan=makeCoastVan(body,canvasTexture);
  const shadow=canvasTexture(128,128,ctx=>{
    const g=ctx.createRadialGradient(64,64,23,64,64,64);
    g.addColorStop(0,'rgba(37,39,33,0.75)');g.addColorStop(1,'rgba(37,39,33,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
  });
  const contact=new THREE.Mesh(new THREE.PlaneGeometry(3.35,5.8),new THREE.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}));
  contact.position.set(0.18,0.016,0.04);contact.rotation.x=-Math.PI/2;car.add(contact);
  // Dust is local to each tire contact and expands while it settles.
  const tirePrints=new THREE.InstancedMesh(new THREE.PlaneGeometry(.23,.76).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#877e8e',transparent:true,opacity:.38,depthWrite:false}),64);
  const tracks=Array.from({length:64},()=>({age:9,x:0,z:0,yaw:0,water:false}));let trackIndex=0;
  const lastTrack=new THREE.Vector2(1e4,1e4);tirePrints.frustumCulled=false;scene.add(tirePrints);
  const streamSamples=stream.getPoints(56);
  const motes=Array.from({length:12},()=>({age:1,x:0,z:0}));
  const dust=new THREE.InstancedMesh(shrubGeo,new THREE.MeshLambertMaterial({color:'#c8a685',flatShading:true}),motes.length);
  dust.frustumCulled=false;scene.add(dust);
  let dustClock=0,dustIndex=0,stillMoving=false;
  const cones=[];
  const coneGeo=new THREE.ConeGeometry(0.28,0.73,8);
  for(const at of [43,53,63,road.stops[2].at+42,road.stops[4].at+45,road.stops[6].at+32]){
    const side=2.90+random()*0.35,p=ribbonPoint(at,side),root=new THREE.Group();
    root.position.copy(p);root.position.y=0.11;
    cuboid(0,0.04,0,0.58,0.08,0.58,'#705454',root);
    part(coneGeo,'#e97545',0,0.42,0,root);
    part(new THREE.CylinderGeometry(0.118,0.17,0.14,8),'#ffe5bb',0,0.43,0,root);
    scene.add(root);
    cones.push({root,spin:0,velocity:new THREE.Vector3(),tilt:0});
  }
  let wheelSpin=0,viewWidth=0,viewHeight=0,cameraRadius=36,lastZoom=1,cameraOrbit=0,hasCamera=false,cameraSettling=false;
  const cameraFocus=new THREE.Vector3(),followOffset=new THREE.Vector3(),desiredOffset=new THREE.Vector3();
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2(),surface=new THREE.Plane(new THREE.Vector3(0,1,0)),groundHit=new THREE.Vector3();
  let atlasDrawn=false;
  function resize(w,h){
    if(w===viewWidth && h===viewHeight)return;
    atlasDrawn=false;
    viewWidth=w;viewHeight=h;camera.aspect=w/h;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
  }
  function render(driver,{steering,speed,jump,lookAngle,zoom,dt,instant,animate,exhibit}){
    car.visible=dust.visible=petals.visible=tirePrints.visible=true;atlasDrawn=false;
    const position=new THREE.Vector3(driver.x,0,driver.z);
    const forward=new THREE.Vector3(Math.sin(driver.yaw),0,Math.cos(driver.yaw));
    wheelSpin+=speed*dt/0.46;
    car.position.copy(position);car.position.y=0.12+jump+groundHeight(driver.x,driver.z);
    car.rotation.y=driver.yaw;
    body.rotation.z=-steering*Math.min(Math.abs(speed)/14,1)*0.072;
    body.rotation.x=Math.sin(driver.x*1.3+driver.z)*Math.min(Math.abs(speed)/14,1)*(driver.offroad?0.026:0.008)-jump*0.06;
    contact.position.y=-0.010-jump;
    if(Math.abs(speed)>1 && jump<.15 && Math.hypot(lastTrack.x-position.x,lastTrack.y-position.z)>.71){
      const water=oceanDepth(position.x,position.z)>.15 || Math.abs(position.x+1)>2 && streamSamples.some(p=>(p.x-position.x)**2+(p.z-position.z)**2<4.9);
      for(const side of [-.92,.92]){
        const trace=tracks[trackIndex++%tracks.length];
        Object.assign(trace,{age:0,x:position.x-forward.x+forward.z*side,z:position.z-forward.z-forward.x*side,yaw:driver.yaw,water});
        tirePrints.setColorAt((trackIndex-1)%tracks.length,new THREE.Color(water?'#ffffff':'#aaa6b7'));
      }
      tirePrints.instanceColor.needsUpdate=true;
      lastTrack.set(position.x,position.z);
    }
    for(const [i,trace] of tracks.entries()){
      trace.age=Math.min(9,trace.age+dt);const remaining=Math.max(0,1-trace.age/(trace.water?1.6:5.6));
      dummy.position.set(trace.x,groundHeight(trace.x,trace.z)+.114,trace.z);
      dummy.rotation.set(0,trace.yaw+(trace.water?Math.PI/2:0),0);
      dummy.scale.set(remaining*(trace.water?1.4:1),1,remaining*(trace.water?1.5+trace.age:1));
      dummy.updateMatrix();tirePrints.setMatrixAt(i,dummy.matrix);
    }
    tirePrints.instanceMatrix.needsUpdate=true;
    stillMoving=false;
    if(driver.offroad && oceanDepth(driver.x,driver.z)<.1 && Math.abs(speed)>3 && jump<0.08){
      dustClock+=dt;
      if(dustClock>0.10){
        dustClock=0;
        const side=dustIndex%2?0.84:-0.84;
        const mote=motes[dustIndex++%motes.length];
        Object.assign(mote,{age:0,x:position.x-forward.x*1.2+forward.z*side,z:position.z-forward.z*1.2-forward.x*side});
      }
    }
    for(const [i,mote] of motes.entries()){
      mote.age=Math.min(1,mote.age+dt*1.6);
      const size=Math.sin(mote.age*Math.PI)*0.72;
      dummy.position.set(mote.x,0.12+mote.age*0.9,mote.z);
      dummy.rotation.set(0,i+0.5*mote.age,0);
      dummy.scale.set(size,size*0.74,size);
      dummy.updateMatrix();dust.setMatrixAt(i,dummy.matrix);
      if(mote.age<1)stillMoving=true;
    }
    dust.instanceMatrix.needsUpdate=true;
    for(const cone of cones){
      const dx=cone.root.position.x-position.x,dz=cone.root.position.z-position.z;
      if(jump<0.45 && Math.abs(speed)>1.3 && dx*dx+dz*dz<2.8 && cone.tilt<0.1){
        cone.velocity.copy(forward).multiplyScalar(Math.sign(speed)*3.4);
        cone.spin=3.7;cone.tilt=0.1;
      }
      if(cone.spin || cone.velocity.lengthSq()>0.001){
        stillMoving=true;
        cone.root.position.addScaledVector(cone.velocity,dt);
        cone.velocity.multiplyScalar(Math.exp(-4*dt));
        cone.tilt=Math.min(1.39,cone.tilt+cone.spin*dt);
        cone.root.rotation.z=cone.tilt;
        if(cone.tilt>=1.39)cone.spin=0;
      }
    }
    steerVan(steering*.53,wheelSpin);
    if(animate)worldTime.value+=dt;
    updateWorld(worldTime.value,position,animate?dt:0);
    // Use the exact same simulated position for the van and the camera.
    // Only the composition offset eases. Crossing a proximity threshold or
    // wrapping the island therefore cannot tug the lens away from the van.
    const aspect=viewWidth/viewHeight;
    const smooth=instant||!animate||!hasCamera?1:-Math.expm1(-dt*4.8);
    cameraOrbit+=(lookAngle-cameraOrbit)*(instant||!animate||!hasCamera?1:-Math.expm1(-dt*22));
    const azimuth=Math.PI*.25+cameraOrbit,rx=Math.cos(azimuth),rz=-Math.sin(azimuth);
    let radius=Math.max(36,27/aspect);
    desiredOffset.set(0,.76,0);
    if(exhibit){
      const opening=exhibit===district.campuses[0];
      const gate=exhibit.gate,bias=aspect<1?.49:.28;
      const exhibitWeight=opening ? .38 : .49;
      desiredOffset.x=(gate.x-driver.x)*bias*(1-exhibitWeight)+(exhibit.x-driver.x)*exhibitWeight;
      desiredOffset.z=(gate.z-driver.z)*bias*(1-exhibitWeight)+(exhibit.z-driver.z)*exhibitWeight;
      if(opening){
        const dx=nameX-driver.x,dz=nameZ-driver.z;
        desiredOffset.x+=(dx-desiredOffset.x)*.21;
        desiredOffset.z+=(dz-desiredOffset.z)*.21;
        const sideways=((dx-desiredOffset.x)*rx+(dz-desiredOffset.z)*rz)*Math.max(0,1-aspect)*.84;
        desiredOffset.x+=rx*sideways;desiredOffset.z+=rz*sideways;desiredOffset.y+=.66;
      }
      const gateGap=Math.abs((gate.x-driver.x)*rx+(gate.z-driver.z)*rz);
      const exhibitGap=Math.abs((exhibit.x-driver.x)*rx+(exhibit.z-driver.z)*rz);
      radius=Math.max(41+(opening?2.2:0),(opening?34:27)/aspect,(gateGap+5)/(.43*aspect)+2.2,(exhibitGap+8.5)/(.42*aspect));
    }
    if(!animate && !exhibit && hasCamera && !instant){
      // Keep the parked composition steady on departure in reduced motion.
      desiredOffset.copy(followOffset);radius=cameraRadius/lastZoom;
    }
    const desiredRadius=radius*zoom;lastZoom=zoom;
    followOffset.lerp(desiredOffset,smooth);
    cameraFocus.copy(position).add(followOffset);cameraFocus.y+=groundHeight(driver.x,driver.z);
    cameraRadius+=(desiredRadius-cameraRadius)*smooth;
    cameraSettling=followOffset.distanceToSquared(desiredOffset)>.000025 || Math.abs(cameraRadius-desiredRadius)>.008 || Math.abs(lookAngle-cameraOrbit)>.0004;
    const elevation=Math.PI*0.19;
    const reach=cameraRadius*Math.cos(elevation);
    camera.position.set(cameraFocus.x+reach*Math.sin(azimuth),cameraFocus.y+cameraRadius*Math.sin(elevation),cameraFocus.z+reach*Math.cos(azimuth));
    camera.lookAt(cameraFocus);camera.updateMatrixWorld();
    blockers.value.copy(car.position);blockers.value.y+=.9;blockers.value.applyMatrix4(camera.matrixWorldInverse);
    cutout.value=1;hasCamera=true;
    renderer.render(scene,camera);
  }
  function renderAtlas() {
    if(atlasDrawn)return;
    placeLetters();
    const scale=Math.min(viewWidth/1536,viewHeight/1024);
    const angle=Math.asin(0.145/0.215),centreZ=(512-480)*0.215;
    atlasCamera.left=-viewWidth/scale*0.145/2;atlasCamera.right=-atlasCamera.left;
    atlasCamera.top=viewHeight/scale*0.145/2;atlasCamera.bottom=-atlasCamera.top;
    atlasCamera.position.set(0,230*Math.sin(angle),centreZ+230*Math.cos(angle));
    atlasCamera.lookAt(0,0,centreZ);atlasCamera.updateProjectionMatrix();
    car.visible=dust.visible=petals.visible=tirePrints.visible=false;
    cutout.value=0;
    const fog=scene.fog;scene.fog=null;
    renderer.render(scene,atlasCamera);scene.fog=fog;
    atlasDrawn=true;
  }
  function project(p) {
    const v=new THREE.Vector3(p.x,p.y,p.z).project(camera);
    return {x:(v.x+1)*viewWidth/2,y:(1-v.y)*viewHeight/2,visible:v.z>0 && v.z<1};
  }
  function aimRay(x,y){
    pointer.set(x/viewWidth*2-1,1-y/viewHeight*2);
    ray.setFromCamera(pointer,camera);
  }
  return {resize,render,renderAtlas,project,setGuide,
    overVan(x,y){
      aimRay(x,y);
      return ray.intersectObject(body,true).length>0;
    },
    groundUnderPointer(x,y,driver){
      aimRay(x,y);surface.constant=-groundHeight(driver.x,driver.z)-.12;
      return ray.ray.intersectPlane(surface,groundHit);
    },
    moveLetters(car,speed,dt,jump,guided=false,powered=false){
      const result=blocks.step(car,speed,dt,jump,guided,powered);
      if(blocks.moving){placeLetters();atlasDrawn=false;}
      return result;
    },
    get looseBlocks(){return blocks.moving;},
    get moving(){return stillMoving||blocks.moving||cameraSettling;}
  };
}
