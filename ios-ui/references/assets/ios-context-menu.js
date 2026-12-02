/* iOS UI v3.2.0 — MIT. Reusable Web context menu, not an Apple private implementation. */
(function(global){
'use strict';let sequence=0,active=null;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function create(options={}){
 if(!global.IOSIcons||!global.IOSShapes||!global.IOSLiquidGlass)throw new Error('Load ios-icons, ios-shapes and liquid-glass before ios-context-menu');
 const uid=++sequence;let shell=null,lens=null,optics=null,shape=null,trigger=null,closing=null,animation=null,disposed=false,point=null;
 const bindings=[],pressControllers=[];
 function items(){return [...lens.querySelectorAll('[role=menuitem]:not(:disabled)')]}
 function position(){
  if(!shell||!trigger)return;const vv=visualViewport,margin=12,minX=(vv?.offsetLeft||0)+margin,minY=(vv?.offsetTop||0)+margin;
  const maxX=(vv?.offsetLeft||0)+(vv?.width||innerWidth)-margin,maxY=(vv?.offsetTop||0)+(vv?.height||innerHeight)-margin;
  shell.style.maxWidth=Math.max(1,maxX-minX)+'px';lens.style.maxHeight=Math.max(44,maxY-minY)+'px';
  const r=trigger.getBoundingClientRect(),box=shell.getBoundingClientRect();let x=point?point.x:r.left,y=point?point.y:r.bottom+8;
  if(y+box.height>maxY)y=(point?point.y:r.top)-box.height-8;
  x=Math.max(minX,Math.min(x,maxX-box.width));y=Math.max(minY,Math.min(y,maxY-box.height));
  shell.style.left=x+'px';shell.style.top=y+'px';shell.style.transformOrigin=Math.max(12,Math.min(box.width-12,(point?.x||r.x+r.width/2)-x))+'px '+Math.max(0,Math.min(box.height,(point?.y||r.bottom)-y))+'px';
 }
 function cleanup(restore){
  const oldTrigger=trigger;pressControllers.splice(0).forEach(c=>c?.destroy());animation?.cancel();optics?.destroy();shape?.destroy();shell?.remove();shell=lens=optics=shape=animation=null;closing=null;
  document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',position);visualViewport?.removeEventListener('resize',position);visualViewport?.removeEventListener('scroll',position);document.removeEventListener('scroll',onScroll,true);
  oldTrigger?.setAttribute('aria-expanded','false');if(active===api)active=null;if(restore&&oldTrigger?.isConnected)oldTrigger.focus({preventScroll:true});options.onClose?.();
 }
 function close({restoreFocus=true,immediate=false}={}){
  if(!shell||closing)return closing||Promise.resolve();shell.dataset.state='closing';animation?.cancel();
  if(immediate){cleanup(restoreFocus);return Promise.resolve()}
  animation=shell.animate(reduce()?[{opacity:1},{opacity:0}]:[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.97)'}],{duration:reduce()?100:140,easing:'cubic-bezier(.32,.72,0,1)',fill:'forwards'});
  const closingShell=shell;closing=animation.finished.catch(()=>{}).then(()=>{if(shell===closingShell)cleanup(restoreFocus)});return closing;
 }
 function outside(e){if(shell&&!shell.contains(e.target)){e.preventDefault();e.stopPropagation();const swallow=ev=>{ev.preventDefault();ev.stopImmediatePropagation();document.removeEventListener('click',swallow,true)};document.addEventListener('click',swallow,true);setTimeout(()=>document.removeEventListener('click',swallow,true),500);close({restoreFocus:false})}}
 function onScroll(e){if(shell&&!shell.contains(e.target))close({restoreFocus:false,immediate:true})}
 function key(e){if(!shell)return;const list=items(),idx=list.indexOf(document.activeElement);
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
  if(e.key==='Tab'){e.preventDefault();close();return}
  let next;if(e.key==='ArrowDown')next=(idx+1)%list.length;else if(e.key==='ArrowUp')next=(idx+list.length-1)%list.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=list.length-1;else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){next=list.findIndex((el,i)=>i>idx&&el.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()));if(next<0)next=list.findIndex(el=>el.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase()))}
  if(next!==undefined&&next>=0){e.preventDefault();list[next].focus({preventScroll:true});list[next].scrollIntoView({block:'nearest'})}
 }
 function open({anchor,items:commands,point:at,sceneRoot,reactions=[],focus=true}={}){
  if(disposed)throw new Error('Menu has been destroyed');if(!anchor?.isConnected)throw new Error('Context menu needs a connected anchor');
  if(shell)cleanup(false);if(active&&active!==api)active.close({restoreFocus:false,immediate:true});
  const list=(commands||options.items||[]).filter(i=>i.visible!==false);if(!list.length)return;
  // Resolve every asset before creating a live menu; no fallback symbols.
  list.forEach(i=>{if(i.icon)IOSIcons.svg(i.icon)});
  trigger=anchor;point=at||null;
  const scope=sceneRoot||options.sceneRoot||anchor.closest('dialog,[aria-modal="true"],[data-ios-optical-scope]')||document.getElementById('glass-scene');
  if(!scope)throw new Error('Declare the actual visible menu sceneRoot');
  shell=document.createElement('div');shell.className='ios-context-shell';shell.setAttribute('popover','manual');shell.setAttribute('data-glass-ignore','');shell.dataset.state='open';
  lens=document.createElement('div');lens.id='ios-context-'+uid;lens.className='ios-context-menu lg-lens';lens.setAttribute('role','menu');lens.setAttribute('aria-label',options.label||'操作菜单');
  const canvas=document.createElement('canvas');canvas.id=lens.id+'-cv';canvas.setAttribute('aria-hidden','true');lens.append(canvas);
  const content=document.createElement('div');content.className='lg-content ios-context-content';lens.append(content);
  if(reactions.length){const bar=document.createElement('div');bar.className='ios-context-reactions';bar.setAttribute('role','group');bar.setAttribute('aria-label','表情回应');bar.dataset.iosContent='emoji';reactions.forEach(r=>{const b=document.createElement('button');b.type='button';b.setAttribute('role','menuitem');b.tabIndex=-1;b.setAttribute('aria-label',r.label);b.textContent=r.emoji;b.addEventListener('click',async()=>{await close();r.action?.()});bar.append(b)});content.append(bar);}
  let group=null,lastGroup=Symbol();list.forEach(command=>{
   if(command.group!==lastGroup){if(group){const sep=document.createElement('div');sep.className='ios-context-separator';sep.setAttribute('role','separator');content.append(sep)}group=document.createElement('div');group.setAttribute('role','group');content.append(group);lastGroup=command.group}
   const button=document.createElement('button');button.type='button';button.className='ios-context-item';button.setAttribute('role','menuitem');button.tabIndex=-1;button.dataset.command=command.id;button.disabled=!!command.disabled;if(command.destructive)button.classList.add('is-destructive');
   const slot=document.createElement('span');slot.className='ios-context-item__icon';slot.setAttribute('data-ui-icon','');if(command.icon){slot.append(IOSIcons.create(command.icon));slot.setAttribute('data-lg-readable',command.destructive?'color-icon':'icon');}else slot.removeAttribute('data-ui-icon');
   const text=document.createElement('span');text.className='ios-context-item__label';text.textContent=command.label;text.setAttribute('data-lg-readable',command.destructive?'color':'');button.append(slot,text);group.append(button);
   pressControllers.push(global.IOSUIKit?.setupPressable?.(button,{role:'menuitem'}));
   button.addEventListener('click',async()=>{if(button.disabled)return;const savedAnchor=trigger;await close({restoreFocus:command.restoreFocus!==false});await command.action?.({id:command.id,anchor:savedAnchor});});
  });
  shell.append(lens);(anchor.closest('dialog[open]')||document.body).append(shell);if(shell.showPopover)shell.showPopover();
  position();shape=IOSShapes.bind(lens,{kind:'continuous',role:'surface',radius:26,power:2.5});
  optics=IOSLiquidGlass.mount(lens.id,canvas.id,'__CONTEXT_DIAG_'+uid,null,'continuous',{sceneRoot:scope,shapeController:shape,material:'regular'});
  trigger.setAttribute('aria-expanded','true');active=api;
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);document.addEventListener('scroll',onScroll,{capture:true,passive:true});window.addEventListener('resize',position);visualViewport?.addEventListener('resize',position);visualViewport?.addEventListener('scroll',position);
  animation=shell.animate(reduce()?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'scale(.94)'},{opacity:1,transform:'scale(1.006)',offset:.8},{opacity:1,transform:'scale(1)'}],{duration:reduce()?100:230,easing:'cubic-bezier(.22,1,.36,1)'});
  const openedShell=shell;animation.finished.then(()=>{if(shell===openedShell)optics?.invalidate()}).catch(()=>{});
  if(focus)items()[0]?.focus({preventScroll:true});return api;
 }
 function bind(el,provider){
  let timer=null,start=null,suppressUntil=0,held=null;
  const resolve=e=>typeof provider==='function'?provider(e):provider||{};
  const invoke=(e,at)=>{const config=resolve(e);open({anchor:el,...config,point:at});};
  const sourceClass=options.sourcePressClass||'is-context-pressed';
  const cancel=()=>{clearTimeout(timer);timer=null;start=null;el.classList.remove(sourceClass)};
  const down=e=>{if(e.button!==0||e.target.closest('button,input,a,textarea'))return;cancel();el.classList.add(sourceClass);start={x:e.clientX,y:e.clientY,id:e.pointerId};held=e;timer=setTimeout(()=>{timer=null;el.classList.remove(sourceClass);suppressUntil=performance.now()+800;invoke(held,start);start=null},480)};
  const move=e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)cancel()};
  const context=e=>{e.preventDefault();if(performance.now()<suppressUntil)return;cancel();invoke(e,{x:e.clientX,y:e.clientY})};
  const keyboard=e=>{if(e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey){e.preventDefault();cancel();invoke(e,null)}};
  const click=e=>{if(performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation()}};
  const events=[['pointerdown',down],['pointermove',move],['pointerup',cancel],['pointercancel',cancel],['pointerleave',cancel],['contextmenu',context],['keydown',keyboard],['click',click]];
  events.forEach(([k,f])=>el.addEventListener(k,f,k==='click'));const scroll=()=>cancel();document.addEventListener('scroll',scroll,true);
  const prior=el.style.webkitTouchCallout;el.style.webkitTouchCallout='none';
  const unbind=()=>{cancel();events.forEach(([k,f])=>el.removeEventListener(k,f,k==='click'));document.removeEventListener('scroll',scroll,true);el.style.webkitTouchCallout=prior;const idx=bindings.indexOf(unbind);if(idx>=0)bindings.splice(idx,1)};bindings.push(unbind);return unbind;
 }
 const api={open,close,bind,get element(){return lens},get isOpen(){return !!shell&&!closing},destroy(){disposed=true;bindings.splice(0).forEach(f=>f());if(shell)cleanup(false)}};return api;
}
global.IOSContextMenu={create};
})(window);
