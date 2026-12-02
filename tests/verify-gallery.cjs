const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || '@playwright/test');
const url = process.env.PORTFOLIO_URL || 'http://127.0.0.1:4317/';
const screenshots = process.env.PORTFOLIO_SCREENSHOTS;
const ids = ['google','coursera','amazon','education','general-atomics','cardea','clarity'];
const names = ['Google','Coursera','Amazon','UC San Diego','General Atomics','Cardea Bio','Clarity Networth'];

async function verify(browser, width, height, mobile) {
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  try {
    await page.goto(url);
    const map=page.getByRole('group',{name:'Experience map'});
    const button=(name)=>page.getByRole('button',{name,exact:true});
    const route=page.getByRole('navigation',{name:'Route stops'});
    const note=map.locator('.stop-note:visible');
    const marker=map.locator('.read-stop');
    const choose=async (id)=>{
      await button('Route').click();
      await route.locator('a[href="#'+id+'"]').click();
    };
    await page.waitForSelector('.map[data-view=street]');
    await button('Experience at Google').waitFor();
    const bounds=await map.boundingBox();
    assert.deepEqual(bounds,{x:0,y:0,width,height});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),height);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.equal(await note.count(),0);
    assert.equal(await page.locator('header:visible,footer:visible,.game-panel:visible').count(),0);
    assert.ok(await marker.locator(mobile?'.touch-word':'kbd').isVisible());
    if(screenshots)await page.screenshot({path:path.join(screenshots,browser.browserType().name()+'-'+width+'.png')});

    if(width===1440){
      // The atlas and the 3D camera use the same independent world position.
      // Drive a turn into the park and measure actual clearance from the road.
      await button('Full map').click();
      await map.focus();
      await page.evaluate(async()=>{
        const {createRoad}=await import('./map-art.js?v=coast-2');
        const {createDistrict,toGround}=await import('./district.js?v=coast-2');
        const district=createDistrict(createRoad());
        window.roadClearance=()=>{
          const vehicle=document.querySelector('.map-vehicle');
          const car=toGround({x:parseFloat(vehicle.style.left)*15.36,y:parseFloat(vehicle.style.top)*10.24});
          const p=district.roadPose(district.closestRoad(car).at,0);
          return Math.hypot(car.x-p.x,car.z-p.z);
        };
      });
      await page.keyboard.down('w');
      await page.keyboard.down('d');
      await page.waitForTimeout(850);
      await page.keyboard.up('d');
      try {await page.waitForFunction(()=>window.roadClearance()>5.1,null,{timeout:9000});}
      finally {await page.keyboard.up('w');}
      assert.equal(await note.count(),0);
      await choose('amazon');
      await page.getByText('Arrived at Amazon.',{exact:true}).waitFor({timeout:40000});
      await button('Experience at Amazon').waitFor();
      assert.equal(await note.count(),0);
      await map.focus();await page.keyboard.press('e');
      assert.equal(await note.locator('h3').textContent(),'Amazon');
      await page.keyboard.press('Escape');
      assert.equal(await note.count(),0);
    }

    await page.emulateMedia({reducedMotion:'reduce'});
    for(const [index,id] of ids.entries()){
      await choose(id);
      assert.equal(await note.count(),0);
      const info=button('Experience at '+names[index]);
      await info.click();
      assert.equal(await note.locator('h3').textContent(),names[index]);
      const rect=await note.boundingBox();
      assert.ok(rect.x>=0 && rect.x+rect.width<=width && rect.y>=0 && rect.y+rect.height<=height);
      await button('Close stop details').click();
    }
    await button('Full map').click();
    const atlas=map.getByRole('navigation',{name:'Destinations'});
    assert.deepEqual(await atlas.locator('a').evaluateAll(links=>links.map(link=>link.getAttribute('aria-label'))),names);
    await atlas.getByRole('link',{name:'Google',exact:true}).click();
    await button('Route').click();
    await button('Next stop →').or(button('Next stop')).first().click();
    assert.equal(await marker.getAttribute('aria-label'),'Experience at Coursera');

    if(mobile){
      // Touch driving moves the vehicle independently of route selection.
      const pedal=button('Drive forward'), vehicle=map.locator('.map-vehicle');
      const start=await vehicle.evaluate(el=>el.style.left+','+el.style.top);
      await pedal.tap();
      await page.waitForFunction(s=>{const v=document.querySelector('.map-vehicle');return v.style.left+','+v.style.top!==s;},start);
    }
    await button('Street view').click();
    await button('Route').click();
    const portfolio=page.getByRole('navigation',{name:'Portfolio'});
    await portfolio.getByRole('button',{name:'Project'}).click();
    const panel=page.locator('#project:popover-open');
    assert.equal(await panel.locator('h3').textContent(),'Clarity Networth');
    for(const [label,file] of [['Cash flow','cash-flow'],['Investments','investments'],['Net worth','networth']]){
      await panel.getByRole('button',{name:label}).click();
      assert.equal(await panel.locator('.preview-image').getAttribute('href'),'images/clarity-'+file+'-demo.png');
      await panel.locator('.preview-image img').evaluate(img=>img.decode());
    }
    await button('Close project').click();
    await button('Route').click();
    assert.equal(await portfolio.locator('a').getAttribute('href'),'files/Tyler_Le_Resume.pdf');
    await portfolio.getByRole('button',{name:'Contact'}).click();
    assert.equal(await page.locator('#contact:popover-open .email-link').getAttribute('href'),'mailto:le.tyler.h@gmail.com');
    await button('Close contact').click();
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name()+' passed at '+width+'×'+height);
  }finally{await page.close();}
}

async function verifyFallback(browser){
  const plain=await browser.newPage({javaScriptEnabled:false});
  try{
    await plain.goto(url+'#general-atomics');
    assert.equal(await plain.locator('.stop-note:visible h3').textContent(),'General Atomics');
    await plain.getByRole('link',{name:'Back to map'}).click();
    await plain.locator('.route-list a[href="#cardea"]').click();
    assert.equal(await plain.locator('.stop-note:visible h3').textContent(),'Cardea Bio');
  }finally{await plain.close();}
  const noGL=await browser.newPage();
  try{
    await noGL.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args);};
    });
    await noGL.goto(url+'#education');
    await noGL.getByRole('button',{name:'Experience at UC San Diego'}).click();
    assert.equal(await noGL.locator('.map[data-view=overview] .stop-note:visible h3').textContent(),'UC San Diego');
  }finally{await noGL.close();}
}

(async()=>{
  for(const [engine,sizes] of [[chromium,[[1440,1000,false],[2540,1000,false],[320,844,true]]],[webkit,[[390,844,true],[430,844,true]]]]){
    const browser=await engine.launch();
    try{
      for(const [w,h,m] of sizes)await verify(browser,w,h,m);
      if(engine===chromium)await verifyFallback(browser);
    }finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
