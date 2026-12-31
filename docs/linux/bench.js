// 하드웨어 작업대: PC 조립, 화면이 안 나오는 PC
// 리눅스가 켜지기 전 단계라 부품의 동작은 흉내이고, 조립을 마치면 진짜 리눅스로 이어진다
MISSIONS.push({id:'first',hide:1,cli:'하드웨어',tag:'조립한 PC',name:'내가 조립한 PC에서 리눅스가 켜졌습니다',cmds:'',mem:256,view:null,
 hello:'조립한 PC에서 리눅스가 켜졌습니다. 내가 꽂은 부품이 보이는지 확인해 보세요.',
 note:'부품을 꽂는 것과 운영체제가 알아보는 것은 다릅니다. 하나씩 확인해 보겠습니다.',
 hw:()=>({power:true,dimm:{},bays:[],ports:[]}),setup:()=>[DISKS(1),NET,SENSOR,SMART('default'),SERIALS].join('\n'),
 steps:[
 {id:'c',type:'cmd',t:'CPU가 보이는지 확인하세요',why:'맨 먼저 꽂은 부품입니다. CPU가 없으면 애초에 켜지지 않으니, 보이는 것이 당연해 보입니다. 하지만 <b>몇 개로, 어떤 이름으로</b> 보이는지는 확인해야 압니다.',hint:['CPU 목록을 보는 명령입니다. ls와 cpu를 붙입니다.'],cmd:'lscpu',parts:[['lscpu','CPU 정보를 정리해서 보여 준다']],ok:c=>/^CPU\(s\):/m.test(c.out),
  read:[[/^CPU\(s\):.*$/m,'리눅스가 쓸 수 있는 CPU 수입니다.'],[/^\s*Model name:.*$/m,'모델 이름입니다. 브라우저가 흉내 내는 CPU라 오래된 이름이 나옵니다.']],end:'두뇌가 보입니다. 다음은 책상, 메모리입니다.'},
 {id:'m',type:'cmd',t:'메모리가 보이는지 확인하세요',why:'메모리를 두 개 꽂았습니다. 하나라도 덜 꽂혔다면 전체 크기가 절반으로 보였을 것입니다. <b>개수가 아니라 합계로</b> 확인합니다.',hint:['남은 메모리(free)를 읽기 쉬운 단위로 봅니다.'],cmd:'free -h',parts:[['free','메모리 전체와 남은 양'],['-h','읽기 쉬운 단위로']],ok:c=>/Mem:/.test(c.out),
  read:[[/^Mem:\s+\S+/m,'전체 크기입니다. 이 가상 PC는 128MB짜리 두 개, 256MB입니다. 커널이 먼저 쓰는 몫을 빼고 217Mi쯤으로 보입니다.']],end:'책상도 보입니다. 마지막으로 서랍, 저장장치입니다.'},
 {id:'d',type:'cmd',t:'저장장치가 보이는지 확인하세요',why:'저장장치가 안 보이면 운영체제를 설치할 수 없습니다. 실제로 조립한 뒤 가장 자주 확인하는 부분입니다.',hint:['연결된 디스크 목록(list block devices)을 보는 명령입니다.'],cmd:'lsblk',parts:[['lsblk','연결된 디스크를 보여 준다']],ok:c=>/\bsda\b/.test(c.out),
  read:[[/^sda.*$/m,'첫 번째 디스크라 sda입니다. 실제 M.2 NVMe SSD라면 nvme0n1이라는 이름으로 보입니다.']],end:'내가 꽂은 세 가지를 리눅스가 모두 알아봤습니다. 조립이 끝났다고 말할 수 있는 것은 바로 이 순간입니다.'}],
 on(){},say30:'부품을 꽂은 것과 인식된 것은 다르기 때문에, 조립한 뒤에는 운영체제에서 다시 확인합니다. CPU는 lscpu, 메모리는 free, 디스크는 lsblk로 봅니다. 하나라도 안 보이면 전원을 끄고 그 부품부터 다시 꽂아 봅니다.',
 ask:'PC를 조립한 뒤에 잘됐는지 어떻게 확인하나요?',en:'After I build the PC, I check that the system can see every part. I use lscpu for the CPU, free for the memory, and lsblk for the disk. If something is missing, I power it off and reseat that part first.',
 book:['cli1','parts'],follow:[['메모리가 절반만 보이면요?','한 개가 덜 꽂혔거나 고장일 수 있습니다. 전원을 끄고 다시 꽂아 보고, 그래도 안 되면 한 개씩 따로 꽂아 봅니다.'],['디스크가 안 보이면요?','먼저 BIOS 화면에서 보이는지 봅니다. BIOS에도 없으면 꽂힘과 케이블 문제이고, BIOS에는 있는데 운영체제에서 안 보이면 설정이나 드라이버 문제일 수 있습니다.']],
 real:'명령의 결과는 진짜 리눅스가 센 값입니다. 조립 화면의 부품 크기와 여기서 보이는 크기는 가상 PC라 실제보다 훨씬 작습니다.',after:['noboot','다음: 화면이 안 나오는 PC']});

// 받침이 있는지에 따라 조사를 고른다
const jo=(w,a,b)=>{const c=w.replace(/<[^>]+>/g,'').trim().at(-1).charCodeAt(0);return w+(c>=0xac00&&c<=0xd7a3?((c-0xac00)%28?a:b):/[013678]/.test(w.at(-1))?a:b)};
// ---------- 그림 ----------
const BOX={cpu:[215,150,110,110],A1:[346,110,24,200],A2:[382,110,24,200],B1:[418,110,24,200],B2:[454,110,24,200],p24:[508,150,24,120],p8:[110,92,74,24],cmos:[296,322,34,34],m2:[110,330,170,24],pcie:[110,400,330,22],psu:[640,440,220,130],mon:[640,60,220,150],gport:[60,392,34,38]};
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
 if(s.batt)g+=P('cmos','CMOS 건전지',BOX.cmos,`<circle cx="313" cy="339" r="15" fill="#C9D2D8" stroke="#5B7183" stroke-width="2"/>${T(313,343,'CMOS','text-anchor="middle" style="fill:#14202B;font-weight:700;font-size:9.5px"')}`);
 g+=P('pcie','그래픽카드 자리',BOX.pcie,R(BOX.pcie,'#0E1512',hl('pcie')+' rx="3"')+(on('gpu')?`<g transform="translate(0 ${s.loose==='gpu'?10:0})">${R([96,392,350,86],'#39444E','rx="8" stroke="#8FA0AC" stroke-width="2"')}<circle cx="190" cy="435" r="32" fill="#1B242C" stroke="#8FA0AC" stroke-width="3"/><circle cx="350" cy="435" r="32" fill="#1B242C" stroke="#8FA0AC" stroke-width="3"/>${T(270,440,'그래픽','text-anchor="middle"')}</g>`:T(275,417,'그래픽카드 자리 (PCIe)','text-anchor="middle" font-size="13"')));
 g+=P('gport','화면 단자',BOX.gport,R(BOX.gport,on('gpu')?'#5B7183':'#22303B',hl('gport')+' rx="3"')+(s.igpu?R([64,292,26,26],'#5B7183','rx="3" stroke="#8FA0AC"'):'')+(on('mon')?`<path d="M60 ${s.igpu&&!on('gpu')?305:411}H8V8h622v120h10" stroke="#7CC4F5" stroke-width="6" fill="none"/>`:''));
 const L=['CPU','DRAM','VGA','BOOT'];g+=`<g>${T(110,498,'점검 불빛','font-size="13"')}${L.map((l,i)=>`<circle cx="${200+i*82}" cy="493" r="7" fill="${s.led===l?'#F58A6C':'#0B1712'}" stroke="${s.led===l?'#FFD0C2':'#3D7D66'}" stroke-width="${s.led===l?3:1.5}"/>${T(213+i*82,498,l,s.led===l?'style="fill:#FFB59F;font-weight:700"':'font-size="13"')}`).join('')}</g>`;
 g+=P('psu','전원장치 자리',BOX.psu,R(BOX.psu,on('psu')?'#4A5560':'#16212A',hl('psu')+' rx="8"')+(on('psu')?`<circle cx="700" cy="505" r="44" fill="#1B242C" stroke="#8FA0AC" stroke-width="3"/>${T(800,500,'전원장치','text-anchor="middle"')}${T(800,522,'PSU','text-anchor="middle" font-size="13"')}`:T(750,510,'전원장치 자리','text-anchor="middle"')));
 g+=P('mon','모니터',BOX.mon,R(BOX.mon,'#05080B','rx="8" stroke="#8FA0AC" stroke-width="5"')+`<path d="M750 210v28M700 240h100" stroke="#8FA0AC" stroke-width="8"/>`+(s.screen||['']).map((t,i)=>T(750,(s.screen||['']).length>1?120+i*26:140,t,'text-anchor="middle"')).join(''));
 g+=`<g data-p="power" role="button" tabindex="0" aria-label="전원 버튼"><rect x="640" y="290" width="220" height="104" rx="12" fill="#24384A" stroke="#5B7183" stroke-width="2"/><circle cx="690" cy="342" r="26" fill="none" stroke="${s.on?'#52D98A':'#B9C6D0'}" stroke-width="5"/><path d="M690 306v32" stroke="#24384A" stroke-width="16"/><path d="M690 310v28" stroke="${s.on?'#52D98A':'#B9C6D0'}" stroke-width="5"/>${T(732,349,s.on?'켜짐':'전원 버튼','font-size="18"')}</g>`;
 return `<svg class="benchsvg" viewBox="0 0 880 600" aria-label="PC 내부 그림">${g}</svg>`;
}

