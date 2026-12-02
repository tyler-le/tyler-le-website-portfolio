// Planar rigid bodies for the freestanding letters. Positions, sizes, and
// speed use the same metres and seconds as the drivetrain.
function contact(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  if(Math.abs(dx)>a.hw+a.hd+b.hw+b.hd || Math.abs(dz)>a.hw+a.hd+b.hw+b.hd)return null;
  const ac=Math.cos(a.angle),as=Math.sin(a.angle),bc=Math.cos(b.angle),bs=Math.sin(b.angle);
  let depth=Infinity,nx=0,nz=0;
  for(const [x,z] of [[ac,-as],[as,ac],[bc,-bs],[bs,bc]]){
    const ra=a.hw*Math.abs(ac*x-as*z)+a.hd*Math.abs(as*x+ac*z);
    const rb=b.hw*Math.abs(bc*x-bs*z)+b.hd*Math.abs(bs*x+bc*z);
    const distance=dx*x+dz*z,overlap=ra+rb-Math.abs(distance);
    if(overlap<=0)return null;
    if(overlap<depth){const sign=distance<0?-1:1;depth=overlap;nx=x*sign;nz=z*sign;}
  }
  return {depth,nx,nz};
}
function separate(a,b,c){
  const total=a.inv+b.inv,amount=c.depth*.92/total;
  // The directed vehicle owns its path. Impacts change its speed, while
  // positional correction goes to the props so a pile cannot trap the van.
  if(a.driver){b.x+=c.nx*c.depth;b.z+=c.nz*c.depth;}
  else{
    a.x-=c.nx*amount*a.inv;a.z-=c.nz*amount*a.inv;
    b.x+=c.nx*amount*b.inv;b.z+=c.nz*amount*b.inv;
  }
  const closing=(a.vx-b.vx)*c.nx+(a.vz-b.vz)*c.nz;
  if(closing<=0)return 0;
  const impulse=closing/total; // Inelastic contact. The van pays for every shove.
  a.vx-=impulse*c.nx*a.inv;a.vz-=impulse*c.nz*a.inv;
  b.vx+=impulse*c.nx*b.inv;b.vz+=impulse*c.nz*b.inv;
  return impulse;
}
export function createNameBlocks(shapes){
  const blocks=shapes.map(shape=>({...shape,inv:1/(1.55*shape.hw/.65),vx:0,vz:0,spin:0,rock:0}));
  let moving=false;
  function step(car,speed,dt,jump=0,guided=false,powered=false){
    const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw);
    const van={driver:true,x:car.x,z:car.z,hw:1.0,hd:1.82,angle:car.yaw,inv:guided?0:1,
      vx:fx*speed,vz:fz*speed};
    // A resting letter stays put. Kinetic friction consumes energy during a
    // slide and a glancing blow applies a limited turn about the base.
    moving=false;
    for(const block of blocks){
      const velocity=Math.hypot(block.vx,block.vz);
      const friction=velocity?Math.max(0,1-6.8*dt/velocity):0;
      block.vx*=friction;block.vz*=friction;
      block.spin*=Math.exp(-dt*5.3);block.rock*=Math.exp(-dt*9);
      if(Math.abs(block.spin)<.008)block.spin=0;
      block.x+=block.vx*dt;block.z+=block.vz*dt;block.angle+=block.spin*dt;
    }
    for(let pass=0;pass<3;pass++){
      for(const [i,b] of blocks.entries()){
        const hit=jump<1.08 && contact(van,b);
        if(hit){
          const arm=Math.max(-b.hw,Math.min(b.hw,(van.x-b.x)*Math.cos(b.angle)-(van.z-b.z)*Math.sin(b.angle)));
          const impulse=separate(van,b,hit);
          const normal=hit.nx*Math.sin(b.angle)+hit.nz*Math.cos(b.angle);
          b.spin+=Math.max(-.65,Math.min(.65,-arm*normal*impulse*b.inv*.46));
          b.rock=Math.max(-.065,Math.min(.065,b.rock+normal*impulse*.010));
        }
        for(let j=i+1;j<blocks.length;j++){
          const overlap=contact(b,blocks[j]);if(overlap)separate(b,blocks[j],overlap);
        }
      }
    }

    moving=blocks.some(b=>Math.abs(b.vx)+Math.abs(b.vz)+Math.abs(b.spin)+Math.abs(b.rock)>.013);
    if(guided)return speed;
    const along=(van.vx*fx+van.vz*fz)*Math.sign(speed);
    const crawl=powered?Math.min(Math.abs(speed),3.0):0;
    return Math.sign(speed)*Math.max(crawl,along);
  }
  return {blocks,step,get moving(){return moving;}};
}
