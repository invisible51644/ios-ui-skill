/* iOS UI Skill v3.2.0-candidate — MIT. Optional scroll-driven chrome; no dependency. */
(function(global){
  'use strict';
  function attach(host, options={}) {
    if(!host) return null;
    const source=options.source||global, root=options.reserveRoot||document.documentElement;
    const compact=host.querySelector('[data-chrome-compact]'),expanded=host.querySelector('[data-chrome-expanded]');
    if(!compact||!expanded) throw new Error('Expanded and compact groups are required');
    let last=read(),travel=0,direction=0,state='expanded',x=0,v=0,target=0,raf=0,previous=0,dead=false;
    const mq=matchMedia('(prefers-reduced-motion: reduce)');
    const readMax=()=>source===global?Math.max(0,document.documentElement.scrollHeight-innerHeight):Math.max(0,source.scrollHeight-source.clientHeight);
    function read(){return Math.max(0,source===global?global.scrollY:source.scrollTop);}
    const abort=new AbortController(),signal=abort.signal;
    function reduced(){return mq.matches||document.documentElement.dataset.reducedMotion==='true';}
    function apply(){
      host.style.setProperty('--chrome-progress',x.toFixed(4));
      host.style.setProperty('--chrome-expanded-opacity',String(Math.max(0,1-x*2.2)));
      host.style.setProperty('--chrome-compact-opacity',String(Math.max(0,Math.min(1,(x-0.45)/0.55))));
      const ew=options.expandedWidth||Math.min(348,innerWidth-40),cw=options.compactWidth||156;
      // Actual geometry changes; icons never squash under scaleX. ResizeObserver refreshes glass.
      host.style.width=(ew+(cw-ew)*x)+'px';
      const max=readMax(),y=read();
      const edge=Math.min(1,y/32,(max-y)/32);
      host.style.setProperty('--chrome-edge',String(Math.max(0,edge)));
      // Reserve expanded footprint throughout morph to avoid layout/scroll feedback loops.
      const bottom=Math.max(0,innerHeight-host.getBoundingClientRect().bottom);
      root.style.setProperty('--floating-bottom-h',Math.ceil(host.offsetHeight+bottom)+'px');
      options.onFrame?.(x);
    }
    function frame(t){
      raf=0;
      const dt=Math.min((t-(previous||t-16))/1000,0.025);previous=t;
      v+=(220*(target-x)-27*v)*dt;x+=v*dt;
      if(Math.abs(target-x)<0.001&&Math.abs(v)<0.005){x=target;v=0;}else raf=requestAnimationFrame(frame);
      apply();
    }
    function setState(next){
      if(dead)return;
      // Focus/hover use expanded targets. Never hide a focused navigation item.
      if(next==='compact'&&host.contains(document.activeElement))return;
      state=next;target=next==='compact'?1:0;
      host.dataset.chromeState=next;
      expanded.inert=next==='compact';compact.inert=next!=='compact';
      expanded.setAttribute('aria-hidden',String(next==='compact'));compact.setAttribute('aria-hidden',String(next!=='compact'));
      if(reduced()){cancelAnimationFrame(raf);raf=0;x=target;v=0;apply();}
      else if(!raf){previous=0;raf=requestAnimationFrame(frame);}
    }
    function onScroll(){
      const y=Math.min(read(),readMax()),delta=y-last;last=y;
      if(y<32){travel=0;setState('expanded');apply();return;}
      if(Math.abs(delta)<0.8){apply();return;}
      const d=Math.sign(delta);if(d!==direction){travel=0;direction=d;}travel+=Math.abs(delta);
      if(d<0&&travel>=(options.expandThreshold||12)){travel=0;setState('expanded');}
      else if(d>0&&y>(options.startAt||96)&&travel>=(options.collapseThreshold||40)){travel=0;setState('compact');}
      apply();
    }
    source.addEventListener('scroll',onScroll,{passive:true,signal});
    global.addEventListener('resize',apply,{passive:true,signal});
    host.addEventListener('focusin',e=>{const fromCompact=compact.contains(e.target);setState('expanded');if(fromCompact)expanded.querySelector('[aria-selected="true"],a,button')?.focus();},{signal});
    compact.addEventListener('click',()=>{setState('expanded');expanded.querySelector('[aria-selected="true"],a,button')?.focus();},{signal});
    host.addEventListener('keydown',e=>{if(e.key==='Escape')setState('expanded');},{signal});
    mq.addEventListener('change',()=>setState(state),{signal});
    const mo=new MutationObserver(()=>{if(reduced())setState(state);});
    mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-reduced-motion']});
    setState('expanded');apply();
    return {expand:()=>setState('expanded'),collapse:()=>setState('compact'),get state(){return state;},destroy(){dead=true;abort.abort();mo.disconnect();cancelAnimationFrame(raf);expanded.inert=false;compact.inert=true;expanded.removeAttribute('aria-hidden');compact.setAttribute('aria-hidden','true');host.removeAttribute('data-chrome-state');host.style.removeProperty('width');host.style.removeProperty('--chrome-progress');host.style.removeProperty('--chrome-expanded-opacity');host.style.removeProperty('--chrome-compact-opacity');root.style.removeProperty('--floating-bottom-h');}};
  }
  global.IOSScrollChrome={attach};
})(window);
