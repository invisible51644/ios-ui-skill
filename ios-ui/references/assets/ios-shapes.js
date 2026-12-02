/* iOS UI Skill v3.2.0-candidate — MIT. Continuous Web approximation, not Apple's private curve. */
(function (global) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const registry = new WeakMap();
  function adaptiveRadius(w, h, role = 'surface') {
    const m = Math.min(w, h);
    if (role === 'pill' || role === 'navigation') return m / 2;
    const presets = { compact: [0.28, 8, 18], surface: [0.20, 12, 36], sheet: [0.13, 24, 44] };
    const [ratio, lo, hi] = presets[role] || presets.surface;
    return Math.min(m / 2, clamp(m * ratio, lo, hi));
  }
  function polygonField(points, x, y) {
    let best = Infinity, nx = 0, ny = -1, inside = false;
    for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
      const a = points[j], b = points[i], vx = b[0] - a[0], vy = b[1] - a[1];
      const t = clamp(((x-a[0])*vx + (y-a[1])*vy)/(vx*vx+vy*vy || 1), 0, 1);
      const dx = x-a[0]-t*vx, dy = y-a[1]-t*vy, d = Math.hypot(dx, dy);
      if (d < best) { best = d; nx = dx/(d||1); ny = dy/(d||1); }
      if ((a[1]>y)!==(b[1]>y) && x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) inside=!inside;
    }
    return { distance: inside ? -best : best, nx: inside ? -nx : nx, ny: inside ? -ny : ny };
  }
  function finish(g) {
    g.path = g.points.map((p,i)=>(i?'L':'M')+p.map(v=>Number(v.toFixed(4))).join(' ')).join(' ')+'Z';
    return g;
  }
  function geometry(w, h, options = {}) {
    w=Math.max(1,w); h=Math.max(1,h);
    const kind=options.kind||'continuous';
    if(kind==='circle'&&Math.abs(w-h)>0.5)throw new RangeError('A circle requires a square host');
    const r=clamp((kind==='circle'||kind==='pill')?Math.min(w,h)/2:(options.radius ?? adaptiveRadius(w,h,options.role)),0.01,Math.min(w,h)/2);
    // n>2 has zero curvature at the line junction. A circle/pill remains circular by intent.
    const n=kind==='continuous'?clamp(options.power ?? 2.5,2.01,4):2;
    const g={width:w,height:h,radius:r,power:n,kind,points:[]};
    g.field=function(x,y) {
      const px=x-w/2,py=y-h/2,qx=Math.abs(px)-w/2+r,qy=Math.abs(py)-h/2+r;
      let d,nx,ny;
      if(qx>0&&qy>0) {
        const k=Math.pow(Math.pow(qx,n)+Math.pow(qy,n),1/n);
        const gx=Math.pow(qx/k,n-1),gy=Math.pow(qy/k,n-1),l=Math.hypot(gx,gy);
        d=(k-r)/l; nx=gx/l; ny=gy/l;
      } else { d=Math.max(qx,qy)-r; nx=qx>qy?1:0; ny=qx>qy?0:1; }
      return {distance:d,nx:nx*(px<0?-1:1),ny:ny*(py<0?-1:1)};
    };
    const corners=[[w-r,r,0],[w-r,h-r,1],[r,h-r,2],[r,r,3]];
    for(const [cx,cy,c] of corners) for(let i=0;i<=64;i++) {
      const t=i/64*Math.PI/2,s=Math.pow(Math.sin(t),2/n)*r,co=Math.pow(Math.cos(t),2/n)*r;
      g.points.push(c===0?[cx+s,cy-co]:c===1?[cx+co,cy+s]:c===2?[cx-s,cy+co]:[cx-co,cy-s]);
    }
    return finish(g);
  }
  function inset(parent, amount) {
    if(!(amount>=0 && amount<Math.min(parent.width,parent.height)/2)) throw new RangeError('Inset must leave a positive interior');
    const pts=parent.points.map(([x,y])=>{const f=parent.field(x,y);return [x-f.nx*amount-amount,y-f.ny*amount-amount];});
    // Large offsets beyond local radius can cross the evolute; reject, do not silently emit loops.
    if(amount>=Math.min(parent.radius*0.65,0.9*parent.radius/((parent.power-1)*Math.pow(2,1/parent.power-0.5)))) throw new RangeError('Inset exceeds safe curvature offset; use a separate inner shape');
    const g={width:parent.width-2*amount,height:parent.height-2*amount,radius:Math.max(0,parent.radius-amount),power:parent.power,kind:'inset',points:pts};
    g.field=(x,y)=>polygonField(pts,x,y);
    return finish(g);
  }
  function bind(el, options = {}) {
    if(!el) return null;
    registry.get(el)?.destroy();
    let current, destroyed=false;
    function update() {
      if(destroyed) return;
      const w=el.offsetWidth,h=el.offsetHeight;
      if(!w||!h) return;
      if(options.insetOf) {
        const p=get(options.insetOf); if(!p) throw new Error('Bind parent before its inset child');
        current=inset(p,options.inset||0);
        if(Math.abs(current.width-w)>1||Math.abs(current.height-h)>1) throw new Error('Inset child dimensions must match parent minus two insets');
      } else {
        const canClip=global.CSS?.supports?.('clip-path','path("M0 0L1 0L1 1Z")');
        current=geometry(w,h,canClip?options:{...options,kind:options.kind==='circle'?'circle':options.kind==='pill'?'pill':'rounded'});
      }
      el.style.clipPath='path("'+current.path+'")';
      el.style.borderRadius=current.radius+'px';
      el.style.setProperty('corner-shape','round');
      el.dataset.iosShape=current.kind;
      el.dispatchEvent(new CustomEvent('ios-shapechange'));
    }
    const saved={clip:el.style.clipPath,radius:el.style.borderRadius,corner:el.style.getPropertyValue('corner-shape')};
    const ro=typeof ResizeObserver==='function'?new ResizeObserver(update):null;
    const ctrl={get geometry(){return current;},update,destroy(){destroyed=true;ro?.disconnect();options.insetOf?.removeEventListener('ios-shapechange',update);el.style.clipPath=saved.clip;el.style.borderRadius=saved.radius;el.style.setProperty('corner-shape',saved.corner);delete el.dataset.iosShape;registry.delete(el);}};
    registry.set(el,ctrl);
    ro?.observe(el);
    options.insetOf?.addEventListener('ios-shapechange',update);
    update();
    return ctrl;
  }
  function get(el){return registry.get(el)?.geometry;}
  // Grouped settings/list surfaces only. Draw through the existing bind()/geometry() path.
  const listRegistry = new WeakMap(), rowOwners = new WeakMap();
  function listGroupShape(w, h, rowHeights, options = {}) {
    const heights = rowHeights.filter(v => Number.isFinite(v) && v > 0).sort((a,b)=>a-b);
    if (!heights.length) return {kind:'continuous',radius:0,state:'empty',count:0};
    const mid=Math.floor(heights.length/2);
    const pitch=heights.length%2?heights[mid]:(heights[mid-1]+heights[mid])/2;
    const min=Math.max(0,options.minRadius ?? 24),max=Math.max(min,options.maxRadius ?? 32);
    const r=Math.min(w,h)/2, pad=options.singleInsets || {inline:16,block:12};
    // A very tall/wrapped single item is no longer a compact single-row capsule.
    // Check the content rectangle too, so changing shape never clips its first/last text lines.
    const safeCorner=Math.pow(Math.max(0,r-pad.inline),2)+Math.pow(Math.max(0,r-pad.block),2)<=r*r+0.01;
    const pill=heights.length===1 && h/w<=(options.singleMaxAspect ?? 0.45) && h<=pitch*1.25 && safeCorner;
    return {kind:pill?'pill':'continuous',radius:pill?r:Math.min(r,clamp(pitch/2,min,max)),
      power:options.power ?? 2.5,state:pill?'single':heights.length===1?'single-tall':'multiple',count:heights.length};
  }
  function bindListGroup(el, options = {}) {
    if(!el)return null;
    listRegistry.get(el)?.destroy();
    const selector=options.rowSelector || ':scope > .ios-row';
    const original={group:el.getAttribute('data-ios-list-group'),state:el.getAttribute('data-ios-list-state'),
      count:el.getAttribute('data-ios-list-count'),radius:el.style.getPropertyValue('--list-group-radius')};
    const shapeOptions={kind:'continuous',radius:26,power:options.power ?? 2.5};
    const shape=bind(el,shapeOptions),observed=new Set(),markers=new Map();
    let dead=false,raf=0,rows=[],policy,ownStyle=el.getAttribute('style')||'';
    const restore=(node,key,value)=>value===null?node.removeAttribute(key):node.setAttribute(key,value);
    function schedule(){if(!dead&&!raf)raf=requestAnimationFrame(()=>{raf=0;update();});}
    const ro=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    function release(row){
      ro?.unobserve(row);observed.delete(row);
      if(rowOwners.get(row)===ctrl){restore(row,'data-ios-list-first',markers.get(row));rowOwners.delete(row);}
      markers.delete(row);
    }
    function update(){
      if(dead)return;
      rows=Array.from(el.querySelectorAll(selector));
      for(const row of observed)if(!rows.includes(row))release(row);
      for(const row of rows)if(!observed.has(row)){
        observed.add(row);markers.set(row,row.getAttribute('data-ios-list-first'));rowOwners.set(row,ctrl);ro?.observe(row);
      }
      const visible=rows.filter(row=>{
        const cs=getComputedStyle(row),r=row.getBoundingClientRect();
        return !row.hidden&&cs.display!=='none'&&cs.visibility!=='hidden'&&cs.visibility!=='collapse'&&row.getClientRects().length>0&&r.height>0&&r.width>0;
      });
      for(const row of rows){if(rowOwners.get(row)===ctrl){if(row===visible[0])row.setAttribute('data-ios-list-first','');else row.removeAttribute('data-ios-list-first');}}
      const first=visible[0],cs=first&&getComputedStyle(first);
      const insets=cs?{inline:Math.min(parseFloat(cs.paddingLeft)||0,parseFloat(cs.paddingRight)||0),
        block:Math.min(parseFloat(cs.paddingTop)||0,parseFloat(cs.paddingBottom)||0)}:undefined;
      policy=listGroupShape(el.offsetWidth,el.offsetHeight,visible.map(row=>row.offsetHeight),{...options,singleInsets:insets});
      el.setAttribute('data-ios-list-group','');el.dataset.iosListState=policy.state;el.dataset.iosListCount=String(policy.count);
      el.style.setProperty('--list-group-radius',policy.radius+'px');
      if(policy.count){Object.assign(shapeOptions,{kind:policy.kind,radius:policy.radius,power:policy.power});shape.update();}
      ownStyle=el.getAttribute('style')||'';
    }
    const ctrl={get geometry(){return policy?.count?shape.geometry:undefined;},get state(){return policy?.state;},
      get count(){return policy?.count||0;},update,destroy(){
        if(dead)return;dead=true;cancelAnimationFrame(raf);ro?.disconnect();mo?.disconnect();
        global.removeEventListener('resize',schedule);document.fonts?.removeEventListener?.('loadingdone',schedule);
        for(const row of Array.from(observed))release(row);
        shape.destroy();restore(el,'data-ios-list-group',original.group);restore(el,'data-ios-list-state',original.state);restore(el,'data-ios-list-count',original.count);
        if(original.radius)el.style.setProperty('--list-group-radius',original.radius);else el.style.removeProperty('--list-group-radius');
        listRegistry.delete(el);
      }};
    const mo=typeof MutationObserver==='function'?new MutationObserver(records=>{
      if(records.some(r=>{
        if(r.type!=='attributes')return true;
        if(r.target.getAttribute(r.attributeName)===r.oldValue)return false;
        if(r.attributeName==='data-ios-shape'||r.attributeName.startsWith('data-ios-list-'))return false;
        if(r.target===el&&r.attributeName==='style'&&(el.getAttribute('style')||'')===ownStyle)return false;
        return true;
      }))schedule();
    }):null;
    mo?.observe(el,{childList:true,subtree:true,attributes:true,attributeOldValue:true});
    // Covers ancestor visibility/filter classes even when visibility keeps the same layout box.
    for(let p=el.parentElement;p;p=p.parentElement)mo?.observe(p,{attributes:true,attributeOldValue:true,attributeFilter:['class','style','hidden']});
    ro?.observe(el);global.addEventListener('resize',schedule,{passive:true});
    document.fonts?.addEventListener?.('loadingdone',schedule);document.fonts?.ready?.then(schedule);
    listRegistry.set(el,ctrl);update();return ctrl;
  }
  function bindListGroups(root=document,options={}){
    const elements=[...(root.matches?.('.inset-group')?[root]:[]),...root.querySelectorAll('.inset-group')];
    return elements.map(el=>listRegistry.get(el)||bindListGroup(el,options));
  }
  // Ordinary content cards share the continuous-curvature shape language with
  // grouped lists, but their radius follows measured size and role — never
  // the list capsule-by-count rule. Nested cards shrink naturally through
  // adaptiveRadius; use bind(el,{insetOf:parent,inset:p}) when a nested card
  // must stay exactly concentric with its parent.
  function cardRadius(el,role){
    const m=Math.min(el.offsetWidth||0,el.offsetHeight||0);
    let r=role==='compact'?Math.min(m/2,clamp(m*0.20,16,24)):Math.min(m/2,clamp(m*0.22,20,34));
    const parentCard=el.parentElement&&el.parentElement.closest&&el.parentElement.closest('.band-card,[data-ios-card]');
    if(parentCard){
      const pg=get(parentCard);
      const pr=pg?pg.radius:cardRadius(parentCard,parentCard.dataset.iosCard==='compact'?'compact':'surface');
      if(pr>0)r=Math.min(r,Math.max(12,pr-8));
    }
    return r;
  }
  function bindCard(el,options={}){
    if(!el)return null;
    const role=options.role||(el.dataset.iosCard==='compact'?'compact':'surface');
    const shapeOptions={kind:'continuous',role,power:options.power ?? 2.5,radius:options.radius ?? cardRadius(el,role)};
    const ctrl=bind(el,shapeOptions);
    if(options.radius===undefined&&typeof ResizeObserver==='function'){
      let last=shapeOptions.radius;
      const ro=new ResizeObserver(()=>{const r=cardRadius(el,role);if(Math.abs(r-last)>0.5){last=r;shapeOptions.radius=r;ctrl.update();}});
      ro.observe(el);
      const destroy=ctrl.destroy;
      ctrl.destroy=()=>{ro.disconnect();destroy();};
    }
    return ctrl;
  }
  function bindCards(root=document,options={}){
    const selector=options.selector||'.band-card,[data-ios-card]';
    const elements=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
    return elements.map(el=>bindCard(el,options));
  }

  global.IOSShapes={geometry,inset,bind,get,adaptiveRadius,listGroupShape,bindListGroup,bindListGroups,bindCard,bindCards};
})(typeof window!=='undefined'?window:globalThis);
