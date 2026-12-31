// 하드웨어 작업대 2: 서버 전원 찾기, 어느 단계에서 멈췄나, 서버 과열, 맞는 부품 고르기
// 앞의 세 실습은 probe()가 돌린다. 확인할 때마다 맞지 않는 원인을 지우고, 하나만 남으면 조치하고, 고쳐졌는지 다시 본다
const tkt=t=>`<div class="ticket"><div class="hd"><span>Ticket <b>${t[0]}</b></span><span>Severity <b>${t[1]}</b></span><span>Location <b>${t[2]}</b></span></div><p style="margin-top:8px">${t[3]}</p></div>`;
const again=fn=>{X?.stop?.();fn();scrollTo(0,0)};
function probe(D){
 document.title=D.name;
 const all=Object.keys(D.F),q=new URLSearchParams(location.search).get('fault'),last=mem.get('last.'+D.id,''),pool=all.filter(k=>k!==last),f=all.includes(q)?q:pool[Math.random()*pool.length|0];mem.set('last.'+D.id,f);
 const ids=all.filter(k=>D.F[k].sc===D.F[f].sc),s={f,seen:[],log:[],post:[],msg:null,fix:false,end:false,hint:0,miss:0,stage:!D.stage,v:{}};
 const x=X={fault:f,s,D,stop(){clearInterval(x.tm)}},nm=k=>D.F[k].n,vn=l=>`<b>${l.map(v=>D.C[v]).join(', ')}</b>`,left=()=>ids.filter(k=>s.seen.every(c=>D.obs(k,c)===D.obs(f,c)));
 const say=(a,b)=>{s.msg=[a,b];draw();show()},show=()=>$('#say')?.scrollIntoView({block:'nearest',behavior:'smooth'});x.say=say;
 function look(c){
  if(D.pre?.(c,s,x,look))return;
  if(s.fix){if(D.after(f,c)){if(!s.post.includes(c))s.post.push(c);const no=D.verify.filter(v=>!s.post.includes(v));
    if(!no.length){s.end=true;const d=mem.get('done',{});d[D.id]={h:s.hint,m:s.miss};mem.set('done',d);draw();scrollTo(0,0);return}
    return say('good',D.after(f,c)+`<br>하나만 보고 끝내지 않습니다. <b>${no.map(v=>D.C[v]).join(', ')}</b>도 확인하세요.`)}
   return say('info','고친 뒤에는 처음에 이상했던 곳을 다시 봅니다: <b>'+D.verify.map(v=>D.C[v]).join(', ')+'</b>')}
  const b=left();if(!s.seen.includes(c)){s.seen.push(c);s.log.push([D.C[c],D.sum(f,c)])}
  const cut=b.filter(k=>!left().includes(k)),l=left();
  say('info',D.txt(f,c)+(cut.length?`<br><b>${cut.map(nm).join(', ')}</b>${cut.length>1?' 가능성이':' 가능성이'} 빠집니다.`:'')+(cut.length&&l.length===1?' 원인이 하나 남았습니다. <b>조치</b>를 고르세요.':''))}
 function act(a){
  const d=D.danger?.(f,a,s);if(d){s.miss++;return say('bad',d)}
  if(!s.seen.length)return say('bad','아직 아무것도 확인하지 않았습니다. 먼저 그림이나 확인 버튼으로 근거를 모으세요.');
  if(D.need&&!s.v[D.need[0]])return say('bad',D.need[1]);
  if(!s.stage)return say('bad','먼저 <b>어느 단계에서 멈췄는지</b> 고르세요. 단계를 알면 볼 곳이 줄어듭니다.');
  const l=left();
  if(l.length>1){s.miss++;return say('bad',`아직 증명되지 않았습니다. 지금까지 본 것은 <b>${l.map(nm).join(', ')}</b>일 때 모두 똑같습니다. 둘을 가르는 것을 하나 더 확인하세요.`)}
  if(a!==D.F[f].act){s.miss++;return say('bad',D.no(f,a))}
  const r=(D.F[f].req||[]).filter(c=>!s.seen.includes(c));
  if(r.length)return say('bad',`방향은 맞습니다. 그런데 근거가 부족합니다. <b>${r.map(c=>D.C[c]).join(', ')}</b>까지 확인하면 자신 있게 말할 수 있습니다.`);
  if(D.do?.(f,a,s,x))return;fixed()}
 function fixed(){s.fix=true;say('good',D.F[f].did+`<br>고쳤다고 끝이 아닙니다. ${jo(vn(D.verify),'을','를')} 다시 확인하세요.`)}
 x.fixed=fixed;x.left=left;
 function tip(){s.hint++;const l=left();
  if(s.fix)return`고친 뒤에는 ${jo(vn(D.verify.filter(v=>!s.post.includes(v))),'을','를')} 다시 봅니다.`;
  return D.tip(f,s,l)}
 function draw(){
  const l=left(),head=`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>${s.end?`원인을 찾아 고쳤습니다: ${nm(f)}`:D.h1}</h1>${bookBtn(D.book)}<span class="soft" id="cnt">확인 ${s.seen.length}번</span></div>`;
  if(s.end){paint(head+done());return}
  paint(`${head}<div class="lab"><div class="stack">${tkt(D.tk(f))}
  <div class="card"><h2>생각하는 순서</h2><p>${D.lead}</p>${D.know.map((k,i)=>`<details class="know"${i||s.seen.length?'':' open'}><summary>먼저 알기: ${k[0]}</summary><div>${k[1]}</div></details>`).join('')}
  <div class="sec"><h3>남은 원인 ${l.length}</h3><div class="sus">${ids.map(k=>`<span class="${l.includes(k)?'':'no'}">${nm(k)}</span>`).join('')}</div></div>
  <div class="row"><button data-tip="1">다음에 무엇을 볼지 힌트</button><button data-new="1">다른 고장으로 새로 시작</button></div>${hwRefs(D.id,D.F[f].sc)}</div>
  ${s.log.length?`<div class="card"><h3>확인한 것</h3><ol class="flow">${s.log.map(g=>`<li><b>${g[0]}</b>: ${g[1]}</li>`).join('')}</ol></div>`:''}
  </div><div class="right"><div id="pic" data-h="${D.wide||''}">${D.pic(s,f)}</div><div class="row">${Object.entries({...D.btn2,...D.btn}).map(b=>`<button data-c="${b[0]}"${D.btn[b[0]]?'':' class="ponly"'}>${b[1]}</button>`).join('')}</div>
  <div id="say" class="fb ${s.msg?.[0]||''}" ${s.msg?'':'hidden'}>${s.msg?`<b class="k">${{bad:'잠깐 생각해 보세요',good:'좋습니다',info:'결과'}[s.msg[0]]}</b>${s.msg[1]}`:''}</div>
  ${D.stage&&s.seen.includes(D.stage.at)&&!s.stage?`<div class="card"><h3>${D.stage.t}</h3><div class="row">${D.stage.o.map(o=>`<button data-st="${o[0]}">${o[1]}</button>`).join('')}</div></div>`:s.seen.length&&!s.fix?`<div class="card"><h3>조치를 고르세요</h3><div class="opts" style="margin:0">${D.A.map(a=>`<button data-a="${a[0]}">${a[1]}</button>`).join('')}</div></div>`:''}</div></div>`)}
 const done=()=>`<div class="card" style="margin-top:16px"><p>${D.F[f].why}</p><div class="sec"><h3>증거에서 결론까지</h3><ol class="flow">${s.log.map(g=>`<li>${g[0]}: ${g[1]}</li>`).join('')}<li><b>조치</b>: ${D.A.find(a=>a[0]===D.F[f].act)[1]}</li><li><b>확인</b>: ${D.verify.map(v=>D.sumAfter(f,v)).join(' ')}</li></ol></div>${talk(D)}${hwRefs(D.id,D.F[f].sc)}<div class="sec"><h3>실제와 다른 점</h3><p>${D.real}</p></div>
 <div class="sec row"><button class="go" data-new="1">다른 고장으로 한 번 더</button>${D.next(f)}<button data-go="home">처음 화면으로</button></div></div>`;
 x.click=(b,g)=>{const d=b?.dataset||{};if(d.new)return again(()=>probe(D));if(d.tip)return say('info',tip());if(d.a)return act(d.a);
  if(d.st){const r=D.stage.ok(f,d.st);if(r===true){s.stage=true;return say('good',D.stage.yes(f))}s.miss++;return say('bad',r)}
  if(d.x){D.ui(d.x,d.i,s,x);return}
  const c=d.c||(g&&D.spot?.(g,s,x));if(c)look(c)};
 x.draw=draw;draw();D.start?.(s,x);
}

