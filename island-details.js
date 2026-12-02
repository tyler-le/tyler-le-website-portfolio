// Details shared by the seven campuses, in metres in each building's frame.
import * as THREE from './vendor/three.module.min.js';
import {paintCourse,paintSurfAd} from './exhibit-screens.js';

export function makeNameSculpture() {
  // Original block lettering. Each glyph has a bevel, solid sides, and a
  // continuous front face so the name is readable from across the plaza.
  const outlines={
    T:[[0,1],[0.92,1],[0.92,0.76],[0.59,0.76],[0.59,0],[0.32,0],[0.32,0.76],[0,0.76]],
    Y:[[0,1],[0.29,1],[0.52,0.62],[0.75,1],[1.05,1],[0.66,0.38],[0.66,0],[0.38,0],[0.38,0.38]],
    L:[[0,1],[0.27,1],[0.27,0.24],[0.83,0.24],[0.83,0],[0,0]],
    E:[[0,1],[0.84,1],[0.84,0.77],[0.26,0.77],[0.26,0.61],[0.75,0.61],[0.75,0.39],[0.26,0.39],[0.26,0.23],[0.86,0.23],[0.86,0],[0,0]],
    R:[[0,1],[0.64,1],[0.83,0.94],[0.94,0.78],[0.94,0.57],[0.86,0.43],[0.73,0.36],[1.01,0],[0.67,0],[0.42,0.33],[0.27,0.33],[0.27,0],[0,0]]
  };
  const face=new THREE.MeshStandardMaterial({color:'#fff1cd',emissive:'#d6c395',emissiveIntensity:0.24,roughness:0.68});
  const sides=new THREE.MeshStandardMaterial({color:'#238b84',roughness:0.78});
  const group=new THREE.Group();
  let x=0;
  for(const letter of 'TYLER LE'){
    if(letter===' '){x+=0.38;continue;}
    const points=outlines[letter];
    const path=new THREE.Shape(points.map(([u,v])=>new THREE.Vector2(u,v)));
    if(letter==='R')path.holes.push(new THREE.Path([[.27,.57],[.57,.57],[.66,.62],[.66,.73],[.59,.77],[.27,.77]].map(([u,v])=>new THREE.Vector2(u,v))));
    const geo=new THREE.ExtrudeGeometry(path,{depth:0.34,bevelEnabled:true,bevelThickness:0.023,bevelSize:0.018,bevelSegments:1});
    const mesh=new THREE.Mesh(geo,[face,sides]);mesh.position.x=x;mesh.receiveShadow=mesh.castShadow=true;group.add(mesh);
    x+=Math.max(...points.map(p=>p[0]))+0.09;
  }
  for(const mesh of group.children)mesh.position.x-=(x-0.09)/2;
  return group;
}

