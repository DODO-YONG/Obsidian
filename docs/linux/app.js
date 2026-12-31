// DCO 실습실: 화면과 진행. 상황 내용은 missions.js, 하드웨어 작업대는 bench.js, 가상 컴퓨터는 box.js
const VER='4',FILES=/*FILES*/{"vmlinuz.bin": 9343488, "initrd.zst": 10360416, "v86.wasm": 1994187, "seabios.bin": 131072, "vgabios.bin": 36352};
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const mem={get(k,d){try{return JSON.parse(localStorage.getItem('dcolab.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('dcolab.'+k,JSON.stringify(v))}catch(e){}}};
const app=$('#app');
let files=null,loading=null,box=null,X=null,dev={dl:0,boot:0,err:''};

// ---------- 파일 받기: 한 번 받으면 브라우저에 저장해 두고 다시 쓴다 ----------
function load(show){
 if(files)return Promise.resolve(files);
 return loading||=(async()=>{
  const total=Object.values(FILES).reduce((a,b)=>a+b),out={},t0=performance.now();let have=0,net=0,store=null;
  try{store=await caches.open('linux-lab-'+VER);for(const k of await caches.keys())if(k.startsWith('linux-lab-')&&k!=='linux-lab-'+VER)await caches.delete(k)}catch(e){}
  const mb=x=>(x/1048576).toFixed(1),tell=()=>{const s=(performance.now()-t0)/1000,left=net>200000?Math.ceil((total-have)/(net/s)):0;load.show?.(have/total,`리눅스를 받는 중입니다: ${mb(have)} / ${mb(total)}MB`+(left>1?`, 약 ${left>=60?Math.ceil(left/60)+'분':left+'초'} 남음`:''))};
  for(const f in FILES){
   const url=f+'?v='+VER;let hit=null;
   try{hit=store&&await store.match(url)}catch(e){}
   if(hit){const b=await hit.arrayBuffer();if(b.byteLength===FILES[f]){out[f]=b;have+=b.byteLength;tell();continue}}
   for(let n=1;;n++){let got=0;
    try{
     const res=await fetch(url);if(!res.ok)throw Error(f+' '+res.status);
     const rd=res.body.getReader(),parts=[];
     for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;have+=value.length;net+=value.length;tell()}
     if(got!==FILES[f])throw Error(f+' 크기가 맞지 않음');
     const u=new Uint8Array(got);let o=0;for(const x of parts){u.set(x,o);o+=x.length}
     out[f]=u.buffer;try{await store?.put(url,new Response(u.slice()))}catch(e){}
     break;
    }catch(e){have-=got;if(n>=4){loading=null;throw e}load.show?.(have/total,'연결이 끊겨 다시 받는 중입니다');await new Promise(r=>setTimeout(r,1500*n))}
   }
  }
  dev.dl=(performance.now()-t0)/1000;return files=out;
 })();
}

// ---------- 터미널 ----------
const termEl=document.createElement('div');termEl.id='term';
let term=null,fit=null,sb='',cur=null;const dec=new TextDecoder();
function makeTerm(){
 if(term)return;
 term=new Terminal({fontFamily:"'IBM Plex Mono',monospace",fontSize:innerWidth<600?12.5:14,cursorBlink:true,scrollback:4000,theme:{background:'#080D13',foreground:'#D5DFE6',cursor:'#F2B441',brightBlue:'#7CC4F5',blue:'#7CC4F5'}});
 fit=new FitAddon.FitAddon();term.loadAddon(fit);term.open(termEl);term.parser.registerOscHandler(777,()=>true);
 term.onData(s=>box&&!box.dead&&X?.open&&box.key(s));
}
function refit(){if(!term||!termEl.isConnected||!termEl.clientWidth)return;const c=term.cols,r=term.rows;try{fit.fit()}catch(e){}
 if(X?.open&&(c!==term.cols||r!==term.rows))box.run(`stty -F /dev/ttyS0 cols ${term.cols} rows ${term.rows}`)}
let rt;const later=()=>{clearTimeout(rt);rt=setTimeout(refit,200)};addEventListener('resize',later);new ResizeObserver(later).observe(termEl);
// 실습 화면은 페이지를 고정하고 설명 칸만 따로 스크롤한다. 리눅스 창은 움직이지 않는다
const narrow=matchMedia('(max-width:1000px)'),phone=matchMedia('(max-width:640px)'),root=document.documentElement;
function layout(){
 const run=$('.lab.run'),l=$('.lab');root.classList.toggle('split',!!run||!!l&&!phone.matches);
 if(!run){const p=$('.lead');if(l&&p)narrow.matches&&!phone.matches?$('.lab>.stack').prepend(p):l.before(p);return}
 const a=$('#last'),s=$('#say'),v=$('#srv');if(narrow.matches){$('#card').before(a);$('#card').after(s,v)}else $('#under').append(a,s,v);
}
narrow.addEventListener('change',layout);phone.addEventListener('change',layout);
// 화면 키보드가 올라오면 남은 높이에 맞춰 줄인다
function vfit(){const v=visualViewport;if(v.scale>1.01)return;root.style.setProperty('--vh',v.height+'px');if(root.classList.contains('split')&&scrollY)scrollTo(0,0)}
if(window.visualViewport){visualViewport.addEventListener('resize',vfit);visualViewport.addEventListener('scroll',vfit);vfit()}
// 다시 그려도 읽던 위치를 지킨다
function paint(html){const q=['.lab>.stack','.lab>.right'],k=q.map(s=>$(s)?.scrollTop||0);app.innerHTML=html;Gloss.hide();const st=$('.lab>.stack')||app,u=Gloss.deco(app);st.insertAdjacentHTML('beforeend',Gloss.list(u));layout();q.forEach((s,i)=>{const e=$(s);if(e)e.scrollTop=k[i]})}
document.fonts?.ready.then(refit);
const plain=s=>s.replace(/\x1b\][^\x07\x1b]*(\x07|\x1b\\)/g,'').replace(/\x1b\[[0-9;?]*[a-zA-Z@]/g,'').replace(/\x1b[()][A-Z0-9]|\x1b[=>78]|\x0f/g,'').replace(/\r/g,'').replace(/[^\n]\x08/g,'');
// 셸이 보내는 보이지 않는 표시(777;C;명령 / 777;D;결과코드)로 명령과 결과를 짝짓는다
function feed(u){
 term.write(u);sb+=dec.decode(u,{stream:true});
 for(;;){const m=sb.match(/\x1b\]777;([CD]);([^\x07]*)\x07/);if(!m){if(cur&&sb.length>400000)sb=sb.slice(-200000);else if(!cur&&sb.length>2000)sb=sb.slice(-500);return}
  const before=sb.slice(0,m.index);sb=sb.slice(m.index+m[0].length);
  if(m[1]==='C'){let c='';try{c=new TextDecoder().decode(Uint8Array.from(atob(m[2]),x=>x.charCodeAt(0))).trim()}catch(e){}cur={cmd:c}}
  else if(cur){const c={cmd:cur.cmd,out:plain(before),code:+m[2]};cur=null;if(c.cmd)X?.command(c)}}
}

// ---------- 실습 하나를 진행하는 객체 ----------
class Lab{
 constructor(m,solo){this.m=m;this.solo=solo;this.idx=0;this.hw=m.hw();this.mem=m.mem;this.hist=[];this.st=this.fresh();this.open=false;this.blink=false;this.sel=null;this.hints=0;this.miss=0;this.log=[]}
 fresh(){return{hint:0,seen:null,done:false,wrong:[],early:false}}
 get step(){return this.m.steps[this.idx]}
 at(id){return this.m.steps.findIndex(s=>s.id===id)}
 run(s){return box.run(s)}
 async boot(){
  const cv=$('#cover'),msg=$('#cmsg'),bar=$('#cbar');cv.hidden=false;$('#cbtn').hidden=true;bar.hidden=false;
  const show=(p,t)=>{bar.firstElementChild.style.width=p*100+'%';msg.textContent=t};
  try{
   if(typeof WebAssembly!=='object')throw Error('이 브라우저는 WebAssembly를 지원하지 않습니다');
   load.show=show;const f=await load();if(X!==this)return;
   show(1,'서버를 켜는 중입니다. 느린 기기는 1분까지 걸립니다');
   box||=new Box(f);box.on.out=feed;box.on.ev=e=>X?.event(e);
   const t=performance.now();
   await Promise.race([this.start(show),new Promise((_,r)=>setTimeout(()=>r(Error('3분 안에 켜지지 않음')),180000))]);
   if(X!==this)return;dev.boot=(performance.now()-t)/1000;dev.err='';mem.set('dev',dev);
  }catch(e){if(X!==this)return;dev.err=String(e.message||e);mem.set('dev',dev);msg.textContent='켜지 못했습니다: '+dev.err;bar.hidden=true;$('#cbtn').hidden=false;$('#cbtn').textContent='다시 시도'}
 }
 async start(show){
  this.open=false;await box.power(this.mem);if(X!==this)return;
  show?.(1,'상황을 준비하는 중입니다');
  const r=await box.run(this.m.setup(this.hw));if(X!==this)return;this.setupOut=r;
  makeTerm();$('#cover').hidden=true;refit();term.reset();sb='';cur=null;
  term.write('\x1b[33m'+(this.m.hello||'server01에 연결되었습니다. 명령어를 치고 Enter를 누르세요.')+'\x1b[0m\r\n');
  this.open=true;this.hw.power=true;this.draw();
  await box.run(`echo "cols ${term.cols} rows ${term.rows}" > /run/lab/go`);
  if(matchMedia('(hover:hover)').matches)term.focus();
 }
 async power(on){
  if(!on){this.open=false;this.hw.power=false;await box.off();term.write('\r\n\x1b[33m전원이 꺼졌습니다.\x1b[0m\r\n');this.off('전원이 꺼져 있습니다. 서버 그림에서 전원을 켤 수 있습니다.');this.draw();return}
  const cv=$('#cover');cv.hidden=false;$('#cbtn').hidden=true;$('#cbar').hidden=false;$('#cmsg').textContent='전원을 켰습니다. 부품을 점검하고(POST) 리눅스를 켜는 중입니다';
  await this.start((p,t)=>{$('#cmsg').textContent=t});
 }
 off(t){$('#cover').hidden=false;$('#cbtn').hidden=true;$('#cbar').hidden=true;$('#cmsg').textContent=t}
 event(e){
  if(e==='poweroff')return this.m.on(this,'power','off');
  if(e==='reboot')return this.m.view==='inside'?this.power(false).then(()=>this.m.on(this,'power','on')):this.m.on(this,'power','off');
  if(e==='hardreset')return this.say('bad','전원을 강제로 껐다 켜는 명령입니다. 저장하지 않은 데이터를 잃을 수 있어, 실제로는 기록을 남기고 승인을 받은 뒤 마지막에 씁니다. 여기서는 실행하지 않았습니다.');
  if(e==='identify')return this.say('info','서버 앞뒤의 위치 표시등(UID)을 켜는 명령입니다. 수백 대 가운데 이 서버를 눈으로 찾을 때 씁니다.');
  const lo=e.match(/^locate (\d) (on|off)/);if(lo){this.loc=lo[2]==='on'?+lo[1]:null;this.draw();return}
  const m=e.match(/^blink (\S+) (on|off)/);if(m){this.blink=m[2]==='on';this.draw();if(this.blink&&this.step?.id==='blink')this.say('good','불빛을 깜빡이고 있습니다. 터미널이 멈춘 것처럼 보이는 것이 정상입니다. 아래 서버 그림에서 깜빡이는 포트를 누르세요.')}
 }
 // 사용자가 친 명령 하나가 끝났을 때
 command(c){
  c.ep=this.ep||0;this.hist.push(c);this.log.push(c.cmd);const s=this.step;let txt=explain(c),tone='';
  if(s&&s.type==='cmd'&&!this.st.seen){
   if(s.ok(c)){this.see(c);return}
   const quiet=/^(sudo\s+)?(ls|cd|pwd|clear|history|man|whoami|id|exit|echo|hostname|cat \S+\.txt|sudo -i)\b/.test(c.cmd);
   const n=s.near?.(c);
   if(n)txt+=`<br><b>${n}</b>`;
   else if(c.code!==127&&!/not permitted|Permission denied/.test(c.out)&&!quiet)txt+='<br>지금 찾는 답은 이 결과에 없습니다. 왼쪽의 질문을 다시 읽거나 힌트를 열어 보세요.'.replace('왼쪽',innerWidth<=1000?'아래':'왼쪽');
  }
  this.last(txt);
 }
 see(c,early){const s=this.step;this.st.seen=c;this.st.early=early;if(!s.q)this.st.done=true;this.last(explain(c)+' <b>찾던 결과가 나왔습니다.</b>');card();scrollCard('.found')}
 last(h){const e=$('#last');if(e){e.innerHTML=h;Gloss.deco(e,true);e.hidden=!h;if(h)scrollCard('#last')}}
 say(tone,t){const p=$('#say');if(!p)return;p.className='fb '+tone;p.innerHTML=`<b class="k">${{bad:'잠깐 생각해 보세요',good:'좋습니다',info:'알아 두기'}[tone]}</b>${t}`;Gloss.deco(p);p.hidden=false;if(tone!=='good')this.last('');if(tone==='bad')this.miss++;p.scrollIntoView({block:'nearest',behavior:'smooth'})}
 done(){this.st.done=true;this.ep=(this.ep||0)+1;const p=$('#say');if(p)p.hidden=true;this.sel=null;this.draw();card();scrollCard('.found')}
 next(){
  this.idx++;this.st=this.fresh();this.sel=null;const p=$('#say');if(p)p.hidden=true;
  if(!this.step){const d=mem.get('done',{});d[this.m.id]={h:this.hints,m:this.miss,solo:this.solo||d[this.m.id]?.solo};mem.set('done',d)}
  const s=this.step;card();this.draw();scrollCard();
  if(s?.type==='cmd'&&!s.fresh){const c=[...this.hist].reverse().find(c=>c.ep===(this.ep||0)&&s.ok(c));if(c)this.see(c,true)}
 }
 draw(){const e=$('#srv');if(e)e.innerHTML=server(this)}
}
function explain(c){
 const words=c.cmd.split('|').map(p=>p.trim().replace(/^sudo\s+(-\S+\s+)*/,'').split(/\s+/)[0].split('/').pop()).filter(Boolean),w=words[0]||'';
 const head=`<code>${esc(c.cmd.length>90?c.cmd.slice(0,90)+'…':c.cmd)}</code>`;
 if(c.code===127||/command not found/.test(c.out)){
  const near=Object.keys(DICT).map(k=>[lev(k,w),k]).sort((a,b)=>a[0]-b[0])[0];
  return `${head} 그런 이름의 명령이 없습니다. 대부분 철자가 틀린 경우입니다.${near&&near[0]<=2&&near[0]>0?` 혹시 <code>${near[1]}</code>인가요?`:''}`}
 if(/not permitted|Permission denied|must be (super)?-?user/i.test(c.out)&&!/^sudo/.test(c.cmd))return `${head} <b>권한이 없다</b>는 뜻입니다. 하드웨어를 다루는 정보라 관리자만 볼 수 있습니다. 맨 앞에 <code>sudo</code>를 붙여 다시 치세요. ↑ 키로 방금 친 명령을 불러온 뒤 맨 앞(Ctrl+A)에 붙이면 편합니다.`;
 if(/No such (file|device)|cannot open|does not exist/i.test(c.out))return `${head} 적은 이름을 찾지 못했습니다. 경로와 철자를 확인하세요. 장치는 보통 <code>/dev/</code>로 시작합니다.`;
 const d=DICT[w];if(!d)return head;
 const extra=words.slice(1).filter(x=>DICT[x]&&x!==w).map(x=>`<code>${x}</code>: ${DICT[x][0]}`).join(' ');
 const real=d[1]===2?!/ -[mSp]/.test(c.cmd):d[1];
 return `${head}<span class="chip ${real?'r':'f'}">${real?'진짜 결과':'모의'}</span> ${d[0]} ${extra}`;
}
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]!==b[j-1]));p=t}}return d[b.length]}
function scrollCard(q){requestAnimationFrame(()=>{const e=q&&$(q)||$('#card');if(!e)return;const room=(root.classList.contains('split')?$('.lab>.stack').clientHeight:innerHeight)-100;e.scrollIntoView({block:q&&e.offsetHeight<room?'nearest':'start',behavior:'smooth'})})}

