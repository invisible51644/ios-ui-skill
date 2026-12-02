/* Independent grouped-list fixture; no Liquid Glass or color-system changes. */
(function(){
  const names={
    'single-group':['设备与保修'],
    'double-group':['语言与地区','日期与时间'],
    'triple-group':['设备信息','软件更新','存储空间'],
    'six-group':['隔空投送','接力与连续互通','画中画','屏幕捕捉','车载连接','近场通信'],
    'dynamic-group':['动态条目 1']
  };
  function row(label){
    const el=document.createElement('button');el.type='button';el.className='ios-row';el.dataset.demoLabel=label;
    const text=document.createElement('span');text.className='list-label';text.textContent=label;el.append(text);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 9 14');svg.setAttribute('class','ios-chevron');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d','m2 2 5 5-5 5');svg.append(path);el.append(svg);return el;
  }
  Object.entries(names).forEach(([id,labels])=>labels.forEach(label=>document.getElementById(id).append(row(label))));
  const controllers=IOSShapes.bindListGroups(document.querySelector('main'));
  IOSShapes.bindCards(document.querySelector('main'));
  window.listGroupControllers=Object.fromEntries(Object.keys(names).map((id,i)=>[id,controllers[i]]));
  const dynamic=document.querySelector('#dynamic-group');let serial=1;
  function report(){
    document.querySelector('#dynamic-count').textContent=dynamic.dataset.iosListCount+' 个可见条目';
    document.querySelector('#remove-item').disabled=!dynamic.children.length;
    document.querySelector('#hide-item').disabled=!dynamic.children.length;
    document.querySelector('#wrap-item').disabled=!dynamic.children.length;
    const first=dynamic.firstElementChild,hidden=!!first?.hidden;
    document.querySelector('#hide-item').textContent=hidden?'显示首项':'隐藏首项';
    document.querySelector('#hide-item').setAttribute('aria-pressed',String(hidden));
    document.querySelector('#wrap-item').setAttribute('aria-pressed',String(first?.dataset.demoLong==='true'));
  }
  dynamic.addEventListener('ios-shapechange',report);
  new MutationObserver(report).observe(dynamic,{attributes:true,attributeFilter:['data-ios-list-count']});
  document.querySelector('#add-item').onclick=()=>{dynamic.append(row('动态条目 '+(++serial)));report();};
  document.querySelector('#remove-item').onclick=()=>{dynamic.lastElementChild?.remove();report();};
  document.querySelector('#hide-item').onclick=e=>{const first=dynamic.firstElementChild;if(!first)return;first.hidden=!first.hidden;e.currentTarget.setAttribute('aria-pressed',String(first.hidden));e.currentTarget.textContent=first.hidden?'显示首项':'隐藏首项';};
  document.querySelector('#wrap-item').onclick=e=>{
    const first=dynamic.firstElementChild,label=first?.querySelector('.list-label');if(!label)return;
    const long=first.dataset.demoLong!=='true';first.dataset.demoLong=String(long);e.currentTarget.setAttribute('aria-pressed',String(long));
    label.textContent=long?'此条目包含一段较长的设置说明，用于检查窄屏换行和动态字体下的真实容器高度，确保首尾文字保持完整可读。'.repeat(2):first.dataset.demoLabel;
  };
  document.querySelector('#font-size').onclick=e=>{const large=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',String(large));document.documentElement.style.fontSize=large?'32px':'16px';};
  window.listTestSnapshot=()=>Object.keys(names).map(id=>{const el=document.getElementById(id),c=listGroupControllers[id];return{id,width:el.offsetWidth,height:el.offsetHeight,count:c.count,state:c.state,kind:c.geometry?.kind,radius:c.geometry?.radius,power:c.geometry?.power};});
  report();
})();
