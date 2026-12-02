// Continuous viewport recording of real touch input; capture timestamps retained for VFR.
import fs from 'node:fs/promises';
export async function recordApplication(p,base,framesDirectory){
 await fs.mkdir(framesDirectory,{recursive:true});
 await p.cdp('Emulation.setDeviceMetricsOverride',{width:394,height:900,deviceScaleFactor:1,mobile:true});
 await p.cdp('Emulation.setTouchEmulationEnabled',{enabled:true});
 await p.goto(base+'/tests/switch-application.html?theme=light&mode=sheet');
 await p.waitForFunction(()=>window.__app&&__app.switches['sheet-0']);
 await p.evaluate(()=>{const e=document.createElement('div');e.id='record-caption';e.style.cssText='position:fixed;z-index:10000;top:0;left:0;right:0;padding:9px 12px;background:#222;color:#fff;font:14px sans-serif;pointer-events:none';document.body.append(e);document.addEventListener('pointerdown',ev=>{let d=document.getElementById('record-pointer');if(!d){d=document.createElement('div');d.id='record-pointer';d.style.cssText='position:fixed;z-index:10001;width:22px;height:22px;border:2px solid #ed7b35;border-radius:50%;pointer-events:none;transform:translate(-50%,-50%)';document.body.append(d)}d.style.display='block';d.style.left=ev.clientX+'px';d.style.top=ev.clientY+'px'});document.addEventListener('pointermove',ev=>{const d=document.getElementById('record-pointer');if(d){d.style.left=ev.clientX+'px';d.style.top=ev.clientY+'px'}});for(const event of ['pointerup','pointercancel'])document.addEventListener(event,()=>{const d=document.getElementById('record-pointer');if(d)d.style.display='none'})});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));const records=[],observations=[];let running=true,error=null;
 try{await p.cdp('Page.stopScreencast')}catch{}
 const collector=(async()=>{while(running){const shot=await p.cdp('Page.captureScreenshot',{format:'jpeg',quality:88,fromSurface:true,captureBeyondViewport:false});const file=`frame-${String(records.length).padStart(5,'0')}.jpg`;await fs.writeFile(framesDirectory+'/'+file,Buffer.from(shot.data,'base64'));records.push({file,timestamp:Date.now()/1000});await sleep(25)}})().catch(e=>{error=e});
 const caption=text=>p.evaluate(t=>document.querySelector('#record-caption').textContent=t,text);
 const touch=(type,x,y)=>p.cdp('Input.dispatchTouchEvent',{type,touchPoints:['touchEnd','touchCancel'].includes(type)?[]:[{x,y,id:1}]});
 const center=id=>p.evaluate(id=>{const r=document.getElementById(id).getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}},id);
 const idle=id=>p.waitForFunction(id=>__app.switches[id].state.phase==='idle',id,{timeout:8000});
 const move=async(a,b,y,n=12)=>{for(let i=1;i<=n;i++){await touch('touchMove',a+(b-a)*i/n,y);await sleep(24)}};
 for(const theme of ['light','dark']){
  await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  for(const mode of ['plain','sheet','modal','nested']){
   await p.evaluate(mode=>__app.show(mode),mode);const id=mode+'-0';await p.evaluate(id=>{document.getElementById(id).scrollIntoView({block:'center'});__app.switches[id].setChecked(true,{animate:false})},id);await sleep(250);let c=await center(id);
   await caption(theme+' / '+mode+'：轻点与长按');await touch('touchStart',c.x,c.y);await sleep(40);await touch('touchEnd',c.x,c.y);await idle(id);await sleep(200);await touch('touchStart',c.x,c.y);await sleep(650);await touch('touchEnd',c.x,c.y);await idle(id);
   await caption('越界 50px → 200px → 屏幕另一端；滑块保持在轨道附近');
   await p.evaluate(id=>__app.switches[id].setChecked(true,{animate:false}),id);c=await center(id);await touch('touchStart',c.x,c.y);await sleep(250);
   for(const distance of [70,220,c.x-5]){await move(c.x,c.x-distance,c.y);await sleep(300)}
   await caption('反向拖动与高速甩动；随后松手回弹');await move(5,c.x+8,c.y,8);await touch('touchMove',c.x-10,c.y);await touch('touchMove',c.x+10,c.y);await touch('touchEnd',c.x+10,c.y);await idle(id);await sleep(300);
   await caption('手势取消：恢复原布尔值，保留玻璃回弹');await touch('touchStart',c.x,c.y);await move(c.x,c.x-80,c.y,8);await sleep(250);await touch('touchCancel',c.x-80,c.y);await idle(id);await sleep(400);observations.push(await p.evaluate(({theme,mode})=>({theme,mode,sampledFrames:__app.samples.length,violations:__app.violations.length}),{theme,mode}));
  }
 }
 await caption('连续交互结束 · 桌面 Chromium CDP 触控仿真');await sleep(700);
 running=false;await collector;if(error)throw error;
 if(records.length<20)throw new Error('Insufficient screencast frames');
 if(observations.some(o=>o.violations))throw new Error('Recorded interaction violated switch geometry');
 const concat=records.map((f,i)=>`file '${f.file}'\nduration ${i<records.length-1?Math.max(.001,records[i+1].timestamp-f.timestamp):.1}`).join('\n')+`\nfile '${records.at(-1).file}'\n`;
 await fs.writeFile(framesDirectory+'/frames.ffconcat',concat);
 return {observations,method:'continuous timed CDP Page.captureScreenshot viewport recording with real Input.dispatchTouchEvent; capture timestamps retained (not manually selected keyframes)',width:394,height:900,frames:records.length,duration:records.at(-1).timestamp-records[0].timestamp,sequence:['tap','hold','drag beyond 50/200px and viewport','reverse','flick','spring return','touchCancel'],themes:['light','dark'],scenarios:['plain','sheet','modal','nested-scroll-transform'],records};
}