// ---------- 서버 전원 ----------
const SRV=[['server03','U21','SRV-7K2M43'],['server01','U18','SRV-7K2M41'],['server02','U15','SRV-7K2M42']];
function rackpic(s,f){
 const F=POWER.F[f],one=F.sc==='one',fx=s.fix,aOff=f==='sameA'&&!fx,bOff=f==='feedB'&&!fx,G='#52D98A',O='#3A4853',sel=k=>s.v.sel===k;
 const pdu=(k,x,off)=>`<g data-p="pdu${k}" role="button" tabindex="0" aria-label="PDU ${k}"><rect x="${x}" y="16" width="64" height="528" rx="6" fill="#1B2530" stroke="#5B7183" stroke-width="2"/><rect x="${x+8}" y="46" width="48" height="34" rx="4" fill="#05080B"/>${T(x+32,38,'PDU '+k,'text-anchor="middle" font-size="14" style="font-weight:700"')}${T(x+32,69,off?'':k==='A'?'3.1A':'2.9A','text-anchor="middle" font-size="15" style="fill:#52D98A"')}${[0,1,2,3,4,5,6,7,8].map(i=>`<circle cx="${x+32}" cy="${120+i*45}" r="13" fill="#0B1219" stroke="#4A5B6A" stroke-width="2"/>`).join('')}</g>`;
 let g=pdu('A',16,aOff)+pdu('B',800,bOff);
 SRV.forEach((v,i)=>{const me=i===1,y=20+i*180,cy=y+92,dead=me&&!one&&!fx,l1=me?(f==='sameA'||f==='cords')&&!fx?0:1:aOff?0:1,l2=me?(one||f==='sameA'||f==='cords')&&!fx?0:1:bOff?0:1;
  const loose1=me&&f==='cords'&&!fx,loose2=me&&(f==='cord'||f==='cords')&&!fx,same=me&&f==='sameA'&&!fx,c=(k,d)=>me?`<g data-p="cab" role="button" tabindex="0" aria-label="server01 전원선 ${k}">${d}</g>`:d;
  const wire=d=>`<path d="${d}" stroke="#0B1219" stroke-width="13" fill="none"/><path d="${d}" stroke="${me?'#8FA0AC':'#4F606E'}" stroke-width="6" fill="none"/><path d="${d}" stroke="transparent" stroke-width="30" fill="none"/>`;
  g+=`<g ${me?'':'data-p="near" role="button" tabindex="0" aria-label="옆 서버 '+v[0]+'"'}><rect x="150" y="${y}" width="580" height="146" rx="8" fill="${me?'#26313B':'#1C262F'}" stroke="${me?'#7CC4F5':'#46586A'}" stroke-width="${me?3:2}"/></g>`;
  g+=`<g data-p="${me?'label':'near'}" role="button" tabindex="0" aria-label="${v[0]} 이름표"><rect x="300" y="${y+14}" width="280" height="34" rx="4" fill="#F4F1E8"/><text x="440" y="${y+37}" text-anchor="middle" font-size="16" style="fill:#1D2730;font-weight:600">${v[1]} · ${v[0]} · ${v[2]}</text></g>`;
  g+=`<g pointer-events="none">${[0,1,2,3].map(n=>`<rect x="${312+n*38}" y="${y+72}" width="30" height="24" rx="3" fill="#0B1219" stroke="#4A5B6A"/>`).join('')}<rect x="500" y="${y+72}" width="30" height="24" rx="3" fill="#0B1219" stroke="#52A97A" stroke-width="2"/>${T(383,y+118,'네트워크','text-anchor="middle" font-size="13"')}${T(515,y+118,'BMC','text-anchor="middle" font-size="13"')}${T(440,y+138,dead?'서버 꺼짐':'서버 작동 중',`text-anchor="middle" font-size="14" style="fill:${dead?'#F58A6C':'#8AD6A8'};font-weight:600"`)}</g>`;
  [[1,166,l1],[2,604,l2]].forEach(([n,x,on])=>{g+=`<g data-p="${me?'led':'near'}" role="button" tabindex="0" aria-label="${v[0]} PSU ${n}"><rect x="${x}" y="${y+56}" width="110" height="74" rx="6" fill="#39444E" stroke="#8FA0AC" stroke-width="2"/>${T(x+12,y+80,'PSU '+n,'font-size="15" style="font-weight:700"')}<circle cx="${x+90}" cy="${y+75}" r="9" fill="${on?G:O}" stroke="${on?'#C9F5DC':'#6B7B88'}" stroke-width="2"/>${T(x+12,y+116,on?'초록':'꺼짐','font-size="14"')}</g>`});
  g+=c(1,wire(`M${loose1?142:166} ${cy+8}H48`));g+=c(2,same?wire(`M714 ${cy+8}H752V${y+160}H100V${cy+53}H48`):wire(`M${loose2?738:714} ${cy+8}H832`))});
 return`<svg class="benchsvg" viewBox="0 0 880 560" aria-label="랙 뒷면: 서버 세 대와 PDU 두 개">${g}</svg>`}
