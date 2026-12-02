// Original graphics for the two in-world displays. Screen coordinates are
// 512 × 288 so type, captions and controls remain legible from the road.
export function paintSurfAd(ctx,seconds){
  const t=seconds%8,closeup=t>=4;
  ctx.fillStyle=closeup?'#ffdda7':'#f8b392';ctx.fillRect(0,0,512,288);
  ctx.fillStyle='#ffe6a4';ctx.beginPath();ctx.arc(409,84,49,0,Math.PI*2);ctx.fill();
  for(let i=0;i<3;i++){
    ctx.fillStyle=['#77bcb5','#3e9695','#266a77'][i];ctx.beginPath();ctx.moveTo(0,288);
    for(let x=0;x<=520;x+=8)ctx.lineTo(x,158+i*31+Math.sin(x/66+t*.92+i)*13);
    ctx.lineTo(520,288);ctx.closePath();ctx.fill();
  }
  ctx.save();ctx.translate(closeup?346:363,closeup?142:155);ctx.rotate(.38+.05*Math.sin(t));
  const scale=closeup?1.23:.94;ctx.scale(scale,scale);
  ctx.beginPath();ctx.moveTo(0,-101);ctx.bezierCurveTo(34,-84,39,48,18,91);ctx.quadraticCurveTo(0,105,-18,91);ctx.bezierCurveTo(-39,48,-34,-84,0,-101);
  ctx.fillStyle='#f27858';ctx.fill();ctx.strokeStyle='#693c42';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#fff2c8';ctx.fillRect(-3,-88,6,178);ctx.fillRect(-23,33,46,7);ctx.restore();
  ctx.fillStyle='#193e4a';ctx.font='bold 58px sans-serif';ctx.fillText(closeup?'9′ 2″':'Coast',30,105);
  ctx.font='bold 26px sans-serif';ctx.fillText(closeup?'Single fin':'Surfboards',32,139);
  ctx.fillStyle='#173843';ctx.fillRect(18,18,87,26);ctx.fillStyle='#fff3cd';ctx.font='bold 15px sans-serif';ctx.fillText('AD  0:0'+Math.ceil(8-t),26,37);
  ctx.fillStyle='#285360';ctx.fillRect(0,277,512,11);ctx.fillStyle='#ffcd7a';ctx.fillRect(0,277,512*t/8,11);
}

export function paintCourse(ctx,seconds){
  const t=seconds%9;
  ctx.fillStyle='#173955';ctx.fillRect(0,0,512,288);
  ctx.fillStyle='#fff2d9';ctx.font='bold 20px sans-serif';ctx.fillText('Course preview',22,36);
  ctx.fillStyle='#36699c';ctx.fillRect(22,55,335,176);
  // A short geometry lesson assembles a hexagon from triangular tiles.
  const shown=1+Math.floor(t/1.5),cx=188,cy=142;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3,b=a+Math.PI/3;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+76*Math.cos(a),cy+76*Math.sin(a));ctx.lineTo(cx+76*Math.cos(b),cy+76*Math.sin(b));ctx.closePath();
    ctx.fillStyle=i<shown?['#96ded0','#ffd395','#f59b80'][i%3]:'#537faa';ctx.fill();ctx.strokeStyle='#36699c';ctx.lineWidth=3;ctx.stroke();
  }
  ctx.fillStyle='#fff1d9';ctx.font='bold 17px sans-serif';ctx.fillText('Lessons',372,76);
  for(let i=0;i<3;i++){
    const y=96+i*41;
    ctx.fillStyle=i===Math.floor(t/3)?'#f9bc7a':'#6895ad';ctx.fillRect(373,y,102,24);
    ctx.fillStyle='#173955';ctx.beginPath();ctx.moveTo(382,y+6);ctx.lineTo(382,y+18);ctx.lineTo(391,y+12);ctx.fill();
    ctx.fillRect(401,y+11,56-i*8,3);
  }
  ctx.fillStyle='#ffeacc';ctx.beginPath();ctx.moveTo(24,248);ctx.lineTo(24,270);ctx.lineTo(42,259);ctx.fill();
  ctx.fillStyle='#64869a';ctx.fillRect(57,256,426,5);ctx.fillStyle='#f7c07c';ctx.fillRect(57,256,426*t/9,5);
}
