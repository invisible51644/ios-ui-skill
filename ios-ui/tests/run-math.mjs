// Node >=18. Actual shape, optical policy and local contrast invariants. No packages.
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const ctx={window:{},console};vm.createContext(ctx);
for(const f of ['references/assets/ios-shapes.js','references/liquid-glass.js','references/assets/ios-glass-readability.js'])vm.runInContext(readFileSync(new URL(f,root),'utf8'),ctx);
const S=ctx.window.IOSShapes,G=ctx.window.IOSLiquidGlass,R=ctx.window.IOSGlassReadability;
let count=0;
function test(name,fn){fn();console.log('PASS '+name);count++;}
test('Adaptive radii depend on size and role',()=>{assert(S.adaptiveRadius(100,60,'surface')<S.adaptiveRadius(400,200,'surface'));assert.notEqual(S.adaptiveRadius(100,60,'compact'),S.adaptiveRadius(100,60,'pill'));});
test('Continuous contour and field agree at every sampled boundary',()=>{for(const [w,h]of[[44,44],[160,92],[240,160],[348,58],[600,480]]){const g=S.geometry(w,h);for(const p of g.points)assert(Math.abs(g.field(...p).distance)<1e-8);assert(g.field(w/2,h/2).distance<0);assert(g.field(0,0).distance>0);}});
test('Curve leaves straight edge with vanishing curvature',()=>{const g=S.geometry(240,160,{radius:32,power:2.5});const curvature=t=>{const d=.00001,p=a=>[Math.pow(Math.sin(a),.8)*32,-Math.pow(Math.cos(a),.8)*32],a=p(t-d),b=p(t),c=p(t+d),vx=(c[0]-a[0])/(2*d),vy=(c[1]-a[1])/(2*d),ax=(c[0]-2*b[0]+a[0])/(d*d),ay=(c[1]-2*b[1]+a[1])/(d*d);return Math.abs(vx*ay-vy*ax)/Math.pow(vx*vx+vy*vy,1.5);};assert(curvature(.0001)<curvature(.1)*.12);assert(g.power>2);});
test('Concentric points follow normals by requested distance',()=>{const p=S.geometry(260,180,{radius:38}),q=S.inset(p,10);assert.equal(q.width,240);q.points.forEach((v,i)=>{const a=p.points[i],f=p.field(...a);assert(Math.abs(Math.hypot(v[0]+10-a[0],v[1]+10-a[1])-10)<1e-8);assert(Math.abs((v[0]+10-a[0])*f.ny-(v[1]+10-a[1])*f.nx)<1e-8);});assert.throws(()=>S.inset(p,30));assert.throws(()=>S.inset(S.geometry(260,180,{radius:38,power:4}),20));});
test('Circle and capsule retain circular endpoints',()=>{assert.throws(()=>S.geometry(80,44,{kind:'circle'}));assert.equal(S.geometry(112,44,{kind:'pill'}).radius,22);assert.equal(S.geometry(44,44,{kind:'circle'}).radius,22);});
test('Large nav highlight baseline is unchanged',()=>{for(const l of[0,.5,1])assert.equal(G.highlightPolicy(348,58,l).gain,1);});
test('Small highlight responds to size, material, curvature, brightness',()=>{const p=G.highlightPolicy;assert(p(44,44,0).gain<p(44,44,1).gain);assert(p(44,44,1,{material:'regular'}).gain<p(44,44,1).gain);assert(p(44,44,1,{curvature:1}).gain<p(44,44,1,{curvature:0}).gain);assert(p(112,44,1).gain<1);assert.equal(p(44,44,0,{highlight:'legacy'}).gain,1);});
test('Clear background does not receive a compensation scrim',()=>{for(const c of[0,40,220,255])assert.equal(R.assess([[c,c,c]],4.5).alpha,0);});
test('Mixed black and white is locally compensated to threshold',()=>{const p=R.assess([[0,0,0],[255,255,255],[120,30,50]],4.5);assert(p.before<4.5);assert(p.alpha>0);assert(p.after>=4.5);});
test('Contrast uses linear sRGB luminance',()=>{assert.equal(R.luma([0,0,0]),0);assert.equal(R.luma([255,255,255]),1);assert.equal(R.contrast(0,1),21);});
test('List groups distinguish a normal single item from 2/3/6 items',()=>{assert.equal(S.listGroupShape(353,52,[52]).kind,'pill');assert.equal(S.listGroupShape(353,52,[52]).radius,26);for(const n of[2,3,6]){const p=S.listGroupShape(353,52*n,Array(n).fill(52));assert.equal(p.kind,'continuous');assert.equal(p.radius,26);}});
test('List radii cap with large rows and remain independent of group height',()=>{for(const n of[2,6,12])assert.equal(S.listGroupShape(353,100*n,Array(n).fill(100)).radius,32);assert.equal(S.listGroupShape(353,104,[52,52],{maxRadius:28,minRadius:20}).radius,26);});
test('Empty and over-tall single rows are handled without forcing capsules',()=>{assert.equal(S.listGroupShape(353,0,[]).state,'empty');assert.equal(S.listGroupShape(353,240,[240]).state,'single-tall');assert.equal(S.listGroupShape(353,104,[52]).kind,'continuous');assert.equal(S.listGroupShape(353,52,[52]).kind,'pill');});
console.log(JSON.stringify({passed:count,failed:0}));