const SELL=(t,l)=>`<pre style="margin:8px 0">${l.map((r,i)=>`${i+1} | 03:1${2+i}:0${4+i} | ${r}`).join('\n')}</pre>${t}`;
const SELP=t=>`<pre style="margin:8px 0">${t}</pre>`;
const POWER={id:'power',pic:rackpic,wide:'옆으로 밀면 오른쪽 PSU와 PDU가 보입니다.',name:'서버 전원 찾기',book:['oob','parts'],h1:'서버 전원에 문제가 생겼습니다',lead:'전기가 들어오는 길을 따라 확인합니다. <b>뜯지 않고 볼 수 있는 것부터</b> 봅니다. 확인할 때마다 원인이 줄어듭니다.',
 tk:f=>POWER.F[f].sc==='one'?['T-1066','Medium','A12, U18','server01(SRV-7K2M41)에서 “전원 이중화 깨짐” 경보가 왔습니다. 서비스는 정상입니다. 확인하고 고쳐 주세요.']:['T-1067','High','A12, U18','어제 이 랙으로 옮긴 server01(SRV-7K2M41)이 꺼져 있습니다. 전원 버튼을 눌러도 아무 반응이 없습니다.'],
 C:{label:'서버 이름표',near:'옆 서버',led:'PSU 불빛',cab:'전원선 양끝',pdu:'PDU 화면',sel:'BMC 기록',btn:'전원 버튼'},btn:{sel:'BMC 기록 보기',btn:'앞면 전원 버튼 누르기'},btn2:{label:'이름표 읽기',near:'옆 서버 보기',led:'PSU 불빛 보기',cab:'전원선 양끝 보기',pdu:'PDU 화면 보기'},
 F:{cord:{sc:'one',n:'전원선이 덜 꽂힘',act:'seat',did:'전원선을 끝까지 꽂고 빠지지 않게 고정 고리를 걸었습니다.',why:'PSU는 멀쩡했습니다. 불이 꺼졌다고 바로 PSU를 바꿨다면 새 PSU도 켜지지 않았을 것입니다.'},
  psu:{sc:'one',n:'PSU 2 고장',act:'psu2',did:'PSU 1이 초록색인 것을 다시 확인했습니다. PSU 2의 전원선을 뽑고, 같은 규격의 PSU로 2번만 바꿨습니다. 서버는 켜진 채입니다.',why:'선도 PDU도 정상이고 기록에 고장이라고 남았으니 PSU 2가 원인입니다. 남은 PSU가 정상일 때는 서버를 끄지 않고 바꿀 수 있습니다(핫스왑).'},
  feedB:{sc:'one',n:'B 전원이 끊김',act:'call',did:'설비 담당에게 랙 번호, B PDU가 꺼진 것, 영향받는 서버 세 대를 알렸습니다. 담당자가 차단기를 확인해 B 전원을 되살렸습니다.',why:'서버의 문제가 아니라 전기를 주는 쪽의 문제였습니다. 서버 세 대가 같은 쪽을 잃은 것이 결정적인 단서입니다. PSU가 두 개이고 A와 B에 나눠 꽂혀 있어서 아무 서버도 꺼지지 않았습니다.'},
  sameA:{sc:'dead',n:'두 선이 모두 A에 꽂힘',act:'split',did:'승인을 받고 PSU 2의 선을 B PDU로 옮긴 뒤 전원 버튼을 눌러 켰습니다. A 전원이 끊긴 것은 설비 담당에게 알렸고, 담당자가 되살렸습니다.',why:'A 전원이 끊겼을 때 옆 서버들은 B로 버텼지만, server01은 두 선이 모두 A에 있어서 함께 꺼졌습니다. PSU가 두 개여도 같은 전원에 꽂으면 이중화가 아닙니다.'},
  cords:{sc:'dead',n:'전원선 두 개가 모두 덜 꽂힘',act:'seat',did:'두 선을 끝까지 꽂고 고정 고리를 걸었습니다. 전원 버튼을 누르자 서버가 켜졌습니다.',why:'어제 서버를 옮기면서 선을 덜 꽂은 것이 원인이었습니다. 최근에 바뀐 것부터 의심하면 빨리 찾습니다.'},
  board:{sc:'dead',n:'메인보드 고장',act:'board',did:'시험한 내용을 적어 메인보드 교체를 요청했고, 승인받은 시간에 교체했습니다. 전원 버튼을 누르자 서버가 켜졌습니다.',why:'전기는 PSU까지 들어왔고 BMC도 켜져 있는데 서버만 켜지지 않았습니다. 그래서 그다음 순서인 메인보드가 남습니다. 메인보드를 바꾸면 BIOS/UEFI와 BMC도 바뀌므로 버전과 설정을 다시 확인합니다.',req:['sel']}},
 obs(f,c){return{label:'',btn:'',near:{feedB:'b',sameA:'a'}[f]||'ok',led:f==='board'?'on':this.F[f].sc,cab:{cord:'l2',cords:'l',sameA:'same'}[f]||'ok',pdu:{feedB:'b',sameA:'a'}[f]||'ok',sel:{psu:'fail',cord:'ac',feedB:'ac',board:'bmc'}[f]||'no'}[c]},
 txt(f,c){const o=this.obs(f,c);return{
  label:'이름표가 <b>U18, server01, SRV-7K2M41</b>입니다. 티켓과 같습니다. 똑같이 생긴 옆 서버를 건드리지 않으려고 먼저 확인합니다.',
  btn:'눌러도 반응이 없습니다. 티켓에 적힌 그대로입니다. 이제 전기가 들어오는 순서대로 봅니다. PDU → 전원선 → PSU → 메인보드',
  near:{ok:'옆 서버 두 대는 PSU 불이 모두 초록색입니다. 랙 전체가 아니라 이 서버만의 문제입니다.',b:'옆 서버 두 대도 <b>PSU 2만 꺼져</b> 있습니다. 세 대의 PSU가 한꺼번에 고장 났을 가능성은 아주 낮습니다. 함께 쓰는 것을 의심합니다.',a:'옆 서버 두 대는 켜져 있지만 <b>PSU 1이 꺼져</b> 있습니다. PSU 2 덕분에 버티고 있습니다.'},
  led:{one:'PSU 1은 초록색, PSU 2는 꺼져 있습니다. 지금은 <b>PSU 1 혼자 서버를 버티고 있으니 절대 건드리지 않습니다.</b> 왜 꺼졌는지는 불빛만으로 알 수 없습니다.',dead:'둘 다 꺼져 있습니다. 전기가 PSU까지 오지 않는 것 같습니다. PSU 두 개가 동시에 고장 나는 일은 드뭅니다.',on:'둘 다 켜져 있습니다. 전기는 서버까지 들어왔습니다. 그렇다면 그 <b>다음</b>에서 막힌 것입니다.'},
  cab:{ok:'선 두 개가 A와 B에 하나씩 나뉘어 있고, PSU 쪽과 PDU 쪽 양끝이 모두 끝까지 꽂혀 있습니다.',l2:'PDU 쪽은 잘 꽂혀 있는데 <b>PSU 2 쪽이 반쯤 빠져</b> 있습니다.',l:'<b>두 선 모두 PSU 쪽이 반쯤 빠져</b> 있습니다.',same:'양끝은 잘 꽂혀 있습니다. 그런데 <b>두 선이 모두 A PDU로</b> 갑니다. 하나는 B로 가야 합니다.'},
  pdu:{ok:'A와 B 모두 화면에 전류가 나옵니다. 전기는 랙까지 잘 오고 있습니다.',b:'<b>B PDU의 화면이 꺼져</b> 있습니다. A는 정상입니다.',a:'<b>A PDU의 화면이 꺼져</b> 있습니다. B는 정상입니다.'},
  sel:{ac:SELL('<b>AC lost</b>는 PSU까지 전기가 오지 않았다는 뜻입니다. PSU가 고장 났다는 말이 아닙니다.',['Power Supply PS2 | Power Supply AC lost | Asserted','Power Unit | Redundancy Lost | Asserted']),fail:SELL('<b>Failure detected</b>는 PSU 자신이 고장이라는 뜻입니다. 전기가 끊긴 것(AC lost)과 다릅니다.',['Power Supply PS2 | Failure detected | Asserted','Power Unit | Redundancy Lost | Asserted']),no:'BMC에 접속되지 않습니다. BMC도 전원선으로 들어오는 전기를 씁니다. 그래서 <b>서버까지 전기가 오지 않는다</b>는 단서가 됩니다.',bmc:SELL('BMC에는 접속됩니다. 서버까지 전기는 들어온 것입니다. BMC에서 전원을 켜 봐도 켜지지 않고, 메인보드의 전압 장치가 고장이라는 기록이 있습니다.',['System Board VRD | Failure detected | Asserted'])}}[c][o]||{label:'이름표가 <b>U18, server01, SRV-7K2M41</b>입니다. 티켓과 같습니다. 똑같이 생긴 옆 서버를 건드리지 않으려고 먼저 확인합니다.',btn:'눌러도 반응이 없습니다. 티켓에 적힌 그대로입니다. 이제 전기가 들어오는 순서대로 봅니다. PDU → 전원선 → PSU → 메인보드'}[c]},
 sum(f,c){const o=this.obs(f,c);return{label:{'':'티켓과 같은 서버'},btn:{'':'반응 없음'},near:{ok:'모두 정상',b:'PSU 2만 꺼짐',a:'PSU 1만 꺼짐'},led:{one:'1은 초록, 2는 꺼짐',dead:'둘 다 꺼짐',on:'둘 다 초록'},cab:{ok:'양끝 정상, A와 B로 나뉨',l2:'PSU 2 쪽이 빠짐',l:'두 선 모두 빠짐',same:'두 선이 모두 A로 감'},pdu:{ok:'A와 B 정상',b:'B 꺼짐',a:'A 꺼짐'},sel:{ac:'PSU 2에 전기가 안 옴(AC lost)',fail:'PSU 2 고장(Failure detected)',no:'BMC 접속 안 됨',bmc:'BMC는 됨, 메인보드 전압 고장'}}[c][o]},
 pre(c,s,x){if(c==='label')s.v.label=1;if(c==='btn'&&!s.fix&&this.F[s.f].sc==='one'){x.say('bad','켜져 있는 서버입니다. 전원 버튼을 누르면 꺼질 수 있습니다. 확인하려고 눌러 보는 버튼이 아닙니다.');return 1}},
 need:['label','조치하기 전에 <b>서버 이름표</b>를 티켓과 맞춰 보세요. 같은 모양의 서버가 세 대입니다. 그림의 흰 이름표를 누르세요.'],
 spot:g=>g.startsWith('pdu')?'pdu':g,
 A:[['seat','전원선을 끝까지 다시 꽂는다'],['psu2','PSU 2를 새것으로 바꾼다'],['psu1','PSU 1을 새것으로 바꾼다'],['split','전원선 하나를 B PDU로 옮긴다'],['call','설비 담당(DCEO)에게 PDU 전원 문제를 알린다'],['board','메인보드 고장으로 보고 교체를 요청한다']],
 danger(f,a){return a==='psu1'&&this.F[f].sc==='one'?'PSU 2가 이미 꺼졌는데 PSU 1을 뽑았습니다. <b>서버가 바로 꺼졌습니다.</b> 전원 작업에서 가장 위험한 실수입니다. 뽑기 전에 <b>남는 쪽이 정상인지</b> 먼저 봐야 합니다. 연습이니 뽑기 전으로 되돌렸습니다.':0},
 no(f,a){const dead=this.F[f].sc==='dead';return{
  seat:{psu:'선은 양끝 모두 잘 꽂혀 있었습니다. 다시 꽂아도 그대로입니다.',feedB:'선은 멀쩡합니다. 전기를 주는 B PDU가 꺼져 있습니다.',sameA:'선은 잘 꽂혀 있습니다. 하지만 둘 다 꺼진 A에서 전기를 받습니다.',board:'선도 정상이고 PSU 불도 켜져 있습니다. 전기는 이미 들어왔습니다.'}[f],
  psu2:f==='board'?'PSU 두 개 모두 초록색입니다. 정상 부품입니다.':'PSU까지 전기가 오지 않고 있습니다. 새것으로 바꿔도 켜지지 않습니다.',
  psu1:f==='board'?'PSU 두 개 모두 초록색입니다. 정상 부품입니다.':'PSU까지 전기가 오지 않고 있습니다. 새것으로 바꿔도 켜지지 않습니다.',
  split:f==='feedB'?'B가 꺼져 있으니 옮길 곳이 없습니다. 그렇다고 두 선을 모두 A에 꽂으면 A까지 끊길 때 서버가 꺼집니다.':'두 선은 이미 A와 B에 나뉘어 있습니다.',
  call:f==='sameA'?'알리는 것은 맞습니다. 하지만 옆 서버들은 같은 상황에서도 켜져 있습니다. <b>이 서버만 꺼진 이유</b>를 고쳐야 합니다.':'PDU는 A와 B 모두 정상입니다. 설비가 아니라 이 서버의 문제입니다.',
  board:dead?'PSU 불이 꺼져 있습니다. 전기가 메인보드까지 가지도 못했습니다. 메인보드는 아직 시험조차 못 한 것입니다.':'서버가 켜져서 일하고 있습니다. 메인보드는 정상입니다.'}[a]},
 verify:['led','sel'],after:(f,c)=>({led:'두 PSU 모두 초록색입니다.',sel:SELL('<b>Fully Redundant</b>는 다시 두 개로 버틴다는 뜻입니다.',['Power Unit | Fully Redundant | Asserted'])})[c],sumAfter:(f,c)=>({led:'PSU 두 개 모두 초록색,',sel:'BMC 기록에 이중화 복구(Fully Redundant)'})[c],
 tip(f,s,l){const n=k=>!s.seen.includes(k);if(!s.v.label)return'가장 먼저 <b>맞는 서버인지</b> 확인합니다. 그림의 흰 이름표를 누르세요.';if(n('near'))return'이 서버만의 문제인지 랙 전체의 문제인지 나누면 볼 곳이 크게 줄어듭니다. <b>옆 서버</b>를 눌러 보세요.';if(n('led'))return'그림의 <b>PSU</b>를 눌러 불빛을 보세요. 전기가 어디까지 왔는지 알 수 있습니다.';if(n('cab'))return'PSU를 의심하기 전에 돈이 안 드는 <b>전원선 양끝</b>부터 봅니다.';if(n('pdu'))return'랙 양옆의 긴 콘센트가 <b>PDU</b>입니다. 화면이 켜져 있는지 보세요.';if(n('sel'))return'<b>BMC 기록</b>은 전기가 안 온 것인지, 부품이 고장 난 것인지를 구분해 줍니다.';return'모두 확인했습니다. 남은 원인에 맞는 조치를 고르세요.'},
 know:[['전기가 들어오는 순서','벽의 전기는 <b>PDU → 전원선 → PSU → 메인보드</b> 순서로 들어옵니다. PDU는 랙 양옆에 세로로 달린 긴 콘센트입니다. 앞에서 막히면 뒤는 모두 꺼집니다. 그래서 앞에서부터 하나씩 확인합니다.'],['PSU가 두 개인 이유','하나가 고장 나거나 한쪽 전기가 끊겨도 서버가 꺼지지 않게 하려는 것입니다. 그래서 하나는 <b>A 전원</b>, 하나는 <b>B 전원</b>에 꽂습니다. 둘 다 같은 쪽에 꽂으면 그쪽이 끊길 때 함께 꺼집니다.']],
 ask:'서버가 켜지지 않습니다. 무엇부터 확인하시겠어요?',
 say30:'먼저 티켓과 이름표를 맞춰 맞는 서버인지 확인하고, 같은 랙의 다른 서버도 꺼졌는지 봅니다. 여러 대라면 PDU나 전원 공급 문제이니 설비 담당에게 알립니다. 이 서버만이라면 전원선 양끝과 PSU 불빛을 보고, BMC에 접속되는지와 기록을 확인합니다. 전기가 안 오면 선과 PDU를, 전기는 오는데 안 켜지면 PSU와 메인보드를 하나씩 시험합니다. 서버는 켜져 있고 PSU 하나만 고장 난 경우라면, 뽑기 전에 남은 PSU가 정상인지 먼저 확인합니다.',
 en:'First, I check the label against the ticket to make sure I’m at the right server, and I see if other servers in the rack are affected. If many are down, it may be the PDU or the power feed, so I tell the facility team. If it’s only this server, I check both ends of the power cords, the PSU lights, and the BMC log, to narrow it down to the cord, the PDU, the power supply, or the motherboard. If the server is still running and only one power supply has failed, I confirm the other one is healthy before I replace it.',
 follow:[['PSU 하나의 불이 꺼졌는데 왜 바로 교체하지 않나요?','전기가 안 오는 것일 수도 있기 때문입니다. 전원선과 PDU, 옆 서버를 먼저 보고, BMC 기록에서 전기가 끊긴 것(AC lost)인지 고장(Failure detected)인지 구분합니다.'],['PSU를 뽑기 전에 꼭 확인할 것은 무엇인가요?','남은 PSU가 정상인지입니다. 하나가 이미 죽었는데 나머지를 뽑으면 서버가 꺼집니다. 번호와 불빛을 두 번 확인하고 한 번에 하나만 바꿉니다.'],['랙 전체가 꺼졌다면 어떻게 하나요?','서버를 하나씩 보지 않습니다. 전원 문제일 가능성이 크니 영향 범위를 확인하고 설비 담당팀(DCEO)에 바로 알립니다. DCO와 DCEO는 맡은 일이 다릅니다.']],
 real:'랙 그림과 기록은 모의입니다. 고장 나면 불이 주황색으로 바뀌는 PSU도 많고, 색의 뜻은 제조사마다 다릅니다. PSU 하나로 서버 전체를 버틸 수 있는지도 서버 구성에 따라 다릅니다.',
 next:f=>'<button data-go="stage">다음: 어느 단계에서 멈췄나</button>'};