// ---------- 1. PC 조립 ----------
const PARTS=[
 {id:'strap',n:'정전기 방지 손목띠',en:'ESD wrist strap',at:'case',w:'내 몸과 PC의 전기를 <b>같게 맞춰</b> 정전기가 부품으로 튀지 않게 하는 띠입니다. 손목에 차고, 집게는 <b>케이스의 칠하지 않은 금속</b>에 연결합니다. 메인보드에 연결하면 안 됩니다.',why:'사람은 못 느끼는 작은 정전기도 부품을 망가뜨립니다. 바로 고장 나지 않고 며칠 뒤에 이상이 나타나기도 해서, 원인을 찾기도 어렵습니다.',bad:'당장은 티가 안 나지만 나중에 이유 없이 멈추는 PC가 됩니다.',srv:'랙에 있는 접지 단자에 연결하면 정전기가 땅으로 흘러갑니다. 그 전에 전원선부터 뽑습니다.'},
 {id:'cpu',n:'CPU',en:'Processor',at:'cpu',need:['strap'],w:'계산하는 <b>두뇌</b>입니다.',why:'모든 프로그램의 명령을 처리합니다. 방향이 정해져 있어 모서리의 세모 표시를 맞춥니다. 힘을 주지 않고 얹습니다. 힘을 주면 핀이 휩니다.',bad:'화면이 전혀 안 나옵니다. 메인보드의 CPU 불빛이 켜집니다.',srv:'서버에는 CPU를 두 개 꽂는 경우가 많습니다.'},
 {id:'paste',n:'서멀 페이스트',en:'Thermal paste',at:'cpu',need:['cpu'],w:'CPU와 쿨러 사이의 틈을 메우는 <b>열 전달 크림</b>입니다.',why:'금속끼리 맞대도 눈에 안 보이는 틈에 공기가 남습니다. 공기는 열을 잘 전하지 못합니다. 콩알만큼만 바릅니다.',bad:'CPU가 뜨거워져 스스로 느려지거나 꺼집니다.',srv:'CPU를 교체할 때는 옛것을 깨끗이 닦고 새로 바릅니다. 다시 쓰지 않습니다.'},
 {id:'cooler',n:'쿨러',en:'CPU cooler',at:'cpu',need:['cpu','paste'],w:'CPU의 <b>열을 식히는</b> 장치입니다.',why:'나사를 대각선 순서로 조금씩 조여 고르게 눌러야 합니다. 팬의 전원선도 메인보드에 꽂습니다.',bad:'켜지고 얼마 안 되어 과열로 꺼집니다.',srv:'서버는 팬 여러 개가 앞에서 뒤로 바람을 밀어냅니다. 켜 둔 채로 팬만 바꿀 수 있는 서버가 많습니다.'},
 {id:'ram1',n:'메모리 1',en:'Memory (DIMM)',at:'A2',need:['strap'],w:'지금 하는 일을 펼쳐 두는 <b>책상</b>입니다. 전원을 끄면 비워집니다.',why:'두 개를 꽂을 때는 보통 CPU에서 두 번째와 네 번째 칸(A2, B2)에 꽂습니다. 짝을 맞추면 두 길로 동시에 옮겨 더 빠릅니다. 정확한 칸은 메인보드 설명서를 따릅니다.',bad:'화면이 안 나오고 DRAM 불빛이 켜지거나 비프음이 반복됩니다. <b>가장 흔한 원인</b>입니다.',srv:'서버는 작은 오류를 스스로 고치는 ECC 메모리를 씁니다.'},
 {id:'ram2',n:'메모리 2',en:'Memory (DIMM)',at:'B2',need:['strap'],w:'두 번째 메모리입니다.',why:'양쪽 걸쇠가 “딸깍” 하고 올라올 때까지 눌러야 다 꽂힌 것입니다.',bad:'하나만 덜 꽂혀도 켜지지 않거나, 용량이 절반으로 보입니다.',srv:'칸마다 DIMM_A1 같은 이름이 있어, 고장 나면 어느 칸인지 기록에 남습니다.'},
 {id:'ssd',n:'SSD',en:'Storage drive',at:'m2',need:['strap'],w:'전원을 꺼도 남는 <b>서랍</b>입니다.',why:'운영체제와 파일이 들어갑니다. M.2 자리에 비스듬히 꽂고 눌러서 나사로 고정합니다.',bad:'화면은 나오는데 “부팅할 장치가 없다”고 합니다.',srv:'서버에서는 앞쪽 칸에서 켜 둔 채로 바꿀 수 있습니다(핫스왑).'},
 {id:'mount',n:'메인보드를 케이스에 고정',en:'Mount the motherboard',at:'board',need:['cpu','cooler','ram1','ram2'],w:'모든 부품을 잇는 <b>메인보드</b>를 케이스에 넣고 나사로 고정합니다.',why:'CPU, 쿨러, 메모리는 넓은 책상 위에서 먼저 꽂는 편이 쉽습니다. 케이스 안에서는 손이 잘 안 들어갑니다. 보드 밑에 받침 나사(스탠드오프)를 빠뜨리면 금속에 닿아 합선이 납니다.',bad:'합선이 나면 켜자마자 꺼지거나 아예 안 켜집니다.',srv:'서버는 보드가 이미 고정되어 나오고, 레일로 랙에 밀어 넣습니다.'},
 {id:'psu',n:'전원장치(PSU)',en:'Power supply',at:'psu',need:['mount'],w:'벽의 전기를 부품에 맞는 전기로 <b>바꿔서 나눠 줍니다.</b>',why:'벽에서 오는 전기는 교류 220V이고, 부품은 직류 12V 같은 낮은 전압을 씁니다.',bad:'아무 반응이 없거나, 부하가 걸리면 갑자기 꺼집니다.',srv:'서버에는 보통 두 개가 있어 하나가 고장 나도 계속 켜져 있습니다.'},
 {id:'p24',n:'24핀 전원선',en:'24-pin power cable',at:'p24',need:['psu'],w:'메인보드에 전기를 주는 가장 <b>굵은 전원선</b>입니다.',why:'걸쇠가 걸릴 때까지 꾹 눌러야 합니다.',bad:'전원 버튼을 눌러도 아무 반응이 없습니다.',srv:'서버는 전원장치가 보드에 바로 꽂히는 구조가 많습니다.'},
 {id:'p8',n:'CPU 보조전원선',en:'CPU power cable',at:'p8',need:['psu'],w:'CPU만을 위한 <b>별도의 전원선</b>입니다. 4핀이나 8핀입니다.',why:'CPU는 전기를 많이 써서 따로 받습니다. 보드 구석에 있어 <b>조립할 때 가장 자주 빠뜨립니다.</b>',bad:'팬은 도는데 화면이 안 나옵니다. 면접의 “전원은 켜지는데 부팅이 안 되는 PC”에서 꼭 떠올릴 것입니다.',srv:'서버도 CPU 전원은 따로 관리합니다.'},
 {id:'gpu',n:'그래픽카드(GPU)',en:'Graphics card',at:'pcie',need:['mount'],w:'<b>화면을 만들고</b>, 같은 계산을 한꺼번에 많이 합니다.',why:'PCIe라는 넓은 통로에 꽂습니다. 끝의 걸쇠가 걸려야 합니다. CPU에 화면 기능(내장 그래픽)이 있으면 없어도 됩니다. 이 PC의 CPU에는 없습니다.',bad:'내장 그래픽이 없는 PC라면 켜져도 화면이 안 나오고 VGA 불빛이 켜집니다.',srv:'일반 서버에는 거의 없고, AI용 서버에는 여러 개가 들어갑니다.'},
 {id:'mon',n:'모니터 케이블',en:'Monitor cable',at:'gport',need:['gpu'],w:'그래픽카드의 신호를 <b>모니터로</b> 보냅니다.',why:'그래픽카드가 있으면 메인보드가 아니라 <b>그래픽카드 쪽 단자</b>에 꽂아야 합니다.',bad:'PC는 정상인데 화면만 검습니다. 가장 먼저 확인할 쉬운 원인입니다.',srv:'서버는 평소 모니터 없이 쓰고, 원격 관리 장치(BMC)로 화면을 봅니다.'}];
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
  paint(`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>PC를 직접 조립해 보세요</h1>${bookBtn(['parts','boot'])}<span class="soft" id="cnt">${st.done.length} / ${PARTS.length}개 완료</span></div>
  <p class="lead">면접에서는 “부품을 말해 보세요”, “어떤 순서로 조립하나요?”라고 묻습니다. 부품을 고르고, 그림에서 꽂을 자리를 누르세요. 순서가 틀리면 이유를 알려 줍니다.</p>
  <div class="lab"><div class="stack">${st.fin?recap():''}<div class="card"><h3>부품</h3><div class="tray">${PARTS.map(q=>`<button data-pick="${q.id}" class="${st.sel===q.id?'sel':''} ${st.in[q.id]?'used':''}" ${st.in[q.id]?'disabled':''}>${q.n}<small lang="en">${q.en}</small></button>`).join('')}</div>
  ${p?`<div class="sec stack"><h2>${p.n}${p.n.includes(p.en)?'':` <small lang="en">${p.en}</small>`}</h2><p>${p.w}</p><p>${p.why}</p><div class="know"><p><b>고장 나거나 빠지면</b> ${p.bad}</p><p style="margin-top:8px"><b>서버에서는</b> ${p.srv}</p></div><p><b>그림에서 꽂을 자리를 누르세요.</b></p><div><button data-where="1">자리를 모르겠어요</button></div></div>`:`<p class="soft">${left?'부품을 하나 골라 보세요. 무엇부터 해야 할까요?':'모두 꽂았습니다. 그림의 전원 버튼을 눌러 보세요.'}</p>`}${hwRefs('build')}
  </div></div><div class="right"><div id="pic">${pcsvg(st)}</div><button class="pwr" data-pw="1">${st.on?'전원 끄기':'전원 켜기'}</button><div id="say" class="fb ${st.msg?.[0]||''}" ${st.msg?'':'hidden'}>${st.msg?`<b class="k">${{bad:'잠깐 생각해 보세요',good:'좋습니다',info:'알아 두기'}[st.msg[0]]}</b>${st.msg[1]}`:''}</div></div></div>`)}
 const recap=()=>`<div class="card"><h2>조립 순서를 정리하면</h2><ol class="flow"><li><b>안전</b>: 전원 분리, 정전기 방지</li><li><b>보드에 먼저</b>: CPU → 서멀 페이스트와 쿨러 → 메모리 → SSD. 넓은 곳에서 하는 편이 쉽습니다.</li><li><b>케이스에 고정</b>: 받침 나사를 확인하고 보드를 넣습니다.</li><li><b>전기 연결</b>: 전원장치 → 24핀 → CPU 보조전원</li><li><b>마무리</b>: 그래픽카드 → 모니터 케이블</li><li><b>확인</b>: 전원을 켜서 POST를 통과하는지, 운영체제가 부품을 모두 알아보는지 봅니다.</li></ol><p class="soft">정해진 순서가 하나만 있는 것은 아닙니다. 다만 <b>왜 그 순서인지</b> 설명할 수 있어야 합니다.</p><div class="sec stack"><h3>면접이라면 이렇게 물어봅니다</h3><p>“PC 부품을 말해 보세요. 조립은 어떤 순서로 하나요?”</p><textarea id="note" data-k="build" aria-label="내 답변">${esc(mem.get('note.build',''))}</textarea><details><summary>예시 답변 보기 (30초)</summary><p>CPU는 계산하는 두뇌, 메모리는 지금 하는 일을 펼쳐 두는 책상, SSD는 전원을 꺼도 남는 서랍입니다. 메인보드가 이들을 잇고, 전원장치가 전기를 나눠 주고, 쿨러가 열을 식힙니다. 조립은 전원을 분리하고 정전기를 막은 뒤, 보드에 CPU, 쿨러, 메모리, M.2 SSD를 먼저 꽂습니다. 그다음 케이스에 보드를 고정하고 전원선과 그래픽카드를 연결합니다. 마지막으로 켜서 POST를 통과하는지 확인합니다.</p></details><details><summary>영어로 말하면</summary><p lang="en">The CPU does the calculations, the RAM holds what I’m working on now, and the SSD keeps data when the power is off. The motherboard connects everything, the power supply gives power, and the cooler removes heat. To build a PC, I use ESD protection first. I put the CPU, the cooler, the RAM, and the M.2 SSD on the motherboard, and then I mount it in the case. After that, I connect the power cables and the graphics card. Finally, I power it on and check that it passes POST.</p></details></div></div>`;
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
  const seq=[['CPU',['신호 없음'],'전원장치가 전기를 보내고, 메인보드의 펌웨어(UEFI)가 깨어납니다. 먼저 <b>CPU</b>를 확인합니다.'],['DRAM',['신호 없음'],'다음은 <b>메모리</b>입니다. 여기서 문제가 있으면 DRAM 불빛에서 멈춥니다.'],['VGA',['점검 중'],'<b>그래픽카드</b>를 찾습니다. 이때부터 화면이 나올 수 있습니다.'],['BOOT',['SSD 찾음'],'<b>부팅할 장치</b>를 찾습니다. 여기까지가 POST(켜질 때 하는 자가 점검)입니다.'],['',['GRUB','리눅스 선택'],'POST를 통과했습니다. 부트로더 <b>GRUB</b>이 리눅스 커널을 메모리에 올립니다.'],['',['리눅스 준비 완료'],'커널이 부품을 알아보고, systemd 같은 첫 프로그램이 서비스를 켭니다. 이제 <b>진짜 리눅스</b>로 들어갈 수 있습니다.']];
  let i=0;const tick=()=>{const q=seq[i++];st.led=q[0];st.screen=q[1];st.msg=['good',q[2]];if(i===seq.length){clearInterval(x.tm);st.fin=true;const d=mem.get('done',{});d.build={h:0,m:0};mem.set('done',d);st.msg[1]+='<div class="row" style="margin-top:12px"><button class="go" data-go="first">내가 조립한 PC에서 리눅스 켜기</button></div>'}draw()};tick();x.tm=setInterval(tick,2600)}
 x.click=(b,g)=>{if(b?.dataset.pw)g='power';if(b?.dataset.pick){st.sel=b.dataset.pick;st.lit=null;st.msg=null;draw();if(phone.matches)$('.card .sec')?.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  if(b?.dataset.where){const p=part();st.lit=[p.id==='ram2'&&st.in.B2?'A2':p.id==='ram1'&&st.in.A2?'B2':p.at];st.msg=['info',p.at==='case'?'초록색 판 바깥의 케이스 금속 부분을 누르세요.':p.at==='board'?'메인보드(초록색 판)의 빈 곳을 누르세요.':'노란 테두리로 표시했습니다. 왜 그 자리인지 설명을 함께 읽어 보세요.'];draw();return}
  if(g==='power')return power();if(g)put(g)};
 x.auto=()=>st;draw();
}

