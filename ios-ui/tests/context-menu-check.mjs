// Portable CDP Page adapter: goto/evaluate/cdp/waitForFunction/click/press.
export async function verifyContextMenu(p,base='http://127.0.0.1:8763',capture=async()=>{}){
 const checks=[],check=(name,pass,detail)=>checks.push({name,pass:!!pass,detail});
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));const frames=(n=4)=>p.evaluate(n=>new Promise(r=>{function f(){if(--n<=0)r();else requestAnimationFrame(f)}requestAnimationFrame(f)}),n);
 const close=async()=>{await p.evaluate(()=>__menu.menu.close({immediate:true}));await frames()};
 const pixels=()=>p.evaluate(()=>{const cv=__menu.menu.element.querySelector('canvas'),g=cv.getContext('webgl'),a=new Uint8Array(cv.width*cv.height*4);g.readPixels(0,0,cv.width,cv.height,g.RGBA,g.UNSIGNED_BYTE,a);return Array.from(a)});
 const diff=(a,b)=>a.length===b.length?a.reduce((m,v,i)=>Math.max(m,Math.abs(v-b[i])),0):999;
 for(const theme of ['light','dark'])for(const width of [393,1024]){
  await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:852,deviceScaleFactor:2,mobile:width===393});await p.cdp('Emulation.setEmulatedMedia',{features:[]});await p.goto(base+'/tests/context-menu.html');await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  const prefix=theme+'/'+width;
  const audit=await p.evaluate(()=>{let missing=false,reject=false;try{IOSIcons.svg('missing')}catch{missing=true}try{IOSIcons.register('bad','<svg viewBox="0 0 24 24">↩</svg>')}catch{reject=true}const el=document.createElement('span');el.dataset.uiIcon='';el.textContent='😊';document.body.append(el);const flagged=IOSIcons.audit().length;el.remove();return{missing,reject,flagged,contentAllowed:IOSIcons.audit().length===0,icons:IOSIcons.names().length}});
  check(prefix+' no text/Emoji fallback',audit.missing&&audit.reject&&audit.flagged>0&&audit.contentAllowed,audit);
  for(const mode of ['page','sheet','modal']){
   const tag=prefix+'/'+mode;
   await p.evaluate(mode=>{document.querySelector('#sheet').hidden=mode!=='sheet';const d=document.querySelector('#modal');if(d.open)d.close();if(mode==='modal')d.showModal()},mode);
   await p.click('#'+mode+'Trigger');await sleep(320);
   const props=await p.evaluate(()=>{const m=__menu.menu.element,r=m.getBoundingClientRect();return{mode:m.dataset.lgMode,kind:IOSShapes.get(m).kind,radius:IOSShapes.get(m).radius,groups:m.querySelectorAll('[role=group]').length,separators:m.querySelectorAll('[role=separator]').length,iconErrors:IOSIcons.audit(m),labelStarts:[...m.querySelectorAll('.ios-context-item__label')].map(e=>e.getBoundingClientRect().left),strokes:[...m.querySelectorAll('svg')].map(e=>getComputedStyle(e).strokeWidth),bounds:r.left>=11&&r.right<=innerWidth-11&&r.top>=11&&r.bottom<=innerHeight-11,destructive:getComputedStyle(m.querySelector('.is-destructive')).color}});
   check(tag+' real WebGL continuous menu',props.mode==='webgl'&&props.kind==='continuous'&&props.radius===26,props);
   check(tag+' semantic groups, not per-row dividers',props.groups===2&&props.separators===1,props);
   check(tag+' vector slots and optical metrics consistent',props.iconErrors.length===0&&new Set(props.strokes).size===1&&Math.max(...props.labelStarts)-Math.min(...props.labelStarts)<.1,props);
   check(tag+' stays within viewport',props.bounds,props);
   check(tag+' destructive foreground stays semantic red',/201, 18, 41|255, 97, 101/.test(props.destructive),props.destructive);
   const before=await pixels();
   await p.evaluate(()=>document.querySelector('#behind').style.backgroundColor='#ff00ff');await frames(8);const after=await pixels();
   check(tag+(mode==='page'?' visible backdrop remains live':' opaque panel blocks underlying page'),mode==='page'?diff(before,after)>10:diff(before,after)<=1,{maxChannelDifference:diff(before,after)});
   await capture('menu-'+theme+'-'+width+'-'+mode,p);
   const point=await p.evaluate(()=>{const r=document.querySelector('[data-command=reply]').getBoundingClientRect();return{x:r.x+30,y:r.y+r.height/2}});
   await p.cdp('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1});await frames(2);
   check(tag+' item press changes fill without scaling',await p.evaluate(()=>{const el=document.querySelector('[data-command=reply]');return el.classList.contains('is-pressed')&&getComputedStyle(el).transform==='none'&&getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)'}));
   await capture('menu-'+theme+'-'+width+'-'+mode+'-pressed',p);
   await p.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x+400,y:point.y,button:'left',buttons:0});await frames(2);

   await p.press('[data-command=reply]','ArrowDown');check(tag+' arrow key focuses next command',await p.evaluate(()=>document.activeElement.dataset.command==='copy'));
   await p.press('[data-command=copy]','Escape');await p.waitForFunction(()=>!document.querySelector('.ios-context-shell'));check(tag+' Escape restores invoker',await p.evaluate(mode=>document.activeElement.id===mode+'Trigger',mode));
   await p.click('#'+mode+'Trigger');await sleep(280);const count=await p.evaluate(()=>__menu.count);await p.click('[data-command=reply]');await p.waitForFunction(n=>__menu.count===n+1,count);check(tag+' command runs exactly once after dismiss',await p.evaluate(n=>__menu.count===n+1&&!__menu.menu.isOpen,count));
   await p.evaluate(({mode})=>__menu.menu.open({anchor:document.getElementById(mode+'Trigger'),items:__menu.items,point:{x:innerWidth-1,y:innerHeight-1}}),{mode});await sleep(260);
   check(tag+' bottom/right anchor flips and clamps',await p.evaluate(()=>{const r=__menu.menu.element.getBoundingClientRect();return r.right<=innerWidth-11&&r.bottom<=innerHeight-11}));
   await p.evaluate(()=>document.documentElement.style.fontSize='200%');await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:620,deviceScaleFactor:2,mobile:width===393});await frames(8);
   check(tag+' 200% text remains bounded/scrollable',await p.evaluate(()=>{const m=__menu.menu.element,r=m.getBoundingClientRect();return r.right<=innerWidth-11&&r.bottom<=innerHeight-11&&m.scrollHeight>=m.clientHeight}));
   await close();await p.evaluate(()=>document.documentElement.style.fontSize='');await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:852,deviceScaleFactor:2,mobile:width===393});
  }
  await p.evaluate(()=>{document.querySelector('#sheet').hidden=true;document.querySelector('#modal').close()});
  // Within one optical scope: a later positioned opaque sibling must cover
  // earlier text, rather than a global "all text last" pass leaking through.
  await p.evaluate(()=>{const sheet=document.querySelector('#sheet');sheet.hidden=false;sheet.insertAdjacentHTML('beforeend','<div id="occludedSibling" style="position:absolute;inset:0;z-index:1;color:#00f;font-size:48px">BLUE BLUE BLUE BLUE BLUE</div><div id="opaqueSibling" style="position:absolute;inset:0;z-index:2;background:var(--bg-elevated-solid);padding:20px"><button id="coverTrigger" class="trigger">覆盖层菜单</button></div>');__menu.menu.open({anchor:document.querySelector('#coverTrigger'),items:__menu.items,sceneRoot:sheet})});await sleep(320);const coveredBefore=await pixels();await p.evaluate(()=>document.querySelector('#occludedSibling').style.color='#f00');await frames(8);check(prefix+' scoped paint order respects opaque sibling occlusion',diff(coveredBefore,await pixels())<=1);await close();await p.evaluate(()=>{document.querySelector('#occludedSibling').remove();document.querySelector('#opaqueSibling').remove();document.querySelector('#sheet').hidden=true});
  // Real touch long press, movement cancellation, and browser context menu.
  await p.cdp('Emulation.setTouchEmulationEnabled',{enabled:true});
  const c=await p.evaluate(()=>{document.querySelector('#target').scrollIntoView({block:'center'});const r=document.querySelector('#target').getBoundingClientRect();return{x:r.x+30,y:r.y+20}});
  const touch=(type,x=c.x,y=c.y)=>p.cdp('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y,id:1}]});
  await touch('touchStart');await sleep(550);await touch('touchEnd');check(prefix+' actual touch hold opens',await p.evaluate(()=>__menu.menu.isOpen));await close();
  await touch('touchStart');await touch('touchMove',c.x,c.y+30);await sleep(550);await touch('touchEnd');check(prefix+' scrolling/moving cancels long press',await p.evaluate(()=>!__menu.menu.isOpen));
  await touch('touchStart');await touch('touchCancel');await sleep(550);check(prefix+' touchCancel clears timer',await p.evaluate(()=>!__menu.menu.isOpen));
  await p.evaluate(()=>document.querySelector('#target').focus());await p.press('#target','Shift+F10');check(prefix+' keyboard context key opens',await p.evaluate(()=>__menu.menu.isOpen));await close();
  await p.evaluate(()=>{__menu.menu.open({anchor:document.querySelector('#pageTrigger'),items:__menu.items});__menu.menu.close();__menu.menu.open({anchor:document.querySelector('#pageTrigger'),items:__menu.items})});await sleep(350);check(prefix+' interrupted closing cannot remove reopened menu',await p.evaluate(()=>__menu.menu.isOpen&&document.querySelectorAll('.ios-context-shell').length===1));await close();
  await p.evaluate(()=>{__menu.under=0;document.querySelector('#pageTrigger').addEventListener('click',()=>__menu.under++);__menu.menu.open({anchor:document.querySelector('#pageTrigger'),items:__menu.items})});await p.click('#pageTrigger');await sleep(200);check(prefix+' outside click dismisses without click-through',await p.evaluate(()=>!__menu.menu.isOpen&&__menu.under===0));
  await p.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await p.click('#pageTrigger');const anim=await p.evaluate(()=>document.querySelector('.ios-context-shell').getAnimations().map(a=>a.effect.getKeyframes()));check(prefix+' reduced motion uses opacity without scale',anim.every(fr=>fr.every(f=>!f.transform||f.transform==='none')),anim);await close();
 }
 return checks;
}