// ---------- 서버 그림 ----------
function server(x){
 const h=x.hw,on=h.power,v=x.m.view;if(!v)return'';
 const V=typeof v==='function'?v(x,k=>x.sel===k?' sel':''):null;
 const led=(c)=>`<i class="led ${c}"></i>`,sel=k=>x.sel===k?' sel':'';let g=V?V.g:'',cap=V?V.cap:'';
 if(v==='front'){cap='서버 앞면: 디스크';g=`<div class="bays">${h.bays.map((b,i)=>`<button class="part${sel('bay:'+i)}" data-part="bay:${i}" aria-label="디스크 ${i}번 칸"><span class="hd"><span>${i}번 칸</span>${led(on?(b.busy?'blink':'on'):'')}</span><span class="soft">${b.busy?'교체 중':b.fresh?'새 디스크':'디스크'}</span><span class="slots"></span></button>`).join('')}</div>`}
 if(v==='inside'){cap='서버 안쪽: 메모리 칸';g=`<div class="dimms">${Object.entries(h.dimm).map(([k,d])=>`<button class="part stick${d.loose&&!on?' loose':''}${sel('dimm:'+k)}" data-part="dimm:${k}" aria-label="메모리 칸 ${k}"><span class="hd"><b>DIMM_${k}</b></span><span class="soft">64MB</span><span class="slots"></span></button>`).join('')}</div>`}
 if(v==='rear'){cap='서버 뒷면: 네트워크 포트';g=`<div class="ports">${h.ports.map((p,i)=>{const b=x.blink&&p.n==='eth0';return`<button class="part${p.empty?' emptyp':''}${sel('port:'+i)}" data-part="port:${i}" aria-label="${p.lab||p.n}${b?' 깜빡임':''}"><span class="hd"><span>${p.lab||p.n}</span>${led(b?'blink':on&&p.link?'on':'')}</span><span class="soft">${p.empty?'비어 있음':'광케이블 연결됨'}</span>${x.found&&p.n==='eth0'?'<b>eth0</b>':'<span class="slots"></span>'}</button>`}).join('')}</div>`}
 let pop='';
 if(x.sel){const [t,i]=x.sel.split(':');let l='';
  if(t==='bay'){const b=h.bays[i];l=`<span class="lbl">EXDISK-16M<br>S/N ${b.sn}</span>`}
  if(t==='dimm')l=`<span class="lbl">DIMM_${i}<br>64MB DDR4 S/N ${h.dimm[i].sn}</span>`;
  if(t==='port')l=`<span class="lbl">${h.ports[i].lab||h.ports[i].n}</span>`;
  if(x.m.label&&V)l=`<span class="lbl">${x.m.label(x.sel,x)}</span>`;
  const mn=x.m.menu?.(x.sel,x);
  pop=`<div class="pop stack"><div>${t==='bay'?'라벨을 읽었습니다. ':''}${l}</div>${mn?`<div class="row">${mn.map(a=>`<button data-act="${a[0]}">${a[1]}</button>`).join('')}</div>`:''}</div>`}
 return `<div class="srv"><div class="top"><span>${cap}</span><button class="pw" data-power="${on?'off':'on'}">${led(on?'on':'')}${on?'전원 켜짐, 끄기':'전원 켜기'}</button></div>${g}${pop}</div>`;
}

