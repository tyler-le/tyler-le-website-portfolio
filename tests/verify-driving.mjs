import assert from 'node:assert/strict';
import {driveStep,touchDrive} from '../driving.js';
import {createNameBlocks} from '../name-blocks.js';
import {bounds,createDistrict,oceanDepth} from '../district.js';

for(const yaw of [0,.76,1.6,2.4,3.14,4.7,5.8]){
  for(const steer of [-1,1]){
    for(const initialSpeed of [-8,0,17]){
      for(const throttle of [-1,1]){
        let state={yaw,speed:initialSpeed,wheel:0};
        for(let i=0;i<60;i++){
          state=driveStep({...state,throttle,steering:i<20?steer:0,brake:false,offroad:false,dt:1/90});
          assert.equal(Math.sign(state.speed),throttle,'a pedal always has the same gear');
          assert.equal(Math.sign(state.yaw-yaw),steer*throttle,'the same wheels turn in every world orientation');
        }
      }
    }
    const steeringOnly=driveStep({yaw,speed:0,wheel:0,throttle:0,steering:1,dt:.06});
    assert.equal(steeringOnly.speed,0);assert.equal(steeringOnly.yaw,yaw);
  }
}

for(const yaw of [0,1.1,2.8,-1.6]){
  function touchAt(angle,distance){return touchDrive(yaw,Math.sin(yaw+angle)*distance,Math.cos(yaw+angle)*distance);}
  assert.equal(touchAt(0,1).throttle,0);
  assert.equal(touchAt(0,6).throttle,1);
  assert.equal(touchAt(Math.PI,6).throttle,-1);
  assert.ok(touchAt(.6,6).steering>0 && touchAt(-.6,6).steering<0);
  assert.ok(touchAt(.2,3.5).throttle>0 && touchAt(.2,3.5).throttle<1);
}

const letter=(x,z)=>({x,z,angle:0,hw:.63,hd:.27});
const blocks=createNameBlocks([letter(0,0)]);
const car={x:.2,z:-2.10,yaw:0};
let speed=8;
const dt=1/90;
car.z+=speed*dt;
speed=blocks.step(car,speed,dt);
assert.ok(speed>0 && speed<5,'the impact must take momentum from the van');
assert.ok(blocks.blocks[0].vz>0);
for(let i=0;i<360;i++){
  speed=Math.max(0,speed-6*dt);car.z+=speed*dt;speed=blocks.step(car,speed,dt);
}
const fixed=blocks.blocks[0].z;
assert.ok(fixed>.3 && fixed<2.5,'a heavy block slides a short distance and stops');
assert.equal(blocks.moving,false);
for(let i=0;i<90;i++)blocks.step(car,0,dt);
assert.equal(blocks.blocks[0].z,fixed,'resting letters hold their position');

const pile=createNameBlocks([letter(0,0),letter(0,.59),letter(0,1.18)]);
const van={x:0,z:-3,yaw:0};let state={yaw:0,speed:0,wheel:0};
for(let i=0;i<600;i++){
  state=driveStep({...state,dt,throttle:1,steering:0,brake:false});
  van.z+=state.speed*dt;state.speed=pile.step(van,state.speed,dt,0,false,true);
  assert.ok(state.speed>0,'a pile must always yield to the held pedal');
}
assert.ok(van.z>12);

const road={stops:[],length:5,pose:()=>({x:768,y:480})};
const district=createDistrict(road);
district.obstacle(0,0,30,30);
const traveller={x:0,z:-20,yaw:0};
for(let i=0;i<80;i++)district.move(traveller,0,.5);
assert.equal(traveller.z,20,'decorative obstacles must remain traversable');
traveller.x=bounds.x-.2;
assert.ok(oceanDepth(traveller.x,0)>.8);
assert.equal(district.move(traveller,.5,0),true);
assert.ok(Math.abs(traveller.x-(-bounds.x+.3))<1e-8,'crossing the sea must preserve the remaining travel');
console.log('Driving direction, steering at rest, letter impact and settling, pile traversal, scenery and open-water wrapping passed.');
