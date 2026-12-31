// 리눅스 장애 실습 두 번째 묶음 8개. 형식은 missions.js 와 같다
{
const ago=(s,f)=>`$(date -d "@$(( $(date +%s)-${s} ))" '+${f}')`,SELT='%m/%d/%Y | %H:%M:%S',JT='%b %d %H:%M:%S';
const SENS=(cpu,f3)=>`cat > /run/lab/sensor <<'X'
CPU1 Temp        | ${cpu.toFixed(3)}     | degrees C  | ${cpu>=90?'nr':cpu>=85?'cr':'ok'}    | na        | 5.000     | 10.000    | 80.000    | 85.000    | 90.000
Inlet Temp       | 23.000     | degrees C  | ok    | na        | 3.000     | 5.000     | 38.000    | 42.000    | na
FAN1             | 7200.000   | RPM        | ok    | na        | 600.000   | 1200.000  | na        | na        | na
FAN2             | 7080.000   | RPM        | ok    | na        | 600.000   | 1200.000  | na        | na        | na
FAN3             | ${f3?'7140.000 ':'0.000    '}  | RPM        | ${f3?'ok':'cr'}    | na        | 600.000   | 1200.000  | na        | na        | na
FAN4             | 7200.000   | RPM        | ok    | na        | 600.000   | 1200.000  | na        | na        | na
12V              | 12.060     | Volts      | ok    | na        | 10.800    | 11.200    | 12.800    | 13.200    | na
PSU1 Status      | 0x1        | discrete   | 0x0100| na        | na        | na        | na        | na        | na
PSU2 Status      | 0x1        | discrete   | 0x0100| na        | na        | na        | na        | na        | na
X`;
const four={A1:'M-7101',A2:'M-7102',B1:'M-7103',B2:'M-7104'};
const notyet=(x,id)=>x.say('info',x.idx<x.at(id)?'아직 이 작업을 할 때가 아닙니다. 지금 할 일은 “'+x.step.t+'”입니다.':'이미 끝난 작업입니다.');
const WAN=loss=>`for n in core app; do ip netns add $n; done; N="ip netns exec"; $N tor ip link set lo up
ip link add up0 netns tor type veth peer name c0 netns core; ip link add c1 netns core type veth peer name a0 netns app
$N tor ip addr add 10.20.0.2/30 dev up0; $N tor ip link set up0 up; $N core ip addr add 10.20.0.1/30 dev c0; $N core ip link set c0 up; $N core ip addr add 10.30.0.1/24 dev c1; $N core ip link set c1 up; $N app ip addr add 10.30.0.5/24 dev a0; $N app ip link set a0 up
for n in tor core; do $N $n sysctl -qw net.ipv4.ip_forward=1; done; $N tor ip route add 10.30.0.0/24 via 10.20.0.1; $N core ip route add 10.20.12.0/24 via 10.20.0.2; $N app ip route add default via 10.30.0.1
${loss?`$N tor tc qdisc add dev sw0 root netem loss ${loss}%`:''}`;
const NGINX=`mkdir -p /run/lab/svc; cp /bin/busybox /usr/local/bin/nginx; printf '#!/bin/bash\\nexec -a nc /usr/local/bin/nginx -lk -p 80 -e /bin/true\\n' > /run/lab/web; chmod +x /run/lab/web
echo "nginx setsid /run/lab/web &" > /run/lab/svc/nginx.def; echo "A high performance web server" > /run/lab/svc/nginx.desc; systemctl enable --now nginx >/dev/null`;
const LLDP=(port,vlan)=>`cat > /run/lab/lldp <<'X'
--------------------------------------------------------------
LLDP neighbors:
--------------------------------------------------------------
Interface:    eth0, via: LLDP, RID: 1, Time: 0 day, 00:06:12
  Chassis:
    ChassisID:    mac 00:1c:73:aa:12:01
    SysName:      tor-12
    SysDescr:     Example Switch 48x10G
    Capability:   Bridge, on
  Port:
    PortID:       ifname Ethernet1/${port}
    TTL:          120
  VLAN:         ${vlan}, pvid: yes
--------------------------------------------------------------
X`;
const led=c=>`<i class="led ${c}"></i>`;
// 서버 그림: 팬, RAID 카드가 관리하는 디스크, 스위치
const VIEW={
 fans:(x,sel)=>({cap:'서버 안쪽: 팬 네 개',g:`<div class="bays">${Object.entries(x.hw.fans).map(([k,f])=>`<button class="part${sel('fan:'+k)}" data-part="fan:${k}" aria-label="${k}"><span class="hd"><b>${k}</b>${led(!f.ok?'':'on')}</span><span class="soft">${f.fresh?'새 팬':'팬 모듈'}</span><span class="slots"></span></button>`).join('')}</div>`}),
 hwbays:(x,sel)=>({cap:'서버 앞면: RAID 카드가 관리하는 디스크 6개',g:`<div class="bays six">${x.hw.slots.map((b,i)=>`<button class="part${sel('slot:'+i)}" data-part="slot:${i}" aria-label="디스크 ${i}번 칸"><span class="hd"><span>${i}번</span>${led(x.loc===i?'blink':b.st==='Failed'?'warn':'on')}</span><span class="soft">${b.busy?'교체 중':b.fresh?'새 디스크':'2TB'}</span><span class="slots"></span></button>`).join('')}</div>`}),
 sw:(x,sel)=>({cap:'랙 위 스위치 tor-12의 포트 (일부)',g:`<div class="bays six">${[15,16,17,18,19,20].map(n=>{const c=x.hw.sw[n];return`<button class="part${sel('sw:'+n)}${c?'':' emptyp'}" data-part="sw:${n}" aria-label="스위치 포트 ${n}"><span class="hd"><b>${n}</b>${led(c?'on':'')}</span><span class="soft">${c?c==='me'?'server01의 선':c:'비어 있음'}</span></button>`}).join('')}</div>`})};

// RAID 카드 도구에 운영체제용 드라이브(0/0)와 시리얼 조회(show all)를 더한다
const STOR2=`[ -e /usr/local/sbin/storcli.bin ] || { mv /usr/local/sbin/storcli /usr/local/sbin/storcli.bin; cat > /usr/local/sbin/storcli <<'X'
#!/bin/bash
a=$(echo "$*" | sed 's# */#/#g'); s=\${a#/c0/e252/s}; s=\${s%% *}
case "$a" in /c0/e252/s[0-9]\\ show\\ all) if [ "$(id -u)" = 0 ]; then printf 'Drive /c0/e252/s%s Device attributes :\\n==================================\\nSN = %s\\nModel Number = EXDISK-2T\\nRaw size = 1.819 TB\\n' $s "$(sed -n "s/^$s .* //p" /run/lab/hwraid)"; exit; fi;; esac
/usr/local/sbin/storcli.bin "$@" | sed '/ RAID6 /{s/7.276 TB/7.179 TB/;h;s#0/0#0/1#;x;s/7.179 TB/99.00 GB/;s/ data/ os/;p;x}'
exit \${PIPESTATUS[0]}
X
chmod +x /usr/local/sbin/storcli; }`;
MISSIONS.push(
// =====================================================================
{id:'ecc',cli:'① 하드웨어',name:'메모리 오류 경보가 계속 울립니다',tag:'예방 교체',cmds:'dmesg, ipmitool sel list',book:['cli1','logs'],
 ticket:{no:'T-1049',from:'자동 감시',sev:'보통',where:'A05 랙, 11번 칸',text:'server01에서 메모리 오류 경보가 반복됩니다. 서비스는 정상입니다. 원인을 확인하고 필요하면 교체해 주세요.',sheet:[['시리얼 번호','SRV-2M6K58'],['메모리','64MB 4개'],['예비 부품','창고에 있음. 규격을 알려 주면 가져다줌']]},
 note:'메모리 오류는 가상 컴퓨터에서 낼 수 없어, 실제와 같은 모양의 기록을 넣어 두었습니다.',mem:256,view:'inside',
 hw:()=>({power:true,sn:'SRV-2M6K58',dimm:Object.fromEntries(Object.entries(four).map(([k,v])=>[k,{sn:v}])),bays:[],ports:[]}),
 setup:h=>[DISKS(1),NET,DMI(h.sn,Object.fromEntries(Object.entries(h.dimm).map(([k,v])=>[k,v.sn]))),SENS(46,1),SMART('default'),SERIALS,
  `cat > /run/lab/sel <<X
   1 | ${ago(20400,SELT)} | Memory DIMM_B2 | Correctable ECC | Asserted
   2 | ${ago(9100,SELT)} | Memory DIMM_B2 | Correctable ECC | Asserted
   3 | ${ago(5200,SELT)} | Memory DIMM_B2 | Correctable ECC | Asserted
   4 | ${ago(1300,SELT)} | Memory DIMM_B2 | Correctable ECC logging limit reached | Asserted
X`,h.fixed?'':[3,9,24].map(n=>`echo '<4>EDAC MC0: ${n} CE memory read error on DIMM_B2 (channel:1 slot:1 page:0x4f3a1 offset:0x540 grain:32 syndrome:0x0)' > /dev/kmsg; sleep 0.3`).join('\n')].join('\n'),
 steps:[
 {id:'log',type:'cmd',t:'커널 기록에서 메모리 오류를 찾으세요',
  why:'경보는 “메모리에 문제가 있다”까지만 알려 줍니다. <b>어느 메모리인지, 얼마나 심각한지</b>는 기록에 있습니다.',
  know:{t:'스스로 고치는 메모리, ECC',b:'서버는 <b>ECC 메모리</b>를 씁니다. 숫자를 적을 때 검산용 숫자를 함께 적어 두는 것과 같습니다. 한 글자가 틀리면 검산으로 찾아서 <b>스스로 고칩니다.</b><br><br>· <b>CE</b>(Correctable Error) = 고친 오류. 서비스는 멈추지 않습니다.<br>· <b>UE</b>(Uncorrectable Error) = 못 고친 오류. 서버가 멈출 수 있습니다.<br><br>리눅스에서 이 오류를 적는 부분의 이름이 <b>EDAC</b>입니다.'},
  hint:['커널 기록에서 메모리 오류를 적는 부분의 이름으로 골라내세요.','sudo dmesg -T 뒤에 | grep -i edac를 붙입니다. -i는 대문자와 소문자를 가리지 않는다는 뜻입니다.'],
  cmd:'sudo dmesg -T | grep -i edac',parts:[['sudo dmesg -T','커널 기록을 시각과 함께 본다'],['| grep -i edac','edac가 든 줄만. -i는 대소문자를 가리지 않음']],
  ok:c=>has(c,/CE memory read error on DIMM_B2/),
  read:[[/(\d+) CE memory read error/,'앞의 숫자는 그때까지 <b>고친 횟수</b>, CE는 고쳤다는 뜻입니다. 3, 9, 24로 늘고 있습니다.'],[/on DIMM_B2/,'세 줄 모두 <b>같은 칸</b>입니다. 우연이라면 여러 칸에 흩어졌을 것입니다.']],
  q:{t:'고쳐진 오류(CE)인데 왜 신경 써야 할까요?',o:[
   ['같은 칸에서 점점 늘고 있어, 곧 못 고치는 오류(UE)가 될 수 있다',1,'맞습니다. 한 번뿐이라면 지켜봅니다. <b>같은 자리에서 반복되고 늘어나면</b> 고장 나기 전에 미리 바꿉니다.'],
   ['CE가 한 번이라도 나오면 이미 데이터가 깨진 것이다',0,'CE는 고친 오류라서 데이터는 정상입니다. 깨질 수 있는 것은 UE입니다.'],
   ['스스로 고쳤으니 무시해도 된다',0,'한두 번이라면 그럴 수 있습니다. 하지만 세 줄이 모두 같은 칸이고 숫자가 늘고 있습니다.']]},
  end:'DIMM_B2가 의심됩니다. 리눅스가 아닌 다른 쪽에서도 같은 말을 하는지 확인합니다.'},
 {id:'sel',type:'cmd',t:'BMC의 하드웨어 기록도 같은 부품을 가리키는지 확인하세요',
  why:'근거가 하나뿐이면 착각일 수 있습니다. <b>서로 다른 두 곳의 기록이 같은 말</b>을 하면 확실해집니다.',
  know:{t:'BMC와 SEL',b:'<b>BMC</b>는 서버 안에 있는 작은 별도 컴퓨터입니다. 리눅스가 멈추거나 서버를 꺼 두어도 <b>전원선만 꽂혀 있으면</b> 따로 움직이며 온도, 팬, 전원, 메모리를 지켜봅니다. 건물의 경비실과 같습니다.<br><br><b>SEL</b>(System Event Log)은 경비실의 사건 일지입니다. 리눅스 기록은 다시 켜면 사라질 수 있지만 <b>SEL은 남아 있습니다.</b><br><br>BMC와 대화하는 도구가 <code>ipmitool</code>입니다.'},
  hint:['경비실(BMC)의 사건 일지(SEL)를 목록(list)으로 보세요.','sudo ipmitool sel list'],
  cmd:'sudo ipmitool sel list',parts:[['sudo ipmitool','BMC와 대화하는 도구'],['sel','사건 일지 (System Event Log)'],['list','목록으로 본다']],
  ok:c=>has(c,/Memory DIMM_B2/),
  read:[[/^\s+1 \|.*$/m,'번호, 날짜, 시각, 부품, 사건 순서입니다. 몇 시간 전부터 시작됐습니다.'],[/.*logging limit reached.*/,'오류가 너무 많아 <b>더 적지 않겠다</b>는 뜻입니다. 여러 회사가 이것을 교체 신호로 봅니다.']],
  q:{t:'두 기록을 합치면 무엇을 말할 수 있나요?',o:[
   ['리눅스와 BMC가 모두 DIMM_B2의 고친 오류가 반복된다고 말한다. 미리 교체할 근거가 충분하다',1,'맞습니다. 서로 다른 두 곳에서 같은 부품이 나왔고, 반복된다는 점도 같습니다.'],
   ['BMC가 고장 나서 잘못된 경보를 보내고 있다',0,'그랬다면 리눅스 기록에는 오류가 없어야 합니다. 두 기록이 일치합니다.'],
   ['메모리 네 개를 모두 바꿔야 한다',0,'오류가 난 칸은 B2 하나입니다. 근거 없이 멀쩡한 세 개까지 바꾸면 비용이 들고, 새 문제가 생길 수도 있습니다.']]},
  end:'교체하기로 했습니다. 창고에 무엇을 달라고 해야 할까요?'},
 {id:'part',type:'cmd',t:'새 메모리를 요청할 수 있도록 B2의 규격을 확인하세요',
  why:'“메모리 하나 주세요”라고 하면 맞지 않는 부품이 올 수 있습니다. <b>종류, 용량, 속도, 부품 번호</b>를 알려 줘야 합니다.',
  know:{t:'부품 교체 요청(RMA)에 필요한 것',b:'고장 난 부품을 제조사에 보내 새것으로 받는 절차를 <b>RMA</b>라고 합니다. 이때 부품 번호(Part Number)와 시리얼 번호(Serial Number)를 묻습니다.<br><br><b>부품 번호</b>는 같은 제품이면 모두 같고, <b>시리얼 번호</b>는 하나하나 다릅니다. 신발로 치면 부품 번호는 모델과 치수, 시리얼은 그 한 켤레의 고유 번호입니다.'},
  hint:['메인보드의 부품표에서 메모리 정보를 읽습니다.','sudo dmidecode -t memory 뒤에 | grep -B5 -A12 DIMM_B2를 붙이면 B2 부분만 앞뒤로 보입니다. 앞뒤로 볼 줄 수는 넉넉히 잡습니다.'],
  cmd:'sudo dmidecode -t memory | grep -B5 -A12 DIMM_B2',parts:[['sudo dmidecode -t memory','부품표의 메모리 정보'],['grep','원하는 줄을 고른다'],['-B5 -A12','앞(Before) 5줄, 뒤(After) 12줄도 함께'],['DIMM_B2','찾을 칸 이름']],
  ok:c=>/dmidecode/.test(c.cmd)&&has(c,/DIMM_B2/,/Part Number/),
  read:[[/Size: 64 MB/,'용량입니다.'],[/Type: DDR4/,'종류입니다. DDR4 자리에는 DDR5가 들어가지 않습니다.'],[/Speed: .*/,'속도입니다.'],[/Serial Number: M-7104|Serial Number: .*/,'이 메모리만의 번호입니다. 뽑은 뒤 라벨과 맞춰 봅니다.'],[/Part Number: .*/,'창고와 제조사에 알려 줄 <b>부품 번호</b>입니다.']],
  q:{t:'새 메모리를 고르는 기준으로 맞는 것은?',o:[
   ['같은 종류, 같은 용량, 같은 속도의 서버용(ECC) 메모리',1,'맞습니다. 가능하면 부품 번호까지 같은 것을 씁니다.'],
   ['더 빠르고 용량이 큰 것이면 무엇이든 좋다',0,'섞어 꽂으면 느린 쪽에 맞춰지거나, 아예 켜지지 않을 수 있습니다. 서버는 정해진 조합을 따릅니다.'],
   ['PC용 메모리도 모양이 같으면 된다',0,'서버용은 ECC 등 구조가 다릅니다. 켜지지 않거나, 스스로 고치는 기능이 사라집니다.']]},
  end:'부품을 요청했습니다. 서버를 끄기 전에 기록부터 남깁니다.'},
 {id:'save',type:'cmd',t:'BMC 기록을 파일로 저장하세요',
  why:'제조사는 “정말 고장이었나요?”라고 묻습니다. 부품을 바꾸고 나면 증명할 것은 <b>미리 저장한 기록</b>뿐입니다.',
  hint:['화면에 나온 것을 파일로 보내는 화살표를 떠올려 보세요.','sudo ipmitool sel list > sel.txt'],
  cmd:'sudo ipmitool sel list > sel.txt',parts:[['sudo ipmitool sel list','BMC 사건 일지를'],['> sel.txt','화면 대신 파일로 보낸다']],
  ok:c=>/ipmitool.*(>|tee)\s*\S+/.test(c.cmd)&&c.code===0,read:[],quiet:'아무 말이 없으면 저장된 것입니다. <code>cat sel.txt</code>로 확인할 수 있습니다. 커널 기록도 <code>sudo dmesg -T &gt; dmesg.txt</code>로 함께 남기면 좋습니다. 이 파일은 서버 안에 있어서 서버가 안 켜지면 볼 수 없습니다. 그래서 실제로는 <b>티켓에도 붙여 둡니다.</b> 이 연습 서버는 다시 켜면 파일이 사라집니다.',
  end:'증거를 남겼습니다. 그런데 이 서버는 지금 <b>서비스 중</b>입니다.'},
 {id:'ask',type:'act',t:'서비스 중인 서버의 메모리를 바꾸려면 무엇이 먼저일까요?',
  why:'메모리는 켜 둔 채로 바꿀 수 없습니다. 서버를 꺼야 하는데, 끄면 고객이 쓰는 서비스가 멈춥니다.',
  know:{t:'영향 범위와 작업 시간',b:'DCO가 부품을 바꾸는 것은 10분이면 됩니다. 어려운 것은 <b>언제 꺼도 되는지</b>입니다. 담당자는 이 서버가 하던 일을 다른 서버로 옮긴 다음에 꺼도 좋다고 알려 줍니다.<br><br>요청할 때는 <b>무엇이 문제인지, 왜 지금 해야 하는지, 얼마나 걸리는지</b>를 함께 적습니다.'},
  hint:['끄면 영향을 받는 사람은 누구일까요?','담당자에게 근거와 예상 시간을 보내고 확인을 받으세요.'],todo:'할 일을 고르세요.',
  choices:[['now','오류가 늘고 있으니 바로 끄고 교체한다'],['ask','담당자에게 근거와 예상 시간을 보내고, 서비스를 옮긴 뒤 꺼도 되는지 확인을 받는다'],['wait','못 고치는 오류가 날 때까지 기다린다']],
  end:'담당자의 답: “서비스를 다른 서버로 옮겼습니다. 지금부터 한 시간 동안 작업하셔도 됩니다.”'},
 {id:'off',type:'act',t:'서버를 정상적으로 끄세요',why:'승인을 받았습니다. 강제로 끄지 않고 정리한 뒤 꺼지게 합니다.',
  hint:['관리자 권한으로 전원을 끄는 명령입니다.','sudo poweroff'],cmd:'sudo poweroff',parts:[['sudo poweroff','정리한 뒤 전원을 끈다']],todo:'명령으로 끄거나 서버 그림의 전원 버튼을 누르세요.',
  end:'전원 불빛으로 <b>완전히 꺼진 것</b>을 확인합니다. 서버 앞에서 시리얼 번호(SRV-2M6K58)를 한 번 더 맞춘 뒤, <b>전원선을 모두 뽑고</b> 정전기 방지 손목띠를 차고 덮개를 엽니다.'},
 {id:'swap',type:'act',t:'오류가 난 메모리를 교체하세요',
  why:'화면에서 본 칸 이름과 메인보드에 적힌 이름을 맞춰 봅니다.',
  know:{t:'다시 꽂기와 교체, 언제 무엇을 할까',b:'<b>안 잡힌 메모리</b>는 덜 꽂힌 경우가 많아 다시 꽂기부터 합니다.<br><br>이번에는 다릅니다. 잘 인식되고 일도 하는데 <b>같은 칸에서 오류가 점점 늘었습니다.</b> 기록이 충분하고 새 부품과 작업 시간도 확보했으니 교체합니다. 칸이 고장인지 의심되면 다른 칸과 자리를 바꿔 시험하기도 합니다.'},
  hint:['기록에 나온 칸을 찾으세요.','DIMM_B2를 누르고 “새 메모리로 교체”를 고르세요.'],todo:'서버 그림에서 메모리 칸을 누르고 할 일을 고르세요.',
  end:'교체했습니다. 덮개를 닫고 전원선을 꽂습니다. 이제 켜서 확인합니다.'},
 {id:'size',type:'cmd',fresh:1,t:'켜서 새 메모리가 보이는지 먼저 확인하세요',
  why:'새 메모리가 덜 꽂혀 아예 안 보여도 오류 기록은 깨끗합니다. 그래서 “오류가 없다”보다 <b>“제대로 보인다”를 먼저</b> 확인합니다.',
  hint:['먼저 서버 그림에서 전원을 켜세요. 그다음 규격을 확인할 때 쓴 명령을 다시 칩니다.','sudo dmidecode -t memory | grep -B5 -A12 DIMM_B2'],
  cmd:'sudo dmidecode -t memory | grep -B5 -A12 DIMM_B2',parts:[['sudo dmidecode -t memory','부품표의 메모리 정보'],['grep -B5 -A12 DIMM_B2','B2 칸의 앞뒤 줄까지']],
  ok:c=>/dmidecode/.test(c.cmd)&&has(c,/DIMM_B2/,/M-9001/),
  read:[[/Size: 64 MB/,'B2 칸이 64MB로 보입니다. 덜 꽂혔다면 No Module Installed라고 나옵니다.'],[/Serial Number: M-9001/,'새 메모리의 번호입니다. 옛 번호와 새 번호를 모두 티켓에 적습니다.']],
  end:'새 부품이 제대로 보입니다. 이제 오류가 사라졌는지 봅니다.'},
 {id:'v',type:'cmd',fresh:1,t:'오류가 사라졌는지 확인하세요',
  why:'처음에 오류를 찾은 명령을 그대로 다시 칩니다. 같은 질문을 해야 전과 후를 비교할 수 있습니다.',
  hint:['맨 처음 친 명령을 다시 칩니다.','sudo dmesg -T | grep -i edac'],
  cmd:'sudo dmesg -T | grep -i edac',parts:[['sudo dmesg -T | grep -i edac','메모리 오류 기록이 있는지 다시 본다']],
  ok:c=>/dmesg/.test(c.cmd)&&/edac|grep|\bCE\b/i.test(c.cmd)&&!/CE memory/.test(c.out)&&!/not permitted/.test(c.out),read:[],
  quiet:'<b>아무것도 안 나왔습니다.</b> grep은 찾는 글자가 없으면 말이 없습니다. 메모리 오류 기록이 없다는 뜻입니다. BMC 일지(sel list)에는 옛 기록이 그대로 남아 있는데, 이것은 정상입니다. 새로 추가되지 않으면 됩니다.',
  q:{t:'이제 “완전히 고쳤다”고 말해도 될까요?',o:[
   ['지금은 오류가 없다고 말하고, 며칠 동안 다시 생기는지 지켜본다',1,'맞습니다. 이 오류는 몇 시간에 걸쳐 쌓였습니다. 방금 켜서 안 나온 것만으로는 부족합니다. <b>확인한 만큼만</b> 말합니다.'],
   ['오류가 없으니 완전히 고쳤다고 적는다',0,'방금 켠 서버입니다. 오류가 다시 생길 시간이 아직 없었습니다.'],
   ['BMC 일지에 옛 기록이 있으니 실패했다',0,'일지는 지난 일을 적은 것입니다. 시각을 보면 모두 교체하기 전입니다.']]},
  end:'교체를 마치고, 지켜볼 것까지 남겼습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;
  if(p==='choice')return a==='ask'?x.done():x.say('bad',a==='now'?'지금은 서비스가 정상입니다. 말없이 끄면 <b>내가 장애를 만드는 것</b>입니다.':'못 고치는 오류가 나면 서버가 갑자기 멈춥니다. 미리 바꿀 수 있는데 기다릴 이유가 없습니다.');
  if(p==='power'){if(a==='off'){if(x.idx<x.at('off'))return x.say('bad','서비스 중인 서버입니다. 확인할 것을 모두 확인하고 담당자의 승인을 받은 다음에 끕니다.');x.power(false);if(s==='off')x.done();return}return x.power(true)}
  if(p.startsWith('dimm:')){const k=p.slice(5);if(h.power)return x.say('bad','전원이 켜져 있습니다. 메모리는 끄고 전원선까지 뽑은 뒤에 만집니다.');
   if(s!=='swap')return notyet(x,'swap');if(k!=='B2')return x.say('bad',`DIMM_${k}에는 오류 기록이 없었습니다. 기록에 나온 칸을 다시 확인하세요.`);
   if(a==='reseat')return x.say('info','다시 꽂아서 나아지는 경우도 있어 틀린 방법은 아닙니다. 하지만 이번에는 오류가 충분히 쌓였고, 새 부품과 작업 시간도 확보했습니다. 다시 서비스를 옮기지 않도록 이번에 교체합니다.');
   h.dimm.B2={sn:'M-9001'};h.fixed=true;x.draw();x.done()}},
 menu:p=>p.startsWith('dimm:')?[['reseat','뺐다가 다시 꽂기'],['replace','새 메모리로 교체']]:null,
 say30:'dmesg에서 EDAC 기록을 보고 어느 칸인지, 고쳐진 오류인지 못 고친 오류인지 확인합니다. BMC의 SEL에도 같은 칸이 나오는지 맞춰 봅니다. 고쳐진 오류라도 같은 칸에서 계속 늘면 고장 나기 전에 교체를 준비합니다. dmidecode로 규격을 확인해 부품을 요청하고, 기록을 저장한 뒤 담당자와 작업 시간을 정합니다. 교체 후에는 용량이 제대로 보이는지 확인하고, 오류가 다시 생기는지 며칠 지켜봅니다.',
 en:'I check the kernel log to see which DIMM has errors and whether they are correctable. Then I check the BMC event log to see if it points to the same slot. If correctable errors keep increasing on one DIMM, I plan a replacement before it fails. I save the logs, get approval for downtime, replace the DIMM, check that the system sees the full memory, and keep monitoring it.',
 follow:[['UE가 났다면 무엇이 다른가요?','못 고친 오류라 데이터가 틀렸을 수 있고 서버가 멈출 수 있습니다. 지켜보지 않고 <b>바로 알리고</b> 서비스를 옮긴 뒤 교체합니다.'],['칸이 고장인지 메모리가 고장인지 어떻게 아나요?','정상 칸의 메모리와 자리를 바꿉니다. 오류가 메모리를 따라가면 메모리, 칸에 남으면 칸이나 메인보드 쪽입니다.']],
 real:'dmesg의 오류 줄은 실제와 같은 모양으로 넣은 것이고, ipmitool과 dmidecode는 모의입니다. 실제 서버의 EDAC 기록은 DIMM_B2 대신 CPU와 채널 번호로 나오기도 하고, sel list는 부품 이름 대신 번호만 보여 주기도 합니다(이름까지 보려면 sel elist). 교체 기준이 되는 횟수는 회사와 제조사마다 다릅니다.'},

// =====================================================================
{id:'reboot',cli:'① 하드웨어',name:'서버가 저절로 다시 켜졌습니다',tag:'원인과 결과',cmds:'uptime, journalctl, ipmitool sensor',book:['cli1','logs'],
 ticket:{no:'T-1053',from:'서비스 담당자',sev:'높음',where:'A09 랙, 7번 칸',text:'server01이 조금 전 저절로 다시 켜졌습니다. 아무도 재부팅하지 않았습니다. 왜 그랬는지 찾아서 다시 안 그러게 해 주세요.',sheet:[['시리얼 번호','SRV-8T1F93'],['팬','4개, 켜 둔 채로 교체 가능'],['예비 부품','같은 모델의 새 팬 1개']]},
 note:'이전 부팅의 기록과 온도, 팬 값은 연습용으로 만든 것입니다.',mem:256,view:VIEW.fans,
 hw:()=>({power:true,sn:'SRV-8T1F93',fans:{FAN1:{ok:1,sn:'F-311'},FAN2:{ok:1,sn:'F-312'},FAN3:{ok:0,sn:'F-313'},FAN4:{ok:1,sn:'F-314'}},dimm:{},bays:[],ports:[]}),
 setup:h=>[DISKS(1),NET,DMI(h.sn,four),SENS(87,0),SMART('default'),SERIALS,`cat > /run/lab/sel <<X
   1 | ${ago(2520,SELT)} | Fan FAN3 | Lower Critical going low | Asserted
   2 | ${ago(1080,SELT)} | Temperature CPU1 Temp | Upper Non-critical going high | Asserted
   3 | ${ago(420,SELT)} | Temperature CPU1 Temp | Upper Non-recoverable going high | Asserted
   4 | ${ago(400,SELT)} | System ACPI Power State | S4/S5: soft-off | Asserted
   5 | ${ago(300,SELT)} | System Boot Initiated | Initiated by power up | Asserted
X
cat > /run/lab/journal.prev <<X
${ago(5400,JT)} server01 systemd[1]: Started nightly-report.service.
${ago(1080,JT)} server01 kernel: CPU0: Core temperature above threshold, cpu clock throttled (total events = 1)
${ago(700,JT)} server01 kernel: CPU0: Core temperature above threshold, cpu clock throttled (total events = 318)
${ago(422,JT)} server01 kernel: CPU0: Core temperature above threshold, cpu clock throttled (total events = 1204)
${ago(420,JT)} server01 kernel: thermal thermal_zone0: critical temperature reached
${ago(420,JT)} server01 kernel: reboot: HARDWARE PROTECTION shutdown (Temperature too high)
X`].join('\n'),
 steps:[
 {id:'up',type:'cmd',t:'정말 방금 다시 켜졌는지 확인하세요',
  why:'신고를 그대로 믿지 않고 <b>숫자로 확인</b>합니다. 잠깐 연결만 끊겼던 것일 수도 있습니다.',
  know:{t:'uptime이 짧다는 것의 의미',b:'<code>uptime</code>은 <b>켜진 뒤 얼마나 지났는지</b> 알려 줍니다. 서버는 보통 몇 달씩 켜져 있습니다. 아무도 끄지 않았는데 이 값이 몇 분이라면, 우리가 모르는 사이에 꺼졌다 켜진 것입니다.'},
  hint:['켜진 시간을 보여 주는 명령입니다. up과 time을 붙입니다.'],cmd:'uptime',parts:[['uptime','켜진 시간과 부하를 본다']],ok:c=>/uptime/.test(c.cmd)&&has(c,/up\s+/),
  read:[[/up\s+[^,]+/,'켜진 지 <b>몇 분밖에</b> 안 됐습니다. 신고가 맞습니다.']],end:'정말 다시 켜졌습니다. 꺼지기 직전에 무슨 일이 있었을까요?'},
 {id:'prev',type:'cmd',t:'꺼지기 직전의 기록을 찾으세요',
  why:'지금 보이는 dmesg는 <b>다시 켜진 뒤</b>의 기록입니다. 원인은 그 전에 있습니다. 비행기 사고 뒤에 블랙박스를 찾는 것과 같습니다.',
  know:{t:'지난번 부팅의 기록 (-b -1)',b:'<code>journalctl</code>은 시스템 기록을 모아 둔 도구입니다. <code>-b</code>는 부팅(boot) 한 번을 고르는 옵션입니다.<br>· <code>-b 0</code> 또는 <code>-b</code> = 이번에 켜진 뒤<br>· <code>-b -1</code> = <b>바로 앞번</b>에 켜져 있던 동안<br><br>기록을 디스크에 저장하도록 설정된 서버에서만 볼 수 있습니다. 볼 것은 <b>맨 마지막 몇 줄</b>입니다.'},
  hint:['시스템 기록을 보는 도구에서, 이번이 아니라 “한 번 전” 부팅을 고릅니다.','sudo journalctl -b -1'],
  cmd:'sudo journalctl -b -1',parts:[['sudo journalctl','모아 둔 시스템 기록을 본다'],['-b','부팅 한 번 분량을 고른다'],['-1','이번보다 하나 앞']],
  ok:c=>/journalctl/.test(c.cmd)&&has(c,/critical temperature reached/),
  near:c=>/journalctl|dmesg/.test(c.cmd)?'이것은 다시 켜진 뒤의 기록입니다. 한 번 전 부팅을 골라야 합니다.':'',
  read:[[/.*total events = 1204.*/,'CPU가 너무 뜨거워 <b>스스로 속도를 늦춘</b> 기록입니다(throttled). 횟수가 1, 318, 1204로 늘었습니다.'],[/.*critical temperature reached.*/,'한계 온도에 닿았습니다.'],[/.*HARDWARE PROTECTION shutdown.*/,'<b>부품을 지키려고 스스로 껐다</b>는 마지막 기록입니다.']],
  q:{t:'왜 꺼졌나요?',o:[
   ['CPU가 한계 온도에 닿아, 타지 않게 보호 차원에서 꺼졌다',1,'맞습니다. 고장이 아니라 보호 동작입니다. 하지만 <b>왜 뜨거워졌는지</b>는 아직 모릅니다. 여기서 멈추면 또 꺼집니다.'],
   ['nightly-report라는 프로그램이 서버를 껐다',0,'그 줄은 한참 전의 평범한 기록입니다. 시각이 가까운 마지막 줄을 봐야 합니다.'],
   ['정전이 났다',0,'정전이면 기록이 갑자기 끊깁니다. 여기서는 온도 때문에 끈다고 분명히 적고 꺼졌습니다. 다만 아주 급하게 뜨거워지면 하드웨어가 먼저 전기를 끊어 정전처럼 기록이 끊기기도 합니다. 그때는 BMC의 기록으로 구분합니다.']]},
  end:'뜨거워서 꺼졌습니다. 그렇다면 열을 식히는 쪽에 문제가 있을 것입니다. 지금 온도와 팬을 봅니다.'},
 {id:'sen',type:'cmd',t:'온도와 팬 상태를 확인하세요',
  why:'원인이 그대로라면 <b>지금도 뜨거워지는 중</b>이고, 곧 다시 꺼집니다. 센서 값을 직접 봅니다.',
  know:{t:'센서 표 읽는 법',b:'BMC는 서버 곳곳의 센서 값을 알고 있습니다. <code>ipmitool sensor</code>로 봅니다. 칸이 많지만 <b>앞의 네 칸</b>이면 충분합니다. 이름, 값, 단위, <b>상태</b>입니다.<br><br>· <b>ok</b> = 정상<br>· <b>cr</b> = 위험 (critical)<br>· <b>nr</b> = 회복 불가 수준 (non-recoverable)<br><br>RPM은 1분에 도는 횟수입니다. 0이면 멈춘 것입니다.'},
  hint:['BMC에게 센서(sensor) 값을 물어보세요.','sudo ipmitool sensor. 줄이 길면 뒤에 | cut -d"|" -f1-4를 붙여 앞의 네 칸만 봅니다.'],
  cmd:'sudo ipmitool sensor | cut -d"|" -f1-4',parts:[['sudo ipmitool sensor','BMC가 아는 센서 값을 모두 본다'],['| cut','결과를 세로로 잘라 필요한 칸만 남긴다'],['-d"|"','칸을 나누는 글자(delimiter)는 |'],['-f1-4','1번부터 4번 칸(field)까지']],
  ok:c=>/ipmitool/.test(c.cmd)&&has(c,/FAN3\s+\|\s+0/),
  read:[[/CPU1 Temp.*/,'CPU가 87도입니다. 상태가 <b>cr</b>입니다. 정상은 보통 40~60도입니다.'],[/FAN3.*/,'<b>FAN3이 0 RPM</b>입니다. 멈춰 있습니다.'],[/FAN1.*/,'다른 팬은 7,000번 넘게 돌고 있어 정상입니다.'],[/Inlet Temp.*/,'들어오는 바람은 23도로 시원합니다. 방의 냉방 문제는 아닙니다.']],
  q:{t:'들어오는 바람이 23도라는 것은 왜 중요할까요?',o:[
   ['방의 냉방은 정상이라, 문제가 이 서버 안에 있다는 뜻이라서',1,'맞습니다. 들어오는 바람부터 뜨거웠다면 냉각 설비를 맡은 팀에 알려야 할 일입니다. <b>내 일인지 다른 팀 일인지</b> 가르는 숫자입니다.'],
   ['CPU 온도가 사실은 23도라는 뜻이라서',0,'Inlet은 서버 앞에서 들어오는 바람의 온도입니다. CPU는 따로 87도로 나와 있습니다.'],
   ['팬이 23도에서 멈추도록 설정된 것이라서',0,'서버의 팬은 멈추지 않습니다. 다른 세 개는 잘 돌고 있습니다.']]},
  end:'팬 하나가 멈췄고 CPU가 뜨겁습니다. 어느 것이 먼저였을까요?'},
 {id:'sel',type:'cmd',t:'무엇이 먼저 일어났는지 순서를 확인하세요',
  why:'두 가지가 함께 이상할 때는 <b>먼저 일어난 쪽이 원인일 가능성</b>이 큽니다. 순서를 모르면 결과를 고치고 원인을 남겨 둡니다.',
  hint:['BMC의 사건 일지에는 시각이 적혀 있습니다.','sudo ipmitool sel list'],
  cmd:'sudo ipmitool sel list',parts:[['sudo ipmitool sel list','BMC 사건 일지를 시간순으로 본다']],
  ok:c=>has(c,/Fan FAN3/,/Upper Non-recoverable/),
  read:[[/.*Fan FAN3.*/,'<b>맨 처음</b>입니다. 팬 속도가 위험 수준 아래로 떨어졌습니다.'],[/.*Upper Non-critical going high.*/,'20분쯤 뒤 CPU 온도가 오르기 시작했습니다.'],[/.*Upper Non-recoverable.*/,'결국 한계를 넘었습니다.'],[/.*soft-off.*/,'그래서 꺼졌고, 전원 설정에 따라 다시 켜졌습니다.']],
  q:{t:'올바른 순서는?',o:[
   ['팬 고장 → 온도 상승 → 보호를 위해 꺼짐 → 다시 켜짐',1,'맞습니다. 이제 <b>팬을 고쳐야 한다</b>고 자신 있게 말할 수 있습니다. 온도와 재부팅은 결과였습니다.'],
   ['다시 켜짐 → 팬 고장 → 온도 상승',0,'시각을 보세요. 팬 사건이 가장 먼저, 켜진 사건이 가장 나중입니다.'],
   ['온도 상승 → 팬이 녹아서 멈춤 → 꺼짐',0,'팬 사건이 온도 사건보다 20분쯤 앞에 있습니다.']]},
  end:'원인은 FAN3입니다. 고치러 갑니다.'},
 {id:'fix',type:'act',t:'서버 그림에서 문제의 팬을 찾아 조치하세요',
  why:'서버는 지금도 뜨겁습니다. 서비스 중이라 끄고 싶지 않습니다. 팬은 어떤 부품일까요?',
  know:{t:'켜 둔 채로 바꾸는 팬',b:'서버 팬은 대부분 <b>켜 둔 채로 바꿀 수 있습니다</b>(핫스왑). 티켓에도 가능하다고 적혀 있습니다.<br><br>다만 덮개를 열면 앞에서 뒤로 흐르던 바람길이 깨져 <b>더 빨리 뜨거워집니다.</b> 새 팬을 손에 들고 준비한 다음에 열고, 몇 분 안에 끝냅니다. 도는 팬에 손가락이나 옷이 닿지 않게 합니다.'},
  hint:['센서에서 0 RPM이었던 팬입니다.','FAN3을 누르고 “켜 둔 채로 새 팬으로 교체”를 고르세요.'],todo:'서버 그림에서 팬을 누르고 할 일을 고르세요.',
  end:'새 팬이 돌기 시작했습니다. 소리로 짐작하지 않고 숫자로 확인합니다.'},
 {id:'v',type:'cmd',fresh:1,t:'팬이 돌고 온도가 내려갔는지 확인하세요',
  why:'목표는 “팬 교체”가 아니라 <b>“다시 꺼지지 않게 하기”</b>였습니다. 온도까지 내려가야 끝입니다.',
  hint:['센서 값을 봤던 명령을 다시 치세요.'],cmd:'sudo ipmitool sensor | cut -d"|" -f1-4',parts:[['sudo ipmitool sensor | cut -d"|" -f1-4','센서 값의 앞 네 칸을 다시 본다']],
  ok:c=>/ipmitool/.test(c.cmd)&&has(c,/FAN3\s+\|\s+7/),
  read:[[/FAN3.*/,'7,000번 넘게 돌고 있습니다.'],[/CPU1 Temp.*/,'87도에서 <b>49도</b>로 내려왔습니다. 실제로는 몇 분에 걸쳐 천천히 내려갑니다.']],
  q:{t:'담당자에게 뭐라고 알리는 것이 좋을까요?',o:[
   ['팬 고장으로 과열되어 보호 차원에서 꺼졌고, 팬을 교체해 온도가 87도에서 49도로 내려갔으며, 며칠 더 지켜보겠다고 알린다',1,'맞습니다. 담당자가 알고 싶은 것은 <b>왜 그랬는지, 또 그럴지</b>입니다. 두 질문에 모두 답했습니다.'],
   ['다시 켜졌으니 괜찮다고 알린다',0,'원인을 말하지 않으면 담당자는 또 꺼질까 봐 계속 불안합니다.'],
   ['CPU가 뜨거워서 꺼졌다고만 알린다',0,'온도는 결과였습니다. 원인인 팬과, 고쳤다는 사실이 빠졌습니다.']]},
  end:'원인을 고쳤고 온도도 내려갔습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;
  if(p==='power')return x.say('bad','이미 저절로 꺼졌다가 켜진 서버입니다. 팬은 켜 둔 채로 바꿀 수 있으니, 서비스를 또 멈출 필요가 없습니다.');
  if(p.startsWith('fan:')){const k=p.slice(4);if(k!=='FAN3')return x.say('bad',`${k}은(는) 정상으로 돌고 있습니다. 지금 이 팬을 빼면 남은 팬이 두 개가 되어 훨씬 빨리 과열됩니다.`);
   if(s!=='fix')return notyet(x,'fix');
   if(a==='off')return x.say('bad','끄고 바꿔도 되지만 서비스가 한 번 더 멈춥니다. 이 팬은 켜 둔 채로 바꿀 수 있습니다.');if(a==='slow')return x.say('bad','다른 팬이 더 빨리 돌아도 지금 87도입니다. 임시방편으로 버티면 다시 꺼집니다.');
   return x.run(SENS(49,1)).then(()=>{h.fans.FAN3={ok:1,fresh:1,sn:'F-990'};x.draw();x.done()})}},
 menu:p=>p==='fan:FAN3'?[['swap','켜 둔 채로 새 팬으로 교체'],['off','서버를 끄고 교체'],['slow','다른 팬의 속도를 올려서 버티기']]:p.startsWith('fan:')?[['swap','켜 둔 채로 새 팬으로 교체']]:null,
 label:(s,x)=>{const k=s.slice(4);return`${k}<br>S/N ${x.hw.fans[k].sn}`},
 say30:'먼저 uptime으로 정말 재부팅됐는지 확인합니다. journalctl -b -1로 꺼지기 직전 기록을 보고, ipmitool sensor로 온도, 팬, 전원 상태를 봅니다. 이상이 여러 개면 SEL의 시각으로 무엇이 먼저였는지 확인합니다. 팬이 먼저 멈추고 온도가 올랐다면 팬이 원인이니, 켜 둔 채로 팬을 교체하고 온도가 내려가는지 확인합니다.',
 ask:'서버가 아무도 건드리지 않았는데 재부팅됐습니다. 어떻게 원인을 찾으시겠어요?',
 en:'First, I check uptime to confirm the reboot. Then I look at the logs from the previous boot, and the BMC sensors for temperature, fans, and power. If I see more than one problem, I compare the times in the event log to find what happened first. If a fan failed before the temperature went up, I replace the fan and confirm that the temperature goes down.',
 follow:[['이전 부팅 기록이 없으면요?','기록을 디스크에 저장하지 않는 설정이거나, 전원이 갑자기 끊긴 경우입니다. 그때는 리눅스와 따로 남는 <b>BMC의 SEL</b>을 봅니다.'],['여러 서버가 함께 뜨거우면요?','서버 하나의 문제가 아닙니다. 냉각 설비나 바람길 문제일 수 있으니 영향 범위를 확인하고 설비 담당팀(DCEO)에 바로 알립니다.'],['서버 과열의 원인에는 무엇이 있나요?','팬 고장, 먼지, 막힌 바람길, 비어 있는 랙 칸을 막지 않아 더운 공기가 도는 것, 쿨러 장착 불량, 방의 냉방 문제가 있습니다.']],
 real:'uptime은 진짜이고, 이전 부팅 기록과 센서 값은 모의입니다. 과열로 꺼진 서버가 다시 켜지는지는 전원 설정에 따라 다릅니다. 켜 둔 채로 팬을 바꿀 수 있는지도 모델마다 달라 설명서를 확인합니다.'},

// =====================================================================
{id:'hwraid',cli:'② 디스크',name:'디스크가 여섯 개인데 하나만 보입니다',tag:'하드웨어 RAID',cmds:'lsblk, storcli',book:['cli2','raid'],
 ticket:{no:'T-1061',from:'자동 감시',sev:'높음',where:'B12 랙, 15번 칸',text:'server01의 데이터 디스크에 이상 경보가 있습니다. 이 서버는 RAID 카드를 씁니다. 고장 난 디스크를 찾아 교체해 주세요.',sheet:[['시리얼 번호','SRV-4D7R26'],['저장 방식','RAID 카드로 묶은 RAID 6, 2TB 디스크 6개'],['예비 부품','같은 모델의 새 디스크 1개']]},
 note:'RAID 카드는 가상 컴퓨터에 없어 storcli의 결과는 모의입니다. 읽는 법과 순서는 실제와 같습니다. lsblk의 크기가 16M로 작은 것은 연습용 디스크라서입니다.',mem:256,view:VIEW.hwbays,
 hw:()=>({power:true,sn:'SRV-4D7R26',slots:[0,1,2,3,4,5].map(i=>({st:i===3?'Failed':'Onln',sn:'D-60'+i})),dimm:{},bays:[],ports:[]}),
 setup:h=>[DISKS(2).replace('inq_product=EXDISK-16M','inq_product=MR9460-16i').replace('inq_vendor=ATA','inq_vendor=AVAGO'),NET,DMI(h.sn,four),SENS(45,1),SMART('default'),SERIALS,`printf '${h.slots.map((s,i)=>`${i} ${s.st} 1.819 ${s.sn}\\n`).join('')}' > /run/lab/hwraid; : > /run/lab/rbld`,STOR2].join('\n'),
 steps:[
 {id:'ls',type:'cmd',t:'리눅스에는 디스크가 몇 개로 보이는지 확인하세요',
  why:'티켓에는 디스크가 6개라고 되어 있습니다. 서버 그림에서도 6개가 보입니다. 리눅스에서는 어떨까요?',
  know:{t:'소프트웨어 RAID와 하드웨어 RAID',b:'RAID를 <b>누가 묶느냐</b>의 차이입니다.<br><br>· <b>소프트웨어 RAID</b>: 리눅스가 직접 묶습니다. 디스크가 모두 보이고 <code>mdadm</code>으로 관리합니다.<br>· <b>하드웨어 RAID</b>: <b>RAID 카드</b>가 묶습니다. 카드가 디스크를 뒤로 감추고, 리눅스에는 <b>큰 디스크 하나</b>처럼 보여 줍니다.<br><br>식당에서 주방에 요리사가 여섯 명 있어도, 손님은 종업원 한 명만 만나는 것과 같습니다.'},
  hint:['연결된 디스크 목록을 보는 명령입니다.','모델 이름까지 보려면 lsblk -o NAME,SIZE,MODEL'],
  cmd:'lsblk -o NAME,SIZE,MODEL',parts:[['lsblk','디스크 목록'],['-o NAME,SIZE,MODEL','이름, 크기, 모델 칸만']],ok:c=>/lsblk/.test(c.cmd)&&has(c,/^sdb/m),
  read:[[/^sda.*$/m,'운영체제가 들어 있는 디스크입니다. 이것도 RAID 카드가 같은 디스크 여섯 개에서 <b>조금 떼어 준 것</b>입니다.'],[/^sdb.*$/m,'데이터 디스크입니다. <b>6개가 아니라 하나로</b> 보입니다.'],[/MR9460-16i/,'모델 칸에 디스크가 아니라 <b>RAID 카드의 이름</b>이 나옵니다. 하드웨어 RAID라는 단서입니다.']],
  q:{t:'이 서버에서 cat /proc/mdstat이나 mdadm으로 고장 난 디스크를 찾을 수 있을까요?',o:[
   ['없다. 디스크를 묶은 것은 리눅스가 아니라 RAID 카드라서, 카드에게 물어봐야 한다',1,'맞습니다. 직접 쳐 보면 mdstat이 비어 있습니다. <b>누가 묶었는지에 따라 물어볼 상대가 다릅니다.</b>'],
   ['있다. RAID는 모두 mdadm으로 관리한다',0,'mdadm은 리눅스가 묶은 RAID만 압니다. cat /proc/mdstat을 쳐 보면 비어 있습니다.'],
   ['없다. 디스크가 정말로 하나뿐이다',0,'서버 앞면에는 여섯 개가 꽂혀 있습니다. 카드가 감추고 있을 뿐입니다.']]},
  end:'RAID 카드에게 직접 물어봐야 합니다.'},
 {id:'show',type:'cmd',t:'RAID 카드에게 모든 디스크의 상태를 물어보세요',
  why:'카드는 뒤에 있는 디스크 여섯 개를 모두 알고 있습니다. <b>몇 번 칸이 고장인지</b>까지 알려 줍니다.',
  know:{t:'storcli 주소 읽는 법',b:'<code>storcli</code>는 많이 쓰이는 RAID 카드의 도구입니다. 제조사마다 이름이 다릅니다(Dell은 perccli, HPE는 ssacli).<br><br>주소는 건물 주소처럼 큰 곳에서 작은 곳으로 적습니다.<br>· <code>/c0</code> = 0번 카드 (controller)<br>· <code>/eall</code> = 모든 디스크 상자 (enclosure)<br>· <code>/sall</code> = 모든 칸 (slot)<br>· <code>show</code> = 보여 줘<br><br>상태는 <b>Onln</b>(정상), <b>Failed</b>(고장), <b>Rbld</b>(복구 중)를 기억하면 됩니다.'},
  hint:['0번 카드의 모든 상자, 모든 칸을 보여 달라고 하세요.','sudo storcli /c0 /eall /sall show'],
  cmd:'sudo storcli /c0 /eall /sall show',parts:[['sudo storcli','RAID 카드 관리 도구'],['/c0','0번 카드'],['/eall /sall','모든 상자, 모든 칸'],['show','보여 줘']],
  ok:c=>/storcli/.test(c.cmd)&&has(c,/252:3\s+11\s+Failed/),
  read:[[/EID:Slt.*/,'EID는 상자 번호, <b>Slt가 칸 번호</b>입니다. State가 상태입니다.'],[/252:3.*/,'252번 상자의 <b>3번 칸이 Failed</b>입니다.'],[/252:0.*/,'다른 칸은 Onln으로 정상입니다.']],
  q:{t:'고장 난 디스크의 위치는?',o:[['252번 상자의 3번 칸',1,'맞습니다. 소프트웨어 RAID에서는 시리얼 번호로 찾았지만, 하드웨어 RAID는 카드가 <b>칸 번호</b>를 알려 줍니다. 칸 번호는 보통 0부터 셉니다. 그래도 뽑을 때는 <b>시리얼 번호까지</b> 라벨과 맞춥니다. <code>sudo storcli /c0/e252/s3 show all</code>을 치면 SN이 나옵니다.'],['11번 칸',0,'11은 DID라는 카드 내부의 번호입니다. 실제 칸 번호는 EID:Slt의 쌍점 뒤 숫자입니다.'],['앞에서 세 번째 디스크',0,'칸 번호는 0부터 셉니다. 3번 칸은 앞에서 <b>네 번째</b>입니다. 이런 착각이 사고로 이어집니다.']]},
  end:'3번 칸입니다. 얼마나 급한지 RAID 전체의 상태도 봅니다.'},
 {id:'vd',type:'cmd',t:'묶은 RAID 전체는 아직 버티고 있는지 확인하세요',
  why:'디스크 하나의 고장과 <b>데이터의 위험</b>은 다릅니다. RAID 종류에 따라 남은 여유가 다릅니다.',
  know:{t:'RAID 6과 가상 드라이브',b:'<b>RAID 6</b>은 복구용 정보를 두 벌 저장합니다. 그래서 <b>두 개까지</b> 고장 나도 버팁니다. RAID 5보다 용량은 조금 적지만 더 안전합니다.<br><br>카드가 여러 디스크를 묶어 만든 큰 디스크를 <b>가상 드라이브</b>(virtual drive)라고 하고 <code>/v</code>로 씁니다.<br>· <b>Optl</b> = 최적 상태<br>· <b>Pdgd</b> = 일부 여유가 줄어듦<br>· <b>Dgrd</b> = 여유가 없음'},
  hint:['이번에는 디스크가 아니라 묶은 드라이브(v)를 모두(all) 봅니다.','sudo storcli /c0 /vall show'],
  cmd:'sudo storcli /c0 /vall show',parts:[['sudo storcli /c0','0번 카드에게'],['/vall','모든 가상 드라이브(virtual drive)'],['show','보여 줘']],ok:c=>/storcli/.test(c.cmd)&&has(c,/RAID6/),
  read:[[/0\/0\s+RAID6.*/,'운영체제용으로 조금 떼어 둔 가상 드라이브입니다. 같은 디스크 여섯 개 위에 있어 함께 약해졌습니다.'],[/0\/1\s+RAID6.*/,'데이터용입니다. RAID 6이고 상태가 <b>Pdgd</b>입니다. 부분적으로만 약해졌다는 뜻입니다.'],[/Pdgd=.*/,'약자의 뜻이 아래에 적혀 있습니다. 외우지 않아도 됩니다.']],
  q:{t:'지금 디스크가 하나 더 고장 나면 어떻게 될까요?',o:[['데이터는 아직 괜찮다. 하지만 여유가 완전히 사라진다',1,'맞습니다. RAID 6은 두 개까지 버팁니다. 그래도 <b>여유가 있을 때 바꾸는 것</b>이 원칙입니다.'],['모두 잃는다',0,'그것은 RAID 5일 때입니다. RAID 6은 하나 더 버팁니다.'],['아무 변화가 없다',0,'서비스는 계속되지만, 다음 하나가 마지막이 됩니다. 위험이 커집니다.']]},
  end:'아직 여유가 있습니다. 이제 현장에서 정확한 칸을 찾습니다.'},
 {id:'loc',type:'cmd',t:'뽑을 디스크의 불빛을 깜빡이게 하세요',
  why:'고장 난 칸에 노란불이 켜져 있지만, 불빛만 믿지 않습니다. 옆 서버에도 노란불이 있을 수 있습니다. <b>내가 켠 불빛</b>이 깜빡이면 서버와 칸이 모두 맞다는 증거입니다.',
  know:{t:'위치 표시등(Locate)',b:'RAID 카드는 원하는 칸의 불빛을 깜빡이게 할 수 있습니다. 이번에는 한 칸만 골라야 하니 주소를 정확히 적습니다.<br><br><code>/c0/e252/s3</code> = 0번 카드, 252번 상자, 3번 칸'},
  hint:['주소를 한 칸까지 좁히고, 위치 표시를 시작(start locate)하게 하세요.','sudo storcli /c0/e252/s3 start locate'],
  cmd:'sudo storcli /c0/e252/s3 start locate',parts:[['/c0/e252/s3','0번 카드, 252번 상자, 3번 칸'],['start locate','위치 표시등을 깜빡이기 시작한다']],
  ok:c=>/\/?s3\b.*start locate/.test(c.cmd)&&has(c,/Start Drive Locate Succeeded/),near:c=>/start locate/.test(c.cmd)?'다른 칸의 불빛을 켰습니다. 고장 난 칸 번호를 다시 확인하고, 잘못 켠 칸은 stop locate로 끄세요.':'',
  read:[[/Description = Start Drive Locate Succeeded./,'명령이 받아들여졌습니다. 서버 그림을 보세요.']],end:'서버 그림에서 불빛이 깜빡이는 칸이 보입니다.'},
 {id:'swap',type:'act',t:'깜빡이는 디스크를 교체하세요',why:'명령의 칸 번호와 깜빡이는 칸이 같은지 눈으로 한 번 더 확인합니다. 라벨의 시리얼 번호(D-603)도 카드가 알려 준 번호와 맞춰 티켓에 적습니다. 폐기할 때까지 이 번호로 추적합니다.',
  hint:['깜빡이는 칸을 누르세요.','3번 칸을 누르고 “뽑고 새 디스크 넣기”를 고르세요.'],todo:'서버 그림에서 디스크를 누르고 교체하세요.',
  end:'새 디스크를 넣었습니다. 소프트웨어 RAID에서는 mdadm --add를 해야 했습니다. 이번에는 어떨까요?'},
 {id:'rb',type:'cmd',fresh:1,t:'새 디스크가 어떤 상태인지 확인하세요',why:'하드웨어 RAID는 새 디스크를 꽂으면 카드가 <b>스스로 복구를 시작</b>하는 경우가 많습니다. 정말 시작했는지 봅니다.',
  hint:['디스크 전체 상태를 봤던 명령을 다시 치세요.'],cmd:'sudo storcli /c0 /eall /sall show',parts:[['sudo storcli /c0 /eall /sall show','모든 칸의 상태를 다시 본다']],
  ok:c=>/storcli/.test(c.cmd)&&has(c,/252:3\s+11\s+(Rbld|Onln)/),read:[[/252:3.*/,'3번 칸이 Failed에서 <b>Rbld(복구 중)</b>로 바뀌었습니다. 아무 명령도 하지 않았는데 카드가 시작했습니다.']],
  end:'복구가 시작됐습니다. 끝날 때까지 봅니다.'},
 {id:'pg',type:'cmd',fresh:1,t:'복구가 끝날 때까지 진행률을 확인하세요',why:'실제 2TB 디스크라면 몇 시간이 걸립니다. 그동안 자리를 떠도 되지만, <b>끝난 것을 확인하기 전에는 티켓을 닫지 않습니다.</b>',
  hint:['한 칸의 복구(rebuild) 상태를 보여 달라고 하세요.','sudo storcli /c0/e252/s3 show rebuild. 끝날 때까지 ↑와 Enter로 반복합니다.'],
  cmd:'sudo storcli /c0/e252/s3 show rebuild',parts:[['/c0/e252/s3','3번 칸의'],['show rebuild','복구 진행률을 보여 줘']],
  near:c=>/In progress/.test(c.out)?`복구가 ${(c.out.match(/s3\s+(\d+)/)||[])[1]||''}% 진행됐습니다. 연습이라 30초쯤이면 끝납니다. 조금 뒤에 다시 확인하세요.`:'',
  ok:c=>/storcli/.test(c.cmd)&&(has(c,/Not in progress/)||has(c,/252:3\s+11\s+Onln/)),
  read:[[/\/c0\/e252\/s3.*Not in progress/,'복구가 끝났습니다. 전체 상태를 다시 보면 3번 칸이 Onln으로 나옵니다.'],[/252:3.*/,'3번 칸이 정상(Onln)으로 돌아왔습니다.']],end:'복구가 끝났습니다. 마지막으로 정리할 것이 하나 있습니다.'},
 {id:'stop',type:'cmd',t:'깜빡이는 불빛을 끄세요',why:'켜 둔 채로 가면 다음 사람이 <b>고장 난 디스크로 오해</b>해 멀쩡한 것을 뽑을 수 있습니다. 내가 켠 것은 내가 끕니다.',
  hint:['시작(start)의 반대말을 쓰세요.','sudo storcli /c0/e252/s3 stop locate'],cmd:'sudo storcli /c0/e252/s3 stop locate',parts:[['stop locate','위치 표시등을 끈다']],ok:c=>/s3\b.*stop locate/.test(c.cmd)&&has(c,/Succeeded/),
  read:[[/Description = Stop Drive Locate Succeeded./,'불빛이 꺼졌습니다.']],
  q:{t:'뽑은 디스크는 고장 났으니 그냥 버려도 될까요?',o:[['안 된다. 고장 나도 데이터를 읽어 낼 수 있어서, 정해진 폐기 절차로 넘긴다',1,'맞습니다. 폐기될 때까지 위치와 담당자를 기록합니다.'],['된다. RAID 디스크 하나로는 내용을 알 수 없다',0,'한 개에도 데이터 조각이 그대로 들어 있습니다. 고객 데이터는 조각이라도 밖으로 나가면 안 됩니다.'],['된다. 고장 나서 아무도 못 읽는다',0,'일부 칸만 상한 경우가 많고, 전문 장비로는 읽을 수 있습니다.']]},
  end:'교체, 복구, 정리까지 끝났습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;if(p==='power')return x.say('bad','서비스 중인 서버입니다. 이 디스크는 켜 둔 채로 바꿀 수 있습니다.');
  if(p.startsWith('slot:')){const i=+p.slice(5),b=h.slots[i];if(b.fresh)return x.say('info','이미 새로 넣은 디스크입니다.');
   if(i!==3)return x.say('bad',`<b>멈추세요.</b> ${i}번 칸은 Onln, 정상으로 일하는 디스크입니다. 지금 뽑으면 남은 여유가 완전히 사라집니다. ${i===2?'칸 번호는 0부터 셉니다. 앞에서 세 번째는 2번 칸입니다.':'storcli 결과의 칸 번호를 다시 확인하세요.'}`);
   if(s!=='swap')return notyet(x,'swap');b.busy=true;x.draw();return x.run(`sed -i 's/^3 Failed/3 Rbld/' /run/lab/hwraid; cut -d. -f1 /proc/uptime > /run/lab/rbld`).then(()=>{Object.assign(b,{busy:false,fresh:true,st:'Rbld',sn:'D-777'});x.draw();x.done()})}},
 menu:p=>p.startsWith('slot:')?[['swap','뽑고 새 디스크 넣기']]:null,label:(s,x)=>`${s.slice(5)}번 칸<br>S/N ${x.hw.slots[+s.slice(5)].sn}`,
 say30:'lsblk에서 디스크 대신 RAID 카드 이름이 보이면 하드웨어 RAID입니다. 이때는 mdadm이 아니라 storcli 같은 카드 도구로 상태를 봅니다. Failed인 칸 번호를 찾고, 가상 드라이브가 얼마나 여유가 있는지 확인합니다. locate로 불빛을 깜빡여 위치를 확인한 뒤 교체하고, 자동으로 시작된 복구가 끝나는 것까지 확인합니다.',
 ask:'하드웨어 RAID를 쓰는 서버에서 디스크가 고장 났습니다. 어떻게 찾아서 교체하시겠어요?',
 en:'If lsblk shows a RAID controller instead of the real disks, it’s hardware RAID, so I use the controller tool, like storcli. I find the failed slot, check how much redundancy is left, and turn on the locate LED to confirm the right disk. After I replace it, the rebuild usually starts by itself, and I wait until it finishes.',
 follow:[['새 디스크를 넣었는데 복구가 시작되지 않으면요?','새 디스크가 예전에 다른 RAID에서 쓰던 것이면 옛 정보(Foreign)가 남아 자동으로 시작하지 않을 수 있습니다. 상태를 확인하고 절차에 따라 정리한 뒤 예비 디스크로 지정합니다.'],['RAID 카드가 고장 나면요?','디스크가 멀쩡해도 데이터를 못 볼 수 있습니다. 같은 종류의 카드로 바꾸면 디스크에 적힌 RAID 정보를 읽어 되살리는 경우가 많습니다. 데이터가 걸린 일이라 혼자 하지 않고 담당자와 함께 합니다.']],
 real:'storcli의 결과와 불빛은 모의입니다. 리눅스의 lsblk는 진짜이고, 디스크 모델 이름만 RAID 카드처럼 보이게 했습니다. 카드의 설정에 따라 자동 복구가 꺼져 있을 수도 있습니다.'},

// =====================================================================
{id:'inode',cli:'② 디스크',name:'용량은 남았는데 파일이 안 써집니다',tag:'하드웨어가 아닐 때',cmds:'df -h, df -i, du',book:['cli2','full'],
 ticket:{no:'T-1066',from:'서비스 담당자',sev:'보통',where:'B03 랙, 2번 칸',text:'server01의 /srv에 파일이 저장되지 않습니다. 디스크가 꽉 찬 것 같으니 더 큰 디스크로 교체해 주세요.',sheet:[['시리얼 번호','SRV-1V9C40'],['문제의 폴더','/srv/app'],['디스크','/dev/sdb']]},
 note:'이 오류는 진짜로 일어난 것입니다. 디스크를 바꿔 달라는 요청이 맞는지부터 확인해 보세요.',mem:256,view:null,
 hw:()=>({power:true,sn:'SRV-1V9C40',dimm:{},bays:[],ports:[]}),
 setup:h=>[DISKS(2),NET,DMI(h.sn,four),SENS(44,1),SMART('default'),SERIALS,`mkfs.ext4 -q -F -N 1200 -m 0 /dev/sdb; mount /dev/sdb /srv; mkdir -p /srv/app/sessions /srv/app/images /srv/app/config; echo "port=80" > /srv/app/config/app.conf; head -c 90000 /dev/zero > /srv/app/images/logo.png; cd /srv/app/sessions; seq 1 1500 | sed 's/^/sess_/' | xargs touch 2>/dev/null; cd /; chown -R dco:dco /srv/app; ls /srv/app/sessions | wc -l`].join('\n'),
 steps:[
 {id:'rep',type:'cmd',t:'신고된 문제를 직접 재현해 보세요',
  why:'“안 돼요”라는 말만으로는 무엇이 안 되는지 모릅니다. <b>같은 일을 직접 해 보고 오류 문구를 봐야</b> 합니다.',
  know:{t:'touch로 빈 파일 만들어 보기',b:'<code>touch</code>는 이름만 있는 <b>빈 파일</b>을 만드는 명령입니다. 내용이 없으니 용량을 거의 쓰지 않습니다. 그래서 “파일을 만들 수 있는가”만 시험하기에 좋습니다.'},
  hint:['문제의 폴더 안에 빈 파일을 하나 만들어 보세요.','touch /srv/app/test.txt'],cmd:'touch /srv/app/test.txt',parts:[['touch','빈 파일을 만든다'],['/srv/app/test.txt','만들 위치와 이름']],
  ok:c=>has(c,/No space left on device/),near:c=>/Permission denied/.test(c.out)?'그 폴더에는 쓸 권한이 없습니다. 문제의 폴더인 /srv/app 안에 만들어 보세요.':'',
  read:[[/No space left on device/,'<b>“장치에 남은 공간이 없다”</b>는 뜻입니다. 담당자가 디스크가 꽉 찼다고 생각한 이유입니다.']],end:'정말로 안 됩니다. 문구대로라면 용량이 꽉 찼을 것입니다. 확인해 봅니다.'},
 {id:'dfh',type:'cmd',t:'남은 용량을 확인하세요',why:'오류 문구가 “공간이 없다”고 했습니다. 정말 그런지 <b>숫자로</b> 봅니다.',
  know:{t:'df -h 읽기',b:'<code>df</code>는 디스크마다 얼마나 썼고 얼마나 남았는지 보여 줍니다. <code>-h</code>는 읽기 쉬운 단위로 바꿉니다.<br><br>볼 칸은 <b>Use%</b>와 <b>Mounted on</b>(연결된 폴더)입니다. 뒤에 폴더를 적으면 그 폴더가 있는 디스크만 나옵니다.'},
  hint:['디스크의 남은(free) 공간을 보는 명령입니다.','df -h /srv'],cmd:'df -h /srv',parts:[['df','디스크의 남은 공간 (disk free)'],['-h','읽기 쉬운 단위로'],['/srv','이 폴더가 있는 디스크만']],
  ok:c=>/df/.test(c.cmd)&&!/-\w*i/.test(c.cmd)&&has(c,/\/dev\/sdb.*\/srv/),
  read:[[/\/dev\/sdb.*/,'Use%가 <b>한 자릿수</b>입니다. 거의 비어 있습니다. 맨 앞 칸의 <b>sdb</b>가 이 폴더의 디스크 이름입니다. 뒤에서 씁니다.']],
  q:{t:'용량은 90% 넘게 남았는데 공간이 없다고 합니다. 어떻게 생각해야 할까요?',o:[['용량 말고 다른 무언가가 다 떨어졌을 수 있다',1,'맞습니다. 오류 문구와 숫자가 맞지 않으면 <b>내가 모르는 것이 하나 더 있다</b>는 신호입니다.'],['df가 틀렸으니 디스크를 바꾸면 된다',0,'도구를 의심하기 전에 다른 가능성을 확인합니다. 이대로 바꾸면 새 디스크에서도 똑같은 일이 생깁니다.'],['다시 켜면 해결된다',0,'원인을 모른 채 다시 켜면 서비스만 멈춥니다. 이 문제는 다시 켜도 그대로입니다.']]},
  end:'용량이 아닙니다. 파일을 만들 때 필요한 것이 또 있을까요?'},
 {id:'dfi',type:'cmd',t:'용량 말고 다른 것이 떨어졌는지 확인하세요',why:'파일을 만들려면 두 가지가 필요합니다. 내용을 넣을 <b>자리</b>와, 파일마다 하나씩 붙는 <b>번호표</b>입니다.',
  know:{t:'inode: 파일마다 하나씩 붙는 번호표',b:'물품 보관소를 떠올려 보세요. 선반(용량)이 텅 비어 있어도, <b>번호표가 다 떨어지면</b> 짐을 맡길 수 없습니다.<br><br>리눅스에서 이 번호표를 <b>inode</b>라고 합니다. 파일 하나에 하나씩 씁니다. 큰 파일이든 빈 파일이든 똑같이 하나입니다. 그래서 <b>아주 작은 파일이 아주 많으면</b> 용량보다 번호표가 먼저 떨어집니다.<br><br>ext4는 디스크를 처음 준비할 때 번호표의 수를 정해 둡니다.'},
  hint:['같은 명령에서 옵션만 inode의 첫 글자로 바꿔 보세요.','df -i /srv'],cmd:'df -i /srv',parts:[['df','남은 것을 본다'],['-i','용량 대신 번호표(inode)를'],['/srv','이 폴더가 있는 디스크만']],
  ok:c=>/df/.test(c.cmd)&&has(c,/\/dev\/sdb.*100%/),
  read:[[/Filesystem.*/,'이번에는 Size 대신 <b>Inodes</b>라고 나옵니다. 전체, 쓴 것, 남은 것입니다.'],[/\/dev\/sdb.*/,'<b>IFree가 0, IUse%가 100%</b>입니다. 번호표가 하나도 안 남았습니다.']],
  q:{t:'담당자의 요청대로 더 큰 디스크로 바꾸면 해결될까요?',o:[['원인은 작은 파일이 너무 많은 것이라, 그대로 두면 새 디스크에서도 다시 생긴다',1,'맞습니다. 요청은 <b>“디스크 교체”</b>였지만 진짜 필요한 것은 <b>“파일이 다시 저장되는 것”</b>입니다. 요청받은 방법이 아니라 문제를 해결합니다.'],['해결된다. 큰 디스크는 번호표도 많다',0,'잠깐은 됩니다. 하지만 파일이 계속 쌓이는 이유를 고치지 않으면 시간만 버는 것입니다. 멀쩡한 디스크도 버리게 됩니다.'],['해결된다. 디스크가 고장 난 것이다',0,'고장이라면 읽기나 쓰기 오류가 기록에 남습니다. 번호표가 떨어진 것은 고장이 아니라 다 쓴 것입니다.']]},
  end:'번호표가 떨어졌습니다. 누가 이렇게 많이 썼을까요?'},
 {id:'du',type:'cmd',t:'파일이 가장 많은 폴더를 찾으세요',why:'담당자에게 “파일이 너무 많다”고만 하면 도움이 안 됩니다. <b>어디에 몇 개</b>인지 알려 줘야 바로 고칠 수 있습니다.',
  know:{t:'du로 개수 세기',b:'<code>du</code>는 폴더가 쓰는 <b>용량</b>을 재는 명령입니다. <code>--inodes</code>를 붙이면 용량 대신 <b>파일 개수</b>를 셉니다. <code>-d 2</code>는 두 단계 아래 폴더까지만 보여 달라는 뜻(depth)입니다.'},
  hint:['폴더별로 재는 명령에, 용량 대신 inode를 세는 옵션을 붙입니다.','sudo du --inodes -d 2 /srv'],cmd:'sudo du --inodes -d 2 /srv',parts:[['sudo du','폴더별로 잰다 (disk usage)'],['--inodes','용량 대신 파일 개수를'],['-d 2','두 단계 아래까지'],['/srv','여기서부터']],
  ok:c=>/\/srv\/app\/sessions/.test(c.out)&&/\b1\d{3}\b/.test(c.out),near:c=>/\bdu\b/.test(c.cmd)?'용량 말고 개수를 세야 합니다. --inodes를 붙이고, 하위 폴더까지 보이게 -d 2를 함께 쓰세요.':/\bls\b|find/.test(c.cmd)?'개수를 직접 세는 것도 좋은 방법입니다. 폴더별로 한 번에 비교하려면 du --inodes를 써 보세요.':'',
  read:[[/\d+\s+\/srv\/app\/sessions/,'<b>sessions 폴더에 천 개가 넘는 파일</b>이 있습니다. 거의 전부입니다.'],[/\d+\s+\/srv\/app\/images/,'다른 폴더는 몇 개뿐입니다.']],end:'범인은 sessions 폴더입니다. 하드웨어는 정말 괜찮은지도 확인하고 넘깁니다.'},
 {id:'hw',type:'cmd',t:'디스크 자체는 고장이 아니라는 것을 확인하세요',why:'“하드웨어 문제가 아닙니다”라고 말하려면 <b>확인한 근거</b>가 있어야 합니다. 짐작으로 넘기면 다시 돌아옵니다.',
  hint:['디스크 오류가 남는 곳은 커널 기록입니다. sdb가 든 줄만 보세요.','sudo dmesg -T | grep sdb'],cmd:'sudo dmesg -T | grep sdb',parts:[['sudo dmesg -T','커널 기록을'],['| grep sdb','sdb가 든 줄만']],
  ok:c=>/dmesg|smartctl/.test(c.cmd)&&/sdb|EXDISK/.test(c.out)&&!/not permitted/.test(c.out),
  read:[[/.*Attached SCSI disk.*/,'켜질 때 디스크를 정상으로 알아본 기록입니다.'],[/.*mounted filesystem.*/,'폴더에 연결한 기록입니다. <b>error라는 말이 없습니다.</b> 커널이 읽고 쓰는 데 문제가 없었다는 뜻입니다. 디스크 자신의 건강 기록까지 보려면 sudo smartctl -a /dev/sdb를 씁니다.'],[/overall-health.*/,'디스크의 건강 기록도 정상입니다.']],end:'디스크는 정상입니다. 이제 어떻게 해야 할까요?'},
 {id:'ask',type:'act',t:'다음에 할 일을 고르세요',why:'파일을 지우면 바로 해결됩니다. 명령 한 줄이면 됩니다. 그런데 <b>그 파일이 무엇인지 아는 사람은 누구일까요?</b>',
  know:{t:'고칠 수 있다와 고쳐도 된다는 다릅니다',b:'sessions는 이름으로 보면 접속한 사람들의 상태를 담은 파일 같습니다. 하지만 짐작입니다. 지우면 고객이 모두 로그아웃될 수도 있고, 필요한 기록이 사라질 수도 있습니다.<br><br>내가 권한이 있어도 <b>데이터의 주인이 결정할 일</b>은 넘깁니다. 대신 상대가 바로 움직일 수 있게 근거를 다 모아서 줍니다.'},
  hint:['근거를 모두 모았습니다. 결정할 사람에게 넘기세요.'],todo:'할 일을 고르세요.',
  choices:[['rm','sessions 폴더의 파일을 모두 지운다'],['disk','요청대로 더 큰 디스크로 바꾼다'],['ask','담당자에게 “용량은 남았고 inode가 100%, sessions 폴더에 파일이 천 개 넘게 있음, 디스크는 정상”이라고 알리고 정리를 요청한다']],
  end:'담당자의 답: “오래된 세션 파일을 지우는 작업이 멈춰 있었네요. 방금 정리했고, 매일 자동으로 지우게 고쳤습니다. 디스크를 바꿀 뻔했네요!”'},
 {id:'v',type:'cmd',fresh:1,t:'정말 해결됐는지 확인하세요',why:'담당자가 고쳤다고 해도 <b>처음 실패한 것이 이제 되는지</b> 확인합니다.',
  hint:['번호표가 돌아왔는지 다시 봅니다.','df -i /srv. 맨 처음의 touch도 다시 해 보세요.'],cmd:'df -i /srv',parts:[['df -i /srv','남은 번호표를 다시 본다']],
  ok:c=>/df/.test(c.cmd)&&/-\w*i/.test(c.cmd)&&/\/dev\/sdb/.test(c.out)&&!/100%/.test(c.out),
  read:[[/\/dev\/sdb.*/,'IUse%가 내려갔고 IFree가 다시 생겼습니다.']],
  q:{t:'이 티켓에서 DCO로서 가장 잘한 일은 무엇일까요?',o:[['요청받은 대로 부품을 바꾸지 않고, 진짜 원인을 찾아 알맞은 사람에게 넘긴 것',1,'맞습니다. 디스크를 바꿨다면 시간과 부품을 쓰고도 며칠 뒤 같은 티켓이 또 왔을 것입니다.'],['빨리 끝낸 것',0,'빠르기만 했다면 요청대로 디스크를 바꿨을 것입니다. 그것은 해결이 아니었습니다.'],['파일을 직접 지우지 않아 책임을 피한 것',0,'책임을 피한 것이 아니라, 근거를 모두 모아 결정할 사람이 바로 고칠 수 있게 한 것입니다.']]},
  end:'부품 하나 바꾸지 않고 해결했습니다.'}],
 on(x,p,a){if(p==='power')return x.say('bad','다시 켜도 번호표는 돌아오지 않습니다. 서비스만 멈춥니다.');
  if(p==='choice'){if(a==='ask')return x.run(`cd /srv/app/sessions && ls | head -n -40 | xargs rm -f; df -i /srv`).then(()=>x.done());
   return x.say('bad',a==='rm'?'무슨 파일인지 확인하지 않았습니다. 고객이 모두 로그아웃되거나 필요한 데이터가 사라질 수 있습니다. 되돌릴 수도 없습니다.':'디스크는 정상이고, 파일이 쌓이는 원인도 그대로입니다. 멀쩡한 부품을 버리고 같은 티켓을 다시 받게 됩니다.')}},
 say30:'df -h로 용량을 보고, 남아 있으면 df -i로 inode를 확인합니다. inode가 100%면 작은 파일이 너무 많은 것이라 du --inodes로 어느 폴더인지 찾습니다. dmesg로 디스크 오류나 읽기 전용 전환이 없는지도 확인합니다. 하드웨어가 정상이면 디스크를 바꾸지 않고, 근거를 정리해 담당자에게 정리를 요청합니다.',
 ask:'디스크 용량이 남았는데 파일이 저장되지 않습니다. 무엇을 확인하시겠어요?',
 en:'First, I check the free space with df -h. If there is space, I check the inodes with df -i. If the inodes are full, there are too many small files, so I find the folder with du. I also check dmesg to make sure the disk itself is healthy. Then I give the evidence to the service owner instead of replacing the disk.',
 follow:[['inode도 남아 있는데 안 써지면요?','디스크 오류 때문에 읽기 전용으로 바뀌었는지 봅니다. mount 결과에 ro가 있는지, dmesg에 오류가 있는지 확인합니다. 이 경우는 <b>하드웨어 고장</b>일 수 있습니다.'],['용량이 정말 꽉 찼다면요?','sudo du -h -d 1 /폴더로 바로 아래 폴더들의 크기를 비교해 큰 곳을 찾습니다. 로그가 쌓인 경우가 많습니다. 지우기 전에 담당자에게 확인합니다.']],
 real:'touch의 실패, df, du의 결과는 모두 진짜입니다. 실제 디스크는 번호표가 수백만 개라서, 여기서는 1,200개로 줄여 바로 겪을 수 있게 했습니다.'},

// =====================================================================
{id:'miscable',cli:'③ 네트워크',name:'선은 꽂혀 있는데 통신이 안 됩니다',tag:'선이 간 곳 찾기',cmds:'ip a, lldpctl',book:['cli3','net'],
 ticket:{no:'T-1075',from:'설치팀',sev:'보통',where:'C08 랙, 3번 칸',text:'어제 server01을 이 랙으로 옮겼습니다. 케이블을 꽂았고 불빛도 들어왔는데 통신이 안 됩니다. 확인해 주세요.',sheet:[['시리얼 번호','SRV-5H3L81'],['서버 IP','10.20.12.47'],['게이트웨이','10.20.12.1'],['작업 지시서','eth0 → 스위치 tor-12의 <b>17번</b> 포트']]},
 note:'지금 터미널은 원격 관리 콘솔(BMC)로 들어온 화면입니다.',mem:256,view:VIEW.sw,
 hw:()=>({power:true,sn:'SRV-5H3L81',sw:{15:'web-03',16:'web-04',18:'me',19:'db-01',20:'db-02'},dimm:{},bays:[],ports:[]}),
 setup:h=>[DISKS(1),NET,DMI(h.sn,four),SENS(44,1),SMART('default'),SERIALS,LLDP(18,230),`ip netns exec tor ip addr del 10.20.12.1/24 dev sw0; printf '\\tNo module\\n' > /run/lab/none`].join('\n'),
 steps:[
 {id:'ping',type:'cmd',t:'게이트웨이까지 닿는지 확인하세요',why:'“통신이 안 된다”를 가장 가까운 곳부터 확인합니다.',
  hint:['게이트웨이 주소로 신호를 세 번 보내세요.','ping -c 3 10.20.12.1'],cmd:'ping -c 3 10.20.12.1',parts:[['ping -c 3','신호를 세 번 보낸다'],['10.20.12.1','게이트웨이']],ok:c=>/ping/.test(c.cmd)&&has(c,/100% packet loss/),
  read:[[/\d+ packets transmitted.*/,'손실 100%입니다. 닿지 않습니다.'],[/From 10\.20\.12\.47.*Unreachable/,'같은 망에서 게이트웨이를 불렀는데(ARP) 아무도 대답하지 않았습니다.']],end:'닿지 않습니다. 선 문제일까요, 설정 문제일까요?'},
 {id:'ipa',type:'cmd',t:'선과 주소가 정상인지 확인하세요',why:'선이 끊긴 서버라면 NO-CARRIER가 나옵니다(“서버가 네트워크에서 사라졌습니다” 실습). 이번에도 그럴까요?',
  know:{t:'링크가 있다는 것과 맞게 꽂혔다는 것',b:'<b>LOWER_UP</b>은 선 저편에 <b>누군가</b> 있다는 뜻입니다. 전화기에서 “뚜-” 소리가 나는 것과 같습니다.<br><br>하지만 그 소리만으로는 <b>어디에 연결됐는지</b> 알 수 없습니다. 옆집 전화선에 꽂아도 소리는 납니다.'},
  hint:['주소와 포트 상태를 한꺼번에 보는 명령입니다.','ip a'],cmd:'ip a',parts:[['ip a','네트워크 포트의 상태와 주소를 본다']],ok:c=>/\bip\b/.test(c.cmd)&&has(c,/eth0\S*: <[^>]*LOWER_UP/),
  read:[[/eth0\S*: <[^>]*>/,'이번에는 NO-CARRIER가 없고 <b>LOWER_UP</b>이 있습니다. 선은 살아 있습니다.'],[/inet 10\.20\.12\.47\/24/,'IP 주소도 티켓과 같습니다.']],
  q:{t:'선도 살아 있고 주소도 맞습니다. 그런데 게이트웨이를 못 찾습니다. 무엇을 의심할까요?',o:[['선이 엉뚱한 곳에 꽂혀, 게이트웨이가 없는 다른 망에 들어가 있다',1,'맞습니다. 어제 서버를 <b>옮겼다</b>는 티켓의 내용과도 맞습니다. 최근에 바뀐 것이 가장 유력한 용의자입니다.'],['케이블이 끊어졌다',0,'끊어졌다면 LOWER_UP이 나오지 않습니다.'],['IP 주소가 틀렸다',0,'티켓에 적힌 주소와 같습니다. 바꾸면 문제가 하나 더 늘어납니다.']]},
  end:'선이 <b>어디로 갔는지</b> 알아야 합니다. 케이블 수십 개를 손으로 따라가야 할까요?'},
 {id:'lldp',type:'cmd',t:'이 선이 스위치의 몇 번 포트에 꽂혀 있는지 알아내세요',why:'랙 뒤의 케이블은 다발로 묶여 있습니다. 눈으로 따라가면 오래 걸리고 틀리기 쉽습니다. <b>스위치에게 직접 물어보면</b> 됩니다.',
  know:{t:'LLDP: 이웃끼리 하는 자기소개',b:'네트워크 장비는 30초쯤마다 선 저편으로 <b>“저는 tor-12이고, 여기는 18번 포트입니다”</b>라고 자기소개를 보냅니다. 이 약속이 <b>LLDP</b>입니다.<br><br><code>lldpctl</code>은 서버가 들은 자기소개를 보여 줍니다.<br>· <b>SysName</b> = 스위치 이름<br>· <b>PortID</b> = 꽂힌 포트 번호<br>· <b>VLAN</b> = 그 포트가 속한 망<br><br><b>VLAN</b>은 스위치 하나를 칸막이로 나눠 여러 망처럼 쓰는 것입니다. 칸막이가 다르면 같은 스위치에 꽂혀도 서로 못 만납니다.'},
  hint:['이웃(neighbor)의 자기소개를 보는 도구입니다. LLDP로 시작합니다.','sudo lldpctl'],cmd:'sudo lldpctl',parts:[['sudo lldpctl','LLDP로 들은 이웃 장비의 정보를 본다']],ok:c=>/lldp|tcpdump/.test(c.cmd)&&has(c,/Ethernet1\/18/),
  read:[[/SysName:.*/,'연결된 스위치는 tor-12입니다. 지시서와 같습니다.'],[/PortID:.*/,'그런데 <b>18번 포트</b>입니다.'],[/VLAN:.*/,'이 포트는 230번 망입니다.']],
  q:{t:'작업 지시서와 비교하면?',o:[['17번에 꽂아야 할 것을 바로 옆 18번에 꽂았다',1,'맞습니다. 스위치는 맞고 포트가 한 칸 어긋났습니다. 18번은 다른 망(VLAN 230)이라 우리 게이트웨이가 없습니다.'],['스위치가 틀렸다',0,'SysName이 tor-12로 지시서와 같습니다. 포트 번호를 보세요.'],['지시서와 같으니 스위치 설정이 잘못됐다',0,'지시서는 17번, 실제는 18번입니다. 다릅니다.']]},
  end:'한 칸 잘못 꽂혀 있었습니다. 스위치 앞으로 갑니다.'},
 {id:'move',type:'act',t:'선을 올바른 포트로 옮기세요',why:'스위치에는 다른 서버들의 선도 꽂혀 있습니다. 하나라도 잘못 건드리면 <b>멀쩡한 서버가 끊깁니다.</b>',
  know:{t:'옮기기 전에 확인할 두 가지',b:'① <b>갈 자리가 비어 있는가.</b> 다른 선이 있다면 뽑지 않고 먼저 확인합니다.<br>② <b>뽑을 선이 정말 내 서버의 것인가.</b> 라벨을 읽습니다.<br><br>포트 설정(VLAN)을 바꿔서 18번에서 되게 할 수도 있습니다. 하지만 그러면 실제와 지시서가 달라져 다음 사람이 헷갈립니다. <b>실물을 문서에 맞추는 것</b>이 먼저입니다.'},
  hint:['지시서에 적힌 포트를 누르세요.','17번을 누르고 “server01의 선을 여기로 옮기기”를 고르세요.'],todo:'그림에서 옮길 자리를 누르세요.',end:'17번으로 옮겼습니다. 불빛은 아까도 들어왔으니, 불빛만 보고 끝내지 않습니다.'},
 {id:'v1',type:'cmd',fresh:1,t:'이번에는 맞는 포트인지 확인하세요',why:'눈으로는 17번처럼 보여도 한 칸씩 밀려 있을 수 있습니다. 스위치에게 다시 물어봅니다.',
  hint:['포트 번호를 알려 준 명령을 다시 치세요. 자기소개는 30초쯤마다 오기 때문에 실제로는 조금 기다려야 합니다.'],cmd:'sudo lldpctl',parts:[['sudo lldpctl','이웃 정보를 다시 본다']],ok:c=>/lldp/.test(c.cmd)&&has(c,/Ethernet1\/17/),
  read:[[/PortID:.*/,'<b>17번</b>입니다. 지시서와 같습니다.'],[/VLAN:.*/,'망도 120번으로 바뀌었습니다.']],end:'올바른 자리입니다. 이제 통신이 되는지 봅니다.'},
 {id:'v2',type:'cmd',fresh:1,t:'게이트웨이까지 통신되는지 확인하세요',why:'처음 실패한 시험을 다시 합니다.',hint:['맨 처음 친 명령입니다.'],cmd:'ping -c 3 10.20.12.1',parts:[['ping -c 3 10.20.12.1','게이트웨이에 다시 신호를 보낸다']],ok:c=>/ping/.test(c.cmd)&&has(c,/ 0% packet loss/),
  read:[[/\d+ packets transmitted.*/,'손실 0%입니다.']],
  q:{t:'설치팀에 무엇을 알려 주면 좋을까요?',o:[['18번에 꽂혀 있던 것을 지시서대로 17번으로 옮겼다는 사실과, 같은 날 옮긴 다른 서버도 lldpctl로 확인해 보자는 제안',1,'맞습니다. 한 칸 밀리는 실수는 <b>다른 서버에서도</b> 생겼을 수 있습니다. 하나를 고치면서 같은 문제를 막습니다.'],['누가 잘못 꽂았는지 찾아 달라는 요청',0,'사람을 찾는 것보다 같은 실수가 또 있는지 찾는 것이 먼저입니다.'],['해결됐다는 말만',0,'무엇이 문제였는지 모르면 같은 실수가 반복됩니다.']]},end:'선 하나를 옮겨 해결했습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;if(p==='power')return x.say('bad','선 문제는 서버를 끄지 않고 고칠 수 있습니다.');
  if(p.startsWith('sw:')){const n=+p.slice(3),c=h.sw[n];
   if(c&&c!=='me')return x.say('bad',`${n}번에는 ${c}의 선이 꽂혀 있습니다. 지금 서비스 중인 서버일 수 있으니 건드리지 않습니다.`);
   if(s!=='move')return notyet(x,'move');if(c==='me')return x.say('info','지금 server01의 선이 꽂힌 자리입니다. 옮겨 갈 자리를 누르세요.');
   return x.run(`${LLDP(17,120)}\nip netns exec tor ip link set sw0 down; sleep 0.2; ip netns exec tor ip addr add 10.20.12.1/24 dev sw0; ip netns exec tor ip link set sw0 up; sleep 0.5`).then(()=>{delete h.sw[18];h.sw[17]='me';x.draw();x.done()})}},
 menu:(p,x)=>p==='sw:17'&&x.step?.id==='move'?[['move','server01의 선을 여기로 옮기기']]:null,label:(s,x)=>`tor-12 / ${s.slice(3)}번 포트<br>${{me:'server01'}[x.hw.sw[+s.slice(3)]]||x.hw.sw[+s.slice(3)]||'비어 있음'}`,
 say30:'ip a로 링크와 주소를 봅니다. 링크도 살아 있고 주소도 맞는데 게이트웨이가 안 닿으면, 선이 엉뚱한 포트에 꽂혔을 수 있습니다. lldpctl로 연결된 스위치 이름과 포트 번호를 확인해 작업 지시서와 비교합니다. 다르면 갈 자리가 비었는지, 뽑을 선이 맞는지 확인하고 옮긴 뒤, lldpctl과 ping으로 다시 확인합니다.',
 ask:'링크 불빛은 들어오는데 통신이 안 됩니다. 무엇을 의심하시겠어요?',
 en:'If the link is up and the IP is correct but I can’t reach the gateway, the cable may be in the wrong port. I use lldpctl to see the switch name and port number, and compare them with the work order. If it’s wrong, I check that the correct port is empty, move the cable, and confirm it with lldpctl and ping.',
 follow:[['lldpctl에 아무것도 안 나오면요?','서버에 LLDP 프로그램이 없거나, 스위치에서 꺼 둔 경우입니다. tcpdump로 자기소개 신호를 직접 기다려 보거나, 스위치 쪽에서 서버의 MAC 주소가 어느 포트에 있는지 찾아 달라고 요청합니다.'],['VLAN은 왜 쓰나요?','스위치 하나를 여러 망으로 나누기 위해서입니다. 불필요한 방송 신호를 줄이고, 서로 섞이면 안 되는 서버를 나눕니다.']],
 real:'ping과 ip a는 진짜이고 lldpctl과 스위치 그림은 모의입니다. 실제로는 스위치 포트의 VLAN을 바꾸는 일은 네트워크팀이 맡는 경우가 많습니다.'},

// =====================================================================
{id:'loss',cli:'③ 네트워크',name:'네트워크가 가끔씩 끊깁니다',tag:'가끔 생기는 문제',cmds:'ping, mtr, ethtool -S',book:['cli3','net'],
 ticket:{no:'T-1079',from:'서비스 담당자',sev:'높음',where:'C02 랙, 14번 칸',text:'server01이 가끔 느리고 화면이 멈춥니다. 되다 안 되다 합니다. 다른 서버는 괜찮습니다.',sheet:[['시리얼 번호','SRV-7Q2B19'],['게이트웨이','10.20.12.1'],['자주 쓰는 상대','10.30.0.5 (데이터베이스)'],['예비 부품','같은 규격의 새 케이블 1개']]},
 note:'패킷이 정말로 무작위로 사라지고 있습니다. 그래서 칠 때마다 숫자가 조금씩 다릅니다.',mem:256,view:'rear',
 hw:()=>({power:true,sn:'SRV-7Q2B19',dimm:{},bays:[],ports:[{n:'eth0',lab:'eth0',link:true},{n:'eth1',lab:'eth1',link:false,empty:true}]}),
 setup:h=>[DISKS(1),NET,WAN(22),MODULE('-9.87','0.1030',0),DMI(h.sn,four),SENS(44,1),SMART('default'),SERIALS,`echo 48213 > /run/lab/crc0; cut -d. -f1 /proc/uptime > /run/lab/crct
cat > /run/lab/stats_eth0 <<'X'
#!/bin/sh
b=$(cat /run/lab/crc0); if [ -s /run/lab/crct ]; then n=$(cut -d. -f1 /proc/uptime); b=$((b+(n-$(cat /run/lab/crct))*7)); fi
r=$(cat /sys/class/net/eth0/statistics/rx_packets); t=$(cat /sys/class/net/eth0/statistics/tx_packets)
printf 'NIC statistics:\\n     rx_packets: %s\\n     tx_packets: %s\\n     rx_errors: %s\\n     rx_crc_errors: %s\\n     rx_missed_errors: 0\\n     tx_errors: 0\\n' $((r+9120411)) $((t+8733120)) $b $b
X
chmod +x /run/lab/stats_eth0`].join('\n'),
 steps:[
 {id:'ping',type:'cmd',t:'정말 가끔 끊기는지 숫자로 확인하세요',why:'“가끔”은 세 번 시험해서는 안 보일 수 있습니다. <b>충분히 많이</b> 해 봐야 합니다.',
  know:{t:'패킷 손실(packet loss)',b:'네트워크에서는 데이터를 작은 소포로 나눠 보냅니다. 이것이 <b>패킷</b>입니다. 소포가 중간에 사라지는 비율이 <b>손실률</b>입니다.<br><br>웹이나 SSH가 쓰는 <b>TCP</b>는 사라진 소포를 다시 보냅니다. 그래서 결국 도착하지만 <b>기다리는 시간</b>이 생겨 느리고 멈춘 것처럼 느껴집니다. ping은 다시 보내지 않아서 사라진 그대로 보입니다. 데이터센터 안에서는 0%가 정상입니다.'},
  hint:['게이트웨이로 20번 보내 보세요. 간격을 줄이면 빨리 끝납니다.','ping -c 20 -i 0.2 10.20.12.1'],cmd:'ping -c 20 -i 0.2 10.20.12.1',parts:[['ping -c 20','20번 보낸다'],['-i 0.2','0.2초 간격(interval)으로'],['10.20.12.1','게이트웨이']],
  ok:c=>/ping/.test(c.cmd)&&/(\d+) packets transmitted/.test(c.out)&&+c.out.match(/(\d+) packets transmitted/)[1]>=10&&/ [1-9][\d.]*% packet loss/.test(c.out),
  near:c=>/ping/.test(c.cmd)?'횟수가 적으면 우연히 안 보일 수 있습니다. 20번쯤 보내 보세요.':'',
  read:[[/icmp_seq=\d+.*/,'icmp_seq는 순서 번호입니다. 위아래로 훑어보면 <b>중간에 빠진 번호</b>가 있습니다. 그 소포가 사라진 것입니다.'],[/\d+ packets transmitted.*/,'<b>손실이 0%가 아닙니다.</b> 신고가 사실이었습니다.']],end:'가장 가까운 게이트웨이까지도 손실이 있습니다. 더 먼 곳은 어떨까요?'},
 {id:'mtr',type:'cmd',t:'길의 어느 구간부터 손실이 시작되는지 확인하세요',why:'목적지까지는 여러 장비를 거칩니다. <b>어디서부터</b> 사라지는지 알면 볼 곳이 하나로 줄어듭니다.',
  know:{t:'mtr: 구간마다 재는 ping',b:'<code>mtr</code>은 목적지까지 거치는 장비마다 ping을 해서 표로 보여 줍니다. 한 줄이 한 구간(<b>홉</b>, hop)입니다.<br><br><b>읽는 법:</b> 손실이 처음 나타난 줄을 찾고, <b>그 뒤로도 끝까지 이어지는지</b> 봅니다.<br>· 1번부터 끝까지 손실 → 첫 구간 문제<br>· 중간 한 줄만 손실이고 마지막은 0% → 그 장비가 대답을 게을리할 뿐, 문제가 아닌 경우가 많습니다.'},
  hint:['목적지는 티켓의 데이터베이스 주소입니다. 보고서(report) 모양으로 20번 재게 하세요.','sudo mtr -r -n -c 20 10.30.0.5. 25초쯤 걸립니다.'],cmd:'sudo mtr -r -n -c 20 10.30.0.5',parts:[['sudo mtr','구간마다 손실을 잰다'],['-r','끝나면 보고서(report)로 보여 준다'],['-n','이름 대신 IP 숫자(number)로'],['-c 20','20번(count)'],['10.30.0.5','목적지']],
  ok:c=>/mtr|traceroute/.test(c.cmd)&&has(c,/10\.20\.12\.1\s+[1-9][\d.]*%/),near:c=>/mtr/.test(c.cmd)&&/10\.20\.12\.1\s+0\.0%/.test(c.out)?'이번에는 우연히 첫 구간의 손실이 0%로 나왔습니다. 횟수를 늘려 다시 재 보세요.':/traceroute/.test(c.cmd)?'길은 보이지만 손실률은 안 나옵니다. mtr을 써 보세요.':'',
  read:[[/HOST:.*/,'Loss%가 손실률입니다.'],[/1\.\|--.*/,'<b>첫 구간(우리 게이트웨이)부터</b> 손실이 있습니다.'],[/3\.\|--.*/,'마지막 목적지까지 비슷하게 이어집니다. 숫자가 조금씩 다른 것은 우연입니다.']],
  q:{t:'어디를 먼저 봐야 할까요?',o:[['첫 구간. 서버와 바로 위 스위치 사이의 포트와 케이블',1,'맞습니다. 첫 구간에서 이미 사라지니 뒤의 구간도 모두 영향을 받습니다. <b>다른 서버는 괜찮다</b>는 티켓의 말과도 맞습니다.'],['마지막 구간. 데이터베이스 서버',0,'마지막에도 손실이 있지만, 앞에서 이미 사라진 것이 이어진 결과입니다. 처음 나타난 곳을 봅니다.'],['세 구간 모두 고장',0,'세 곳이 한꺼번에 고장 날 가능성은 작습니다. 원인 하나로 모두 설명되는 쪽을 먼저 생각합니다.']]},
  end:'서버와 스위치 사이로 좁혔습니다. 이 구간의 선이 데이터를 망가뜨리고 있는지 봅니다.'},
 {id:'crc',type:'cmd',t:'네트워크 포트에 쌓인 오류 수를 확인하세요',why:'링크는 켜져 있습니다. 끊어진 것은 아닌데 데이터가 사라집니다. <b>도착했지만 망가져서 버려진</b> 것일 수 있습니다.',
  know:{t:'CRC 오류: 상자가 찌그러져 도착함',b:'보내는 쪽은 소포마다 검산 숫자를 적어 보냅니다. 받는 쪽은 다시 계산해서 다르면 <b>망가진 것으로 보고 버립니다.</b> 이것이 <b>CRC 오류</b>입니다.<br><br>CRC 오류가 늘어난다면 대부분 <b>물리적인 문제</b>입니다. 케이블, 커넥터, 광모듈, 포트 가운데 하나입니다. 설정을 바꿔서는 고쳐지지 않습니다.'},
  hint:['ethtool에 통계(Statistics)를 보는 대문자 옵션이 있습니다.','ethtool -S eth0'],cmd:'ethtool -S eth0',parts:[['ethtool','포트의 물리 상태'],['-S','쌓인 통계(Statistics). 대문자'],['eth0','확인할 포트']],
  ok:c=>/ethtool/.test(c.cmd)&&has(c,/rx_crc_errors: \d+/),read:[[/rx_crc_errors: .*/,'망가져서 버린 소포가 <b>수만 개</b>입니다. rx는 받는(receive) 쪽입니다.'],[/tx_errors: .*/,'보내는 쪽은 오류가 없습니다.']],end:'오류가 많습니다. 그런데 이 숫자는 <b>예전부터 쌓인 것</b>일 수도 있습니다. 지금도 늘고 있을까요?'},
 {id:'crc2',type:'cmd',fresh:1,t:'오류가 지금도 늘고 있는지 확인하세요',why:'이 숫자는 자동차의 주행거리와 같아서 <b>줄어들지 않습니다.</b> 작년에 생긴 오류일 수도 있습니다. 중요한 것은 크기가 아니라 <b>늘어나는지</b>입니다.',
  hint:['방금 친 명령을 몇 초 뒤에 다시 치고, 앞의 숫자와 비교하세요.','ethtool -S eth0 | grep crc'],cmd:'ethtool -S eth0 | grep crc',parts:[['ethtool -S eth0','쌓인 통계를 다시 본다'],['| grep crc','crc가 든 줄만']],
  ok:c=>{const n=+(c.out.match(/rx_crc_errors: (\d+)/)||[])[1],o=X.hist.slice(0,-1).map(h=>+(h.out.match(/rx_crc_errors: (\d+)/)||[])[1]).filter(Boolean);return n&&o.length&&n>o.at(-1)},near:c=>/ethtool/.test(c.cmd)?'숫자가 아직 그대로입니다. 몇 초 뒤에 한 번 더 쳐 보세요.':'',
  read:[[/rx_crc_errors: .*/,'조금 전보다 <b>늘었습니다.</b> 지금도 계속 망가지고 있다는 뜻입니다.']],
  q:{t:'지금까지의 근거로 가장 알맞은 결론은?',o:[['서버와 스위치 사이의 물리 연결이 불량이다. 가장 쉬운 것부터 확인한다',1,'맞습니다. 손실이 첫 구간에서 시작되고, CRC 오류가 지금도 늘고 있습니다.'],['데이터베이스가 느리다',0,'데이터베이스가 느린 것이라면 게이트웨이까지의 ping은 깨끗해야 합니다.'],['방화벽이 가끔 막는다',0,'방화벽은 CRC 오류를 만들지 않습니다. CRC는 신호가 망가졌다는 뜻입니다.']]},end:'현장으로 갑니다. 무엇부터 해 볼까요?'},
 {id:'r1',type:'act',t:'가장 쉬운 조치부터 해 보세요',why:'원인은 커넥터, 케이블, 광모듈, 포트 중 하나입니다. <b>돈이 안 들고 빠른 것부터</b> 합니다.',
  know:{t:'서비스 중인 선을 뽑기 전에',b:'이 서버는 느릴 뿐 <b>아직 일하고 있습니다.</b> 선을 뽑으면 그 순간 완전히 끊깁니다.<br><br>그래서 먼저 ① 네트워크 선이 두 개로 이중화되어 있는지, ② 담당자가 짧은 끊김을 승인했는지 확인합니다. 이 티켓에서는 담당자가 “지금부터 10분은 괜찮다”고 답한 상태로 하겠습니다.'},
  hint:['부품을 바꾸지 않고 할 수 있는 일이 있습니다.','eth0을 누르고 “뺐다가 닦고 다시 꽂기”를 고르세요.'],todo:'서버 그림에서 포트를 누르고 할 일을 고르세요. 담당자의 승인은 받았습니다.',end:'다시 꽂았습니다. 나아졌을까요? 느낌이 아니라 숫자로 봅니다.'},
 {id:'c1',type:'cmd',fresh:1,t:'나아졌는지 확인하세요',why:'조치 하나에 확인 하나입니다. 확인하지 않고 다음 조치를 하면 <b>무엇이 효과가 있었는지</b> 모르게 됩니다.',
  hint:['처음에 쓴 20번 ping을 다시 해 보세요.'],cmd:'ping -c 20 -i 0.2 10.20.12.1',parts:[['ping -c 20 -i 0.2 10.20.12.1','손실이 있는지 다시 잰다']],ok:c=>/ping/.test(c.cmd)&&/ [1-9][\d.]*% packet loss/.test(c.out)||(/ethtool/.test(c.cmd)&&/rx_crc/.test(c.out)),
  read:[[/\d+ packets transmitted.*/,'<b>아직 손실이 있습니다.</b> 다시 꽂는 것으로는 해결되지 않았습니다.'],[/rx_crc_errors: .*/,'오류가 계속 늘고 있습니다.']],
  q:{t:'다시 꽂았는데도 그대로입니다. 이것은 실패일까요?',o:[['아니다. 커넥터가 원인이 아니라는 것을 알아낸 것이다',1,'맞습니다. 용의자 하나를 지웠습니다. <b>안 된 시험도 정보</b>입니다. 티켓에도 적어 두면 다음 사람이 되풀이하지 않습니다.'],['그렇다. 처음부터 케이블을 바꿨어야 했다',0,'결과를 알고 나서 하는 말입니다. 같은 증상의 상당수는 닦고 다시 꽂으면 해결됩니다.']]},end:'용의자가 하나 줄었습니다. 다음으로 쉬운 것을 합니다.'},
 {id:'r2',type:'act',t:'다음 조치를 하세요',why:'예비 부품으로 받은 것이 있습니다. 한 번에 <b>하나만</b> 바꿉니다.',hint:['티켓의 예비 부품을 보세요.','eth0을 누르고 “새 케이블로 교체”를 고르세요.'],todo:'포트를 누르고 다음 조치를 고르세요.',end:'새 케이블로 바꿨습니다. 똑같은 방법으로 다시 잽니다.'},
 {id:'c2',type:'cmd',fresh:1,t:'손실이 사라졌는지 확인하세요',why:'앞의 시험과 <b>똑같은 조건</b>으로 재야 비교할 수 있습니다.',hint:['20번 ping을 다시 합니다. 오류 수도 더 늘지 않는지 보세요.'],cmd:'ping -c 20 -i 0.2 10.20.12.1',parts:[['ping -c 20 -i 0.2 10.20.12.1','같은 조건으로 다시 잰다']],
  ok:c=>/ping/.test(c.cmd)&&/ 0% packet loss/.test(c.out)&&+c.out.match(/(\d+) packets transmitted/)[1]>=10,near:c=>/ping/.test(c.cmd)?'가끔 생기는 문제였으니 20번쯤 넉넉히 재 보세요.':'',
  read:[[/\d+ packets transmitted.*/,'<b>손실 0%</b>입니다. 앞에서는 같은 시험에서 여러 개가 사라졌습니다.']],
  q:{t:'ethtool -S를 다시 보니 rx_crc_errors가 여전히 수만입니다. 문제가 남은 걸까요?',o:[['아니다. 쌓인 숫자는 줄지 않는다. 더 늘지 않으면 해결된 것이다',1,'맞습니다. 직접 두 번 쳐서 숫자가 멈췄는지 확인해 보세요. 티켓에는 <b>지금 숫자를 적어</b> 두면 나중에 다시 늘었는지 알 수 있습니다.'],['그렇다. 0이 되어야 고친 것이다',0,'이 숫자는 주행거리처럼 계속 쌓이기만 합니다. 서버를 다시 켜거나 드라이버를 다시 읽을 때 0으로 돌아갑니다.']]},end:'원인은 케이블이었습니다. 가끔 생기는 문제를 숫자로 잡아냈습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;if(p==='power')return x.say('bad','서버를 다시 켜도 상한 케이블은 낫지 않습니다. 그리고 쌓인 오류 수가 0이 되어 근거가 사라집니다.');
  if(p.startsWith('port:')){if(p!=='port:0')return x.say('bad','비어 있는 포트입니다.');
   if(s==='r1'){if(a==='reseat')return x.done();return x.say('bad',{cable:'새 케이블이 있으니 바꿔도 됩니다. 하지만 먼저 닦고 다시 꽂아 보면 부품을 쓰지 않고 끝날 수도 있습니다.',sfp:'광모듈이 원인일 수도 있습니다. 하지만 부품을 쓰기 전에, 돈이 안 드는 방법부터 해 봅니다.',nic:'네트워크 카드를 바꾸려면 서버를 꺼야 합니다. 가장 나중에 할 일입니다.'}[a])}
   if(s==='r2'){if(a==='cable')return x.run(`ip netns exec tor tc qdisc del dev sw0 root; ${MODULE('-2.55','0.5559',0)}
 /run/lab/stats_eth0 | sed -n 's/.*rx_crc_errors: //p' > /run/lab/crc1; cp /run/lab/crc1 /run/lab/crc0; : > /run/lab/crct`).then(()=>x.done());return x.say('bad',a==='reseat'?'방금 해 봤고 효과가 없었습니다. 같은 시험을 되풀이하면 시간만 갑니다.':'아직 더 쉬운 방법이 남아 있습니다. 예비 케이블을 받았습니다.')}
   return notyet(x,x.idx<x.at('r1')?'r1':'r2')}},
 menu:(p,x)=>p==='port:0'&&['r1','r2'].includes(x.step?.id)?[['reseat','뺐다가 닦고 다시 꽂기'],['cable','새 케이블로 교체'],['sfp','광모듈 교체'],['nic','네트워크 카드 교체']]:null,
 say30:'가끔 생기는 문제라서 ping을 20번 이상 보내 손실률을 숫자로 확인합니다. mtr로 어느 구간부터 손실이 시작되는지 봅니다. 첫 구간이면 서버와 스위치 사이를 의심하고, ethtool -S로 CRC 오류가 지금도 늘고 있는지 봅니다. 늘고 있으면 물리 문제라서 다시 꽂기, 케이블, 광모듈, 포트 순서로 하나씩 바꾸고, 바꿀 때마다 같은 시험으로 확인합니다.',
 ask:'네트워크가 간헐적으로 끊깁니다. 원인을 어떻게 찾으시겠어요?',
 en:'Because it’s intermittent, I send at least 20 pings and check the packet loss. Then I use mtr to see where the loss starts. If it starts at the first hop, I check the port errors with ethtool -S. If the CRC errors keep increasing, it’s a physical problem, so I reseat the connector, then replace the cable, and test again after each change.',
 follow:[['mtr에서 중간 한 줄만 손실이 크고 마지막은 0%면요?','대부분 문제가 아닙니다. 중간 장비가 자기에게 온 ping에는 천천히 대답하지만, 지나가는 데이터는 잘 전달하는 경우입니다. <b>마지막 줄</b>을 봅니다.'],['광케이블이라면 빛의 세기도 볼 수 있나요?','볼 수 있습니다. <code>sudo ethtool -m eth0</code>에서 들어오는 빛(Rx)을 봅니다. 이 서버는 케이블을 바꾸기 전에 -9.87dBm으로 어둡다가, 바꾼 뒤 -2.55dBm으로 밝아집니다. 링크는 켜져 있어도 빛이 약하면 데이터가 깨질 수 있습니다.'],['케이블을 바꿔도 그대로면요?','광모듈, 스위치 포트, 서버의 네트워크 카드 순서로 하나씩 바꿔 봅니다. 정상인 옆 포트로 잠깐 옮겨 보면 어느 쪽 문제인지 빨리 나눌 수 있습니다.']],
 real:'ping과 mtr의 손실은 진짜로 일어난 것이고, ethtool -S의 오류 수는 모의입니다. 실제 네트워크 카드는 항목 이름이 제조사마다 조금씩 다릅니다.'},

// =====================================================================
{id:'ssh',cli:'③ 네트워크',name:'SSH 접속이 거절됩니다',tag:'자주 나오는 질문',cmds:'ss -tulnp, systemctl, ssh',book:['cli3','sshfail'],
 ticket:{no:'T-1084',from:'서비스 담당자',sev:'높음',where:'C05 랙, 20번 칸',text:'새벽 점검으로 server01을 다시 켠 뒤부터 SSH 접속이 안 됩니다. 웹 서비스는 됩니다. “ssh: connect to host 10.20.12.47 port 22: Connection refused”라고 나옵니다. SSH를 다시 쓸 수 있게 해 주세요.',sheet:[['시리얼 번호','SRV-0E5X72'],['서버 IP','10.20.12.47'],['작업 승인','SSH 서비스를 켜는 것까지 승인됨']]},
 note:'지금 터미널은 원격 관리 콘솔(BMC)로 들어온 화면입니다. SSH 프로그램은 진짜로 켜고 끕니다.',mem:256,view:null,
 hw:()=>({power:true,sn:'SRV-0E5X72',dimm:{},bays:[],ports:[]}),
 setup:h=>[DISKS(1),NET,DMI(h.sn,four),SENS(44,1),SMART('default'),SERIALS,NGINX,`mkdir -p /run/sshd /home/dco/.ssh; ssh-keygen -q -t ed25519 -N '' -f /etc/ssh/ssh_host_ed25519_key; ssh-keygen -q -t ed25519 -N '' -f /home/dco/.ssh/id_ed25519; cp /home/dco/.ssh/id_ed25519.pub /home/dco/.ssh/authorized_keys; chown -R dco:dco /home/dco/.ssh; chmod 700 /home/dco/.ssh; chmod 600 /home/dco/.ssh/id_ed25519 /home/dco/.ssh/authorized_keys; sed -i 's/^dco:!:/dco:*:/' /etc/shadow
echo "sshd /usr/sbin/sshd" > /run/lab/svc/ssh.def; echo "OpenBSD Secure Shell server" > /run/lab/svc/ssh.desc; echo no > /run/lab/svc/ssh.en`].join('\n'),
 steps:[
 {id:'msg',type:'act',book:['ssherr','sshfail'],t:'오류 문구에서 단서를 찾으세요',why:'명령을 치기 전에 <b>오류 문구부터 읽습니다.</b> SSH 문제는 문구만 읽어도 절반이 풀립니다.',
  know:{t:'세 가지 문구, 세 가지 뜻',b:'가게를 찾아가는 상황으로 생각하면 쉽습니다.<br>· <b>timed out</b> = 도착하지 못했거나 아무 대답이 없음 → 전원, 네트워크, 조용히 버리는 방화벽<br>· <b>refused</b> = “그 문은 닫혀 있습니다”라고 <b>바로 대답</b>이 옴 → 대부분 SSH 프로그램이나 포트. 드물게 거절한다고 답하는 방화벽<br>· <b>denied</b> = 문은 열렸는데 출입증이 안 맞음 → 계정, 키'},
  hint:['티켓의 마지막 단어는 refused입니다.','대답이 왔다는 것은 서버까지는 갔다는 뜻입니다.'],todo:'어디부터 봐야 할까요?',
  choices:[['net','서버까지 가는 길. 케이블과 라우터'],['svc','서버까지는 닿았으니, 22번 문을 지키는 SSH 프로그램'],['key','내 계정과 키']],end:'서버는 살아 있고 웹도 됩니다. 22번 문을 지키는 프로그램을 의심합니다.'},
 {id:'ss',type:'cmd',t:'어떤 문(포트)이 열려 있는지 확인하세요',why:'“SSH가 안 된다”를 <b>“22번 문을 지키는 프로그램이 있는가”</b>로 바꿔 물으면 명령 하나로 답이 나옵니다.',
  know:{t:'포트와 LISTEN',b:'서버를 건물이라고 하면 <b>포트</b>는 문 번호입니다. 22번은 SSH, 80번은 웹(HTTP), 443번은 암호화된 웹(HTTPS)의 문입니다.<br><br>프로그램이 문 앞에서 손님을 기다리는 상태를 <b>LISTEN</b>이라고 합니다. 기다리는 프로그램이 없는 문을 두드리면 서버가 바로 “닫혔습니다”라고 답합니다. 그것이 refused입니다.<br><br><code>ss</code>로 열린 문을 봅니다. 예전에는 <code>netstat</code>을 썼습니다.'},
  hint:['소켓(socket) 상태를 보는 두 글자 명령에, 기다리는 것(-l)과 프로그램 이름(-p)을 보는 옵션을 붙입니다.','sudo ss -tulnp'],cmd:'sudo ss -tulnp',parts:[['sudo ss','열린 문과 연결을 본다'],['-t -u','TCP와 UDP'],['-l','기다리는(listen) 것만'],['-n','이름 대신 숫자(number)로'],['-p','어떤 프로그램(process)인지']],
  ok:c=>/\bss\b|netstat/.test(c.cmd)&&has(c,/:80\b/)&&!/:22\b/.test(c.out),near:c=>/\bss\b/.test(c.cmd)&&!/-\w*l/.test(c.cmd)?'기다리는 문을 보려면 -l이 필요합니다. 없으면 이미 연결된 것만 나옵니다.':'',
  read:[[/tcp\s+LISTEN.*:80.*/,'80번 문은 nginx가 지키고 있습니다. <b>웹이 되는 이유</b>입니다.'],[/Local Address:Port/,'이 칸의 쌍점 뒤가 문 번호입니다. 아무리 찾아도 <b>:22가 없습니다.</b>']],
  q:{t:':22가 목록에 없다는 것은 무슨 뜻인가요?',o:[['22번 문에서 기다리는 프로그램이 없다. 그래서 refused가 나왔다',1,'맞습니다. 티켓의 오류 문구와 정확히 이어집니다.'],['방화벽이 22번을 막고 있다',0,'방화벽이 막아도 프로그램은 LISTEN으로 보입니다. 여기에는 프로그램 자체가 없습니다.'],['SSH가 다른 서버로 옮겨졌다',0,'알 수 없습니다. 지금 말할 수 있는 것은 이 서버에서 기다리는 프로그램이 없다는 것뿐입니다.']]},end:'SSH 프로그램이 돌고 있지 않습니다. 왜일까요?'},
 {id:'st',type:'cmd',book:['service','cli3'],t:'SSH 서비스의 상태를 확인하세요',why:'고장 나서 죽은 것인지, 처음부터 안 켜진 것인지에 따라 할 일이 다릅니다. <b>켜기 전에 이유를 봅니다.</b>',
  know:{t:'서비스와 systemctl',b:'뒤에서 계속 일하는 프로그램을 <b>서비스</b>라고 합니다. <code>systemctl</code>로 관리합니다.<br><br>상태에서 볼 곳은 두 줄입니다.<br>· <b>Active</b> = 지금 일하고 있나 (오늘 출근했나)<br>· <b>Loaded</b> 줄의 enabled / disabled = 켤 때마다 자동으로 시작하나 (<b>근무표에 있나</b>)'},
  hint:['서비스의 상태(status)를 물어보세요. 서비스 이름은 ssh입니다.','systemctl status ssh. 우분투는 ssh, Red Hat과 Amazon Linux는 sshd입니다.'],cmd:'systemctl status ssh',parts:[['systemctl','서비스를 관리한다'],['status','상태를 본다'],['ssh','서비스 이름']],
  ok:c=>/systemctl/.test(c.cmd)&&has(c,/inactive \(dead\)/),
  read:[[/Active:.*/,'<b>inactive (dead)</b>: 지금 돌고 있지 않습니다. 오류로 죽었다면 failed라고 나옵니다.'],[/Loaded:.*/,'<b>disabled</b>: 켤 때 자동으로 시작하지 않게 되어 있습니다.']],
  q:{t:'새벽에 다시 켠 뒤부터 안 된 이유는?',o:[['누군가 손으로 켜 두고 자동 시작은 설정하지 않아서, 다시 켜자 안 켜졌다',1,'맞습니다. 그동안은 켜져 있어서 아무도 몰랐습니다. <b>다시 켜 봐야 드러나는 문제</b>입니다.'],['새벽 점검 때 SSH 프로그램이 지워졌다',0,'Loaded가 나왔으니 설치되어 있습니다. 지워졌다면 could not be found라고 나옵니다. 다만 Red Hat이나 Amazon Linux는 이름이 sshd라서, 이름을 잘못 적어도 같은 말이 나옵니다.'],['설정 파일이 틀려서 죽었다',0,'그랬다면 failed와 오류 기록이 나옵니다. 여기서는 시작한 적이 없습니다.']]},end:'이유를 알았습니다. 두 가지를 해야 합니다. 먼저 지금 켭니다.'},
 {id:'go',type:'cmd',book:['service','cli3'],t:'SSH 서비스를 지금 켜세요',why:'담당자가 기다리고 있습니다. 승인도 받았습니다.',hint:['서비스를 시작(start)합니다. 관리자 권한이 필요합니다.','sudo systemctl start ssh'],cmd:'sudo systemctl start ssh',parts:[['sudo systemctl','관리자 권한으로 서비스를 관리한다'],['start ssh','지금 켠다']],
  ok:c=>/systemctl\s+(start|restart|enable --now)\s+sshd?/.test(c.cmd)&&c.code===0&&!/Failed/.test(c.out),near:c=>/Interactive authentication/.test(c.out)?'서비스를 켜고 끄는 것은 관리자만 할 수 있습니다. sudo를 붙이세요.':'',read:[],quiet:'아무 말이 없으면 성공입니다. <code>systemctl status ssh</code>로 active를 볼 수 있습니다.',end:'켜졌습니다. 그런데 여기서 끝내면 <b>다음 점검 때 똑같은 일</b>이 생깁니다.'},
 {id:'en',type:'cmd',book:['service','cli3'],t:'다시 켜도 자동으로 시작하게 만드세요',why:'오늘 출근만 시켰고 근무표에는 아직 없습니다. 이번 장애의 <b>진짜 원인</b>을 고칩니다.',
  hint:['자동 시작을 켜는(enable) 명령입니다.','sudo systemctl enable ssh'],cmd:'sudo systemctl enable ssh',parts:[['enable','켤 때마다 자동으로 시작하게 등록한다'],['ssh','서비스 이름']],ok:c=>/systemctl\s+enable/.test(c.cmd)&&c.code===0&&!/Failed/.test(c.out),
  read:[[/Created symlink.*/,'부팅할 때 시작하는 목록에 <b>연결을 하나 만들었다</b>는 뜻입니다. 이제 근무표에 올랐습니다.']],quiet:'이미 등록되어 있으면 아무 말이 없습니다.',
  q:{t:'start와 enable의 차이로 맞는 것은?',o:[['start는 지금 켜는 것, enable은 다음에 켤 때부터 자동으로 시작하게 하는 것',1,'맞습니다. 서로 다른 일이라 둘 다 필요합니다. 한 번에 하려면 enable --now를 씁니다.'],['enable을 하면 지금도 켜진다',0,'enable만 하면 지금은 꺼진 채로 있습니다. 다음 부팅부터 적용됩니다.'],['start를 하면 다음에도 자동으로 켜진다',0,'바로 그 착각 때문에 이번 장애가 생겼습니다.']]},end:'오늘과 다음을 모두 고쳤습니다. 이제 정말 되는지 봅니다.'},
 {id:'v1',type:'cmd',fresh:1,t:'22번 문이 열렸는지 확인하세요',why:'“켰다”가 아니라 “열렸다”를 확인합니다.',hint:['열린 문을 보는 명령을 다시 치세요. 22번만 고르려면 | grep :22를 붙입니다.'],cmd:'sudo ss -tulnp | grep :22',parts:[['sudo ss -tulnp','기다리는 문을 모두 본다'],['| grep :22',':22가 든 줄만']],ok:c=>/\bss\b|netstat/.test(c.cmd)&&has(c,/:22\b/),
  read:[[/tcp\s+LISTEN.*:22.*/,'이제 <b>sshd가 22번 문에서 기다립니다.</b> d는 뒤에서 계속 도는 프로그램(daemon)이라는 뜻입니다.']],end:'문이 열렸습니다. 마지막으로 담당자처럼 직접 들어가 봅니다.'},
 {id:'v2',type:'cmd',fresh:1,t:'실제로 SSH로 접속되는지 확인하세요',why:'담당자가 하려던 일은 “포트 열기”가 아니라 <b>“접속”</b>입니다. SSH 프로그램이 정말 손님을 받는지 직접 접속해 봅니다. 연습이라 서버 안에서 하지만, 실제로는 밖에서도 해 봅니다.',
  know:{t:'처음 접속할 때 묻는 것',b:'처음 가는 서버에 접속하면 <b>지문(fingerprint)</b>을 보여 주며 “이 서버가 맞습니까?”라고 묻습니다. 가짜 서버에 속지 않게 하려는 것입니다. 실제로는 관리자가 알려 준 지문과 맞춰 봅니다. 지금은 내가 방금 켠 서버라서 <code>yes</code>라고 치면 됩니다.<br><br>주소 뒤에 명령을 적으면, 접속해서 <b>그 명령만 실행하고</b> 돌아옵니다.'},
  hint:['ssh 뒤에 서버 주소를 적습니다. 어디에 들어갔는지 알 수 있게 hostname을 실행시켜 보세요.','ssh 10.20.12.47 hostname을 치고, 물어보면 yes라고 답하세요.'],cmd:'ssh 10.20.12.47 hostname',parts:[['ssh','암호화된 길로 접속한다'],['10.20.12.47','접속할 서버'],['hostname','접속해서 실행할 명령']],
  ok:c=>/^ssh\b/.test(c.cmd)&&/server01/.test(c.out)&&c.code===0,near:c=>/Host key verification failed/.test(c.out)?'지문을 확인하는 질문에 yes라고 답해야 합니다. 다시 접속해 보세요.':'',
  read:[[/ED25519 key fingerprint.*/,'서버의 지문입니다. 진짜 서버인지 맞춰 보는 값입니다.'],[/^server01$/m,'접속한 서버가 자기 이름을 대답했습니다. <b>접속에 성공했습니다.</b>']],
  q:{t:'여기서 Permission denied가 나왔다면 무엇을 봤을까요?',o:[['계정 이름, 등록된 공개키, ~/.ssh의 권한, 그리고 SSH 설정(sshd_config)이 이 계정을 허락하는지',1,'맞습니다. 문은 이미 열렸으니 네트워크와 포트는 정상입니다. <b>로그인을 검사하는 부분</b>만 봅니다.'],['네트워크 케이블',0,'거절 문구가 왔다는 것은 통신이 된다는 뜻입니다.'],['일단 SSH 서비스를 껐다 켠다',0,'출입증을 검사한 것이 바로 SSH 서비스라서 이미 잘 돌고 있습니다. 설정을 고친 것이 아니라면 다시 켜도 그대로입니다.']]},end:'담당자가 다시 접속할 수 있습니다.'}],
 on(x,p,a){if(p==='power')return x.say('bad','다시 켜도 SSH는 자동으로 시작하지 않습니다. 바로 그것이 이번 문제입니다.');
  if(p==='choice')return a==='svc'?x.done():x.say('bad',a==='net'?'길이 끊겼다면 대답 없이 시간만 지나 timed out이 나옵니다. refused는 서버가 바로 대답한 것이고, 웹도 되고 있습니다.':'계정이나 키 문제라면 denied가 나옵니다. 아직 문도 열리지 않은 상태입니다.')},
 say30:'먼저 오류 문구를 봅니다. refused면 대부분 서버까지는 닿은 것이라, 콘솔로 들어가 ss -tulnp로 22번 포트에서 기다리는 프로그램이 있는지 봅니다. 없으면 systemctl status로 sshd가 왜 안 도는지 확인하고 켭니다. 재부팅 뒤에 생긴 문제라면 enable로 자동 시작까지 설정합니다. 마지막에 실제로 접속해 봅니다. timed out이면 전원, 네트워크, 방화벽을, denied면 계정과 키를 봅니다.',
 ask:'서버에 SSH 접속이 안 됩니다. 어떤 순서로 확인하시겠어요?',
 en:'First, I read the error. If it says connection refused, I probably reached the server, so I use the console and run ss to see if anything is listening on port 22. If not, I check the SSH service with systemctl, start it, and enable it so it starts after a reboot. Then I test the connection. If it says timed out, I check the power, network, and firewall. If it says permission denied, I check the user and the key.',
 follow:[['SSH가 안 되는데 콘솔에는 어떻게 들어가나요?','BMC(iDRAC, iLO)의 원격 콘솔을 씁니다. 그것도 안 되면 서버 앞에 가서 모니터와 키보드를 연결합니다.'],['최근 우분투에서 ssh가 inactive인데 접속되는 이유는요?','ssh.socket이 대신 문을 지키다가, 손님이 오면 그때 SSH를 켜기 때문입니다. 그래서 서비스 상태만 보지 말고 <b>ss로 22번이 열려 있는지</b> 함께 봅니다.'],['22번이 열려 있는데 밖에서만 안 되면요?','방화벽을 의심합니다. 서버의 방화벽(ufw, firewalld)과 중간의 방화벽 규칙을 확인합니다.']],
 real:'ss, ssh와 SSH 프로그램(sshd)은 진짜입니다. systemctl은 이 작은 리눅스에 없어서 같은 모양으로 만든 모의 명령이지만, SSH를 정말로 켜고 끕니다. 80번 포트의 nginx는 자리만 지키는 연습용 프로그램입니다. 또 여기서는 서버가 하나뿐이라 자기 자신에게 접속했습니다. 이러면 중간의 방화벽을 거치지 않으므로, 실제로는 <b>바깥의 다른 컴퓨터에서</b> 접속해 봐야 확인이 끝납니다.'},

// =====================================================================
{id:'cpu',cli:'④ 부하',name:'또 서버가 느립니다. 이번에도 디스크일까요?',tag:'같은 증상, 다른 원인 (시간이 남으면)',cmds:'uptime, top, iostat, ipmitool',book:['cli4','slow'],
 ticket:{no:'T-1093',from:'서비스 담당자',sev:'보통',where:'B14 랙, 8번 칸',text:'server01이 느립니다. 지난번 서버도 디스크를 바꾸고 나았으니, 이번에도 디스크를 바꿔 주세요.',sheet:[['시리얼 번호','SRV-3G8N64'],['CPU','1개'],['디스크','2개']]},
 note:'“서버가 느려졌습니다”를 먼저 해 보면 더 좋습니다. 증상은 같고 원인은 다릅니다.',mem:256,view:null,
 hw:()=>({power:true,sn:'SRV-3G8N64',dimm:{},bays:[],ports:[]}),
 setup:h=>[DISKS(2),NET,DMI(h.sn,four),SENS(61,1),SMART('default'),SERIALS,`cp /bin/bash /usr/local/bin/report-gen; mkfifo /run/lab/nap; touch /run/lab/busy
cat > /run/lab/report.sh <<'X'
exec 9<>/run/lab/nap
while [ -e /run/lab/busy ]; do for ((i=0;i<9000;i++)); do :; done; read -t 0.004 -u 9; done
X
for i in 1 2 3; do setsid /usr/local/bin/report-gen /run/lab/report.sh >/dev/null 2>&1 </dev/null & done; sleep 1`].join('\n'),
 steps:[
 {id:'up',type:'cmd',t:'서버가 정말 바쁜지 확인하세요',why:'담당자는 이미 결론을 내렸습니다. 우리는 <b>처음부터 확인</b>합니다. 지난번에 맞았다고 이번에도 맞는 것은 아닙니다.',
  hint:['켜진 시간과 부하를 한 줄로 보는 명령입니다.'],cmd:'uptime',parts:[['uptime','켜진 시간과 부하를 본다']],ok:c=>/uptime/.test(c.cmd)&&has(c,/load average/),read:[[/load average: .*/,'1분 평균이 올라가고 있습니다. 코어가 1개라서 1을 넘으면 밀리는 것입니다.']],end:'바쁜 것은 맞습니다. 지난번과 같은 이유일까요?'},
 {id:'top',type:'cmd',t:'CPU가 바쁜지, 디스크를 기다리는지 가려내세요',why:'지난번에는 여기서 <b>wa</b>가 높았습니다. 같은 칸을 비교하면 같은 원인인지 바로 알 수 있습니다.',
  know:{t:'us, sy와 wa를 다시 보기',b:'· <b>us + sy</b>가 높다 = CPU가 <b>실제로 일하느라</b> 바쁘다<br>· <b>wa</b>가 높다 = CPU는 놀면서 <b>디스크를 기다린다</b><br><br>계산대 직원이 정신없이 계산하는 것과, 창고에서 물건이 오기를 멍하니 기다리는 것의 차이입니다. 손님 줄이 긴 것은 똑같습니다.<br><br>아래 목록의 <b>COMMAND</b> 칸에서 누가 CPU를 쓰는지도 봅니다.'},
  hint:['지금 바쁜 순서대로 보여 주는 실시간 화면입니다.','top을 치고, 셋째 줄과 목록 맨 위를 보세요. q로 나옵니다.'],cmd:'top',parts:[['top','지금 바쁜 순서대로 본다. q로 나간다']],
  ok:c=>{const w=[...c.out.matchAll(/([\d.]+)\s*wa/g)].pop();return /\btop\b/.test(c.cmd)&&w&&/report-gen/.test(c.out)},pick:c=>c.out.slice(c.out.lastIndexOf('%Cpu')),
  read:[[/%Cpu\(s\):.*/,'us가 높고 <b>wa는 0에 가깝습니다.</b> 지난번과 정반대입니다.'],[/.*report-gen.*/,'<b>report-gen</b>이라는 프로그램이 CPU를 대부분 쓰고 있습니다. 여러 개가 돌고 있습니다.']],
  q:{t:'디스크를 바꾸면 빨라질까요?',o:[['아니다. 디스크를 기다리는 시간이 거의 없으니 바꿔도 그대로다',1,'맞습니다. 같은 “느리다”라도 <b>막힌 곳이 다릅니다.</b>'],['그렇다. 지난번에도 디스크를 바꾸고 나았다',0,'지난번에는 wa가 높았고 디스크 오류도 있었습니다. 이번에는 wa가 거의 0입니다. 경험은 의심할 순서를 알려 줄 뿐, 근거를 대신하지 않습니다.'],['그렇다. 새 디스크는 언제나 더 빠르다',0,'막힌 곳이 계산대인데 창고를 넓히는 것과 같습니다.']]},end:'CPU가 바쁩니다. 담당자를 설득하려면 디스크가 괜찮다는 근거도 필요합니다.'},
 {id:'io',type:'cmd',t:'디스크는 한가하다는 근거를 찾으세요',why:'“디스크 문제가 아닙니다”라고만 하면 담당자는 믿기 어렵습니다. <b>숫자를 보여 주면</b> 됩니다.',
  hint:['지난번에 느린 디스크를 찾은 명령입니다.','iostat -x 1 3. 이번에는 -z를 빼면 쉬는 디스크도 보입니다.'],cmd:'iostat -x 1 3',parts:[['iostat -x','디스크별 입출력을 자세히'],['1 3','1초마다 세 번']],ok:c=>/iostat/.test(c.cmd)&&/avg-cpu/.test(c.out),pick:c=>c.out.slice(c.out.lastIndexOf('avg-cpu')),
  read:[[/avg-cpu[\s\S]*?\n\s*[\d. ]+/,'여기서도 %user가 높고 %iowait는 거의 0입니다.'],[/^sda.*$/m,'읽기도 쓰기도 거의 없고, 기다린 시간(r_await, w_await)도 0입니다. 첫 번째 표는 켜진 뒤 전체 평균이라 넘기고 <b>마지막 표</b>를 봅니다.'],[/^Device.*$/m,'-z를 붙였다면 쉬는 디스크는 표에서 빠져 비어 있습니다.']],end:'디스크는 놀고 있습니다. 넘기기 전에 하드웨어 쪽을 하나 더 확인합니다.'},
 {id:'hot',type:'cmd',t:'CPU가 뜨거워서 느려진 것은 아닌지 확인하세요',why:'CPU는 너무 뜨거우면 <b>스스로 속도를 늦춥니다.</b> 그러면 같은 프로그램도 오래 걸려서 바빠 보입니다. 이 경우는 하드웨어 문제라서 DCO의 일입니다.',
  know:{t:'넘기기 전에 내 몫을 끝내기',b:'“프로그램 문제입니다”라고 넘겼는데 사실은 팬이 고장이었다면, 티켓이 돌아오고 시간만 버립니다. <b>하드웨어 쪽 가능성을 모두 확인한 다음</b> 넘겨야 믿음을 얻습니다.'},
  hint:['온도와 팬을 알고 있는 것은 BMC입니다.','sudo ipmitool sensor | cut -d"|" -f1-4'],cmd:'sudo ipmitool sensor | cut -d"|" -f1-4',parts:[['sudo ipmitool sensor','온도, 팬, 전원 상태를 본다'],['| cut -d"|" -f1-4','앞의 네 칸만']],ok:c=>/ipmitool/.test(c.cmd)&&has(c,/CPU1 Temp/),
  read:[[/CPU1 Temp.*/,'61도이고 상태는 <b>ok</b>입니다. 열심히 일해서 조금 따뜻할 뿐, 속도를 늦출 온도는 아닙니다.'],[/FAN3.*/,'팬도 모두 정상으로 돌고 있습니다.']],end:'하드웨어는 모두 정상입니다. 이제 결정할 차례입니다.'},
 {id:'ask',type:'act',t:'다음에 할 일을 고르세요',why:'원인은 report-gen이라는 프로그램입니다. 끄면 바로 빨라집니다. 하지만 그 프로그램이 <b>무엇을 하는 중인지</b> 우리는 모릅니다.',
  hint:['프로그램의 주인은 누구일까요?'],todo:'할 일을 고르세요.',choices:[['disk','요청대로 디스크를 바꾼다'],['kill','report-gen을 kill -9로 끈다'],['ask','담당자에게 “CPU를 report-gen 3개가 쓰고 있음, 디스크 대기 거의 0, 온도와 팬 정상, 하드웨어 이상 없음”이라고 알린다'],['cpu','CPU를 더 빠른 것으로 교체한다']],
  end:'담당자의 답: “보고서 프로그램이 중복으로 세 개나 돌고 있었네요. 정리했습니다. 디스크를 바꿨으면 큰일 날 뻔했어요.”'},
 {id:'v',type:'cmd',fresh:1,t:'서버가 나아졌는지 확인하세요',why:'담당자가 고쳤어도 확인은 우리가 합니다. 티켓을 닫는 사람이 확인합니다.',hint:['지금 이 순간의 CPU 상태를 다시 보세요.'],cmd:'top',parts:[['top','CPU가 한가해졌는지 본다. q로 나간다']],
  ok:c=>{const m=[...c.out.matchAll(/([\d.]+)\s*id/g)].pop();return /\btop\b/.test(c.cmd)&&m&&+m[1]>50},near:c=>/\btop\b/.test(c.cmd)?'아직 CPU가 바쁘게 나왔습니다. 몇 초 뒤에 다시 보세요.':'',pick:c=>c.out.slice(c.out.lastIndexOf('%Cpu')),
  read:[[/%Cpu\(s\):.*/,'<b>id(쉬는 시간)</b>가 크게 늘었습니다. 이제 한가합니다.']],
  q:{t:'“서버가 느립니다” 두 개를 풀었습니다. 가장 중요한 교훈은?',o:[['증상이 같아도 원인은 다르다. top의 us와 wa로 먼저 나눈다',1,'맞습니다. <b>wa가 높으면 디스크</b> 쪽으로, <b>us가 높으면 프로그램과 온도</b> 쪽으로 갑니다. 이 갈림길 하나가 부품과 시간을 아낍니다.'],['느리면 디스크부터 바꾼다',0,'한 번은 맞고 한 번은 틀렸습니다. 운에 맡기는 것과 같습니다.'],['느린 것은 DCO의 일이 아니다',0,'첫 번째는 디스크 고장이었습니다. 확인해 봐야 누구의 일인지 알 수 있습니다.']]},end:'부품을 하나도 쓰지 않고, 근거만으로 해결했습니다.'}],
 on(x,p,a){if(p==='power')return x.say('bad','다시 켜면 잠깐 한가해 보이지만, 프로그램이 다시 시작되면 그대로입니다. 서비스도 멈춥니다.');
  if(p==='choice'){if(a==='ask')return x.run('rm -f /run/lab/busy; sleep 0.5; pkill -x report-gen; echo ok').then(()=>x.done());
   return x.say('bad',{disk:'디스크는 놀고 있습니다. 바꿔도 그대로이고, 교체하는 동안 위험만 생깁니다.',kill:'지금 만들고 있는 것이 월말 정산 보고서라면 어떻게 될까요? 게다가 kill -9는 정리할 틈도 주지 않습니다. 프로그램의 주인이 결정할 일입니다.',cpu:'CPU는 정상입니다. 누가 왜 쓰는지 모른 채 부품을 바꾸면, 새 CPU도 똑같이 바빠질 수 있습니다.'}[a])}},
 say30:'uptime으로 부하를 보고 top에서 us와 wa를 비교합니다. us가 높고 wa가 낮으면 디스크가 아니라 프로그램이 CPU를 쓰는 것입니다. 어떤 프로그램인지 확인하고, iostat으로 디스크가 한가한지, ipmitool로 과열이 아닌지 확인해 하드웨어 문제를 지웁니다. 그다음 프로그램을 직접 끄지 않고, 근거를 정리해 담당팀에 전달합니다.',
 ask:'담당자가 서버가 느리다며 디스크 교체를 요청합니다. 어떻게 하시겠어요?',
 en:'I don’t replace the disk right away. I check top first. If the CPU is busy and the I/O wait is low, the disk is not the problem. I find which program is using the CPU, and I also check the disk and the temperature to rule out hardware. Then I send the evidence to the owner instead of killing the process myself.',
 follow:[['담당자가 그래도 디스크를 바꿔 달라고 하면요?','다투지 않고 숫자를 함께 봅니다. “디스크 대기가 0%라서 바꿔도 빨라지지 않습니다. 이 프로그램부터 확인해 보면 어떨까요?”처럼 <b>근거와 대안</b>을 함께 말합니다.'],['kill과 kill -9는 무엇이 다른가요?','kill은 정리하고 끝내 달라는 부탁이고, -9는 바로 끊는 것입니다. -9는 데이터가 깨질 수 있어 마지막에만 씁니다.']],
 real:'부하, us, iostat은 진짜이고 온도와 팬은 모의입니다. 화면이 버벅이지 않게 프로그램이 조금씩 쉬면서 돌도록 만들어, 쉬는 시간(id)이 조금 보일 수 있습니다.'}
);
// 처음 묶음의 교재 연결
for(const [k,b] of Object.entries({mem:['cli1','cmds'],raid:['cli2','disk'],link:['cli3','net'],slow:['cli4','slow']}))MISSIONS.find(m=>m.id===k).book=b;
// 목록 순서: DCO 필수 CLI ①~④
const ord=['mem','ecc','reboot','raid','hwraid','inode','link','miscable','loss','ssh','slow','cpu'];
MISSIONS.sort((a,b)=>(ord.indexOf(a.id)+99)%99-(ord.indexOf(b.id)+99)%99);
Object.assign(DICT,{storcli:['RAID 카드에게 디스크 상태를 물어보는 도구입니다.',0],lldpctl:['선 저편의 스위치가 보낸 자기소개(이름, 포트 번호)를 봅니다.',0],journalctl:['모아 둔 시스템 기록을 봅니다. -b -1은 한 번 전 부팅, -u는 서비스 하나를 고릅니다.',0],systemctl:['서비스를 보고(status), 켜고(start), 자동 시작을 등록(enable)합니다.',0],touch:['빈 파일을 만듭니다.',1],traceroute:['상대까지 가는 길에 거치는 장비를 보여 줍니다.',1],netstat:['열린 포트를 보는 예전 명령입니다. 지금은 ss를 씁니다.',1],cut:['결과를 세로로 잘라 필요한 칸만 남깁니다.',1],kill:['프로그램을 끝냅니다. -9는 정리할 틈 없이 바로 끊습니다.',1],find:['조건에 맞는 파일을 찾습니다.',1],wc:['줄 수를 셉니다(-l).',1],head:['앞부분만 봅니다.',1],tail:['뒷부분만 봅니다. -f는 새로 쌓이는 것을 계속 봅니다.',1],rm:['파일을 지웁니다. 되돌릴 수 없습니다.',1],tcpdump:['오가는 신호를 직접 잡아 봅니다. 이 실습실에는 없습니다.',1]});
}
