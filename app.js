const LS=k=>JSON.parse(localStorage.getItem(k)||'null'),SV=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const SEED=[['Synthroid','100 mcg',1],['Vyvanse','20 mg',1],['Creatine','5 g',1],['Fish oil','4 g',1],['Vitamin K2 + D3','1 capsule',1],['B2 riboflavin','100 mg',1],['B-complex (Organika)','1 capsule',1],['Saw palmetto','1600 mg',1],['Plant sterol','500 mg',1],['L-citrulline','2 g',1],['Oat yogurt with walnuts + dark chocolate','',1],['Salmon or cod with veg','',1],['Mixed nuts','',1],['Fennel tea','',1],['Soy milk in tea','',1],['Electrolytes (Re-Lyte)','',0],['Protein shake','30 g',0],['Magnesium L-threonate','50 mg',0],['Chili','',0],['Curry','',0],['Keto pasta','',0],['Steak and salad','',0],['Belly Comfort tea','',0],['Ginger Aid tea','',0],['Beer','1 drink',0],['Scotch','1 drink',0],['Gin and tonic','1 drink',0]];
let items=LS('items')||SEED.map(([name,amount,d])=>({id:uid(),name,amount,def:!!d})),hist=LS('hist')||[],days=LS('days')||{},firstUse=LS('firstUse'),day=null,lastToday=null,view='log',summary=null,editing=null,openEd=null;
const MULTS=[0.5,1,2];
const save=()=>{SV('items',items);SV('hist',hist);SV('days',days);SV('firstUse',firstUse)};
const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const today=()=>ymd(new Date());
const toD=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=toD(s);d.setDate(d.getDate()+n);return ymd(d)};
const pretty=s=>toD(s).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
const MAXBACK=30;
// migrate single-day storage from v1
(()=>{const old=LS('day');if(old&&old.date&&!days[old.date])days[old.date]=old;localStorage.removeItem('day')})();
Object.values(days).forEach(d=>{if(!d.inotes||typeof d.inotes!=='object')d.inotes={}});
if(!firstUse)firstUse=Object.keys(days).sort()[0]||hist.map(h=>h.date).sort()[0]||today();
const completed=d=>hist.some(h=>h.date===d);
// Each date has its own log; a date never visited starts at defaults.
function getDay(d){if(!days[d]){const x={id:d,date:d,sel:{},notes:'',inotes:{}};items.forEach(i=>{if(i.def)x.sel[i.id]=1});days[d]=x}if(!days[d].inotes||typeof days[d].inotes!=='object')days[d].inotes={};return days[d]}
function goTo(d){day=getDay(d);save()}
// Open rule: oldest uncompleted of [today-2, today-1] (not before first use), else today.
function ensureDay(){const t=today();if(lastToday!==t||!day){lastToday=t;goTo(t);return true}return false}
function parseAmt(a){const m=String(a||'').trim().match(/^(\d+(?:\.\d+)?|\.\d+)\s*(.*)$/);return m?{n:parseFloat(m[1]),u:m[2]}:null}
function fmtN(n){return String(Math.round(n*1000)/1000)}
function amtText(it,mult){const p=parseAmt(it.amount);if(!p)return it.amount||'';return fmtN(p.n*mult)+(p.u?' '+p.u:'')}
function line(it,mult){const a=amtText(it,mult);let s='- '+it.name+(a?' '+a:'');const n=(it.note||'').trim();if(n)s+=` (note: ${n})`;return s}
function buildSummary(d){const its=d.items;const L=[`DATE ${d.date}`,'','Included:'];
 const inc=its.filter(i=>i.sel);L.push(...(inc.length?inc.map(i=>line(i,i.mult)):['none']));
 const sk=its.filter(i=>i.def&&!i.sel),ex=its.filter(i=>!i.def&&i.sel),ch=its.filter(i=>i.sel&&i.mult!==1&&parseAmt(i.amount));
 L.push('','Skipped defaults:',...(sk.length?sk.map(i=>'- '+i.name):['none']));
 L.push('','Extras:',...(ex.length?ex.map(i=>line(i,i.mult)):['none']));
 L.push('','Changed amounts:',...(ch.length?ch.map(i=>`${line(i,i.mult)} (${i.mult}x, default ${i.amount})`):['none']));
 L.push('',`Notes: ${d.notes.trim()||'none'}`);return L.join('\n')}