// ---------- 단계 카드 ----------
function card(){
 const act=b=>`<div class="row act">${bookBtn(X.step.book||X.m.book)}${b}</div>`;
 const x=X,el=$('#card'),m=x.m,s=x.step,st=x.st;
 $('#dots').innerHTML=m.steps.map((_,i)=>`<i class="${i<x.idx?'d':i===x.idx?'n':''}"></i>`).join('');
 $('#cnt').textContent=s?`${x.idx+1} / ${m.steps.length}단계`:'완료';
 Gloss.hide();if(!s){el.innerHTML=summary(x);Gloss.deco(el);return}
 const known=!x.solo||st.seen||st.done||st.hint>0;let h=`<h2>${known?s.t:'다음에 무엇을 해야 할지 스스로 정해 보세요'}</h2>`;
 if(!x.solo||st.seen||st.done){h+=`<p>${s.why}</p>`;if(s.know)h+=`<details class="know"${st.seen||st.done?'':' open'}><summary>먼저 알기: ${s.know.t}</summary><div>${s.know.b}</div></details>`}
 if(!st.seen&&!st.done){
  h+=`<div class="sec"><h3>직접 해 보기</h3><p>${s.todo||(s.type==='cmd'?'어떤 명령을 치면 답이 나올까요? 먼저 생각해 보고 터미널에 쳐 보세요. 모르겠으면 <b>교재에서 찾아보고</b>, 그래도 막히면 힌트를 여세요.':'')}</p>`;
  if(s.choices)h+=`<div class="opts">${s.choices.map(c=>`<button data-choice="${c[0]}">${c[1]}</button>`).join('')}</div>`;
  const hs=[...(x.solo?[s.t]:[]),...(s.hint||[])],n=hs.length+(s.cmd?1:0);
  h+=`<div class="stack" style="margin-top:12px">${hs.slice(0,st.hint).map((t,i)=>`<div class="hint${i===st.hint-1?' new':''}"><b>힌트 ${i+1}</b> ${t}</div>`).join('')}`;
  if(s.cmd&&st.hint>hs.length-0&&st.hint>=n)h+=`<div class="hint new"><b>명령어 뜯어보기</b>${parts(s)}<div class="row" style="margin-top:12px"><button data-type="1">터미널에 적어 넣기</button><span class="soft sm">실행은 Enter로 직접 합니다.</span></div></div>`;
  h+='</div></div>'+act(st.hint<n?`<button data-hint="1">${st.hint===0?'힌트 보기':st.hint===n-1&&s.cmd?'명령어까지 보기':'힌트 더 보기'} (${st.hint+1}/${n})</button>`:'');
 }else{
  h+='<div class="found stack">';
  if(st.seen){const t=s.pick?s.pick(st.seen):st.seen.out;
   const rd=(s.read||[]).map(([re,mean])=>{const m=t.match(re);return m?`<div><pre>${esc(m[0].trim().slice(0,220))}</pre><p>${mean}</p></div>`:''}).join('');
   h+=`<div class="sec"><h3>결과 읽기</h3>${st.early?'<p class="soft sm">앞에서 이미 친 명령의 결과입니다: ':'<p class="soft sm">친 명령: '}<code>${esc(st.seen.cmd)}</code></p><div class="rd" style="margin-top:10px">${rd}${s.quiet?`<p>${s.quiet}</p>`:''}</div></div>`;
   if(s.parts)h+=`<details><summary>명령어 뜯어보기</summary>${parts(s)}</details>`;}
  if(st.seen&&s.q){h+=`<div class="sec"><h3>판단하기</h3><p>${s.q.t}</p><div class="opts">${order(s,x).map(i=>{const o=s.q.o[i],c=st.done&&o[1]?'o':st.wrong.includes(i)?'x':'';return`<button class="${c}" data-ans="${i}"${st.done||st.wrong.includes(i)?' disabled':''}>${o[0]}</button>`}).join('')}</div>`;
   const w=st.wrong.at(-1);
   if(st.done)h+=`<div class="fb good" style="margin-top:12px"><b class="k">맞습니다</b>${s.q.o.find(o=>o[1])[2].replace(/^맞습니다\.\s*/,'')}</div>`;
   else if(w!==undefined)h+=`<div class="fb bad" style="margin-top:12px"><b class="k">다시 생각해 보세요</b>${s.q.o[w][2]}</div>`;
   h+='</div>'}
  if(st.done)h+=`<div class="sec stack"><p><b>${x.idx<m.steps.length-1?'그래서 다음은':'마무리'}</b> ${s.end}</p></div>`;
  h+='</div>'+act(st.done?`<button class="go" data-next="1">${x.idx<m.steps.length-1?'다음 단계로':'전체 흐름 정리하기'}</button>`:'');
 }
 el.innerHTML=h;const u=Gloss.deco(el),a=$('.act',el);a?a.insertAdjacentHTML('beforebegin',Gloss.list(u)):el.insertAdjacentHTML('beforeend',Gloss.list(u));
}
const parts=s=>`<pre style="margin-top:8px">${esc(s.cmd)}</pre><div class="parts">${(s.parts||[]).map(p=>`<code>${esc(p[0])}</code><span>${p[1]}</span>`).join('')}</div>`;
function order(s){if(!s.q.ord)s.q.ord=s.q.o.map((_,i)=>i).sort(()=>Math.random()-.5);return s.q.ord}
function summary(x){const m=x.m,note=mem.get('note.'+m.id,'');
 return `<h2>해결했습니다: ${m.name}</h2><p class="soft">힌트 ${x.hints}번, 다시 생각한 횟수 ${x.miss}번</p>
 <div class="sec"><h3>내가 따라간 생각의 순서</h3><ol class="flow">${m.steps.map(s=>`<li><b>${s.t}</b>${s.cmd&&s.type==='cmd'?`<br><code>${esc(s.cmd)}</code>`:''}<br><span class="soft">${s.end}</span></li>`).join('')}</ol></div>
 ${m.say30?`<div class="sec stack"><h3>면접이라면 이렇게 물어봅니다</h3><p>“${m.ask||`${m.name.replace(/습니다$/,'습니다')}. 어떻게 하시겠어요?`}”</p><p class="soft">아래에 내 말로 먼저 써 보세요. 소리 내어 말하면서 쓰면 더 좋습니다. 이 기기에만 저장됩니다.</p><textarea id="note" aria-label="내 답변">${esc(note)}</textarea><details><summary>예시 답변 보기 (30초)</summary><p>${m.say30}</p></details><details><summary>영어로 말하면</summary><p lang="en">${m.en}</p></details></div>
 <div class="sec stack"><h3>꼬리 질문</h3>${m.follow.map(f=>`<details><summary>${f[0]}</summary><p>${f[1]}</p></details>`).join('')}</div>`:''}
 <div class="sec"><h3>실제와 다른 점</h3><p>${m.real}</p></div>
 <div class="sec row">${m.after?`<button class="go" data-go="${m.after[0]}">${m.after[1]}</button>`:''}${m.say30?'<button data-solo="1">설명 없이 다시 풀기</button>':''}<button data-go="home">처음 화면으로</button></div>`}

