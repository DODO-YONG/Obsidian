// 핵심 영단어. [영어, 글에서 찾을 말(|로 구분), 뜻, 한 문장 설명]
// 면접과 현장에서 바로 쓰는 말만 둔다. 많아지면 글이 읽기 어려워지니 쉬운 말(서버, 확인 등)은 넣지 않는다.
const WORDS=[
// 현장
['ticket','티켓','작업 요청서','무엇이 문제이고 무엇을 했는지 적는 요청서입니다.'],
['severity','Severity','급한 정도','서비스가 멈췄거나 데이터를 잃을 수 있으면 높습니다.'],
['symptom','증상','겉으로 보이는 이상','“느리다”는 증상이고 “디스크 고장”은 원인입니다.'],
['root cause','원인','진짜 원인','이것을 고쳐야 문제가 다시 생기지 않습니다.'],
['procedure (SOP)','절차','정해진 작업 순서','누가 해도 결과가 같도록 정해 둔 순서입니다.'],
['serial number','시리얼 번호|시리얼','부품의 고유 번호','부품을 뽑기 전에 꼭 맞춰 봅니다.'],
['replace','교체','바꾸다','고장 난 부품을 빼고 새 부품을 넣는 일입니다.'],
['spare','예비 부품|예비 메모리|예비 디스크','예비 부품','고장에 대비해 미리 준비해 둔 것입니다.'],
['hot swap','핫스왑|켠 채로 교체','켠 채로 교체','서버를 끄지 않고 부품을 바꾸는 일입니다.'],
['redundancy','이중화|여유분','이중화','두 개 이상 두어 하나가 고장 나도 버티게 합니다.'],
// 하드웨어
['motherboard','메인보드','메인보드','모든 부품을 꽂아 서로 이어 주는 큰 판입니다.'],
['DIMM','메모리 막대|DIMM','메모리 막대','메모리 칸에 꽂는 막대 모양 부품 하나입니다.'],
['ECC','ECC','오류를 고치는 메모리','한 비트가 틀리면 스스로 고칩니다. 서버는 대부분 이것을 씁니다.'],
['correctable error','고쳐진 오류','고쳐진 오류','서비스는 멀쩡하지만 되풀이되면 메모리 교체를 준비합니다.'],
['uncorrectable error','못 고친 오류','못 고친 오류','서버가 멈출 수 있어 바로 조치합니다.'],
['PSU (power supply)','전원장치|PSU','전원장치','벽의 전기를 부품에 맞는 전기로 바꿔 줍니다.'],
['overheating','과열','너무 뜨거워짐','부품을 지키려고 느려지거나 스스로 꺼집니다.'],
['thermal paste','서멀 페이스트','열 전달 크림','CPU와 쿨러 사이에 발라 열을 잘 전하게 합니다.'],
['short circuit','합선','합선','전기가 가면 안 되는 길로 흐르는 일입니다.'],
['ESD','정전기','정전기 방전','몸의 정전기가 튀어 부품을 망가뜨리는 일입니다.'],
['beep code','비프음','삑 소리 신호','켜질 때 나는 소리로 어떤 부품이 문제인지 알려 줍니다.'],
['POST','POST','켜질 때 하는 자기 점검','메인보드가 CPU, 메모리, 그래픽을 차례로 점검합니다.'],
['BIOS','BIOS','메인보드의 기본 프로그램','전원을 켜면 가장 먼저 돌며 부품을 점검하고 운영체제를 부릅니다.'],
['BMC','BMC','서버 안의 관리용 작은 컴퓨터','서버가 꺼져 있어도 상태를 지켜보고 멀리서 켜고 끌 수 있습니다.'],
['SEL (System Event Log)','SEL|사건 일지','BMC의 사건 기록','과열, 전원 끊김, 메모리 오류가 시간순으로 적힙니다.'],
// 리눅스
['kernel','커널','운영체제의 심장','하드웨어를 직접 다루고 이상이 생기면 기록을 남깁니다.'],
['log','로그|커널 기록|시스템 기록|오류 기록|하드웨어 기록|리눅스 기록|부팅 기록|고장 기록','자동으로 남는 기록','무슨 일이 언제 있었는지 보여 주는 첫 단서입니다.'],
['file system','파일시스템|파일 시스템','파일을 정리하는 방식','디스크에 파일을 어떻게 적고 찾을지 정한 규칙입니다.'],
['inode','inode|번호표','파일 번호표','파일마다 하나씩 쓰며, 떨어지면 용량이 남아도 파일을 못 만듭니다.'],
['process','프로세스','실행 중인 프로그램','저마다 번호(PID)가 있습니다.'],
['load','부하','몰린 일의 양','uptime에 나오는 load average가 이것입니다.'],
['I/O','I/O','읽고 쓰기','디스크나 네트워크로 데이터가 드나드는 일입니다.'],
['permission','권한','권한','누가 읽고, 쓰고, 실행할 수 있는지 정한 것입니다.'],
// RAID
['RAID','RAID','디스크 묶음','여러 디스크를 하나처럼 묶어 고장에 버티거나 빠르게 씁니다.'],
['parity','패리티','복구용 정보','빠진 디스크의 내용을 계산해 내는 데 씁니다.'],
['mirror','복사본','똑같은 복사본','같은 내용을 두 디스크에 적습니다. RAID 1이 이 방식입니다.'],
['SMART','SMART','디스크의 건강 기록','디스크가 스스로 적어 둔 상태와 오류 수입니다.'],
// 네트워크
['port','포트','포트','케이블을 꽂는 구멍, 또는 프로그램이 손님을 받는 문 번호입니다.'],
['switch','스위치','스위치','여러 서버를 한 네트워크로 이어 주는 장비입니다.'],
['link','링크','선이 이어진 상태','link up은 연결됨, link down은 끊김입니다.'],
['NO-CARRIER','NO-CARRIER','선에 신호가 없음','케이블, 광모듈, 상대 포트를 봅니다.'],
['fiber cable','광케이블','빛으로 보내는 선','끝을 만지거나 눈으로 들여다보면 안 됩니다.'],
['transceiver (SFP)','광모듈','광모듈','전기 신호와 빛 신호를 서로 바꿔 주는 작은 부품입니다.'],
['CRC error','CRC 오류|CRC','깨진 데이터','이 수가 늘면 케이블이나 광모듈을 의심합니다.'],
['packet loss','패킷 손실|손실','사라진 조각의 비율','데이터센터 안에서는 0%가 정상입니다.'],
['physical layer','1계층|물리 계층','선과 빛의 단계','네트워크 문제는 여기부터 위로 올라가며 봅니다.'],
['gateway','게이트웨이','바깥으로 나가는 문','다른 네트워크로 나갈 때 처음 거치는 장비입니다.'],
['LLDP','LLDP','이웃 장비를 알려 주는 통신','어느 스위치 몇 번 포트에 꽂혔는지 알 수 있습니다.'],
['VLAN','VLAN','나눠 쓰는 네트워크','스위치 하나를 여러 네트워크로 나눠 쓰는 기능입니다.'],
['firewall','방화벽','방화벽','정해진 것만 지나가게 막는 문지기입니다.'],
['SSH','SSH','원격 접속','멀리 있는 서버에 안전하게 들어가 명령을 치는 방법입니다.'],
['public key','공개키','공개키','비밀번호 대신 쓰는 열쇠 한 쌍 가운데 서버에 두는 쪽입니다.'],
];
// 명령어 이름은 영어의 줄임말이다. 무엇의 줄임말인지 알면 외우기 쉽다
const CMDS={sudo:['superuser do','이 명령 하나만 관리자 권한으로 실행합니다.'],storcli:['Storage Command Line Interface','RAID 카드와 거기에 꽂힌 디스크의 상태를 봅니다.'],lldpctl:['LLDP control','스위치 이름과 몇 번 포트에 꽂혔는지 보여 줍니다.'],journalctl:['journal control','시스템 기록을 봅니다. -b -1은 지난번에 켜져 있던 동안의 기록입니다.'],systemctl:['system control','서비스를 켜고 끄고 상태를 봅니다.'],
 hostname:'host name',whoami:'who am I',id:'identity',pwd:'print working directory',ls:'list',cat:'concatenate',cd:'change directory',free:'free memory',lscpu:'list CPU',lsblk:'list block devices',fdisk:'fixed disk',df:'disk free',du:'disk usage',dmesg:'diagnostic messages',iostat:'I/O statistics',mdadm:'multiple device administration',ip:'Internet Protocol',ss:'socket statistics',mtr:'My Traceroute',ethtool:'Ethernet tool',smartctl:'SMART control',dmidecode:'DMI table decoder',ipmitool:'IPMI tool',umount:'unmount',mount:'mount',ssh:'Secure Shell',lspci:'list PCI devices',grep:'global regular expression print',top:'top processes',uptime:'up time',poweroff:'power off'};