export function createInstallation(cfg,site,scene,district,driverCutout){
  const root=new THREE.Group();root.position.set(cfg.x,0,cfg.z);root.rotation.y=cfg.a;scene.add(root);
  const cube=new THREE.BoxGeometry(),cylinder=new THREE.CylinderGeometry(.5,.5,1,12);
  const matCache=new Map();
  function material(color){
    if(!matCache.has(color))matCache.set(color,new THREE.MeshLambertMaterial({color,flatShading:true}));
    return matCache.get(color);
  }
  const teal='#338c8c',shell='#fff0c7',brass='#f4b561',wood='#ac7865',ink='#354a60',coral='#ec8471';
  function shape(geo,color,x,y,z,w,h,d,parent=root){
    const m=new THREE.Mesh(geo,material(color));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  const box=(x,y,z,w,h,d,c,parent)=>shape(cube,c,x,y,z,w,h,d,parent);
  const drum=(x,y,z,w,h,d,c,parent)=>shape(cylinder,c,x,y,z,w,h,d,parent);
  function group(x,y,z,parent=root){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function solid(u,v,w,d){const p=site.point(u,v);district.obstacle(p.x,p.z,w,d,site.a);}
  function rod(a,b,r,color,parent=root){
    const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b);
    const m=drum(0,0,0,r,from.distanceTo(to),r,color,parent);m.position.copy(from).lerp(to,.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),to.sub(from).normalize());return m;
  }
  function drumFace(x,y,z,r,thickness,c,parent){
    const m=drum(x,y,z,r,thickness,r,c,parent);m.rotation.x=Math.PI/2;return m;
  }
  const deckColor=cfg.id==='amazon'?wood:'#d1beae';
  drum(0,.055,0,cfg.w+.65,.16,cfg.d+1.75,deckColor);
  const steps=[];
  const animate=(fn)=>steps.push(fn);
  const luminous=(m,color)=>{m.material=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.30,roughness:.66});return m;};
  function platform(x,z,w,d){
    box(x,.26,z,w,.31,d,wood);
    for(let i=0;i<Math.ceil(w/.75);i++)box(x-w/2+.22+i*.75,.432,z,.045,.025,d*.98,'#8e6c68');
  }
  // A bevelled housing catches the sun along the silhouette of each device.
  function housing(parent,x,y,z,w,h,depth,r,color){
    const edge=new THREE.Shape(),l=-w/2,b=-h/2;
    edge.moveTo(l+r,b);edge.lineTo(-l-r,b);edge.quadraticCurveTo(-l,b,-l,b+r);
    edge.lineTo(-l,-b-r);edge.quadraticCurveTo(-l,-b,-l-r,-b);edge.lineTo(l+r,-b);
    edge.quadraticCurveTo(l,-b,l,-b-r);edge.lineTo(l,b+r);edge.quadraticCurveTo(l,b,l+r,b);
    const geo=new THREE.ExtrudeGeometry(edge,{depth,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:1,curveSegments:3});
    return shape(geo,color,x,y,z-depth/2,1,1,1,parent);
  }
  function display(parent,x,y,z,width,height,paint){
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=288;
    const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture}));
    screen.position.set(x,y,z);parent.add(screen);
    let lastFrame=-1;
    animate((t,k)=>{
      // Show a complete poster immediately. Upload frames only when a visitor
      // is close enough to see them.
      const frame=Math.floor(t*12);
      if(lastFrame>=0 && (frame===lastFrame||k<.025))return;
      paint(ctx,frame/12);texture.needsUpdate=true;lastFrame=frame;
    });
  }
  if(cfg.id==='google'){
    const robot=group(0,.08,0);robot.rotation.y=.63-cfg.a;
    const sphere=new THREE.SphereGeometry(1,12,8);
    const enamel='#adcfc4',visor='#1d3f50';
    drum(0,.15,0,5.5,.30,4.4,'#789b96',robot);
    for(const side of [-1,1]){
      rod([side*.78,.65,0],[side*.61,1.63,0],.59,ink,robot);
      housing(robot,side*.81,.57,.21,1.14,.47,1.53,.20,enamel);
    }
    housing(robot,0,2.35,0,2.77,1.89,1.52,.43,shell);
    housing(robot,0,2.35,.83,1.58,.87,.13,.14,visor);
    const indicators=['#78aeef','#f38471','#ffd065','#83c797'].map((c,i)=>
      luminous(box(-.49+i*.33,2.32,.925,.17,.42,.06,c,robot),c));
    drum(0,3.39,0,.83,.37,.83,brass,robot);
    const head=group(0,4.32,0,robot);
    housing(head,0,0,0,3.38,1.60,1.68,.44,enamel);
    housing(head,0,.02,.90,2.85,1.07,.13,.30,visor);
    const eyes=[];
    for(const side of [-1,1]){
      const eye=luminous(shape(sphere,'#b5f3d2',side*.61,.08,1.01,.18,.23,.08,head),'#b5f3d2');
      eyes.push(eye);
      const ear=drumFace(side*1.71,0,0,.62,.26,brass,head);ear.rotation.set(0,0,Math.PI/2);
    }
    rod([.79,.65,-.12],[1.04,1.32,-.12],.10,ink,head);
    shape(sphere,coral,1.04,1.34,-.12,.21,.21,.21,head);
    const wave=group(1.48,2.84,0,robot);
    rod([0,0,0],[.68,-.21,.08],.41,enamel,wave);drumFace(.67,-.20,.08,.49,.52,brass,wave);
    rod([.68,-.20,.08],[1.07,.56,.14],.36,teal,wave);
    housing(wave,1.08,.79,.14,.56,.63,.38,.15,shell);
    rod([-1.36,2.87,0],[-1.80,2.25,.12],.47,enamel,robot);
    rod([-1.80,2.25,.12],[-1.75,1.84,.23],.39,teal,robot);shape(sphere,shell,-1.75,1.68,.23,.30,.32,.28,robot);
    solid(0,0,3.55,1.65);
    animate((t,k)=>{
      head.rotation.y=Math.sin(t*.70)*(.06+.26*k);
      wave.rotation.z=.08+k*(.24+.24*Math.sin(t*3.4));
      const blink=1-.85*Math.max(0,Math.cos(t*1.7+2))**50;
      for(const eye of eyes)eye.scale.y=.23*blink;
      indicators.forEach((light,i)=>{light.scale.y=.22+.24*(.5+.5*Math.sin(t*3+i));});
    });
  }else if(cfg.id==='coursera'){
    platform(0,0,8.4,4.8);solid(0,0,6.1,3.25);
    const laptop=group(0,.45,0);laptop.rotation.y=.61-cfg.a;
    housing(laptop,0,.22,.02,6.65,.28,3.84,.13,'#80a4b1');
    for(let row=0;row<4;row++)for(let col=0;col<12;col++)
      box(-2.47+col*.45,.39,-.81+row*.29,.36,.07,.21,ink,laptop);
    box(0,.386,1.10,1.94,.035,.74,'#bcc9c6',laptop);
    const lid=group(0,.43,-1.67,laptop);
    housing(lid,0,1.99,0,6.54,3.98,.26,.19,ink);
    display(lid,0,2.02,.185,6.05,3.40,paintCourse);
    drumFace(0,3.85,.17,.095,.06,teal,lid);
    animate((t,k)=>{lid.rotation.x=-.23+.10*k;});
  }else if(cfg.id==='amazon'){
    platform(0,0,9.2,5.5);solid(0,0,6.8,2.5);
    const tv=group(0,.44,0);tv.rotation.y=.68-cfg.a;
    for(const side of [-1,1])rod([side*2.37,0,.57],[side*2.03,.73,.38],.28,ink,tv);
    housing(tv,0,2.69,0,7.45,4.16,2.02,.46,'#b97555');
    housing(tv,-.47,2.73,1.08,5.97,3.49,.20,.26,ink);
    display(tv,-.47,2.76,1.24,5.66,3.18,paintSurfAd);
    housing(tv,2.98,2.72,1.04,.88,3.42,.21,.17,'#e1b789');
    for(const y of [3.71,3.07]){
      drumFace(2.98,y,1.24,.45,.13,ink,tv);
      box(2.98,y,1.32,.05,.25,.04,shell,tv).rotation.z=-.42;
    }
    for(let i=0;i<6;i++)box(2.98,1.48+i*.16,1.18,.52,.058,.035,'#81655e',tv);
    drum(0,4.86,-.37,1.03,.25,1.03,ink,tv);
    for(const side of [-1,1])rod([0,4.92,-.37],[side*1.45,6.22,-.56],.073,brass,tv);
  }else if(cfg.id==='education'){
    for(let i=0;i<4;i++)box(0,.2+i*.24,-1.52+i*.18,10.7-i*.8,.43+i*.42,5.5-i*.90,i%2?'#bda3ad':'#dbc6b2');
    solid(0,-1.5,9.9,4.2);
    for(const side of [-1,1]){const leaf=box(side*1.28,2.44,-1.15,2.65,.22,3.0,shell);leaf.rotation.z=side*.17;
      for(let i=0;i<5;i++){const line=box(side*1.30,2.60,-2.15+i*.4,1.77,.04,.048,teal);line.rotation.z=side*.17;}}
    const pageHinge=group(0,2.45,-1.15);
    box(.94,.14,0,1.85,.055,2.84,'#f6ddab',pageHinge);
    animate((t,k)=>{pageHinge.rotation.z=.23+k*(.20+.32*(1+Math.sin(t*.8)));});
    for(const side of [-1,1]){box(side*4.65,.43,2.22,1.66,.52,.96,wood);box(side*4.65,.74,2.22,1.89,.11,1.05,brass);}
  }else if(cfg.id==='general-atomics'){
    solid(0,0,2.9,2.9);drum(0,.40,0,3.7,.62,3.7,teal);drum(0,1.85,0,.54,2.70,.54,brass);
    const plane=group(0,3.31,0);shape(new THREE.SphereGeometry(1,12,7),coral,0,0,0,.48,.49,3.20,plane);
    const airfoil=new THREE.Shape([[-3.8,-.58],[-3.25,.15],[-.4,.82],[.4,.82],[3.25,.15],[3.8,-.58],[.45,-.05],[-.45,-.05]].map(p=>new THREE.Vector2(...p)));
    const wing=shape(new THREE.ExtrudeGeometry(airfoil,{depth:.15,bevelEnabled:false}),shell,0,.12,0,1,1,1,plane);wing.rotation.x=Math.PI/2;
    box(0,.08,-2.22,2.47,.14,.69,teal,plane);box(0,.39,-2.37,.13,.73,.72,teal,plane);
    for(const x of [-4.8,4.8]){rod([x,0,-1.4],[x,2.71,-1.4],.14,brass);const vane=group(x,2.62,-1.4);
      shape(new THREE.ConeGeometry(.36,1.65,8),coral,.72,0,0,1,1,1,vane).rotation.z=-Math.PI/2;
      animate((t,k)=>vane.rotation.y=.55*Math.sin(t*.75+x)*(.3+k));}
    animate((t,k)=>{plane.rotation.y=t*.12;plane.rotation.z=Math.sin(t*1.14)*(.055+k*.20);});
  }else if(cfg.id==='cardea'){
    solid(0,-.2,8.4,3.1);platform(0,-.2,9.4,3.75);
    box(0,1.09,-.10,8.15,.38,2.7,shell);
    for(const x of [-3.55,3.55])for(const z of [-.95,.95])box(x,.72,z,.25,.9,.25,teal);
    const arm=group(-.4,1.3,-.15);drum(0,.24,0,1.2,.48,1.2,teal,arm);
    rod([0,.38,0],[.62,1.83,0],.51,coral,arm);drumFace(.62,1.83,0,.58,.64,brass,arm);
    rod([.62,1.83,0],[2.08,1.47,0],.33,teal,arm);box(2.08,1.18,0,.22,.61,.23,ink,arm);
    const vial=drum(2.08,.78,0,.25,.55,.25,'#8ad5c0',arm);
    for(const x of [-2.94,2.90]){box(x,1.49,0,1.52,.26,1.60,ink);for(const dx of [-.39,.39])for(const z of [-.43,.12,.58]){
      drum(x+dx,1.88,z,.28,.66,.28,'#a5dacf');drum(x+dx,2.23,z,.30,.14,.30,brass);}}
    animate((t,k)=>{arm.rotation.y=Math.sin(t*.7)*(.25+k*.97);vial.position.y=.75+.12*Math.cos(t*1.4);});
  }else{
    solid(0,-.5,8.6,1.75);platform(0,-.5,9.65,3.2);
    for(const x of [-3.8,3.8])box(x,2.25,-.5,.48,3.95,.62,teal);
    box(0,4.15,-.5,8.05,.42,.64,teal);
    for(let row=0;row<3;row++){
      const y=1.25+row*.94;rod([-3.65,y,-.5],[3.65,y,-.5],.10,brass);
      for(let col=0;col<5;col++){
        const bead=shape(new THREE.SphereGeometry(1,10,6),[coral,brass,'#84ccc0'][row],0,y,-.5,.29,.44,.44);
        const origin=-2.9+col*.67+(row%2)*1.1;
        animate((t,k)=>bead.position.x=origin+k*(.6+.6*Math.sin(t*.71+row-col*.2)));
      }
    }
  }
  let time=0,energy=0;
  if(driverCutout){const materials=new Set();root.traverse(m=>{if(m.isMesh)materials.add(m.material);});for(const m of materials)driverCutout(m);}
  return (dt,near)=>{
    energy+=(near-energy)*(1-Math.exp(-dt*3.2));
    time+=dt*(.30+energy*1.4);
    for(const fn of steps)fn(time,energy);
  };
}