// ---------- 화면 ----------
function home(){
 X=null;box?.off();document.title='DCO 실습실';const d=mem.get('done',{}),dv=mem.get('dev',null);
 const it=(id,k,n,c,desc)=>`<button class="item${d[id]?' fin':''}" data-go="${id}"><span class="soft sm">${k}</span><b>${n}</b><span class="sm soft">${desc}</span>${c?`<code>${c}</code>`:''}<span class="st">${d[id]?(d[id].solo?'설명 없이도 완료':'완료, 설명 없이 다시 풀기 추천'):'시작하기'}</span></button>`;
 app.innerHTML=`<h1>DCO 실습실</h1>
 <p class="lead">장애 티켓을 받고, 직접 명령을 치고, 결과를 읽고, 부품을 바꾸고, 고쳐졌는지 확인합니다. 화면 속 리눅스는 이 브라우저 안에서 켜지는 진짜 리눅스입니다. 무엇을 해도 내 기기나 다른 사람에게 영향이 없습니다.</p>
 <div class="how"><div><b>1. 생각하기</b><p class="sm">왜 이것을 확인하는지 읽고, 어떤 명령이 필요할지 먼저 떠올립니다.</p></div><div><b>2. 쳐 보기</b><p class="sm">터미널에 직접 칩니다. 막히면 힌트를 한 단계씩 엽니다.</p></div><div><b>3. 읽고 판단하기</b><p class="sm">결과를 한 줄씩 읽고, 무슨 뜻인지 고릅니다. 틀리면 왜 아닌지 알려 줍니다.</p></div><div><b>4. 고치고 확인하기</b><p class="sm">서버 그림에서 부품을 다루고, 같은 명령으로 고쳐졌는지 봅니다.</p></div></div>
 <div class="row" style="margin-top:18px">${bookBtn(['cli1','cli2','cli3','cli4'],'교재 펼쳐 보기')}<span class="soft sm">명령어가 생각나지 않을 때 상황별로 찾아볼 수 있습니다. 실습 중에도 열립니다.</span></div>
 <p class="soft sm" style="margin-top:10px">실습 글에서 점선이 그어진 <span class="w" data-w="${WORDS.findIndex(w=>w[1]==='ticket'||w[0]==='ticket')}">단어(word)</span>에 커서를 올리면 뜻이 나옵니다. 패드와 폰에서는 누르세요.</p>
 <section class="track"><h2>하드웨어</h2><p class="soft">전원을 누르고 리눅스가 켜지기 전까지입니다. 면접에서 가장 자주 묻는 부분입니다.</p><div class="list">${BENCH.map(b=>it(b.id,b.tag,b.name,'',b.desc)).join('')}</div></section>
 <section class="track"><h2>리눅스 장애 티켓</h2><p class="soft">DCO 필수 CLI ①~④를 상황 속에서 씁니다. 처음 시작할 때 한 번만 약 ${Math.round(Object.values(FILES).reduce((a,b)=>a+b,0)/1048576)}MB를 받습니다.</p><div class="list">${MISSIONS.filter(m=>!m.hide).map(m=>it(m.id,m.cli+' · '+m.tag,m.name,m.cmds,m.ticket.text.split('. ')[0]+'.')).join('')}</div></section>
 <section class="track"><h2>HW 자료와 같이 보기</h2><p class="soft">자료를 읽은 다음 바로 해 볼 실습입니다. 실습 안에서도 자료의 어디를 볼지 알려 줍니다.</p><div class="map">${HWMAP.map(([n,t,k,l])=>`<div>${hwA(k,n+'번 '+t)}</div><div class="row">${l.map((i,j)=>{const b=BENCH.find(b=>b.id===i)||MISSIONS.find(m=>m.id===i);return`<button data-go="${i}" class="${d[i]?'fin':''}">${n===9?j+1+'. ':''}${b.name}</button>`}).join('')}</div>`).join('')}</div></section>
 <section class="track"><details><summary>내 기기에서 되는지 알려 주기</summary><div class="stack"><p class="soft">리눅스 티켓을 하나 시작한 뒤, 아래 내용을 복사해 알려 준 사람에게 보내 주세요. 자동으로 보내는 것은 없습니다.</p><pre id="dev">${esc(report(dv))}</pre><div><button data-copy="1">복사하기</button></div></div></details></section>
 <footer>사용한 공개 프로그램: <a href="https://alpinelinux.org">Alpine Linux 3.25</a>(리눅스 커널 7.3.11, GPL-2.0, <a href="https://gitlab.alpinelinux.org/alpine/aports/-/tree/3.25-stable">소스</a>), <a href="https://github.com/copy/v86">v86</a>(BSD-2-Clause), <a href="https://github.com/xtermjs/xterm.js">xterm.js</a>(MIT), <a href="https://www.seabios.org">SeaBIOS</a>(LGPL-3.0). 제조사 이름과 시리얼 번호는 연습용으로 지은 것이고, 작업 순서는 일반적인 흐름이며 특정 회사의 내부 절차가 아닙니다.</footer>`;
}
function report(d){const ua=navigator.userAgent,ip=/iPad|iPhone/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
 const os=ip?(/iPhone/.test(ua)?'아이폰':'아이패드'):/Android/.test(ua)?'안드로이드':/Macintosh/.test(ua)?'맥':/Windows/.test(ua)?'윈도우':'기타',br=/Edg/.test(ua)?'엣지':/SamsungBrowser/.test(ua)?'삼성 인터넷':/CriOS|Chrome\//.test(ua)?'크롬':/Safari/.test(ua)?'사파리':'기타';
 return `기기: ${os} / ${br} / 화면 ${innerWidth}x${innerHeight}\n받는 데: ${d?.dl?d.dl.toFixed(1)+'초':'-'}\n켜지는 데: ${d?.boot?d.boot.toFixed(1)+'초':'아직 안 켬'}\n끝낸 실습: ${Object.keys(mem.get('done',{})).length}개${d?.err?'\n오류: '+d.err:''}`}
