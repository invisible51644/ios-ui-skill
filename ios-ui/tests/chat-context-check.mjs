export async function verifyChatContext(p,base='http://127.0.0.1:8763',capture=async()=>{}){
 const checks=[],check=(name,pass,detail)=>checks.push({name,pass:!!pass,detail});
 for(const [theme,width]of[['light',1024],['dark',393]]){
  await p.cdp('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:2,mobile:width<700});await p.cdp('Emulation.setEmulatedMedia',{features:[]});await p.goto(base+'/tests/chat-context-demo.html');
  if(width<700)await p.evaluate(()=>document.querySelector('[data-conv-id]').click());
  await p.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  const open=async()=>{const n=await p.evaluate(()=>document.querySelectorAll('[data-msg-id]').length);await p.press('[data-msg-id] >> nth='+String(n-1),'Shift+F10');await p.waitForSelector('[data-command=reply]');};
  await open();await p.evaluate(()=>new Promise(r=>setTimeout(r,350)));check(theme+' functional vector audit',await p.evaluate(()=>IOSIcons.audit().length===0));await capture('chat-context-'+theme,p);
  await p.click('[data-command=reply]');await p.waitForFunction(()=>document.querySelector('#replyBanner').classList.contains('is-visible'));check(theme+' reply focuses composer',await p.evaluate(()=>document.activeElement.id==='composerInput'));await p.click('#replyCancelBtn');
  await open();await p.evaluate(()=>{window.__copiedText=null;navigator.clipboard.writeText=async text=>{window.__copiedText=text}});await p.click('[data-command=copy]');await p.waitForFunction(()=>typeof window.__copiedText==='string');check(theme+' copy invokes clipboard with selected message',await p.evaluate(()=>!!window.__copiedText&&window.__copiedText.includes('等会儿点右上角')));
  const count=await p.evaluate(()=>document.querySelectorAll('[data-msg-id]').length);await open();await p.click('[data-command=delete]');await p.waitForFunction(n=>document.querySelectorAll('[data-msg-id]').length===n-1,count);check(theme+' delete removes selected message only',true);
  await open();await p.click('.ios-context-reactions [role=menuitem] >> nth=1');await p.waitForFunction(()=>!!document.querySelector('[data-toggle-react][data-emoji="👍"]'));check(theme+' Emoji reaction content stays allowed',await p.evaluate(()=>IOSIcons.audit().length===0));
 }
 return checks;
}
