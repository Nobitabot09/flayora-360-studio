(()=>{'use strict';
if(!('IntersectionObserver'in window))return;
const media=matchMedia('(prefers-reduced-motion: reduce)');
const watched=new WeakSet(),pending=new Set();
const groups=['#filmGrid','#collectionGrid','#bundleGrid','#grid','#recentGrid','.steps','#businessArt','.request-features','.faq-layout > div','#products','#related'];
const singles=['.signature-strip','#story .chapter','#story .story-art','#story .story-copy','#atelier .chapter','#atelier .atelier-copy','#atelier .atelier-art','#films .chapter','#films .section-head','#collections .chapter','#collections .section-head','#giftEdit .chapter','#giftEdit .section-head','#catalog .cataloghead','#catalog .filters','#catalog .catalog-tools','#recentSection .chapter','#process .chapter','#process .section-head','#business .business-copy','#faq .chapter','#faq .faq-layout > h2','#request .chapter','#request .request-split > div:first-child','.studio-note > *','.signature-footer > div','.editorial > div','.detail > div','.intro > div','#collection > .eyebrow','#collection > h2','#collection > .filters','#collection > .toolbar','#relatedSection > .eyebrow','#relatedSection > h2'];
const paused=()=>media.matches||document.body.classList.contains('motion-paused');
function show(el,instant=false){if(!pending.has(el))return;pending.delete(el);observer.unobserve(el);el.classList.remove('reveal-ready');if(instant){el.classList.remove('scroll-reveal','reveal-card');return}el.classList.add('reveal-shown');setTimeout(()=>el.classList.remove('scroll-reveal','reveal-shown','reveal-card'),1250)}
const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting||e.boundingClientRect.bottom<0)show(e.target,paused());},{rootMargin:'0px 0px 8% 0px',threshold:0});
function register(el,index=0,card=false){if(watched.has(el)||el.closest('dialog,[hidden],#hero')||el.closest('.scroll-reveal'))return;const r=el.getBoundingClientRect();if(!r.width||!r.height)return;watched.add(el);if(paused()||r.top<innerHeight*.88)return;el.style.setProperty('--reveal-delay',Math.min(index,3)*35+'ms');el.classList.add('scroll-reveal','reveal-ready');if(card)el.classList.add('reveal-card');pending.add(el);observer.observe(el)}
function scan(){for(const sel of singles)document.querySelectorAll(sel).forEach((el,i)=>register(el,i%2));for(const sel of groups)document.querySelectorAll(sel).forEach(g=>{let cols=1;const col=getComputedStyle(g).gridTemplateColumns;if(col&&col!=='none')cols=Math.max(1,col.split(' ').length);Array.from(g.children).forEach((el,i)=>register(el,i%Math.min(cols,4),true))})}
let frame=0;function queue(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;for(const el of pending)if(!el.isConnected){pending.delete(el);observer.unobserve(el)}scan()})}
function release(){if(paused())for(const el of [...pending])show(el,true)}
document.addEventListener('focusin',e=>{const el=e.target.closest('.reveal-ready');if(el)show(el,true)});
document.addEventListener('click',e=>{if(e.target.closest('.motion-toggle'))requestAnimationFrame(release)});
if(media.addEventListener)media.addEventListener('change',release);
window.addEventListener('hashchange',()=>{let id=location.hash.slice(1);try{id=decodeURIComponent(id)}catch{}const target=document.getElementById(id);if(target)for(const el of [...pending])if(target.contains(el)||el.contains(target))show(el,true)});
window.addEventListener('pageshow',queue);window.addEventListener('resize',queue,{passive:true});
const mutation=new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('#hero,dialog')&&(r.type==='childList'&&[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1)||r.attributeName==='hidden')))queue()});
mutation.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});scan();
})();