function lab(m,solo){
 document.title=m.name;const t=m.ticket;X=new Lab(m,solo);
 app.innerHTML=`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>${m.name}</h1><span class="soft" id="cnt"></span></div><div class="lab run"><div class="stack">
 ${t?`<div class="ticket"><div class="hd"><span>Ticket <b>${t.no}</b></span><span>Requester <b>${t.from}</b></span><span>Severity <b>${{높음:'High',보통:'Medium'}[t.sev]||t.sev}</b></span><span>Location <b>${t.where}</b></span></div><p style="margin-top:8px">${t.text}</p>${t.sheet?`<dl>${t.sheet.map(s=>`<dt>${s[0]}</dt><dd>${s[1]}</dd>`).join('')}</dl>`:''}</div>`:''}
 <p class="soft sm note">${m.note||''}</p>${hwRefs(m.id)}<div class="dots" id="dots"></div><div class="card" id="card"></div></div>
 <div class="right"><div class="screen" id="screen"><div class="cover" id="cover"><button class="go" id="cbtn">서버 콘솔 열기</button><p class="soft" id="cmsg">${files?'바로 켜집니다.':'처음 한 번만 리눅스를 받습니다. 와이파이를 권합니다. 받는 동안 설명을 먼저 읽어 보세요.'}</p><div class="bar" id="cbar" hidden><i></i></div></div></div>
 <div class="keys" id="keys" aria-label="화면 키"><button data-k="&#9;">Tab</button><button data-k="&#27;[A">↑</button><button data-k="&#27;[B">↓</button><button data-k="&#27;[D">←</button><button data-k="&#27;[C">→</button><button data-k="|">|</button><button data-k="/">/</button><button data-k="-">-</button><button data-k="&#3;">Ctrl+C</button><button data-k="q">q</button><button data-k="&#12;">지우기</button><button data-k="&#13;">Enter</button></div>
 <div id="under"><div class="fb last" id="last" hidden></div><div class="fb" id="say" hidden></div><div id="srv"></div></div></div></div>`;layout();
 Gloss.deco($('.ticket'));Gloss.deco($('.note'));$('#screen').prepend(termEl);makeTerm();term.reset();
 $('#cbtn').onclick=()=>X.boot();$('#keys').onpointerdown=e=>{if(e.target.dataset.k)e.preventDefault()};
 card();X.draw();scrollTo(0,0);if(files)X.boot();
}
app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset,x=X;
 if(d.book){openBook(d.book.split(','));return}
 if(d.go){if(!leave())return;location.hash=d.go==='home'?'':d.go;if(d.go===cur0)route();return}
 if(d.copy){navigator.clipboard?.writeText('[DCO 실습실]\n'+$('#dev').textContent).then(()=>b.textContent='복사했습니다',()=>b.textContent='위 글자를 길게 눌러 복사하세요');return}
 if(!x||!x.m)return;
 if(d.k!==undefined){if(x.open){box.key(d.k);term.focus()}return}
 if(d.hint){x.st.hint++;x.hints++;card();scrollCard('.hint.new');return}
 if(d.type){if(!x.open)return x.say('info','먼저 “서버 콘솔 열기”를 누르세요.');box.key('\x15'+x.step.cmd);term.focus();return}
 if(d.ans!==undefined){const i=+d.ans;if(x.step.q.o[i][1])x.st.done=true;else{x.st.wrong.push(i);x.miss++}card();scrollCard('.opts + .fb');return}
 if(d.next){x.next();return}
 if(d.solo){lab(x.m,true);return}
 if(d.choice){x.m.on(x,'choice',d.choice);return}
 if(d.power){if(!x.open&&x.hw.power)return;x.m.on(x,'power',d.power);return}
 if(d.part){if(!x.open&&x.hw.power)return x.say('info','먼저 “서버 콘솔 열기”를 누르세요.');x.sel=x.sel===d.part?null:d.part;x.draw();if(!x.m.menu?.(d.part,x))x.m.on(x,d.part,'look');return}
 if(d.act){x.m.on(x,x.sel,d.act);return}
});
app.addEventListener('input',e=>{if(e.target.id==='note'&&X?.m)mem.set('note.'+X.m.id,e.target.value)});
// ---------- 교재: 발표 자료를 실습 화면 안에서 연다 ----------
function bookBtn(ids,t){return ids?`<button data-book="${ids.join(',')}">${t||'교재에서 찾아보기'}</button>`:''}
let dlg=null;
function openBook(ids){
 if(!dlg){dlg=document.createElement('dialog');dlg.id='book';dlg.setAttribute('aria-label','교재');
  dlg.innerHTML=`<div class="bh"><div class="row" id="btabs"></div><button data-bx="close">닫기</button></div><div class="bs" id="bs"><div id="bstage"></div></div><div class="bn"><button data-bx="prev">← 앞쪽</button><span class="soft" id="bpg"></span><button data-bx="next">뒤쪽 →</button></div><div class="bt"><h3>설명</h3><div id="btxt" class="stack"></div></div>`;
  document.body.append(dlg);dlg.root=$('#bstage',dlg).attachShadow({mode:'open'});Gloss.watch(dlg.root);
  dlg.addEventListener('click',e=>{const b=e.target.closest('button')?.dataset;if(e.target===dlg||b?.bx==='close')return dlg.close();if(b?.bx)return page(dlg.i+(b.bx==='next'?1:-1));if(b?.bk)page(BOOK.findIndex(s=>s.id===b.bk))});
  dlg.root.addEventListener('click',e=>{const a=e.target.closest('a');if(a){e.preventDefault();if(!leave())return;dlg.close();location.hash=a.getAttribute('href').slice(1)}});
  dlg.addEventListener('close',()=>{if(X?.open&&matchMedia('(hover:hover)').matches)term?.focus()});
  dlg.addEventListener('keydown',e=>{if(e.key==='ArrowRight')page(dlg.i+1);if(e.key==='ArrowLeft')page(dlg.i-1)});
  new ResizeObserver(scale).observe($('#bs',dlg))}
 dlg.ids=ids.filter(i=>BOOK.some(s=>s.id===i));dlg.showModal();page(BOOK.findIndex(s=>s.id===dlg.ids[0]))}