// ---------- 글에서 단어를 찾아 밑줄을 긋고 영어를 붙인다 ----------
const Gloss=(()=>{
 const by={},JOSA='은|는|이|가|을|를|의|에|로|으|와|과|도|만|까|부터|처|마|보다|라|입|였|인가|인지|인데|하|합|한|해|했|할|되|됩|된|됐|들|끼|씩|별|뿐',$1=(s,r=document)=>r.querySelector(s);
 WORDS.forEach((w,i)=>w[1].split('|').forEach(k=>by[k]=i));
 const keys=Object.keys(by).sort((a,b)=>b.length-a.length),q=s=>s.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&'),ko=k=>/[가-힣]$/.test(k);
 const RE=new RegExp(`(?:(?:${keys.filter(ko).map(q).join('|')})(?=${JOSA}|[^가-힣]|$))|(?:(?:${keys.filter(k=>!ko(k)).map(q).join('|')})(?![A-Za-z0-9_-]))`,'g');
 const SKIP='pre,code,h1,h2,h3,summary,textarea,svg,style,[lang=en],.w,.words,button,a,.top1,.keys,.sus,.refs,.map,.stg,.con,.bio';
 // el 안의 글을 꾸민다. 단어마다 처음 나온 곳 한 번만. plain: 영어를 끼워 넣지 않고 밑줄만
 function deco(el,plain){
  if(!el)return[];const seen=new Set(),used=new Set(),nodes=[],tw=document.createTreeWalker(el,4);
  while(tw.nextNode()){const n=tw.currentNode;if(n.data.trim()&&!n.parentElement?.closest(SKIP))nodes.push(n)}
  for(const n of nodes){const t=n.data,shut=n.parentElement.closest('details:not([open])');let m,at=0,f=null;RE.lastIndex=0;
   while(m=RE.exec(t)){const p=t[m.index-1],i=by[m[0]];
    if(p&&/[가-힣A-Za-z0-9_\-\/.]/.test(p)){RE.lastIndex=m.index+1;continue}
    used.add(i);if(seen.has(i)||shut?._w?.has(i))continue;(shut?shut._w||=new Set():seen).add(i);
    f||=document.createDocumentFragment();f.append(t.slice(at,m.index));
    const s=document.createElement('span');s.className='w';s.dataset.w=i;s.textContent=m[0];at=m.index+m[0].length;
    if(!plain&&ko(m[0])&&!/^\s*[(/]/.test(t.slice(at))){const x=document.createElement('i');x.textContent=`(${WORDS[i][0].replace(/ \(.*/,'')})`;s.append(x)}
    f.append(s)}
   if(f){f.append(t.slice(at));n.replaceWith(f)}}
  el.querySelectorAll?.('code').forEach(c=>{if(c.closest('pre,button,a,.w,.words'))return;const k=c.textContent.trim().split(/\s+/),n=k[0]==='sudo'&&k[1]?k[1]:k[0];if(!seen.has(n)&&info(n)){seen.add(n);c.classList.add('w');c.dataset.c=n}});
  return[...used]}
 // 명령어 풀이
 function info(n){const d=typeof DICT!=='undefined'&&Object.hasOwn(DICT,n)?DICT[n][0]:'',c=Object.hasOwn(CMDS,n)?CMDS[n]:null;return Array.isArray(c)?c:d?[c||'',d]:null}
 const list=u=>u.length?`<details class="words"><summary>핵심 단어 ${u.length}개 모아 보기</summary><dl>${u.map(i=>WORDS[i]).map(w=>`<dt lang="en">${w[0]}</dt><dd><b>${w[2]}</b> ${w[3]}</dd>`).join('')}</dl></details>`:'';
 // 풍선 설명
 const tip=document.createElement('div');tip.id='tip';tip.setAttribute('role','tooltip');tip.hidden=true;let now=null,tm;
 function show(s){clearTimeout(tm);if(now===s&&!tip.hidden)return;now=s;
  if(s.dataset.c){const n=s.dataset.c,[a,b]=info(n);tip.innerHTML=`<b lang="en">${n}</b>${a&&a!==n?`<span lang="en">${a}</span>`:''}<p>${b}</p>`}
  else{const w=WORDS[s.dataset.w];tip.innerHTML=`<b lang="en">${w[0]}</b><span>${w[2]}</span><p>${w[3]}</p>`}
  const d=$1('dialog[open]')||document.body;if(tip.parentNode!==d)d.append(tip);tip.hidden=false;
  const rs=[...s.getClientRects()],r=rs[0],h=tip.offsetHeight,wd=tip.offsetWidth,x=Math.max(8,Math.min(r.left,innerWidth-wd-8)),up=r.top-h-8;
  tip.style.left=x+'px';tip.style.top=(up>8?up:Math.min(rs.at(-1).bottom+8,innerHeight-h-8))+'px'}
 function hide(){clearTimeout(tm);tip.hidden=true;now=null}
 const hit=e=>{const p=e.composedPath();return p.includes(tip)?tip:p.find(n=>n.classList?.contains('w'))};
 // 교재 그림은 따로 떨어진 방(shadow)이라 그 안에서도 듣는다
 const watch=r=>r.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const s=hit(e);if(s===tip)return clearTimeout(tm);if(s){clearTimeout(tm);if(now)return show(s);tm=setTimeout(()=>s.isConnected&&show(s),130);return}clearTimeout(tm);if(now){clearTimeout(tm);tm=setTimeout(hide,180)}});watch(document);
 document.addEventListener('click',e=>{const s=hit(e);if(s===tip)return;if(!s||s.closest('button'))return hide();if(now===s&&e.pointerType==='touch')return hide();show(s)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()},true);
 document.addEventListener('scroll',()=>{if(now){tip.hidden=true;now=null}},true);addEventListener('resize',hide);addEventListener('hashchange',hide);
 return{deco,list,hide,watch};
})();