// ---------- 어느 단계에서 멈췄나 ----------
const SG=['전원','POST','부팅 장치','OS','로그인'],SCR0=['System Firmware 2.19 (UEFI)','CPU 2 ............... OK'],SCR1=['Memory 128GB ......... OK','Storage controller ... OK'],LOGIN=['Booting from: Disk 0 (server01-os)','GRUB: loading Linux ...','[  OK  ] Reached target Local File Systems','[  OK  ] Started OpenSSH server','','server01 login: _'];
const SCRF={ram:[...SCR0,'Initializing memory ...','ERROR: DIMM_A1 configuration error','System halted. _'],disk:[...SCR0,...SCR1,'Detecting boot devices ...','No bootable device found.','F2 = Setup   F12 = Boot menu _'],grub:[...SCR0,...SCR1,'Booting from: Disk 0 (server01-os)','error: unknown filesystem.','Entering rescue mode...','grub rescue> _'],fstab:[...SCR0,...SCR1,'Booting from: Disk 0 (server01-os)','GRUB: loading Linux ...','[ TIME ] Timed out waiting for device /dev/sdd1','[DEPEND] Dependency failed for /data','You are in emergency mode. _']};SCRF.order=SCRF.disk;
const STN={ram:1,disk:2,order:2,grub:3,fstab:3};
function conpic(s,f){
 const full=s.fix?[...SCR0,...SCR1,...LOGIN]:SCRF[f],n=s.v.n??0,on=n>0,at=!on?-1:n>=full.length?(s.fix?4:STN[f]):n<=2?1:n<=4?(f==='ram'&&!s.fix?1:2):3,end=n>=full.length;
 const strip=`<div class="stg">${SG.map((g,i)=>`<span class="${!on?'':i<at||(i===at&&s.fix&&end)?'d':i===at?(end?'x':'n'):''}">${g}</span>`).join('')}</div>`;
 let body;
 if(s.v.bios){const B=s.v.ord||(s.v.ord=f==='order'&&!s.fix?[['USB',1],['Network (PXE)',1],['Disk 0 (server01-os)',0]]:[['Disk 0 (server01-os)',1],['Network (PXE)',1],['USB',1]]),no=f==='disk'&&!s.fix;
  body=`<div class="bio"><b>SETUP UTILITY</b><div class="parts"><span>CPU</span><b>2</b><span>Memory</span><b>128GB</b><span>Disk 0</span><b>${no?'Not present':'960GB SSD, server01-os'}</b></div><p style="margin-top:12px">Boot order</p>${B.filter(b=>!(no&&b[0].startsWith('Disk'))).map((b,i)=>`<div class="bo"><span>${b[1]?i+1+'.':'—'} ${b[0]}${b[1]?'':' (Disabled)'}</span>${i||!b[1]?`<button data-x="up" data-i="${i}" aria-label="${b[0]} 위로">▲ 위로</button>`:''}</div>`).join('')}<div class="row" style="margin-top:12px"><button data-x="save">저장하고 다시 시작 (F10)</button><button data-x="esc">바꾸지 않고 나가기 (Esc)</button></div></div>`}
 else body=`<pre class="con" aria-label="원격 화면">${on?esc(full.slice(0,n).join('\n')):'<span class="soft">원격 화면이 닫혀 있습니다. 아래에서 “원격 화면 보기”를 누르세요.</span>'}</pre>`;
 return`${strip}<div class="srv"><div class="top"><span>BMC 원격 화면: server01</span><span>${`<i class="led on"></i>`} 전원 켜짐</span></div>${body}</div>`}
