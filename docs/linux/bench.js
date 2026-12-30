// 하드웨어 작업대: PC 조립, 화면이 안 나오는 PC
// 리눅스가 켜지기 전 단계라 부품의 동작은 흉내이고, 조립을 마치면 진짜 리눅스로 이어진다
MISSIONS.push({id:'first',hide:1,cli:'하드웨어',tag:'조립한 PC',name:'내가 조립한 PC에서 리눅스가 켜졌습니다',cmds:'',mem:256,view:null,
 hello:'조립한 PC에서 리눅스가 켜졌습니다. 내가 꽂은 부품이 보이는지 확인해 보세요.',
 note:'부품을 꽂는 것과 운영체제가 알아보는 것은 다릅니다. 하나씩 확인해 보겠습니다.',
 hw:()=>({power:true,dimm:{},bays:[],ports:[]}),setup:()=>[DISKS(1),NET,SENSOR,SMART('default'),SERIALS].join('\n'),
 steps:[
 {id:'c',type:'cmd',t:'CPU가 보이는지 확인하세요',why:'맨 먼저 꽂은 부품입니다. CPU가 없으면 애초에 켜지지 않으니, 보이는 것이 당연해 보입니다. 하지만 <b>몇 개로, 어떤 이름으로</b> 보이는지는 확인해야 압니다.',hint:['CPU 목록을 보는 명령입니다. ls와 cpu를 붙입니다.'],cmd:'lscpu',parts:[['lscpu','CPU 정보를 정리해서 보여 준다']],ok:c=>/^CPU\(s\):/m.test(c.out),
  read:[[/^CPU\(s\):.*$/m,'리눅스가 쓸 수 있는 CPU 수입니다.'],[/^Model name:.*$/m,'모델 이름입니다. 브라우저가 흉내 내는 CPU라 오래된 이름이 나옵니다.']],end:'두뇌가 보입니다. 다음은 책상, 메모리입니다.'},
 {id:'m',type:'cmd',t:'메모리가 보이는지 확인하세요',why:'메모리를 두 개 꽂았습니다. 하나라도 덜 꽂혔다면 전체 크기가 절반으로 보였을 것입니다. <b>개수가 아니라 합계로</b> 확인합니다.',hint:['남은 메모리(free)를 읽기 쉬운 단위로 봅니다.'],cmd:'free -h',parts:[['free','메모리 전체와 남은 양'],['-h','읽기 쉬운 단위로']],ok:c=>/Mem:/.test(c.out),
  read:[[/^Mem:\s+\S+/m,'전체 크기입니다. 이 가상 PC는 128MB짜리 두 개, 256MB입니다. 커널이 먼저 쓰는 몫을 빼고 217Mi쯤으로 보입니다.']],end:'책상도 보입니다. 마지막으로 서랍, 저장장치입니다.'},
 {id:'d',type:'cmd',t:'저장장치가 보이는지 확인하세요',why:'저장장치가 안 보이면 운영체제를 설치할 수 없습니다. 실제로 조립한 뒤 가장 자주 확인하는 부분입니다.',hint:['연결된 디스크 목록(list block devices)을 보는 명령입니다.'],cmd:'lsblk',parts:[['lsblk','연결된 디스크를 보여 준다']],ok:c=>/\bsda\b/.test(c.out),
  read:[[/^sda.*$/m,'첫 번째 디스크라 sda입니다. 실제 M.2 NVMe SSD라면 nvme0n1이라는 이름으로 보입니다.']],end:'내가 꽂은 세 가지를 리눅스가 모두 알아봤습니다. 조립이 끝났다고 말할 수 있는 것은 바로 이 순간입니다.'}],
 on(){},say30:'부품을 꽂은 것과 인식된 것은 다르기 때문에, 조립한 뒤에는 운영체제에서 다시 확인합니다. CPU는 lscpu, 메모리는 free, 디스크는 lsblk로 봅니다. 하나라도 안 보이면 전원을 끄고 그 부품부터 다시 꽂아 봅니다.',
 ask:'PC를 조립한 뒤에 잘됐는지 어떻게 확인하나요?',en:'After I build the PC, I check that the system can see every part. I use lscpu for the CPU, free for the memory, and lsblk for the disk. If something is missing, I power it off and reseat that part first.',
 follow:[['메모리가 절반만 보이면요?','한 개가 덜 꽂혔거나 고장일 수 있습니다. 전원을 끄고 다시 꽂아 보고, 그래도 안 되면 한 개씩 따로 꽂아 봅니다.'],['디스크가 안 보이면요?','먼저 BIOS 화면에서 보이는지 봅니다. BIOS에도 없으면 꽂힘과 케이블 문제이고, BIOS에는 있는데 운영체제에서 안 보이면 설정이나 드라이버 문제일 수 있습니다.']],
 real:'명령의 결과는 진짜 리눅스가 센 값입니다. 조립 화면의 부품 크기와 여기서 보이는 크기는 가상 PC라 실제보다 훨씬 작습니다.',after:['noboot','다음: 화면이 안 나오는 PC']});

