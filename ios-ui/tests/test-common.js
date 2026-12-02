/* Test-only controls; not a product header/template. */
const params=new URLSearchParams(location.search);
if(params.get('theme'))document.documentElement.dataset.theme=params.get('theme');
document.querySelector('[data-test-theme]')?.addEventListener('click',()=>{
 document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
 window.IOSLiquidGlass?.rebuild();
});
window.testResults=[];
window.check=(name,condition,detail)=>{testResults.push({name,pass:!!condition,detail});const out=document.querySelector('.test-result');if(out)out.textContent=JSON.stringify(testResults,null,2);};