const STAGE={id:'stage',pic:conpic,name:'어느 단계에서 멈췄나',book:['bootfail','boot','oob'],h1:'서버가 켜지다가 멈췄습니다',lead:'서버는 <b>전원 → POST → 부팅 장치 → OS → 로그인</b> 순서로 켜집니다. 부품부터 의심하지 말고, <b>어디까지 갔는지</b>를 먼저 봅니다.',
 tk:()=>['T-1071','High','A12, U18','server01이 다시 켜지다가 돌아오지 않습니다. ping도 SSH도 안 됩니다. 전원 불은 들어와 있고, 어제 저녁에 부품 작업이 있었습니다.'],
 C:{scr:'원격 화면',sel:'BMC 기록',bios:'BIOS 설정 화면',bay:'앞면 디스크 칸'},btn:{scr:'원격 화면 보기',sel:'BMC 기록 보기',bios:'BIOS 설정 화면 열기 (F2)',bay:'앞면 디스크 칸 보기'},
 F:{ram:{n:'메모리가 덜 꽂힘',act:'ram',req:['sel'],did:'승인을 받고 서버를 껐습니다. 전원선을 뽑고 손목띠를 찬 뒤, DIMM_A1을 양쪽 걸쇠가 잠길 때까지 다시 꽂고 켰습니다.',why:'POST에서 멈췄으니 OS보다 먼저, 부품 쪽을 봤습니다. 화면과 BMC 기록이 같은 칸을 가리켰습니다. 다시 꽂아도 같다면 메모리를 바꾸고, 그래도 같다면 칸이나 CPU를 의심합니다.'},
  disk:{n:'부팅 디스크가 덜 꽂힘',act:'disk',req:['bios','bay'],did:'디스크를 끝까지 밀어 넣고 손잡이를 잠갔습니다. 불빛이 초록색으로 바뀌어 서버를 다시 시작했습니다.',why:'“부팅할 장치가 없다”는 말은 두 가지 뜻입니다. 디스크가 안 보이거나, 보이는데 순서가 틀린 것입니다. BIOS에서 디스크가 안 보였으니 디스크와 연결 쪽이었습니다.'},
  order:{n:'부팅 순서에서 디스크가 꺼짐',act:'order',req:['bios'],did:'디스크를 켜서 맨 위로 올리고 저장했습니다.',why:'BIOS에서 디스크는 잘 보였지만 부팅 순서에서 꺼져(Disabled) 있었습니다. 부품은 멀쩡하고 설정만 틀린 것입니다. 어제 메인보드를 바꾸면서 설정이 처음 값으로 돌아간 것이 원인이었습니다. 메인보드를 바꾼 뒤에는 설정을 꼭 다시 확인합니다.'},
  grub:{n:'부트로더(GRUB)가 깨짐',act:'os',req:['sel','bios'],did:'담당자에게 “POST 통과, 디스크 인식됨, 부팅 순서 정상, 하드웨어 오류 기록 없음, grub rescue에서 멈춤”이라고 화면과 함께 보냈습니다. 담당자가 부트로더를 복구했습니다.',why:'디스크에서 GRUB까지는 불러왔으니 부팅 장치는 찾은 것입니다. 그다음은 OS 쪽 일입니다. 하드웨어가 정상이라는 근거를 모아서 넘겼기 때문에 담당자가 바로 고칠 수 있었습니다.'},
  fstab:{n:'없는 디스크를 기다림',act:'os',req:['sel','bios'],did:'담당자에게 “하드웨어 정상, /dev/sdd1을 기다리다가 응급 모드로 들어감”이라고 보냈습니다. 담당자가 어제 뺀 디스크를 연결 목록(/etc/fstab)에서 지웠습니다.',why:'리눅스는 켜질 때 /etc/fstab에 적힌 디스크를 모두 연결합니다. 어제 디스크를 빼면서 목록을 고치지 않아, 없는 디스크를 기다리다 멈췄습니다. 부품 작업 뒤에 OS 설정도 함께 봐야 하는 이유입니다.'}},
 obs:(f,c)=>({scr:{ram:'ram',disk:'nodev',order:'nodev',grub:'grub',fstab:'fstab'}[f],sel:{ram:'mem',disk:'drv'}[f]||'none',bios:{ram:'stuck',disk:'no',order:'ord'}[f]||'ok',bay:f==='disk'?'out':'ok'})[c],
 txt(f,c){return{scr:{ram:'메모리를 준비하다가 <b>DIMM_A1</b> 오류로 멈췄습니다. 운영체제는 아직 시작도 못 했습니다.',nodev:'CPU와 메모리는 OK입니다. 그런데 <b>부팅할 장치를 찾지 못했습니다.</b> 디스크가 안 보이는 것일 수도, 순서가 틀린 것일 수도 있습니다.',grub:'디스크를 찾아 <b>GRUB</b>(리눅스를 불러오는 프로그램)까지 왔는데, 파일시스템을 읽지 못해 멈췄습니다.',fstab:'리눅스가 켜지다가 <b>/dev/sdd1</b>이라는 디스크를 기다렸고, 오지 않아 응급 모드로 들어갔습니다.'},
  sel:{mem:SELL('화면과 똑같이 <b>DIMM_A1</b>을 가리킵니다. 서로 다른 두 곳이 같은 말을 합니다.',['Memory DIMM_A1 | Configuration Error | Asserted']),drv:SELL('0번 칸의 <b>디스크가 사라졌다</b>는 기록입니다.',['Drive Slot 0 | Drive Present | Deasserted']),none:'최근 하드웨어 오류 기록이 없습니다. 부품보다 <b>설정이나 운영체제</b> 쪽일 가능성이 커졌습니다.'},
  bios:{stuck:'F2를 눌러도 열리지 않습니다. POST를 통과하지 못해 설정 화면까지 가지도 못합니다.',no:'메모리와 CPU는 보이는데 <b>Disk 0이 없습니다(Not present).</b> 디스크, 연결, 컨트롤러 같은 하드웨어를 봅니다.',ord:'디스크는 잘 보입니다. 그런데 부팅 순서에서 <b>디스크가 꺼져 있습니다(Disabled).</b>',ok:'디스크도 보이고, 부팅 순서도 디스크가 첫 번째입니다. 여기까지는 정상입니다.'},
  bay:{out:'0번 칸 디스크가 <b>덜 들어가 손잡이가 열려</b> 있고 불빛도 꺼져 있습니다.',ok:'0번 칸 디스크의 손잡이가 잠겨 있고 불빛은 초록색입니다.'}}[c][this.obs(f,c)]},
 sum(f,c){return{scr:{ram:'DIMM_A1 오류로 멈춤',nodev:'부팅할 장치 없음',grub:'grub rescue에서 멈춤',fstab:'/dev/sdd1을 기다리다 응급 모드'},sel:{mem:'DIMM_A1 오류',drv:'0번 디스크 사라짐',none:'하드웨어 오류 없음'},bios:{stuck:'열리지 않음',no:'디스크가 안 보임',ord:'디스크는 보이는데 순서에서 꺼져 있음',ok:'디스크와 순서 모두 정상'},bay:{out:'디스크가 덜 들어감',ok:'정상'}}[c][this.obs(f,c)]},
 // 원격 화면은 한 줄씩 나온다. 다 나온 뒤에 근거로 적는다
 pre(c,s,x,look){if(x.busy)return 1;s.v.bios=c==='bios'&&this.obs(s.f,'bios')!=='stuck'||(c==='bios'&&s.fix);if(c==='bios')s.v.ord=null;
  if(c!=='scr'||x.ran)return x.ran=false,0;
  x.busy=true;s.msg=null;s.v.n=0;const N=(s.fix?[...SCR0,...SCR1,...LOGIN]:SCRF[s.f]).length;x.tm=setInterval(()=>{s.v.n++;if(s.v.n>=N){clearInterval(x.tm);x.busy=false;x.ran=true;look('scr')}else x.draw()},420);return 1},
 stage:{at:'scr',t:'어느 단계에서 멈췄나요?',o:[['0','전원'],['1','POST'],['2','부팅 장치'],['3','OS']],
  ok(f,v){const t=STN[f];return +v===t?true:+v===0?'화면에 글자가 나왔습니다. 전기는 잘 들어온 것입니다.':+v<t?{1:'CPU와 메모리는 OK로 통과했습니다. 그다음 줄까지 갔습니다.',2:'“Booting from: Disk 0”이라고 나왔습니다. 부팅할 디스크는 찾은 것입니다.'}[v]:{1:'아직 부품을 검사하는 중이었습니다. 부팅할 디스크를 찾기도 전입니다.',2:'부팅할 디스크를 못 찾았으니 OS는 시작도 못 했습니다.'}[t]},
  yes:f=>({1:'POST입니다. OS보다 먼저라서 <b>부품</b>을 의심합니다. 어느 부품인지 BMC 기록으로 확인하세요.',2:'부팅 장치를 찾는 단계입니다. 이제 <b>BIOS 화면에서 디스크가 보이는지</b>로 나눕니다. 안 보이면 하드웨어, 보이면 순서입니다.',3:'OS 단계입니다. 부품은 여기까지 무사히 왔습니다. 넘기기 전에 하드웨어가 정상이라는 근거를 모으세요.'})[STN[f]]},
 A:[['ram','서버를 끄고 DIMM_A1을 다시 꽂는다'],['disk','0번 칸의 디스크를 끝까지 밀어 넣는다'],['order','BIOS에서 부팅 순서를 바로잡는다'],['os','화면과 확인한 내용을 적어 서비스 담당자에게 넘긴다'],['re','일단 다시 시작해 본다'],['inst','운영체제를 다시 설치한다']],
 danger:(f,a)=>({re:'다시 시작하면 <b>멈춘 화면이 사라져</b> 원인을 찾기 어려워집니다. 화면과 기록을 먼저 남기고, 원인을 고친 다음에 다시 시작합니다.',inst:'다시 설치하면 서버의 설정과 데이터가 지워질 수 있습니다. 내가 정할 일이 아니고, 부품 문제라면 다시 설치해도 똑같이 멈춥니다.'})[a],
 no(f,a){return{ram:'메모리는 POST에서 OK로 통과했습니다. 정상 부품을 건드리려고 서버를 끌 이유가 없습니다.',disk:f==='ram'?'디스크를 찾기도 전에 멈췄습니다. 디스크는 아직 볼 차례가 아닙니다.':'BIOS에서 디스크가 잘 보입니다. 꽂힌 상태는 정상입니다.',order:f==='ram'?'POST를 통과하지 못해 부팅 순서까지 가지도 못했습니다.':f==='disk'?'디스크가 아예 안 보입니다. 순서를 바꿔도 없는 디스크로는 켤 수 없습니다.':'부팅 순서는 이미 디스크가 첫 번째입니다.',os:'OS가 시작되기도 전에 멈췄습니다. 서비스 담당자가 아니라 내가 고칠 하드웨어와 설정 문제입니다.'}[a]},
 do(f,a,s,x){if(a==='order'){s.v.bios=true;s.v.ord=null;x.say('good','BIOS 화면을 열었습니다. <b>▲ 위로</b>를 눌러 디스크를 맨 위로 올리고 <b>저장하고 다시 시작</b>을 누르세요.');return 1}s.v.n=0},
 ui(k,i,s,x){const O=s.v.ord;if(k==='up'){i=+i;if(!O[i][1])O[i][1]=1;if(i){[O[i-1],O[i]]=[O[i],O[i-1]]}x.draw();return}
  s.v.bios=false;if(k==='esc'){s.v.n=s.v.n||0;s.msg=['info','아무것도 바꾸지 않고 나왔습니다.'];return x.draw()}
  if(s.f==='order'&&!s.fix){if(!s.stage||x.left().length>1)return x.say('bad','설정을 바꾸기 전에 근거부터 모으세요. 원격 화면을 보고 멈춘 단계를 고른 다음에 바꿉니다.');if(O[0][0].startsWith('Disk')&&O[0][1]){s.v.n=0;return x.fixed()}s.v.bios=true;return x.say('bad',O.find(b=>b[0].startsWith('Disk'))[1]?'이대로도 켜지기는 합니다. 다만 USB와 네트워크부터 찾느라 늦어지고, 엉뚱한 장치로 켜질 수도 있습니다. <b>디스크를 맨 위로</b> 올리고 다시 저장하세요.':'디스크가 아직 <b>꺼져 있습니다(Disabled).</b> 이대로 다시 켜면 USB와 네트워크만 찾다가 또 멈춥니다. ▲를 눌러 디스크를 켜고 맨 위로 올리세요.')}
  x.say(O[0][0].startsWith('Disk')?'info':'bad',O[0][0].startsWith('Disk')?'바꾼 것이 없습니다. 순서는 원래 맞았습니다.':'순서는 원래 맞았습니다. 근거 없이 설정을 바꾸면 문제가 하나 더 생깁니다. 처음 값으로 되돌렸습니다.')},
 verify:['scr'],after:(f,c)=>c==='scr'?'로그인 화면까지 나왔습니다.':'',sumAfter:()=>'로그인 화면까지 켜지는 것을 원격 화면으로 확인',
 tip(f,s){const n=k=>!s.seen.includes(k);if(n('scr'))return'가장 먼저 <b>원격 화면</b>을 봅니다. 어디까지 갔는지 화면이 알려 줍니다.';if(!s.stage)return'화면에서 OK가 나온 줄은 통과한 단계입니다. <b>마지막 줄</b>이 어느 단계의 말인지 생각해 보세요.';
  if(STN[f]===2&&n('bios'))return'“부팅할 장치가 없다”면 <b>BIOS 화면</b>에서 디스크가 보이는지 확인합니다. 안 보이면 하드웨어, 보이면 순서입니다.';if(f==='disk'&&n('bay'))return'BIOS에 디스크가 없습니다. 이제 실물을 봅니다. <b>앞면 디스크 칸</b>을 확인하세요.';if(n('sel'))return'<b>BMC 기록</b>에 하드웨어 오류가 있는지 보세요. 없다는 것도 중요한 근거입니다.';if(n('bios')&&f!=='ram')return'넘기기 전에 <b>BIOS 화면</b>에서 디스크와 순서가 정상인지 확인하세요.';return'근거가 모였습니다. 원인에 맞는 조치를 고르세요.'},
 know:[['켜지는 다섯 단계','① <b>전원</b>: PSU가 전기를 보냅니다.<br>② <b>POST</b>: 메인보드의 BIOS/UEFI가 CPU와 메모리 같은 부품을 검사합니다.<br>③ <b>부팅 장치</b>: 정해진 순서대로 디스크나 네트워크를 찾습니다.<br>④ <b>OS</b>: GRUB이 리눅스를 불러오고, 리눅스가 서비스를 켭니다.<br>⑤ <b>로그인</b>: 여기까지 나오면 정상입니다.'],['BMC 원격 화면','서버 앞에 모니터를 꽂은 것처럼 멀리서 화면을 봅니다. OS가 켜지기 전 화면도 볼 수 있어서, SSH가 안 될 때 가장 먼저 씁니다. <b>다시 시작하기 전에 화면부터</b> 봅니다.']],
 ask:'서버가 부팅되지 않습니다. 어떻게 원인을 찾으시겠어요?',
 say30:'먼저 어느 단계에서 멈췄는지 확인합니다. BMC 원격 화면으로 전원, POST, 부팅 장치, OS 가운데 어디까지 갔는지 봅니다. POST에서 멈추면 BMC 기록에서 어떤 부품인지 찾습니다. 부팅 장치가 없다고 나오면 BIOS 화면에서 디스크가 보이는지 봅니다. 안 보이면 디스크와 연결을, 보이면 부팅 순서를 확인합니다. OS에서 멈췄다면 하드웨어가 정상이라는 근거와 화면을 정리해 담당자에게 넘깁니다. 고친 뒤에는 로그인 화면까지 켜지는지 확인합니다.',
 en:'First, I find where the boot process stopped: power, POST, boot device, or the OS. I use the BMC remote console to see the screen. If it stopped at POST, I check the event log to find the failed part. If it says there is no bootable device, I open the BIOS and check if the disk is detected. If not, it’s a hardware problem. If it is, I check the boot order. If the OS fails to start, I collect the evidence and pass it to the owner.',
 follow:[['BIOS와 POST는 무엇이 다른가요?','BIOS/UEFI는 메인보드에 저장된 프로그램이고, POST는 그 프로그램이 처음에 하는 부품 검사입니다.'],['BIOS에서 디스크가 안 보이면요?','디스크가 덜 꽂혔는지, 불빛이 들어오는지 봅니다. 하나만 안 보이면 그 디스크를, 여러 개가 한꺼번에 안 보이면 케이블이나 RAID 카드 같은 공통 부품을 의심합니다.'],['메인보드를 바꾼 뒤에 확인할 것은요?','BIOS/UEFI와 BMC의 버전, 부팅 순서 같은 설정, 메모리 용량과 디스크가 모두 보이는지 확인합니다.']],
 real:'화면의 글자는 제조사마다 다르고, POST 초반에 멈추면 화면이 아예 안 나올 수도 있습니다. 그때는 불빛과 BMC 기록을 봅니다. 여기서는 원인을 하나씩만 넣었습니다.',
 next:f=>({ram:'<button data-go="ecc">진짜 리눅스에서: 메모리 오류 경보</button>',disk:'<button data-go="raid">진짜 리눅스에서: RAID 디스크 교체</button>',fstab:'<button data-go="slow">진짜 리눅스에서: 느린 디스크 빼기</button>'})[f]||'<button data-go="ssh">진짜 리눅스에서: SSH가 안 될 때</button>'};

