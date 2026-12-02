// Application regressions, not a component-lab substitute. CDP adapter API:
// goto/evaluate/waitForFunction/cdp. No production dependencies.
export async function verifyApplication(p,base='http://127.0.0.1:8763',capture=async()=>{}){
 const checks=[];const check=(name,pass,detail)=>checks.push({name,pass:!!pass,detail});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 const frames=(n=3)=>p.evaluate(n=>new Promise(r=>{function f(){if(--n<=0)r();else requestAnimationFrame(f)}requestAnimationFrame(f)}),n);
 const idle=id=>p.waitForFunction(id=>__app.switches[id].state.phase==='idle',id,{timeout:8000});
 const state=id=>p.evaluate(id=>__app.switches[id].state,id);
 const reset=async(id,value)=>{await p.evaluate(({id,value})=>{__app.switches[id].setChecked(value,{animate:false});__app.reset()}, {id,value});await frames()};
 const center=async id=>{await p.evaluate(id=>document.getElementById(id).scrollIntoView({block:'center',inline:'nearest'}),id);await frames();return p.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}},id)};
 const pixels=id=>p.evaluate(id=>{const cv=document.getElementById(id).querySelector('canvas'),g=cv.getContext('webgl'),data=new Uint8Array(cv.width*cv.height*4);g.readPixels(0,0,cv.width,cv.height,g.RGBA,g.UNSIGNED_BYTE,data);return Array.from(data)},id);
 const difference=(a,b)=>a.length===b.length?a.reduce((v,x,i)=>Math.max(v,Math.abs(x-b[i])),0):999;
 for(const theme of ['light','dark'])for(const width of [393,1024]){
  const mobile=width===393,label=`${theme}/${mobile?'touch':'mouse'}`;
  await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:2,mobile});
  await p.cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile});
  try{await p.cdp('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})}catch{}
  await p.goto(base+'/tests/switch-application.html?theme='+theme);await p.waitForFunction(()=>window.__app&&Object.keys(__app.switches).length===12);
  const input=async(type,x,y)=>mobile?p.cdp('Input.dispatchTouchEvent',{type:{down:'touchStart',move:'touchMove',up:'touchEnd',cancel:'touchCancel'}[type],touchPoints:type==='up'||type==='cancel'?[]:[{x,y,id:1}]}):p.cdp('Input.dispatchMouseEvent',{type:{down:'mousePressed',move:'mouseMoved',up:'mouseReleased'}[type],x,y,button:'left',buttons:type==='up'?0:1,clickCount:1});
  for(const mode of ['plain','sheet','modal','nested']){
   const tag=label+'/'+mode,id=mode+'-0';await p.evaluate(mode=>__app.show(mode),mode);await reset(id,true);let c=await center(id);await sleep(180);
   check(tag+' panel is actually opaque',await p.evaluate(mode=>{const el=mode==='nested'?document.querySelector('#transformParent'):document.querySelector('#'+mode+'Case');return getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)'},mode));
   const globalBefore=await p.evaluate(()=>__GLOBAL_DIAG.rasterCount);
   await input('down',c.x,c.y);await sleep(1000);
   check(tag+' uses isolated WebGL',await p.evaluate(id=>{const el=document.getElementById(id),key='__SWITCH_DIAG_'+el.querySelector('.ios-switch__glass').id.match(/\d+/)[0];return el.dataset.switchMaterial==='webgl'&&window[key].sampling==='local'},id));
   const a=await pixels(id);
   if(mode==='nested'){await p.evaluate(()=>{document.querySelector('#outerScroll').scrollTop+=17;document.querySelector('#innerScroll').scrollTop+=23});await frames(5);check(tag+' nested scrolling preserves local optical coordinates',difference(a,await pixels(id))<=1);}
   check(tag+' green track transmits',a.some((v,i)=>i%4===0&&a[i+3]>128&&a[i+1]>v+15&&a[i+1]>a[i+2]+15));
   await p.evaluate(id=>{document.querySelector('#occluded').style.backgroundColor='#ff00ff';document.querySelector('#occluded').style.color='#ff0000';IOSLiquidGlass.rebuild();__app.switches[id].refreshColors()},id);await frames(5);
   const b=await pixels(id);check(tag+' occluded page cannot alter lens pixels',difference(a,b)<=1,{maxChannelDifference:difference(a,b)});
   await p.evaluate(id=>{document.getElementById(id).style.setProperty('--stripe-color','#ffe100');__app.switches[id].refreshColors()},id);await frames(5);
   const striped=await pixels(id);check(tag+' actual local pattern refracts',difference(b,striped)>10,{maxChannelDifference:difference(b,striped)});
   await capture(tag.replaceAll('/','-')+'-pressed',p);
   await p.evaluate(id=>{document.getElementById(id).style.removeProperty('--stripe-color');__app.switches[id].refreshColors()},id);
   await input('up',c.x,c.y);await idle(id);
   const startRaster=await p.evaluate(()=>__GLOBAL_DIAG.rasterCount);
   // Both ends, 50/200 CSS px past each endpoint and far across the viewport.
   for(const direction of [-1,1])for(const distance of [50,200,width]){
    await reset(id,direction<0);c=await center(id);await input('down',c.x,c.y);await frames(3);
    for(let step=1;step<=5;step++){await input('move',c.x+direction*(20+distance)*step/5,c.y);await frames(1)}
    await frames();let s=await state(id);
    check(tag+` bounded ${direction<0?'left':'right'} +${distance}px`,s.x>=-4.001&&s.x<=s.travel+4.001&&await p.evaluate(()=>__app.violations.length===0),{x:s.x,travel:s.travel});
    if(distance===200&&direction<0)await capture(tag.replaceAll('/','-')+'-drag200',p);
    await input('up',c.x+direction*(20+distance),c.y);await idle(id);await frames();
    check(tag+` rebound geometry ${direction}/${distance}`,await p.evaluate(()=>__app.violations.length===0));
   }
   // Free movement inside the endpoints, followed by a fast reversal/flick.
   await reset(id,false);c=await center(id);await input('down',c.x,c.y);await input('move',c.x+10,c.y);await frames();
   const mid=await state(id);check(tag+' 1:1 local drag (including transform)',Math.abs(mid.x-(mode==='nested'?10/(Math.cos(-3*Math.PI/180)*.88):10))<.15,mid.x);
   await input('move',c.x+200,c.y);await input('move',c.x-200,c.y);await input('move',c.x+8,c.y);await input('up',c.x+8,c.y);await idle(id);
   check(tag+' fast fling/reverse stays bounded',await p.evaluate(()=>__app.violations.length===0));
   // Actual touchCancel or browser lostpointercapture, then a stray release.
   await reset(id,false);c=await center(id);const changes=await p.evaluate(()=>__app.changes);await input('down',c.x,c.y);await input('move',c.x+14,c.y);await frames(5);
   if(mobile)await input('cancel',c.x,c.y);else await p.evaluate(id=>{const el=document.getElementById(id);el.releasePointerCapture(__app.pointerIds[id])},id);
   if(!mobile)await input('up',c.x,c.y);await idle(id);
   check(tag+' cancel restores boolean without change',!(await state(id)).value&&await p.evaluate(n=>__app.changes===n,changes));
   // Observe one stationary-layout drag, not unrelated focus/scroll/resize
   // rebuilds caused by navigating between test rows and font-size cases.
   await reset(id,false);c=await center(id);await sleep(250);await input('down',c.x,c.y);await sleep(250);
   const rasterBefore=await p.evaluate(()=>__GLOBAL_DIAG.rasterCount);
   for(let i=0;i<12;i++){await input('move',c.x+(i%2?15:5),c.y);await frames(1)}
   const rasterAfter=await p.evaluate(()=>__GLOBAL_DIAG.rasterCount);
   check(tag+' drag never rerasterizes global scene',rasterBefore===rasterAfter,{before:rasterBefore,after:rasterAfter});
   await input('up',c.x+15,c.y);await idle(id);
   const align=await p.evaluate(mode=>{const rows=document.getElementById(mode+'Rows');return [...rows.querySelectorAll('.ios-switch,.ios-row__trailing')].map(el=>el.getBoundingClientRect().right)},mode);
   // Rotated rows have different viewport x by design; use untransformed local offsets.
   const localAlign=await p.evaluate(mode=>[...document.querySelectorAll('#'+mode+'Rows .ios-switch,#'+mode+'Rows .ios-row__trailing')].map(el=>el.offsetLeft+el.offsetWidth),mode);
   check(tag+' accessories share stable trailing edge',Math.max(...localAlign)-Math.min(...localAlign)<1,{localAlign,viewport:align});
   await p.evaluate(()=>document.documentElement.style.fontSize='200%');await frames(5);c=await center(id);
   check(tag+' 200% text has no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   const fontAlign=await p.evaluate(mode=>[...document.querySelectorAll('#'+mode+'Rows .ios-switch,#'+mode+'Rows .ios-row__trailing')].map(el=>el.offsetLeft+el.offsetWidth),mode);
   check(tag+' wrapped text preserves trailing edge',Math.max(...fontAlign)-Math.min(...fontAlign)<1,fontAlign);
   await p.evaluate(()=>document.documentElement.style.fontSize='');await frames();
  }
 }
 // Lifecycle and fallback cases: no orphaned global builders from local lenses.
 await p.goto(base+'/tests/switch-application.html');await frames(5);
 const lifecycle=await p.evaluate(()=>{const before=(window.__GLASS_BUILDERS||[]).length;const el=document.querySelector('#plain-1');const c=__app.switches[el.id];c.destroy();__app.switches[el.id]=IOSUIKit.setupLiquidSwitch(el);return {before,after:(window.__GLASS_BUILDERS||[]).length,knobs:el.querySelectorAll('.ios-switch__glass').length}});
 check('local lifecycle destroys and rebinds without page builders',lifecycle.before===lifecycle.after&&lifecycle.knobs===1,lifecycle);
 return checks;
}
