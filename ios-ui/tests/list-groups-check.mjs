// Optional Ego Page runner: actual layout/visibility/mutation/lifecycle/paint checks, no packages.
import {inflateSync} from 'node:zlib';
export async function verifyListGroups(p,base='http://127.0.0.1:8766'){
 const results=[];const check=(name,pass,detail)=>{results.push({name,pass:!!pass,...(detail===undefined?{}:{detail})});console.log((pass?'PASS ':'FAIL ')+name);};
 const frames=async(n=3)=>p.evaluate(n=>new Promise(resolve=>{function step(){if(--n<=0)resolve();else requestAnimationFrame(step);}requestAnimationFrame(step);}),n);
 const wait=async(fn)=>p.waitForFunction(fn,undefined,{timeout:5000});
 const click=async(id)=>p.evaluate(id=>document.getElementById(id).click(),id);
 await p.goto(base+'/tests/list-groups.html?theme=light');
 await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:false});
 await wait(()=>window.listTestSnapshot?.().every(g=>g.count>0));await frames();
 await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:false});await frames();
 const initial=await p.evaluate(()=>listTestSnapshot());
 check('Actual phone viewport is 393 CSS pixels',await p.evaluate(()=>innerWidth===393));
 check('Single visible row has half-height capsule',initial[0].kind==='pill'&&Math.abs(initial[0].radius-initial[0].height/2)<.01,initial[0]);
 check('2/3/6 rows keep continuous corners with capped radius',initial.slice(1,4).every(g=>g.kind==='continuous'&&g.power===2.5&&g.radius<=32));
 check('Adding rows extends height without increasing radius',initial[3].height>initial[1].height&&initial[3].radius===initial[1].radius);
 // Paint a point inside the continuous corner but outside a circular corner of the same radius.
 const sample=await p.evaluate(()=>{const el=document.querySelector('#double-group'),r=el.getBoundingClientRect(),g=IOSShapes.get(el),q=g.radius*.723;return{x:Math.floor(r.right-g.radius+q),y:Math.floor(r.top+g.radius-q),width:1,height:1,scale:1};});
 const shot=await p.cdp('Page.captureScreenshot',{format:'png',clip:sample,captureBeyondViewport:false});
 const png=Buffer.from(shot.data,'base64'),parts=[];for(let o=8;o<png.length;){const n=png.readUInt32BE(o),type=png.toString('ascii',o+4,o+8);if(type==='IDAT')parts.push(png.subarray(o+8,o+8+n));o+=n+12;}
 const pixel=inflateSync(Buffer.concat(parts));
 check('Continuous corner is actually painted, without a second circular clip',pixel[1]>=252&&pixel[2]>=252&&pixel[3]>=252,{rgb:[pixel[1],pixel[2],pixel[3]]});
 check('Ordinary content card uses continuous surface shape, not list capsule',await p.evaluate(()=>{const el=document.querySelector('#content-card'),g=IOSShapes.get(el);return g&&g.kind==='continuous'&&g.radius>=20&&g.radius<el.offsetHeight/2&&!el.hasAttribute('data-ios-list-group');}));
