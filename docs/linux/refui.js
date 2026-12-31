// 자료 보기. 실습 중에는 왼쪽 설명 칸 자리에 열려서 터미널과 그림을 가리지 않는다. 처음 화면에서는 한 쪽(#ref)으로 연다
// 내용은 ref.js(리눅스), ref-hw.js(하드웨어)
const Ref=(()=>{
 const T=k=>REF.find(t=>t.id===k.split('.')[0]),strip=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
 let el=null,on=false,cur='',was='',tabs=[],y=0,list=false,q='';
 // 하드웨어 작업대: 지금 상황에 맞는 것을 앞에, 그 실습의 나머지 자료를 뒤에 둔다
 const labKeys=h=>{if(!REFLAB[h])return'';const a=(X?.s&&REFNOW[h]?.(X)||'').split(' ').filter(Boolean);return[...a,...REFLAB[h].split(' ').filter(k=>!a.some(x=>T(x)===T(k)))].join(' ')};
 // 버튼에 적을 이름: 칸이 정해져 있으면 그 칸의 제목
 const name=k=>{const t=T(k),r=k.split('.')[1],m=r&&t.b.match(new RegExp(`data-r="${r}"[^>]*>(?:<(?:h4|dt|b)>)?(.*?)<`));return m?m[1]:t.t};
 // 지금 화면에 맞는 자료: 리눅스 단계 또는 하드웨어 작업대
 const here=()=>(X?.m?(X.step?REFSTEP[X.m.id]?.[X.step.id]:'ticket'):labKeys(location.hash.slice(1))).split(' ').filter(Boolean);
 function btn(){const k=here()[0];return k?`<button class="refbtn" data-ref="${k}">자료 보기<small>${name(k)}</small></button>`:''}
 const body=(k,h)=>{const t=T(k);return`<article class="refa"><${h}>${t.t}</${h}><p class="soft sm">${t.w}</p>${t.b}</article>`};
 // 목록과 찾기. 낱말을 넣으면 “궁금한 것” 칸까지 찾아 바로 간다
 function rows(){const s=q.trim().toLowerCase();
  if(!s)return REFG.map(([g,n])=>`<section><h3>${n}</h3>${REF.filter(t=>t.g===g).map(t=>`<button class="refi" data-ref="${t.id}"><b>${t.t}</b><span>${t.w}</span></button>`).join('')}</section>`).join('');
  const hit=[],box=document.createElement('div');
  for(const t of REF){box.innerHTML=t.b;const a=[...box.querySelectorAll('[data-r]')].filter(e=>e.textContent.toLowerCase().includes(s));
   if((t.t+t.w).toLowerCase().includes(s))hit.unshift([t.id,t.t,t.w]);else if(!a.length&&box.textContent.toLowerCase().includes(s))hit.push([t.id,t.t,t.w]);
   for(const e of a)hit.push([t.id+'.'+e.dataset.r,(e.querySelector('h4,dt,b')||e).textContent,e.querySelector('pre')?.textContent||t.t])}
  return hit.length?`<section>${hit.map(h=>`<button class="refi" data-ref="${h[0]}"><b>${esc(h[1])}</b><span>${esc(h[2])}</span></button>`).join('')}</section>`:`<p class="soft">“${esc(q)}”에 맞는 자료가 없습니다. 더 짧은 낱말이나 명령 이름으로 찾아보세요.</p>`}
 const search=()=>`<input type="search" class="refq" value="${esc(q)}" placeholder="낱말이나 명령으로 찾기 (예: 온도, lsblk)" aria-label="자료 찾기"><div class="refl">${rows()}</div>`;
 const mark=(root,k)=>{const r=k.split('.')[1],e=r&&root.querySelector(`[data-r="${r}"]`);if(e)e.classList.add('now');return e};

 // ---------- 실습 중에 여는 칸 ----------
 function bar(){const e=el&&$('.refbar',el);if(!e)return;const s=X?.m&&X.step,found=s&&(X.st.seen||X.st.done);
  e.classList.toggle('ok',!!found);
  e.innerHTML=`<div class="row"><button class="go" data-refx="close">← 실습으로 돌아가기</button><button class="plain" data-refx="list" aria-pressed="${list}">전체 목록</button><a class="sm" href="#ref/${cur}" target="_blank" rel="noopener">새 탭에서 보기</a></div>${s?`<p>${found?'<b>찾던 결과가 나왔습니다.</b> 돌아가서 결과를 함께 읽어 보세요.':`<b>지금 할 일</b> ${s.t}`}</p>`:''}${!X?.m&&here()[0]&&here()[0]!==was?`<p>상황이 바뀌었습니다. <button class="rl" data-ref="${here()[0]}">지금 맞는 자료: ${name(here()[0])}</button></p>`:''}`}
 function draw(){
  if(!el){el=document.createElement('aside');el.className='refp';el.tabIndex=-1;el.setAttribute('aria-label','자료')}
  el.innerHTML=`<div class="refbar"></div>${list?search():`${tabs.length>1?`<div class="reft" role="group" aria-label="함께 볼 자료">${tabs.map(k=>`<button data-ref="${k}" aria-pressed="${T(k)===T(cur)}">${T(k).t}</button>`).join('')}</div>`:''}${body(cur,'h2')}`}`;
  bar();if(!list){Gloss.deco($('.refa',el))}
 }
 const top=()=>{const m=!list&&mark(el,cur),split=root.classList.contains('split');
  if(split)el.scrollTop=m?Math.max(0,m.offsetTop-$('.refbar',el).offsetHeight-14):0;
  else (m||el).scrollIntoView({block:m?'center':'start'})};
 function open(k){
  if(!$('.lab')){if(X)window.open('#ref/'+k,'_blank','noopener');else location.hash='ref/'+k;return}
  if(!on)y=scrollY;const h=here();was=h[0]||'';tabs=h.some(x=>T(x)===T(k))?h.map(x=>T(x)===T(k)?k:x):[k,...h];
  tabs=tabs.filter((x,i)=>tabs.findIndex(z=>T(z)===T(x))===i);on=true;list=false;cur=k;Gloss.hide();draw();attach();top();el.focus({preventScroll:true})}
 function close(){on=false;el?.remove();const l=$('.lab');l?.classList.remove('reading');Gloss.hide();if(!root.classList.contains('split'))scrollTo(0,y);
  if(X?.open&&matchMedia('(hover:hover)').matches)term?.focus();else $('.refbtn')?.focus({preventScroll:true})}
 function attach(){const l=$('.lab');if(!on||!l)return;l.classList.add('reading');if(el.parentNode!==l)l.append(el);bar()}
 function reset(){on=false;list=false;q='';el?.remove()}
 // ---------- 한 쪽으로 보는 화면 ----------
 function labs(k){const t=T(k).id,use=s=>s.split(' ').some(x=>T(x).id===t);
  return[...BENCH.filter(b=>REFLAB[b.id]&&use(REFLAB[b.id])),...MISSIONS.filter(m=>!m.hide&&Object.values(REFSTEP[m.id]||{}).some(use))]}
 function page(k){document.title='자료 · DCO 실습실';const t=k&&T(k);if(k&&!t)k='';q='';
  app.innerHTML=`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>자료</h1></div><div class="refpg${k?' one':''}"><nav aria-label="자료 목록">${search()}</nav><div class="refr">${k?`<button class="plain back" data-go="ref">← 자료 목록</button>${body(k,'h2')}${labs(k).length?`<div class="sec"><h3>이 자료로 해 볼 실습</h3><div class="row">${labs(k).map(x=>`<button data-go="${x.id}">${x.name}</button>`).join('')}</div></div>`:''}`:'<div class="refhint"><h2>무엇이 궁금한가요?</h2><p>목록에서 고르거나, 낱말과 명령 이름으로 찾아보세요. 실습 중에는 단계마다 필요한 자료가 바로 열립니다.</p></div>'}</div></div>`;
  $$('.refi').forEach(b=>k&&b.dataset.ref===t?.id&&b.setAttribute('aria-current','true'));
  if(k){Gloss.deco($('.refr .refa'));const m=mark(app,k);requestAnimationFrame(()=>m?m.scrollIntoView({block:'center'}):scrollTo(0,0))}}
 function init(){
 // 다른 처리(단계 넘기기 등)보다 먼저 받는다
 app.addEventListener('click',e=>{const b=e.target.closest('[data-ref],[data-refx]');if(!b)return;e.stopImmediatePropagation();const d=b.dataset;
  if(d.ref){if($('.refpg'))location.hash='ref/'+d.ref;else open(d.ref);return}
  if(d.refx==='close')return close();list=!list;draw();attach();el.scrollTop=0;if(list&&matchMedia('(hover:hover)').matches)$('.refq',el).focus()},true);
 app.addEventListener('input',e=>{if(!e.target.classList.contains('refq'))return;q=e.target.value;e.target.nextElementSibling.innerHTML=rows()});
 app.addEventListener('keydown',e=>{if(e.key==='Escape'&&on&&el.contains(e.target)){e.stopPropagation();close()}});
 }
 return{init,btn,open,attach,reset,page,sync:()=>on&&bar()}
})();