// 받침이 있는지에 따라 조사를 고른다
const jo=(w,a,b)=>{const c=w.replace(/<[^>]+>/g,'').trim().at(-1).charCodeAt(0);return w+(c>=0xac00&&c<=0xd7a3?((c-0xac00)%28?a:b):/[013678]/.test(w.at(-1))?a:b)};
// ---------- 그림 ----------
const BOX={cpu:[215,150,110,110],A1:[346,110,24,200],A2:[382,110,24,200],B1:[418,110,24,200],B2:[454,110,24,200],p24:[508,150,24,120],p8:[110,92,74,24],m2:[110,330,170,24],pcie:[110,400,330,22],psu:[640,440,220,130],mon:[640,60,220,150],gport:[60,392,34,38]};
const T=(x,y,t,o='')=>`<text x="${x}" y="${y}" ${o}>${t}</text>`,R=(a,f,o='')=>`<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" fill="${f}" ${o}/>`;
function pcsvg(s){
 // s: {in:Set|obj, sel, led, screen, hot, lit:Set}
 const on=k=>s.in[k],hl=k=>s.lit?.includes(k)?'stroke="#F2B441" stroke-width="4"':'stroke="#5B7183" stroke-width="2"',P=(k,lab,b,inner)=>`<g data-p="${k}" role="button" tabindex="0" aria-label="${lab}">${inner}<rect x="${b[0]-5}" y="${b[1]-8}" width="${b[2]+10}" height="${b[3]+16}" fill="transparent" ${s.sel===k?'stroke="#F2B441" stroke-width="3" stroke-dasharray="7 5"':''} rx="6"/></g>`;
 let g=`<g data-p="case" role="button" tabindex="0" aria-label="케이스"><rect x="20" y="20" width="580" height="560" rx="14" fill="#101921" stroke="${s.lit?.includes('case')?'#F2B441':on('mount')?'#8FA0AC':'#5B7183'}" stroke-width="${on('mount')?8:4}" ${on('mount')?'':'stroke-dasharray="10 8"'}/>${T(40,556,'케이스 (금속)')}${on('strap')?'<path d="M170 551h60" stroke="#7CC4F5" stroke-width="4"/><circle cx="240" cy="551" r="9" fill="none" stroke="#7CC4F5" stroke-width="4"/>'+T(258,556,'손목띠 연결됨'):''}</g>`;
 g+=P('board','메인보드',[60,60,500,460],`<rect x="80" y="66" width="470" height="440" rx="8" fill="#17382F" stroke="#2F6B57" stroke-width="2"/>`);
 g+=`<path d="M215 280h110M215 292h110M120 370h300M496 330v140" stroke="#2F6B57" stroke-width="3" fill="none"/>`;
 g+=P('p8','CPU 보조전원 자리',BOX.p8,R(BOX.p8,on('p8')?'#D9A53A':'#0E1512',hl('p8')+' rx="3"')+(on('p8')?`<path d="M${110+37} 92V34" stroke="#D9A53A" stroke-width="${s.bad==='p8x'?0:12}"/>`:'')+T(196,110,'CPU 전원','font-size="14"'));
 g+=P('cpu','CPU 자리',BOX.cpu,R(BOX.cpu,'#C9D2D8',hl('cpu')+' rx="5"')+(on('cpu')?R([232,167,76,76],'#8E9BA5','rx="4"')+T(270,212,'CPU','text-anchor="middle" style="fill:#14202B;font-weight:700"'):T(270,210,'CPU 자리','text-anchor="middle" style="fill:#14202B"'))
  +(on('paste')&&!on('cooler')?'<ellipse cx="270" cy="205" rx="16" ry="12" fill="#EDEFF1"/>':'')+(on('cooler')?`<circle cx="270" cy="205" r="68" fill="#2A3945" stroke="${s.hot?'#F58A6C':'#8FA0AC'}" stroke-width="5"/>${[0,60,120,180,240,300].map(a=>`<path d="M270 205q26 -16 50 -14" stroke="#8FA0AC" stroke-width="10" fill="none" transform="rotate(${a} 270 205)"/>`).join('')}<circle cx="270" cy="205" r="14" fill="#8FA0AC"/>`:''));
 for(const k of['A1','A2','B1','B2']){const b=BOX[k],r=on(k),up=s.loose===k?10:0;g+=P(k,'메모리 칸 '+k,b,R(b,'#0E1512',hl(k)+' rx="2"')+(r?R([b[0]+3,b[1]+6-up,18,188],'#3E9C74','rx="2"')+[0,1,2,3].map(i=>R([b[0]+6,b[1]+18+i*44-up,12,30],'#0E1B15')).join(''):'')+T(b[0]+12,b[1]-10,k,'text-anchor="middle" font-size="13"'))}
 g+=P('p24','메인보드 전원 자리',BOX.p24,R(BOX.p24,on('p24')?'#D9A53A':'#0E1512',hl('p24')+' rx="3"')+(on('p24')?'<path d="M532 210h54v260h54" stroke="#D9A53A" stroke-width="14" fill="none"/>':'')+T(520,292,'24핀','text-anchor="middle" font-size="13"'));
 g+=P('m2','저장장치 자리',BOX.m2,R(BOX.m2,'#0E1512',hl('m2')+' rx="3"')+(on('ssd')?R([114,333,150,18],'#4B78C9','rx="2"')+T(189,347,'SSD','text-anchor="middle" font-size="13"'):T(195,348,'M.2 자리','text-anchor="middle" font-size="13"')));
 g+=P('pcie','그래픽카드 자리',BOX.pcie,R(BOX.pcie,'#0E1512',hl('pcie')+' rx="3"')+(on('gpu')?`<g transform="translate(0 ${s.loose==='gpu'?10:0})">${R([96,392,350,86],'#39444E','rx="8" stroke="#8FA0AC" stroke-width="2"')}<circle cx="190" cy="435" r="32" fill="#1B242C" stroke="#8FA0AC" stroke-width="3"/><circle cx="350" cy="435" r="32" fill="#1B242C" stroke="#8FA0AC" stroke-width="3"/>${T(270,440,'그래픽','text-anchor="middle"')}</g>`:T(275,417,'그래픽카드 자리 (PCIe)','text-anchor="middle" font-size="13"')));
 g+=P('gport','화면 단자',BOX.gport,R(BOX.gport,on('gpu')?'#5B7183':'#22303B',hl('gport')+' rx="3"')+(on('mon')?'<path d="M60 411H8V8h622v120h10" stroke="#7CC4F5" stroke-width="6" fill="none"/>':''));
 const L=['CPU','DRAM','VGA','BOOT'];g+=`<g>${T(110,498,'점검 불빛','font-size="13"')}${L.map((l,i)=>`<circle cx="${200+i*82}" cy="493" r="7" fill="${s.led===l?'#F58A6C':'#0B1712'}" stroke="${s.led===l?'#FFD0C2':'#3D7D66'}" stroke-width="${s.led===l?3:1.5}"/>${T(213+i*82,498,l,s.led===l?'style="fill:#FFB59F;font-weight:700"':'font-size="13"')}`).join('')}</g>`;
 g+=P('psu','전원장치 자리',BOX.psu,R(BOX.psu,on('psu')?'#4A5560':'#16212A',hl('psu')+' rx="8"')+(on('psu')?`<circle cx="700" cy="505" r="44" fill="#1B242C" stroke="#8FA0AC" stroke-width="3"/>${T(800,500,'전원장치','text-anchor="middle"')}${T(800,522,'PSU','text-anchor="middle" font-size="13"')}`:T(750,510,'전원장치 자리','text-anchor="middle"')));
 g+=P('mon','모니터',BOX.mon,R(BOX.mon,'#05080B','rx="8" stroke="#8FA0AC" stroke-width="5"')+`<path d="M750 210v28M700 240h100" stroke="#8FA0AC" stroke-width="8"/>`+(s.screen||['']).map((t,i)=>T(750,(s.screen||['']).length>1?120+i*26:140,t,'text-anchor="middle"')).join(''));
 g+=`<g data-p="power" role="button" tabindex="0" aria-label="전원 버튼"><rect x="640" y="290" width="220" height="104" rx="12" fill="#24384A" stroke="#5B7183" stroke-width="2"/><circle cx="690" cy="342" r="26" fill="none" stroke="${s.on?'#52D98A':'#B9C6D0'}" stroke-width="5"/><path d="M690 306v32" stroke="#24384A" stroke-width="16"/><path d="M690 310v28" stroke="${s.on?'#52D98A':'#B9C6D0'}" stroke-width="5"/>${T(732,349,s.on?'켜짐':'전원 버튼','font-size="18"')}</g>`;
 return `<svg class="benchsvg" viewBox="0 0 880 600" aria-label="PC 내부 그림">${g}</svg>`;
}

