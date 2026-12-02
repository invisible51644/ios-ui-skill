/* iOS UI v3.2.0 — functional vector icons. Zero runtime dependencies.
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT). All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

*/
(function(global){
"use strict";
const paths={"reply": "\n  <polyline points=\"9 17 4 12 9 7\" />\n  <path d=\"M20 18v-2a4 4 0 0 0-4-4H4\" />\n", "copy": "\n  <rect width=\"14\" height=\"14\" x=\"8\" y=\"8\" rx=\"2\" ry=\"2\" />\n  <path d=\"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2\" />\n", "delete": "\n  <path d=\"M3 6h18\" />\n  <path d=\"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6\" />\n  <path d=\"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2\" />\n  <line x1=\"10\" x2=\"10\" y1=\"11\" y2=\"17\" />\n  <line x1=\"14\" x2=\"14\" y1=\"11\" y2=\"17\" />\n", "forward": "\n  <polyline points=\"15 17 20 12 15 7\" />\n  <path d=\"M4 18v-2a4 4 0 0 1 4-4h12\" />\n", "more": "\n  <circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"19\" cy=\"12\" r=\"1\" />\n  <circle cx=\"5\" cy=\"12\" r=\"1\" />\n", "close": "\n  <path d=\"M18 6 6 18\" />\n  <path d=\"m6 6 12 12\" />\n", "check": "\n  <path d=\"M20 6 9 17l-5-5\" />\n", "search": "\n  <circle cx=\"11\" cy=\"11\" r=\"8\" />\n  <path d=\"m21 21-4.3-4.3\" />\n", "quote": "\n  <path d=\"M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z\" />\n  <path d=\"M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z\" />\n", "phone": "\n  <path d=\"M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z\" />\n", "video": "\n  <path d=\"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5\" />\n  <rect x=\"2\" y=\"6\" width=\"14\" height=\"12\" rx=\"2\" />\n", "attachment": "\n  <path d=\"M13.234 20.252 21 12.3\" />\n  <path d=\"m16 6-8.414 8.586a2 2 0 0 0 0 2.828 2 2 0 0 0 2.828 0l8.414-8.586a4 4 0 0 0 0-5.656 4 4 0 0 0-5.656 0l-8.415 8.585a6 6 0 1 0 8.486 8.486\" />\n", "smile": "\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M8 14s1.5 2 4 2 4-2 4-2\" />\n  <line x1=\"9\" x2=\"9.01\" y1=\"9\" y2=\"9\" />\n  <line x1=\"15\" x2=\"15.01\" y1=\"9\" y2=\"9\" />\n", "play": "\n  <polygon points=\"6 3 20 12 6 21 6 3\" />\n", "pause": "\n  <rect x=\"14\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\" />\n  <rect x=\"6\" y=\"4\" width=\"4\" height=\"16\" rx=\"1\" />\n", "moon": "\n  <path d=\"M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z\" />\n", "sun": "\n  <circle cx=\"12\" cy=\"12\" r=\"4\" />\n  <path d=\"M12 2v2\" />\n  <path d=\"M12 20v2\" />\n  <path d=\"m4.93 4.93 1.41 1.41\" />\n  <path d=\"m17.66 17.66 1.41 1.41\" />\n  <path d=\"M2 12h2\" />\n  <path d=\"M20 12h2\" />\n  <path d=\"m6.34 17.66-1.41 1.41\" />\n  <path d=\"m19.07 4.93-1.41 1.41\" />\n", "back": "\n  <path d=\"m15 18-6-6 6-6\" />\n", "chevron-right": "\n  <path d=\"m9 18 6-6-6-6\" />\n", "plus": "\n  <path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />\n", "compose": "\n  <path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\" />\n  <path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\" />\n", "location": "\n  <path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" />\n  <circle cx=\"12\" cy=\"10\" r=\"3\" />\n", "send": "\n  <path d=\"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z\" />\n  <path d=\"m21.854 2.147-10.94 10.939\" />\n", "download": "\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />\n  <polyline points=\"7 10 12 15 17 10\" />\n  <line x1=\"12\" x2=\"12\" y1=\"15\" y2=\"3\" />\n", "star": "\n  <path d=\"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z\" />\n", "info": "\n  <circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 16v-4\" />\n  <path d=\"M12 8h.01\" />\n"};

function svg(name,options={}){
 if(!Object.hasOwn(paths,name))throw new Error('Unknown functional icon: '+name+'. Supply a vetted SVG; never substitute Emoji or text symbols.');
 const size=Number(options.size)||22;
 return '<svg xmlns="http://www.w3.org/2000/svg" data-ios-vector="'+name+'" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+paths[name]+'</svg>';
}
function create(name,options={}){const t=document.createElement('template');t.innerHTML=svg(name,options);const el=t.content.firstElementChild;if(options.label){el.removeAttribute('aria-hidden');el.setAttribute('role','img');el.setAttribute('aria-label',options.label)}return el}
function register(name,markup){
 if(!/^[a-z][a-z0-9-]*$/.test(name))throw new Error('Invalid icon name');
 const doc=new DOMParser().parseFromString(markup,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||root.getAttribute('viewBox')!=='0 0 24 24')throw new Error('Use an SVG with a 24 × 24 viewBox');
 for(const n of [root,...root.querySelectorAll('*')]){if(!['svg','path','g','rect','circle','ellipse','line','polyline','polygon'].includes(n.localName))throw new Error('Unsupported vector element');for(const a of n.attributes)if(/^on|href|style/i.test(a.name))throw new Error('Unsupported SVG attribute');}
 if(root.textContent.trim())throw new Error('Functional icons cannot contain text symbols');paths[name]=root.innerHTML;
}
function elements(root,selector){return [...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)]}
function render(root=document){elements(root,'[data-ios-icon]').forEach(el=>el.replaceChildren(create(el.dataset.iosIcon)))}
function audit(root=document){const symbolButtons=elements(root,'button,[role=button]').filter(el=>!el.querySelector('svg')&&!el.closest('[data-ios-content="emoji"]')&&!el.matches('[data-react],[data-emoji],[data-toggle-react]')&&/^[\p{Symbol}\p{Punctuation}\p{Mark}\p{Format}\s0-9]+$/u.test(el.textContent.trim())&&/[\p{Symbol}\p{Punctuation}]/u.test(el.textContent)&&el.textContent.trim()).map(el=>({element:el.id||el.getAttribute('aria-label'),reason:'Symbol/Emoji used as a functional button icon'}));return symbolButtons.concat( elements(root,'[data-ios-icon],[data-ui-icon],.ios-context-item__icon').filter(el=>!el.closest('[data-ios-content="emoji"]')).flatMap(el=>{
 const errors=[];if(el.textContent.trim())errors.push('Functional icon slot contains text/Emoji');if(!el.querySelector('svg')&&!el.matches('svg'))errors.push('Functional icon slot lacks a vector');return errors.map(reason=>({element:el.id||el.dataset.iosIcon||el.className,reason}));}))}
global.IOSIcons={svg,create,register,render,audit,names:()=>Object.keys(paths)};
})(window);
