// node tests/context-menu-runner.mjs --space <current-ego-space> [--full]
// [--base http://127.0.0.1:8763]. Read ego-browser skill before UI control.
// The caller owns/finishes the supplied TaskSpace after inspecting evidence.
import {spawn} from 'node:child_process';import path from'node:path';import{fileURLToPath}from'node:url';
const args=process.argv.slice(2),arg=k=>args.includes(k)?args[args.indexOf(k)+1]:null;
const space=Number(arg('--space'));if(!space)throw new Error('Supply the current TaskSpace ID using --space');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),base=arg('--base')||'http://127.0.0.1:8764';let server;
try{
 if(!arg('--base')){server=spawn('python3',['-m','http.server','8764','--bind','127.0.0.1'],{cwd:root,stdio:'ignore'});for(let i=0;i<40;i++){try{if((await fetch(base+'/tests/context-menu.html')).ok)break}catch{}await new Promise(r=>setTimeout(r,100))}}
 const sections=[['context','context-menu-check.mjs','verifyContextMenu'],['chat','chat-context-check.mjs','verifyChatContext']];if(args.includes('--full'))sections.push(['press','press-feedback-check.mjs','verify'],['lists','list-groups-check.mjs','verifyListGroups'],['optics','browser-check.mjs','verify'],['switchApplications','switch-application-check.mjs','verifyApplication']);
 const code=`const task=await taskSpace(${space}),p=task.page('p1'),fs=await import('node:fs/promises');await p.cdp('Network.enable');await p.cdp('Network.setCacheDisabled',{cacheDisabled:true});const root=${JSON.stringify(root)},base=${JSON.stringify(base)},report={generatedAt:new Date().toISOString(),browser:'Ego Chromium; CDP desktop/touch emulation',sections:{}};for(const[key,file,method]of ${JSON.stringify(sections)}){const m=await import('file://'+root+'/tests/'+file),r=await m[method](p,base,async(name,p)=>{if(name.startsWith('menu-')&&name.includes('-393-')||name.startsWith('chat-context-'))await p.screenshot({path:root+'/tests/evidence/'+name+'.png'})});const checks=Array.isArray(r)?r:r.results;report.sections[key]={passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).length,checks};await fs.writeFile(root+'/tests/evidence/context-menu-regression.json',JSON.stringify(report,null,2));console.log(key,report.sections[key].passed,report.sections[key].failed);if(report.sections[key].failed)throw new Error('Regression failure: '+key)}`;
 const child=spawn('ego-browser',['nodejs'],{stdio:['pipe','inherit','inherit']});child.stdin.end(code);const exit=await new Promise(r=>child.on('exit',r));if(exit)process.exitCode=exit;
}finally{server?.kill()}