// ---------- 1. PC 조립 ----------
const PARTS=[
 {id:'strap',n:'정전기 방지 손목띠',at:'case',w:'몸의 정전기를 땅으로 흘려보내는 띠입니다. 손목에 차고, 집게는 <b>케이스의 칠하지 않은 금속</b>에 연결합니다. 메인보드에 연결하면 안 됩니다.',why:'사람은 못 느끼는 작은 정전기도 부품을 망가뜨립니다. 바로 고장 나지 않고 며칠 뒤에 이상이 나타나기도 해서, 원인을 찾기도 어렵습니다.',bad:'당장은 티가 안 나지만 나중에 이유 없이 멈추는 PC가 됩니다.',srv:'랙에 있는 정전기 접지 단자에 연결합니다. 그 전에 전원선부터 뽑습니다.'},
 {id:'cpu',n:'CPU',at:'cpu',need:['strap'],w:'계산하는 <b>두뇌</b>입니다.',why:'모든 프로그램의 명령을 처리합니다. 방향이 정해져 있어 모서리의 세모 표시를 맞춥니다. 힘을 주지 않고 얹습니다. 힘을 주면 핀이 휩니다.',bad:'화면이 전혀 안 나옵니다. 메인보드의 CPU 불빛이 켜집니다.',srv:'서버에는 CPU를 두 개 꽂는 경우가 많습니다.'},
 {id:'paste',n:'서멀 페이스트',at:'cpu',need:['cpu'],w:'CPU와 쿨러 사이의 틈을 메우는 <b>열 전달 크림</b>입니다.',why:'금속끼리 맞대도 눈에 안 보이는 틈에 공기가 남습니다. 공기는 열을 잘 전하지 못합니다. 콩알만큼만 바릅니다.',bad:'CPU가 뜨거워져 스스로 느려지거나 꺼집니다.',srv:'CPU를 교체할 때는 옛것을 깨끗이 닦고 새로 바릅니다. 다시 쓰지 않습니다.'},
 {id:'cooler',n:'쿨러',at:'cpu',need:['cpu','paste'],w:'CPU의 <b>열을 식히는</b> 장치입니다.',why:'나사를 대각선 순서로 조금씩 조여 고르게 눌러야 합니다. 팬의 전원선도 메인보드에 꽂습니다.',bad:'켜지고 얼마 안 되어 과열로 꺼집니다.',srv:'서버는 팬 여러 개가 앞에서 뒤로 바람을 밀어냅니다. 켜 둔 채로 팬만 바꿀 수 있는 서버가 많습니다.'},
 {id:'ram1',n:'메모리 1',at:'A2',need:['strap'],w:'지금 하는 일을 펼쳐 두는 <b>책상</b>입니다. 전원을 끄면 비워집니다.',why:'두 개를 꽂을 때는 보통 CPU에서 두 번째와 네 번째 칸(A2, B2)에 꽂습니다. 짝을 맞추면 두 길로 동시에 옮겨 더 빠릅니다. 정확한 칸은 메인보드 설명서를 따릅니다.',bad:'화면이 안 나오고 DRAM 불빛이 켜지거나 비프음이 반복됩니다. <b>가장 흔한 원인</b>입니다.',srv:'서버는 작은 오류를 스스로 고치는 ECC 메모리를 씁니다.'},
 {id:'ram2',n:'메모리 2',at:'B2',need:['strap'],w:'두 번째 메모리입니다.',why:'양쪽 걸쇠가 “딸깍” 하고 올라올 때까지 눌러야 다 꽂힌 것입니다.',bad:'하나만 덜 꽂혀도 켜지지 않거나, 용량이 절반으로 보입니다.',srv:'칸마다 DIMM_A1 같은 이름이 있어, 고장 나면 어느 칸인지 기록에 남습니다.'},
 {id:'ssd',n:'SSD',at:'m2',need:['strap'],w:'전원을 꺼도 남는 <b>서랍</b>입니다.',why:'운영체제와 파일이 들어갑니다. M.2 자리에 비스듬히 꽂고 눌러서 나사로 고정합니다.',bad:'화면은 나오는데 “부팅할 장치가 없다”고 합니다.',srv:'서버에서는 앞쪽 칸에서 켜 둔 채로 바꿀 수 있습니다(핫스왑).'},
 {id:'mount',n:'메인보드를 케이스에 고정',at:'board',need:['cpu','cooler','ram1','ram2'],w:'모든 부품을 잇는 <b>메인보드</b>를 케이스에 넣고 나사로 고정합니다.',why:'CPU, 쿨러, 메모리는 넓은 책상 위에서 먼저 꽂는 편이 쉽습니다. 케이스 안에서는 손이 잘 안 들어갑니다. 보드 밑에 받침 나사(스탠드오프)를 빠뜨리면 금속에 닿아 합선이 납니다.',bad:'합선이 나면 켜자마자 꺼지거나 아예 안 켜집니다.',srv:'서버는 보드가 이미 고정되어 나오고, 레일로 랙에 밀어 넣습니다.'},
 {id:'psu',n:'전원장치(PSU)',at:'psu',need:['mount'],w:'벽의 전기를 부품에 맞는 전기로 <b>바꿔서 나눠 줍니다.</b>',why:'벽에서 오는 전기는 교류 220V이고, 부품은 직류 12V 같은 낮은 전압을 씁니다.',bad:'아무 반응이 없거나, 부하가 걸리면 갑자기 꺼집니다.',srv:'서버에는 보통 두 개가 있어 하나가 고장 나도 계속 켜져 있습니다.'},
 {id:'p24',n:'24핀 전원선',at:'p24',need:['psu'],w:'메인보드에 전기를 주는 가장 <b>굵은 전원선</b>입니다.',why:'걸쇠가 걸릴 때까지 꾹 눌러야 합니다.',bad:'전원 버튼을 눌러도 아무 반응이 없습니다.',srv:'서버는 전원장치가 보드에 바로 꽂히는 구조가 많습니다.'},
 {id:'p8',n:'CPU 보조전원선',at:'p8',need:['psu'],w:'CPU만을 위한 <b>별도의 전원선</b>입니다. 4핀이나 8핀입니다.',why:'CPU는 전기를 많이 써서 따로 받습니다. 보드 구석에 있어 <b>조립할 때 가장 자주 빠뜨립니다.</b>',bad:'팬은 도는데 화면이 안 나옵니다. 면접의 “전원은 켜지는데 부팅이 안 되는 PC”에서 꼭 떠올릴 것입니다.',srv:'서버도 CPU 전원은 따로 관리합니다.'},
 {id:'gpu',n:'그래픽카드(GPU)',at:'pcie',need:['mount'],w:'<b>화면을 만들고</b>, 같은 계산을 한꺼번에 많이 합니다.',why:'PCIe라는 넓은 통로에 꽂습니다. 끝의 걸쇠가 걸려야 합니다. CPU에 화면 기능(내장 그래픽)이 있으면 없어도 됩니다. 이 PC의 CPU에는 없습니다.',bad:'내장 그래픽이 없는 PC라면 켜져도 화면이 안 나오고 VGA 불빛이 켜집니다.',srv:'일반 서버에는 거의 없고, AI용 서버에는 여러 개가 들어갑니다.'},
 {id:'mon',n:'모니터 케이블',at:'gport',need:['gpu'],w:'그래픽카드의 신호를 <b>모니터로</b> 보냅니다.',why:'그래픽카드가 있으면 메인보드가 아니라 <b>그래픽카드 쪽 단자</b>에 꽂아야 합니다.',bad:'PC는 정상인데 화면만 검습니다. 가장 먼저 확인할 쉬운 원인입니다.',srv:'서버는 평소 모니터 없이 쓰고, 원격 관리 장치(BMC)로 화면을 봅니다.'}];
