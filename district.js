// Metres on the ground and pixels in the illustrated map share one origin.
export const toGround = ({x,y}) => ({x:(x-768)*0.145,z:(y-480)*0.215});
export const toAtlas = ({x,z}) => ({x:x/0.145+768,y:z/0.215+480});
export const bounds = {x:112,z:98};
export function coastline(angle) {
  const c=Math.abs(Math.cos(angle))/97,s=Math.abs(Math.sin(angle))/80;
  return (c**3.2+s**3.2)**(-1/3.2)*(1+0.044*Math.sin(angle*3+0.1)+0.023*Math.cos(angle*7));
}
// Low ridges at the shore share their profile with the car and chase camera.
export const hills = [[29,-73,16,8,4],[-68,-58,13,9,4.2],[86,-4,12,11,4],[-85,27,9,12,3.6],[8,72,13,8,3.4]];
export function oceanDepth(x,z){
  const shore=coastline(Math.atan2(z,x));
  return Math.max(0,Math.min(1,(Math.hypot(x,z)-shore*.985)/(shore*.065)));
}
export function groundHeight(x,z) {
  let y=-1.09*oceanDepth(x,z);
  for(const [cx,cz,rx,rz,h] of hills){const rise=h*(1-Math.hypot((x-cx)/rx,(z-cz)/rz));if(rise>0)y=Math.max(y,rise);}
  return y;
}
const geometry = [
  ['Google',18,11,6.4], ['Coursera',16,10,4.3], ['Amazon',19,12,5.0],
  ['UC San Diego',19,13,3.2], ['General Atomics',19,12,4.5],
  ['Cardea Bio',16,10.5,3.6], ['Clarity',14,9,4.6],
];
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));

export function createDistrict(road) {
  const obstacles=[];
  function roadPose(at,lane=10) {
    const p=toGround(road.pose(at,lane)), before=toGround(road.pose(at-2)), after=toGround(road.pose(at+2));
    return {...p,yaw:Math.atan2(after.x-before.x,after.z-before.z)};
  }
  function obstacle(x,z,w,d,angle=0) {
    const box={x,z,w:w/2,d:d/2,c:Math.cos(angle),s:Math.sin(angle),r:Math.hypot(w,d)/2};
    obstacles.push(box);
    return box;
  }
  function local(box,x,z) {
    const dx=x-box.x,dz=z-box.z;
    return {u:dx*box.c-dz*box.s,v:dx*box.s+dz*box.c};
  }
  function point(box,u,v) {
    return {x:box.x+u*box.c+v*box.s,z:box.z-u*box.s+v*box.c};
  }
  const campuses=road.stops.map((stop,index)=>{
    const [name,w,d,h]=geometry[index];
    const curb=roadPose(stop.at,0), fx=Math.sin(curb.yaw),fz=Math.cos(curb.yaw);
    const forward=5.2, outward=6.1+d/2;
    const x=curb.x+fx*forward+fz*outward,z=curb.z+fz*forward-fx*outward;
    const a=-Math.atan2(fz,fx),box={x,z,w:w/2,d:d/2,c:Math.cos(a),s:Math.sin(a)};
    const gate=point(box,-3.1,d/2+1.65);
    return {...stop,x,z,a,w,d,h,name,box,gate};
  });

  function distanceTo(box,x,z) {
    const {u,v}=local(box,x,z);
    return Math.hypot(Math.max(Math.abs(u)-box.w,0),Math.max(Math.abs(v)-box.d,0));
  }
  function clear(x,z,r=1.12) {
    if(Math.hypot(x,z)>coastline(Math.atan2(z,x))-r-1.6)return false;
    return !obstacles.some(box=>Math.abs(x-box.x)<box.r+r && Math.abs(z-box.z)<box.r+r && distanceTo(box,x,z)<r);
  }
  function nearby(car) {
    let best,dist=12.8;
    for(const campus of campuses){
      const d=distanceTo(campus.box,car.x,car.z);
      if(d<dist){best=campus;dist=d;}
    }
    return best;
  }
  function infoAnchor(campus,car) {
    const box=campus.box,{u,v}=local(box,car.x,car.z);
    if(v>=box.d-1 && Math.abs(u)<box.w+12)return {...campus.gate,y:2.85};
    return {x:campus.x,y:campus.h+.30,z:campus.z};
  }
  function move(car,dx,dz) {
    car.x+=dx;car.z+=dz;
    // Open water connects opposite shores. Holding a pedal always advances
    // the vehicle, including when it crosses the edge of the illustrated map.
    const x=car.x,z=car.z;
    if(x>bounds.x || x< -bounds.x)car.x=((x+bounds.x)%(bounds.x*2)+bounds.x*2)%(bounds.x*2)-bounds.x;
    if(z>bounds.z || z< -bounds.z)car.z=((z+bounds.z)%(bounds.z*2)+bounds.z*2)%(bounds.z*2)-bounds.z;
    return x!==car.x||z!==car.z;
  }
  const roadSamples=[];
  for(let at=0;at<road.length;at+=5)roadSamples.push({...roadPose(at),at});
  function closestRoad(car) {
    let closest=roadSamples[0],distance=Infinity;
    for(const sample of roadSamples){
      const d=(sample.x-car.x)**2+(sample.z-car.z)**2;
      if(d<distance){closest=sample;distance=d;}
    }
    return closest;
  }

  // A guided trip can begin anywhere. Find a clear route back to the boulevard
  // around buildings, then let the ordinary road driver finish the trip.
  function lineClear(a,b) {
    const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/0.65);
    for(let i=1;i<=n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,1.28))return false;
    return true;
  }
  function returnPath(start,goal) {
    if(lineClear(start,goal))return [goal];
    const step=2,cols=bounds.x+1,rows=bounds.z+1;
    const cells=new Int8Array(cols*rows);
    const at=(p)=>clamp(Math.round((p.z+bounds.z)/step),0,rows-1)*cols+clamp(Math.round((p.x+bounds.x)/step),0,cols-1);
    const pos=(i)=>({x:i%cols*step-bounds.x,z:Math.floor(i/cols)*step-bounds.z});
    const open=(i)=>{
      if(!cells[i]){const p=pos(i);cells[i]=clear(p.x,p.z,1.35)?1:-1;}
      return cells[i]===1;
    };
    const startCell=at(start),front=[startCell],parent=new Int32Array(cols*rows).fill(-1);
    parent[startCell]=startCell;
    let end=-1;
    for(let head=0;head<front.length;head++){
      const i=front[head],p=pos(i);
      if(Math.hypot(goal.x-p.x,goal.z-p.z)<5 && lineClear(p,goal)){end=i;break;}
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const col=i%cols+dx,row=Math.floor(i/cols)+dz;
        if(col<0||col>=cols||row<0||row>=rows)continue;
        const j=row*cols+col;
        if(parent[j]>=0||!open(j))continue;
        if(i===startCell && !lineClear(start,pos(j)))continue;
        parent[j]=i;front.push(j);
      }
    }
    if(end<0)return null;
    const steps=[goal];
    for(let i=end;i!==startCell;i=parent[i])steps.push(pos(i));
    steps.reverse();
    const path=[];
    let anchor=start;
    for(let i=0;i<steps.length;){
      let last=i;
      while(last+1<steps.length && lineClear(anchor,steps[last+1]))last++;
      anchor=steps[last];path.push(anchor);i=last+1;
    }
    return path;
  }
  return {campuses,roadPose,obstacle,nearby,infoAnchor,move,clear,closestRoad,returnPath};
}
