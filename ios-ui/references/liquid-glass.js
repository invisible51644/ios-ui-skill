(function(){
/* Refractive glass reference, iOS UI Skill v3.2.0-candidate (v3.1 optics retained; adaptive highlights + shared continuous geometry).
 * Upstream MIT sources: https://github.com/gentpan/liquidglass
 * https://github.com/lucaperullo/simple-liquid-glass
 * https://github.com/ybouane/liquidglass
 * Copyright (c) respective upstream authors. MIT License:
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */

var SVG_NS="http://www.w3.org/2000/svg";

function createOrbRimSVG(idPrefix){
  var prefix=(idPrefix||("lgOrb"+Math.random().toString(36).slice(2,7))).replace(/[^a-zA-Z0-9_-]/g,"-");
  var specId=prefix+"-rim-spec";
  var glowId=prefix+"-rim-glow";

  var svg=document.createElementNS(SVG_NS,"svg");
  svg.setAttribute("class","lg-orb-rim");
  svg.setAttribute("viewBox","0 0 44 44");
  svg.setAttribute("aria-hidden","true");

  var defs=document.createElementNS(SVG_NS,"defs");

  var lg=document.createElementNS(SVG_NS,"linearGradient");
  lg.setAttribute("id",specId);
  lg.setAttribute("x1","18%");
  lg.setAttribute("y1","6%");
  lg.setAttribute("x2","82%");
  lg.setAttribute("y2","94%");
  [
    ["0%","lg-rim-stop--peak"],
    ["22%","lg-rim-stop--mid"],
    ["48%","lg-rim-stop--side"],
    ["66%","lg-rim-stop--side"],
    ["86%","lg-rim-stop--catch-mid"],
    ["100%","lg-rim-stop--catch"]
  ].forEach(function(item){
    var st=document.createElementNS(SVG_NS,"stop");
    st.setAttribute("offset",item[0]);
    st.setAttribute("class",item[1]);
    lg.appendChild(st);
  });

  var rg=document.createElementNS(SVG_NS,"radialGradient");
  rg.setAttribute("id",glowId);
  rg.setAttribute("cx","28%");
  rg.setAttribute("cy","14%");
  rg.setAttribute("r","58%");
  [
    ["0%","lg-rim-stop--glow"],
    ["55%","lg-rim-stop--zero"],
    ["100%","lg-rim-stop--zero"]
  ].forEach(function(item){
    var st=document.createElementNS(SVG_NS,"stop");
    st.setAttribute("offset",item[0]);
    st.setAttribute("class",item[1]);
    rg.appendChild(st);
  });

  defs.appendChild(lg);
  defs.appendChild(rg);
  svg.appendChild(defs);

  function mkCircle(r,sw,cls,stroke){
    var c=document.createElementNS(SVG_NS,"circle");
    c.setAttribute("cx","22");
    c.setAttribute("cy","22");
    c.setAttribute("r",r);
    c.setAttribute("fill","none");
    c.setAttribute("stroke-width",sw);
    if(cls)c.setAttribute("class",cls);
    if(stroke)c.setAttribute("stroke",stroke);
    return c;
  }

  svg.appendChild(mkCircle("21.75","0.5","lg-rim-outer",null));
  svg.appendChild(mkCircle("20.65","1.2",null,"url(#"+glowId+")"));
  svg.appendChild(mkCircle("21.35","1.05",null,"url(#"+specId+")"));
  return svg;
}

function highlightPolicy(w,h,luma,options){
  options=options||{};
  if(options.highlight==='legacy')return {gain:1,tightness:1,width:1.05,smallness:0};
  var m=Math.min(w,h),aspect=Math.max(w,h)/Math.max(1,m);
  var small=(1-Math.min(1,Math.max(0,(m-52)/36)))*Math.min(1,Math.max(0,(3.4-aspect)/0.8));
  var material=options.material==='regular'?0.08:0;
  var curvature=Math.max(0,Math.min(1,options.curvature==null?0.5:options.curvature));
  var gain=1-small*(0.26+0.16*(1-luma)+material+0.08*curvature);
  return {gain:gain,tightness:1+small*0.75,width:1.05-small*0.30,smallness:small};
}
function initIOSLiquidGlass(dockId,canvasId,diagKey,className,shape,options){
options=options||{};
var localScene=options.localScene||null;
var root=document.documentElement,scene=localScene?localScene.root:(options.sceneRoot||document.getElementById("glass-scene")),
dock=document.getElementById(dockId),cv=document.getElementById(canvasId);
var diag={mode:"init",glRenderer:"",dpr:1,texScale:1,frameCount:0,lastFrameMs:0,avgFrameMs:0,sampleX:0,sampleY:0};
if(diagKey)window[diagKey]=diag;
if(!scene||!dock||!cv)return;
if(shape==='continuous'){
  if(!window.IOSShapes)throw new Error('Load ios-shapes.js before mounting continuous glass');
  if(!IOSShapes.get(dock)&&!options.shapeController)IOSShapes.bind(dock,{kind:'continuous',role:options.role||'navigation',radius:options.radius,power:options.power});
}

if(shape==="circle"&&!dock.querySelector(".lg-orb-rim")){
  var rimSvg=createOrbRimSVG(dockId);
  if(cv.nextSibling)dock.insertBefore(rimSvg,cv.nextSibling);
  else dock.appendChild(rimSvg);
}

var reduceMQ=window.matchMedia?window.matchMedia("(prefers-reduced-transparency: reduce)"):null;
if(reduceMQ&&reduceMQ.matches){
  diag.mode="reduced-transparency";
  dock.setAttribute("data-lg-mode",diag.mode);
  return;
}
var gl=cv.getContext("webgl",{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true});
if(!gl){
  root.classList.add("lg-fallback");
  diag.mode="fallback-no-webgl";
  dock.setAttribute("data-lg-mode",diag.mode);
  return;
}

var MAX_TEX=gl.getParameter(gl.MAX_TEXTURE_SIZE)||4096;
var hasDeriv=!!gl.getExtension("OES_standard_derivatives");
var dbg=gl.getExtension("WEBGL_debug_renderer_info");
diag.glRenderer=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):(gl.getParameter(gl.RENDERER)||"webgl1");
diag.hasDeriv=hasDeriv;

var VS_QUAD="attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=a_pos*0.5+0.5;gl_Position=vec4(a_pos,0.0,1.0);}";
var VS_PANEL="attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=vec2(a_pos.x*0.5+0.5,0.5-a_pos.y*0.5);gl_Position=vec4(a_pos,0.0,1.0);}";
var FS_BLUR="#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
+"uniform sampler2D u_tex;uniform vec2 u_dir;uniform float u_flipIn;varying vec2 v_uv;\n"
+"vec4 tap(vec2 uv){vec2 p=clamp(uv,0.001,0.999);if(u_flipIn>0.5)p.y=1.0-p.y;return texture2D(u_tex,p);}\n"
+"void main(){vec4 s=tap(v_uv)*0.227027;"
+"s+=tap(v_uv+u_dir*1.0)*0.194594;s+=tap(v_uv-u_dir*1.0)*0.194594;"
+"s+=tap(v_uv+u_dir*2.0)*0.121622;s+=tap(v_uv-u_dir*2.0)*0.121622;"
+"s+=tap(v_uv+u_dir*3.0)*0.054054;s+=tap(v_uv-u_dir*3.0)*0.054054;"
+"s+=tap(v_uv+u_dir*4.0)*0.016216;s+=tap(v_uv-u_dir*4.0)*0.016216;"
+"gl_FragColor=s;}";

var FS_REFRACT="#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
+"uniform sampler2D u_sharpTex;uniform sampler2D u_blurTex;uniform sampler2D u_mapTex;\n"
+"uniform vec2 u_panelSize;uniform vec2 u_cropSize;uniform float u_pad;uniform float u_refractPx;uniform float u_chroma;uniform float u_dark;uniform float u_specGain;uniform float u_specTightness;\n"
+"varying vec2 v_uv;\n"
+"float rrSDF(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+vec2(r);return min(max(q.x,q.y),0.0)+length(max(q,vec2(0.0)))-r;}\n"
+"vec3 sampleOptic(vec2 pPx,float clarity){\n"
+"  vec2 uvT=clamp(pPx/u_cropSize,0.001,0.999);\n"
+"  vec2 uvB=vec2(uvT.x,1.0-uvT.y);\n"
+"  return mix(texture2D(u_blurTex,uvB).rgb,texture2D(u_sharpTex,uvT).rgb,clarity);\n"
+"}\n"
+"void main(){\n"
+"  vec4 m=texture2D(u_mapTex,v_uv);\n"
+"  if(m.a<=0.002)discard;\n"
+"  vec2 bend=(m.rg-vec2(128.0/255.0))*2.0;\n"
+"  float mag=clamp(length(bend),0.0,1.0);\n"
+"  vec2 bDir=mag>0.001?bend/mag:vec2(0.0);\n"
+"  float cornerDamp=1.0-0.42*abs(2.0*bDir.x*bDir.y);\n"
+"  float chEff=u_chroma*cornerDamp;\n"
+"  vec2 basePx=v_uv*u_panelSize+vec2(u_pad);\n"
+"  float clarity=mix(0.28,0.88,smoothstep(0.02,0.52,mag));\n"
+"  float r=sampleOptic(basePx+bend*u_refractPx*(1.0-chEff),clarity).r;\n"
+"  float g=sampleOptic(basePx+bend*u_refractPx,clarity).g;\n"
+"  float b=sampleOptic(basePx+bend*u_refractPx*(1.0+chEff),clarity).b;\n"
+"  vec3 col=vec3(r,g,b);\n"
+"  float lum=dot(col,vec3(0.2126,0.7152,0.0722));\n"
+"  col=clamp(mix(vec3(lum),col,1.22),0.0,1.0);\n"
+"  float centerMask=1.0-smoothstep(0.0,0.44,mag);\n"
+"  float brightInk=smoothstep(0.28,0.80,lum);\n"
+"  col*=1.0-centerMask*brightInk*mix(0.04,0.16,u_dark);\n"
+"  vec3 bodyTint=mix(vec3(0.99,0.995,1.0),vec3(0.05,0.055,0.075),u_dark);\n"
+"  col=mix(col,bodyTint,mix(0.055,0.085,u_dark));\n"
+"  vec2 halfS=u_panelSize*0.5;\n"
+"  float rad=min(29.0,min(halfS.x,halfS.y));\n"
+"  vec2 localPx=(v_uv-0.5)*u_panelSize;\n"
+"  float sdf=rrSDF(localPx,halfS,rad);\n"
+"  float insetPx=max(0.0,-sdf);\n"
+"  float eps=0.75;\n"
+"  vec2 gSdf=vec2(rrSDF(localPx+vec2(eps,0.0),halfS,rad)-rrSDF(localPx-vec2(eps,0.0),halfS,rad),rrSDF(localPx+vec2(0.0,eps),halfS,rad)-rrSDF(localPx-vec2(0.0,eps),halfS,rad));\n"
+"  vec2 N=length(gSdf)>0.0001?normalize(gSdf):vec2(0.0,-1.0);\n"
+"  vec2 L1=normalize(vec2(-0.34,-0.94));\n"
+"  vec2 L2=normalize(vec2(0.60,0.80));\n"
+"  float topArc=pow(max(0.0,dot(N,L1)),1.50*u_specTightness);\n"
+"  float catchArc=pow(max(0.0,dot(N,L2)),2.4*u_specTightness)*0.54;\n"
+"  float dirWeight=mix(0.07,1.0,clamp(topArc+catchArc,0.0,1.0));\n"
+"  float lip=exp(-pow(insetPx/0.82,2.0));\n"
+"  float sheen=exp(-insetPx/3.0)*0.16;\n"
+"  float roll=exp(-pow((insetPx-2.2)/1.8,2.0));\n"
+"  float lowerArc=pow(max(0.0,dot(N,L2)),1.8);\n"
+"  col*=1.0-roll*(0.055+lowerArc*0.14)*(1.0-u_dark);\n"
+"  float innerCatch=roll*(topArc*0.11+catchArc*0.06);\n"
+"  float rimSpec=(lip+sheen)*dirWeight*mix(0.68,0.62,u_dark)+innerCatch;\n"
+"  col=col+(1.0-col)*clamp(rimSpec*u_specGain,0.0,0.82);\n"
+"  gl_FragColor=vec4(col*m.a,m.a);\n"
+"}";

if(shape==="circle"||shape==="continuous"){
  FS_REFRACT=(hasDeriv?"#extension GL_OES_standard_derivatives : enable\n":"")
  +"#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
  +"uniform sampler2D u_sharpTex;uniform sampler2D u_blurTex;\n"
  +"uniform vec2 u_panelSize;uniform vec2 u_cropSize;uniform float u_pad;uniform float u_refractPx;uniform float u_chroma;uniform float u_dark;uniform float u_specGain;uniform float u_specTightness;uniform float u_pxScale;\n"
  +"varying vec2 v_uv;\n"
  +"vec3 sampleOptic(vec2 pPx,float clarity){\n"
  +"  vec2 uvT=clamp(pPx/u_cropSize,0.001,0.999);\n"
  +"  vec2 uvB=vec2(uvT.x,1.0-uvT.y);\n"
  +"  return mix(texture2D(u_blurTex,uvB).rgb,texture2D(u_sharpTex,uvT).rgb,clarity);\n"
  +"}\n"
  +"void main(){\n"
  +"  vec2 halfS=u_panelSize*0.5;\n"
  +"  float pxStep=1.0/max(u_pxScale,1.0);\n"
  +"  vec2 localPx=(v_uv-0.5)*u_panelSize;\n"
  +"  float dist=length(localPx);\n"
  +"  float R=min(halfS.x,halfS.y)-pxStep*0.6;\n"
  +"  float sdf=dist-R;\n"
  +"  #ifdef GL_OES_standard_derivatives\n"
  +"  float aa=max(fwidth(sdf),pxStep);\n"
  +"  #else\n"
  +"  float aa=pxStep;\n"
  +"  #endif\n"
  +"  float alpha=1.0-smoothstep(-aa*0.65,aa*0.65,sdf);\n"
  +"  if(alpha<=0.001)discard;\n"
  +"  float insetPx=max(0.0,-sdf);\n"
  +"  vec2 N=dist>0.0001?(localPx/dist):vec2(0.0,-1.0);\n"
  +"  float bezel=max(10.0,0.48*R);\n"
  +"  float s=clamp(insetPx/bezel,0.0,1.0);\n"
  +"  float mag=0.0;\n"
  +"  if(s<0.9999){\n"
  +"    float om=1.0-s;\n"
  +"    float a=om*om*om;\n"
  +"    float sl=(om*om)*pow(max(1.0-a,1e-6),-0.6666667);\n"
  +"    float th=atan(sl);\n"
  +"    float rf=asin(clamp(sin(th)/1.54,-1.0,1.0));\n"
  +"    mag=clamp(tan(th-rf)/1.171153,0.0,1.0);\n"
  +"  }\n"
  +"  vec2 bend=-N*mag;\n"
  +"  float cornerDamp=1.0-0.42*abs(2.0*N.x*N.y);\n"
  +"  float chEff=u_chroma*cornerDamp;\n"
  +"  vec2 basePx=v_uv*u_panelSize+vec2(u_pad);\n"
  +"  float clarity=mix(0.95,0.84,smoothstep(0.05,0.75,mag));\n"
  +"  float r=sampleOptic(basePx+bend*u_refractPx*(1.0-chEff),clarity).r;\n"
  +"  float g=sampleOptic(basePx+bend*u_refractPx,clarity).g;\n"
  +"  float b=sampleOptic(basePx+bend*u_refractPx*(1.0+chEff),clarity).b;\n"
  +"  vec3 col=vec3(r,g,b);\n"
  +"  float lum=dot(col,vec3(0.2126,0.7152,0.0722));\n"
  +"  col=clamp(mix(vec3(lum),col,1.22),0.0,1.0);\n"
  +"  float centerMask=1.0-smoothstep(0.0,0.44,mag);\n"
  +"  float brightInk=smoothstep(0.28,0.80,lum);\n"
  +"  col*=1.0-centerMask*brightInk*mix(0.04,0.16,u_dark);\n"
  +"  vec3 bodyTint=mix(vec3(0.99,0.995,1.0),vec3(0.05,0.055,0.075),u_dark);\n"
  +"  col=mix(col,bodyTint,mix(0.055,0.085,u_dark));\n"
  +"  vec2 L1=normalize(vec2(-0.42,-0.91));\n"
  +"  vec2 L2=normalize(vec2(0.58,0.81));\n"
  +"  float topArc=pow(max(0.0,dot(N,L1)),1.65);\n"
  +"  float catchArc=pow(max(0.0,dot(N,L2)),2.2)*0.52;\n"
  +"  float dirWeight=mix(0.06,1.0,clamp(topArc+catchArc,0.0,1.0));\n"
  +"  float edgeInnerFade=smoothstep(0.0,1.35,insetPx);\n"
  +"  float sheen=exp(-insetPx/4.2)*0.17*edgeInnerFade;\n"
  +"  float roll=exp(-pow((insetPx-2.8)/2.2,2.0))*edgeInnerFade;\n"
  +"  float lowerArc=pow(max(0.0,dot(N,L2)),1.8);\n"
  +"  col*=1.0-roll*(0.045+lowerArc*0.12)*(1.0-u_dark);\n"
  +"  float innerCatch=roll*(topArc*0.12+catchArc*0.06);\n"
  +"  float bodySpec=sheen*dirWeight*mix(0.55,0.52,u_dark)+innerCatch;\n"
  +"  col=col+(1.0-col)*clamp(bodySpec*u_specGain,0.0,0.45);\n"
  +"  gl_FragColor=vec4(col*alpha,alpha);\n"
  +"}";
}


if(shape==='continuous'){
  FS_REFRACT=FS_REFRACT.replace('varying vec2 v_uv;',
    'uniform sampler2D u_sdfTex; varying vec2 v_uv; float shapeD(vec2 p){vec2 rg=texture2D(u_sdfTex,clamp(p,0.0,1.0)).rg;return (rg.r*65280.0+rg.g*255.0)/65535.0*256.0-128.0;}');
  FS_REFRACT=FS_REFRACT.replace('float sdf=dist-R;','float sdf=shapeD(v_uv);');
  FS_REFRACT=FS_REFRACT.replace('vec2 N=dist>0.0001?(localPx/dist):vec2(0.0,-1.0);',
    'vec2 e=1.0/u_panelSize;vec2 grad=vec2(shapeD(v_uv+vec2(e.x,0.0))-shapeD(v_uv-vec2(e.x,0.0)),shapeD(v_uv+vec2(0.0,e.y))-shapeD(v_uv-vec2(0.0,e.y)));vec2 N=length(grad)>0.00001?normalize(grad):vec2(0.0,-1.0);');
  // Rounded panels retain their v3.1 clarity, refraction amplitude, and volume lighting.
  FS_REFRACT=FS_REFRACT.replace('mix(0.95,0.84,smoothstep(0.05,0.75,mag))','mix(0.28,0.88,smoothstep(0.02,0.52,mag))');
  FS_REFRACT=FS_REFRACT.replace('float bodySpec=sheen*dirWeight*mix(0.55,0.52,u_dark)+innerCatch;',
    'float lip=exp(-pow(insetPx/0.82,2.0));float bodySpec=(lip+exp(-insetPx/3.0)*0.16)*dirWeight*mix(0.68,0.62,u_dark)+innerCatch;');
}

// Opt-in switch-only crystal profile; defaults and other lenses stay byte-for-byte
// equivalent in their shader constants, blur pass and refraction uniforms.
var switchCrystal=options.opticalPreset==='switch-crystal'&&!!localScene&&shape==='continuous';
if(switchCrystal){
 FS_REFRACT=FS_REFRACT.replace('varying vec2 v_uv;','uniform vec4 u_trackRect;varying vec2 v_uv;')
 .replace('vec2 basePx=v_uv*u_panelSize+vec2(u_pad);','vec2 basePx=v_uv*u_panelSize+vec2(u_pad);vec2 tp=v_uv*u_panelSize-(u_trackRect.xy+u_trackRect.zw*.5);float tr=min(u_trackRect.z,u_trackRect.w)*.5;vec2 tq=abs(tp)-(u_trackRect.zw*.5-vec2(tr));float trackD=length(max(tq,0.0))+min(max(tq.x,tq.y),0.0)-tr;float trackBendGain=mix(1.0,.16,smoothstep(0.0,2.0,trackD));')
 .replace(/bend\*u_refractPx/g,'bend*u_refractPx*trackBendGain')
 .replace('mix(0.28,0.88,smoothstep(0.02,0.52,mag))','mix(0.98,0.94,smoothstep(0.02,0.52,mag))')
 .replace('mix(vec3(lum),col,1.22)','mix(vec3(lum),col,1.0)')
 .replace('mix(0.04,0.16,u_dark)','mix(0.0,0.01,u_dark)')
 .replace('mix(0.055,0.085,u_dark)','mix(0.008,0.012,u_dark)')
 .replace('(0.045+lowerArc*0.12)','(0.025+lowerArc*0.04)')
 .replace('float lip=exp(-pow(insetPx/0.82,2.0));float bodySpec=(lip+exp(-insetPx/3.0)*0.16)*dirWeight*mix(0.68,0.62,u_dark)+innerCatch;',
 'float lip=exp(-pow(insetPx/1.15,2.0));float bodySpec=(lip+exp(-insetPx/3.0)*0.08)*dirWeight*mix(0.38,0.34,u_dark)+innerCatch;');
 diag.optics={preset:'switch-crystal',clarity:[.98,.94],saturation:1,tint:[.008,.012],blurStep:.45,refractionPx:7.5};
}

function linkProg(vsSrc,fsSrc){
  function comp(t,s){
    var sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh)||"shader");
    return sh;
  }
  var p=gl.createProgram();
  gl.attachShader(p,comp(gl.VERTEX_SHADER,vsSrc));
  gl.attachShader(p,comp(gl.FRAGMENT_SHADER,fsSrc));
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||"link");
  return p;
}
function mkTex(){
  var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return t;
}
function mkFbo(w,h){
  var t=mkTex();gl.bindTexture(gl.TEXTURE_2D,t);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  var f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return{fbo:f,tex:t,w:w,h:h};
}