function snapshot(){if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
 return {id:day.date,date:day.date,notes:day.notes,items:items.map(i=>{const sel=day.sel[i.id]!=null;return {name:i.name,amount:i.amount,def:i.def,sel,mult:day.sel[i.id]??1,note:sel?((day.inotes&&day.inotes[i.id])||'').trim():''}})}}
function commit(){const s=snapshot();const i=hist.findIndex(h=>h.date===s.date);if(i>=0)hist[i]=s;else hist.unshift(s);summary=buildSummary(s);save()}
function toast(m){const d=document.createElement('div');d.className='toast';d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),1500)}
function copy(t){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied')).catch(()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();toast('Copied')})}
const nudge=el=>{el.classList.remove('nudge');void el.offsetWidth;el.classList.add('nudge')};
function keepScroll(fn){const y=scrollY;fn();scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y))}

function inoteOf(id){return ((day.inotes&&day.inotes[id])||'').trim()}
function noteBtnHtml(id){const t=inoteOf(id);
 if(!t)return `<button type="button" class="nbtn empty" data-note="${id}" aria-label="Add item note" aria-expanded="false"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h7.5L20 9v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M14.5 3.5V9H20"/><path d="M9 13.5h6M9 17h4"/></svg></button>`;
 return `<button type="button" class="nbtn has" data-note="${id}" aria-label="Edit item note" aria-expanded="false">${esc(t.replace(/\s+/g,' '))}</button>`}