check('Parallel dynamic actions share equal width and height',await p.evaluate(()=>{const rs=[...document.querySelectorAll('#dynamic-tools .ios-btn')].map(b=>b.getBoundingClientRect());return Math.max(...rs.map(r=>r.width))-Math.min(...rs.map(r=>r.width))<=1&&Math.max(...rs.map(r=>r.height))-Math.min(...rs.map(r=>r.height))<=1;}));
 check('Bulk initialization is idempotent',await p.evaluate(()=>IOSShapes.bindListGroups(document.querySelector('main')).every((c,i)=>c===Object.values(listGroupControllers)[i])));
 await click('add-item');await wait(()=>listGroupControllers['dynamic-group'].count===2);
 check('1 to 2 changes capsule to continuous',await p.evaluate(()=>listGroupControllers['dynamic-group'].geometry.kind==='continuous'));
 await click('add-item');await wait(()=>listGroupControllers['dynamic-group'].count===3);
 await click('hide-item');await wait(()=>listGroupControllers['dynamic-group'].count===2);
 check('Hidden first row is excluded',await p.evaluate(()=>document.querySelector('#dynamic-group').firstElementChild.hidden&&getComputedStyle(document.querySelector('#dynamic-group').firstElementChild).display==='none'));
 check('First visible row has no leading separator',await p.evaluate(()=>{const row=[...document.querySelector('#dynamic-group').children].find(r=>!r.hidden);return row.hasAttribute('data-ios-list-first')&&getComputedStyle(row,'::before').display==='none';}));
 await click('hide-item');await wait(()=>listGroupControllers['dynamic-group'].count===3);
 await click('remove-item');await click('remove-item');await wait(()=>listGroupControllers['dynamic-group'].count===1);
 check('3 to 1 restores capsule',await p.evaluate(()=>listGroupControllers['dynamic-group'].geometry.kind==='pill'));
 await click('hide-item');await wait(()=>listGroupControllers['dynamic-group'].count===0);
 check('All hidden empties surface and active geometry',await p.evaluate(()=>{const el=document.querySelector('#dynamic-group');return el.dataset.iosListState==='empty'&&el.offsetHeight===0&&getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)'&&listGroupControllers['dynamic-group'].geometry===undefined;}));
 await click('hide-item');await wait(()=>listGroupControllers['dynamic-group'].state==='single');
 check('An empty group recovers when row is shown',true);
 await p.evaluate(()=>document.querySelector('#dynamic-group').firstElementChild.style.display='none');await wait(()=>listGroupControllers['dynamic-group'].count===0);
 check('Inline display:none is excluded',true);
 await p.evaluate(()=>document.querySelector('#dynamic-group').firstElementChild.style.display='');await wait(()=>listGroupControllers['dynamic-group'].count===1);
 await p.evaluate(()=>document.querySelector('#dynamic-group').firstElementChild.style.visibility='hidden');await wait(()=>listGroupControllers['dynamic-group'].count===0);
 check('visibility:hidden is excluded without requiring a resize',true);
 await p.evaluate(()=>document.querySelector('#dynamic-group').firstElementChild.style.visibility='');await wait(()=>listGroupControllers['dynamic-group'].count===1);
 await p.evaluate(()=>{const s=document.createElement('style');s.textContent='.filter-list-row{display:none!important}.filter-list-ancestor .ios-row{visibility:hidden}';document.head.append(s);document.querySelector('#dynamic-group').firstElementChild.classList.add('filter-list-row');});await wait(()=>listGroupControllers['dynamic-group'].count===0);
 check('Class-based hidden row is excluded',true);
 await p.evaluate(()=>document.querySelector('#dynamic-group').firstElementChild.classList.remove('filter-list-row'));await wait(()=>listGroupControllers['dynamic-group'].count===1);
 await p.evaluate(()=>document.querySelector('#dynamic-group').parentElement.classList.add('filter-list-ancestor'));await wait(()=>listGroupControllers['dynamic-group'].count===0);
 check('Ancestor visibility changes are observed',true);
 await p.evaluate(()=>document.querySelector('#dynamic-group').parentElement.classList.remove('filter-list-ancestor'));await wait(()=>listGroupControllers['dynamic-group'].count===1);
 await click('wrap-item');await wait(()=>listGroupControllers['dynamic-group'].state==='single-tall');
 check('Wrapped text remains one semantic item and uses a safe tall shape',await p.evaluate(()=>listGroupControllers['dynamic-group'].count===1&&listGroupControllers['dynamic-group'].geometry.kind==='continuous'));
 function textFits(){const el=document.querySelector('#dynamic-group'),r=el.getBoundingClientRect(),t=el.querySelector('.list-label').getBoundingClientRect(),g=IOSShapes.get(el);return [[t.left-r.left,t.top-r.top],[t.right-r.left,t.top-r.top],[t.left-r.left,t.bottom-r.top],[t.right-r.left,t.bottom-r.top]].every(v=>g.field(...v).distance<=.5);}
 check('Wrapped text box fits inside shared clip',await p.evaluate(textFits));
 await click('wrap-item');await wait(()=>listGroupControllers['dynamic-group'].state==='single');
 await click('font-size');await frames(5);
 check('200% font triggers actual row-height remeasurement',await p.evaluate(()=>document.querySelector('#single-group').offsetHeight>52&&IOSShapes.get(document.querySelector('#single-group')).height===document.querySelector('#single-group').offsetHeight));
 check('Multi-row corners remain bounded with large fonts',await p.evaluate(()=>['double-group','triple-group','six-group'].every(id=>listGroupControllers[id].geometry.radius<=32)));
 check('200% text does not cause horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await click('wrap-item');await wait(()=>listGroupControllers['dynamic-group'].state==='single-tall');
 check('200% wrapped text fits its continuous clip',await p.evaluate(textFits));
 await click('font-size');await click('wrap-item');await wait(()=>listGroupControllers['dynamic-group'].state==='single');
 await click('remove-item');await wait(()=>listGroupControllers['dynamic-group'].count===0);
 await click('add-item');await wait(()=>listGroupControllers['dynamic-group'].state==='single');
 check('Removing every node then adding one restores the capsule',true);
 await p.evaluate(()=>{const el=document.querySelector('#dynamic-group');for(let i=0;i<40;i++)el.append(el.firstElementChild.cloneNode(true));while(el.children.length>1)el.lastElementChild.remove();});await frames(5);
 check('Rapid batched add/remove converges to actual final state',await p.evaluate(()=>listGroupControllers['dynamic-group'].count===1&&listGroupControllers['dynamic-group'].geometry.kind==='pill'));
 await click('hide-item');await wait(()=>listGroupControllers['dynamic-group'].count===0);
 await click('remove-item');await frames();await click('add-item');await wait(()=>listGroupControllers['dynamic-group'].count===1);await frames();
 check('Hide/remove/add resets controls to the new visible item',await p.evaluate(()=>document.querySelector('#hide-item').textContent==='隐藏首项'&&document.querySelector('#wrap-item').getAttribute('aria-pressed')==='false'));
 // Exercise non-.ios-row markup and cleanup without altering any normal content card.
 await p.evaluate(()=>{const el=document.createElement('ul');el.id='custom-group';el.className='inset-group';el.style.cssText='padding:0;list-style:none';el.innerHTML='<li style="padding:12px 20px;min-height:52px">自定义条目</li>';document.querySelector('main').append(el);window.customListCtrl=IOSShapes.bindListGroup(el,{rowSelector:':scope > li'});});await frames();
 check('Custom semantic row selector reuses the same engine',await p.evaluate(()=>customListCtrl.count===1&&IOSShapes.get(document.querySelector('#custom-group')).kind==='pill'));
 await p.evaluate(()=>{customListCtrl.destroy();document.querySelector('#custom-group').append(document.createElement('li'));});await frames(5);
 check('Destroy removes observers and restores attributes/styles',await p.evaluate(()=>{const el=document.querySelector('#custom-group');return !el.hasAttribute('data-ios-list-group')&&!el.style.clipPath&&!el.querySelector('li').hasAttribute('data-ios-list-first');}));
 await p.evaluate(()=>document.querySelector('#custom-group').remove());
 await frames(10);await p.evaluate(()=>{window.listIdleChanges=0;document.querySelector('#dynamic-group').addEventListener('ios-shapechange',()=>window.listIdleChanges++);});await frames(12);
 check('Observers settle without self-triggering feedback loops',await p.evaluate(()=>listIdleChanges===0));
 for(const theme of ['light','dark'])for(const width of [320,375,393,430]){
   await p.goto(base+'/tests/list-groups.html?theme='+theme);
   await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:852,deviceScaleFactor:1,mobile:false});await frames();
   check(theme+' list groups fit actual '+width+'px viewport',await p.evaluate(w=>innerWidth===w&&document.documentElement.scrollWidth<=w&&listTestSnapshot().slice(0,4).every(g=>g.count>0),width));
 }
 // Regression smoke for the unchanged generic bind API used by optics and other components.
 await p.goto(base+'/tests/shapes.html?theme=light');await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:false});await frames();
 check('Existing continuous/concentric fixture still passes',await p.evaluate(()=>testResults.every(t=>t.pass)));
 return {browser:await p.evaluate(()=>navigator.userAgent),initial,results,passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length};
}