var blurP,refractP;
try{blurP=linkProg(VS_QUAD,FS_BLUR);refractP=linkProg(VS_PANEL,FS_REFRACT);}
catch(err){
  root.classList.add("lg-fallback");
  diag.mode="fallback-shader-error";
  dock.setAttribute("data-lg-mode",diag.mode);
  return;
}

var blurU={a:gl.getAttribLocation(blurP,"a_pos"),tex:gl.getUniformLocation(blurP,"u_tex"),dir:gl.getUniformLocation(blurP,"u_dir"),flipIn:gl.getUniformLocation(blurP,"u_flipIn")};
var refU={a:gl.getAttribLocation(refractP,"a_pos"),sharp:gl.getUniformLocation(refractP,"u_sharpTex"),blur:gl.getUniformLocation(refractP,"u_blurTex"),
map:gl.getUniformLocation(refractP,"u_mapTex"),pSize:gl.getUniformLocation(refractP,"u_panelSize"),cSize:gl.getUniformLocation(refractP,"u_cropSize"),
pad:gl.getUniformLocation(refractP,"u_pad"),refPx:gl.getUniformLocation(refractP,"u_refractPx"),chroma:gl.getUniformLocation(refractP,"u_chroma"),dark:gl.getUniformLocation(refractP,"u_dark"),pxScale:gl.getUniformLocation(refractP,"u_pxScale"),specGain:gl.getUniformLocation(refractP,"u_specGain"),specTightness:gl.getUniformLocation(refractP,"u_specTightness"),track:gl.getUniformLocation(refractP,"u_trackRect"),sdf:gl.getUniformLocation(refractP,"u_sdfTex")};

var quadBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
var sharpTex=mkTex(),mapTex=mkTex(),sdfTex=mkTex(),sdfKey="",fboA=null,fboB=null;
var PAD=30,sharpW=0,sharpH=0,mapKey="";

function profileTable(k,ior){
  var N=512,t=new Float32Array(N+1),mx=0;
  for(var i=0;i<=N;i++){
    var s=Math.min(i/N,1-1e-6),a=Math.pow(1-s,k);
    var sl=Math.pow(1-s,k-1)*Math.pow(Math.max(1-a,1e-9),1/k-1);
    var th=Math.atan(sl),rf=Math.asin(Math.sin(th)/ior),b=Math.tan(th-rf);
    t[i]=b;if(b>mx)mx=b;
  }
  for(var j=0;j<=N;j++)t[j]/=mx||1;
  t[N]=0;return t;
}
var lensTable=profileTable(3.0,1.54);

function uploadLensMap(cssW,cssH,dpr){
  var w=Math.max(2,Math.round(cssW*dpr)),h=Math.max(2,Math.round(cssH*dpr));
  var k=w+"x"+h;if(k===mapKey)return;
  mapKey=k;
  var data=new Uint8Array(w*h*4);
  data.fill(128);
  for(var p=3;p<data.length;p+=4)data[p]=0;
  var sx=cssW/w,sy=cssH/h,hw=cssW*0.5,hh=cssH*0.5,r=Math.min(shape==="circle"?Math.min(hw,hh):29,hw,hh);
  var bezel=Math.max(10,0.48*Math.min(hw,hh)),N=lensTable.length-1,aa=Math.max(sx,sy);
  var ang=-112*Math.PI/180,lx=Math.cos(ang),ly=Math.sin(ang),rimW=1.5,spec=0.25;
  var qw=Math.ceil(w/2),qh=Math.ceil(h/2);
  function rimVal(rim,f){
    var sh=0.14+0.86*(f>0?f:-0.38*f);
    return 128+Math.round(127*Math.min(1,rim*sh));
  }
  function put(idx,cr,cg,cb,ca){data[idx]=cr;data[idx+1]=cg;data[idx+2]=cb;data[idx+3]=ca;}
  for(var j=0;j<qh;j++){
    var y=(j+0.5)*sy-hh;
    for(var i=0;i<qw;i++){
      var x=(i+0.5)*sx-hw;
      var qx=-x-(hw-r),qy=-y-(hh-r),ox=Math.max(qx,0),oy=Math.max(qy,0);
      var corner=Math.hypot(ox,oy),dist=corner+Math.min(Math.max(qx,qy),0)-r;
      var alpha=Math.min(1,Math.max(0,0.5-dist/aa));
      if(alpha<=0)continue;
      var nx,ny;
      if(qx>0&&qy>0){nx=ox/(corner||1);ny=oy/(corner||1);}
      else if(qx>qy){nx=1;ny=0;}else{nx=0;ny=1;}
      var inset=Math.max(0,-dist),s=inset/bezel;
      var m=s>=1?0:lensTable[Math.min(N,Math.round(s*N))];
      var bx=Math.round(127*m*nx),by=Math.round(127*m*ny);
      var cr=Math.max(0,1-inset/rimW),gw=Math.max(0,1-inset/(rimW*4.5));
      var rm=spec*(cr*cr+0.28*gw*gw),a=Math.round(alpha*255);
      var i2=w-1-i,j2=h-1-j;
      put((j*w+i)*4,128+bx,128+by,rimVal(rm,-nx*lx-ny*ly),a);
      if(i2!==i)put((j*w+i2)*4,128-bx,128+by,rimVal(rm,nx*lx-ny*ly),a);
      if(j2!==j)put((j2*w+i)*4,128+bx,128-by,rimVal(rm,-nx*lx+ny*ly),a);
      if(i2!==i&&j2!==j)put((j2*w+i2)*4,128-bx,128-by,rimVal(rm,nx*lx+ny*ly),a);
    }
  }
  gl.bindTexture(gl.TEXTURE_2D,mapTex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
}

function uploadShapeField(w,h,scale){
  var g=IOSShapes.get(dock),key=g.path+'@'+w+'x'+h+'@'+scale;
  if(key===sdfKey)return;sdfKey=key;
  var pw=Math.round(w*scale),ph=Math.round(h*scale),data=new Uint8Array(pw*ph*4);
  for(var y=0;y<ph;y++)for(var x=0;x<pw;x++){
    var f=g.field((x+0.5)/scale*g.width/w,(y+0.5)/scale*g.height/h);
    var d=f.distance/Math.hypot(f.nx*g.width/w,f.ny*g.height/h);
    var v=Math.round(Math.max(0,Math.min(1,(d+128)/256))*65535),o=(y*pw+x)*4;
    data[o]=v>>8;data[o+1]=v&255;data[o+3]=255;
  }
  gl.bindTexture(gl.TEXTURE_2D,sdfTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,pw,ph,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  diag.shape={kind:g.kind,radius:g.radius,power:g.power};
}
var sceneCv=document.createElement("canvas"),sceneCtx=sceneCv.getContext("2d");
var cropCv=document.createElement("canvas"),cropCtx=cropCv.getContext("2d",{willReadFrequently:true});
var sceneMeta={left:0,top:0,w:1,h:1,scale:1,bg:"rgb(255,255,255)",dark:0};
var measureCache=new Map(),sharedRange=document.createRange();

function parseGradData(spec,x,y,w,h,ctx){
  var parts=spec.split(",");if(parts.length<3)return null;
  var ang=(parseFloat(parts[0])||135)*Math.PI/180,dx=Math.sin(ang),dy=-Math.cos(ang);
  var cx=x+w*0.5,cy=y+h*0.5,span=Math.abs(w*dx)*0.5+Math.abs(h*dy)*0.5;
  var g=ctx.createLinearGradient(cx-dx*span,cy-dy*span,cx+dx*span,cy+dy*span);
  for(var i=1;i<parts.length;i++){
    var seg=parts[i].trim().split(/\s+/);
    if(seg.length>=2){g.addColorStop(Math.max(0,Math.min(1,(parseFloat(seg[1])||0)/100)),seg[0]);}
  }
  return g;
}
function fillRounded(ctx,x,y,w,h,r,style){
  ctx.fillStyle=style;
  if(r<=0.5){ctx.fillRect(x,y,w,h);return;}
  var cr=Math.min(r,w*0.5,h*0.5);
  ctx.beginPath();ctx.moveTo(x+cr,y);ctx.arcTo(x+w,y,x+w,y+h,cr);
  ctx.arcTo(x+w,y+h,x,y+h,cr);ctx.arcTo(x,y+h,x,y,cr);ctx.arcTo(x,y,x+w,y,cr);
  ctx.closePath();ctx.fill();
}
function alphaNonZero(c){
  if(!c||c==="transparent"||c==="rgba(0, 0, 0, 0)")return false;
  var m=c.match(/rgba?\(([^)]+)\)/);if(!m)return true;
  var p=m[1].split(/[\s,/]+/).filter(Boolean);
  return p.length<4||parseFloat(p[3])>0.005;
}
function parseLuma(c){
  var m=c.match(/rgba?\((\d+)\s*[,\s]\s*(\d+)\s*[,\s]\s*(\d+)/);
  if(!m)return 1;
  return(0.2126*+m[1]+0.7152*+m[2]+0.0722*+m[3])/255;
}
function drawTextNode(ctx,node,cs,sRect){
  var raw=node.nodeValue;if(!raw||!raw.trim())return;
  sharedRange.selectNodeContents(node);
  var rects=sharedRange.getClientRects();if(!rects||!rects.length)return;
  var font=cs.fontStyle+" "+cs.fontWeight+" "+cs.fontSize+" "+cs.fontFamily;
  if(ctx.font!==font)ctx.font=font;
  if("letterSpacing" in ctx){var ls=cs.letterSpacing;ctx.letterSpacing=(ls&&ls!=="normal")?ls:"0px";}
  var col=cs.color;if(ctx.fillStyle!==col)ctx.fillStyle=col;
  var m=measureCache.get(font);
  if(!m){
    var tm=ctx.measureText("\u56fdAg"),fs=parseFloat(cs.fontSize)||16;
    m={asc:(typeof tm.fontBoundingBoxAscent==="number"&&tm.fontBoundingBoxAscent>0)?tm.fontBoundingBoxAscent:(tm.actualBoundingBoxAscent||fs*0.8),
    desc:(typeof tm.fontBoundingBoxDescent==="number"&&tm.fontBoundingBoxDescent>=0)?tm.fontBoundingBoxDescent:(tm.actualBoundingBoxDescent||fs*0.2)};
    measureCache.set(font,m);
  }
  if(rects.length===1){
    var r0=rects[0],txt=raw.replace(/\s+/g," ").trim();if(!txt)return;
    ctx.fillText(txt,r0.left-sRect.left,r0.top-sRect.top+(r0.height+m.asc-m.desc)*0.5);
    return;
  }
  var len=raw.length,i=0,curTop=null,curLeft=0,curH=0,buf="";
  while(i<len){
    var cp=raw.codePointAt(i),step=cp>0xFFFF?2:1;
    sharedRange.setStart(node,i);sharedRange.setEnd(node,i+step);
    var cr=sharedRange.getBoundingClientRect();
    if(cr&&cr.width>0&&cr.height>0){
      if(curTop===null){curTop=cr.top;curLeft=cr.left;curH=cr.height;buf=raw.slice(i,i+step);}
      else if(Math.abs(cr.top-curTop)>Math.max(4,curH*0.45)){
        var ln=buf.replace(/\s+/g," ").trim();
        if(ln)ctx.fillText(ln,curLeft-sRect.left,curTop-sRect.top+(curH+m.asc-m.desc)*0.5);
        curTop=cr.top;curLeft=cr.left;curH=cr.height;buf=raw.slice(i,i+step);
      }else{buf+=raw.slice(i,i+step);}
    }else{buf+=raw.slice(i,i+step);}
    i+=step;
  }
  if(curTop!==null){
    var tail=buf.replace(/\s+/g," ").trim();
    if(tail)ctx.fillText(tail,curLeft-sRect.left,curTop-sRect.top+(curH+m.asc-m.desc)*0.5);
  }
}

/* Rasterize this page's actual inline SVG geometry (paths, circles, rects, lines). */
function drawInlineSVG(ctx,svg,x,y,w,h){
  var vb=svg.viewBox.baseVal;if(!vb||!vb.width||!vb.height)return;
  ctx.save();ctx.translate(x,y);ctx.scale(w/vb.width,h/vb.height);ctx.translate(-vb.x,-vb.y);
  svg.querySelectorAll("path,circle,rect,line").forEach(function(el){
    var cs=getComputedStyle(el);if(cs.display==="none"||cs.visibility==="hidden")return;
    var path=new Path2D(),num=function(key){return parseFloat(el.getAttribute(key))||0;};
    switch(el.tagName.toLowerCase()){
      case "path":path=new Path2D(el.getAttribute("d")||"");break;
      case "circle":path.arc(num("cx"),num("cy"),num("r"),0,Math.PI*2);break;
      case "rect":path.rect(num("x"),num("y"),num("width"),num("height"));break;
      case "line":path.moveTo(num("x1"),num("y1"));path.lineTo(num("x2"),num("y2"));break;
    }
    ctx.globalAlpha=(parseFloat(cs.opacity)||1)*(parseFloat(getComputedStyle(svg).opacity)||1);
    if(cs.fill!=="none"&&alphaNonZero(cs.fill)){ctx.fillStyle=cs.fill;ctx.fill(path);}
    if(cs.stroke!=="none"&&alphaNonZero(cs.stroke)){
      ctx.strokeStyle=cs.stroke;ctx.lineWidth=parseFloat(cs.strokeWidth)||1;ctx.lineCap=cs.strokeLinecap;ctx.lineJoin=cs.strokeLinejoin;ctx.stroke(path);
    }
  });
  ctx.restore();
  diag.sampledSVGs=(diag.sampledSVGs||0)+1;
}

function rasterizeLocalScene(){
  // Root-local CSS pixels: ancestor transforms/scroll/top-layer positioning
  // are applied by the browser to the canvas, never baked into its texture.
  var w=Math.max(1,scene.clientWidth),h=Math.max(1,scene.clientHeight),margin=PAD+16;
  var scale=Math.min(3,window.devicePixelRatio||1);
  sceneCv.width=Math.ceil((w+margin*2)*scale);sceneCv.height=Math.ceil((h+margin*2)*scale);
  var ctx=sceneCtx;ctx.setTransform(scale,0,0,scale,margin*scale,margin*scale);
  var chain=[],node=scene;
  while(node){
    chain.unshift(node);
    var c=getComputedStyle(node).backgroundColor;
    if(/^rgb\(/.test(c)||/rgba\([^)]*,\s*1\s*\)/.test(c))break;
    node=node.parentElement;
  }
  // Opaque isolation: only ancestor surfaces and explicit pre-lens layers.
  // Text/siblings behind a sheet can never enter this local texture.
  var bg=getComputedStyle(root).backgroundColor;
  if(!alphaNonZero(bg))bg='rgb(255,255,255)';
  ctx.fillStyle=bg;ctx.fillRect(-margin,-margin,w+margin*2,h+margin*2);
  chain.forEach(function(el){var cs=getComputedStyle(el);if(alphaNonZero(cs.backgroundColor)){
    ctx.fillStyle=cs.backgroundColor;ctx.fillRect(-margin,-margin,w+margin*2,h+margin*2);
  }});
  var surface=ctx.getImageData(0,0,1,1).data;
  bg='rgb('+surface[0]+','+surface[1]+','+surface[2]+')';
  function paint(el){
    if(el===dock||el.hasAttribute('data-glass-ignore')||el.classList.contains('lg-lens'))return;
    var cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')return;
    ctx.save();
    var m=new DOMMatrix(cs.transform==='none'?undefined:cs.transform);
    ctx.translate(el.offsetLeft||parseFloat(cs.left)||0,el.offsetTop||parseFloat(cs.top)||0);ctx.transform(m.a,m.b,m.c,m.d,m.e,m.f);
    ctx.globalAlpha*=Number(cs.opacity);
    var ew=el.offsetWidth||parseFloat(cs.width)||0,eh=el.offsetHeight||parseFloat(cs.height)||0,rad=parseFloat(cs.borderTopLeftRadius)||0;
    if(alphaNonZero(cs.backgroundColor))fillRounded(ctx,0,0,ew,eh,rad,cs.backgroundColor);
    var grad=el.getAttribute('data-lg-grad');
    if(grad){var g=parseGradData(grad,0,0,ew,eh,ctx);if(g)fillRounded(ctx,0,0,ew,eh,rad,g);}
    if(cs.overflow==='hidden'||cs.overflow==='clip'){
      ctx.beginPath();ctx.roundRect(0,0,ew,eh,Math.min(rad,ew/2,eh/2));ctx.clip();
    }
    if(el instanceof SVGSVGElement)drawInlineSVG(ctx,el,0,0,ew,eh);
    else if(el.tagName==='CANVAS'&&el.width&&el.height)ctx.drawImage(el,0,0,ew,eh);
    else if(el.tagName==='IMG'&&el.complete&&el.naturalWidth)ctx.drawImage(el,0,0,ew,eh);
    else Array.prototype.forEach.call(el.children,paint);
    ctx.restore();
  }
  diag.sampledSVGs=0;
  localScene.layers.forEach(paint);
  sceneMeta={left:-margin,top:-margin,w:w+margin*2,h:h+margin*2,scale:scale,bg:bg,dark:parseLuma(bg)<0.35?1:0};
  diag.sampling='local';diag.rasterCount=(diag.rasterCount||0)+1;
  diag.textureSize=[sceneCv.width,sceneCv.height];diag.texScale=scale;diag.dpr=window.devicePixelRatio||1;
}
// Isolated menu backdrop. Paint backgrounds and text in their actual
// subtree order; a later opaque panel covers earlier text. Never climb out
// of a dialog/sheet to the page scene. This is an opt-in bounded DOM model.
function rasterizeScopedScene(){
 var sr=scene.getBoundingClientRect(),w=Math.max(1,sr.width),h=Math.max(1,sr.height);
 var scale=Math.min(3,window.devicePixelRatio||1,(MAX_TEX-64)/w,(MAX_TEX-64)/h);
 sceneCv.width=Math.max(2,Math.ceil(w*scale));sceneCv.height=Math.max(2,Math.ceil(h*scale));
 var ctx=sceneCtx;ctx.setTransform(scale,0,0,scale,0,0);
 var chain=[],n=scene;while(n){chain.unshift(n);var bg=getComputedStyle(n).backgroundColor;if(/^rgb\(/.test(bg))break;n=n.parentElement;}
 var base='rgb(255,255,255)';ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 chain.forEach(function(el){var bg=getComputedStyle(el).backgroundColor;if(alphaNonZero(bg)){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);base=bg;}});
 diag.sampledSVGs=0;
 function paint(el,isRoot){
  if(!isRoot&&(el.hasAttribute('data-glass-ignore')||el.classList.contains('lg-lens')))return;
  var cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0||['SCRIPT','STYLE'].includes(el.tagName))return;
  var r=el.getBoundingClientRect(),x=r.left-sr.left,y=r.top-sr.top;if(!r.width||!r.height)return;
  ctx.save();ctx.globalAlpha*=Number(cs.opacity);
  var geom=window.IOSShapes&&IOSShapes.get(el);
  if(geom){ctx.translate(x,y);ctx.scale(r.width/geom.width,r.height/geom.height);ctx.clip(new Path2D(geom.path));ctx.scale(geom.width/r.width,geom.height/r.height);ctx.translate(-x,-y);}
  if(alphaNonZero(cs.backgroundColor))fillRounded(ctx,x,y,r.width,r.height,parseFloat(cs.borderTopLeftRadius)||0,cs.backgroundColor);
  var spec=el.getAttribute('data-lg-grad');if(spec){var gr=parseGradData(spec,x,y,r.width,r.height,ctx);if(gr)fillRounded(ctx,x,y,r.width,r.height,parseFloat(cs.borderTopLeftRadius)||0,gr);}
  if(cs.overflowX==='hidden'||cs.overflowX==='clip'||cs.overflowY==='auto'||cs.overflowY==='scroll'){ctx.beginPath();ctx.rect(x,y,r.width,r.height);ctx.clip();}
  if(el instanceof SVGSVGElement)drawInlineSVG(ctx,el,x,y,r.width,r.height);
  else if(el.tagName==='IMG'&&el.complete&&el.naturalWidth)ctx.drawImage(el,x,y,r.width,r.height);
  else if(el.tagName==='CANVAS'&&el.width&&el.height)ctx.drawImage(el,x,y,r.width,r.height);
  else{
   // Normal flow first, then positioned sibling layers in stable z order.
   var nodes=Array.from(el.childNodes);nodes.sort(function(a,b){var z=function(n){if(n.nodeType!==1)return 0;var c=getComputedStyle(n);return c.position==='static'?0:(parseInt(c.zIndex)||0)};return z(a)-z(b)});
   nodes.forEach(function(node){if(node.nodeType===1)paint(node,false);else if(node.nodeType===3)drawTextNode(ctx,node,cs,sr);});
  }
  ctx.restore();
 }
 paint(scene,true);
 sceneMeta={left:sr.left+scrollX,top:sr.top+scrollY,w:w,h:h,scale:scale,bg:base,dark:parseLuma(base)<.35?1:0};
 diag.sampling='scoped';diag.rasterCount=(diag.rasterCount||0)+1;diag.textureSize=[sceneCv.width,sceneCv.height];
}
function rasterizeScene(){
  if(localScene){rasterizeLocalScene();return;}
  if(options.sceneRoot){rasterizeScopedScene();return;}
  diag.sampling='global';diag.rasterCount=(diag.rasterCount||0)+1;
  var sr=scene.getBoundingClientRect(),w=Math.max(1,sr.width),h=Math.max(1,sr.height);
  var dpr=window.devicePixelRatio||1,areaScale=Math.sqrt(12000000/Math.max(1,w*h));
  var scale=Math.min(3,dpr,(MAX_TEX-64)/w,(MAX_TEX-64)/h,areaScale);
  scale=Math.max(0.5,scale);
  var bw=Math.max(2,Math.round(w*scale)),bh=Math.max(2,Math.round(h*scale));
  if(sceneCv.width!==bw||sceneCv.height!==bh){sceneCv.width=bw;sceneCv.height=bh;}
  var bodyBg=getComputedStyle(document.body).backgroundColor;
  if(!alphaNonZero(bodyBg))bodyBg=getComputedStyle(root).backgroundColor;
  if(!alphaNonZero(bodyBg))bodyBg=root.getAttribute("data-theme")==="dark"?"rgb(0,0,0)":"rgb(255,255,255)";
  var isDark=parseLuma(bodyBg)<0.35?1:0;
  sceneMeta={left:sr.left+window.scrollX,top:sr.top+window.scrollY,w:w,h:h,scale:scale,bg:bodyBg,dark:isDark};
  diag.dpr=dpr;diag.texScale=Math.round(scale*100)/100;

  var ctx=sceneCtx;
  diag.sampledSVGs=0;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.fillStyle=bodyBg;ctx.fillRect(0,0,w,h);

  var ew=document.createTreeWalker(scene,NodeFilter.SHOW_ELEMENT,{
    acceptNode:function(el){
      if(el.hasAttribute("data-glass-ignore")||el.classList.contains("lg-lens"))return NodeFilter.FILTER_REJECT;
      var t=el.tagName;if(t==="SCRIPT"||t==="STYLE"||t==="AUDIO")return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  var n;
  while((n=ew.nextNode())){
    var cs=getComputedStyle(n);
    if(cs.display==="none"||cs.visibility==="hidden"||parseFloat(cs.opacity)===0)continue;
    var r=n.getBoundingClientRect();if(r.width<=0||r.height<=0)continue;
    var x=r.left-sr.left,y=r.top-sr.top;
    var gradSpec=n.getAttribute("data-lg-grad");
    var shapeGeom=window.IOSShapes&&IOSShapes.get(n);
    if(shapeGeom){
      ctx.save();ctx.translate(x,y);ctx.clip(new Path2D(shapeGeom.path));ctx.translate(-x,-y);
    }
    if(gradSpec){
      var gr=parseGradData(gradSpec,x,y,r.width,r.height,ctx);
      if(gr)fillRounded(ctx,x,y,r.width,r.height,parseFloat(cs.borderTopLeftRadius)||0,gr);
    }else if(alphaNonZero(cs.backgroundColor)){
      fillRounded(ctx,x,y,r.width,r.height,parseFloat(cs.borderTopLeftRadius)||0,cs.backgroundColor);
    }
    if(n instanceof SVGSVGElement){drawInlineSVG(ctx,n,x,y,r.width,r.height);}
    else if(n.tagName==="CANVAS"&&n.width>0&&n.height>0){try{ctx.drawImage(n,x,y,r.width,r.height);}catch(e){}}
    else if(n.tagName==="IMG"&&n.complete&&n.naturalWidth>0){try{ctx.drawImage(n,x,y,r.width,r.height);}catch(e){}}
    var bt=parseFloat(cs.borderTopWidth)||0,bb=parseFloat(cs.borderBottomWidth)||0;
    if(bt>0&&cs.borderTopStyle!=="none"){ctx.fillStyle=cs.borderTopColor;ctx.fillRect(x,y,r.width,bt);}
    if(bb>0&&cs.borderBottomStyle!=="none"){ctx.fillStyle=cs.borderBottomColor;ctx.fillRect(x,y+r.height-bb,r.width,bb);}
    if(shapeGeom)ctx.restore();
  }
  ctx.textBaseline="alphabetic";ctx.textAlign="left";
  var tw=document.createTreeWalker(scene,NodeFilter.SHOW_TEXT,{
    acceptNode:function(tn){
      var p=tn.parentElement;if(!p)return NodeFilter.FILTER_REJECT;
      if(p.closest("[data-glass-ignore],.lg-lens,script,style,svg,canvas"))return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  while((n=tw.nextNode())){
    var p=n.parentElement;if(!p)continue;
    var cs=getComputedStyle(p);
    if(cs.display==="none"||cs.visibility==="hidden"||parseFloat(cs.opacity)===0)continue;
    drawTextNode(ctx,n,cs,sr);
  }
}

var sampledLuma=1;
var lastSX=1e9,lastSY=1e9,lastW=0,lastH=0,lastBg="",avgCount=0,avgSum=0,darkBgFlag=null;

function updateAdaptiveForeground(cw,ch){
  var px=PAD*cw/(lastW+PAD*2),py=PAD*ch/(lastH+PAD*2);
  var sx0=Math.max(0,Math.floor(px+(cw-2*px)*0.2)),sx1=Math.min(cw-1,Math.ceil(px+(cw-2*px)*0.8));
  var sy0=Math.max(0,Math.floor(py+(ch-2*py)*0.25)),sy1=Math.min(ch-1,Math.ceil(py+(ch-2*py)*0.75));
  var sum=0,cnt=0;
  try{
    var px=cropCtx.getImageData(sx0,sy0,Math.max(1,sx1-sx0),Math.max(1,sy1-sy0)).data;
    var stepX=Math.max(1,Math.floor((sx1-sx0)/5)),stepY=Math.max(1,Math.floor((sy1-sy0)/3));
    var stride=Math.max(1,sx1-sx0);
    for(var yy=0;yy<sy1-sy0;yy+=stepY){
      for(var xx=0;xx<stride;xx+=stepX){
        var o=(yy*stride+xx)*4;
        sum+=(0.2126*px[o]+0.7152*px[o+1]+0.0722*px[o+2])/255;cnt++;
      }
    }
  }catch(e){return;}
  if(!cnt)return;
  var avg=sum/cnt;sampledLuma=avg;
  if(darkBgFlag===null){darkBgFlag=avg<0.46;}
  else if(!darkBgFlag&&avg<0.41){darkBgFlag=true;}
  else if(darkBgFlag&&avg>0.51){darkBgFlag=false;}
  dock.classList.toggle("is-dark-bg",!!darkBgFlag);
  dock.classList.toggle("is-light-bg",!darkBgFlag);
}

function drawQuad(prog,aLoc){
  gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc,2,gl.FLOAT,false,0,0);
  gl.drawArrays(gl.TRIANGLES,0,6);
}

function renderFrame(force){
  var t0=performance.now();
  var dr=dock.getBoundingClientRect();
  if(localScene){
    if(dock.parentElement!==scene)throw new Error('localScene lens must be a direct child of its root');
    var matrix=new DOMMatrix(getComputedStyle(dock).transform==='none'?undefined:getComputedStyle(dock).transform);
    dr={left:dock.offsetLeft+matrix.e,top:dock.offsetTop+matrix.f,width:dock.offsetWidth,height:dock.offsetHeight};
  }
  if(dr.width<4||dr.height<4)return false;
  var sr=localScene?{left:sceneMeta.left,top:sceneMeta.top}:scene.getBoundingClientRect();
  var sampleX=dr.left-sr.left-PAD,sampleY=dr.top-sr.top-PAD;
  if(!force&&Math.abs(sampleX-lastSX)<0.15&&Math.abs(sampleY-lastSY)<0.15&&Math.abs(dr.width-lastW)<0.2&&Math.abs(dr.height-lastH)<0.2&&sceneMeta.bg===lastBg)return false;
  lastSX=sampleX;lastSY=sampleY;lastW=dr.width;lastH=dr.height;lastBg=sceneMeta.bg;
  diag.sampleX=Math.round(sampleX*10)/10;diag.sampleY=Math.round(sampleY*10)/10;

  var r=shape==="circle"?Math.min(Math.max(window.devicePixelRatio||1,3),4):Math.min(window.devicePixelRatio||1,2);
  var pw=Math.max(2,Math.round(dr.width*r)),ph=Math.max(2,Math.round(dr.height*r));
  if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph;}
  diag.canvasW=pw;diag.canvasH=ph;diag.renderScale=r;
  if(shape==='continuous')uploadShapeField(dr.width,dr.height,r);
  else if(shape!=="circle")uploadLensMap(dr.width,dr.height,r);

  var cropWcss=dr.width+PAD*2,cropHcss=dr.height+PAD*2;
  var cw=Math.max(4,Math.round(cropWcss*r)),ch=Math.max(4,Math.round(cropHcss*r));
  if(cropCv.width!==cw||cropCv.height!==ch){cropCv.width=cw;cropCv.height=ch;}
  cropCtx.imageSmoothingEnabled=true;
  if("imageSmoothingQuality" in cropCtx)cropCtx.imageSmoothingQuality="high";
  cropCtx.fillStyle=sceneMeta.bg;cropCtx.fillRect(0,0,cw,ch);

  var sc=sceneMeta.scale;
  var srcX0=Math.max(0,sampleX),srcY0=Math.max(0,sampleY);
  var srcX1=Math.min(sceneMeta.w,sampleX+cropWcss),srcY1=Math.min(sceneMeta.h,sampleY+cropHcss);
  if(srcX1>srcX0&&srcY1>srcY0){
    var sx=srcX0*sc,sy=srcY0*sc,sw=(srcX1-srcX0)*sc,sh=(srcY1-srcY0)*sc;
    var dx=(srcX0-sampleX)*r,dy=(srcY0-sampleY)*r,dw=(srcX1-srcX0)*r,dh=(srcY1-srcY0)*r;
    cropCtx.drawImage(sceneCv,sx,sy,sw,sh,dx,dy,dw,dh);
  }
  updateAdaptiveForeground(cw,ch);
  var policyOptions=Object.assign({},options);
  if(policyOptions.curvature==null){var geom=window.IOSShapes&&IOSShapes.get(dock);policyOptions.curvature=geom?geom.radius/Math.min(dr.width,dr.height):shape==='circle'?1:Math.min(29,Math.min(dr.width,dr.height)/2)/Math.min(dr.width,dr.height);}
  var policy=highlightPolicy(dr.width,dr.height,sampledLuma,policyOptions);
  diag.highlight=policy;
  if(shape==='circle'){
    var rim=dock.querySelector('.lg-orb-rim');
    if(rim){
      rim.style.opacity=policy.gain;
      var rings=rim.querySelectorAll('circle');
      if(rings[2])rings[2].setAttribute('stroke-width',policy.width);
      if(options.highlight!=='legacy'){
        var stops=rim.querySelector('linearGradient').children;
        ['0%','14%','40%','70%','92%','100%'].forEach(function(v,i){stops[i].setAttribute('offset',v);});
        stops[2].style.stopOpacity='0.015';stops[3].style.stopOpacity='0.015';
      }
    }
  }

  gl.bindTexture(gl.TEXTURE_2D,sharpTex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  if(sharpW!==cw||sharpH!==ch){
    sharpW=cw;sharpH=ch;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cropCv);
    var bw=Math.max(4,Math.round(cw*0.5)),bh=Math.max(4,Math.round(ch*0.5));
    if(fboA){gl.deleteFramebuffer(fboA.fbo);gl.deleteTexture(fboA.tex);}
    if(fboB){gl.deleteFramebuffer(fboB.fbo);gl.deleteTexture(fboB.tex);}
    fboA=mkFbo(bw,bh);fboB=mkFbo(bw,bh);
  }else{
    gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,cropCv);
  }

  gl.disable(gl.BLEND);
  gl.useProgram(blurP);
  gl.uniform1i(blurU.tex,0);
  gl.activeTexture(gl.TEXTURE0);
  var bw=fboA.w,bh=fboA.h,step=switchCrystal?.45:options.sceneRoot?3.0:1.45;
  gl.viewport(0,0,bw,bh);

  gl.bindFramebuffer(gl.FRAMEBUFFER,fboA.fbo);
  gl.bindTexture(gl.TEXTURE_2D,sharpTex);
  gl.uniform1f(blurU.flipIn,1.0);gl.uniform2f(blurU.dir,step/bw,0);
  drawQuad(blurP,blurU.a);

  gl.bindFramebuffer(gl.FRAMEBUFFER,fboB.fbo);
  gl.bindTexture(gl.TEXTURE_2D,fboA.tex);
  gl.uniform1f(blurU.flipIn,0.0);gl.uniform2f(blurU.dir,0,step/bh);
  drawQuad(blurP,blurU.a);

  gl.bindFramebuffer(gl.FRAMEBUFFER,fboA.fbo);
  gl.bindTexture(gl.TEXTURE_2D,fboB.tex);
  gl.uniform2f(blurU.dir,step/bw,0);
  drawQuad(blurP,blurU.a);

  gl.bindFramebuffer(gl.FRAMEBUFFER,fboB.fbo);
  gl.bindTexture(gl.TEXTURE_2D,fboA.tex);
  gl.uniform2f(blurU.dir,0,step/bh);
  drawQuad(blurP,blurU.a);

  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,pw,ph);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(refractP);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sharpTex);gl.uniform1i(refU.sharp,0);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fboB.tex);gl.uniform1i(refU.blur,1);
  if(refU.sdf){gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,sdfTex);gl.uniform1i(refU.sdf,3);}
  if(refU.map){gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,mapTex);gl.uniform1i(refU.map,2);}
  gl.uniform2f(refU.pSize,dr.width,dr.height);
  gl.uniform2f(refU.cSize,cropWcss,cropHcss);
  gl.uniform1f(refU.pad,PAD);
  if(refU.track)gl.uniform4f(refU.track,-dr.left,-dr.top,scene.clientWidth,scene.clientHeight);
  gl.uniform1f(refU.refPx,switchCrystal?7.5:shape==="circle"?10.5:16.5);
  gl.uniform1f(refU.chroma,switchCrystal?0.012:0.020);
  gl.uniform1f(refU.specGain,policy.gain);gl.uniform1f(refU.specTightness,policy.tightness);
  gl.uniform1f(refU.dark,sceneMeta.dark);
  if(refU.pxScale)gl.uniform1f(refU.pxScale,pw/Math.max(1,dr.width));
  drawQuad(refractP,refU.a);

  if(window.IOSGlassReadability)IOSGlassReadability.update(dock,gl,diag);
  var dt=performance.now()-t0;
  diag.frameCount++;diag.lastFrameMs=Math.round(dt*100)/100;
  if(diag.frameCount>1){avgCount++;avgSum+=dt;if(avgCount>30){avgSum=dt;avgCount=1;}diag.avgFrameMs=Math.round((avgSum/avgCount)*100)/100;}
  else{diag.avgFrameMs=diag.lastFrameMs;}
  dock.setAttribute("data-lg-frames",String(diag.frameCount));
  if(window.__LG_ONFRAME)window.__LG_ONFRAME(diag);
  return true;
}