function paintNbtn(id){const b=document.querySelector(`.nbtn[data-note="${id}"]`);if(!b)return;
 const t=inoteOf(id),was=b.classList.contains('open');
 if(!t){b.className='nbtn empty'+(was?' open':'');b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3.5h7.5L20 9v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 6 20V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M14.5 3.5V9H20"/><path d="M9 13.5h6M9 17h4"/></svg>';b.setAttribute('aria-label','Add item note')}
 else{b.className='nbtn has'+(was?' open':'');b.textContent=t.replace(/\s+/g,' ');b.setAttribute('aria-label','Edit item note')}
 b.setAttribute('aria-expanded',was?'true':'false')}
function setInote(id,v){if(!day.inotes||typeof day.inotes!=='object')day.inotes={};if(!v.trim())delete day.inotes[id];else day.inotes[id]=v;save();paintNbtn(id)}
function pickRow(it){const m=day.sel[it.id],on=m!=null,p=parseAmt(it.amount);
 if(!on)return `<div class="ex" data-pick="${it.id}"><span class="name">${esc(it.name)}${it.amount?`<small>${esc(it.amount)}</small>`:''}</span><span class="mark">+</span></div>`;
 const amt=p?`<div class="amt"><button class="s" data-st="-1" aria-label="Less">−</button><span class="v" data-v>${esc(amtText(it,m))}${m!==1?` (${m}x)`:''}</span><button class="s" data-st="1" aria-label="More">+</button></div>`:(it.amount?`<small>${esc(it.amount)}</small>`:'');
 return `<div class="exblock" data-block="${it.id}"><div class="ex sel" data-pick="${it.id}"><span class="name">${esc(it.name)}${amt}</span>${noteBtnHtml(it.id)}<button class="mark unsel" data-unsel aria-label="Remove">✓</button></div><div class="exed-wrap"></div></div>`}
function mountHtml(html){const d=document.createElement('div');d.innerHTML=html;return d.firstElementChild}
function bindPick(root){const row=root.matches?.('[data-pick]')?root:root.querySelector('[data-pick]');if(row)wirePick(row)}
function swapRow(el,it){const old=el.closest?.('.exblock')||el,n=mountHtml(pickRow(it));old.replaceWith(n);bindPick(n);return n}
function wirePick(row){row.onclick=e=>{e.preventDefault();const id=row.dataset.pick,it=items.find(x=>x.id===id);if(!it)return;
  if(row.closest('[data-removing]'))return;
  if(e.target.closest('[data-note]')){e.stopPropagation();toggleNote(id);return}
  if(e.target.closest('[data-unsel]')){delete day.sel[id];save();
   const block=row.closest('.exblock'),demote=()=>swapRow(block||row,it);
   if(openEd===id){if(block)block.dataset.removing='1';closeEditor(demote);return}
   demote();return}
  const st=e.target.closest('[data-st]');
  if(st){const i=MULTS.indexOf(day.sel[id]),j=Math.min(2,Math.max(0,(i<0?1:i)+ +st.dataset.st));if(j===i)return nudge(row);day.sel[id]=MULTS[j];save();
    row.querySelector('[data-v]').textContent=amtText(it,MULTS[j])+(MULTS[j]!==1?` (${MULTS[j]}x)`:'');return}
  if(day.sel[id]!=null)return nudge(row);
  const top=row.getBoundingClientRect().top,closing=!!openEd;closeEditor();
  day.sel[id]=1;save();const n=swapRow(row,it);if(closing)holdAnchor(n,top)}}
function barBottom(){const b=document.querySelector('.datebar');return (b?b.getBoundingClientRect().bottom:0)+8}
function visBottom(){const vv=window.visualViewport,nav=document.querySelector('nav');let bot=vv?vv.offsetTop+vv.height:innerHeight;if(nav){const t=nav.getBoundingClientRect().top;if(t<bot)bot=t}return bot-8}
function kbUp(){const vv=window.visualViewport;if(vv&&innerHeight-vv.height>80)return true;const a=document.activeElement;return !!(a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT')&&a===document.activeElement)}
function blurEd(){const a=document.activeElement;if(a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT')&&a.blur)a.blur()}
function waitKb(){return new Promise(res=>{const vv=window.visualViewport;let done=false,t;const fin=()=>{if(done)return;done=true;if(vv){vv.removeEventListener('resize',on);vv.removeEventListener('scroll',on)}res()};const on=()=>{clearTimeout(t);t=setTimeout(fin,120)};t=setTimeout(fin,350);if(vv){vv.addEventListener('resize',on);vv.addEventListener('scroll',on)}})}
function smoothY(to,ms){const from=scrollY;to=Math.max(0,to);if(Math.abs(to-from)<1)return Promise.resolve();ms=ms||280;return new Promise(res=>{const t0=performance.now(),ease=p=>1-Math.pow(1-p,3);const step=now=>{const p=Math.min(1,(now-t0)/ms);scrollTo(scrollX,from+(to-from)*ease(p));if(p<1)requestAnimationFrame(step);else res()};requestAnimationFrame(step)})}
function revealRow(el){if(!el||!el.isConnected)return Promise.resolve();const row=el.querySelector&&el.querySelector('.ex')||el,r=row.getBoundingClientRect(),top=barBottom(),bot=visBottom();if(r.top>=top-0.5&&r.bottom<=bot+0.5)return Promise.resolve();return smoothY(scrollY+(r.top-top),280)}
// ---- Keyboard handling: a hidden fixed focus-proxy opens the iOS keyboard without Safari scrolling the page; we then scroll smoothly ourselves and hand focus to the real field. No scroll watchers. ----
let kbProxy=null,kbTok=0,kbBusy=false,kbOwner=null;
function isFld(a){return !!a&&(a.tagName==='TEXTAREA'||a.tagName==='INPUT')}
function kbVis(){const vv=window.visualViewport;return !!(vv&&innerHeight-vv.height>80)}
function getProxy(){if(kbProxy&&kbProxy.isConnected)return kbProxy;const p=document.createElement('input');p.type='text';p.id='kbproxy';p.setAttribute('aria-hidden','true');p.tabIndex=-1;p.autocomplete='off';p.autocapitalize='off';p.spellcheck=false;p.setAttribute('autocorrect','off');document.body.appendChild(p);return kbProxy=p}
function kbPadOn(){const r=document.documentElement;r.style.setProperty('--kbx',Math.round(innerHeight*.45)+'px');r.classList.add('kbpad')}
function kbPadOff(){document.documentElement.classList.remove('kbpad')}
function endKbPad(){const r=document.documentElement;if(!r.classList.contains('kbpad')||openEd||kbUp())return;
 const extra=Math.round(innerHeight*.45),max=Math.max(0,r.scrollHeight-extra-innerHeight);
 (scrollY>max+1?smoothY(max,250):Promise.resolve()).then(()=>{if(!openEd&&!kbUp())kbPadOff()})}
function kbReset(){kbTok++;kbBusy=false;kbOwner=null}
// scroll delta (positive = down) that puts the whole block above the keyboard (real vv height, or ~45% estimate until it shrinks) without hiding its top under the datebar
function kbGeo(el){const vv=window.visualViewport,real=vv?innerHeight-vv.height:0;const bottom=(real>80?vv.offsetTop+vv.height:innerHeight-Math.round(innerHeight*.45))-8;const r=el.getBoundingClientRect(),up=r.top-barBottom(),need=r.bottom-bottom;return need>0?Math.min(need,up):(up<0?up:0)}
function waitAnims(){return new Promise(res=>{const t0=performance.now();const f=()=>{if(!edDrive||performance.now()-t0>700)res();else requestAnimationFrame(f)};f()})}
function waitVV(ms){return new Promise(res=>{const vv=window.visualViewport;let t;const fin=()=>{clearTimeout(t);if(vv)vv.removeEventListener('resize',fin);res()};t=setTimeout(fin,ms);if(vv)vv.addEventListener('resize',fin)})}
function focusVia(field){
 const tok=++kbTok,block=field.closest('.exblock'),p=getProxy(),a=document.activeElement;
 const kbNow=a===p||(isFld(a)&&(kbVis()||kbOwner===a));
 kbBusy=true;const fin=()=>{if(tok===kbTok)kbBusy=false};
 if(!kbNow){kbPadOn();p.inputMode=field.tagName==='TEXTAREA'?'text':'decimal';try{p.focus({preventScroll:true})}catch(e){p.focus()}
  if(document.activeElement!==p){fin();field.focus();return}}  // proxy didn't take: plain native focus, no watchers
 const transfer=()=>{if(tok!==kbTok||!field.isConnected){fin();return}
  try{field.focus({preventScroll:true})}catch(e){field.focus()}
  if(field.tagName==='TEXTAREA'){const n=field.value.length;try{field.setSelectionRange(n,n)}catch(e){}}else{try{field.select()}catch(e){}}
  kbOwner=field;fin();
  waitKb().then(()=>{if(tok!==kbTok||!block||!block.isConnected)return;const dy=kbGeo(block);if(Math.abs(dy)>2)smoothY(scrollY+dy,250)})};  // last-resort net, only if actually hidden
 (async()=>{await waitAnims();if(!kbNow)await waitVV(140);if(tok!==kbTok)return;
  const dy=block?kbGeo(block):0;if(Math.abs(dy)>=1)await smoothY(scrollY+dy,280);transfer()})()}
function bindFocusProxy(f){
 let sx=0,sy=0,st=0,mv=false;
 f.addEventListener('touchstart',e=>{const t=e.touches&&e.touches[0];if(!t)return;sx=t.clientX;sy=t.clientY;st=Date.now();mv=false},{passive:true});
 f.addEventListener('touchmove',e=>{const t=e.touches&&e.touches[0];if(t&&(Math.abs(t.clientX-sx)>10||Math.abs(t.clientY-sy)>10))mv=true},{passive:true});
 f.addEventListener('touchend',e=>{
  if(mv||(e.touches&&e.touches.length)||Date.now()-st>600)return;
  if(document.activeElement===f&&(kbVis()||kbOwner===f))return;   // already editing: native tap positions the caret
  e.preventDefault();if(kbBusy)return;focusVia(f)},{passive:false});
 f.addEventListener('blur',()=>{if(kbOwner===f)kbOwner=null})}
function edCancel(wrap){
 const h=wrap.getBoundingClientRect().height;wrap.style.height=h+'px';
 if(edDrive){for(const it of edDrive.items){if(!it.done&&it.anim.effect&&it.anim.effect.target===wrap)it.done=true}}
 wrap.getAnimations().forEach(a=>a.cancel());return h}
let edDrive=null;
function edKick(){
 if(!edDrive||edDrive.raf)return;
 const step=now=>{
  const d=edDrive;d.raf=0;
  // Compensate only for our height changes above the anchor so iOS keyboard scroll is not undone.
  for(const it of d.items){if(it.done)continue;it.anim.currentTime=Math.min(it.ms,now-it.t0);
   const wrap=it.anim.effect&&it.anim.effect.target,h=wrap?wrap.getBoundingClientRect().height:it.lastH,dh=(it.lastH||0)-h;it.lastH=h;
   if(d.el&&d.el.isConnected&&wrap&&dh){const wr=wrap.getBoundingClientRect(),er=d.el.getBoundingClientRect();if(wr.top<er.top-0.5)scrollTo(scrollX,scrollY-dh)}
   if(it.anim.currentTime>=it.ms){it.done=true;it.ondone&&it.ondone()}}
  // WebKit rounds scroll offsets, so fix only sub-pixel/rounding drift of the anchor; a keyboard-sized shift is never fought
  if(d.el&&d.el.isConnected){const dr=d.el.getBoundingClientRect().top-d.top;if(dr&&Math.abs(dr)<=12)scrollTo(scrollX,scrollY+dr)}
  if(d.items.some(it=>!it.done))d.raf=requestAnimationFrame(step);else edDrive=null};
 edDrive.raf=requestAnimationFrame(step)}
function edGo(wrap,from,to,ms,ondone){
 const anim=wrap.animate([{height:from+'px'},{height:to+'px'}],{duration:ms,easing:'ease',fill:'forwards'});
 anim.pause();anim.currentTime=0;
 if(!edDrive)edDrive={items:[],el:null,top:0,raf:0};
 edDrive.items.push({anim,t0:performance.now(),ms,ondone,done:false,lastH:from});edKick();return anim}
let anchorEl=null;
function holdAnchor(el,top){anchorEl=el;if(!edDrive)edDrive={items:[],el:null,top:0,raf:0};edDrive.el=el;edDrive.top=top;edKick()}
function closeEditor(after,o){
 const keep=!!(o&&o.keepKb),waiting=!keep&&kbUp();kbReset();anchorEl=null;if(!keep)blurEd();
 const uid=openEd;openEd=null;const block=uid&&document.querySelector(`.exblock[data-block="${uid}"]`);
 if(!block){const go=()=>{if(after)after();endKbPad()};waiting?waitKb().then(go):go();return}
 const wrap=block.querySelector('.exed-wrap'),btn=block.querySelector('.nbtn');
 if(btn){btn.classList.remove('open');btn.setAttribute('aria-expanded','false')}
 block.classList.remove('open');if(!wrap){if(after)after();return}
 const finish=()=>{if(openEd===uid)return;edCancel(wrap);wrap.style.height='';wrap.innerHTML='';
  const switched=openEd&&document.querySelector(`.exblock[data-block="${openEd}"]`);
  const go=()=>{const created=after&&after();const el=(anchorEl&&anchorEl.isConnected&&anchorEl)||switched||(block.isConnected?block:created);return revealRow(el).then(endKbPad)};
  if(waiting)waitKb().then(go);else go()};
 const h=edCancel(wrap);if(h<1){finish();return}
 edGo(wrap,h,0,200,finish)}
function openNote(id){
 const block=document.querySelector(`.exblock[data-block="${id}"]`);if(!block)return;
 const wrap=block.querySelector('.exed-wrap'),btn=block.querySelector('.nbtn');
 const from=edCancel(wrap);
 if(!wrap.querySelector('.exed')){
  const cur=(day.inotes&&day.inotes[id])||'';
  wrap.innerHTML=`<div class="exed"><div class="hint">Note for this item, today only</div><textarea class="inote" placeholder="Add a note…" aria-label="Item note">${esc(cur)}</textarea><button type="button" class="btn sec full nclose">Done</button></div>`;
  const ta=wrap.querySelector('.inote');
  ta.oninput=()=>setInote(id,ta.value);
  bindFocusProxy(ta);
  wrap.querySelector('.nclose').onclick=e=>{e.preventDefault();e.stopPropagation();closeEditor()}}
 if(btn){btn.classList.add('open');btn.setAttribute('aria-expanded','true')}
 block.classList.add('open');openEd=id;
 wrap.style.height='auto';const h=wrap.scrollHeight;wrap.style.height=from+'px';void wrap.offsetHeight;
 edGo(wrap,from,h,200,()=>{if(openEd===id){edCancel(wrap);wrap.style.height='auto';const ta=wrap.querySelector('.inote');if(ta&&!('ontouchstart' in window))ta.focus({preventScroll:true})}})}
function toggleNote(id){
 if(openEd===id){closeEditor();return}
 const block=document.querySelector(`.exblock[data-block="${id}"]`);
 const top=block?block.getBoundingClientRect().top:null;
 // keyboard up while switching notes: park focus on the proxy so the keyboard stays, then move to the new note
 let keep=false;if(openEd&&(kbVis()||isFld(document.activeElement))){const p=getProxy();kbPadOn();p.inputMode='text';try{p.focus({preventScroll:true})}catch(e){p.focus()}keep=document.activeElement===p}
 closeEditor(null,{keepKb:keep});openNote(id);if(block&&top!=null)holdAnchor(block,top);
 if(keep){const ta=block&&block.querySelector('.inote');if(ta)focusVia(ta);else blurEd()}}

function render(){endDrag();openEd=null;kbReset();kbPadOff();
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===view));
 const a=$('#app');
 if(summary){$('#title').textContent='Summary';a.innerHTML=`<div class="card"><pre id="sum">${esc(summary)}</pre>
  <button class="btn sec full" id="back">← Back (edit day)</button><button class="btn full" id="copy">Copy</button>${navigator.share?'<button class="btn sec full" id="share">Share…</button>':''}
  <button class="btn sec full" id="done">Done</button></div>`;
  $('#copy').onclick=()=>{commit();copy(summary)};if($('#share'))$('#share').onclick=()=>{commit();navigator.share({text:summary}).catch(()=>{})};
  $('#done').onclick=()=>{commit();goTo(today());summary=null;view='log';render();scrollTo(0,0)};
  $('#back').onclick=()=>{summary=null;view='log';render()};return}
 if(view==='log'){const t=today(),isT=day.date===t,minD=addDays(t,-MAXBACK);$('#title').textContent='Log';
  a.innerHTML=`<div class="datebar${isT?'':' past'}"><button class="dnav" id="dprev" ${day.date<=minD?'disabled':''} aria-label="Previous day">‹</button><span class="dlabel">${isT?'Today · ':''}${pretty(day.date)}</span><button class="dnav" id="dnext" ${isT?'disabled':''} aria-label="Next day">›</button></div>`+
   ((()=>{const c=completed(day.date),stt=`<span class="stat ${c?'ok':'no'}">${c?'Sent ✓':'Not sent'}</span>`;
    return isT?(c?`<div class="todayban">Today ${stt}<span class="muted"> · finishing again updates it</span></div>`:''):`<div class="pastban"><span>Past day: ${pretty(day.date)}</span>${stt}</div>`})())+
   items.map(pickRow).join('')+`<button class="btn full${isT?'':' pastbtn'}" id="finish" style="margin-top:12px">${isT?'Finish day':'Finish '+pretty(day.date).replace(',','')}</button>
   <div class="card"><textarea id="notes" placeholder="Notes (optional)">${esc(day.notes)}</textarea></div>`;
  a.querySelectorAll('[data-pick]').forEach(wirePick);
  $('#notes').oninput=e=>{day.notes=e.target.value;save()};
  $('#dprev').onclick=()=>{if(day.date>minD){if(document.activeElement)document.activeElement.blur();goTo(addDays(day.date,-1));render();scrollTo(0,0)}};
  $('#dnext').onclick=()=>{if(day.date<t){if(document.activeElement)document.activeElement.blur();goTo(addDays(day.date,1));render();scrollTo(0,0)}};
  $('#finish').onclick=()=>{summary=buildSummary(snapshot());render();scrollTo(0,0)};
 }else if(view==='items'){$('#title').textContent='Items';
  const ed=editing&&editing!=='new'?items.find(i=>i.id===editing):null;
  a.innerHTML=`<div class="card" id="form"><h3>${ed?'Edit item':'Add item'}</h3><input type="text" id="in" placeholder="Name" value="${esc(ed?ed.name:'')}">
   <input type="text" id="ia" placeholder="Amount (optional), e.g. 100 mcg" style="margin-top:8px" value="${esc(ed?ed.amount:'')}">
   <label class="tog"><input type="checkbox" id="id" ${!ed||ed.def?'checked':''}> Included by default</label>
   <button class="btn full" id="isave">${ed?'Save changes':'Add item'}</button>${ed?'<button class="btn sec full" id="icancel">Cancel</button><button class="btn danger full" id="idel">Delete item</button>':''}</div>
   <div id="libl">`+items.map(i=>`<div class="ex lr" data-id="${i.id}"><span class="handle" aria-label="Drag to reorder">☰</span><span class="name">${esc(i.name)}<small>${esc([i.amount,i.def?'Default':'Occasional'].filter(Boolean).join(' · '))}</small></span><span class="mv2"><button class="mv" data-mv="-1" aria-label="Move up">▲</button><button class="mv" data-mv="1" aria-label="Move down">▼</button></span><button class="ed" data-edit="${i.id}" aria-label="Edit">✎</button></div>`).join('')+'</div>';
  $('#isave').onclick=()=>{const name=$('#in').value.trim();if(!name)return toast('Name required');const amount=$('#ia').value.trim(),def=$('#id').checked;
   if(ed){Object.assign(ed,{name,amount,def});if(day.sel[ed.id]!=null&&!parseAmt(amount))day.sel[ed.id]=1}else{const it={id:uid(),name,amount,def};items.push(it);if(def&&day.sel[it.id]==null)day.sel[it.id]=1}
   editing=null;save();render();toast(ed?'Saved':'Added')};
  if(ed){$('#icancel').onclick=()=>{editing=null;render()};$('#idel').onclick=()=>{if(confirm(`Delete ${ed.name}?`)){items=items.filter(x=>x!==ed);delete day.sel[ed.id];if(day.inotes)delete day.inotes[ed.id];editing=null;save();render()}}}
  a.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{editing=b.dataset.edit;render();scrollTo(0,0)});
  setupReorder($('#libl'));
 }else{$('#title').textContent='History';
  a.innerHTML=hist.length?hist.map((s,i)=>`<div class="card"><pre>${esc(buildSummary(s))}</pre><button class="btn sec" data-c="${i}">Copy</button> <button class="btn danger" data-d="${i}">Delete</button></div>`).join(''):'<p class="muted">No days logged yet.</p>';
  a.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>copy(buildSummary(hist[b.dataset.c])));
  a.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{if(confirm('Delete this day?')){hist.splice(+b.dataset.d,1);save();render()}});
 }}