function openBuild(){
 document.title='PC 조립';const st={in:{},sel:null,done:[],lit:null,on:false,screen:['꺼짐'],led:'',msg:null,post:0};
 const x=X={stop(){clearInterval(x.tm)}};
 const names=Object.fromEntries(PARTS.map(p=>[p.id,p.n])),part=()=>PARTS.find(p=>p.id===st.sel);
 const post=()=>{// 지금 상태로 전원을 켜면 어떻게 되나
  const h=st.in;if(!h.psu||!h.p24)return[['반응 없음'],'','전기가 메인보드까지 오지 않습니다. 전원장치와 24핀 전원선이 필요합니다.'];
  if(!h.cpu||!h.p8)return[['신호 없음'],'CPU',!h.cpu?'CPU가 없어 아무것도 시작되지 않습니다.':'팬은 도는데 화면이 안 나옵니다. CPU 불빛이 켜졌습니다. <b>CPU 보조전원선</b>이 빠져 있습니다.'];
  if(!h.ram1&&!h.ram2)return[['신호 없음'],'DRAM','메모리가 없어 POST에서 멈췄습니다. DRAM 불빛이 켜졌습니다.'];
  if(!h.gpu)return[['신호 없음'],'VGA','화면을 만들 장치가 없습니다. VGA 불빛이 켜졌습니다.'];
  if(!h.mon)return[['신호 없음'],'','PC는 정상으로 켜졌는데 화면만 검습니다. 모니터 케이블이 없습니다.'];
  if(!h.ssd)return[['부팅할 장치가','없습니다'],'BOOT','POST는 통과했습니다. 하지만 운영체제를 읽어 올 저장장치가 없습니다.'];
  return null};
 function draw(){const p=part(),left=PARTS.length-st.done.length;
  app.innerHTML=`<div class="row" style="justify-content:space-between"><button class="plain" data-go="home">← 처음 화면</button><span class="soft">${st.done.length} / ${PARTS.length}개 완료</span></div><h1>PC를 직접 조립해 보세요</h1>
  <p class="lead">면접에서는 “부품을 말해 보세요”, “어떤 순서로 조립하나요?”라고 묻습니다. 부품을 고르고, 그림에서 꽂을 자리를 누르세요. 순서가 틀리면 이유를 알려 줍니다.</p>
  <div class="lab"><div class="stack">${st.fin?recap():''}<div class="card"><h3>부품</h3><div class="tray">${PARTS.map(q=>`<button data-pick="${q.id}" class="${st.sel===q.id?'sel':''} ${st.in[q.id]?'used':''}" ${st.in[q.id]?'disabled':''}>${q.n}</button>`).join('')}</div>
  ${p?`<div class="sec stack"><h2>${p.n}</h2><p>${p.w}</p><p>${p.why}</p><div class="know"><p><b>고장 나거나 빠지면</b> ${p.bad}</p><p style="margin-top:8px"><b>서버에서는</b> ${p.srv}</p></div><p><b>그림에서 꽂을 자리를 누르세요.</b></p><div><button data-where="1">자리를 모르겠어요</button></div></div>`:`<p class="soft">${left?'부품을 하나 골라 보세요. 무엇부터 해야 할까요?':'모두 꽂았습니다. 그림의 전원 버튼을 눌러 보세요.'}</p>`}
  </div></div><div class="right"><div id="pic">${pcsvg(st)}</div><div id="say" class="fb ${st.msg?.[0]||''}" ${st.msg?'':'hidden'}>${st.msg?`<b class="k">${{bad:'잠깐 생각해 보세요',good:'좋습니다',info:'알아 두기'}[st.msg[0]]}</b>${st.msg[1]}`:''}</div></div></div>`}
 const recap=()=>`<div class="card"><h2>조립 순서를 정리하면</h2><ol class="flow"><li><b>안전</b>: 전원 분리, 정전기 방지</li><li><b>보드에 먼저</b>: CPU → 서멀 페이스트와 쿨러 → 메모리 → SSD. 넓은 곳에서 하는 편이 쉽습니다.</li><li><b>케이스에 고정</b>: 받침 나사를 확인하고 보드를 넣습니다.</li><li><b>전기 연결</b>: 전원장치 → 24핀 → CPU 보조전원</li><li><b>마무리</b>: 그래픽카드 → 모니터 케이블</li><li><b>확인</b>: 전원을 켜서 POST를 통과하는지, 운영체제가 부품을 모두 알아보는지 봅니다.</li></ol><p class="soft">정해진 순서가 하나만 있는 것은 아닙니다. 다만 <b>왜 그 순서인지</b> 설명할 수 있어야 합니다.</p><div class="sec stack"><h3>면접이라면 이렇게 물어봅니다</h3><p>“PC 부품을 말해 보세요. 조립은 어떤 순서로 하나요?”</p><textarea id="note" data-k="build" aria-label="내 답변">${esc(mem.get('note.build',''))}</textarea><details><summary>예시 답변 보기 (30초)</summary><p>CPU는 계산하는 두뇌, 메모리는 지금 하는 일을 펼쳐 두는 책상, SSD는 전원을 꺼도 남는 서랍입니다. 메인보드가 이들을 잇고, 전원장치가 전기를 나눠 주고, 쿨러가 열을 식힙니다. 조립은 전원을 분리하고 정전기를 막은 뒤, 보드에 CPU, 쿨러, 메모리를 먼저 꽂습니다. 그다음 케이스에 보드를 고정하고 전원선, 저장장치, 그래픽카드를 연결합니다. 마지막으로 켜서 POST를 통과하는지 확인합니다.</p></details><details><summary>영어로 말하면</summary><p lang="en">The CPU does the calculations, the RAM holds what I’m working on now, and the SSD keeps data when the power is off. The motherboard connects everything, the power supply gives power, and the cooler removes heat. To build a PC, I use ESD protection first. I put the CPU, the cooler, and the RAM on the motherboard, and then I mount it in the case. After that, I connect the power cables, the storage, and the graphics card. Finally, I power it on and check that it passes POST.</p></details></div></div>`;
 function put(k){const p=part();if(!p)return say('info','먼저 왼쪽 목록에서 부품을 고르세요.');
  if(st.on)return say('bad','전원이 켜져 있습니다. 부품은 반드시 끄고 만집니다. 전원 버튼을 눌러 끄세요.');
  const lack=(p.need||[]).filter(n=>!st.in[n]);
  if(lack.length)return say('bad',lack.includes('strap')?'그 전에 <b>정전기 방지</b>부터 해야 합니다. 부품을 만지기 전에 가장 먼저 하는 일입니다.':
   p.id==='cooler'?`쿨러를 올리기 전에 ${jo(lack.map(n=>names[n]).join(', '),'이','가')} 먼저입니다. 쿨러로 덮고 나면 다시 떼어야 합니다.`:
   p.id==='paste'?'바를 곳인 CPU가 아직 없습니다.':
   p.id==='mount'?`케이스에 넣기 전에 ${lack.map(n=>names[n]).join(', ')}부터 꽂는 편이 좋습니다. 케이스 안은 좁아서 손이 잘 안 들어갑니다.`:
   p.id==='mon'?'화면 케이블은 그래픽카드에 꽂습니다. 그래픽카드가 먼저입니다.':
   lack.includes('mount')?'메인보드를 케이스에 고정한 다음에 합니다. 먼저 달면 보드를 넣을 때 걸리고 부러질 수 있습니다.':'전원선은 전원장치에서 나옵니다. 전원장치가 먼저입니다.');
  const ram=['A1','A2','B1','B2'];
  if(p.id.startsWith('ram')&&ram.includes(k)){
   if(!['A2','B2'].includes(k))return say('bad',`${k}에도 들어가기는 합니다. 하지만 메모리가 두 개일 때는 보통 <b>A2와 B2</b>에 꽂아야 두 길을 함께 쓰는 듀얼 채널이 되어 빠릅니다. 설명서가 정한 칸을 따릅니다.`);
   if(st.in[k])return say('bad','이미 메모리가 꽂혀 있습니다. 다른 색깔 짝인 칸에 꽂으세요.');st.in[k]=true}
  else if(p.id==='strap'&&k!=='case')return say('bad','손목띠의 집게를 회로에 연결하면 정전기가 바로 부품으로 흘러갑니다. <b>초록색 판 바깥의 케이스 금속</b>을 누르세요.');
  else if(k!==p.at)return say('bad',`${p.n}의 자리가 아닙니다. ${{cpu:'CPU는 가운데의 넓은 네모 자리',m2:'SSD는 가로로 긴 M.2 자리',pcie:'그래픽카드는 아래쪽 긴 PCIe 자리',psu:'전원장치는 케이스 구석의 큰 자리',p24:'24핀은 보드 오른쪽 가장자리의 길쭉한 자리',p8:'CPU 보조전원은 보드 왼쪽 위 구석',gport:'그래픽카드 옆 화면 단자',board:'고정할 메인보드의 빈 곳',A2:'메모리는 CPU 오른쪽의 긴 칸 네 개 중 하나'}[p.at]||''}입니다.`);
  st.in[p.id]=true;st.done.push(p.id);st.sel=null;st.lit=null;
  say('good',{strap:'집게를 케이스 금속에 연결했습니다. 이제 부품을 만져도 됩니다.',cpu:'세모 표시를 맞춰 얹고 고정했습니다.',paste:'콩알만큼 발랐습니다.',cooler:'대각선으로 조이고 팬 전원선까지 꽂았습니다.',ram1:'딸깍 소리가 났습니다.',ram2:'딸깍 소리가 났습니다. 두 개가 짝을 이뤘습니다.',ssd:'나사로 고정했습니다.',mount:'받침 나사 위에 맞춰 고정했습니다.',psu:'나사 네 개로 고정했습니다. 아직 벽 콘센트에는 꽂지 않습니다.',p24:'걸쇠가 걸렸습니다.',p8:'가장 많이 빠뜨리는 선을 잘 챙겼습니다.',gpu:'걸쇠가 걸렸습니다.',mon:'그래픽카드 쪽에 꽂았습니다. 정확합니다.'}[p.id]+(st.done.length===PARTS.length?' 모두 끝났습니다. <b>전원 버튼</b>을 눌러 보세요.':''))}
 function say(a,b){st.msg=[a,b];draw();const s=$('#say');s?.scrollIntoView({block:'nearest',behavior:'smooth'})}
 function power(){
  if(st.on){clearInterval(x.tm);st.on=false;st.led='';st.screen=['꺼짐'];return say('info','전원을 껐습니다.')}
  const r=post();st.on=true;
  if(r){st.screen=r[0];st.led=r[1];if(r[0][0]==='반응 없음')st.on=false;return say('bad',r[2]+(st.on?' 부품을 더 꽂으려면 먼저 전원을 끄세요.':''))}
  const seq=[['CPU',['점검 중'],'전원장치가 전기를 보내고, 메인보드의 펌웨어(UEFI)가 깨어납니다. 먼저 <b>CPU</b>를 확인합니다.'],['DRAM',['점검 중'],'다음은 <b>메모리</b>입니다. 여기서 문제가 있으면 DRAM 불빛에서 멈춥니다.'],['VGA',['점검 중'],'<b>그래픽카드</b>를 찾습니다. 이때부터 화면이 나올 수 있습니다.'],['BOOT',['SSD 찾음'],'<b>부팅할 장치</b>를 찾습니다. 여기까지가 POST(켜질 때 하는 자가 점검)입니다.'],['',['GRUB','리눅스 선택'],'POST를 통과했습니다. 부트로더 <b>GRUB</b>이 리눅스 커널을 메모리에 올립니다.'],['',['리눅스 준비 완료'],'커널이 부품을 알아보고, systemd 같은 첫 프로그램이 서비스를 켭니다. 이제 <b>진짜 리눅스</b>로 들어갈 수 있습니다.']];
  let i=0;const tick=()=>{const q=seq[i++];st.led=q[0];st.screen=q[1];st.msg=['good',q[2]];if(i===seq.length){clearInterval(x.tm);st.fin=true;const d=mem.get('done',{});d.build={h:0,m:0};mem.set('done',d);st.msg[1]+='<div class="row" style="margin-top:12px"><button class="go" data-go="first">내가 조립한 PC에서 리눅스 켜기</button></div>'}draw()};tick();x.tm=setInterval(tick,2600)}
 x.click=(b,g)=>{if(b?.dataset.pick){st.sel=b.dataset.pick;st.lit=null;st.msg=null;draw();if(innerWidth<=1000)$('.card .sec')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  if(b?.dataset.where){const p=part();st.lit=[p.id==='ram2'&&st.in.B2?'A2':p.id==='ram1'&&st.in.A2?'B2':p.at];st.msg=['info',p.at==='case'?'초록색 판 바깥의 케이스 금속 부분을 누르세요.':p.at==='board'?'메인보드(초록색 판)의 빈 곳을 누르세요.':'노란 테두리로 표시했습니다. 왜 그 자리인지 설명을 함께 읽어 보세요.'];draw();return}
  if(g==='power')return power();if(g)put(g)};
 x.auto=()=>st;draw();
}

// ---------- 2. 화면이 안 나오는 PC ----------
const FAULTS={
 loose:{n:'메모리가 덜 꽂힘',fix:'다시 꽂기'},s1:{n:'메모리 막대 1 불량'},s2:{n:'메모리 막대 2 불량'},A2:{n:'메모리 칸 A2 불량'},B2:{n:'메모리 칸 B2 불량'},
 p8:{n:'CPU 보조전원선 빠짐'},gpu:{n:'그래픽카드 덜 꽂힘'},mon:{n:'모니터 케이블 빠짐'},psu:{n:'전원장치 약해짐'},cooler:{n:'쿨러가 헐거움'}};
// 고장 f인 PC를 지금 구성 c로 켜면 어떤 증상이 나올까. 이 함수로 남은 용의자를 계산한다
function sim(f,c){
 const slots=['A1','A2','B1','B2'].filter(k=>c.ram[k]);
 if(f==='p8'&&!c.re.p8)return'CPU';
 if(!slots.length)return'DRAM';
 for(const k of slots){const s=c.ram[k];if((f==='s1'&&s===1)||(f==='s2'&&s===2)||f===k||(f==='loose'&&k==='A2'&&!c.re.A2))return'DRAM'}
 if(!c.gpu||(f==='gpu'&&!c.re.gpu))return'VGA';
 if(f==='mon'&&!c.re.mon)return'NOSIG';
 if(f==='psu'&&!c.newpsu)return'LOOP';
 if(f==='cooler'&&!c.re.cooler)return'HOT';
 return'OK'}
const SYM={CPU:['팬은 도는데 화면 없음, <b>CPU 불빛</b>','CPU',['신호 없음']],DRAM:['팬은 도는데 화면 없음, <b>DRAM 불빛</b>, 비프음 반복','DRAM',['신호 없음']],VGA:['팬은 도는데 화면 없음, <b>VGA 불빛</b>','VGA',['신호 없음']],NOSIG:['불빛은 모두 정상이고 짧은 비프음 한 번, 그런데 <b>화면만 검음</b>','',['신호 없음']],LOOP:['화면이 나오다가 <b>30초쯤 뒤 꺼지고 다시 켜짐</b>을 반복, 온도는 정상','',['켜졌다가','꺼짐 반복']],HOT:['화면이 나오지만 <b>점점 뜨거워지다 꺼짐</b>, CPU 온도 98도','',['CPU 98도','꺼짐']],OK:['<b>정상 부팅</b>','',['정상 부팅']]};
const N={A1:'A1 칸',A2:'A2 칸',B1:'B1 칸',B2:'B2 칸'},ST=s=>s===9?'정상 예비 메모리':`메모리 막대 ${s}`;
function openNoboot(){
 document.title='화면이 안 나오는 PC';const ids=Object.keys(FAULTS);const pool=[...ids,'s1','s2','A2','B2','loose'];let f=pool[Math.random()*pool.length|0];if(new URLSearchParams(location.search).get('fault'))f=new URLSearchParams(location.search).get('fault');
 const base=()=>({ram:{A2:1,B2:2},gpu:true,re:{},newpsu:false});
 const s={c:base(),on:false,sel:null,tests:[],chg:[],msg:null,hint:0,bench:[],end:false,showSus:true,guess:false};const x=X={fault:f,s};
 const left=()=>ids.filter(k=>s.tests.every(t=>sim(k,t.c)===t.r));
 const cp=c=>({ram:{...c.ram},gpu:c.gpu,re:{...c.re},newpsu:c.newpsu});
 function test(){
  if(s.on){s.on=false;s.msg=['info','전원을 껐습니다. 이제 부품을 만져도 됩니다.'];return draw()}
  const before=left(),r=sim(f,s.c),t={c:cp(s.c),r,chg:s.chg.slice()};s.tests.push(t);s.on=true;const af=left(),cut=before.filter(k=>!af.includes(k));
  let m=`${SYM[r][0]}.`;
  if(s.tests.length===1)m+=' 이것이 처음 증상입니다. 이 증상만으로도 용의자가 많이 줄었습니다.';
  else{if(s.chg.length>1)m+=` <br><b>주의:</b> 지난 시험 뒤에 ${s.chg.length}가지(${s.chg.join(', ')})를 바꿨습니다. 한 번에 하나만 바꿔야 무엇 때문인지 확실합니다.`;
   if(!s.chg.length)m+='<br>바꾼 것이 없으니 결과도 같습니다. 하나를 바꾸고 다시 켜 보세요.';
   else if(cut.length)m+=`<br>이 결과로 <b>${cut.map(k=>FAULTS[k].n).join(', ')}</b>, 이 ${cut.length}가지가 용의자에서 빠집니다.`;
   else m+='<br>용의자가 줄지 않았습니다. 다른 것을 시험해 보세요.'}
  if(r==='OK')m+='<br>켜졌습니다. 무엇이 범인이었는지 아래에서 지목해 보세요.';
  s.chg=[];s.msg=[r==='OK'?'good':'info',m];draw();show()}
 function act(k,a){
  if(s.on){s.msg=['bad','전원이 켜져 있습니다. 부품은 반드시 <b>끄고</b> 만집니다. 전원 버튼을 눌러 끄세요.'];draw();return show()}
  const c=s.c;let d='';
  if(N[k]){if(a==='out'){d=`${N[k]}에서 ${ST(c.ram[k])} 빼기`;delete c.ram[k]}
   else if(a==='re'){d=`${N[k]} 다시 꽂기`;c.re[k]=true}
   else if(a.startsWith('in')){const st=+a.slice(2);const from=Object.keys(c.ram).find(q=>c.ram[q]===st);if(from)delete c.ram[from];d=`${jo(ST(st),'을','를')} ${from?N[from]+'에서 ':''}${N[k]}에 꽂기`;c.ram[k]=st;c.re[k]=true}}
  else if(k==='pcie'){if(a==='re'){c.re.gpu=true;c.gpu=true;d='그래픽카드 다시 꽂기'}else{c.gpu=false;d='그래픽카드 빼기'}}
  else if(k==='p8'){c.re.p8=true;d='CPU 보조전원선 다시 꽂기'}
  else if(k==='gport'||k==='mon'){c.re.mon=true;d='모니터 케이블 다시 꽂기'}
  else if(k==='psu'){c.newpsu=true;d='정상 전원장치로 바꾸기'}
  else if(k==='cpu'){c.re.cooler=true;d='쿨러를 떼어 서멀 페이스트를 새로 바르고 다시 조이기'}
  if(!d)return;s.chg.push(d);s.sel=null;s.msg=['info',`<b>${d}</b> 했습니다. 이제 <b>전원을 켜서</b> 결과가 달라지는지 보세요.`];draw();show()}
 const menu=k=>{const c=s.c;
  if(N[k]){const inS=[1,2,9].filter(q=>c.ram[k]!==q);return c.ram[k]?[['re','뺐다가 다시 꽂기'],['out','빼 두기']]:inS.map(q=>['in'+q,`${ST(q)} 꽂기`])}
  if(k==='pcie')return c.gpu?[['re','뺐다가 다시 꽂기'],['out','빼 두기']]:[['re','다시 꽂기']];
  return{p8:[['re','CPU 보조전원선을 다시 꽂기']],gport:[['re','모니터 케이블을 다시 꽂기']],mon:[['re','모니터 케이블을 다시 꽂기']],psu:[['sw','정상인 다른 전원장치로 바꾸기']],cpu:[['co','쿨러를 떼고 다시 장착하기']]}[k]};
 function tip(){const t=s.tests,l=left(),r=t.at(-1)?.r;
  if(!t.length)return'먼저 전원을 켜서 <b>증상을 직접</b> 보세요. 들은 말이 아니라 내가 본 증상에서 시작합니다.';
  if(s.on&&r!=='OK')return'증상을 봤으면 전원을 끄세요. 켜진 채로는 부품을 만질 수 없습니다.';
  if(r==='OK')return l.length===1?'증명이 끝났습니다. 아래에서 범인을 지목하세요.':`켜졌지만 아직 ${l.map(k=>FAULTS[k].n).join(', ')} 가운데 무엇인지 모릅니다. 의심되는 막대를 다른 정상 칸에 꽂아 보거나, 의심되는 칸에 정상 예비 메모리를 꽂아 보세요. <b>고장이 막대를 따라가면 막대, 칸에 남으면 칸</b>입니다.`;
  if(r==='CPU')return'CPU 불빛은 CPU 자체보다 <b>CPU 보조전원선</b>이 빠진 경우가 더 흔합니다. 보드 왼쪽 위 구석을 보세요.';
  if(r==='VGA')return'VGA 불빛은 그래픽카드입니다. 가장 쉬운 방법은 다시 꽂는 것입니다.';
  if(r==='NOSIG')return'PC는 정상으로 켜졌다고 말하고 있습니다. 그렇다면 PC 밖, <b>모니터와 케이블</b>을 봅니다.';
  if(r==='LOOP')return'온도는 정상인데 일이 많아지면 꺼집니다. 전기가 모자랄 때의 모습입니다.';
  if(r==='HOT')return'98도입니다. 열을 식히는 부품이 제대로 붙어 있는지 보세요.';
  const c=s.c,n=Object.keys(c.ram).length;
  if(!c.re.A2&&c.ram.A2)return'DRAM 불빛은 메모리입니다. 돈이 안 드는 방법부터, <b>다시 꽂기</b>를 A2 칸부터 해 보세요.';
  if(n>1)return'다시 꽂아도 같습니다. 메모리를 <b>하나만</b> 남기고 켜 보세요. 부품을 줄여 가장 단순하게 만드는 것을 최소 구성이라고 합니다.';
  return'이 막대와 이 칸 가운데 하나가 문제입니다. 막대를 <b>다른 칸으로</b> 옮기거나, 이 칸에 <b>다른 막대</b>를 꽂아 보세요. 한 번에 하나만 바꿉니다.'}
 function answer(k){const l=left();s.guess=true;
  if(!l.includes(k)){const why=s.tests.findIndex(t=>sim(k,t.c)!==t.r);s.msg=['bad',`${FAULTS[k].n}이라면 시험 ${why+1}에서 “${SYM[sim(k,s.tests[why].c)][0].replace(/<\/?b>/g,'')}”라는 결과가 나왔어야 합니다. 실제로는 “${SYM[s.tests[why].r][0].replace(/<\/?b>/g,'')}”였습니다. 그래서 이것은 범인이 아닙니다.`]}
  else if(l.length>1)s.msg=['bad',`그럴 수도 있습니다. 하지만 아직 <b>증명되지 않았습니다.</b> 지금까지의 결과는 ${l.filter(q=>q!==k).map(q=>FAULTS[q].n).join(', ')}일 때도 똑같이 나옵니다. 둘을 가르는 시험을 하나 더 해 보세요.`];
  else if(s.tests.at(-1).r!=='OK')s.msg=['bad','범인은 맞습니다. 하지만 아직 고쳐지지 않았습니다. 고친 뒤 <b>정상으로 켜지는 것까지</b> 확인해야 끝입니다.'];
  else{s.end=true;const d=mem.get('done',{});d.noboot={h:s.hint,m:0};mem.set('done',d);draw();scrollTo({top:0,behavior:'smooth'});return}
  draw();show()}
 const show=()=>$('#say')?.scrollIntoView({block:'nearest',behavior:'smooth'});
 function draw(){
  const c=s.c,l=left(),r=s.tests.at(-1)?.r,pic={in:{cpu:1,paste:1,cooler:1,mount:1,psu:1,p24:1,p8:1,ssd:1,gpu:c.gpu,mon:1,...Object.fromEntries(Object.keys(c.ram).map(k=>[k,1]))},sel:s.sel,on:s.on,led:s.on?SYM[r][1]:'',screen:s.on?SYM[r][2]:['꺼짐'],hot:s.on&&r==='HOT'};
  const head=`<div class="row" style="justify-content:space-between"><button class="plain" data-go="home">← 처음 화면</button><span class="soft">시험 ${s.tests.length}번</span></div>`;
  if(s.end){app.innerHTML=head+done();return}
  const m=s.sel&&menu(s.sel);
  app.innerHTML=`${head}<h1>전원은 켜지는데 화면이 안 나옵니다</h1>
  <p class="lead">하드웨어 면접에서 아주 자주 나오는 질문입니다. 고장은 매번 무작위로 바뀝니다. 짐작이 아니라 <b>시험 결과로</b> 범인을 증명하세요.</p>
  <div class="lab"><div class="stack">
  <div class="card"><h2>생각하는 순서</h2><p>형사가 용의자를 한 명씩 지워 가는 것과 같습니다. 부품을 아무거나 바꾸는 것이 아니라, <b>시험 하나를 할 때마다 용의자가 줄어야</b> 합니다.</p>
  <details class="know"${s.tests.length?'':' open'}><summary>먼저 알기: POST와 불빛, 비프음</summary><div>전원을 켜면 메인보드가 CPU → 메모리 → 그래픽 → 저장장치 순서로 부품을 점검합니다. 이것이 <b>POST</b>입니다. 리눅스가 시작되기 전이라 로그를 볼 수 없습니다. 대신 메인보드가 <b>멈춘 곳의 불빛</b>을 켜거나 <b>비프음</b>으로 알려 줍니다. 불빛이 없는 보드도 있고, 소리의 뜻은 제조사마다 달라서 설명서를 봅니다.</div></details>
  <details class="know"><summary>먼저 알기: 네 가지 원칙</summary><div>① <b>쉬운 것부터</b>: 케이블과 다시 꽂기는 돈도 시간도 안 듭니다.<br>② <b>한 번에 하나만</b>: 두 개를 함께 바꾸면 고쳐져도 원인을 모릅니다.<br>③ <b>최소 구성</b>: 꼭 필요한 부품만 남겨 문제를 단순하게 만듭니다.<br>④ <b>맞교환</b>: 정상인 것과 바꿔 봅니다. 고장이 부품을 따라가면 부품, 자리에 남으면 자리 문제입니다.</div></details>
  <div class="sec"><h3>남은 용의자 ${l.length}</h3><div class="sus">${ids.map(k=>`<span class="${l.includes(k)?'':'no'}">${FAULTS[k].n}</span>`).join('')}</div><p class="soft sm" style="margin-top:8px">지금까지의 시험 결과와 맞지 않는 것은 줄을 그었습니다. 여기 없는 원인(CPU나 메인보드 고장)은 마지막에 의심합니다.</p></div>
  <div class="row"><button data-tip="1">다음에 무엇을 할지 힌트</button><button data-new="1">다른 고장으로 새로 시작</button></div></div>
  <div class="card"><h3>시험 기록</h3>${s.tests.length?`<div style="overflow-x:auto"><table><tr><th style="white-space:nowrap">번호</th><th>바꾼 것</th><th>결과</th></tr>${s.tests.map((t,i)=>`<tr><td>${i+1}</td><td>${i?t.chg.join(', ')||'없음':'처음 상태'}</td><td>${SYM[t.r][0]}</td></tr>`).join('')}</table></div>`:'<p class="soft">아직 켜 보지 않았습니다. 그림의 전원 버튼을 눌러 증상을 확인하세요.</p>'}</div>
  ${s.tests.length>1?`<div class="card"><h3>범인을 지목하세요</h3><div class="row">${ids.map(k=>`<button data-guess="${k}">${FAULTS[k].n}</button>`).join('')}</div></div>`:''}
  </div><div class="right"><div id="pic">${pcsvg(pic)}</div>
  ${s.sel?`<div class="pop stack" style="margin:0"><b>${{p8:'CPU 보조전원선',pcie:'그래픽카드',gport:'모니터 케이블',mon:'모니터 케이블',psu:'전원장치',cpu:'CPU와 쿨러'}[s.sel]||N[s.sel]+(c.ram[s.sel]?`: ${ST(c.ram[s.sel])}`:': 비어 있음')||''}</b>${m?`<div class="row">${m.map(a=>`<button data-do="${a[0]}">${a[1]}</button>`).join('')}</div>`:'<p class="soft">이 부분은 지금 바꿀 수 있는 것이 없습니다.</p>'}</div>`:'<p class="soft sm">그림의 부품이나 전원 버튼을 누르세요.</p>'}
  <div id="say" class="fb ${s.msg?.[0]||''}" ${s.msg?'':'hidden'}>${s.msg?`<b class="k">${{bad:'잠깐 생각해 보세요',good:'좋습니다',info:'결과'}[s.msg[0]]}</b>${s.msg[1]}`:''}</div></div></div>`}
 function done(){const k=f,note=mem.get('note.noboot','');return `<h1>범인을 증명했습니다: ${FAULTS[k].n}</h1><div class="card" style="margin-top:16px"><h3>증거</h3><ol class="flow">${s.tests.map((t,i)=>`<li>${i?t.chg.join(', ')||'그대로 다시 켜기':'처음 상태로 켜기'} → ${SYM[t.r][0]}</li>`).join('')}</ol>
 <div class="sec stack"><h3>면접이라면 이렇게 물어봅니다</h3><p>“전원은 켜지는데 다음 단계로 넘어가지 않는 PC가 있습니다. 어떻게 하시겠어요?”</p><textarea id="note" data-k="noboot" aria-label="내 답변">${esc(note)}</textarea>
 <details><summary>예시 답변 보기 (30초)</summary><p>먼저 증상을 직접 확인합니다. 최근에 바꾼 것이 있는지, 불빛이나 비프음이 있는지 봅니다. 전원을 끄고 정전기 방지를 한 뒤 모니터 케이블과 전원선처럼 쉬운 것부터 확인합니다. 메모리를 다시 꽂아 보고, 안 되면 메모리 하나만 남긴 최소 구성으로 켜 봅니다. 그다음 막대와 칸을 바꿔 가며 한 번에 하나씩 시험해 원인을 좁힙니다. 고친 뒤에는 정상 부팅을 확인하고 무엇을 했는지 기록합니다.</p></details>
 <details><summary>영어로 말하면</summary><p lang="en">First, I confirm the symptom and check the LEDs or beep codes. Then I power it off, use ESD protection, and check the simple things first, like the monitor cable and the power cables. I reseat the RAM. If it still fails, I go down to the minimum setup and test one part at a time. After it boots, I verify it and write down what I did.</p></details></div>
 <div class="sec stack"><h3>꼬리 질문</h3><details><summary>30초마다 꺼졌다 켜지면 무엇을 의심하나요?</summary><p>온도를 먼저 봅니다. 높으면 쿨러와 서멀 페이스트, 정상이면 전원장치나 합선, 메모리를 의심합니다. 하나씩 정상 부품과 바꿔 확인합니다.</p></details><details><summary>메모리 막대와 칸 가운데 무엇이 고장인지 어떻게 아나요?</summary><p>막대를 정상인 다른 칸으로 옮깁니다. 고장이 막대를 따라가면 막대, 원래 칸에 남으면 칸이나 메인보드 문제입니다.</p></details><details><summary>서버라면 무엇이 다른가요?</summary><p>모니터 없이도 원격 관리 장치(BMC)의 기록에서 멈춘 시각과 부품 이름을 볼 수 있습니다. 그래서 먼저 기록을 보고, 그다음 같은 원칙으로 좁힙니다. 서비스 중인 서버라면 영향 범위와 승인도 확인합니다.</p></details></div>
 <div class="sec"><h3>실제와 다른 점</h3><p>증상과 원인이 늘 이렇게 깔끔하지는 않습니다. DRAM 불빛이 켜져도 CPU나 메인보드가 원인일 때가 있습니다. 여기서는 생각하는 방법을 익히려고 자주 있는 원인 열 가지만 넣었습니다.</p></div>
 <div class="sec row"><button class="go" data-new="1">다른 고장으로 한 번 더</button><button data-go="home">처음 화면으로</button></div></div>`}
 x.click=(b,g)=>{const d=b?.dataset||{};
  if(d.new)return openNoboot();if(d.tip){s.hint++;s.msg=['info',tip()];draw();return show()}
  if(d.do)return act(s.sel,d.do);if(d.guess)return answer(d.guess);
  if(g==='power'){s.sel=null;return test()}
  if(g){s.sel=['board','m2','p24','case'].includes(g)?null:s.sel===g?null:g;draw()}};
 draw();
}
const BENCH=[{id:'build',tag:'부품과 순서',name:'PC를 직접 조립하기',desc:'부품 13개를 순서대로 꽂고 전원을 켭니다. 제대로 했다면 그 PC에서 진짜 리눅스가 켜집니다.',open:openBuild},{id:'noboot',tag:'자주 나오는 질문',name:'전원은 켜지는데 화면이 안 나옵니다',desc:'무작위 고장 10가지 가운데 하나를 시험 결과로 증명합니다. 할 때마다 바뀝니다.',open:openNoboot}];
// 작업대의 누름은 여기서 받는다 (리눅스 실습은 app.js)
document.addEventListener('click',e=>{if(!X?.click)return;const g=e.target.closest('[data-p]'),b=e.target.closest('button');if(g||b)X.click(b,g?.dataset.p)});
document.addEventListener('keydown',e=>{if(X?.click&&(e.key==='Enter'||e.key===' ')&&e.target.dataset?.p){e.preventDefault();X.click(null,e.target.dataset.p)}});
document.addEventListener('input',e=>{if(e.target.id==='note'&&e.target.dataset.k)mem.set('note.'+e.target.dataset.k,e.target.value)});