// ---------- 용의자를 지워 가는 실습 (화면이 안 나오는 PC, 켜졌다가 꺼지는 PC) ----------
// D.sim(고장, 구성) 이 증상을 돌려준다. 시험할 때마다 맞지 않는 고장을 지우고, 하나만 남아야 증명된 것으로 본다
const N={A1:'A1 칸',A2:'A2 칸',B1:'B1 칸',B2:'B2 칸'};
function detective(D){
 document.title=D.name;const ids=Object.keys(D.F),pool=[...ids,...D.more];let f=pool[Math.random()*pool.length|0];const q=new URLSearchParams(location.search).get('fault');if(ids.includes(q))f=q;
 const s={c:D.base(),on:false,safe:false,sel:null,tests:[],chg:[],msg:null,hint:0,end:false};const x=X={fault:f,s,D};
 const left=()=>ids.filter(k=>s.tests.every(t=>D.sim(k,t.c)===t.r)),cp=c=>JSON.parse(JSON.stringify(c)),nm=k=>D.F[k].n,sy=r=>D.SYM[r][0].replace(/<\/?b>/g,'');
 function test(){
  if(s.on){s.on=false;s.msg=['info','전원을 껐습니다. 이제 부품을 만져도 됩니다.'];return draw()}
  const before=left(),r=D.sim(f,s.c),t={c:cp(s.c),r,chg:s.chg.slice()};s.tests.push(t);s.on=true;const cut=before.filter(k=>!left().includes(k));
  let m=`${D.SYM[r][0]}.`;
  if(s.tests.length===1)m+=' 이것이 처음 증상입니다. 이 증상만으로도 용의자가 많이 줄었습니다.';
  else{if(s.chg.length>1)m+=` <br><b>주의:</b> 지난 시험 뒤에 ${s.chg.length}가지(${s.chg.join(', ')})를 바꿨습니다. 한 번에 하나만 바꿔야 무엇 때문인지 확실합니다.`;
   if(!s.chg.length)m+='<br>바꾼 것이 없으니 결과도 같습니다. 하나를 바꾸고 다시 켜 보세요.';
   else if(cut.length)m+=`<br>이 결과로 <b>${cut.map(nm).join(', ')}</b>, 이 ${cut.length}가지가 용의자에서 빠집니다.`;
   else m+='<br>용의자가 줄지 않았습니다. 다른 것을 시험해 보세요.'}
  if(r==='OK')m+='<br>정상입니다. 무엇이 범인이었는지 아래에서 지목해 보세요.';
  s.chg=[];s.msg=[r==='OK'?'good':'info',m];draw();show()}
 function act(k,a){
  if(s.on){s.msg=['bad','전원이 켜져 있습니다. 부품은 반드시 <b>끄고</b> 만집니다. 전원 버튼을 눌러 끄세요.'];draw();return show()}
  if(!s.safe&&k!=='mon'&&k!=='gport'){s.pend=[k,a];s.msg=['bad','덮개 안을 만지기 전에 할 일이 있습니다. 버튼으로 꺼도 전원선이 꽂혀 있으면 메인보드에는 약한 전기가 계속 흐릅니다.<div class="row" style="margin-top:10px"><button class="go" data-safe="1">전원선을 뽑고 정전기 방지 손목띠를 찬다</button></div>'];draw();return show()}
  const d=D.act(k,a,s.c);if(!d)return;s.chg.push(d);s.sel=null;s.msg=['info',`<b>${d}</b> 했습니다. 이제 <b>전원을 켜서</b> 결과가 달라지는지 보세요.`];draw();show()}
 function tip(){const l=left(),r=s.tests.at(-1)?.r;
  if(!r)return'먼저 전원을 켜서 <b>증상을 직접</b> 보세요. 들은 말이 아니라 내가 본 증상에서 시작합니다.';
  if(s.on&&r!=='OK')return'증상을 봤으면 전원을 끄세요. 켜진 채로는 부품을 만질 수 없습니다.';
  if(r==='OK'&&l.length===1)return'증명이 끝났습니다. 아래에서 범인을 지목하세요.';
  return D.tip(r,s.c,l.map(nm))}
 function answer(k){const l=left();
  if(!l.includes(k)){const w=s.tests.findIndex(t=>D.sim(k,t.c)!==t.r);s.msg=['bad',`${nm(k)}이라면 시험 ${w+1}에서 “${sy(D.sim(k,s.tests[w].c))}”라는 결과가 나왔어야 합니다. 실제로는 “${sy(s.tests[w].r)}”였습니다. 그래서 이것은 범인이 아닙니다.`]}
  else if(l.length>1)s.msg=['bad',`그럴 수도 있습니다. 하지만 아직 <b>증명되지 않았습니다.</b> 지금까지의 결과는 ${l.filter(q=>q!==k).map(nm).join(', ')}일 때도 똑같이 나옵니다. 둘을 가르는 시험을 하나 더 해 보세요.`];
  else if(s.tests.at(-1).r!=='OK')s.msg=['bad','범인은 맞습니다. 하지만 아직 고쳐지지 않았습니다. 고친 뒤 <b>정상으로 켜지는 것까지</b> 확인해야 끝입니다.'];
  else{s.end=true;const d=mem.get('done',{});d[D.id]={h:s.hint,m:0};mem.set('done',d);draw();scrollTo({top:0,behavior:'smooth'});return}
  draw();show()}
 const show=()=>$('#say')?.scrollIntoView({block:'nearest',behavior:'smooth'});
 function draw(){
  const c=s.c,l=left(),r=s.tests.at(-1)?.r,pic={...D.pic(c),sel:s.sel,on:s.on,led:s.on?D.SYM[r][1]:'',screen:s.on?D.SYM[r][2]:['꺼짐'],hot:s.on&&/도/.test(D.SYM[r][2].join())&&!/45도/.test(D.SYM[r][2].join())};
  const head=`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>${s.end?`범인을 증명했습니다: ${nm(f)}`:D.h1}</h1>${bookBtn(D.book)}<span class="soft" id="cnt">시험 ${s.tests.length}번</span></div>`;
  if(s.end){paint(head+done());return}
  const m=s.sel&&D.menu(s.sel,c);
  paint(`${head}<p class="lead">${D.lead}</p>
  <div class="lab"><div class="stack">
  <div class="card"><h2>생각하는 순서</h2><p>형사가 용의자를 한 명씩 지워 가는 것과 같습니다. 부품을 아무거나 바꾸는 것이 아니라, <b>시험 하나를 할 때마다 용의자가 줄어야</b> 합니다.</p>
  ${D.know.map((k,i)=>`<details class="know"${i||s.tests.length?'':' open'}><summary>먼저 알기: ${k[0]}</summary><div>${k[1]}</div></details>`).join('')}
  <div class="sec"><h3>남은 용의자 ${l.length}</h3><div class="sus">${ids.map(k=>`<span class="${l.includes(k)?'':'no'}">${nm(k)}</span>`).join('')}</div><p class="soft sm" style="margin-top:8px">지금까지의 시험 결과와 맞지 않는 것은 줄을 그었습니다. ${D.other}</p></div>
  <div class="row"><button data-tip="1">다음에 무엇을 할지 힌트</button><button data-new="1">다른 고장으로 새로 시작</button></div>${hwRefs(D.id)}</div>
  <div class="card"><h3>시험 기록</h3>${s.tests.length?`<div style="overflow-x:auto"><table><tr><th style="white-space:nowrap">번호</th><th>바꾼 것</th><th>결과</th></tr>${s.tests.map((t,i)=>`<tr><td>${i+1}</td><td>${i?t.chg.join(', ')||'없음':'처음 상태'}</td><td>${D.SYM[t.r][0]}</td></tr>`).join('')}</table></div>`:'<p class="soft">아직 켜 보지 않았습니다. 그림의 전원 버튼을 눌러 증상을 확인하세요.</p>'}</div>
  ${s.tests.length>1?`<div class="card"><h3>범인을 지목하세요</h3><div class="row">${ids.map(k=>`<button data-guess="${k}">${nm(k)}</button>`).join('')}</div></div>`:''}
  </div><div class="right"><div id="pic">${pcsvg(pic)}</div><button class="pwr" data-pw="1">전원 버튼 누르기</button>
  ${s.sel?`<div class="pop stack" style="margin:0"><b>${D.title(s.sel,c)}</b>${m?`<div class="row">${m.map(a=>`<button data-do="${a[0]}">${a[1]}</button>`).join('')}</div>`:'<p class="soft">이 부분은 지금 바꿀 수 있는 것이 없습니다.</p>'}</div>`:'<p class="soft sm">그림의 부품이나 전원 버튼을 누르세요.</p>'}
  <div id="say" class="fb ${s.msg?.[0]||''}" ${s.msg?'':'hidden'}>${s.msg?`<b class="k">${{bad:'잠깐 생각해 보세요',good:'좋습니다',info:'결과'}[s.msg[0]]}</b>${s.msg[1]}`:''}</div></div></div>`)}
 const done=()=>`<div class="card" style="margin-top:16px"><p>${D.F[f].why}</p><div class="sec"><h3>증거</h3><ol class="flow">${s.tests.map((t,i)=>`<li>${i?t.chg.join(', ')||'그대로 다시 켜기':'처음 상태로 켜기'} → ${D.SYM[t.r][0]}</li>`).join('')}</ol></div>
 ${talk(D)}<div class="sec"><h3>실제와 다른 점</h3><p>${D.real}</p></div>
 <div class="sec row"><button class="go" data-new="1">다른 고장으로 한 번 더</button><button data-go="home">처음 화면으로</button></div></div>`;
 x.click=(b,g)=>{const d=b?.dataset||{};if(d.pw)g='power';
  if(d.new)return detective(D);if(d.tip){s.hint++;s.msg=['info',tip()];draw();return show()}
  if(d.safe){s.safe=true;const p=s.pend;act(...p);s.msg[1]='전원선을 뽑고 손목띠를 찼습니다. 다시 켤 때는 전원선을 꽂고, 만질 때는 다시 뽑는 것으로 하겠습니다.<br>'+s.msg[1];draw();return show()}
  if(d.do)return act(s.sel,d.do);if(d.guess)return answer(d.guess);if(d.book)return;
  if(g==='power'){s.sel=null;return test()}
  if(g){s.sel=!D.menu(g,s.c)&&!N[g]?null:s.sel===g?null:g;draw()}};
 draw();
}
// 면접 답변 묶음
const talk=D=>`<div class="sec stack"><h3>면접이라면 이렇게 물어봅니다</h3><p>“${D.ask}”</p><textarea id="note" data-k="${D.id}" aria-label="내 답변">${esc(mem.get('note.'+D.id,''))}</textarea><details><summary>예시 답변 보기 (30초)</summary><p>${D.say30}</p></details><details><summary>영어로 말하면</summary><p lang="en">${D.en}</p></details></div><div class="sec stack"><h3>꼬리 질문</h3>${D.follow.map(q=>`<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join('')}</div>`;

const ST=s=>s===9?'정상 예비 메모리':`메모리 막대 ${s}`;
const NOBOOT={id:'noboot',name:'화면이 안 나오는 PC',book:['nodisplay','boot'],h1:'전원은 켜지는데 화면이 안 나옵니다',lead:'하드웨어 면접에서 아주 자주 나오는 질문입니다. 고장은 매번 무작위로 바뀝니다. 짐작이 아니라 <b>시험 결과로</b> 범인을 증명하세요.',
 F:{loose:{n:'A2 칸의 메모리가 덜 꽂힘',why:'가장 흔한 원인입니다. 걸쇠가 양쪽 모두 올라와야 다 꽂힌 것입니다.'},s1:{n:'메모리 막대 1 불량',why:'막대를 다른 칸에 꽂아도 고장이 따라왔습니다. 그래서 칸이 아니라 막대입니다.'},s2:{n:'메모리 막대 2 불량',why:'막대를 다른 칸에 꽂아도 고장이 따라왔습니다. 그래서 칸이 아니라 막대입니다.'},A2:{n:'메모리 칸 A2 불량',why:'정상 메모리를 꽂아도 그 칸에서만 고장이 났습니다. 그래서 막대가 아니라 칸이고, 메인보드를 수리하거나 바꿔야 합니다.'},B2:{n:'메모리 칸 B2 불량',why:'정상 메모리를 꽂아도 그 칸에서만 고장이 났습니다. 그래서 막대가 아니라 칸이고, 메인보드를 수리하거나 바꿔야 합니다.'},
  p8:{n:'CPU 보조전원선 빠짐',why:'팬은 다른 전원으로 돌기 때문에 켜진 것처럼 보입니다. 정작 CPU는 전기를 못 받고 있었습니다.'},gpu:{n:'그래픽카드 덜 꽂힘',why:'무거운 카드라 옮기는 중에 자주 빠집니다. 끝의 걸쇠까지 걸어야 합니다.'},mon:{n:'모니터 케이블 빠짐',why:'PC는 처음부터 정상이었습니다. 쉬운 것을 먼저 확인하는 이유입니다.'},psu:{n:'전원장치 약해짐',why:'켜는 순간은 버티지만 부품들이 전기를 쓰기 시작하면 모자라 꺼졌습니다. 그래서 화면이 나오기도 전에 다시 시작했습니다.'},cmos:{n:'BIOS 설정이 꼬임',why:'잘못된 설정으로 시작에 실패할 때마다 메인보드가 스스로 다시 켰습니다. CMOS를 초기화해 처음 값으로 돌리자 켜졌습니다. 부품은 모두 정상이었습니다.'}},
 more:['s1','s2','A2','B2','loose','psu','cmos'],base:()=>({ram:{A2:1,B2:2},gpu:true,re:{},newpsu:false}),
 // 고장 f인 PC를 지금 구성 c로 켜면 어떤 증상이 나올까
 sim(f,c){const sl=['A1','A2','B1','B2'].filter(k=>c.ram[k]);if(f==='p8'&&!c.re.p8)return'CPU';if(!sl.length)return'DRAM';
  for(const k of sl){const s=c.ram[k];if((f==='s1'&&s===1)||(f==='s2'&&s===2)||f===k||(f==='loose'&&k==='A2'&&!c.re.A2))return'DRAM'}
  if(!c.gpu||(f==='gpu'&&!c.re.gpu))return'VGA';if((f==='psu'&&!c.newpsu)||(f==='cmos'&&!c.re.cmos))return'LOOP';if(f==='mon'&&!c.re.mon)return'NOSIG';return'OK'},
 SYM:{CPU:['팬은 도는데 화면 없음, <b>CPU 불빛</b>','CPU',['신호 없음']],DRAM:['팬은 도는데 화면 없음, <b>DRAM 불빛</b>, 비프음 반복','DRAM',['신호 없음']],VGA:['팬은 도는데 화면 없음, <b>VGA 불빛</b>','VGA',['신호 없음']],NOSIG:['불빛은 모두 정상이고 짧은 비프음 한 번, 그런데 <b>화면만 검음</b>','',['신호 없음']],LOOP:['전원 불이 켜지고 팬도 도는데 화면 없음, <b>30초마다 꺼졌다 켜짐</b>을 반복','',['신호 없음','꺼졌다 켜짐']],OK:['<b>정상 부팅</b>','',['정상 부팅']]},
 act(k,a,c){if(N[k]){if(a==='out'){const d=`${N[k]}에서 ${ST(c.ram[k])} 빼기`;delete c.ram[k];return d}if(a==='re'){c.re[k]=true;return`${N[k]} 다시 꽂기`}
   if(a==='sw9'){const d=`${N[k]}의 ${jo(ST(c.ram[k]),'을','를')} 정상 예비 메모리로 바꾸기`;c.ram[k]=9;c.re[k]=true;return d}
   const st=+a.slice(2),from=Object.keys(c.ram).find(q=>c.ram[q]===st);if(from)delete c.ram[from];c.ram[k]=st;c.re[k]=true;return`${jo(ST(st),'을','를')} ${from?N[from]+'에서 ':''}${N[k]}에 꽂기`}
  if(k==='pcie'){if(a==='re'){c.re.gpu=c.gpu=true;return'그래픽카드 다시 꽂기'}c.gpu=false;return'그래픽카드 빼기'}
  if(k==='p8'){c.re.p8=true;return'CPU 보조전원선 다시 꽂기'}if(k==='gport'||k==='mon'){c.re.mon=true;return'모니터 케이블 다시 꽂기'}
  if(k==='psu'){c.newpsu=a==='sw';return c.newpsu?'정상 전원장치로 바꾸기':'원래 전원장치로 되돌리기'}if(k==='cmos'){c.re.cmos=true;return'CMOS 초기화(건전지를 잠깐 뺐다 끼우기)'}},
 menu(k,c){if(N[k])return c.ram[k]?[['re','뺐다가 다시 꽂기'],['out','빼 두기'],...(Object.values(c.ram).includes(9)?[]:[['sw9','정상 예비 메모리로 바꾸기']])]:[1,2,9].map(q=>['in'+q,`${ST(q)} 꽂기`]);
  if(k==='pcie')return c.gpu?[['re','뺐다가 다시 꽂기'],['out','빼 두기']]:[['re','다시 꽂기']];
  return{p8:[['re','CPU 보조전원선을 다시 꽂기']],gport:[['re','모니터 케이블을 다시 꽂기']],mon:[['re','모니터 케이블을 다시 꽂기']],psu:[c.newpsu?['old','원래 전원장치로 되돌리기']:['sw','정상인 다른 전원장치로 바꾸기']],cmos:[['clr','건전지를 잠깐 빼서 BIOS 설정 초기화하기']]}[k]},
 title:(k,c)=>({p8:'CPU 보조전원선',pcie:'그래픽카드',gport:'모니터 케이블',mon:'모니터 케이블',psu:'전원장치'+(c.newpsu?': 정상인 것으로 바꿈':''),cmos:'CMOS 건전지'})[k]||N[k]+(c.ram[k]?`: ${ST(c.ram[k])}`:': 비어 있음'),
 pic:c=>({batt:1,in:{cpu:1,paste:1,cooler:1,mount:1,psu:1,p24:1,p8:1,ssd:1,gpu:c.gpu,mon:1,...Object.fromEntries(Object.keys(c.ram).map(k=>[k,1]))}}),
 tip(r,c,l){if(r==='OK'&&!l.some(x=>x.includes('메모리')))return`켜졌지만 아직 ${l.join(', ')} 가운데 무엇인지 모릅니다. 바꾼 부품을 <b>원래 것으로 되돌려</b> 다시 켜 보세요. 다시 꺼지면 그 부품이 범인입니다.`;if(r==='OK')return`켜졌지만 아직 ${l.join(', ')} 가운데 무엇인지 모릅니다. 의심되는 막대를 다른 정상 칸에 꽂아 보거나, 의심되는 칸에 정상 예비 메모리를 꽂아 보세요. <b>고장이 막대를 따라가면 막대, 칸에 남으면 칸</b>입니다.`;
  if(r==='CPU')return'CPU 불빛은 CPU 자체보다 <b>CPU 보조전원선</b>이 빠진 경우가 더 흔합니다. 보드 왼쪽 위 구석을 보세요.';if(r==='VGA')return'VGA 불빛은 그래픽카드입니다. 가장 쉬운 방법은 다시 꽂는 것입니다.';if(r==='NOSIG')return'PC는 정상으로 켜졌다고 말하고 있습니다. 그렇다면 PC 밖, <b>모니터와 케이블</b>을 봅니다.';if(r==='LOOP')return'점검 불빛 하나에서 멈춘 것이 아니라 계속 다시 시작합니다. <b>전기가 모자라거나 BIOS 설정이 꼬였을 때</b>의 모습입니다. 돈이 안 드는 것부터, 메인보드의 동그란 건전지를 눌러 설정을 초기화해 보세요.';
  if(!c.re.A2&&c.ram.A2)return'DRAM 불빛은 메모리입니다. 돈이 안 드는 방법부터, <b>다시 꽂기</b>를 A2 칸부터 해 보세요.';if(Object.keys(c.ram).length>1)return'다시 꽂아도 같습니다. 메모리를 <b>하나만</b> 남기고 켜 보세요. 부품을 줄여 가장 단순하게 만드는 것을 최소 구성이라고 합니다.';
  return'이 막대와 이 칸 가운데 하나가 문제입니다. 막대를 <b>다른 칸으로</b> 옮기거나, 이 칸에 <b>다른 막대</b>를 꽂아 보세요. 한 번에 하나만 바꿉니다.'},
 know:[['POST와 불빛, 비프음','전원을 켜면 메인보드가 CPU → 메모리 → 그래픽 → 저장장치 순서로 부품을 점검합니다. 이것이 <b>POST</b>입니다. 리눅스가 시작되기 전이라 로그를 볼 수 없습니다. 대신 메인보드가 <b>멈춘 곳의 불빛</b>을 켜거나 <b>비프음</b>으로 알려 줍니다. 불빛이 없는 보드도 있고, 소리의 뜻은 제조사마다 달라서 설명서를 봅니다.'],['네 가지 원칙','① <b>쉬운 것부터</b>: 케이블과 다시 꽂기는 돈도 시간도 안 듭니다.<br>② <b>한 번에 하나만</b>: 두 개를 함께 바꾸면 고쳐져도 원인을 모릅니다.<br>③ <b>최소 구성</b>: 꼭 필요한 부품만 남겨 문제를 단순하게 만듭니다.<br>④ <b>맞교환</b>: 정상인 것과 바꿔 봅니다. 고장이 부품을 따라가면 부품, 자리에 남으면 자리 문제입니다.']],
 other:'여기 없는 원인(CPU나 메인보드 고장)은 마지막에 의심합니다.',ask:'전원은 켜지는데 다음 단계로 넘어가지 않는 PC가 있습니다. 어떻게 하시겠어요?',
 say30:'먼저 증상을 직접 확인합니다. 최근에 바꾼 것이 있는지, 불빛이나 비프음이 있는지 봅니다. 전원을 끄고 전원선을 뽑은 뒤 정전기 방지를 하고, 모니터 케이블과 전원선처럼 쉬운 것부터 확인합니다. 메모리를 다시 꽂아 보고, 안 되면 메모리 하나만 남긴 최소 구성으로 켜 봅니다. 그다음 막대와 칸을 바꿔 가며 한 번에 하나씩 시험해 원인을 좁힙니다. 30초마다 다시 켜지면 BIOS 설정 초기화와 전원장치 교체도 시험합니다. 고친 뒤에는 정상 부팅을 확인하고 무엇을 했는지 기록합니다.',
 en:'First, I confirm the symptom and check the LEDs or beep codes. Then I power it off, unplug it, use ESD protection, and check the simple things first, like the monitor cable and the power cables. I reseat the RAM. If it still fails, I go down to the minimum setup and test one part at a time. If it keeps restarting, I also clear the CMOS and try a known-good power supply. After it boots, I verify it and write down what I did.',
 follow:[['30초마다 꺼졌다 켜지면 무엇을 의심하나요?','화면이 아예 안 나오면 전원장치, BIOS 설정, 메모리를 의심합니다. 화면이 나왔다가 꺼지면 온도를 먼저 봅니다. 높으면 팬과 쿨러 쪽, 정상이면 전원장치나 메모리 쪽입니다. 이 경우는 “켜졌다가 얼마 못 가 꺼집니다” 실습에서 해 볼 수 있습니다.'],['메모리 막대와 칸 가운데 무엇이 고장인지 어떻게 아나요?','막대를 정상인 다른 칸으로 옮깁니다. 고장이 막대를 따라가면 막대, 원래 칸에 남으면 칸이나 메인보드 문제입니다.'],['서버라면 무엇이 다른가요?','모니터 없이도 원격 관리 장치(BMC)의 기록에서 멈춘 시각과 부품 이름을 볼 수 있습니다. 그래서 먼저 기록을 보고, 그다음 같은 원칙으로 좁힙니다. 서비스 중인 서버라면 영향 범위와 승인도 확인합니다.']],
 real:'증상과 원인이 늘 이렇게 깔끔하지는 않습니다. DRAM 불빛이 켜져도 CPU나 메인보드가 원인일 때가 있습니다. 여기서는 생각하는 방법을 익히려고 자주 있는 원인 열 가지만 넣었습니다.'};

const LOOP={id:'loop',name:'켜졌다가 꺼지는 PC',book:['loop','nodisplay'],h1:'켜졌다가 얼마 못 가 꺼집니다',lead:'화면은 나오는데 버티지 못하고 꺼지는 PC입니다. 이번에는 <b>몇 초 만에 꺼지는지, 얼마나 뜨거운지</b>가 단서입니다. 고장은 매번 바뀝니다.',
 F:{paste:{n:'서멀 페이스트가 말라 있음',why:'팬은 잘 돌았지만 CPU의 열이 쿨러로 건너가지 못했습니다. 오래된 PC에서 흔합니다.'},fan:{n:'CPU 팬이 멈춤',why:'팬의 전원선이 빠져 있었습니다. 쿨러가 달려 있어도 바람이 없으면 금방 뜨거워집니다.'},dust:{n:'먼지로 바람길이 막힘',why:'천천히 뜨거워졌습니다. 식히는 힘이 조금 모자랐기 때문입니다. 서버에서도 막힌 바람길은 흔한 과열 원인입니다.'},short:{n:'보드 아래 합선',why:'보드 뒷면이 케이스 금속에 닿아 있었습니다. 전원장치가 위험을 느끼고 바로 끊었습니다.'},psu:{n:'전원장치 약해짐',why:'가벼운 일은 버티지만, 부품이 전기를 많이 쓰는 순간 모자라 꺼졌습니다.'},ram:{n:'메모리가 불안정함',why:'켜지기는 해도 쓰다 보면 오류가 나서 다시 시작했습니다.'},gpu:{n:'그래픽카드 불량',why:'일을 시작하면 문제를 일으켜 PC 전체를 꺼뜨렸습니다.'}},
 more:['psu','ram','gpu','psu','ram','gpu'],base:()=>({re:{},clean:false,newpsu:false,ram:'old',gpu:'old'}),
 sim(f,c){if(f==='short'&&!c.re.short)return'FAST';if(f==='fan'&&!c.re.fan)return'NOFAN';if(f==='paste'&&!c.re.paste)return'HOT';if(f==='dust'&&!c.clean)return'SLOW';
  if(f==='psu'&&!c.newpsu&&c.gpu!=='none')return'LOOP';if(f==='ram'&&c.ram==='old')return'LOOP';if(f==='gpu'&&c.gpu==='old')return'LOOP';return'OK'},
 SYM:{FAST:['<b>2초 만에</b> 꺼짐. 화면이 뜨기도 전에 팬이 돌다가 멈춤','',['2초 만에','꺼짐']],NOFAN:['<b>30초</b> 뒤 꺼짐. CPU <b>97도</b>, <b>CPU 팬이 안 돎</b>','',['CPU 97도','꺼짐']],HOT:['<b>30초</b> 뒤 꺼짐. CPU <b>97도</b>, 팬은 정상으로 돎','',['CPU 97도','꺼짐']],SLOW:['<b>5분</b> 뒤 꺼짐. CPU가 천천히 올라 <b>92도</b>, 팬은 돌지만 바람이 약함','',['CPU 92도','꺼짐']],LOOP:['<b>30초</b>쯤 뒤 꺼졌다 켜짐을 반복. CPU <b>45도</b>로 정상, 팬도 정상','',['CPU 45도','꺼졌다 켜짐']],OK:['<b>10분 넘게 정상.</b> CPU 47도','',['정상 작동']]},
 act(k,a,c){const r={paste:()=>(c.re.paste=true,'쿨러를 떼어 서멀 페이스트를 닦고 새로 바르기'),fan:()=>(c.re.fan=true,'CPU 팬 전원선을 다시 꽂기'),clean:()=>(c.clean=true,'먼지를 청소하고 바람길 열기'),short:()=>(c.re.short=true,'보드를 들어내 받침 나사를 맞추고 다시 고정하기'),newpsu:()=>(c.newpsu=true,'정상 전원장치로 바꾸기'),ramnew:()=>(c.ram='new','정상 메모리로 바꾸기'),ramold:()=>(c.ram='old','원래 메모리로 되돌리기'),gout:()=>(c.gpu='none','그래픽카드를 빼고 모니터 선을 메인보드에 꽂기'),gold:()=>(c.gpu='old','원래 그래픽카드 다시 꽂기'),gnew:()=>(c.gpu='new','정상 그래픽카드로 바꾸기'),oldpsu:()=>(c.newpsu=false,'원래 전원장치로 되돌리기')}[a];return r&&r()},
 menu(k,c){if(k==='A2'||k==='B2')return[c.ram==='old'?['ramnew','정상 메모리로 바꾸기']:['ramold','원래 메모리로 되돌리기']];
  if(k==='pcie'||k==='gport')return[...(c.gpu!=='none'?[['gout','빼고 모니터 선을 메인보드에 꽂기']]:[]),...(c.gpu!=='old'?[['gold','원래 그래픽카드 꽂기']]:[]),...(c.gpu!=='new'?[['gnew','정상 그래픽카드로 바꾸기']]:[])];
  return{cpu:[['fan','팬 전원선을 다시 꽂기'],['paste','쿨러를 떼어 서멀 페이스트 새로 바르기']],psu:[c.newpsu?['oldpsu','원래 전원장치로 되돌리기']:['newpsu','정상인 다른 전원장치로 바꾸기']],case:[['clean','먼지를 청소하고 바람길 열기']],board:[['short','보드를 들어내 받침 나사를 맞추고 다시 고정하기']]}[k]},
 title:(k,c)=>({cpu:'CPU, 쿨러, 팬',psu:'전원장치'+(c.newpsu?': 정상인 것으로 바꿈':''),case:'케이스와 바람길',board:'메인보드',A2:'메모리'+(c.ram==='new'?': 정상인 것으로 바꿈':''),B2:'메모리'+(c.ram==='new'?': 정상인 것으로 바꿈':''),pcie:'그래픽카드'+({new:': 정상인 것으로 바꿈',none:': 빼 둠'}[c.gpu]||''),gport:'그래픽카드'})[k]||N[k]+': 비어 있음',
 pic:c=>({igpu:1,in:{cpu:1,paste:1,cooler:1,mount:1,psu:1,p24:1,p8:1,ssd:1,gpu:c.gpu!=='none',mon:1,A2:1,B2:1}}),
 tip(r,c,l){if(r==='OK')return`정상으로 돌지만 아직 ${l.join(', ')} 가운데 무엇인지 모릅니다. 바꾼 것을 <b>하나씩 원래대로</b> 되돌리거나, 하나만 정상 부품으로 바꿔 보세요.`;
  return{FAST:'2초는 뜨거워지기에 너무 짧습니다. 전원장치가 <b>위험을 느끼고 끊은 것</b>입니다. 보드가 금속에 닿았는지 보세요. 메인보드의 빈 곳을 누르면 됩니다.',NOFAN:'증상에 답이 있습니다. 팬이 돌지 않고 있습니다.',HOT:'팬은 도는데 뜨겁습니다. 열이 CPU에서 쿨러로 <b>건너가지 못하는</b> 것입니다. 그 사이에 무엇이 있을까요?',SLOW:'천천히 뜨거워졌습니다. 식히기는 하는데 힘이 모자랍니다. 바람이 드나드는 길을 보세요. 케이스를 누르면 됩니다.',LOOP:c.gpu==='old'&&!c.newpsu&&c.ram==='old'?'온도가 정상이니 열 문제는 아닙니다. <b>전원장치, 메모리, 그래픽카드</b>가 남았습니다. 하나를 정상 부품으로 바꾸고 켜 보세요.':'아직 꺼집니다. 방금 바꾼 것은 범인이 아니었습니다. 남은 용의자 가운데 하나를 바꿔 보세요.'}[r]},
 know:[['시간과 온도로 나누기','꺼지는 PC는 <b>두 가지만 재면</b> 절반이 풀립니다.<br>· <b>바로 꺼짐(1~3초)</b> → 합선이나 전원 보호 동작. 뜨거워질 틈이 없습니다.<br>· <b>잠시 뒤 꺼짐 + 뜨거움</b> → 열 문제. 팬, 서멀 페이스트, 먼지<br>· <b>잠시 뒤 꺼짐 + 온도 정상</b> → 전원장치, 메모리, 그래픽카드<br><br>온도는 화면이 뜰 만큼 켜져 있을 때 BIOS나 온도 프로그램에서 봅니다.'],['왜 스스로 꺼질까','CPU는 100도 가까이 되면 타지 않으려고 스스로 끕니다. 전원장치도 전기가 너무 많이 흐르면 불이 나지 않게 끊습니다. <b>꺼지는 것은 고장이 아니라 보호</b>입니다. 그래서 자꾸 다시 켜면 안 되고 원인을 찾아야 합니다.']],
 other:'이 PC는 CPU에 화면 기능이 있습니다. 그래픽카드를 빼면 모니터 선을 메인보드의 화면 단자로 옮겨야 화면이 나옵니다.',ask:'PC가 켜지기는 하는데 얼마 못 가 꺼집니다. 원인과 해결 방법은 무엇인가요?',
 say30:'먼저 몇 초 만에 꺼지는지 봅니다. 화면이 나오면 BIOS에서 온도를 보고, 서버라면 BMC의 센서와 기록을 봅니다. 1~3초 만에 꺼지면 합선이나 전원 보호 동작을 의심합니다. 온도가 높으면 팬이 도는지, 서멀 페이스트와 바람길이 괜찮은지 확인합니다. 온도가 정상이면 전원장치, 메모리, 그래픽카드를 정상 부품과 하나씩 바꿔 봅니다. 한 번에 하나만 바꾸고, 고친 뒤에는 충분히 오래 켜 두고 확인합니다.',
 en:'I check two things first: how long it stays on, and the temperature. If it shuts down in a few seconds, I suspect a short circuit. If it’s hot, I check the fan, the thermal paste, and the airflow. If the temperature is normal, I test the power supply, the RAM, and the graphics card, one at a time, with known-good parts.',
 follow:[['서버가 과열되는 원인에는 무엇이 있나요?','팬 고장, 먼지나 막힌 바람길, 비어 있는 랙 칸을 막지 않아 더운 공기가 도는 것, 쿨러 장착 불량, 방의 냉방 문제가 있습니다. 여러 대가 함께 뜨거우면 설비 담당팀에 알립니다.'],['화면도 안 나오고 30초마다 다시 켜지면요?','온도를 볼 화면이 없습니다. 점검 불빛과 비프음을 보고, 최소 구성으로 줄여 메모리와 전원장치를 하나씩 시험하고, BIOS 설정도 초기화합니다. “전원은 켜지는데 화면이 안 나옵니다” 실습에서 해 볼 수 있습니다.'],['서멀 페이스트를 다시 쓸 수 있나요?','아니요. 옛것을 깨끗이 닦고 새로 바릅니다. 굳은 채로 다시 붙이면 공기가 끼어 열이 잘 전해지지 않습니다.'],['전원장치가 약한지 어떻게 확인하나요?','정상인 전원장치로 바꿔 보는 것이 가장 확실합니다. 전기를 많이 쓰는 부품을 빼면 안 꺼지는지도 단서가 됩니다.']],
 real:'실제로는 꺼지는 시간이 매번 다르고, 두 가지가 함께 고장 난 경우도 있습니다. CPU는 꺼지기 전에 먼저 속도를 늦추기도 합니다. 온도 숫자는 CPU마다 다르니 설명서의 한계 온도를 봅니다.'};

// ---------- RAID 비교 ----------
const RL={
 0:{n:'RAID 0',d:4,cap:8,w:'데이터를 여러 디스크에 <b>나눠서만</b> 저장합니다.',m:'책 한 권을 네 명이 나눠 들고 읽는 것입니다. 네 배 빠르지만, 한 명만 빠져도 책이 완성되지 않습니다.',u:'빠르기만 하면 되고 잃어도 되는 임시 작업',min:2,ok:0},
 1:{n:'RAID 1',d:2,cap:2,w:'똑같은 내용을 <b>두 디스크에 복사</b>합니다.',m:'중요한 서류를 복사해 두 사람이 한 부씩 갖는 것입니다. 안전하지만 종이가 두 배로 듭니다.',u:'디스크가 두 개뿐인 운영체제 디스크',min:2,ok:1},
 5:{n:'RAID 5',d:4,cap:6,w:'나눠 저장하면서 <b>복구용 정보(패리티)를 한 개분</b> 끼워 넣습니다.',m:'숫자 세 개와 합계를 적어 두는 것입니다. 하나를 잃어도 합계에서 빼면 알아낼 수 있습니다. 두 개를 잃으면 계산할 수 없습니다.',u:'용량과 안전을 함께 챙기는 일반 저장소',min:3,ok:1},
 6:{n:'RAID 6',d:4,cap:4,w:'복구용 정보를 <b>두 개분</b> 저장합니다.',m:'합계 말고 다른 방법의 검산 숫자를 하나 더 적어 두는 것입니다. 두 개를 잃어도 되살릴 수 있습니다.',u:'디스크가 크고 많아 복구가 오래 걸리는 저장소',min:4,ok:2},
 10:{n:'RAID 10',d:4,cap:4,w:'<b>두 개씩 짝지어 복사(1)</b>하고, 그 짝들에 <b>나눠 저장(0)</b>합니다.',m:'책을 두 권으로 나누고, 권마다 복사본을 만드는 것입니다. 같은 권의 원본과 복사본을 함께 잃지만 않으면 됩니다.',u:'쓰기가 많고 빨라야 하는 데이터베이스',min:4,ok:'짝마다 1'}};
const RTASK=[['z','RAID 0에서 디스크 하나를 뽑아 보기',(l,x,a)=>l==0&&x.length===1],['f1','RAID 5에서 하나를 뽑고 데이터가 남는지 보기',(l,x)=>l==5&&x.length===1],['fr','RAID 5에서 하나를 뽑은 뒤 새 디스크로 복구하기',(l,x,a)=>l==5&&a==='rebuild'],['f2','RAID 5에서 두 개를 뽑아 보기',(l,x)=>l==5&&x.length===2],['s2','RAID 6에서 두 개를 뽑고 데이터가 남는지 보기',(l,x)=>l==6&&x.length===2],['tl','RAID 10에서 두 개를 뽑아 <b>살아남게</b> 하기',(l,x)=>l==10&&x.length===2&&alive(10,x)],['td','RAID 10에서 두 개를 뽑아 <b>잃게</b> 하기',(l,x)=>l==10&&x.length===2&&!alive(10,x)]];
const alive=(l,x)=>l==10?!((x.includes(0)&&x.includes(1))||(x.includes(2)&&x.includes(3))):x.length<=RL[l].ok;
const RQ=[['영상 편집용 임시 공간입니다. 원본은 따로 있고, 무조건 빨라야 합니다.',0,{1:'읽기는 빨라질 수 있지만 쓰기는 빨라지지 않고 용량이 절반입니다. 원본이 따로 있으니 안전보다 속도가 중요합니다.',5:'패리티를 계산하느라 쓰기가 느려집니다.',6:'패리티를 두 벌이나 써서 쓰기가 더 느립니다.',10:'빠르지만 용량의 절반을 복사본에 씁니다. 잃어도 되는 데이터라 필요 없습니다.'}],['서버의 운영체제 디스크입니다. 꽂을 자리가 두 개뿐입니다.',1,{0:'하나만 고장 나도 서버가 켜지지 않습니다.',5:'최소 3개가 필요합니다.',6:'최소 4개가 필요합니다.',10:'최소 4개가 필요합니다.'}],['아주 큰 디스크 12개를 묶습니다. 하나를 바꾸면 복구에 하루가 걸립니다. 그동안 하나 더 고장 나도 버텨야 합니다.',6,{0:'하나만 고장 나도 모두 잃습니다.',1:'용량의 절반 이상을 복사본에 쓰고, 12개를 나눠 쓰는 용도로는 맞지 않습니다.',5:'복구하는 하루 동안 하나가 더 고장 나면 모두 잃습니다. 조건을 못 맞춥니다.',10:'운이 좋으면 버티지만, 같은 짝이 고장 나면 잃습니다. “반드시” 버텨야 한다면 부족합니다.'}],['주문을 계속 기록하는 데이터베이스입니다. 쓰기가 아주 많고 빨라야 하며 안전해야 합니다.',10,{0:'빠르지만 안전하지 않습니다.',1:'두 개만으로는 속도가 부족합니다.',5:'쓸 때마다 패리티를 다시 계산해 쓰기가 느립니다.',6:'패리티가 두 벌이라 쓰기가 더 느립니다.'}]];
function openRaid(){
 document.title='RAID 비교';const s={l:0,x:[],done:{},msg:null,q:0,qw:null,reb:false};const x=X={s,stop(){clearTimeout(x.tm)}};
 const cell=(l,r,d)=>{const L='ABCDEFGHIJKLMNOP';if(l==0)return[L[r*4+d],'d'];if(l==1)return[L[r],d?'c':'d'];if(l==10)return[L[r*2+(d>>1)],d%2?'c':'d'];
  const p=(3-r+4)%4,q=l==6?(p+1)%4:-1;if(d===p)return['P','p'];if(d===q)return['Q','p'];const data=[0,1,2,3].filter(i=>i!==p&&i!==q);return[L[r*data.length+data.indexOf(d)],'d']};
 function hit(a){for(const t of RTASK)if(!s.done[t[0]]&&t[2](s.l,s.x,a))s.done[t[0]]=1}
 function pull(d){if(s.reb)return;if(s.x.includes(d)){s.msg=['info','이미 뽑은 디스크입니다. “새 디스크로 복구”를 누르거나 처음 상태로 되돌리세요.'];return draw()}
  const was=alive(s.l,s.x);s.x.push(d);const ok=alive(s.l,s.x),R=RL[s.l],n=s.x.length;hit('pull');
  s.msg=!was?['bad','이미 데이터를 잃은 상태입니다. 처음 상태로 되돌려 다시 해 보세요.']:ok?['good',`디스크 ${n}개를 뽑았지만 <b>데이터는 모두 읽을 수 있습니다.</b> ${s.l==5?'빠진 조각을 나머지와 패리티(P)로 계산합니다. 하지만 이제 여유가 없습니다.':s.l==6?n===1?'아직 하나 더 버틸 수 있습니다.':'P와 Q를 모두 써서 되살리고 있습니다. 이제 여유가 없습니다.':s.l==10?n===1?'짝이 되는 디스크에 복사본이 있습니다.':'서로 다른 짝에서 하나씩 빠져서 살아남았습니다. <b>운이 좋았습니다.</b>':'복사본이 하나 남아 있습니다.'}`]:['bad',`<b>데이터를 모두 잃었습니다.</b> ${s.l==0?'조각이 하나라도 빠지면 되살릴 방법이 없습니다. 디스크가 많을수록 오히려 더 위험합니다.':s.l==10?'같은 짝의 원본과 복사본을 함께 잃었습니다. 같은 두 개라도 <b>어느 두 개인지</b>에 따라 결과가 달라집니다.':`${jo(R.n,'은','는')} ${R.ok}개까지만 버팁니다. 그래서 하나가 고장 나면 빨리 바꿔야 합니다.`} 이제 백업에서 되살려야 합니다.`];draw()}
 function rebuild(){if(!s.x.length||s.reb)return;if(!alive(s.l,s.x)){s.msg=['bad','남은 정보가 부족해 되살릴 수 없습니다. RAID로 해결할 수 없고 <b>백업</b>이 필요합니다.'];return draw()}
  s.reb=true;s.msg=['info','새 디스크에 빠진 조각을 채우는 중입니다. 실제로는 몇 시간에서 며칠이 걸리고, 그동안 남은 디스크가 많이 일합니다.'];draw();x.tm=setTimeout(()=>{hit('rebuild');s.reb=false;s.x=[];s.msg=['good','복구가 끝났습니다. 다시 여유가 생겼습니다.'];draw()},1800)}
 function draw(){const R=RL[s.l],n=Object.keys(s.done).length,all=n===RTASK.length,ok=alive(s.l,s.x),fin=s.q>=RQ.length;
  if(fin&&!s.saved){s.saved=1;const d=mem.get('done',{});d.raidlab={h:0,m:0};mem.set('done',d)}
  paint(`<div class="top1"><button class="plain" data-go="home">← 처음 화면</button><h1>RAID를 직접 고장 내 보세요</h1>${bookBtn(['raid','disk'])}<span class="soft" id="cnt">해 보기 ${n} / ${RTASK.length}</span></div><p class="lead">RAID는 면접에서 가장 자주 묻는 주제입니다. 숫자를 외우지 말고, 디스크를 하나씩 뽑아 <b>언제까지 버티는지</b> 눈으로 확인해 보세요.</p>
  <div class="lab"><div class="stack"><div class="card"><div class="row">${Object.keys(RL).map(l=>`<button data-l="${l}" class="${s.l==l?'go':''}">${RL[l].n}</button>`).join('')}</div>
  <h2>${R.n}</h2><p>${R.w}</p><div class="know"><p>${R.m}</p></div><div class="parts"><span>최소 디스크</span><b>${R.min}개</b><span>2TB ${R.d}개를 묶으면</span><b>${R.cap}TB 사용 가능</b><span>고장 나도 되는 수</span><b>${R.ok}${typeof R.ok==='number'?'개':'개씩'}</b><span>어울리는 곳</span><b>${R.u}</b></div>${hwRefs('raidlab')}</div>
  <div class="card"><h3>해 보기</h3>${RTASK.map(t=>`<p class="${s.done[t[0]]?'':'soft'}">${s.done[t[0]]?'완료: ':'· '}${t[1]}</p>`).join('')}</div>
  ${s.done.f1?`<div class="card"><h3>패리티로 정말 되살릴 수 있을까</h3><p>디스크 세 개에 <b>7, 2, 4</b>를 적고, 네 번째에 합계 <b>13</b>을 적었습니다. 두 번째 디스크를 잃었다면 13 - 7 - 4 = <b>2</b>. 되살렸습니다. 두 개를 잃으면 13 - 7 = 6까지만 알 수 있어, 2와 4였는지 1과 5였는지 모릅니다.</p><p class="soft">실제 RAID는 더하기 대신 XOR이라는 계산을 쓰지만 생각은 같습니다. 패리티는 한 디스크에 몰아 두지 않고 번갈아 나눠 둡니다. 그림에서 P의 자리가 줄마다 다른 이유입니다.</p></div>`:''}
  ${all&&!fin?`<div class="card"><h3>어떤 RAID를 고를까요? (${s.q+1} / ${RQ.length})</h3><p>${RQ[s.q][0]}</p><div class="row">${Object.keys(RL).map(l=>`<button data-rq="${l}">${RL[l].n}</button>`).join('')}</div>${s.qw?`<div class="fb ${s.qw[0]}"><b class="k">${s.qw[0]==='good'?'맞습니다':'다시 생각해 보세요'}</b>${s.qw[1]}</div>`:''}</div>`:''}
  ${fin?`<div class="card"><h2>RAID를 끝냈습니다</h2>${talk(RAIDT)}<div class="sec row"><button class="go" data-go="raid">진짜 리눅스에서 RAID 디스크 교체하기</button><button data-go="home">처음 화면으로</button></div></div>`:''}
  </div><div class="right"><div class="srv"><div class="top"><span>디스크를 눌러 뽑아 보세요</span><span>${led(ok?'on':'')} ${ok?'데이터 읽기 가능':'데이터 잃음'}</span></div>
  <div class="rdisks">${Array.from({length:R.d},(_,d)=>`<button class="rdisk${s.x.includes(d)?' gone':''}" data-pull="${d}" aria-label="디스크 ${d+1}${s.x.includes(d)?' 뽑힘':''}"><b>디스크 ${d+1}</b>${[0,1,2,3].map(r=>{const[c,k]=cell(s.l,r,d);return`<i class="b ${k}">${c}</i>`}).join('')}<span class="soft">${s.x.includes(d)?s.reb?'채우는 중':'뽑힘':'정상'}</span></button>`).join('')}</div>
  <p class="soft sm" style="margin-top:10px">파랑은 데이터, 초록은 똑같은 복사본, 노랑(P, Q)은 복구용 정보입니다.</p></div>
  <div class="row"><button data-reb="1">새 디스크로 복구</button><button data-rst="1">처음 상태로</button></div>
  <div id="say" class="fb ${s.msg?.[0]||''}" ${s.msg?'':'hidden'}>${s.msg?`<b class="k">${{bad:'데이터 상태',good:'버텼습니다',info:'알아 두기'}[s.msg[0]]}</b>${s.msg[1]}`:''}</div></div></div>`)}
 const led=c=>`<i class="led ${c}"></i>`;
 x.click=b=>{const d=b?.dataset;if(!d)return;if(d.l!==undefined){clearTimeout(x.tm);Object.assign(s,{l:+d.l,x:[],msg:null,reb:false});return draw()}if(d.pull!==undefined)return pull(+d.pull);if(d.reb)return rebuild();if(d.rst){clearTimeout(x.tm);s.x=[];s.reb=false;s.msg=null;return draw()}
  if(d.rq!==undefined){const q=RQ[s.q];if(+d.rq===q[1]){s.q++;s.qw=['good',`앞 문제의 답은 ${RL[q[1]].n}입니다. ${RL[q[1]].u}에 어울립니다.`]}else s.qw=['bad',q[2][d.rq]];draw()}};
 draw();
}
const RAIDT={id:'raidlab',ask:'RAID가 무엇이고, RAID 5와 6은 어떻게 다른가요?',say30:'RAID는 디스크 여러 개를 하나처럼 묶어 고장에 대비하거나 속도를 높이는 방법입니다. RAID 5는 복구용 정보를 한 개분 저장해 최소 3개가 필요하고 한 개 고장까지 버팁니다. RAID 6은 두 개분을 저장해 최소 4개가 필요하고 두 개까지 버팁니다. 디스크가 크고 많으면 복구가 오래 걸리니 RAID 6이 더 안전합니다. 다만 RAID는 백업이 아닙니다. 실수로 지운 데이터는 되살리지 못합니다.',
 en:'RAID combines several disks so they work as one, for redundancy or speed. RAID 5 uses one disk’s worth of parity, needs at least three disks, and survives one failure. RAID 6 uses two, needs at least four disks, and survives two failures. RAID 6 is safer when the disks are large, because the rebuild takes a long time. But RAID is not a backup.',
 follow:[['RAID 10은 디스크 몇 개까지 고장 나도 되나요?','하나는 반드시 버팁니다. 두 개째는 어느 디스크인지에 달렸습니다. 같은 짝이면 잃고, 다른 짝이면 버팁니다.'],['RAID 5는 왜 큰 디스크에 권하지 않나요?','복구하는 동안 남은 디스크를 처음부터 끝까지 읽어야 합니다. 디스크가 클수록 오래 걸리고, 그사이 하나 더 고장 나거나 읽기 오류가 날 가능성이 커집니다.'],['핫 스페어(Hot spare)가 무엇인가요?','미리 꽂아 두고 쉬게 하는 예비 디스크입니다. 하나가 고장 나면 사람이 오기 전에 자동으로 복구를 시작합니다.']]};
const BENCH=[{id:'build',tag:'부품과 순서',name:'PC를 직접 조립하기',desc:'부품 13개를 순서대로 꽂고 전원을 켭니다. 제대로 했다면 그 PC에서 진짜 리눅스가 켜집니다.',open:openBuild},{id:'noboot',tag:'자주 나오는 질문',name:NOBOOT.h1,desc:'무작위 고장 10가지 가운데 하나를 시험 결과로 증명합니다. 할 때마다 바뀝니다.',open:()=>detective(NOBOOT)},{id:'loop',tag:'시간과 온도',name:LOOP.h1,desc:'몇 초 만에 꺼지는지, 얼마나 뜨거운지로 원인 7가지를 좁힙니다. 할 때마다 바뀝니다.',open:()=>detective(LOOP)},{id:'raidlab',tag:'자주 나오는 질문',name:'RAID를 직접 고장 내 보기',desc:'RAID 0, 1, 5, 6, 10에서 디스크를 뽑아 보며 언제까지 버티는지 확인합니다.',open:openRaid}];
// 작업대의 누름은 여기서 받는다 (리눅스 실습은 app.js)
document.addEventListener('click',e=>{if(!X?.click)return;const g=e.target.closest('[data-p]'),b=e.target.closest('button');if(g||b)X.click(b,g?.dataset.p)});
document.addEventListener('keydown',e=>{if(X?.click&&(e.key==='Enter'||e.key===' ')&&e.target.dataset?.p){e.preventDefault();X.click(null,e.target.dataset.p)}});
document.addEventListener('input',e=>{if(e.target.id==='note'&&e.target.dataset.k)mem.set('note.'+e.target.dataset.k,e.target.value)});