// ---- Reordering. The dragged row is NEVER detached/re-inserted (that drops iOS pointer capture);
// only its siblings are moved around it. Cleanup always runs (up/cancel/lostcapture/touchend/blur/hidden/render).
let drag=null;
document.addEventListener('touchmove',e=>{if(drag&&e.cancelable)e.preventDefault()},{passive:false});
function syncFromDom(list){const ids=[...list.children].map(n=>n.dataset.id);items=ids.map(id=>items.find(e=>e.id===id)).filter(Boolean);save()}
function endDrag(){if(!drag)return;const d=drag;drag=null;
 try{d.h.releasePointerCapture&&d.h.hasPointerCapture&&d.h.hasPointerCapture(d.id)&&d.h.releasePointerCapture(d.id)}catch(_){}
 d.row.classList.remove('dragging');d.row.style.transform='';if(d.list.isConnected)syncFromDom(d.list)}
function dragMove(e){if(!drag||(e.pointerId!=null&&e.pointerId!==drag.id))return;if(e.cancelable)e.preventDefault();
 const {row,list}=drag;row.style.transform='';const y=e.clientY;let sib;
 while((sib=row.previousElementSibling)&&y<sib.getBoundingClientRect().top+sib.offsetHeight/2)list.insertBefore(sib,row.nextElementSibling); // move sibling below row
 while((sib=row.nextElementSibling)&&y>sib.getBoundingClientRect().top+sib.offsetHeight/2)list.insertBefore(sib,row);                       // move sibling above row
 const r=row.getBoundingClientRect();row.style.transform=`translateY(${y-(r.top+r.height/2)}px)`;
 if(y<60)scrollBy(0,-8);else if(y>innerHeight-110)scrollBy(0,8)}
