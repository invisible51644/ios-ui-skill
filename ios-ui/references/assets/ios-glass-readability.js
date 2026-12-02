/* iOS UI Skill v3.2.0-candidate — MIT. Local foreground compensation, opt-in per label/icon. */
(function(global){
  'use strict';
  const cache=new WeakMap();
  const lin=c=>{c/=255;return c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);};
  const luma=rgb=>0.2126*lin(rgb[0])+0.7152*lin(rgb[1])+0.0722*lin(rgb[2]);
  const contrast=(a,b)=>(Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
  function assess(pixels,threshold=4.5,previous) {
    const candidates=[{ink:17,paper:255,name:'dark'},{ink:245,paper:0,name:'light'}];
    const evaluate=(c,a)=>Math.min(...pixels.map(p=>contrast(luma([c.ink,c.ink,c.ink]),luma(p.map(v=>v*(1-a)+c.paper*a)))));
    let choices=candidates.map(c=>({...c,ratio:evaluate(c,0)})).sort((a,b)=>b.ratio-a.ratio);
    let c=choices[0];
    // Keep ink stable when it still clears threshold; only compensate real interference.
    if(previous){const old=choices.find(c=>c.name===previous.ink);if(old.ratio>=threshold)c=old;}
    let a=0;
    if(c.ratio<threshold){
      let lo=0,hi=0.92;
      for(let i=0;i<12;i++){const mid=(lo+hi)/2;if(evaluate(c,mid)<threshold+0.2)lo=mid;else hi=mid;}
      a=hi;
    }
    return {ink:c.name,alpha:a,before:c.ratio,after:evaluate(c,a),threshold};
  }
  // Keep semantic colored ink (e.g. destructive red); compensate locally
  // only when its actual post-refraction background misses the threshold.
  function assessColor(pixels,rgb,threshold=4.5){
    const fg=luma(rgb),ratio=(paper,alpha)=>Math.min(...pixels.map(p=>contrast(fg,luma(p.map(v=>v*(1-alpha)+paper*alpha)))));
    const before=ratio(0,0);if(before>=threshold)return{ink:'color',paper:255,alpha:0,before,after:before,threshold};
    const choices=[0,255].map(paper=>{let lo=0,hi=1;for(let i=0;i<12;i++){const mid=(lo+hi)/2;if(ratio(paper,mid)<threshold+.1)lo=mid;else hi=mid}return{ink:'color',paper,alpha:hi,before,after:ratio(paper,hi),threshold}});
    return choices.filter(c=>c.after>=threshold).sort((a,b)=>a.alpha-b.alpha)[0]||choices.sort((a,b)=>b.after-a.after)[0];
  }
  function update(host,gl,diag) {
    const hr=host.getBoundingClientRect(),sx=gl.drawingBufferWidth/hr.width,sy=gl.drawingBufferHeight/hr.height;
    const report=[];
    host.querySelectorAll('[data-lg-readable]').forEach(el=>{
      const r=el.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')return;
      const x=Math.max(0,Math.floor((r.left-hr.left)*sx)),y=Math.max(0,Math.floor((hr.bottom-r.bottom)*sy));
      const w=Math.min(gl.drawingBufferWidth-x,Math.ceil(r.width*sx)),h=Math.min(gl.drawingBufferHeight-y,Math.ceil(r.height*sy));
      if(w<=0||h<=0)return;
      const data=new Uint8Array(w*h*4);gl.readPixels(x,y,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      const pixels=[];
      for(let j=0;j<h;j+=Math.max(1,Math.floor(h/8)))for(let i=0;i<w;i+=Math.max(1,Math.floor(w/12))){const o=(j*w+i)*4;if(data[o+3]>240)pixels.push([data[o],data[o+1],data[o+2]]);}
      if(!pixels.length)return;
      const colored=el.dataset.lgReadable.startsWith('color');
      const rgb=(getComputedStyle(el).color.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
      const result=colored?assessColor(pixels,rgb,el.dataset.lgReadable==='color-icon'?3:4.5):assess(pixels,el.dataset.lgReadable==='icon'?3:4.5,cache.get(el));
      if(colored)el.style.setProperty('--lg-local-paper',result.paper+' '+result.paper+' '+result.paper);
      cache.set(el,result);el.dataset.lgInk=result.ink;
      el.style.setProperty('--lg-local-alpha',result.alpha.toFixed(4));
      el.classList.toggle('has-lg-compensation',result.alpha>0);
      report.push(result);
    });
    diag.readability=report;
  }
  global.IOSGlassReadability={update,assess,assessColor,luma,contrast};
})(window);
