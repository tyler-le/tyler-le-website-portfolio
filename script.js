import {driveStep,touchDrive} from './driving.js?v=coast-3';
import {createDistrict,toAtlas} from './district.js?v=coast-2';
import {width, height, createRoad, drawCar} from './map-art.js?v=coast-2';

const previewControls = document.querySelector('.preview-controls');
const previewLink = document.querySelector('.preview-image');
const previewImage = previewLink.querySelector('img');
const previewButtons = previewControls.querySelectorAll('[data-preview]');

previewControls.hidden = false;
previewControls.addEventListener('click', (event) => {
  const button = event.target.closest('[data-preview]');
  if (!button || button.getAttribute('aria-pressed') === 'true') return;

  const source = 'images/' + button.dataset.preview;
  const view = button.textContent.toLowerCase();
  previewImage.src = source;
  previewImage.alt = 'Clarity ' + view + ' screen using demo data';
  previewLink.href = source;
  previewLink.setAttribute('aria-label', 'Open full Clarity ' + view + ' screenshot');
  for (const item of previewButtons) {
    item.setAttribute('aria-pressed', String(item === button));
  }
});

const drive = document.querySelector('.drive');
const map = drive.querySelector('.map');
const art = map.querySelector('.map-art');
const world = map.querySelector('.map-world');
const vehicle = map.querySelector('.map-vehicle');
const ctx = vehicle.getContext('2d');
const bubble = document.querySelector('.map-notes');
const notes = [...bubble.querySelectorAll('.stop-note')];
const routeLinks = [...drive.querySelectorAll('.route-list a')];
const destinations = map.querySelector('.map-stops');
const controls = drive.querySelector('.drive-controls');
const buttons = [...controls.querySelectorAll('[data-control]')];
const nextButton = drive.querySelector('.next-stop');
const closeButton = bubble.querySelector('.close-note');
const viewSwitch = map.querySelector('.view-switch');
const progress = drive.querySelector('.route-progress');
const itinerary = drive.querySelector('.itinerary');
const routeToggle = drive.querySelector('.route-toggle');
const status = drive.querySelector('.stop-status');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const streetCanvas = map.querySelector('.street-view');
const readButton = map.querySelector('.read-stop');

