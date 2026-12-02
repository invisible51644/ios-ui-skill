// Browser verification through ego-browser's documented Page API. No Playwright dependency.
export async function verify(p, base='http://127.0.0.1:8763') {
 const results=[];
 function check(name,pass,detail){results.push({name,pass:!!pass,...(detail===undefined?{}:{detail})});}
 async function go(page,query=''){await p.goto(base+'/tests/'+page+'.html'+query);}
 async function frames(){await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));}
 await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:false});
 await p.cdp('Emulation.setEmulatedMedia',{features:[]});
 await go('shapes','?theme=light');
 check('Shape boundary and concentric math in browser',await p.evaluate(()=>testResults.every(t=>t.pass)));
 await p.evaluate(()=>document.querySelector('#hit').scrollIntoView({block:'center'}));
 check('Clipped interaction rejects corner and accepts center',await p.evaluate(()=>{const el=document.querySelector('#hit'),r=el.getBoundingClientRect();return !el.contains(document.elementFromPoint(r.left+1,r.top+1))&&el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));}));
 await p.evaluate(()=>{const el=document.querySelector('#curve');el.style.height='90px';});await frames();
 check('Resize updates adaptive radius and path',await p.evaluate(()=>{const el=document.querySelector('#curve'),g=IOSShapes.get(el);return g.height===90&&g.radius===18;}));
 await go('optics','?theme=light');await p.waitForFunction(()=>window.__continuous?.frameCount>=2);
 check('All five shapes run actual WebGL',await p.evaluate(()=>[...document.querySelectorAll('.lg-lens')].every(e=>e.dataset.lgMode==='webgl'&&getComputedStyle(e).backdropFilter==='none')));
 check('High-DPI circle + derivative AA',await p.evaluate(()=>__orb44.renderScale>=3&&__orb44.hasDeriv&&__orb44.canvasW>=132));
 check('Small highlight softens; large highlight retained',await p.evaluate(()=>__orb44.highlight.gain<.8&&__short.highlight.gain<.85&&__wide.highlight.gain===1));
 check('Local foreground samples meet their contrast target',await p.evaluate(()=>[__orb44,__short,__wide,__continuous].every(d=>d.readability.every(r=>r.after>=r.threshold))));
 check('Clear foreground stays uncompensated',await p.evaluate(()=>[__orb44,__short,__wide].some(d=>d.readability.some(r=>r.alpha===0))));
 check('Continuous shader follows shared geometry',await p.evaluate(()=>__continuous.shape.power===IOSShapes.get(document.querySelector('#continuous')).power));
 check('Continuous WebGL alpha and shared clip agree inside/outside',await p.evaluate(()=>{const el=document.querySelector('#continuous'),g=IOSShapes.get(el),c=el.querySelector('canvas'),gl=c.getContext('webgl'),a=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,a);let samples=0;for(let y=0;y<c.height;y+=3)for(let x=0;x<c.width;x+=3){const d=g.field((x+.5)*g.width/c.width,(c.height-y-.5)*g.height/c.height).distance,alpha=a[(y*c.width+x)*4+3];if(Math.abs(d)>1){samples++;if(d<0?alpha<254:alpha>1)return false;}}return samples>1000;}));

 const n=await p.evaluate(()=>__wide.frameCount);await p.evaluate(()=>scrollTo(0,600));
 await p.waitForFunction(v=>__wide.frameCount>v,n);
 check('Scroll renders new optical frames',true);
 // Independent optical preservation checks: two themes x three real background regions.
 for(const theme of ['light','dark'])for(const offset of [0,420,840]){
   await go('optics','?theme='+theme);await p.waitForFunction(()=>window.__wide?.frameCount>=2);
   await p.evaluate(y=>{window.IOSGlassReadability=null;scrollTo(0,y);IOSLiquidGlass.rebuild();},offset);await frames();
   const candidate=await p.evaluate(()=>{const c=document.querySelector('#cvwide'),g=c.getContext('webgl'),a=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);return Array.from(a);});
   await go('optics','?baseline=1&theme='+theme);await p.waitForFunction(()=>window.__wide?.frameCount>=2);
   await p.evaluate(y=>{scrollTo(0,y);IOSLiquidGlass.rebuild();},offset);await frames();
   const baseline=await p.evaluate(()=>{const c=document.querySelector('#cvwide'),g=c.getContext('webgl'),a=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);return Array.from(a);});
   let max=0,sum=0;candidate.forEach((v,i)=>{const d=Math.abs(v-baseline[i]);max=Math.max(max,d);sum+=d;});
   check('Large nav pixels preserved '+theme+' scroll '+offset,candidate.length===baseline.length&&max<=1,{maxChannelDelta:max,meanChannelDelta:sum/candidate.length,viewport:[393,852],lens:[348,58],dpr:1,scrollY:offset});
 }
 await go('optics','?no-webgl=1&theme=light');
 check('No-WebGL CSS fallback',await p.evaluate(()=>[...document.querySelectorAll('.lg-lens')].every(e=>e.dataset.lgMode==='fallback-no-webgl'&&!e.classList.contains('is-lg-ready'))));
 await p.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});await go('optics','?theme=dark');
 check('Reduced transparency uses solid surface and hides optics',await p.evaluate(()=>matchMedia('(prefers-reduced-transparency: reduce)').matches&&[...document.querySelectorAll('.lg-lens')].every(e=>e.dataset.lgMode==='reduced-transparency'&&getComputedStyle(e.querySelector('canvas')).display==='none'&&getComputedStyle(e).backdropFilter==='none')));
 await p.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-contrast',value:'more'}]});await go('optics','?theme=dark');
 check('Increased contrast adds boundary',await p.evaluate(()=>getComputedStyle(document.querySelector('#orb44')).outlineStyle==='solid'));
 await p.cdp('Emulation.setEmulatedMedia',{features:[]});await go('scroll','?theme=light');await p.click('h1');
 await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,180);});await p.waitForFunction(()=>document.querySelector('#scroll-nav').dataset.chromeState==='compact');
 await p.waitForFunction(()=>Number(document.querySelector('#scroll-nav').style.getPropertyValue('--chrome-progress'))>.999);
 check('Down scroll compacts to actual 156px width',await p.evaluate(()=>Math.abs(document.querySelector('#scroll-nav').getBoundingClientRect().width-156)<1));
 await p.evaluate(()=>scrollBy(0,3));await frames();
 check('Micro scroll does not toggle',await p.evaluate(()=>document.querySelector('#scroll-nav').dataset.chromeState==='compact'));
 await p.evaluate(()=>scrollBy(0,-16));await p.waitForFunction(()=>document.querySelector('#scroll-nav').dataset.chromeState==='expanded');
 check('Reverse scroll expands',true);
 await p.evaluate(()=>scrollBy(0,80));await p.waitForFunction(()=>document.querySelector('#scroll-nav').dataset.chromeState==='compact');
 await p.evaluate(()=>document.querySelector('[data-chrome-compact]').focus());
 check('Keyboard focus expands and lands on visible selection',await p.evaluate(()=>document.querySelector('#scroll-nav').dataset.chromeState==='expanded'&&document.activeElement.matches('.tab-btn[aria-selected="true"]')&&!document.activeElement.closest('[inert]')));
 await p.evaluate(()=>{document.activeElement.blur();document.documentElement.dataset.reducedMotion='true';scrollBy(0,80);});await frames();
 check('Reduced motion snaps with no spring',await p.evaluate(()=>Number(document.querySelector('#scroll-nav').style.getPropertyValue('--chrome-progress'))===1));
 await p.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));await frames();
 check('Final content clears navigation by at least 24px',await p.evaluate(()=>document.querySelector('#scroll-nav').getBoundingClientRect().top-document.querySelector('#last-row').getBoundingClientRect().bottom>=24));
 check('Bottom scroll-edge fades out',await p.evaluate(()=>Number(document.querySelector('#scroll-nav').style.getPropertyValue('--chrome-edge'))===0));
 await p.evaluate(()=>document.querySelector('#enabled').click());await frames();
 check('Disabling restores expanded static width',await p.evaluate(()=>document.querySelector('#scroll-nav').getBoundingClientRect().width>=347&&document.querySelector('[data-chrome-expanded]').inert===false));
 await p.evaluate(()=>{ctrl?.destroy();document.activeElement.blur();const box=document.createElement('div');box.id='nested';box.style.cssText='height:240px;overflow:auto';box.innerHTML='<div style="height:2000px">Nested scroll source</div>';document.querySelector('#glass-scene').append(box);window.nestedCtrl=IOSScrollChrome.attach(document.querySelector('#scroll-nav'),{source:box});box.scrollTop=180;});
 await p.waitForFunction(()=>document.querySelector('#scroll-nav').dataset.chromeState==='compact');
 await p.waitForFunction(()=>Number(document.querySelector('#scroll-nav').style.getPropertyValue('--chrome-progress'))===1);
 const nestedFrames=await p.evaluate(()=>__scroll.frameCount);
 await p.evaluate(()=>document.querySelector('#nested').scrollTop=230);
 await p.waitForFunction(v=>__scroll.frameCount>v,nestedFrames);
 check('Nested scroll source also refreshes glass texture',true);
 await p.evaluate(()=>document.querySelector('#nested').scrollTop=200);
 await p.waitForFunction(()=>document.querySelector('#scroll-nav').dataset.chromeState==='expanded');
 check('Nested source reverse expands',true);
 await go('regression','?theme=light');
 await p.click('#tactile');await p.click('#tactile');await p.click('#tactile');
 check('Tactile repeated pointer confirms correct state',await p.evaluate(()=>document.querySelector('#tactile').getAttribute('aria-pressed')==='true'));
 await p.focus('.segmented__btn[aria-selected="true"]');await p.press('.segmented__btn[aria-selected="true"]','ArrowRight');
 check('Segmented keyboard selection and sliding index',await p.evaluate(()=>document.querySelector('#seg').style.getPropertyValue('--seg-idx')==='1'));
 await p.click('[data-cal-col="5"]');
 check('Week calendar selection retains shared thumb',await p.evaluate(()=>document.querySelector('[data-cal-col="5"]').getAttribute('aria-pressed')==='true'&&document.querySelectorAll('.week-cal__thumb').length===1));
 const widths=[320,375,393,430,768,1024,1440];
 for(const page of ['shapes','color','scroll','regression'])for(const width of widths){await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:852,deviceScaleFactor:1,mobile:false});await go(page,'?theme=light');check(page+' no overflow '+width,await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 await p.cdp('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:false});await go('scroll','?theme=dark');
 check('Landscape no horizontal overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 // 200% text in representative layout pages; optics fixtures intentionally use fixed visual sizes.
 await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:852,deviceScaleFactor:1,mobile:false});
 for(const page of ['color','scroll','regression']){await go(page,'?theme=light');await p.evaluate(()=>document.documentElement.style.fontSize='32px');await frames();check(page+' 200% text no overflow',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));}
 return {browser:await p.evaluate(()=>navigator.userAgent),results,passed:results.filter(r=>r.pass).length,failed:results.filter(r=>!r.pass).length};
}
