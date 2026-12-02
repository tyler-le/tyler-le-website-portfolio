// All coordinates are pixels in the unscaled city illustration. Each curve
// starts at a building's curb and follows the painted boulevard to the next.
export const width = 1536;
export const height = 1024;
export const cityStops = [
  { id: 'google', curb: [417, 325],
    curve: 'C 476 297 542 311 606 295 S 716 264 759 261' },
  { id: 'coursera', curb: [759, 261],
    curve: 'C 874 242 983 251 1096 294' },
  { id: 'amazon', curb: [1096, 294],
    curve: 'C 1173 323 1204 351 1166 409 C 1150 433 1141 449 1142 471 C 1143 514 1191 539 1163 587 C 1152 607 1132 621 1101 635' },
  { id: 'education', curb: [1101, 635],
    curve: 'C 1042 665 983 649 937 645 S 845 645 803 658' },
  { id: 'general-atomics', curb: [803, 658],
    curve: 'C 725 688 657 689 581 683 S 465 675 426 655' },
  { id: 'cardea', curb: [426, 655],
    curve: 'C 363 626 309 604 352 549 C 373 523 386 502 384 477' },
  { id: 'clarity', curb: [384, 477],
    curve: 'C 382 444 345 414 355 375 C 362 352 382 337 417 325' },
];

// Sample once by arc length so acceleration and stopping distances are
// independent of how tightly the road bends.
export function createRoad() {
  let length = 0;
  const samples = [];
  const stops = cityStops.map((stop) => {
    const start = length;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M ' + stop.curb.join(' ') + ' ' + stop.curve);
    const segment = path.getTotalLength();
    const steps = Math.ceil(segment / 3);
    for (let i = 0; i < steps; i++) {
      const offset = segment * i / steps;
      const {x, y} = path.getPointAtLength(offset);
      samples.push({at: start + offset, x, y});
    }
    length += segment;
    return {...stop, at: start};
  });
  samples.push({...samples[0], at: length});

  function wrap(distance) {
    return ((distance % length) + length) % length;
  }

  function point(distance) {
    const at = wrap(distance);
    let lo = 0;
    let hi = samples.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].at <= at) lo = mid;
      else hi = mid;
    }
    const a = samples[lo], b = samples[hi];
    const t = (at - a.at) / (b.at - a.at);
    return {x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t};
  }

  function pose(distance, lane = 0) {
    const p = point(distance);
    const before = point(distance - 4), after = point(distance + 4);
    const angle = Math.atan2((after.y - before.y) / 0.64, after.x - before.x);
    return {x: p.x - Math.sin(angle) * lane, y: p.y + Math.cos(angle) * lane * 0.64, angle};
  }
  return {length, stops, wrap, pose};
}

// A small 3D model drawn in the same fixed projection as the district.
export function drawCar(ctx, angle, parked, steering) {
  ctx.clearRect(0, 0, 96, 96);
  const cs = Math.cos(angle), sn = Math.sin(angle);
  function project(u, v, z) {
    const depth = u * sn + v * cs;
    return [48 + u * cs - v * sn, 49 + depth * 0.64 - z * 0.82, depth];
  }
  function polygon(points, color) {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function ellipse(x,y,rx,ry,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    ctx.fill();
  }

  if (parked) {
    ctx.beginPath();
    ctx.ellipse(48,50,31,17,0,0,Math.PI*2);
    ctx.fillStyle = '#ffd4764d';
    ctx.fill();
    ctx.strokeStyle = '#ffedb7';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ellipse(51, 51, Math.hypot(21*cs, 10*sn), Math.hypot(21*sn, 10*cs)*0.62, '#261c1780');

  // Sort whole pieces from far to near, then paint their visible faces.
  const parts = [];
  function box(u, v, z, l, w, h, palette, inset = 0) {
    const lower = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b]) => project(u+a*l/2,v+b*w/2,z));
    const upper = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b]) => project(u+a*(l/2-inset),v+b*(w/2-inset/2),z+h));
    const faces = [];
    for (let i=0; i<4; i++) {
      const j = (i+1)%4;
      if (lower[j][0] < lower[i][0]) faces.push([[lower[i],lower[j],upper[j],upper[i]],palette[i%2]]);
    }
    faces.push([upper,palette[2]]);
    return faces;
  }
  const tires = ['#23211e','#161715','#383833'];
  for (const u of [-12,12]) for (const v of [-9,9]) {
    const depth = project(u,v,0)[2];
    parts.push({depth, faces: box(u,v,1,8,4,6,tires)});
  }
  const chassis = [
    ...box(0,0,3,39,20,3,['#393730','#232623','#514d43']),
    ...box(0,0,6,39,20,6,['#348e89','#54bfac','#86d7bf'],1),
    ...box(-.3,0,12,34,18,8,['#28414a','#3e5a61','#efcf97'],2.8),
    ...box(-.4,0,19.8,33,16.5,1,['#d2b585','#bfa582','#fff0c8']),
  ];
  for (const v of [-6,6]) {
    chassis.push(...box(18.8,v,8,1.5,4,2.4,['#fff4cc','#ffdf89','#fff3c4']));
    chassis.push(...box(-18.8,v,8,1.5,4,2.4,['#af2416','#c83224','#ff7555']));
    chassis.push(...box(-2,v,19.5,15,1.3,1,['#887b60','#5b574d','#c8baa1']));
  }
  chassis.push(...box(-1,0,21.5,32,7.4,1.3,['#e38159','#d87554','#ffac70'],1.15));
  for(const u of [-9,8])chassis.push(...box(u,0,22.8,1.2,7.5,.4,['#34485a','#34485a','#345568']));
  parts.push({depth: 0, faces: chassis});
  parts.sort((a,b)=>a.depth-b.depth);
  for (const part of parts) for (const [points,color] of part.faces) polygon(points,color);

  if (steering) {
    const [x,y] = project(17,steering * 8,11);
    ellipse(x,y,1.6,1.1,'#ffe875');
  }
}