document.addEventListener('pointermove',dragMove,{passive:false});
['pointerup','pointercancel','touchend','touchcancel'].forEach(t=>document.addEventListener(t,e=>{if(drag&&(e.pointerId==null||e.pointerId===drag.id))endDrag()}));
window.addEventListener('blur',endDrag);document.addEventListener('visibilitychange',()=>{if(document.hidden)endDrag()});
function setupReorder(list){
 list.querySelectorAll('.mv').forEach(b=>b.onclick=()=>{const row=b.closest('.lr');
  if(b.dataset.mv==='-1'){const p=row.previousElementSibling;if(p)list.insertBefore(p,row.nextElementSibling)}else{const n=row.nextElementSibling;if(n)list.insertBefore(n,row)}syncFromDom(list)});
 list.querySelectorAll('.handle').forEach(h=>{
  h.addEventListener('pointerdown',e=>{if(drag)endDrag();e.preventDefault();const row=h.closest('.lr');drag={row,list,h,id:e.pointerId};row.classList.add('dragging');
   try{h.setPointerCapture(e.pointerId)}catch(_){}});
  h.addEventListener('lostpointercapture',e=>{if(drag&&e.pointerId===drag.id)endDrag()})})}
// ---- New day detection
function checkDay(){if(ensureDay())render()}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!summary&&!drag)checkDay()});
window.addEventListener('focus',()=>{if(!summary&&!drag)checkDay()});
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{summary=null;editing=null;view=b.dataset.v;render()});
ensureDay();render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'});