var settleLeft=0,rafId=0,forceNext=false,disposed=false;
function tick(){
  rafId=0;if(disposed)return;
  var drew=renderFrame(forceNext);forceNext=false;
  if(drew)settleLeft=Math.max(settleLeft,18);
  else if(settleLeft>0)settleLeft--;
  if(settleLeft>0)rafId=requestAnimationFrame(tick);
}
function nudge(frames,force){
  if(force)forceNext=true;
  settleLeft=Math.max(settleLeft,frames||24);
  if(!rafId)rafId=requestAnimationFrame(tick);
}
function rebuild(){
  if(disposed)return;try{rasterizeScene();nudge(6,true);}catch(e){diag.error=String(e);}
}
if(!localScene&&!options.sceneRoot)(window.__GLASS_BUILDERS ||= []).push(rebuild);
window.__LG_REBUILD=function(){(window.__GLASS_BUILDERS||[]).forEach(function(fn){fn();});};

if(className)root.classList.add(className);
dock.classList.add("is-lg-ready");
diag.mode="webgl";
dock.setAttribute("data-lg-mode",diag.mode);
rebuild();

if(localScene||options.sceneRoot){
  // Switch updates invalidate only this tiny DOM-derived scene. No page
  // builders, page MutationObserver, or global texture allocation per drag.
  var localDockObserver=new ResizeObserver(function(){nudge(4,true);});localDockObserver.observe(dock);
  var shapeChanged=function(){nudge(4,true);};dock.addEventListener('ios-shapechange',shapeChanged);
  var scopedObserver=null,scopedResize=null;
  var scopedScroll=function(){rebuild();};
  if(options.sceneRoot){
    scopedObserver=new MutationObserver(function(records){if(records.some(function(r){return !dock.contains(r.target)&&r.target!==dock;}))rebuild();});
    scopedObserver.observe(scene,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','hidden']});
    scopedResize=new ResizeObserver(rebuild);scopedResize.observe(scene);
    document.addEventListener('scroll',scopedScroll,{capture:true,passive:true});
    scopedObserver.observe(root,{attributes:true,attributeFilter:['data-theme']});
  }
  return {invalidate:rebuild,diagnostic:diag,destroy:function(){
    disposed=true;if(rafId)cancelAnimationFrame(rafId);localDockObserver.disconnect();
    dock.removeEventListener('ios-shapechange',shapeChanged);scopedObserver?.disconnect();scopedResize?.disconnect();if(options.sceneRoot)document.removeEventListener('scroll',scopedScroll,true);
    [sharpTex,mapTex,sdfTex].forEach(function(t){gl.deleteTexture(t);});
    [fboA,fboB].forEach(function(f){if(f){gl.deleteTexture(f.tex);gl.deleteFramebuffer(f.fbo);}});
    gl.deleteBuffer(quadBuf);gl.deleteProgram(blurP);gl.deleteProgram(refractP);
    sceneCv.width=sceneCv.height=cropCv.width=cropCv.height=1;
    dock.classList.remove('is-lg-ready');if(options.sceneRoot)gl.getExtension('WEBGL_lose_context')?.loseContext();
  }};
}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(rebuild);
window.addEventListener("load",rebuild,{passive:true});
["scroll","touchstart","touchmove","touchend","wheel","resize"].forEach(function(ev){
  window.addEventListener(ev,function(){nudge(30,false);},{passive:true});
});
document.addEventListener("scroll",function(ev){
  // A nested scroller moves content without moving the scene rectangle. Refresh its texture.
  if(ev.target!==document&&scene.contains(ev.target))rebuild();
  else nudge(30,false);
},{capture:true,passive:true});
if(window.visualViewport){
  window.visualViewport.addEventListener("scroll",function(){nudge(30,false);},{passive:true});
  window.visualViewport.addEventListener("resize",rebuild,{passive:true});
}
var schemeMQ=window.matchMedia?window.matchMedia("(prefers-color-scheme: dark)"):null;
if(schemeMQ&&schemeMQ.addEventListener)schemeMQ.addEventListener("change",rebuild);
var rzTimer=0;
if(typeof ResizeObserver==="function"){
  new ResizeObserver(function(){clearTimeout(rzTimer);rzTimer=setTimeout(rebuild,80);}).observe(scene);
  new ResizeObserver(function(){nudge(4,true);}).observe(dock);
  dock.addEventListener('ios-shapechange',function(){nudge(4,true);});
}
if(typeof MutationObserver==="function"){
  var moTimer=0;
  new MutationObserver(function(){clearTimeout(moTimer);moTimer=setTimeout(rebuild,100);})
    .observe(scene,{childList:true,subtree:true,characterData:true});
}
}

window.IOSLiquidGlass={
  mount:initIOSLiquidGlass,
  createLocalScene:function(root,layers){
    if(!root||!layers||layers.some(function(el){return el.parentElement!==root;}))throw new Error('Local layers must be direct root children in paint order');
    return {root:root,layers:layers.slice()};
  },
  rebuild:function(){window.__LG_REBUILD?.();},
  createOrbRimSVG:createOrbRimSVG,
  highlightPolicy:highlightPolicy
};

})();