function startMap() {
  const road = createRoad();
  const district = createDistrict(road);
  const stops = district.campuses;
  const links = [...routeLinks];
  const pressed = new Map();
  const keyControls = {
    ArrowUp: 'forward', w: 'forward', ArrowDown: 'reverse', s: 'reverse',
    ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'hop', b: 'brake', ControlLeft:'brake',
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const title = (stop) => document.getElementById(stop.id).querySelector('h3').textContent;
  const fromHash = () => stops.find(({id}) => id === (['#internships','#amazon-intern'].includes(location.hash) ? 'amazon' : location.hash.slice(1)));
  let active = fromHash() ?? stops[0];
  let position = active.at;
  const car = {...district.roadPose(position),offroad:false};
  let waypoints = [];
  let joinAt = position;
  let instantCamera = true;
  const visited = new Set();
  let speed = 0;
  let tapPedal=0;
  let parked = true;
  let target = null;
  let street = null;
  let follow = false;
  let nearby = null;
  let jump = 0, lift = 0;
  let lookAngle=0,zoom=1,mouseOrbit=null,touchTarget=null,touchCanHop=false,twoFinger=null;
  const fingers=new Map();
  let frame = 0;
  let lastTime = 0;
  let steerAngle = 0;
  let scale = 1;
  let viewX = 0, viewY = 0;
  let carX = 0, carY = 0;
  let sceneWidth = 0, sceneHeight = 0;

  for (const stop of stops) {
    const pin = toAtlas(stop);
    const x=pin.x, y=pin.y;
    const link = document.createElement('a');
    link.href = '#' + stop.id;
    link.setAttribute('aria-label', title(stop));
    const label=document.createElement('span');
    label.textContent=title(stop);
    link.append(label);
    for (const [key, value] of Object.entries({x:x/width, y:y/height})) {
      link.style.setProperty('--' + key, value * 100 + '%');
    }
    destinations.append(link);
    links.push(link);
  }

  function displayTarget(stop) {
    target = stop;
    for (const link of links) link.toggleAttribute('data-target', link.hash === '#' + stop?.id);
  }

  function hideNote() {
    if (bubble.contains(document.activeElement)) map.focus({preventScroll: true});
    bubble.hidden = true;
    readButton.setAttribute('aria-expanded','false');
    positionMarker();
  }

  function positionMarker() {
    if (!nearby || !sceneWidth) { readButton.hidden=true; return; }
    const anchor=district.infoAnchor(nearby,car);
    if(follow && street){
      const p=street.project(anchor);
      carX=p.x;carY=p.y;
      if(!p.visible || p.x<8 || p.x>sceneWidth-8 || p.y<12 || p.y>sceneHeight-12){readButton.hidden=true;return;}
    }else{
      const anchor=toAtlas(nearby.gate);
      carX=anchor.x*scale+viewX; carY=anchor.y*scale+viewY;
    }
    readButton.hidden=!bubble.hidden;
    const inset=Math.max(40,readButton.offsetWidth/2+3);
    readButton.style.left=clamp(carX,inset,sceneWidth-inset)+'px';
    readButton.style.top=clamp(carY,22,sceneHeight-22)+'px';
  }

  function placeNote() {
    if (bubble.hidden) return;
    const gap=10,w=bubble.offsetWidth,h=bubble.offsetHeight;
    const x=Number.isFinite(carX)?carX:sceneWidth/2;
    const y=Number.isFinite(carY)?carY:sceneHeight/2;
    const above=y>h+44 || y>sceneHeight*0.58;
    const left=clamp(x-w/2,gap,sceneWidth-w-gap);
    bubble.style.left=left+'px';
    bubble.style.top=clamp(above?y-h+8:y+14,56,Math.max(56,sceneHeight-h-75))+'px';
    bubble.style.setProperty('--tail',clamp(x-left-8,9,w-25)+'px');
    bubble.toggleAttribute('data-above',above);
  }

  function paint(dt=0) {
    if (follow && street) {
      street.render(car,{steering:steerAngle,speed,jump,lookAngle,zoom,dt,instant:instantCamera,
        animate:!motion.matches,exhibit:parked?nearby:null});
      instantCamera=false;
    } else {
      if(street)street.renderAtlas();
      const pose=toAtlas(car);
      viewX=(sceneWidth-width*scale)/2;
      viewY=(sceneHeight-height*scale)/2;
      world.style.transform='translate3d('+viewX+'px,'+viewY+'px,0)';
      vehicle.style.left=(pose.x/width*100)+'%';
      vehicle.style.top=(pose.y/height*100)+'%';
      drawCar(ctx,Math.atan2(Math.cos(car.yaw)/(0.215*0.64),Math.sin(car.yaw)/0.145),parked,-Math.sign(steerAngle));
    }
    positionMarker();
    placeNote();
  }

  function resize() {
    if(sceneWidth!==map.clientWidth || sceneHeight!==map.clientHeight)instantCamera=true;
    sceneWidth = map.clientWidth;
    sceneHeight = map.clientHeight;
    if (!sceneWidth || !sceneHeight) return;
    if(street)street.resize(sceneWidth,sceneHeight);
    if (follow && street) {
      paint();
      return;
    }
    scale = Math.min(sceneWidth / width, sceneHeight / height);
    world.style.width = (width * scale) + 'px';
    const size = 96 * Math.max(0.58, scale);
    const resolution = Math.ceil(size * Math.min(devicePixelRatio, 2));
    vehicle.style.width = vehicle.style.height = size + 'px';
    vehicle.width = vehicle.height = resolution;
    ctx.setTransform(resolution / 96, 0, 0, resolution / 96, 0, 0);
    paint();
  }

  function updateView() {
    cancelGestures(); instantCamera=true;
    map.dataset.view = follow ? 'street' : 'overview';
    streetCanvas.hidden = !street;
    map.toggleAttribute('data-live-atlas',Boolean(street && !follow));
    viewSwitch.setAttribute('aria-pressed', String(follow));
    viewSwitch.querySelector('.view-label').textContent = follow ? 'Full map' : 'Street view';
    resize();
    if(follow)requestFrame();
  }

  function setActive(stop) {
    active = stop;
    street?.setGuide(stop.id);
    visited.add(stop.id);
    for (const link of links) {
      link.toggleAttribute('data-visited',visited.has(link.hash.slice(1)));
      if (link.hash === '#' + stop.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    progress.textContent = visited.size + ' / ' + stops.length;
    progress.title = visited.size + ' campuses discovered';
    nextButton.title = 'Drive to ' + title(stops[(stops.indexOf(stop) + 1) % stops.length]);
  }

  function updateNearby() {
    const stop = district.nearby(car);
    if (stop === nearby) return;
    nearby = stop;
    hideNote();
    if (stop) {
      setActive(stop);
      readButton.setAttribute('aria-label','Experience at ' + title(stop));

    }
  }

  function openNote() {
    if (!nearby) return;
    // Examining a marker is explicit. Give the visitor time to read, even if
    // the car was still coasting when they selected it.
    resetInput();
    displayTarget(null);
    waypoints=[];
    for (const note of notes) note.hidden = note.id !== nearby.id;
    bubble.hidden = false;
    readButton.hidden = true;
    readButton.setAttribute('aria-expanded','true');
    placeNote();
    closeButton.focus({preventScroll:true});
  }

  function park(stop, announce=true, cut=true) {
    position = stop.at;
    Object.assign(car,district.roadPose(position),{offroad:false});
    waypoints=[];
    instantCamera=cut;
    parked = true;
    speed = steerAngle = jump = lift = 0;
    tapPedal=0;
    displayTarget(null);
    map.classList.remove('is-driving');
    updateNearby();
    setActive(stop);
    if(cut)paint();
    if (announce) status.textContent = 'Arrived at ' + title(stop) + '.';
  }

  function depart() {
    parked = false;
    hideNote();
    map.classList.add('is-driving');
  }

  const held = (name) => [...pressed.values()].includes(name);
  function pedalDirection(){
    let direction=0;
    for(const control of pressed.values()){
      if(control==='forward')direction=1;
      if(control==='reverse')direction=-1;
    }
    return direction;
  }

  function requestFrame() {
    if (!frame && !document.hidden) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function guidedStep(dt) {
    const point=waypoints[0];
    const lanePose=district.roadPose(position);
    // Convert distance along the atlas curve to metres on the ground.
    const next=district.roadPose(position+1);
    const metres=Math.max(0.10,Math.hypot(next.x-lanePose.x,next.z-lanePose.z));
    const remaining=road.wrap(target.at-position)*metres;
    const desired=point?8:Math.min(24,Math.max(3,Math.sqrt(25*remaining)));
    speed+=clamp(desired-speed,-15*dt,12*dt);
    const step=speed*dt;
    steerAngle*=Math.exp(-dt*9);
    if(point){
      const dx=point.x-car.x,dz=point.z-car.z,dist=Math.hypot(dx,dz);
      if(dist>0.04)car.yaw=Math.atan2(dx,dz);
      if(step>=dist){
        car.x=point.x;car.z=point.z;waypoints.shift();
        if(!waypoints.length)position=joinAt;
      }else{
        car.x+=dx*step/dist;car.z+=dz*step/dist;
      }
    }else if(remaining<=step+0.02){
      park(target,true,false);
    }else{
      position=road.wrap(position+step/metres);
      Object.assign(car,district.roadPose(position),{offroad:false});
    }
  }

  function manualStep(dt,throttle,steering) {
    const roadPoint=district.closestRoad(car);
    position=roadPoint.at;
    const centre=district.roadPose(position,0);
    car.offroad=Math.hypot(centre.x-car.x,centre.z-car.z)>4.4;
    const steps=Math.max(1,Math.ceil(dt*90)),h=dt/steps;
    for(let i=0;i<steps;i++){
      const next=driveStep({yaw:car.yaw,speed,wheel:steerAngle,throttle,steering,
        brake:held('brake'),offroad:car.offroad,
        dt:h});
      speed=next.speed;steerAngle=next.wheel;car.yaw=next.yaw;
      if(speed){
        if(parked)depart();
        const step=speed*h;
        district.move(car,Math.sin(car.yaw)*step,Math.cos(car.yaw)*step);
      }
      if(street)speed=street.moveLetters(car,speed,h,jump,false,Boolean(throttle));
    }

  }

  function tick(now) {
    frame=0;
    if(document.hidden)return;
    const ambient=follow && street && !motion.matches && !document.querySelector('.game-panel:popover-open');
    if(ambient && !street.moving && !target && !speed && !pressed.size && !tapPedal && !touchTarget && !mouseOrbit && !twoFinger && !lift && !jump && now-lastTime<1000/24){
      frame=requestAnimationFrame(tick);return;
    }
    const dt=clamp((now-lastTime)/1000,0,.08);
    if(!dt){frame=requestAnimationFrame(tick);return;}
    lastTime=now;
    if(lift||jump){
      lift-=12*dt;jump=Math.max(0,jump+lift*dt);
      if(!jump)lift=0;
    }
    let throttle=pedalDirection()||tapPedal;
    let steering=Number(held('left'))-Number(held('right'));
    tapPedal=0;
    if(touchTarget && !touchCanHop && street && follow){
      const point=street.groundUnderPointer(touchTarget.x,touchTarget.y,car);
      if(point)({throttle,steering}=touchDrive(car.yaw,point.x-car.x,point.z-car.z));
    }
    if(target){guidedStep(dt);street?.moveLetters(car,speed,dt,jump,true);}
    else if(speed||throttle||steering||street?.looseBlocks||Math.abs(steerAngle)>0.003) manualStep(dt,throttle,steering);
    updateNearby();
    paint(dt);
    if(ambient||touchTarget||jump||lift||target||speed||throttle||steering||street?.looseBlocks||follow&&street?.moving||Math.abs(steerAngle)>0.015)frame=requestAnimationFrame(tick);
  }

  function setRouteOpen(open) {
    itinerary.toggleAttribute('data-open',open);
    routeToggle.setAttribute('aria-expanded',String(open));
  }

  function driveTo(stop) {
    if (!stop) return;
    if (itinerary.hasAttribute('data-open')) {
      if (itinerary.contains(document.activeElement)) routeToggle.focus({preventScroll:true});
      setRouteOpen(false);
    }
    if (street && !follow && !motion.matches) {
      follow = true;
      updateView();
    }
    if (motion.matches || (parked && stop === active)) {
      park(stop);
      return;
    }
    depart();
    const join=district.closestRoad(car);
    const path=district.returnPath(car,join);
    // A tight parking spot can enclose the planner's grid cell. An explicit
    // destination choice still works as direct travel in that case.
    if(!path){park(stop);return;}
    joinAt=join.at;
    waypoints=path;
    position=join.at;
    speed=Math.max(0,speed);
    displayTarget(stop);
    requestFrame();
  }

  function updateButtons() {
    for (const button of buttons) button.toggleAttribute('data-held', held(button.dataset.control));
  }

  function press(source, control) {
    if (pressed.has(source)) return;
    if (!bubble.hidden && ['forward','reverse'].includes(control)) hideNote();
    pressed.set(source, control);
    updateButtons();
    if (control === 'hop' && !motion.matches && !lift && !jump && follow) lift = 4.7;
    if (control !== 'hop') {displayTarget(null);waypoints=[];}
    if(control==='forward' || control==='reverse')tapPedal=pedalDirection();
    requestFrame();
  }

  function release(source) {
    pressed.delete(source);
    updateButtons();
  }

  function resetInput() {
    cancelGestures();
    pressed.clear();
    speed = steerAngle = 0;
    tapPedal=0;
    updateButtons();
  }

  for (const link of links) {
    link.addEventListener('click', (event) => {
      if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      driveTo(stops.find(({id}) => link.hash === '#' + id));
    });
  }
  nextButton.addEventListener('click', () => driveTo(stops[(stops.indexOf(target ?? active)+1)%stops.length]));
  routeToggle.addEventListener('click', () => setRouteOpen(!itinerary.hasAttribute('data-open')));
  document.addEventListener('pointerdown',event => {
    if (!itinerary.contains(event.target)) setRouteOpen(false);
  });
  readButton.addEventListener('click', openNote);
  closeButton.addEventListener('click', () => {
    hideNote();
    if (nearby) readButton.focus({preventScroll:true});
  });
  viewSwitch.addEventListener('click', () => {
    follow = !follow;
    hideNote();
    updateView();
  });
  for (const button of buttons) {
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      press(event.pointerId, button.dataset.control);
    });
    button.addEventListener('lostpointercapture', (event) => release(event.pointerId));
    button.addEventListener('pointerup', (event) => release(event.pointerId));
    button.addEventListener('pointercancel', (event) => release(event.pointerId));
    button.addEventListener('click', (event) => {
      // Enter, assistive technology, and a programmatic click have no hold time.
      if (event.detail === 0 && button.dataset.control === 'hop') {
        press('hop-button','hop'); release('hop-button');
      }
      if(event.detail===0 && button.dataset.control!=='hop'){
        press('control-button',button.dataset.control);release('control-button');
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.altKey || (event.ctrlKey && event.code!=='ControlLeft') || event.target.closest('select,input,textarea,.game-panel') || document.querySelector('.game-panel:popover-open')) return;
    if (!drive.contains(event.target) && !(event.target === document.body && map.getBoundingClientRect().bottom > 140 && map.getBoundingClientRect().top < innerHeight)) return;
    if (event.key === 'Escape') {
      if (itinerary.hasAttribute('data-open')) { routeToggle.focus({preventScroll:true}); setRouteOpen(false); }
      else hideNote();
      return;
    }
    if ((event.key.toLowerCase() === 'e' || event.key === 'Enter' && event.target === map) && nearby && bubble.hidden) { event.preventDefault(); openNote(); return; }
    if (event.key === ' ' && event.target.closest('button,a')) return;
    const key = event.code==='ControlLeft'?'ControlLeft':event.key.length===1?event.key.toLowerCase():event.key;
    if (!keyControls[key] || event.repeat && !pressed.has(key)) return;
    event.preventDefault();
    press(key, keyControls[key]);
  });
  document.addEventListener('focusin', (event) => {
    if (!itinerary.contains(event.target)) setRouteOpen(false);
  });
  document.addEventListener('keyup', (event) => release(event.code==='ControlLeft'?'ControlLeft':event.key.length===1?event.key.toLowerCase():event.key));
  drive.addEventListener('focusout', (event) => { if (!drive.contains(event.relatedTarget)) resetInput(); });
  window.addEventListener('blur', resetInput);
  document.addEventListener('visibilitychange', () => {
    if(document.hidden){resetInput();cancelAnimationFrame(frame);frame=0;}
    else requestFrame();
  });
  motion.addEventListener('change', () => {
    resetInput();
    if (motion.matches) { jump = lift = 0; if (target) park(target); else paint(); }
    else requestFrame();
  });
  window.addEventListener('hashchange', () => { const stop = fromHash(); if (stop) driveTo(stop); });


  map.append(bubble);
  for (const item of [vehicle, routeToggle, progress, controls, closeButton, nextButton]) item.hidden = false;
  map.dataset.ready = drive.dataset.ready = 'true';
  document.getElementById('drive-help').textContent = 'Up or W drives forward. Down or S reverses. Left and right or A and D steer. B or left Ctrl brakes. Space hops. Drag with a mouse to orbit. On touchscreens, hold a spot to drive toward it. Use two fingers to orbit or pinch to zoom. At a stop, press E or tap Inspect.';
  bubble.hidden = true;
  updateView();
  park(active, false);
  if (fromHash()) map.scrollIntoView({block: 'nearest'});
  new ResizeObserver(resize).observe(map);
  new ResizeObserver(placeNote).observe(bubble);
  for (const panel of document.querySelectorAll('.game-panel')) {
    panel.addEventListener('beforetoggle', event => {
      if (event.newState==='open') { resetInput(); displayTarget(null); setRouteOpen(false); }
      else requestFrame();
    });
    if (location.hash==='#'+panel.id) panel.showPopover();
  }
  const revealStreet = async () => {
    const {createStreetView} = await import('./street-view.js?v=coast-3');
    street = await createStreetView(streetCanvas,road,district);
    street.setGuide(active.id);
    follow = !motion.matches;
    viewSwitch.hidden = false;
    updateView();
  };
  revealStreet().catch(() => {
    street = null; follow = false; viewSwitch.hidden = true; updateView();
  });
  function cancelGestures(){
    fingers.clear();mouseOrbit=twoFinger=touchTarget=null;touchCanHop=false;
  }
  function fingerPair(){
    const [a,b]=fingers.values();
    return {x:(a.x+b.x)/2,span:Math.max(8,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function pointerPosition(event){
    const bounds=streetCanvas.getBoundingClientRect();
    return {x:event.clientX-bounds.left,y:event.clientY-bounds.top};
  }
  streetCanvas.addEventListener('pointerdown',event=>{
    if(!follow||!street||event.button!==0)return;
    const p=pointerPosition(event);
    streetCanvas.setPointerCapture(event.pointerId);
    if(event.pointerType!=='touch')mouseOrbit={id:event.pointerId,x:p.x,angle:lookAngle};
    else{
      fingers.set(event.pointerId,p);
      if(fingers.size===1){
        touchTarget=p;
        const hit=street.groundUnderPointer(p.x,p.y,car);
        touchCanHop=street.overVan(p.x,p.y) || Boolean(hit && Math.hypot(hit.x-car.x,hit.z-car.z)<2);
        if(target){displayTarget(null);waypoints=[];}
      }else{
        touchTarget=null;touchCanHop=false;
        if(fingers.size===2)twoFinger={...fingerPair(),angle:lookAngle,zoom};
      }
    }
    requestFrame();
  });
  streetCanvas.addEventListener('pointermove',event=>{
    if(event.pointerId!==mouseOrbit?.id && !fingers.has(event.pointerId))return;
    const p=pointerPosition(event);
    if(mouseOrbit?.id===event.pointerId)lookAngle=mouseOrbit.angle+(p.x-mouseOrbit.x)/sceneWidth*3.2;
    else{
      fingers.set(event.pointerId,p);
      if(fingers.size===2 && twoFinger){
        const pair=fingerPair();
        lookAngle=twoFinger.angle+(pair.x-twoFinger.x)/sceneWidth*3.2;
        zoom=clamp(twoFinger.zoom*twoFinger.span/pair.span,.76,1.45);
      }else if(touchTarget){
        touchTarget=p;
        if(touchCanHop){
          const hit=street.groundUnderPointer(p.x,p.y,car);
          touchCanHop=street.overVan(p.x,p.y) || Boolean(hit && Math.hypot(hit.x-car.x,hit.z-car.z)<2);
        }
      }
    }
    requestFrame();
  });
  function endGesture(event){
    if(mouseOrbit?.id===event.pointerId)mouseOrbit=null;
    if(!fingers.delete(event.pointerId))return;
    if(touchTarget && touchCanHop && event.type==='pointerup' && !motion.matches && !lift && !jump)lift=4.7;
    touchTarget=twoFinger=null;touchCanHop=false;
    requestFrame();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])streetCanvas.addEventListener(type,endGesture);
  streetCanvas.addEventListener('click',()=>map.focus({preventScroll:true}));
  streetCanvas.addEventListener('webglcontextlost',(event)=>{
    event.preventDefault(); street = null; follow = false; viewSwitch.hidden = true; updateView();
  });
}

// Keep the linked, chronological text itinerary if the image or canvas is unavailable.
if (ctx) art.decode().then(startMap, () => { art.hidden = true; });