function page(i){if(i<0||i>=BOOK.length)return;const s=BOOK[i];dlg.i=i;
 dlg.root.innerHTML=`<style>.w{border-bottom:2px dotted #7CC4F5;cursor:help}${BOOKCSS}*{margin:0}section{width:1920px;height:1080px;overflow:hidden;position:relative;transform-origin:0 0;border-radius:18px}h1,h2,h3,p,td,th{overflow-wrap:break-word}h2{margin-bottom:20px}.lead{margin-bottom:32px}.node p{margin-top:4px}.pt h3{margin-bottom:6px}.say{margin-top:32px}table{border-spacing:0}th,td{border-bottom:1px solid #3A4D5C}.cn{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none}.fragment{opacity:1}</style>`+s.h;
 $('#btabs',dlg).innerHTML=dlg.ids.map(k=>{const b=BOOK.find(q=>q.id===k);return`<button data-bk="${k}" class="${k===s.id?'go':''}">${b.t.length>18?b.t.slice(0,17)+'…':b.t}</button>`}).join('');
 $('#bpg',dlg).textContent=`${s.n}쪽`;$('#btxt',dlg).innerHTML=s.s.map(p=>`<p>${esc(p)}</p>`).join('');Gloss.hide();Gloss.deco(dlg.root.querySelector('section'),true);Gloss.deco($('#btxt',dlg));scale();$('#bs',dlg).scrollLeft=0;dlg.scrollTop=0}