// ---------- 서버 과열 ----------
function heatpic(s,f){
 const fx=s.fix,seen=c=>s.seen.includes(c)||fx,room=f==='room'&&!fx,gap=f==='blank'&&!fx,cab=f==='block'&&!fx,me=f==='room'||f==='blank'?(f==='room'?35:36):f==='block'?24:23,row=(y,u,n,k,inl,cpu,a,b)=>`<g data-p="${k}" role="button" tabindex="0" aria-label="${n}"><rect x="250" y="${y}" width="380" height="70" rx="8" fill="${k==='body'?'#26313B':'#1C262F'}" stroke="${k==='body'?'#7CC4F5':'#46586A'}" stroke-width="${k==='body'?3:2}"/>${T(268,y+30,`${u} · ${n}`,'font-size="17" style="font-weight:700"')}${T(268,y+54,b?`CPU ${cpu}도`:'CPU 온도: 아직 안 봄',`font-size="15" ${b&&cpu>=80?'style="fill:#FFB59F;font-weight:700"':''}`)}</g>${a?`<g pointer-events="none">${T(168,y+42,`${inl}도`,`text-anchor="middle" font-size="20" style="font-weight:700;fill:${inl>=32?'#FFB59F':'#A9D3EF'}"`)}</g>`:''}<path d="M206 ${y+35}h34M640 ${y+35}h34" stroke="#8FA0AC" stroke-width="4" marker-end="url(#ar)"/>`;
 const cpu=fx?52:{fan:88,paste:91,block:84,blank:82,room:80}[f],o=room?35:23,oc=room?79:52;
 return`<svg class="benchsvg" viewBox="0 0 880 430" aria-label="랙을 옆에서 본 그림"><defs><marker id="ar" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8z" fill="#8FA0AC"/></marker><marker id="ar2" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="3.4" markerHeight="3.4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#F58A6C"/></marker></defs>
 <g data-p="front" role="button" tabindex="0" aria-label="랙 앞면"><rect x="16" y="16" width="200" height="398" rx="10" fill="#15283A"/>${T(116,44,'찬 통로 (랙 앞)','text-anchor="middle" font-size="16" style="fill:#A9D3EF;font-weight:700"')}</g>
 <g data-p="back" role="button" tabindex="0" aria-label="랙 뒷면"><rect x="664" y="16" width="200" height="398" rx="10" fill="#3A221D"/>${T(764,44,'더운 통로 (랙 뒤)','text-anchor="middle" font-size="16" style="fill:#FFB59F;font-weight:700"')}</g>
 ${row(66,'U21','server03','near',o,oc,seen('near'),seen('near'))}${row(152,'U18','server01','body',fx?23:me,cpu,seen('sen'),seen('sen'))}
 <g data-p="front" role="button" tabindex="0" aria-label="U17 빈 칸"><rect x="250" y="238" width="380" height="70" rx="8" fill="${gap&&seen('front')?'none':'#10181F'}" stroke="#46586A" stroke-width="2" ${gap&&seen('front')?'stroke-dasharray="8 7"':''}/>${T(440,280,!seen('front')?'U17 · 서버 없는 칸':gap?'U17 · 뻥 뚫려 있음':'U17 · 빈 칸 (덮개 있음)','text-anchor="middle" font-size="16"').replace('y="280"',gap&&seen('front')?'y="261"':'y="280"')}</g>
 ${gap&&seen('front')?'<path d="M700 273H190V205" stroke="#F58A6C" stroke-width="6" fill="none" stroke-dasharray="12 8" marker-end="url(#ar2)"/>'+T(440,299,'뒤의 더운 공기가 앞으로 돌아온다','text-anchor="middle" font-size="14" style="fill:#FFB59F"'):''}
 ${row(324,'U15','server02','near',o,oc,seen('near'),seen('near'))}
 ${cab&&seen('back')?'<g pointer-events="none"><path d="M652 150c30 10 -10 24 22 34s-12 22 14 34M664 146c34 14 -8 22 20 36s-4 26 8 38M680 148c20 18 -14 26 10 40s-10 20 4 32" stroke="#8FA0AC" stroke-width="8" fill="none"/></g>'+T(764,246,'케이블 뭉치','text-anchor="middle" font-size="15"'):''}</svg>`}
const HS=(a,b,i,fan)=>[['CPU1 Temp',a],['CPU2 Temp',b],['Inlet Temp',i]].map(([n,v])=>`${n.padEnd(11)}| ${String(v).padStart(5)} degrees C | ${v>=80||(n[0]==='I'&&v>=33)?'cr':'ok'}`).concat(fan).join('\n');
const FANS=(a,b)=>[`FAN1        | ${String(a).padStart(5)} RPM       | ok`,`FAN2        | ${String(a).padStart(5)} RPM       | ok`,`FAN3        | ${String(b).padStart(5)} RPM       | ${b?'ok':'cr'}`];
const HEAT={id:'heat',pic:heatpic,wide:'옆으로 밀면 랙 뒤쪽이 보입니다.',name:'서버 과열',book:['oob','logs'],h1:'서버 온도가 높다는 경고가 떴습니다',lead:'<b>이 서버만의 문제인지, 주변 전체의 문제인지</b>부터 나눕니다. 그다음 공기가 지나는 길을 앞에서 뒤로 따라갑니다.',
 tk:()=>['T-1074','High','A12, U18','server01의 CPU 온도가 위험 수준이라는 경고가 왔습니다. 서비스는 아직 되지만 느려졌습니다. 꺼지기 전에 원인을 찾아 주세요.'],
 C:{sen:'BMC 센서',near:'주변 서버',front:'랙 앞면',back:'랙 뒷면'},btn:{sen:'BMC 센서 보기',near:'주변 서버 온도 보기',front:'랙 앞면 보기',back:'랙 뒷면 보기'},
 F:{fan:{n:'팬 고장',act:'fan',did:'새 팬을 손에 들고 준비한 뒤, 서버를 켠 채로 FAN3만 바꿨습니다.',why:'들어오는 공기는 시원한데 팬 하나가 0 RPM이었습니다. 식힐 바람이 모자라 두 CPU가 함께 뜨거워졌습니다.',req:['near']},
  paste:{n:'CPU 1의 방열판 문제',act:'paste',did:'담당자의 승인을 받아 서버를 끄고 전원선을 뽑았습니다. 손목띠를 차고 CPU 1의 방열판을 떼어, 옛 서멀 페이스트를 닦고 새로 바른 뒤 대각선 순서로 고르게 조였습니다.',why:'팬도 공기도 정상인데 CPU 하나만 뜨거웠습니다. 바람은 오는데 그 CPU의 열이 방열판으로 건너가지 못한 것입니다.',req:['near']},
  block:{n:'뒤쪽 바람길이 막힘',act:'cable',did:'케이블을 옆으로 정리해 묶고 배기구를 열었습니다. 꽂힌 선은 하나도 뽑지 않았습니다.',why:'찬 공기가 들어와도 더운 공기가 나갈 길이 없었습니다. 팬이 최고 속도로 도는데도 뜨거운 것이 단서였습니다.',req:['back']},
  blank:{n:'빈 칸 덮개가 없음',act:'panel',did:'랙 앞면의 빈 칸에 덮개(블랭킹 패널)를 끼워, 더운 공기가 앞으로 돌아오지 못하게 막았습니다.',why:'서버를 뺀 자리를 막지 않아, 뒤의 더운 공기가 빈 칸으로 앞에 돌아왔습니다. 바로 위의 server01이 그 공기를 다시 마신 것입니다. 부품은 모두 정상이었습니다.',req:['front']},
  room:{n:'방의 냉각 문제',act:'call',did:'설비 담당에게 랙 번호, 들어오는 공기 온도, 영향받는 서버 수를 바로 알렸습니다. 담당자가 냉각 장치를 고쳤고 찬 통로의 온도가 내려갔습니다.',why:'들어오는 공기부터 뜨거웠고 주변 서버도 모두 같았습니다. 서버를 고쳐서 해결할 수 있는 일이 아닙니다. 이럴 때 빨리 알리는 것이 DCO의 역할입니다.',req:['near']}},
 obs:(f,c)=>({sen:{fan:'fan',paste:'one',block:'max',blank:'in',room:'in'}[f],near:f==='room'?'hot':'ok',front:f==='blank'?'gap':'ok',back:f==='block'?'cab':'ok'})[c],
 txt(f,c){return{sen:{fan:SELP(HS(88,86,23,FANS(13100,0)))+'두 CPU가 모두 뜨겁고 <b>FAN3이 0 RPM</b>입니다. 들어오는 공기(Inlet)는 23도로 시원합니다.',one:SELP(HS(91,55,23,FANS(9800,9800)))+'<b>CPU1만</b> 뜨겁습니다. 팬도 들어오는 공기도 정상입니다.',max:SELP(HS(84,83,24,FANS(13100,13100)))+'팬이 모두 <b>최고 속도</b>로 도는데도 두 CPU가 뜨겁습니다. 들어오는 공기는 시원합니다.',in:SELP(HS(f==='room'?80:82,f==='room'?79:81,f==='room'?35:36,FANS(13100,13100)))+'<b>들어오는 공기(Inlet)부터</b> 뜨겁습니다. 서버 안이 아니라 서버 앞의 공기가 문제입니다.'},
  near:{hot:'위아래 서버도, 옆 랙도 들어오는 공기가 모두 <b>34~36도</b>입니다. 이 서버만의 문제가 아닙니다.',ok:'위아래 서버와 옆 랙은 들어오는 공기 23도, CPU 52도로 정상입니다. <b>이 자리만</b>의 문제입니다.'},
  front:{gap:'server01 바로 아래 <b>빈 칸에 덮개가 없습니다.</b> 뒤의 더운 공기가 그 구멍으로 앞에 돌아오고 있습니다.',ok:'앞을 막은 물건도 없고, 빈 칸에는 덮개가 끼워져 있습니다.'},
  back:{cab:'<b>케이블 뭉치가 server01의 배기구를 막고</b> 있습니다. 더운 공기가 빠져나가지 못합니다.',ok:'배기구 앞이 비어 있습니다. 더운 공기가 잘 나오고 있습니다.'}}[c][this.obs(f,c)]},
 sum(f,c){return{sen:{fan:'FAN3 0 RPM, 들어오는 공기 정상',one:'CPU1만 뜨거움, 팬 정상',max:'팬이 최고 속도인데도 뜨거움',in:'들어오는 공기부터 뜨거움'},near:{hot:'주변도 모두 뜨거움',ok:'주변은 정상'},front:{gap:'빈 칸에 덮개 없음',ok:'막힌 곳 없음'},back:{cab:'케이블이 배기구를 막음',ok:'막힌 곳 없음'}}[c][this.obs(f,c)]},
 spot:g=>g==='body'?'sen':g,
 A:[['fan','켠 채로 멈춘 팬을 새것으로 바꾼다'],['paste','승인을 받고 끈 뒤, 방열판과 서멀 페이스트를 다시 장착한다'],['cable','뒤쪽 케이블을 정리해 배기구를 연다'],['panel','빈 칸에 덮개(블랭킹 패널)를 끼운다'],['call','설비 담당(DCEO)에게 바로 알린다'],['re','서버를 껐다가 다시 켠다']],
 danger:(f,a)=>a==='re'?'껐다 켜면 잠깐 식지만 원인이 그대로라 다시 뜨거워집니다. 그사이 서비스도 멈춥니다. 원인부터 찾습니다.':0,
 no:(f,a)=>({fan:'BMC 센서를 보면 팬은 모두 돌고 있습니다. 정상인 팬을 빼면 그동안 더 뜨거워집니다.',paste:'CPU 하나만 뜨거운 것이 아닙니다. 방열판보다 공기 쪽을 봅니다. 게다가 이 작업은 서버를 꺼야 합니다.',cable:'뒤쪽 배기구는 막혀 있지 않습니다.',panel:'빈 칸에는 이미 덮개가 있습니다.',call:'주변 서버는 모두 정상입니다. 방의 냉각은 잘 되고 있으니 이 서버와 이 자리의 문제입니다.'})[a],
 verify:['sen'],after:(f,c)=>c==='sen'?SELP(HS(52,51,23,FANS(7200,7200)))+'온도가 정상으로 내려왔습니다.':'',sumAfter:()=>'BMC 센서에서 CPU 52도, 들어오는 공기 23도로 내려온 것을 확인',
 tip(f,s){const n=k=>!s.seen.includes(k);if(n('sen'))return'가장 먼저 <b>BMC 센서</b>를 봅니다. CPU 온도, 팬 속도, 들어오는 공기(Inlet) 세 가지를 비교하세요.';if(n('near'))return'이 서버만 뜨거운지 <b>주변 서버</b>와 비교하세요. 주변도 뜨거우면 설비 문제입니다.';if(n('front'))return'찬 공기가 들어오는 <b>랙 앞면</b>을 보세요. 막힌 곳이나 뚫린 빈 칸이 있을 수 있습니다.';if(n('back'))return'더운 공기가 나가는 <b>랙 뒷면</b>을 보세요.';return'근거가 모였습니다. 원인에 맞는 조치를 고르세요.'},
 know:[['공기가 지나는 길','찬 공기는 랙 <b>앞</b>에서 들어와 디스크, 팬, CPU를 지나 <b>뒤</b>로 나갑니다. 앞은 찬 통로, 뒤는 더운 통로입니다. 길이 막히거나 더운 공기가 앞으로 돌아오면 뜨거워집니다.'],['센서에서 볼 세 가지','· <b>Inlet Temp</b>: 들어오는 공기. 뜨거우면 서버 밖의 문제입니다.<br>· <b>FAN</b>: 0 RPM이면 멈춘 것입니다.<br>· <b>CPU Temp</b>: 둘 다 뜨거운지 하나만 뜨거운지 봅니다.']],
 ask:'서버 과열 경고가 떴습니다. 원인은 무엇이고, 어떻게 확인하시겠어요?',
 say30:'먼저 BMC에서 CPU 온도와 팬 속도, 들어오는 공기의 온도를 봅니다. 주변 서버도 뜨거운지 비교해서, 여러 대라면 냉각 설비 문제로 보고 설비 담당에게 바로 알립니다. 이 서버만이라면 멈춘 팬이 있는지, 앞뒤 바람길이 막혔는지, 빈 칸에 덮개가 있는지 봅니다. CPU 하나만 뜨거우면 방열판과 서멀 페이스트를 의심합니다. 고친 뒤에는 온도가 정상으로 내려갔는지 확인합니다.',
 en:'First, I check the BMC for the CPU temperature, the fan speed, and the inlet temperature. Then I check if nearby servers are hot too. If many servers are hot, it’s a cooling problem, so I tell the facility team right away. If it’s only this server, I look for a failed fan, blocked airflow, or a missing blanking panel. If only one CPU is hot, I suspect the heatsink or the thermal paste. After the fix, I confirm that the temperature goes down.',
 follow:[['빈 칸 덮개(블랭킹 패널)는 왜 끼우나요?','빈 칸이 뚫려 있으면 뒤의 더운 공기가 앞으로 돌아와 찬 공기와 섞입니다. 덮개로 막아야 찬 공기가 서버로만 지나갑니다.'],['뜨거우면 서버는 어떻게 되나요?','CPU가 스스로 속도를 낮춥니다(throttling). 그래서 먼저 느려지고, 더 뜨거워지면 부품을 지키려고 꺼집니다.'],['DCO와 DCEO는 어떻게 나뉘나요?','DCO는 서버와 네트워크 장비를, DCEO는 전력과 냉각 설비를 맡습니다. 들어오는 공기가 뜨거우면 DCEO에 알릴 일입니다.']],
 real:'온도와 그림은 모의입니다. 위험으로 보는 온도는 서버마다 다르고, 원인이 두 가지 겹치는 경우도 있습니다. 켠 채로 팬을 바꿀 수 있는지는 설명서를 확인합니다.',
 next:f=>'<button data-go="reboot">진짜 리눅스에서: 과열로 꺼진 서버</button>'};

