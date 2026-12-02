// Usage: node tests/switch-application-runner.mjs --space <existing-ego-space>
// [--base http://127.0.0.1:8763] [--original] [--record] [--ffmpeg /path/to/ffmpeg]
// Without --base, owns a localhost server on 8764. Requires ego-browser CLI;
// the production assets remain zero-dependency. Read ego-browser skill first.
// --space reuses caller-owned TaskSpace; caller finishes it after inspection.
import {spawn,spawnSync} from 'node:child_process';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import{fileURLToPath}from'node:url';
const args=process.argv.slice(2),value=k=>args.includes(k)?args[args.indexOf(k)+1]:undefined;
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const space=Number(value('--space'));if(!space)throw new Error('Supply the current task space with --space');
const base=value('--base')||'http://127.0.0.1:8764';let server;
const frames=fs.mkdtempSync(path.join(os.tmpdir(),'ios-switch-record-'));
try{
 if(!value('--base')){server=spawn('python3',['-m','http.server','8764','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});for(let i=0;i<40;i++){try{if((await fetch(base+'/tests/switch-application.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}}
 const code=`const task=await taskSpace(${space});const p=task.page('p1');const fs=await import('node:fs/promises');const root=${JSON.stringify(root)},base=${JSON.stringify(base)};
 await p.cdp('Network.enable');await p.cdp('Network.setCacheDisabled',{cacheDisabled:true});
 const {verifyApplication}=await import('file://'+root+'/tests/switch-application-check.mjs');
 const checks=await verifyApplication(p,base,async(name,p)=>{if(name.includes('-touch-'))await p.screenshot({path:root+'/tests/evidence/application-'+name+'.png'})});
 const report={generatedAt:new Date().toISOString(),browser:'Ego Chromium / CDP mouse + touch emulation (not physical iPhone)',checks,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).length};
 ${args.includes('--original')?`report.original={};for(const [key,file,fn]of[['press','press-feedback-check.mjs','verify'],['lists','list-groups-check.mjs','verifyListGroups'],['browser','browser-check.mjs','verify']]){const m=await import('file://'+root+'/tests/'+file);const r=await m[fn](p,base);const checks=Array.isArray(r)?r:r.results;report.original[key]={passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).length,checks};console.log(key,report.original[key].passed,report.original[key].failed);}`:''}
 await fs.writeFile(root+'/tests/evidence/switch-application-results.json',JSON.stringify(report,null,2));console.log({passed:report.passed,failed:checks.filter(c=>!c.pass)});
 ${args.includes('--record')?`const {recordApplication}=await import('file://'+root+'/tests/switch-application-record.mjs');const recording=await recordApplication(p,base,${JSON.stringify(frames)});await fs.writeFile(root+'/tests/evidence/switch-application-recording.json',JSON.stringify(recording,null,2));console.log({recordingFrames:recording.frames,duration:recording.duration});`:''}`;
 const test=spawn('ego-browser',['nodejs'],{stdio:['pipe','inherit','inherit']});test.stdin.end(code);const exit=await new Promise(r=>test.on('exit',r));if(exit)throw new Error('Browser verification process failed: '+exit);
 if(args.includes('--record')){const exe=value('--ffmpeg')||'ffmpeg';const result=spawnSync(exe,['-y','-f','concat','-safe','0','-i',path.join(frames,'frames.ffconcat'),'-fps_mode','vfr','-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2','-c:v','libx264','-pix_fmt','yuv420p','-crf','20','-movflags','+faststart',path.join(root,'tests/evidence/switch-application-sequence.mp4')],{encoding:'utf8'});if(result.status!==0)throw new Error('Recording conversion failed: '+result.stderr);}
 const report=JSON.parse(fs.readFileSync(path.join(root,'tests/evidence/switch-application-results.json')));if(report.failed||Object.values(report.original||{}).some(r=>r.failed))process.exitCode=1;
}finally{server?.kill();fs.rmSync(frames,{recursive:true,force:true})}
