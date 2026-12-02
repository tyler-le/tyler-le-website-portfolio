const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));

// Positive steering turns the front wheels to the driver's left. The camera
// never enters the wheel or pedal calculation.
export function driveStep({yaw,speed,wheel,throttle,steering,brake,offroad,dt}){
  wheel+=(steering-wheel)*(1-Math.exp(-dt*10));
  if(Math.abs(wheel)<.001 && !steering)wheel=0;
  if(throttle && speed*throttle<0)speed=0;
  const limit=throttle<0?8.5:offroad?12:18;
  const desiredSpeed=brake?0:throttle*limit;
  const grip=brake?35:throttle?13:offroad?9:6;
  speed+=clamp(desiredSpeed-speed,-grip*dt,grip*dt);
  yaw+=Math.tan(wheel*.52)*clamp(speed,-8.5,11.5)*dt/2.38;
  return {yaw,speed,wheel};
}

// A finger points at a spot on the driving surface. A small area around the
// van is reserved for tapping, and the sector directly behind it selects reverse.
export function touchDrive(yaw,dx,dz){
  const progress=clamp((Math.hypot(dx,dz)-2)/2.5,0,1);
  const bearing=Math.atan2(dx,dz)-yaw;
  const gear=Math.cos(bearing)<Math.cos(3*Math.PI/4)?-1:1;
  const error=Math.atan2(gear*Math.sin(bearing),gear*Math.cos(bearing));
  return {throttle:gear*progress**3,steering:progress?gear*clamp(error/(Math.PI/4),-1,1):0};
}