// ---------- 맞는 부품 고르기 ----------
const HOT=[['hot','켠 채로 바꾼다'],['cold','서버를 끄고 바꾼다']];
const PICK=[
 {t:'디스크: 똑같은 것이 있을 때',w:'RAID 6으로 묶인 서버의 3번 디스크가 고장 났습니다. 앞면은 모두 비슷해 보입니다.',old:['고장 난 디스크','4TB HDD','SAS 12Gb/s','3.5인치, 7,200RPM'],
  o:[[['4TB HDD','SATA 6Gb/s','3.5인치, 7,200RPM'],'용량과 모양은 같지만 <b>연결 방식이 SATA</b>입니다. SAS 자리에 꽂히기는 해도, 같은 RAID 안에 SAS와 SATA를 섞지 못하는 경우가 많습니다.'],[['2TB HDD','SAS 12Gb/s','3.5인치, 7,200RPM'],'연결 방식은 맞지만 <b>용량이 작습니다.</b> 빠진 4TB의 내용을 2TB에 채울 수 없어 복구가 시작되지 않습니다.'],[['4TB HDD','SAS 12Gb/s','3.5인치, 7,200RPM'],1],[['3.84TB SSD','NVMe U.2','2.5인치'],'연결 방식도 크기도 다릅니다. 용량도 4TB보다 조금 작습니다.']],
  good:'연결 방식, 크기, 용량, 회전 속도까지 모두 같습니다. 부품 번호까지 같으면 가장 좋습니다.',h:'hot',hy:'앞면 디스크는 보통 켠 채로 바꿉니다(핫스왑). 뽑기 전에 RAID가 버티고 있는지와 칸 번호를 확인합니다.',hn:'끌 수도 있지만, 그러면 서비스가 멈춥니다. 앞면 디스크는 보통 켠 채로 바꾸도록 만들어져 있습니다.'},
 {t:'디스크: 똑같은 것이 없을 때',w:'RAID로 묶인 데이터베이스 서버의 SSD 하나가 고장 났습니다. 같은 제품은 재고가 없습니다.',old:['고장 난 디스크','3.84TB SSD','NVMe','U.2, 2.5인치'],
  o:[[['3.84TB SSD','SATA 6Gb/s','2.5인치'],'모양은 비슷하지만 <b>SATA</b>입니다. NVMe 전용 자리에서는 인식되지 않습니다.'],[['3.84TB SSD','NVMe','M.2'],'연결 방식은 같지만 <b>모양이 M.2</b>입니다. 앞면 2.5인치 칸에 꽂을 수 없습니다. 모양과 연결 방식은 따로 봐야 합니다.'],[['1.92TB SSD','NVMe','U.2, 2.5인치'],'용량이 작아서 빠진 내용을 다 채울 수 없습니다.'],[['7.68TB SSD','NVMe','U.2, 2.5인치'],1]],
  good:'연결 방식과 모양이 같고 용량은 더 큽니다. RAID에서는 <b>같거나 더 큰</b> 디스크로 바꿀 수 있습니다. 남는 용량은 보통 쓰지 못합니다. 다른 제품이니 써도 되는지 확인을 받습니다.',h:'hot',hy:'앞면 U.2 디스크도 보통 켠 채로 바꿉니다. NVMe는 뽑기 전에 운영체제에서 먼저 빼야 하는 서버도 있어 설명서를 확인합니다.',hn:'앞면 디스크는 보통 켠 채로 바꿉니다. 서비스를 멈출 필요가 없습니다.'},
 {t:'메모리',w:'DIMM_B2에서 고쳐지는 오류(CE)가 계속 늘어 바꾸기로 했습니다.',old:['바꿀 메모리','32GB','DDR4-3200 ECC','RDIMM (서버용)'],
  o:[[['32GB','DDR4-3200','UDIMM (데스크톱용)'],'용량과 속도는 같지만 <b>데스크톱용</b>입니다. 서버용(RDIMM)과 섞어 쓸 수 없고 오류를 고치는 ECC도 없습니다.'],[['32GB','DDR5-4800 ECC','RDIMM (서버용)'],'<b>DDR5</b>는 홈의 위치가 달라 DDR4 칸에 들어가지 않습니다. 억지로 누르면 칸이 부서집니다.'],[['32GB','DDR4-3200 ECC','RDIMM (서버용)'],1],[['16GB','DDR4-3200 ECC','RDIMM (서버용)'],'꽂히기는 하지만 <b>용량이 줄어</b> 주문한 것과 달라집니다. 짝이 안 맞아 느려지거나 켜지지 않는 서버도 있습니다.']],
  good:'종류, 용량, 속도, 서버용 여부가 모두 같습니다.',h:'cold',hy:'메모리는 끄고 바꿉니다. 승인을 받아 정상 종료하고, 전원선을 뽑고, 손목띠를 찬 다음에 만집니다.',hn:'메모리는 운영체제가 지금 쓰고 있는 책상입니다. 켠 채로 뽑으면 서버가 바로 멈추고 부품도 망가질 수 있습니다.'},
 {t:'전원장치(PSU)',w:'PSU 2의 고장이 확인됐습니다. PSU 1은 초록색입니다.',old:['고장 난 PSU','1100W','R640 서버용','AC 200-240V'],
  o:[[['750W','R640 서버용','AC 200-240V'],'<b>출력이 다릅니다.</b> 서로 다른 출력을 섞으면 이중화가 되지 않거나 오류가 나는 서버가 많습니다.'],[['1100W','다른 회사 서버용','AC 200-240V'],'출력은 같아도 <b>모양과 커넥터가 달라</b> 들어가지 않습니다.'],[['1100W','R640 서버용','DC -48V'],'모델은 같지만 <b>직류(DC) 전원용</b>입니다. 이 랙에는 교류(AC)가 들어옵니다.'],[['1100W','R640 서버용','AC 200-240V'],1]],
  good:'출력, 서버 모델, 입력 전원이 모두 같습니다.',h:'hot',hy:'PSU가 두 개이고 나머지가 정상이면 켠 채로 바꿉니다. 뽑기 전에 남는 쪽의 초록불을 꼭 확인합니다.',hn:'PSU 1이 정상이니 끌 필요가 없습니다. 끄지 않고 바꾸려고 두 개를 꽂은 것입니다.'},
 {t:'광모듈',w:'서버와 랙 위 스위치 사이의 광모듈이 고장 났습니다. 케이블은 물색 멀티모드(OM4)이고 길이는 5m입니다.',old:['고장 난 광모듈','SFP+ 10G','SR, 850nm','멀티모드용'],
  o:[[['SFP+ 10G','LR, 1310nm','싱글모드용'],'모양은 같지만 <b>싱글모드용</b>입니다. 멀티모드 케이블과 맞지 않고 반대쪽 모듈과 빛의 색(파장)도 다릅니다.'],[['QSFP28 100G','SR4, 850nm','멀티모드용'],'<b>크기가 더 커서</b> SFP+ 구멍에 들어가지 않습니다.'],[['SFP+ 10G','SR, 850nm','멀티모드용'],1],[['SFP28 25G','SR, 850nm','멀티모드용'],'모양은 똑같지만 <b>25G용</b>입니다. 10G 포트에서는 동작하지 않는 경우가 많습니다.']],
  good:'모양, 속도, 파장, 케이블 종류가 모두 같습니다. <b>SR은 짧은 거리(멀티모드), LR은 먼 거리(싱글모드)</b>로 기억하세요.',h:'hot',hy:'광모듈은 켠 채로 바꿀 수 있게 만들어졌습니다. 다만 그 선의 통신은 끊기니 승인을 받습니다. 빛이 나오는 구멍은 들여다보지 않습니다.',hn:'광모듈은 켠 채로 바꿀 수 있습니다. 서버를 끄면 멀쩡한 서비스까지 모두 멈춥니다.'},
 {t:'광케이블',w:'2km 떨어진 옆 건물과 잇는 선이 끊겼습니다. 양쪽 모듈은 10G LR, 1310nm이고 단자는 LC입니다.',old:['필요한 선','2km','LR, 1310nm','단자 LC'],
  o:[[['OM4 멀티모드','물색','LC-LC'],'멀티모드는 빛이 여러 갈래로 퍼져 <b>수백 미터까지만</b> 갑니다. LR 모듈과도 맞지 않습니다.'],[['OS2 싱글모드','노란색','LC-LC'],1],[['OS2 싱글모드','노란색','MPO-MPO'],'싱글모드는 맞지만 <b>단자가 다릅니다.</b> MPO는 여러 가닥을 한 번에 꽂는 넓은 단자입니다.'],[['DAC 구리선','검은색','SFP+ 일체형'],'구리선은 <b>몇 미터</b>까지만 씁니다. 같은 랙 안을 이을 때 씁니다.']],
  good:'먼 거리는 빛의 길이 가는 <b>싱글모드(OS2, 노란색)</b>입니다. 색은 보통 이렇지만 회사마다 다를 수 있어 피복에 적힌 글자를 확인합니다.',hq:'선을 꽂기 전에 먼저 할 일은 무엇일까요?',ho:[['hot','단자를 검사하고 닦는다'],['cold','단자를 눈으로 들여다봐서 빛을 확인한다']],h:'hot',hy:'먼지 하나가 빛을 막습니다. 새 선도 검사하고 닦은 다음에 꽂습니다.',hn:'절대 안 됩니다. 눈에 안 보이는 빛이라도 눈을 다치게 할 수 있습니다. 빛은 측정기나 ethtool -m으로 확인합니다.'}];
