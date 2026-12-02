export async function verifySwitchMaterial(p,base='http://127.0.0.1:8763',capture=async()=>{}){
 const checks=[],check=(name,pass,detail)=>checks.push({name,pass:!!pass,detail});
 for(const theme of ['light','dark'])for(const value of [false,true]){
  const readings=[];
  for(const before of [true,false]){
   await p.cdp('Emulation.setDeviceMetricsOverride',{width:393,height:900,deviceScaleFactor:2,mobile:false});await p.goto(base+'/tests/switch-tempo.html?theme='+theme+(before?'&before=1':''));await p.evaluate(v=>{__app.switches['plain-0'].setChecked(v,{animate:false});document.querySelector('#plain-0').scrollIntoView({block:'center'})},value);
   const c=await p.evaluate(()=>{const r=document.querySelector('#plain-0').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});await p.cdp('Input.dispatchMouseEvent',{type:'mousePressed',...c,button:'left',buttons:1});await p.evaluate(()=>new Promise(r=>setTimeout(r,1000)));
   const sample=await p.evaluate(()=>{const el=document.querySelector('#plain-0'),g=el.querySelector('.ios-switch__glass'),cv=g.querySelector('canvas'),gl=cv.getContext('webgl'),pixels=new Uint8Array(cv.width*cv.height*4);gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const m=new DOMMatrix(getComputedStyle(g).transform),shape=IOSShapes.get(g),surface=getComputedStyle(el.closest('.inset-group')).backgroundColor.match(/[\d.]+/g).slice(0,3).map(Number);let error=0,n=0;for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const lx=(x+.5)*shape.width/cv.width,ly=(y+.5)*shape.height/cv.height,tx=lx+m.e,ty=ly+m.f,r=el.clientHeight/2,qx=Math.abs(tx-el.clientWidth/2)-(el.clientWidth/2-r),qy=Math.abs(ty-r);const d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r,o=((cv.height-1-y)*cv.width+x)*4;if(d>2&&shape.field(lx,ly).distance<-.6&&pixels[o+3]>240){error+=Math.abs(pixels[o]-surface[0])+Math.abs(pixels[o+1]-surface[1])+Math.abs(pixels[o+2]-surface[2]);n+=3}}return{surfaceError:error/Math.max(1,n),samples:n,mode:g.dataset.lgMode,pixels:Array.from(pixels)}});
   const {pixels,...small}=sample;readings.push(small);await capture('switch-'+(before?'before':'after')+'-'+theme+'-'+(value?'on':'off'),p);
   if(!before){await p.evaluate(()=>{document.querySelector('#plain-0').style.setProperty('--stripe-color','#ffe100');__app.switches['plain-0'].refreshColors()});await p.evaluate(()=>new Promise(r=>setTimeout(r,100)));const delta=await p.evaluate(old=>{const cv=document.querySelector('#plain-0 canvas'),gl=cv.getContext('webgl'),a=new Uint8Array(cv.width*cv.height*4);gl.readPixels(0,0,cv.width,cv.height,gl.RGBA,gl.UNSIGNED_BYTE,a);return a.reduce((m,v,i)=>Math.max(m,Math.abs(v-old[i])),0)},pixels);check(theme+'/'+value+' local track details still refract',delta>10,delta)}
   await p.cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...c,button:'left',buttons:0});
  }
  check(theme+'/'+value+' actual off-track surface is clearer than previous material',readings[1].mode==='webgl'&&readings.every(r=>r.samples>0)&&readings[1].surfaceError<readings[0].surfaceError*.65,readings);
 }
 return checks;
}
