import * as THREE from './vendor/three.module.min.js';

// Built in vehicle coordinates, with the cab at +Z and the axle along X.
export function makeCoastVan(body,canvasTexture){
  const paint=color=>new THREE.MeshStandardMaterial({color,roughness:.66});
  const sea=paint('#62d6be'),cream=paint('#fff0ca'),deep=paint('#193951'),brass=paint('#f4b460');
  const glass=paint('#385c78'),rubber=paint('#323444'),coral=paint('#fc8b59');
  const chassis=new THREE.Group();body.add(chassis);
  const block=new THREE.BoxGeometry();
  function piece(geo,mat,x,y,z,stage=chassis){
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.receiveShadow=true;stage.add(m);return m;
  }
  function box(x,y,z,w,h,d,mat,parent){
    const m=piece(block,mat,x,y,z,parent);m.scale.set(w,h,d);return m;
  }
  // Rings with clipped corners give the cab and the tail their own profiles.
  function hull(rings,material){
    const verts=[],indices=[];
    for(const [y,w,back,front,cut] of rings){
      for(const [x,z] of [[-w+cut,front],[w-cut,front],[w,front-cut],[w,back+cut],[w-cut,back],[-w+cut,back],[-w,back+cut],[-w,front-cut]])verts.push(x,y,z);
    }
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<8;i++){
      const a=j*8+i,b=j*8+(i+1)%8;indices.push(a,b,b+8,a,b+8,a+8);
    }
    for(let i=1;i<7;i++){indices.push(0,i+1,i);const n=8*(rings.length-1);indices.push(n,n+i,n+i+1);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(indices);geo.computeVertexNormals();
    material.side=THREE.DoubleSide;piece(geo,material,0,0,0);
  }
  hull([[.38,.87,-1.75,1.55,.19],[.60,.98,-1.89,1.74,.23],[1.27,.99,-1.89,1.78,.25]],sea);
  hull([[1.26,.992,-1.89,1.78,.25],[1.38,.992,-1.88,1.77,.25]],brass);
  hull([[1.375,.99,-1.88,1.77,.25],[1.54,.96,-1.87,1.72,.21],[2.07,.89,-1.78,1.49,.23]],cream);
  hull([[2.05,.91,-1.80,1.54,.25],[2.15,.95,-1.84,1.57,.27],[2.24,.84,-1.73,1.47,.22]],cream);
  for(const side of [-1,1]){
    const wind=box(side*.376,1.785,1.651,.695,.50,.055,glass);wind.rotation.x=-.34;
    for(const [z,len] of [[.95,.75],[-.08,.94],[-1.11,.87]]){
      const pane=box(side*.939,1.786,z,.038,.43,len,glass);pane.rotation.z=side*.115;
      box(side*.985,1.46,z,.028,.034,len+.06,deep);
    }
    for(const z of [-.61,.53])box(side*.991,.99,z,.022,.48,.024,glass);
    box(side*.999,1.18,.39,.04,.055,.18,deep);
    box(side*1.03,1.60,1.30,.22,.052,.054,brass);
    box(side*1.14,1.65,1.30,.13,.20,.10,sea);
    const tail=box(side*.67,.88,-1.895,.16,.26,.06,new THREE.MeshBasicMaterial({color:'#ff806d'}));
    tail.name='tail';
    box(side*.63,1.78,-1.81,.39,.38,.045,glass).rotation.x=.13;
  }
  box(0,.50,1.76,1.67,.14,.16,cream);box(0,.51,-1.92,1.69,.14,.14,cream);
  const lens=new THREE.MeshBasicMaterial({color:'#ffecb3'});
  for(const side of [-1,1]){
    const bezel=piece(new THREE.CylinderGeometry(.204,.204,.10,14),brass,side*.61,.98,1.777);bezel.rotation.x=Math.PI/2;
    const light=piece(new THREE.CylinderGeometry(.146,.146,.036,14),lens,side*.61,.98,1.846);light.rotation.x=Math.PI/2;
    box(side*.39,1.15,1.795,.39,.058,.038,cream).rotation.z=side*.18;
  }
  for(let i=0;i<4;i++)box(0,.78+i*.055,1.795,.49,.024,.032,deep);
  const logo=canvasTexture(256,96,ctx=>{
    ctx.fillStyle='#fff0c8';ctx.fillRect(0,0,256,96);
    ctx.fillStyle='#174b59';ctx.font='bold 64px sans-serif';ctx.textAlign='center';ctx.fillText('TL',128,72);
  });
  const badge=piece(new THREE.PlaneGeometry(.34,.13),new THREE.MeshBasicMaterial({map:logo}),0,.76,-1.903);badge.rotation.y=Math.PI;
  for(const z of [-.95,.77]){
    for(const x of [-.69,.69])box(x,2.27,z,.11,.19,.13,deep);
    box(0,2.37,z,1.65,.09,.14,brass);
  }
  const boardGroup=new THREE.Group();boardGroup.rotation.y=-.08;boardGroup.position.set(.04,2.46,-.07);chassis.add(boardGroup);
  const boardShape=new THREE.Shape();boardShape.moveTo(0,1.77);boardShape.bezierCurveTo(.38,1.55,.50,.62,.44,-.42);boardShape.quadraticCurveTo(.41,-1.25,.25,-1.64);boardShape.lineTo(-.25,-1.64);boardShape.bezierCurveTo(-.55,-.71,-.53,1.40,0,1.77);
  const board=piece(new THREE.ExtrudeGeometry(boardShape,{depth:.075,bevelEnabled:true,bevelThickness:.032,bevelSize:.025,bevelSegments:1,curveSegments:7}),coral,0,.075,0,boardGroup);board.rotation.x=Math.PI/2;
  box(0,.092,-.03,.045,.022,3.08,cream,boardGroup);
  for(const z of [-.95,.77])box(0,.10,z,.88,.05,.095,deep,boardGroup);
  const wheels=[];
  for(const x of [-.97,.97])for(const z of [-1.13,1.04]){
    const hub=new THREE.Group();hub.position.set(x,.445,z);chassis.add(hub);
    const rotor=new THREE.Group();hub.add(rotor);
    function disc(radius,width,offset,mat){
      const m=piece(new THREE.CylinderGeometry(radius,radius,width,16),mat,Math.sign(x)*offset,0,0,rotor);m.rotation.z=Math.PI/2;
    }
    disc(.432,.28,0,rubber);disc(.304,.037,.148,cream);disc(.225,.045,.174,sea);disc(.109,.052,.201,brass);
    for(let i=0;i<5;i++){
      const a=i*2*Math.PI/5;box(Math.sign(x)*.20,.158*Math.cos(a),.158*Math.sin(a),.025,.044,.044,deep,rotor);
    }
    wheels.push({hub,rotor,front:z>0});
  }
  return (steering,spin)=>{
    for(const wheel of wheels){wheel.hub.rotation.y=wheel.front?steering:0;wheel.rotor.rotation.x=spin;}
  };
}