function scale(){const b=$('#bs',dlg),e=dlg.root.querySelector('section');if(!e||!b.clientWidth)return;const w=Math.max(b.clientWidth,720),k=w/1920;e.style.transform=`scale(${k})`;const h=$('#bstage',dlg);h.style.width=w+'px';h.style.height=1080*k+'px'}

let cur0='';
const leave=()=>!X?.m||!X.idx||!X.step||confirm('지금 나가면 이 실습은 처음부터 다시 시작합니다. 나갈까요?');
function route(){
 const h=location.hash.slice(1);cur0=h;const m=MISSIONS.find(m=>m.id===h),b=BENCH.find(b=>b.id===h);
 if(X?.stop)X.stop();X=null;box?.off();app.innerHTML='';root.classList.remove('split');Gloss.hide();
 if(m)lab(m);else if(b)b.open();else home();scrollTo(0,0);
}
addEventListener('hashchange',route);

// ---------- 입장 비밀번호 ----------
const by=h=>Uint8Array.from(h.match(/../g),x=>parseInt(x,16)),hx=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const pbk=async(pw,salt)=>hx(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:by(salt),iterations:GATE.iter},await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveBits']),256));
// HW 자료 주소는 비밀번호로 잠겨 있다(gate.js의 doc). 맞는 비밀번호에서 만든 열쇠가 있을 때만 풀린다
async function openDoc(){const d=GATE?.doc,k=mem.get('gatekey');if(!d||!k)return;
 try{const key=await crypto.subtle.importKey('raw',by(k),'AES-GCM',false,['decrypt']),o=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:by(d.iv)},key,by(d.data))));
  HWDOC.url=o.url;for(const[i,b]of Object.entries(o.s))if(HWDOC.s[i])HWDOC.s[i][2]=b}catch(e){}}
async function gate(){
 if(!GATE||mem.get('gate')===GATE.hash){await openDoc();return route()}
 app.innerHTML=`<h1>DCO 실습실</h1><form id="gf" class="stack" style="max-width:360px;margin-top:20px"><label for="pw">비밀번호를 입력하세요</label><input id="pw" type="password" autocomplete="current-password" autofocus><button class="go">들어가기</button><p id="gm" class="soft" role="status"></p></form>`;
 $('#gf').onsubmit=async e=>{e.preventDefault();$('#gm').textContent='확인하는 중입니다';
  const pw=$('#pw').value,h=await pbk(pw,GATE.salt);
  if(h===GATE.hash){mem.set('gate',h);if(GATE.doc){mem.set('gatekey',await pbk(pw,GATE.doc.salt));await openDoc()}route()}else{$('#gm').textContent='비밀번호가 다릅니다.';$('#pw').select()}};
}
gate();