function openPick(){
 document.title='맞는 부품 고르기';const s={i:0,ok:false,h:false,bad:[],msg:null,miss:0,ord:null},x=X={s},say=(a,b)=>{s.msg=[a,b];draw();$('#say')?.scrollIntoView({block:'nearest',behavior:'smooth'})};
 const lab=(l,h)=>`<span class="lbl spec">${h?`<i>${h}</i>`:''}${l.map((t,i)=>i?`<span>${t}</span>`:`<b>${t}</b>`).join('')}</span>`;
 function draw(){const r=PICK[s.i],head=`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>${r?'창고에서 맞는 부품을 고르세요':'맞는 부품을 모두 골랐습니다'}</h1>${bookBtn(['disk','raid','net'])}<span class="soft" id="cnt">${Math.min(s.i+1,PICK.length)} / ${PICK.length}</span></div>`;
  if(!r){const d=mem.get('done',{});d.pick={h:0,m:s.miss};mem.set('done',d);
   return paint(head+`<div class="card" style="margin-top:16px"><div class="sec" style="border:0;padding:0"><h3>고르는 기준을 정리하면</h3><div class="parts" style="max-width:52em"><b>디스크</b><span>연결 방식(SATA, SAS, NVMe) → 모양 → 같거나 더 큰 용량</span><b>메모리</b><span>DDR 세대 → 서버용(RDIMM, ECC) → 용량과 속도</span><b>PSU</b><span>서버 모델 → 출력(W) → 교류인지 직류인지</span><b>광모듈</b><span>모양(SFP+, SFP28, QSFP28)과 속도 → SR 또는 LR</span><b>광케이블</b><span>멀티모드 또는 싱글모드 → 단자(LC, MPO) → 길이</span></div></div><div class="sec"><h3>켠 채로 바꿀 수 있나</h3><p><b>보통 켠 채로</b>: 앞면 디스크, 이중화된 PSU, 광모듈, 일부 팬. <b>끄고</b>: 메모리, CPU, 메인보드. 모델마다 다르니 설명서를 먼저 확인합니다.</p></div>${talk(PICKT)}${hwRefs('pick')}<div class="sec"><h3>실제와 다른 점</h3><p>라벨은 연습용으로 줄인 것입니다. 실제로는 부품 번호(P/N)로 맞는지 확인하는 것이 가장 확실하고, 바꿔도 되는 부품 목록은 회사와 제조사가 정합니다.</p></div><div class="sec row"><button class="go" data-go="hwraid">진짜 리눅스에서: 고장 난 디스크 찾아 교체하기</button><button data-re="1">처음부터 다시</button><button data-go="home">처음 화면으로</button></div></div>`)}
  s.ord??=r.o.map((_,i)=>i).sort(()=>Math.random()-.5);
  paint(`${head}<div class="lab"><div class="stack"><div class="card"><h2>${r.t}</h2><p>${r.w}</p><div>${lab(r.old.slice(1),r.old[0])}</div><details class="know"${s.i?'':' open'}><summary>먼저 알기: 라벨에서 볼 것</summary><div>용량만 보고 고르면 틀립니다. <b>① 연결 방식 ② 모양 ③ 용량</b> 순서로 봅니다. 앞의 것이 안 맞으면 뒤는 볼 필요가 없습니다. 마지막에 <b>켠 채로 바꿔도 되는지</b>를 확인합니다.</div></details>${hwRefs('pick')}</div></div>
  <div class="right"><div class="srv"><div class="top"><span>창고 선반: 라벨을 읽고 하나를 고르세요</span></div><div class="shelf">${s.ord.map(i=>`<button data-o="${i}" class="${s.ok&&r.o[i][1]===1?'o':s.bad.includes(i)?'x':''}"${s.ok||s.bad.includes(i)?' disabled':''}>${lab(r.o[i][0])}</button>`).join('')}</div></div>
  <div id="say" class="fb ${s.msg?.[0]||''}" ${s.msg?'':'hidden'}>${s.msg?`<b class="k">${{bad:'다시 생각해 보세요',good:'맞습니다'}[s.msg[0]]}</b>${s.msg[1]}`:''}</div>
  ${s.ok&&!s.h?`<div class="card"><h3>${r.hq||'이 부품은 어떻게 바꿀까요?'}</h3><div class="row">${(r.ho||HOT).map(h=>`<button data-h="${h[0]}">${h[1]}</button>`).join('')}</div></div>`:''}${s.h?`<div><button class="go" data-nx="1">${s.i<PICK.length-1?'다음 부품':'정리하기'}</button></div>`:''}</div></div>`)}
 x.click=b=>{const d=b?.dataset,r=PICK[s.i];if(!d)return;if(d.re)return again(openPick);
  if(d.o!==undefined){const o=r.o[+d.o];if(o[1]===1){s.ok=true;return say('good',r.good)}s.bad.push(+d.o);s.miss++;return say('bad',o[1])}
  if(d.h){if(d.h===r.h){s.h=true;return say('good',r.hy)}s.miss++;return say('bad',r.hn)}
  if(d.nx){Object.assign(s,{i:s.i+1,ok:false,h:false,bad:[],msg:null,ord:null});draw();scrollTo(0,0)}};
 draw();
}
const PICKT={id:'pick',ask:'고장 난 디스크를 교체할 때 새 디스크는 어떻게 고르나요?',say30:'용량만 보지 않습니다. 먼저 연결 방식이 SATA, SAS, NVMe 가운데 무엇인지 맞추고, 모양과 크기를 확인합니다. RAID라면 용량은 같거나 더 커야 복구가 됩니다. 가능하면 부품 번호까지 같은 것을 씁니다. 교체하기 전에 티켓과 시리얼 번호를 맞추고, 켠 채로 바꿀 수 있는 부품인지 설명서에서 확인합니다.',
 en:'I don’t look only at the capacity. First, I match the interface: SATA, SAS, or NVMe. Then I check the form factor. In a RAID array, the new disk must be the same size or larger. If I can, I use the same part number. Before I replace it, I check the serial number against the ticket, and I confirm in the manual that the part is hot-swappable.',
 follow:[['SATA, SAS, NVMe는 어떻게 다른가요?','SATA는 싸고 용량이 큰 디스크에, SAS는 연결 통로가 두 개라 안정성이 중요한 기업용에, NVMe는 PCIe로 바로 연결되어 가장 빠른 SSD에 씁니다.'],['HDD와 SSD는 어떻게 다른가요?','HDD는 돌아가는 원판에 저장해 싸고 용량이 큽니다. SSD는 반도체에 저장해 빠르고 충격에 강합니다. 이것은 디스크의 종류이고, SATA나 NVMe는 연결 방식이라 따로 봅니다.'],['싱글모드와 멀티모드는 어떻게 다른가요?','싱글모드는 빛의 길이 가늘어 수 km까지 가고 보통 노란색입니다. 멀티모드는 굵어서 수백 미터까지이고 보통 물색입니다. 광모듈과 케이블의 종류가 맞아야 합니다.']]};

// 처음 화면의 순서: 조립 → 켜지지 않을 때 → 서버에서 → RAID → 부품
BENCH.push({id:'power',tag:'서버 전원',name:'서버가 안 켜지거나 PSU 불이 꺼졌습니다',desc:'랙 뒤에서 PDU, 전원선, PSU, BMC 기록을 확인해 원인 6가지 가운데 하나를 찾습니다.',open:()=>probe(POWER)},{id:'stage',tag:'부팅 순서',name:STAGE.h1,desc:'원격 화면과 BIOS 화면으로 POST, 부팅 장치, OS 가운데 어디서 멈췄는지 나눕니다.',open:()=>probe(STAGE)},{id:'heat',tag:'온도와 바람길',name:HEAT.h1,desc:'센서와 랙 앞뒤를 보고 서버 문제인지, 자리 문제인지, 냉각 설비 문제인지 나눕니다.',open:()=>probe(HEAT)},{id:'pick',tag:'부품 규격',name:'창고에서 맞는 부품 고르기',desc:'디스크, 메모리, PSU, 광모듈, 광케이블의 라벨을 읽고 맞는 것을 고릅니다.',open:openPick});
BENCH.sort((a,b)=>['build','noboot','loop','stage','power','heat','raidlab','pick'].indexOf(a.id)-['build','noboot','loop','stage','power','heat','raidlab','pick'].indexOf(b.id));
