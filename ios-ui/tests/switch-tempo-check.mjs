// Real input + rAF timing; material A/B uses preserved pre-tuning component.
export async function verifySwitchTempo(p,base='http://127.0.0.1:8763',capture=async()=>{}){
 const checks=[],check=(name,pass,detail)=>checks.push({name,pass:!!pass,detail});const frames=n=>p.evaluate(n=>new Promise(r=>{function f(){if(--n<=0)r();else requestAnimationFrame(f)}requestAnimationFrame(f)}),n);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 for(const theme of ['light','dark']){
  await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:900,deviceScaleFactor:2,mobile:true});await p.cdp('Emulation.setTouchEmulationEnabled',{enabled:true});await p.goto(base+'/tests/switch-tempo.html?theme='+theme);
  await p.evaluate(()=>{document.querySelector('#plain-0').scrollIntoView({block:'center'});window.__tempo={frames:[],releases:[],changes:0};const el=document.querySelector('#plain-0');el.addEventListener('change',()=>__tempo.changes++);el.addEventListener('pointerup',()=>{const s=__app.switches['plain-0'].state;__tempo.releases.push({time:performance.now(),value:s.value,track:getComputedStyle(el.querySelector('.ios-switch__track')).backgroundColor});});function sample(t){__tempo.frames.push({t,...__app.switches['plain-0'].state});requestAnimationFrame(sample)}requestAnimationFrame(sample)});
  const expectedOn=await p.evaluate(()=>getComputedStyle(document.querySelector('#plain-0 .ios-switch__track')).backgroundColor);
  const c=await p.evaluate(()=>{const r=document.querySelector('#plain-0').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});
  const touch=(type,x=c.x,timestamp)=>p.cdp('Input.dispatchTouchEvent',{type,...(timestamp===undefined?{}:{timestamp}),touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y:c.y,id:1}]});
  const reset=async value=>{await p.evaluate(value=>{__app.switches['plain-0'].setChecked(value,{animate:false});__tempo.frames=[];__tempo.releases=[];__tempo.changes=0},value);await frames(3)};
  await reset(false);const at=Date.now()/1000;await touch('touchStart',c.x,at);await touch('touchEnd',c.x,at+.025);await p.waitForFunction(()=>__app.switches['plain-0'].state.phase==='idle');
  const tap=await p.evaluate(()=>{const r=__tempo.releases[0],a=__tempo.frames.filter(f=>f.t>=r.time),end=a.find(f=>f.phase==='idle');return{release:r,duration:end?.t-r.time,maxMorph:Math.max(...a.map(f=>f.morph)),xs:a.map(f=>f.x),changes:__tempo.changes}});
  check(theme+' tap commits on release with on-track color',tap.release.value&&tap.release.track===expectedOn,tap.release);
  check(theme+' complete tap is 180–240ms (one-frame tolerance)',tap.duration>=180&&tap.duration<=260,tap.duration);
  check(theme+' compact optical accent, no sequential full expansion',tap.maxMorph>.25&&tap.maxMorph<.85,tap.maxMorph);
  check(theme+' tap travels monotonically without excess bounce',tap.xs.every((v,i,a)=>i===0||v>=a[i-1]-.02)&&tap.xs.every(v=>v>=0&&v<=20.01)&&tap.changes===1,tap.xs);
  await reset(false);for(let i=0;i<6;i++){await touch('touchStart');await sleep(15);await touch('touchEnd');await sleep(28)}await p.waitForFunction(()=>__app.switches['plain-0'].state.phase==='idle');
  check(theme+' six interrupted toggles commit immediately exactly six times',await p.evaluate(()=>!__app.switches['plain-0'].state.value&&__tempo.changes===6&&__tempo.releases.every((r,i)=>r.value===(i%2===0))),await p.evaluate(()=>__tempo.releases));
  for(const value of [false,true]){
   await reset(value);await touch('touchStart');await sleep(650);const held=await p.evaluate(()=>__app.switches['plain-0'].state);check(theme+' hold '+value+' retains full geometry',held.morph>.99&&held.phase==='pressed',held);
   await capture('crystal-'+theme+'-'+(value?'on':'off'),p);await touch('touchCancel');await p.waitForFunction(()=>__app.switches['plain-0'].state.phase==='idle');
  }
  await reset(false);await touch('touchStart');for(let i=1;i<=10;i++){await touch('touchMove',c.x+i);await sleep(35)}check(theme+' slow drag still follows 1:1',await p.evaluate(()=>Math.abs(__app.switches['plain-0'].state.x-10)<.1));await touch('touchEnd');await p.waitForFunction(()=>__app.switches['plain-0'].state.phase==='idle');check(theme+' rebound remains bounded',await p.evaluate(()=>__app.violations.length===0));
 }
 return checks;
}
