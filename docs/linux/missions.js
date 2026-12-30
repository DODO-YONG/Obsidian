// 리눅스 장애 실습의 내용. 화면과 진행은 app.js, 가상 컴퓨터는 box.js
// 단계 종류: cmd(명령을 쳐서 확인) / act(서버 그림에서 작업) / ask(생각하고 고르기)
const has=(c,...re)=>re.every(r=>r.test(c.out));

// ---------- 상황을 만들 때 함께 쓰는 스크립트 ----------
const DISKS=n=>`modprobe scsi_debug add_host=1 num_tgts=1 dev_size_mb=16 per_host_store=1 inq_vendor=ATA inq_product=EXDISK-16M delay=0
for i in $(seq 2 ${n}); do echo 1 > /sys/bus/pseudo/drivers/scsi_debug/add_host; done; sleep 0.4`;
const NET=`ip link add eth0 type veth peer name sw0; ip netns add tor; ip link set sw0 netns tor
ip link set eth0 address 52:54:00:12:0c:47; ip addr add 10.20.12.47/24 dev eth0; ip link set eth0 up; ip route add default via 10.20.12.1
ip netns exec tor ip addr add 10.20.12.1/24 dev sw0; ip netns exec tor ip link set sw0 up`;
const DMI=(sn,slots)=>`cat > /run/lab/dmi_system <<'X'
Handle 0x0100, DMI type 1, 27 bytes
System Information
	Manufacturer: Example Systems
	Product Name: EX-R740
	Version: Not Specified
	Serial Number: ${sn}
	Wake-up Type: Power Switch
	SKU Number: Not Specified
	Family: Rack Server
X
cat > /run/lab/dmi_memory <<'X'
Handle 0x1000, DMI type 16, 23 bytes
Physical Memory Array
	Location: System Board Or Motherboard
	Use: System Memory
	Error Correction Type: Multi-bit ECC
	Number Of Devices: 4
${['A1','A2','B1','B2'].map((s,i)=>slots[s]?`
Handle 0x110${i}, DMI type 17, 84 bytes
Memory Device
	Total Width: 72 bits
	Data Width: 64 bits
	Size: 64 MB
	Form Factor: DIMM
	Locator: DIMM_${s}
	Type: DDR4
	Speed: 3200 MT/s
	Manufacturer: Example Memory
	Serial Number: ${slots[s]}
	Part Number: EX64M3200R`:`
Handle 0x110${i}, DMI type 17, 84 bytes
Memory Device
	Total Width: Unknown
	Data Width: Unknown
	Size: No Module Installed
	Form Factor: Unknown
	Locator: DIMM_${s}
	Type: Unknown`).join('\n')}
X`;
const SENSOR=`cat > /run/lab/sensor <<'X'
CPU1 Temp        | 46.000     | degrees C  | ok    | na        | 5.000     | 10.000    | 85.000    | 90.000    | na
Inlet Temp       | 23.000     | degrees C  | ok    | na        | 3.000     | 5.000     | 38.000    | 42.000    | na
FAN1             | 7200.000   | RPM        | ok    | na        | 600.000   | 1200.000  | na        | na        | na
FAN2             | 7080.000   | RPM        | ok    | na        | 600.000   | 1200.000  | na        | na        | na
FAN3             | 7200.000   | RPM        | ok    | na        | 600.000   | 1200.000  | na        | na        | na
12V              | 12.060     | Volts      | ok    | na        | 10.800    | 11.200    | 12.800    | 13.200    | na
PSU1 Status      | 0x1        | discrete   | 0x0100| na        | na        | na        | na        | na        | na
PSU2 Status      | 0x1        | discrete   | 0x0100| na        | na        | na        | na        | na        | na
X
: > /run/lab/sel`;
const SMART=(f,o={})=>`cat > /run/lab/smart/${f} <<'X'
=== START OF INFORMATION SECTION ===
Model Family:     Example Disk
Device Model:     EXDISK-16M
Serial Number:    @SN@
Rotation Rate:    7200 rpm
SMART support is: Enabled

=== START OF READ SMART DATA SECTION ===
SMART overall-health self-assessment test result: ${o.h||'PASSED'}

ID# ATTRIBUTE_NAME          FLAGS    VALUE WORST THRESH FAIL RAW_VALUE
  5 Reallocated_Sector_Ct   PO--CK   ${o.r?'071   071':'100   100'}   010    -    ${o.r||0}
  9 Power_On_Hours          -O--CK   ${o.r?'057   057':'081   081'}   000    -    ${o.r?31874:16620}
194 Temperature_Celsius     -O---K   036   048   000    -    ${o.t||34}
197 Current_Pending_Sector  -O--CK   ${o.c?'098   098':'100   100'}   000    -    ${o.c||0}
198 Offline_Uncorrectable   ----CK   ${o.u?'098   098':'100   100'}   000    -    ${o.u||0}

X`;
const SERIALS=`mkdir -p /run/lab/serial; for d in /sys/block/sd*; do h=$(readlink -f $d/device | sed 's#.*/host\\([0-9]*\\)/.*#\\1#'); cat $d/device/serial > /run/lab/serial/$h 2>/dev/null; done`;
// 한 디스크에만 읽기·쓰기 오류를 넣는다 (h = 디스크가 붙은 번호)
const FAULT=(h,ops,n=1)=>ops.map(o=>`echo "2 ${n} ${o} 0 0 0x2 0x3 0x11 0x0" > /sys/kernel/debug/scsi_debug/${h}:0:0:0/error`).join('\n');
const SWAP=dev=>`echo 1 > /sys/block/${dev}/device/delete; sleep 0.2; echo 1 > /sys/bus/pseudo/drivers/scsi_debug/add_host; sleep 0.6; ${SERIALS}`;

// ---------- 명령어 사전 (방금 친 명령을 설명할 때) ----------
const DICT={
 hostname:['지금 접속한 서버의 이름을 보여 줍니다.',1],whoami:['내가 어떤 사용자로 들어와 있는지 보여 줍니다.',1],id:['내 사용자 번호와 그룹을 보여 줍니다.',1],pwd:['지금 있는 폴더를 보여 줍니다.',1],
 ls:['폴더 안의 파일을 보여 줍니다. -l을 붙이면 권한, 주인, 크기까지 나옵니다.',1],cat:['파일 내용을 그대로 보여 줍니다.',1],cd:['다른 폴더로 이동합니다.',1],less:['긴 내용을 한 화면씩 봅니다. q를 누르면 나갑니다.',1],
 uptime:['켜진 지 얼마나 됐는지와 부하(최근 1분, 5분, 15분 평균)를 보여 줍니다.',1],top:['지금 무엇이 CPU와 메모리를 쓰는지 실시간으로 보여 줍니다. q를 누르면 나갑니다.',1],
 free:['메모리 전체 크기와 남은 양을 보여 줍니다. -h는 읽기 쉬운 단위로 바꿉니다.',1],lscpu:['CPU 개수와 종류를 보여 줍니다.',1],
 lsblk:['연결된 디스크를 나무 모양으로 보여 줍니다.',1],fdisk:['디스크를 나눈 정보(파티션)를 보여 줍니다. -l은 보기만 합니다.',1],df:['파일 시스템의 남은 용량을 보여 줍니다. -i는 남은 번호표(inode)를 봅니다.',1],du:['폴더가 차지하는 크기를 잽니다.',1],
 dmesg:['리눅스 커널이 남긴 기록입니다. 하드웨어 오류가 여기에 남습니다.',1],iostat:['디스크마다 얼마나 읽고 쓰는지, 얼마나 기다리는지 보여 줍니다.',1],mdadm:['리눅스 소프트웨어 RAID를 보고 관리합니다.',1],
 ip:['네트워크 포트와 주소를 보여 줍니다. ip a는 ip addr를 줄인 것입니다.',1],ping:['상대에게 신호를 보내 닿는지 확인합니다. -c 3은 세 번만 보냅니다.',1],ss:['열려 있는 포트와 연결을 보여 줍니다.',1],mtr:['상대까지 가는 길의 구간마다 손실을 보여 줍니다.',1],
 ethtool:['네트워크 포트의 물리 상태를 봅니다. 기본 조회는 진짜, -m(광모듈), -S(오류 수), -p(불빛)는 모의입니다.',2],
 smartctl:['디스크가 스스로 적어 둔 건강 기록(SMART)을 봅니다.',0],dmidecode:['메인보드가 알고 있는 부품표(제조사, 시리얼, 메모리 칸)를 봅니다.',0],ipmitool:['서버 안의 별도 컴퓨터(BMC)가 가진 센서와 고장 기록을 봅니다.',0],
 poweroff:['서버 전원을 끕니다.',1],shutdown:['서버를 정상적으로 끄거나(-h now) 다시 켭니다(-r now).',1],reboot:['서버를 다시 켭니다.',1],umount:['디스크와 폴더의 연결을 풉니다.',1],mount:['디스크를 폴더에 연결합니다. 혼자 치면 연결 목록이 나옵니다.',1],
 grep:['여러 줄 가운데 원하는 글자가 든 줄만 골라냅니다.',1],echo:['적은 글자를 그대로 내보냅니다.',1],clear:['화면을 지웁니다.',1],history:['지금까지 친 명령을 보여 줍니다.',1],ssh:['다른 서버에 암호화된 길로 접속합니다.',1],lspci:['이 실습실에는 없는 명령입니다. 실제 서버에서는 꽂힌 카드 목록을 봅니다.',1]};

const MISSIONS=[
// =====================================================================
{id:'mem',cli:'① 하드웨어',name:'새 서버인데 메모리가 적게 잡힙니다',tag:'부품 확인',cmds:'dmidecode, lscpu, free -h',
 ticket:{no:'T-1041',from:'설치팀',sev:'보통',where:'A12 랙, 18번 칸',text:'오늘 새로 단 서버입니다. 서비스에 넣기 전에 주문서대로 부품이 다 들어왔는지 확인해 주세요. 하나라도 다르면 고친 뒤에 넘겨주세요.',
  sheet:[['시리얼 번호','SRV-7K2M41'],['CPU','1개'],['메모리','64MB 4개, 합계 256MB'],['디스크','16MB 2개']]},
 note:'연습용 가상 서버라 숫자가 작습니다. 실제 서버라면 MB를 GB로 바꿔 생각하면 됩니다.',
 mem:192,view:'inside',
 hw:()=>({power:true,sn:'SRV-7K2M41',dimm:{A1:{sn:'M-5101'},A2:{sn:'M-5102'},B1:{sn:'M-5103'},B2:{sn:'M-5104',loose:true}},bays:[{sn:'2000',dev:'sda'},{sn:'4000',dev:'sdb'}],ports:[{n:'eth0',link:true}]}),
 setup:h=>[DISKS(2),NET,DMI(h.sn,Object.fromEntries(Object.entries(h.dimm).map(([k,v])=>[k,v&&!v.loose?v.sn:'']))),SENSOR,SMART('default'),SERIALS].join('\n'),
 steps:[
 {id:'who',type:'cmd',t:'티켓에 적힌 서버가 맞는지 확인하세요',
  why:'데이터센터에는 똑같이 생긴 서버가 수백 대 있습니다. 옆 서버를 건드리면 멀쩡한 서비스가 멈춥니다. 그래서 <b>무엇을 하든 첫 단계는 대상 확인</b>입니다.',
  know:{t:'시리얼 번호와 부품표(SMBIOS)',b:'서버의 메인보드 안에는 <b>부품표</b>가 들어 있습니다. 자동차 등록증처럼 제조사, 모델, 시리얼 번호, 어느 칸에 어떤 메모리가 꽂혔는지가 적혀 있습니다. 이 부품표를 SMBIOS라고 부르고, 리눅스에서는 <code>dmidecode</code>로 읽습니다.<br><br>이 표는 아무나 볼 수 없습니다. 하드웨어 정보라서 <b>관리자 권한</b>이 필요합니다. 앞에 <code>sudo</code>를 붙이면 그 명령 한 번만 관리자 권한으로 실행합니다.'},
  hint:['메인보드가 가진 부품표에서 “시스템” 부분을 읽으면 됩니다.','dmidecode에 종류를 고르는 -t 옵션을 붙입니다. 시스템은 system입니다. 관리자 권한도 필요합니다.'],
  cmd:'sudo dmidecode -t system',parts:[['sudo','이 명령만 관리자 권한으로'],['dmidecode','메인보드의 부품표를 읽는다'],['-t','종류(type)를 고른다'],['system','서버 본체 정보']],
  ok:c=>has(c,/SRV-7K2M41/),
  read:[[/Manufacturer: .*/,'서버를 만든 회사입니다.'],[/Product Name: .*/,'모델 이름입니다. 부품을 주문할 때 필요합니다.'],[/(Serial Number: )?SRV-\S+/,'<b>이 서버만의 번호</b>입니다. 주문서의 번호와 한 글자씩 맞춰 봅니다.']],
  q:{t:'이름표(hostname)만 보지 않고 시리얼 번호까지 보는 이유는 무엇일까요?',o:[
   ['이름은 사람이 붙인 것이라 틀리거나 겹칠 수 있지만, 시리얼은 장비마다 하나뿐이라서',1,'맞습니다. 이름은 설정으로 바꿀 수 있습니다. 시리얼 번호는 공장에서 정해지므로 실물 라벨과 대조할 수 있습니다.'],
   ['시리얼 번호를 봐야 서버가 켜지기 때문에',0,'켜지는 것과는 관계가 없습니다. 지금 이미 켜져 있습니다. 목적은 “내가 맞는 서버 앞에 있는가”입니다.'],
   ['hostname 명령은 관리자만 쓸 수 있어서',0,'반대입니다. hostname은 누구나 볼 수 있고, dmidecode가 관리자 권한이 필요합니다.']]},
  end:'주문서와 같은 서버입니다. 이제 부품을 하나씩 셉니다. CPU부터 봅니다.'},
 {id:'cpu',type:'cmd',t:'CPU가 주문서대로 잡히는지 확인하세요',
  why:'부품이 상자에 들어 있었다고 해서 리눅스가 쓸 수 있는 것은 아닙니다. 덜 꽂혔거나 고장이면 리눅스에는 보이지 않습니다. <b>“꽂혔다”와 “인식됐다”는 다릅니다.</b>',
  know:{t:'소켓, 코어, 스레드',b:'식당으로 생각하면 쉽습니다.<br>· <b>소켓(Socket)</b> = 주방의 개수. 메인보드에 CPU를 꽂는 자리입니다.<br>· <b>코어(Core)</b> = 주방 안의 요리사. 실제로 일하는 부분입니다.<br>· <b>스레드(Thread)</b> = 요리사 한 명이 번갈아 보는 도마의 수. 보통 1개나 2개입니다.<br><br>리눅스가 세는 <code>CPU(s)</code>는 이 셋을 곱한 값입니다.'},
  hint:['CPU 정보를 정리해서 보여 주는 명령이 있습니다. 목록(list)과 cpu를 합친 이름입니다.','ls + cpu 입니다. 옵션은 없어도 됩니다.'],
  cmd:'lscpu',parts:[['lscpu','CPU 정보를 표로 정리해서 보여 준다 (list CPU)']],
  ok:c=>has(c,/^CPU\(s\):/m),
  read:[[/^CPU\(s\):.*$/m,'리눅스가 쓸 수 있는 CPU 수입니다. 이 가상 서버는 1개입니다.'],[/^Model name:.*$/m,'CPU 모델입니다. 브라우저가 흉내 내는 오래된 CPU라 이렇게 나옵니다.'],[/^\s*Core\(s\) per socket:.*$/m,'소켓 하나에 든 코어 수입니다.'],[/^\s*Socket\(s\):.*$/m,'CPU를 꽂은 자리 수입니다. 서버에는 2개인 경우가 많습니다.']],
  q:{t:'다른 서버에서 Socket(s) 2, Core(s) per socket 8, Thread(s) per core 2라고 나왔습니다. CPU(s)는 몇일까요?',o:[
   ['32',1,'맞습니다. 2 × 8 × 2 = 32입니다. 만약 16으로 나온다면 CPU 하나가 인식되지 않았거나, 스레드를 나누는 기능(하이퍼스레딩)이 꺼진 것입니다.'],
   ['16',0,'실제 코어 수는 16개가 맞습니다. 하지만 코어 하나가 스레드 2개로 보이므로 리눅스는 32로 셉니다.'],
   ['12',0,'더하는 것이 아니라 곱합니다. 주방 2곳 × 요리사 8명 × 도마 2개입니다.']]},
  end:'CPU는 주문서와 같습니다. 이어서 디스크 개수를 셉니다.'},
 {id:'disk',type:'cmd',t:'디스크가 두 개 다 보이는지 확인하세요',
  why:'티켓은 부품이 <b>다</b> 들어왔는지 물었습니다. 메모리만 보고 끝내면 나중에 “디스크도 확인했나요?”라는 질문에 답할 수 없습니다.',
  hint:['연결된 디스크(block devices)의 목록(list)을 보는 명령입니다.','ls와 blk를 붙인 이름입니다.'],
  cmd:'lsblk',parts:[['lsblk','연결된 디스크를 보여 준다 (list block devices)']],
  ok:c=>/lsblk/.test(c.cmd)&&has(c,/^sda/m,/^sdb/m),
  read:[[/^sda.*$/m,'첫 번째 디스크입니다. TYPE이 disk면 디스크 한 개라는 뜻입니다.'],[/^sdb.*$/m,'두 번째 디스크입니다. 주문서의 2개와 맞습니다.']],
  end:'디스크도 주문서와 같습니다. 마지막으로 메모리입니다.'},
 {id:'free',type:'cmd',t:'메모리 전체 크기를 확인하세요',
  why:'티켓의 핵심입니다. 주문서에는 256MB라고 되어 있습니다. 리눅스가 실제로 쓰는 양을 직접 봅니다.',
  know:{t:'메모리(RAM)와 단위',b:'메모리는 <b>책상</b>입니다. 넓을수록 여러 일을 한꺼번에 펼쳐 놓을 수 있고, 전원을 끄면 싹 비워집니다. 서랍인 디스크와 다릅니다.<br><br><b>꽂은 양보다 조금 적게 보이는 것은 정상</b>입니다. 펌웨어와 커널이 자기 몫을 먼저 떼어 놓기 때문입니다. 이 가상 서버에서 256MB가 모두 잡히면 217Mi쯤으로 보입니다. 실제 서버에서도 256GB를 꽂으면 251Gi쯤으로 보입니다.<br><br><code>Mi</code>, <code>Gi</code>는 1024씩 묶어 세는 단위입니다. 메모리는 원래 1024 기준으로 만들어져서, 여기서는 256MB와 256Mi를 같은 크기로 보면 됩니다.'},
  hint:['메모리가 얼마나 비어 있는지(free) 보는 명령입니다.','읽기 쉬운 단위로 보려면 -h를 붙입니다.'],
  cmd:'free -h',parts:[['free','메모리 전체와 남은 양을 본다'],['-h','읽기 쉬운 단위로 (human-readable)']],
  ok:c=>has(c,/Mem:/),
  read:[[/total.*available/,'왼쪽부터 전체, 쓰는 중, 완전히 빈 것, 공유, 캐시, <b>실제로 쓸 수 있는 양</b>입니다.'],[/^Mem:\s+\S+/m,'<b>전체 크기</b>입니다. 지금 가장 중요한 숫자입니다.'],[/^Swap:.*$/m,'메모리가 모자랄 때 디스크를 빌려 쓰는 공간입니다. 이 서버는 없습니다.']],
  q:{t:'전체가 153Mi로 나왔습니다. 어떻게 봐야 할까요?',o:[
   ['정상이면 217Mi쯤이어야 하니 약 64MB, 메모리 한 개만큼 모자란다',1,'맞습니다. 모자란 양이 메모리 한 개의 크기와 똑같다는 점이 중요한 단서입니다. 한 개가 통째로 안 잡힌 것으로 보입니다.'],
   ['커널이 조금 쓰니까 이 정도는 정상이다',0,'커널이 떼어 가는 양은 여기서 약 39MB입니다. 256에서 153으로 줄어든 것은 100MB가 넘어 설명이 안 됩니다.'],
   ['프로그램이 메모리를 많이 쓰고 있어서 줄었다',0,'프로그램이 쓰면 used가 늘고 available이 줄어듭니다. <b>total은 바뀌지 않습니다.</b> total이 작다는 것은 하드웨어가 덜 잡혔다는 뜻입니다.']]},
  end:'메모리 한 개가 빠진 것 같습니다. 그런데 네 칸 중 <b>어느 칸</b>인지는 free로 알 수 없습니다. 칸마다 따로 보여 주는 명령이 필요합니다.'},
 {id:'slot',type:'cmd',t:'어느 칸의 메모리가 안 잡혔는지 찾으세요',
  why:'칸을 모르고 서버를 열면 네 개를 모두 뽑아 봐야 합니다. 그동안 멀쩡한 메모리까지 건드리게 됩니다. <b>열기 전에 어디인지 알아내는 것</b>이 명령어를 쓰는 이유입니다.',
  know:{t:'DIMM과 칸 이름',b:'서버에 꽂는 막대 모양 메모리를 <b>DIMM</b>이라고 부릅니다. 꽂는 칸마다 <code>DIMM_A1</code> 같은 이름이 있고, 메인보드에도 똑같이 인쇄되어 있습니다.<br><br>맨 처음에 쓴 부품표에는 메모리 칸 정보도 들어 있습니다. 이번에는 종류를 <code>memory</code>로 바꿔 읽습니다.<br><br>주의: dmidecode는 <b>켜질 때 메인보드가 알아본 부품</b>만 알려 줍니다. 실제로 꽂혀 있어도 알아보지 못했으면 없다고 나옵니다. 쓰는 중에 오류가 나는지는 로그(dmesg)와 BMC 기록에서 봅니다.'},
  hint:['맨 처음 시리얼 번호를 볼 때 쓴 명령에서 종류만 바꾸면 됩니다.','system 대신 memory를 넣습니다. 결과가 길면 뒤에 | grep -E "Locator|Size"를 붙여 필요한 줄만 봅니다.'],
  cmd:'sudo dmidecode -t memory | grep -E "Locator|Size"',parts:[['sudo dmidecode -t memory','부품표에서 메모리 칸 정보를 읽는다'],['|','앞의 결과를 뒤의 명령에 넘긴다 (파이프)'],['grep -E','원하는 글자가 든 줄만 고른다'],['"Locator|Size"','Locator(칸 이름) 또는 Size(크기)가 든 줄']],
  ok:c=>/dmidecode/.test(c.cmd)&&has(c,/No Module Installed/),
  read:[[/Size: 64 MB/,'이 칸에는 64MB짜리가 꽂혀 있습니다.'],[/Size: No Module Installed/,'<b>꽂힌 메모리가 없다고 인식합니다.</b> 정말 비었거나, 덜 꽂혔거나, 고장입니다.'],[/Locator: DIMM_B2/,'바로 위나 아래에 붙은 칸 이름입니다. 크기와 칸 이름을 <b>한 쌍</b>으로 읽습니다.']],
  q:{t:'안 잡힌 칸은 어디인가요?',o:[
   ['DIMM_B2',1,'맞습니다. Size: No Module Installed 바로 다음에 나오는 이름이 DIMM_B2입니다.'],
   ['DIMM_B1',0,'순서를 다시 보세요. 이 출력에서는 Size가 먼저 나오고 그 칸의 이름이 <b>바로 아래</b>에 나옵니다. B1은 64 MB와 짝입니다.'],
   ['DIMM_A1',0,'A1은 첫 번째 칸이고 Size가 64 MB로 나옵니다. No Module Installed와 짝인 이름을 찾으세요.']]},
  end:'주문서에는 4개가 다 들어왔으니, B2에 메모리가 있는데 <b>덜 꽂혔을 가능성</b>이 큽니다. 서버를 열기 전에 해야 할 일이 하나 있습니다.'},
 {id:'off',type:'act',t:'메모리를 만지기 전에 필요한 일을 하세요',
  why:'부품에는 켜 둔 채로 바꿔도 되는 것과 안 되는 것이 있습니다. 메모리는 어느 쪽일까요?',
  know:{t:'핫스왑(Hot-swap)',b:'<b>서버를 켜 둔 채 바꿀 수 있는 것</b>을 핫스왑이라고 합니다. 서버의 디스크, 전원 장치, 팬은 보통 가능합니다.<br><br><b>메모리와 CPU는 안 됩니다.</b> 전기가 흐르는 중에 뽑으면 서버가 멈추고 부품이 망가질 수 있습니다. 그래서 먼저 정상적으로 끕니다.<br><br><b>끄기만 해서는 부족합니다.</b> 전원선이 꽂혀 있으면 메인보드와 BMC에 대기 전기가 계속 흐릅니다. 그래서 끈 다음 <b>전원선까지 모두 뽑습니다.</b><br><br>전원 버튼을 오래 누르는 강제 종료가 아니라, 명령으로 끄면 쓰던 파일을 정리하고 꺼집니다. 이미 서비스 중인 서버라면 <b>담당자의 승인</b>도 받아야 합니다. 이 서버는 아직 서비스 전이라 바로 꺼도 됩니다.'},
  hint:['메모리는 켜 둔 채로 바꿀 수 없습니다. 서버를 정상적으로 끄세요.','터미널에서 끄거나, 아래 서버 그림의 전원 버튼을 눌러도 됩니다.'],
  cmd:'sudo poweroff',parts:[['sudo','관리자 권한으로'],['poweroff','정리한 뒤 전원을 끈다. shutdown -h now와 같은 일을 한다']],
  todo:'명령으로 끄거나, 서버 그림에서 전원 버튼을 누르세요.',end:'전원이 꺼졌습니다. <b>전원선을 모두 뽑고</b>, 전원 버튼을 한 번 눌러 남은 전기를 뺀 뒤, 정전기 방지 손목띠를 차고 덮개를 엽니다.'},
 {id:'seat',type:'act',t:'서버 그림에서 문제의 메모리를 찾아 조치하세요',
  why:'새 부품을 가져오기 전에 <b>돈과 시간이 가장 적게 드는 방법부터</b> 해 봅니다.',
  know:{t:'다시 꽂기(Reseat)와 정전기(ESD)',b:'메모리는 양쪽 고정 걸쇠가 <b>“딸깍”</b> 하고 올라와야 다 꽂힌 것입니다. 운송 중에 흔들려 살짝 빠지는 일이 흔합니다. 그래서 첫 조치는 뺐다가 다시 꽂는 것(Reseat)입니다.<br><br>사람 몸의 정전기는 느끼지 못할 만큼 작아도 부품을 망가뜨릴 수 있습니다. 바로 고장 나지 않고 며칠 뒤에 이상이 나타나기도 합니다. 그래서 <b>정전기 방지 손목띠</b>를 먼저 찹니다.'},
  hint:['명령으로 찾은 칸의 이름을 그림에서 찾으세요.','DIMM_B2를 누르고 “다시 꽂기”를 고르세요.'],
  todo:'아래 서버 그림에서 메모리 칸을 누르고 할 일을 고르세요.',end:'걸쇠가 양쪽 모두 올라왔습니다. 덮개를 닫고 전원선을 다시 꽂습니다. 하지만 아직 끝난 것이 아닙니다. 리눅스가 인식하는지 봐야 합니다.'},
 {id:'verify',type:'cmd',fresh:1,t:'전원을 켜고, 고쳐졌는지 숫자로 확인하세요',
  why:'부품을 바꿨다고 끝이 아닙니다. <b>처음에 문제를 발견한 것과 같은 명령</b>으로 다시 봐야 “고쳐졌다”고 말할 수 있습니다.',
  hint:['먼저 서버 그림에서 전원을 켭니다. 그다음 처음에 이상을 발견한 명령을 다시 칩니다.','free -h로 전체 크기를 다시 봅니다.'],
  cmd:'free -h',parts:[['free -h','메모리 전체 크기를 다시 확인한다']],
  ok:c=>has(c,/Mem:\s+2\d\dMi/),
  read:[[/^Mem:\s+\S+/m,'153Mi에서 <b>217Mi로 늘었습니다.</b> 가상 컴퓨터의 메모리가 정말로 늘어난 것이라, 리눅스가 새로 센 값입니다.']],
  q:{t:'이제 티켓에 어떻게 적는 것이 가장 좋을까요?',o:[
   ['시리얼 대조함. DIMM_B2가 인식되지 않아 전원을 차단하고 다시 꽂음. free로 153Mi에서 217Mi로 늘어난 것 확인. CPU 1개, 디스크 2개는 주문서와 같음',1,'맞습니다. <b>무엇이 문제였고, 무엇을 했고, 무엇으로 확인했는지</b>가 모두 있습니다. 다음 사람이 이 글만 봐도 알 수 있습니다.'],
   ['메모리 문제 해결함',0,'어느 칸인지, 무엇을 했는지, 어떻게 확인했는지가 없습니다. 같은 문제가 다시 생기면 처음부터 찾아야 합니다.'],
   ['DIMM_B2 불량으로 교체함',0,'사실과 다릅니다. 교체하지 않고 다시 꽂았고, 메모리는 불량이 아니었습니다. 기록에는 <b>한 일을 그대로</b> 적습니다.']]},
  end:'확인까지 끝났습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;
  if(p==='power'){if(a==='off'){x.power(false);if(s==='off')x.done();return}
   x.mem=Object.values(h.dimm).filter(d=>d&&!d.loose).length*64;return x.power(true)}
  if(p.startsWith('dimm:')){const k=p.slice(5);
   if(h.power)return x.say('bad','멈추세요. 전원이 켜져 있습니다. 메모리를 켠 채로 뽑으면 서버가 멈추고 부품이 망가질 수 있습니다. 먼저 정상적으로 끄세요.');
   if(s!=='seat')return x.say('info','지금 할 일은 “'+(x.step?.t||'')+'”입니다.');
   if(k!=='B2')return x.say('bad',`DIMM_${k}는 리눅스가 정상으로 인식하던 메모리입니다. 멀쩡한 부품을 건드리면 새 문제가 생길 수 있습니다. dmidecode 결과에서 안 잡힌 칸을 다시 확인하세요.`);
   if(a==='replace')return x.say('bad','새 메모리로 바꿔도 고쳐질 수는 있습니다. 하지만 멀쩡한 메모리를 버리게 되고, 원인이 “덜 꽂힘”이었다는 것도 알 수 없습니다. 먼저 다시 꽂아 보고, 그래도 안 되면 바꿉니다.');
   h.dimm.B2.loose=false;x.draw();x.done()}},
 menu:(p)=>p.startsWith('dimm:')?[['reseat','뺐다가 다시 꽂기'],['replace','새 메모리로 교체']]:null,
 say30:'새 서버를 받으면 먼저 dmidecode로 시리얼을 대조하고, lscpu와 free로 CPU와 메모리가 주문서와 같은지 봅니다. 메모리가 모자라면 dmidecode -t memory로 어느 칸이 인식되지 않는지 찾습니다. 서버를 끄고 전원선을 뽑은 뒤, 정전기 방지를 하고 다시 꽂아 봅니다. 켜서 free로 다시 확인합니다. 그래도 안 되면 메모리를 교체합니다.',
 en:'First, I match the serial number with dmidecode. Then I check the CPU and memory with lscpu and free. If some memory is missing, I use dmidecode to find the slot. I power off the server, unplug the power cables, use ESD protection, and reseat the module. After that, I check free again to confirm it is fixed.',
 follow:[['다시 꽂아도 안 잡히면 어떻게 하나요?','정상으로 인식된 다른 칸의 메모리와 <b>서로 자리를 바꿔</b> 꽂아 봅니다. 문제가 <b>메모리를 따라가면</b> 메모리 불량, <b>칸에 남으면</b> 칸이나 메인보드 문제입니다. 한 번에 하나만 바꿔야 원인을 알 수 있습니다.'],
  ['메모리가 인식은 되는데 오류가 나면요?','서버용 메모리(ECC)는 작은 오류를 스스로 고치고 기록을 남깁니다. dmesg와 ipmitool sel list에서 어느 칸인지, 얼마나 반복되는지 보고 계속 쌓이면 교체를 준비합니다.'],
  ['free에서 free 칸이 거의 0이면 문제인가요?','대부분 아닙니다. 리눅스는 남는 메모리를 캐시로 활용합니다. 실제로 쓸 수 있는 양인 <b>available</b>을 봅니다.']],
 real:'실제 서버는 메모리를 꽂는 순서(어느 칸부터 채우는지)가 정해져 있고, 켜질 때 메모리 점검에 몇 분이 걸리기도 합니다. dmidecode 결과는 모의이고, free와 lscpu는 진짜 리눅스가 센 값입니다.'},

// =====================================================================
{id:'raid',cli:'② 디스크',name:'RAID 디스크 하나가 고장 났습니다',tag:'가장 흔한 작업',cmds:'mdadm, dmesg, smartctl, lsblk',
 ticket:{no:'T-1058',from:'자동 감시',sev:'높음',where:'B07 랙, 22번 칸',text:'server01에서 디스크 오류 경보가 발생했습니다. RAID 상태를 확인하고, 필요하면 디스크를 교체해 주세요. 서비스는 아직 정상입니다.',sheet:[['시리얼 번호','SRV-3N8P07'],['저장 방식','디스크 3개로 만든 RAID 5(md0)'],['예비 부품','같은 모델의 새 디스크 1개']]},
 note:'디스크 용량이 16MB로 작은 것은 연습용이라서입니다. 고장, 경고, 복구는 진짜 리눅스가 처리합니다.',
 mem:256,view:'front',
 hw:()=>({power:true,sn:'SRV-3N8P07',dimm:{A1:{sn:'1'},A2:{sn:'2'},B1:{sn:'3'},B2:{sn:'4'}},bays:[{sn:'2000',dev:'sda'},{sn:'6000',dev:'sdc'},{sn:'8000',dev:'sdd'},{sn:'4000',dev:'sdb'}],ports:[{n:'eth0',link:true}]}),
 setup:h=>[DISKS(4),NET,DMI(h.sn,{A1:'1',A2:'2',B1:'3',B2:'4'}),SENSOR,SMART('default'),SMART('sdc',{r:1832,c:96,u:41,t:39}),SERIALS,
 `mdadm --create /dev/md0 --run --level=5 --raid-devices=3 /dev/sdb /dev/sdc /dev/sdd; while grep -q recovery /proc/mdstat; do sleep 0.2; done
mkfs.ext4 -q /dev/md0; mount /dev/md0 /srv; echo "고객 주문 기록 1,204건" > /srv/orders.txt; chmod 644 /srv/orders.txt; sync; echo 700 > /proc/sys/dev/raid/speed_limit_max`,
 FAULT(2,['0x28','0x2a','0x35']),`echo x > /srv/.t; sync; sleep 0.5; echo fin`].join('\n'),
 steps:[
 {id:'md',type:'cmd',t:'RAID가 지금 어떤 상태인지 확인하세요',
  why:'“디스크 오류”라는 말만 듣고 바로 뽑으러 가면 안 됩니다. <b>데이터가 아직 안전한지, 얼마나 급한지</b>부터 알아야 합니다.',
  know:{t:'RAID 5가 하는 일',b:'<b>RAID</b>는 디스크 여러 개를 하나처럼 묶는 방법입니다. 하나가 고장 나도 서비스가 멈추지 않게 하려고 씁니다.<br><br><b>RAID 5</b>는 세 사람이 숙제를 나눠 하는 것과 비슷합니다. 두 사람은 문제를 풀고, 한 사람은 <b>합계</b>를 적어 둡니다. 한 사람이 결석해도 남은 답과 합계로 빠진 답을 계산할 수 있습니다. 이 합계를 <b>패리티(Parity)</b>라고 합니다. 실제로는 합계를 적는 역할을 세 디스크가 번갈아 맡습니다.<br><br>그래서 <b>한 개까지는 괜찮고, 두 개가 고장 나면 모두 잃습니다.</b><br><br>리눅스가 직접 묶은 RAID는 <code>/proc/mdstat</code>이라는 상태판에 나옵니다. md는 여러 디스크(multiple devices)라는 뜻입니다.'},
  hint:['리눅스의 RAID 상태판은 /proc 아래에 있는 파일입니다. 파일을 읽는 명령을 쓰면 됩니다.','cat으로 /proc/mdstat을 읽으세요. 더 자세히 보려면 sudo mdadm --detail /dev/md0입니다.'],
  cmd:'cat /proc/mdstat',parts:[['cat','파일 내용을 보여 준다'],['/proc','커널이 지금 상태를 알려 주는 특별한 폴더'],['/mdstat','RAID(md) 상태(status)']],
  ok:c=>has(c,/\[U_U\]|degraded/),
  read:[[/md0 : active raid5.*/,'md0이라는 RAID 5가 <b>아직 작동 중(active)</b>입니다. 디스크 이름 뒤의 <b>(F)는 고장(Failed)</b> 표시입니다.'],[/\[3\/2\]/,'원래 3개인데 지금 <b>2개만 정상</b>입니다.'],[/\[U_U\]/,'U는 정상(Up), 밑줄은 빠진 자리입니다. 정상이면 [UUU]입니다.'],[/State : .*degraded.*/,'degraded는 “작동은 하지만 여유가 없다”는 뜻입니다.'],[/faulty.*/,'고장 난 디스크입니다.']],
  q:{t:'지금 상황을 가장 정확하게 설명한 것은?',o:[
   ['서비스와 데이터는 아직 살아 있지만, 한 개만 더 고장 나면 모두 잃는다',1,'맞습니다. 이런 상태를 degraded라고 합니다. <b>당장 멈춘 것은 아니지만 급합니다.</b> 그리고 지금 멀쩡한 디스크를 잘못 뽑으면 그 순간 모두 잃습니다.'],
   ['RAID가 있으니 급하지 않다. 다음 정기 점검 때 바꾸면 된다',0,'지금은 보호막이 없는 상태입니다. 복구 중에는 남은 디스크도 많이 일하게 되어 또 고장 날 위험이 있습니다. 빨리 바꿔야 합니다.'],
   ['데이터를 이미 잃었으니 백업에서 되살려야 한다',0,'RAID 5는 하나까지 버팁니다. cat /srv/orders.txt를 쳐 보세요. 아직 읽힙니다.']]},
  end:'상태판은 sdc가 빠졌다고 말합니다. 그런데 <b>왜</b> 빠졌을까요? 디스크 고장일 수도, 선이 헐거운 것일 수도 있습니다. 근거를 찾습니다.'},
 {id:'log',type:'cmd',t:'왜 빠졌는지 커널 기록에서 찾으세요',
  why:'RAID는 “문제가 있어서 뺐다”는 결과만 알려 줍니다. <b>원인은 커널 기록</b>에 있습니다.',
  know:{t:'커널 로그(dmesg)',b:'<b>커널</b>은 하드웨어를 직접 다루는 리눅스의 핵심입니다. 디스크가 대답을 안 하거나 오류를 보내면 근무 일지처럼 적어 둡니다. 그 일지를 보는 명령이 <code>dmesg</code>입니다.<br><br>전부 읽지 않습니다. <b>언제, 어떤 부품, 무슨 오류</b>인지만 찾습니다. <code>-T</code>를 붙이면 사람이 읽는 시각으로 나옵니다.<br><br>일반 사용자로 치면 <code>Operation not permitted</code>가 나옵니다. 권한이 없다는 뜻이니 <code>sudo</code>를 붙입니다.'},
  hint:['커널이 남긴 기록에서 sdc가 나오는 줄만 골라 보세요.','sudo dmesg -T 뒤에 | grep sdc를 붙이면 됩니다.'],
  cmd:'sudo dmesg -T | grep sdc',parts:[['sudo dmesg','커널 기록을 본다'],['-T','읽을 수 있는 시각(Time)으로'],['|','결과를 다음 명령에 넘긴다'],['grep sdc','sdc가 든 줄만 고른다']],
  ok:c=>/dmesg/.test(c.cmd)&&has(c,/critical medium error|Disk failure on sdc/),
  read:[[/critical medium error, dev sdc.*/,'<b>가장 중요한 줄</b>입니다. medium은 기록하는 면을 뜻합니다. 디스크 표면에서 읽거나 쓰지 못했습니다.'],[/Sense Key : \S+/,'디스크가 스스로 보고한 오류 종류입니다. 0x3은 표면 오류(Medium Error)입니다.'],[/md\/raid:md0: Disk failure on sdc.*/,'RAID가 sdc를 고장으로 판단하고 <b>스스로 뺐다</b>는 기록입니다.']],
  q:{t:'이 기록으로 무엇을 말할 수 있을까요?',o:[
   ['sdc의 기록 면에서 오류가 났고, 그래서 RAID가 sdc를 뺐다',1,'맞습니다. 결과(RAID에서 빠짐)와 원인(표면 오류)이 이어졌습니다. 이런 식으로 <b>근거를 연결</b>하는 것이 진단입니다.'],
   ['RAID 프로그램에 버그가 있다',0,'RAID는 디스크가 보낸 오류를 받고 정상적으로 반응했습니다. 오류를 보낸 쪽은 디스크입니다.'],
   ['메모리가 부족해서 디스크를 못 읽었다',0,'메모리 부족이면 Out of memory라는 기록이 남습니다. 여기에는 dev sdc라고 디스크가 분명히 적혀 있습니다.']]},
  end:'sdc가 의심됩니다. 교체를 결정하기 전에 디스크 자신의 건강 기록도 봅니다. 근거가 두 개면 더 확실합니다.'},
 {id:'smart',type:'cmd',t:'sdc의 건강 기록을 확인하세요',
  why:'로그의 오류 한 번은 우연일 수도 있습니다. 디스크가 오래전부터 나빠지고 있었는지 보면 <b>교체해야 하는지</b> 판단할 수 있습니다.',
  know:{t:'SMART: 디스크의 건강검진표',b:'디스크는 스스로 건강 상태를 적어 둡니다. 이것이 <b>SMART</b>입니다.<br><br>디스크 표면은 아주 작은 칸(섹터)으로 나뉘어 있습니다. 칸이 상하면 예비 칸으로 바꿔 씁니다.<br>· <b>Reallocated</b> = 이미 예비 칸으로 바꾼 수<br>· <b>Pending</b> = 읽기가 불안해서 지켜보는 칸 수<br>· <b>Uncorrectable</b> = 끝내 읽지 못한 칸 수<br><br>새 디스크는 모두 0입니다. 볼 것은 맨 오른쪽 <b>RAW_VALUE</b>(실제 개수)입니다.'},
  hint:['디스크 건강 기록은 smartctl로 봅니다. 어떤 디스크인지도 적어야 합니다.','sudo smartctl -a /dev/sdc 입니다. 비교하려면 멀쩡한 /dev/sdb도 쳐 보세요.'],
  cmd:'sudo smartctl -a /dev/sdc',parts:[['sudo smartctl','디스크 건강 기록을 본다'],['-a','전부(all)'],['/dev/sdc','볼 디스크. /dev는 장치가 모인 폴더']],
  ok:c=>/smartctl/.test(c.cmd)&&has(c,/Reallocated_Sector_Ct.*1832/),
  read:[[/overall-health.*/,'전체 판정은 <b>PASSED(통과)</b>입니다. 여기서 멈추면 안 됩니다.'],[/Reallocated_Sector_Ct.*/,'상해서 예비 칸으로 바꾼 곳이 <b>1,832개</b>입니다. 정상 디스크는 0입니다.'],[/Current_Pending_Sector.*/,'읽기가 불안한 칸이 96개입니다.'],[/Offline_Uncorrectable.*/,'끝내 못 읽은 칸이 41개입니다.']],
  q:{t:'전체 판정은 PASSED인데, 교체해야 할까요?',o:[
   ['교체한다. 판정은 통과여도 상한 칸이 많고, 커널 오류와 RAID 고장이 함께 나타났다',1,'맞습니다. PASSED는 제조사가 정한 한계선을 아직 안 넘었다는 뜻일 뿐입니다. <b>여러 근거를 함께</b> 봐야 합니다.'],
   ['PASSED니까 정상이다. 다시 RAID에 넣으면 된다',0,'가장 흔한 실수입니다. 다시 넣으면 복구 중에 또 오류가 나서 더 위험해집니다.'],
   ['SMART를 초기화하면 숫자가 0이 되어 해결된다',0,'기록을 지운다고 상한 표면이 낫지 않습니다. 그리고 원인을 찾을 근거만 사라집니다.']]},
  end:'교체하기로 했습니다. 그런데 서버 앞에는 디스크가 네 개 있고, 어디에도 “sdc”라고 적혀 있지 않습니다.'},
 {id:'serial',type:'cmd',t:'뽑아야 할 디스크의 시리얼 번호를 알아내세요',
  why:'<b>이 실습에서 가장 중요한 단계입니다.</b> 지금 멀쩡한 디스크를 뽑으면 두 개가 빠진 것이 되어 데이터를 모두 잃습니다.',
  know:{t:'sdc는 실물 어디에도 적혀 있지 않습니다',b:'<code>sda</code>, <code>sdb</code>는 리눅스가 <b>켤 때 찾은 순서대로</b> 붙이는 이름입니다. 출석 번호와 같아서, 다시 켜면 바뀔 수 있습니다. 칸의 위치와도 상관이 없습니다. 세 번째 칸이 sdc라는 보장이 없습니다.<br><br><b>시리얼 번호</b>는 디스크마다 하나뿐이고, 디스크 라벨에도 인쇄되어 있습니다. 그래서 화면의 번호와 실물 라벨을 맞춰 볼 수 있습니다.<br><br>다만 라벨은 디스크 <b>몸통</b>에 있어, 꽂힌 채로는 안 보이는 서버가 많습니다. 그럴 때는 앞면에 붙여 둔 스티커, 칸 번호 기록, 위치 표시등을 켜는 도구로 칸을 먼저 확인합니다. <b>라벨을 보려고 멀쩡한 디스크를 뽑아 보면 안 됩니다.</b>'},
  hint:['연결된 디스크 목록을 보는 명령에, 보고 싶은 칸을 고르는 -o 옵션을 붙입니다.','lsblk -o 뒤에 NAME,SIZE,MODEL,SERIAL을 띄어쓰기 없이 적습니다.'],
  cmd:'lsblk -o NAME,SIZE,MODEL,SERIAL',parts:[['lsblk','디스크 목록 (list block devices)'],['-o','보여 줄 칸(output)을 고른다'],['NAME,SIZE,MODEL,SERIAL','이름, 크기, 모델, 시리얼. 쉼표 뒤에 띄어쓰기 없음']],
  ok:c=>/sdc/.test(c.out)&&/6000/.test(c.out)&&/lsblk|smartctl/.test(c.cmd),
  read:[[/sdc .*6000|Serial Number:\s+6000/,'<b>sdc의 시리얼 번호는 6000</b>입니다. 이 번호를 티켓에 적고 서버 앞으로 갑니다.'],[/└─md0.*/,'이 디스크 위에 md0(RAID)이 올라가 있다는 표시입니다.']],
  q:{t:'어떤 디스크를 뽑아야 하나요?',o:[
   ['라벨의 시리얼 번호가 6000인 디스크',1,'맞습니다. 화면, 티켓, 라벨의 번호 <b>세 개가 같을 때만</b> 뽑습니다.'],
   ['앞에서 세 번째 칸의 디스크. c는 세 번째 글자니까',0,'이 서버의 세 번째 칸에는 다른 디스크가 들어 있습니다. 이렇게 짐작으로 뽑다가 사고가 납니다.'],
   ['불빛이 빨간 디스크',0,'리눅스가 직접 묶은 소프트웨어 RAID는 디스크 불빛까지 바꿔 주지 않는 경우가 많습니다. 지금 서버 그림에도 모두 초록불입니다.']]},
  end:'뽑을 디스크를 정했습니다. 뽑기 전에 할 일이 두 가지 남았습니다.'},
 {id:'save',type:'cmd',t:'작업하기 전의 기록을 파일로 저장하세요',
  why:'디스크를 바꾸거나 서버를 다시 켜면 커널 기록이 밀리거나 사라집니다. 저장해 두지 않으면 나중에 <b>“왜 바꿨는지” 증명할 수 없습니다.</b> 현장에서 강조하는 습관입니다.',
  know:{t:'화면 대신 파일로 보내기 ( > )',b:'<code>&gt;</code>는 화면에 나올 내용을 <b>파일로 보내는 화살표</b>입니다. 같은 이름의 파일이 있으면 <b>덮어씁니다.</b> 뒤에 이어 붙이려면 <code>&gt;&gt;</code>를 씁니다.<br><br>화면에 아무것도 안 나오면 성공입니다. 리눅스는 잘되면 보통 말이 없습니다.'},
  hint:['2단계에서 쓴 커널 기록 명령의 결과를 화살표로 파일에 보내세요.','sudo dmesg -T > before.txt 처럼 적습니다. 파일 이름은 마음대로 정해도 됩니다.'],
  cmd:'sudo dmesg -T > before.txt',parts:[['sudo dmesg -T','커널 기록 전체를'],['>','화면 대신 파일로 보낸다'],['before.txt','저장할 파일 이름']],
  ok:c=>/dmesg.*(>|tee)\s*\S+/.test(c.cmd)&&c.code===0,
  read:[],quiet:'화면에 아무것도 안 나왔으면 저장된 것입니다. <code>ls -l</code>을 치면 파일이 보입니다.',
  end:'기록을 남겼습니다. 이제 RAID에서 sdc를 정식으로 뺍니다.'},
 {id:'rm',type:'cmd',t:'손으로 뽑기 전에, RAID에서 sdc를 빼세요',
  why:'RAID는 sdc를 고장으로 표시했지만 <b>아직 명단에는 올려 두고 있습니다.</b> 명단에서 먼저 지우고 뽑아야 리눅스가 혼란스러워하지 않습니다. 퇴사 처리를 하고 자리를 비우는 것과 같습니다.',
  know:{t:'mdadm: 소프트웨어 RAID 관리 도구',b:'<code>mdadm</code>은 리눅스가 직접 묶은 RAID를 관리합니다. <code>--manage</code>는 이미 있는 RAID를 관리하겠다는 뜻입니다.<br><br>· <code>--remove</code> 명단에서 뺀다<br>· <code>--add</code> 명단에 넣는다<br>· <code>--fail</code> 고장으로 표시한다<br><br>작동 중인 정상 디스크는 --remove가 거절됩니다. 실수를 막는 안전장치입니다. sdb로 시험해 보면 거절하는 문구를 볼 수 있습니다.'},
  hint:['mdadm으로 /dev/md0을 관리하면서 /dev/sdc를 제거(remove)합니다.','sudo mdadm --manage /dev/md0 --remove /dev/sdc'],
  cmd:'sudo mdadm --manage /dev/md0 --remove /dev/sdc',parts:[['sudo mdadm','RAID 관리 도구'],['--manage /dev/md0','md0이라는 RAID를 관리한다'],['--remove /dev/sdc','sdc를 명단에서 뺀다']],
  ok:c=>has(c,/hot removed \/dev\/sdc/),
  read:[[/hot removed \/dev\/sdc.*/,'켜 둔 채로(hot) 뺐다는 뜻입니다. 이제 물리적으로 뽑아도 됩니다.']],
  end:'이제 서버 앞으로 갑니다. 아래 그림의 디스크를 누르면 라벨을 볼 수 있습니다.'},
 {id:'swap',type:'act',t:'서버 그림에서 라벨을 확인하고 디스크를 교체하세요',
  why:'화면에서 확인한 시리얼 번호와 라벨을 맞춰 봅니다. 비슷하게 생긴 디스크가 네 개라 <b>위치로 짐작하지 않습니다.</b>',
  know:{t:'현장에서 디스크를 바꾸는 순서',b:'① 정전기 방지 손목띠를 찹니다.<br>② 앞면 스티커의 시리얼 번호를 티켓과 맞춥니다. 이 서버는 앞면에 붙어 있습니다.<br>③ 손잡이를 풀고 살짝 뽑은 뒤, 회전이 멈추도록 잠시 기다립니다.<br>④ 뽑은 디스크 몸통의 라벨로 한 번 더 확인합니다.<br>⑤ 새 디스크를 끝까지 밀어 넣고 손잡이를 잠급니다.<br><br><b>뽑은 디스크에는 고객 데이터가 남아 있습니다.</b> 책상 위에 두거나 밖으로 가져가면 안 되고, 정해진 절차로 안전하게 폐기합니다.'},
  hint:['디스크를 하나씩 눌러 라벨의 S/N을 읽어 보세요. 찾는 번호는 6000입니다.','두 번째 칸(1번)의 라벨이 6000입니다. 눌러서 “뽑고 새 디스크 넣기”를 고르세요.'],
  todo:'디스크를 눌러 라벨을 읽고, 맞는 것을 교체하세요.',end:'새 디스크를 넣었습니다. 끼웠다고 끝이 아니라, 리눅스가 알아보는지 확인합니다.'},
 {id:'see',type:'cmd',fresh:1,t:'리눅스가 새 디스크를 알아보는지 확인하세요',
  why:'덜 끼워졌거나 새 디스크가 불량이면 목록에 나타나지 않습니다. RAID에 넣기 전에 먼저 봅니다.',
  hint:['디스크 목록과 시리얼을 봤던 명령을 다시 치세요.','시리얼 번호가 바뀌었는지 봅니다.'],
  cmd:'lsblk -o NAME,SIZE,MODEL,SERIAL',parts:[['lsblk -o NAME,SIZE,MODEL,SERIAL','디스크 목록과 시리얼을 다시 본다']],
  ok:c=>/lsblk/.test(c.cmd)&&has(c,/sdc/),
  read:[[/sdc.*/,'sdc 자리에 새 디스크가 보입니다. <b>시리얼 번호가 6000에서 바뀌었습니다.</b> 아래에 md0이 없는 것은 아직 RAID에 안 넣었기 때문입니다.']],
  q:{t:'이번에는 새 디스크가 sdc라는 같은 이름을 받았습니다. 항상 그럴까요?',o:[
   ['아니다. sde처럼 다른 이름이 될 수도 있어서 매번 lsblk로 확인한다',1,'맞습니다. 이름은 그때그때 붙습니다. 확인하지 않고 예전 이름으로 명령을 치면 다른 디스크를 건드릴 수 있습니다.'],
   ['그렇다. 같은 칸에 꽂으면 항상 같은 이름이다',0,'칸과 이름은 연결되어 있지 않습니다. 비어 있는 이름을 다시 쓴 것뿐입니다.']]},
  end:'새 디스크가 보입니다. 이제 RAID에 넣어 빈자리를 채웁니다.'},
 {id:'add',type:'cmd',t:'새 디스크를 RAID에 넣으세요',
  why:'리눅스 소프트웨어 RAID는 보통 <b>새 디스크를 꽂기만 해서는 복구를 시작하지 않습니다.</b> 이 디스크를 써도 된다고 직접 알려 줘야 합니다. 하드웨어 RAID 카드는 자동으로 시작하는 경우가 많습니다.',
  hint:['뺄 때 쓴 명령에서 remove를 반대말로 바꾸세요.','sudo mdadm --manage /dev/md0 --add /dev/sdc'],
  cmd:'sudo mdadm --manage /dev/md0 --add /dev/sdc',parts:[['sudo mdadm --manage /dev/md0','md0을 관리한다'],['--add /dev/sdc','새 디스크를 명단에 넣는다. 넣는 순간 복구가 시작된다']],
  ok:c=>has(c,/added \/dev\/sdc/),read:[[/added \/dev\/sdc/,'명단에 들어갔습니다. 지금부터 다른 두 디스크의 내용으로 빠진 부분을 계산해 채웁니다.']],
  end:'복구가 시작됐습니다. 진행 상황을 봅니다.'},
 {id:'rebuild',type:'cmd',fresh:1,t:'복구가 끝날 때까지 지켜보세요',
  why:'복구 중에는 아직 보호막이 없습니다. 실제 서버에서는 몇 시간에서 며칠이 걸리기도 합니다. <b>끝난 것을 확인하기 전에는 티켓을 닫지 않습니다.</b>',
  know:{t:'리빌드(Rebuild)',b:'새 디스크에 빠진 내용을 채워 넣는 일을 <b>리빌드</b> 또는 recovery라고 합니다. 남은 디스크를 처음부터 끝까지 읽어야 해서 그동안 서버가 느려지고, 남은 디스크에도 부담이 큽니다.<br><br>같은 명령을 여러 번 쳐서 % 숫자가 올라가는 것을 보세요. ↑ 키를 누르면 방금 친 명령이 다시 나옵니다.'},
  hint:['1단계에서 본 RAID 상태판을 다시 보세요. 끝날 때까지 몇 번 반복합니다.','cat /proc/mdstat을 치고, [UUU]가 될 때까지 ↑와 Enter로 반복하세요.'],
  cmd:'cat /proc/mdstat',parts:[['cat /proc/mdstat','RAID 상태판을 다시 본다']],
  near:c=>/recovery =\s*([\d.]+%)/.test(c.out)?`복구가 ${c.out.match(/recovery =\s*([\d.]+%)/)[1]} 진행됐습니다. 아직 [UU_]처럼 빈자리가 있습니다. 조금 뒤에 ↑와 Enter로 다시 확인하세요.`:'',
  ok:c=>has(c,/\[UUU\]/)||/clean/.test(c.out)&&/mdadm/.test(c.cmd)&&!/degraded/.test(c.out),
  read:[[/\[3\/3\]/,'3개 중 3개가 정상입니다.'],[/\[UUU\]/,'빈자리가 없어졌습니다. 다시 하나가 고장 나도 버틸 수 있습니다.']],
  q:{t:'이제 티켓을 닫아도 될까요?',o:[
   ['된다. 다만 바꾼 디스크의 옛 시리얼과 새 시리얼, 복구 완료 시각을 적고, 뽑은 디스크를 폐기 절차로 넘긴다',1,'맞습니다. 고친 것, 확인한 것, 남은 디스크의 행방까지 적어야 끝입니다.'],
   ['된다. 고쳤으니 바로 닫는다',0,'고친 것은 맞지만 기록이 없습니다. 특히 <b>고객 데이터가 든 디스크를 어떻게 했는지</b> 남지 않으면 보안 사고로 이어질 수 있습니다.'],
   ['안 된다. 서버를 한 번 다시 켜 봐야 한다',0,'그럴 필요가 없습니다. 서비스 중인 서버를 끄면 오히려 새 장애가 됩니다. 디스크는 켜 둔 채로 바꿀 수 있는 부품입니다.']]},
  end:'고장 확인, 원인, 교체, 복구, 검증까지 모두 끝냈습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;
  if(p==='power')return x.say('bad','이 서버는 지금 서비스 중입니다. 디스크는 켜 둔 채로 바꿀 수 있으니 끄지 않습니다.');
  if(p.startsWith('bay:')){const b=h.bays[+p.slice(4)];
   if(b.sn!=='6000'&&!b.fresh)return x.say('bad',`<b>멈추세요.</b> 이 디스크의 라벨은 S/N ${b.sn}입니다. ${b.dev==='sda'?'운영체제가 들어 있는 디스크라 뽑으면 서버가 멈춥니다.':'정상으로 일하는 RAID 디스크입니다. 지금 뽑으면 두 개가 빠진 것이 되어 <b>데이터를 모두 잃습니다.</b>'} 티켓의 번호와 라벨을 다시 맞춰 보세요.`);
   if(b.fresh)return x.say('info','이미 새로 넣은 디스크입니다.');
   if(s!=='swap')return x.say('info',x.idx<x.at('swap')?'맞는 디스크입니다. 하지만 아직 뽑을 때가 아닙니다. 지금 할 일은 “'+x.step.t+'”입니다.':'이미 끝난 작업입니다.');
   b.busy=true;x.draw();return x.run(SWAP('sdc')+'\ncat /sys/block/sdc/device/serial').then(r=>{b.busy=false;b.fresh=true;b.sn=r.out.trim().split('\n').pop();x.run(SMART('sdc'));x.draw();x.done()})}},
 menu:p=>p.startsWith('bay:')?[['swap','뽑고 새 디스크 넣기']]:null,
 say30:'먼저 /proc/mdstat으로 RAID가 아직 버티는지 봅니다. dmesg에서 어떤 디스크에 무슨 오류가 났는지 찾고, smartctl로 상태를 확인합니다. 교체하기로 하면 lsblk로 시리얼 번호를 확인해 티켓, 실물 라벨과 맞춥니다. mdadm으로 RAID에서 뺀 뒤 교체하고, 새 디스크를 넣어 복구가 끝나는 것까지 확인합니다. 뽑은 디스크는 폐기 절차로 넘깁니다.',
 en:'First, I check the RAID status in /proc/mdstat to see if the data is still safe. Then I look for disk errors in dmesg and check the disk with smartctl. Before I pull the disk, I match the serial number on the screen, the ticket, and the label, and I remove the disk from the array with mdadm. After I replace it, I add the new disk and wait until the rebuild is finished. The old disk goes to the secure disposal process.',
 follow:[['복구 중에 디스크가 하나 더 고장 나면요?','RAID 5라면 데이터를 잃습니다. 그래서 디스크가 크고 많으면 <b>두 개까지 버티는 RAID 6</b>을 씁니다. 이때는 바로 담당자에게 알리고 백업에서 되살립니다.'],
  ['RAID가 있으면 백업은 필요 없나요?','필요합니다. RAID는 <b>디스크 고장</b>만 막아 줍니다. 실수로 지우거나 해킹당한 데이터는 모든 디스크에서 똑같이 사라집니다.'],
  ['하드웨어 RAID라면 무엇이 다른가요?','RAID 카드가 디스크를 묶어서 리눅스에는 하나로 보입니다. mdadm 대신 storcli 같은 제조사 도구로 칸 번호와 상태를 보고, 새 디스크를 꽂으면 자동으로 복구를 시작하는 경우가 많습니다.']],
 real:'dmesg, mdadm, lsblk, 복구 과정은 진짜 리눅스의 결과이고 smartctl은 모의입니다. 실제 현장에서는 회사의 절차서와 승인, 정해진 폐기 방법을 따릅니다. 이 순서는 아마존 내부 절차가 아니라 일반적인 흐름입니다.'},

// =====================================================================
{id:'link',cli:'③ 네트워크',name:'서버가 네트워크에서 사라졌습니다',tag:'선부터 보기',cmds:'ping, ip a, ethtool',
 ticket:{no:'T-1072',from:'자동 감시',sev:'높음',where:'C03 랙, 9번 칸',text:'server01이 10분 전부터 응답하지 않습니다. SSH도 ping도 되지 않습니다. 원격 관리 콘솔(BMC)로는 화면이 보입니다. 원인을 찾아 복구해 주세요.',sheet:[['시리얼 번호','SRV-9C4T22'],['서버 IP','10.20.12.47'],['게이트웨이','10.20.12.1'],['연결','eth0, 광케이블로 랙 위 스위치에 연결']]},
 note:'지금 보는 터미널은 SSH가 아니라 원격 관리 콘솔(BMC)로 들어온 화면입니다. 그래서 네트워크가 끊겨도 쓸 수 있습니다.',
 mem:256,view:'rear',
 hw:()=>({power:true,sn:'SRV-9C4T22',dimm:{},bays:[{sn:'2000',dev:'sda'}],ports:[{n:'eth3',lab:'포트 1',link:true},{n:'eth2',lab:'포트 2',link:false,empty:true},{n:'eth0',lab:'포트 3',link:false},{n:'eth1',lab:'포트 4',link:false,empty:true}]}),
 setup:h=>[DISKS(1),NET,DMI(h.sn,{A1:'1',A2:'2',B1:'3',B2:'4'}),SENSOR,SMART('default'),SERIALS,MODULE('-33.98','0.0004',1),`printf '#!/bin/sh\\nprintf "NIC statistics:\\\\n     rx_packets: 0\\\\n     tx_packets: 0\\\\n     rx_crc_errors: 0\\\\n     rx_errors: 0\\\\n"\\n' > /run/lab/stats_eth0; chmod +x /run/lab/stats_eth0`,`ip netns exec tor ip link set sw0 down; sleep 0.3`].join('\n'),
 steps:[
 {id:'ping',type:'cmd',t:'정말 통신이 안 되는지, 서버 쪽에서도 확인하세요',
  why:'티켓에는 “밖에서 서버가 안 보인다”고 되어 있습니다. <b>서버 안에서 밖을 봐도 안 되는지</b> 확인하면 문제가 어디쯤인지 좁힐 수 있습니다.',
  know:{t:'ping과 게이트웨이',b:'<code>ping</code>은 상대에게 “들려요?” 하고 묻고 대답을 기다리는 명령입니다.<br><br><b>게이트웨이</b>는 우리 동네의 출구입니다. 이 서버가 밖으로 나가려면 반드시 여기를 지납니다. 그래서 멀리 있는 곳보다 <b>가장 가까운 게이트웨이부터</b> 확인합니다. 여기조차 안 닿으면 먼 곳은 볼 필요가 없습니다.<br><br>리눅스의 ping은 멈추라고 할 때까지 계속합니다. <code>-c 3</code>을 붙이면 세 번만 합니다. 이미 시작했다면 <b>Ctrl+C</b>로 멈춥니다.'},
  hint:['티켓에 적힌 게이트웨이 주소로 신호를 보내 보세요.','ping -c 3 뒤에 10.20.12.1을 적습니다.'],
  cmd:'ping -c 3 10.20.12.1',parts:[['ping','신호를 보내 대답을 기다린다'],['-c 3','세 번(count)만'],['10.20.12.1','게이트웨이 주소']],
  ok:c=>/ping/.test(c.cmd)&&/10\.20\.12\.1\b/.test(c.cmd)&&has(c,/100% packet loss|Unreachable|unreachable/),
  read:[[/From 10\.20\.12\.47.*Unreachable/,'<b>10.20.12.47은 내 서버 자신의 주소</b>입니다. 상대가 거절한 것이 아닙니다. 내 서버가 같은 망에서 게이트웨이를 불러 봤지만(ARP) <b>아무도 대답하지 않았다</b>고 알려 주는 것입니다.'],[/\d+ packets transmitted.*/,'보낸 것 3개, 받은 것 0개, 손실 100%입니다.']],
  q:{t:'이 결과로 어디까지 말할 수 있을까요?',o:[
   ['가장 가까운 게이트웨이에도 못 닿으니, 내 서버와 스위치 사이를 먼저 봐야 한다',1,'맞습니다. 바로 옆집에도 못 가는 상황입니다. 멀리 있는 인터넷이나 다른 서버를 볼 필요가 없습니다.'],
   ['게이트웨이가 고장 났다',0,'그럴 수도 있지만 아직 모릅니다. 게이트웨이가 고장이면 같은 스위치의 다른 서버들도 함께 사라졌을 텐데, 티켓은 이 서버 하나입니다.'],
   ['게이트웨이의 방화벽이 ping을 막고 있다',0,'상대가 조용히 막으면 보통 대답 없이 시간만 지납니다. 여기서는 막기 이전에, 상대가 어디 있는지(ARP)조차 찾지 못했습니다.']]},
  end:'바로 옆에도 닿지 못합니다. 이제 내 서버의 네트워크 포트를 봅니다.'},
 {id:'ipa',type:'cmd',t:'네트워크 포트의 상태와 주소를 확인하세요',
  why:'원인은 크게 둘입니다. <b>주소 같은 설정 문제</b>이거나 <b>선 같은 물리 문제</b>입니다. 이 명령 하나로 둘을 한꺼번에 볼 수 있습니다.',
  know:{t:'OSI 아래 계층부터 보기',b:'네트워크는 건물과 같아서 아래층이 무너지면 위층은 소용이 없습니다.<br>· <b>1계층 물리</b>: 케이블, 불빛<br>· <b>2계층 데이터링크</b>: 같은 스위치 안에서 MAC 주소로 전달<br>· <b>3계층 네트워크</b>: IP 주소로 길 찾기<br>· <b>4계층 전송</b>: 포트 번호<br><br><code>ip a</code>에는 1계층의 신호(NO-CARRIER)와 3계층의 주소(inet)가 함께 나옵니다. <b>둘 다 문제라면 아래층부터</b> 고칩니다.'},
  hint:['주소(address)를 보는 ip 명령입니다. 한 글자로 줄여 쓸 수 있습니다.','ip a 입니다. eth0 부분을 보세요.'],
  cmd:'ip a',parts:[['ip','네트워크를 보고 바꾸는 명령'],['a','address를 줄인 것. 주소와 상태를 보여 준다']],
  ok:c=>/\bip\b/.test(c.cmd)&&has(c,/NO-CARRIER/),
  read:[[/eth0\S*: <[^>]*>/,'<b>NO-CARRIER</b>가 핵심입니다. 선에서 아무 신호도 들어오지 않는다는 뜻입니다. 맨 뒤의 UP은 “포트를 켜 두었다”는 설정일 뿐입니다.'],[/state DOWN/,'실제로는 연결이 끊긴 상태입니다. 설정은 UP인데 상태는 DOWN인 것이 단서입니다.'],[/inet 10\.20\.12\.47\/24/,'IP 주소는 <b>정상으로 들어 있습니다.</b> 설정 문제는 아닙니다.'],[/link\/ether \S+/,'이 포트의 MAC 주소입니다.']],
  q:{t:'주소는 있는데 NO-CARRIER입니다. 어느 쪽 문제일까요?',o:[
   ['1계층 물리 문제. 케이블, 광모듈, 상대 스위치 포트를 봐야 한다',1,'맞습니다. 주소를 아무리 고쳐도 선에서 신호가 안 들어오면 소용이 없습니다.'],
   ['3계층 문제. IP 주소를 다시 설정해야 한다',0,'inet 줄을 보면 티켓과 같은 주소가 들어 있습니다. 정상인 것을 고치면 문제가 하나 더 생깁니다.'],
   ['포트가 꺼져 있으니 ip link set eth0 up으로 켜면 된다',0,'꺽쇠 안에 UP이 있으니 이미 켜져 있습니다. 관리자가 끈 상태라면 UP이 없고 NO-CARRIER도 나오지 않습니다.']]},
  end:'선 문제로 좁혔습니다. 물리 상태를 더 자세히 보여 주는 도구를 씁니다.'},
 {id:'eth',type:'cmd',t:'eth0의 물리 연결 상태를 확인하세요',
  why:'같은 결론이라도 <b>다른 도구로 한 번 더</b> 확인하면 확실해집니다. 고친 뒤에 비교할 기준도 됩니다.',
  know:{t:'ethtool과 링크',b:'<code>ethtool</code>은 네트워크 포트의 <b>물리적인 상태</b>를 보는 도구입니다. 속도, 양방향 통신 여부(Duplex), 그리고 선 양쪽이 서로를 알아봤는지(Link)를 알려 줍니다.<br><br><b>링크(Link)</b>는 전화기의 “뚜-” 소리와 같습니다. 이 소리가 나야 전화를 걸 수 있습니다.'},
  hint:['ethtool 뒤에 포트 이름을 붙입니다.','sudo ethtool eth0. 맨 아래 줄을 보세요.'],
  cmd:'sudo ethtool eth0',parts:[['sudo ethtool','포트의 물리 상태를 본다'],['eth0','확인할 포트 이름']],
  ok:c=>/ethtool/.test(c.cmd)&&has(c,/Link detected: no/),
  read:[[/Link detected: no/,'<b>연결된 상대가 없다고 봅니다.</b> 선이 빠졌거나, 상대 포트가 꺼졌거나, 신호가 너무 약합니다.'],[/Speed: .*/,'포트의 속도입니다. 실제 장비에서는 링크가 없으면 Unknown으로 나옵니다. 가상 포트라 숫자가 남아 있습니다.']],
  end:'링크가 없습니다. 이 서버는 광케이블을 씁니다. 빛이 나가고 들어오는지 볼 수 있습니다.'},
 {id:'mod',type:'cmd',t:'광모듈의 빛 세기를 확인하세요',
  why:'광케이블은 빛으로 통신합니다. <b>나가는 빛과 들어오는 빛</b>을 따로 보면, 내 쪽 문제인지 상대 쪽 문제인지 가를 수 있습니다.',
  know:{t:'광모듈(SFP)과 dBm',b:'<b>광모듈(SFP)</b>은 전기 신호를 빛으로 바꾸는 작은 부품입니다. 포트에 꽂고, 거기에 광케이블을 꽂습니다.<br>· <b>Tx</b> = 내가 내보내는 빛 (Transmit)<br>· <b>Rx</b> = 들어오는 빛 (Receive)<br><br>세기는 <b>dBm</b>으로 나타냅니다. 0에 가까울수록 밝고 <b>숫자가 더 큰 음수일수록 어둡습니다.</b> 짧은 거리용은 대략 -1에서 -10 사이가 보통이고, -30 아래는 거의 깜깜한 것입니다. 정확한 기준은 모듈마다 다릅니다.<br><br><b>케이블 끝을 눈으로 들여다보면 안 됩니다.</b> 눈에 안 보이는 빛이라도 눈을 다치게 할 수 있습니다.'},
  hint:['ethtool에 모듈(module) 정보를 보는 옵션이 있습니다.','sudo ethtool -m eth0'],
  cmd:'sudo ethtool -m eth0',parts:[['sudo ethtool','포트의 물리 상태를 본다'],['-m','광모듈(module) 정보'],['eth0','확인할 포트']],
  ok:c=>/ethtool/.test(c.cmd)&&has(c,/-33\.98 dBm/),
  read:[[/Laser output power\s+:.*/,'<b>내보내는 빛(Tx)은 정상</b>입니다. 내 광모듈의 보내는 부분은 일하고 있습니다.'],[/Receiver signal average.*/,'<b>들어오는 빛(Rx)이 -33.98dBm</b>으로 거의 없습니다.'],[/Laser rx power low alarm\s+:.*/,'들어오는 빛이 너무 약하다는 경보가 켜졌습니다.']],
  q:{t:'내보내는 빛은 정상, 들어오는 빛은 거의 없습니다. 의심할 곳은?',o:[
   ['커넥터의 먼지나 덜 꽂힘, 케이블, 상대 광모듈과 포트, 또는 내 광모듈의 받는 부분',1,'맞습니다. 빛이 오는 길에서 막혔거나, 내 광모듈이 빛을 못 읽는 것입니다. 광모듈은 보내는 부분과 받는 부분이 따로라서, 보내는 쪽이 정상이어도 받는 쪽은 고장일 수 있습니다. 이 가운데 <b>가장 쉬운 것부터</b> 확인합니다.'],
   ['내 광모듈의 보내는 부분이 고장 나서 빛을 못 내고 있다',0,'그랬다면 Tx(output power)가 낮아야 합니다. 지금 Tx는 정상입니다.'],
   ['리눅스 드라이버를 다시 설치해야 한다',0,'드라이버가 광모듈의 값을 잘 읽어 오고 있습니다. 빛이 안 들어오는 것은 소프트웨어로 고칠 수 없습니다.']]},
  end:'현장으로 가야 합니다. 그런데 서버 뒤에는 포트가 네 개 있고, 어느 것이 eth0인지 적혀 있지 않습니다.'},
 {id:'blink',type:'act',t:'eth0의 불빛을 깜빡이게 해서, 실물 포트를 찾으세요',
  why:'잘못된 선을 뽑으면 멀쩡한 연결이 끊깁니다. 디스크의 시리얼 번호처럼, 포트도 <b>확실하게 확인하고</b> 만집니다.',
  know:{t:'포트 불빛으로 찾기',b:'<code>ethtool -p</code>는 그 포트의 불빛을 깜빡이게 합니다. 여러 사람 가운데 “이름 불리면 손 드세요” 하는 것과 같습니다.<br><br>이 명령은 멈추라고 할 때까지 계속 깜빡입니다. 그동안 터미널은 멈춘 것처럼 보이는데 정상입니다. 다 찾았으면 <b>Ctrl+C</b>로 끕니다.'},
  hint:['ethtool에는 포트를 눈으로 찾게 해 주는(identify) 옵션이 있습니다.','sudo ethtool -p eth0을 치고, 서버 그림에서 깜빡이는 포트를 누르세요. 끝나면 Ctrl+C입니다.'],
  cmd:'sudo ethtool -p eth0',parts:[['sudo ethtool','포트의 물리 상태를 다룬다'],['-p','불빛을 깜빡여 찾는다'],['eth0','찾을 포트']],
  todo:'명령을 친 뒤, 서버 그림에서 깜빡이는 포트를 누르세요.',end:'포트 3이 eth0입니다. 터미널에서 Ctrl+C를 눌러 깜빡임을 멈추세요.'},
 {id:'fix',type:'act',t:'가장 먼저 해 볼 조치를 고르세요',
  why:'의심되는 것은 여러 가지입니다. <b>빠르고, 싸고, 되돌릴 수 있는 것부터</b> 합니다. 비싼 부품을 먼저 바꾸면 원인도 모른 채 돈만 씁니다.',
  know:{t:'광케이블은 먼지에 약합니다',b:'빛이 지나는 길은 머리카락보다 가늡니다. <b>눈에 안 보이는 먼지 하나</b>로도 빛이 막힙니다. 그래서 광케이블 문제에서 첫 조치는 전용 도구로 커넥터를 닦고 “딸깍” 소리가 날 때까지 다시 꽂는 것입니다.<br><br>그래도 안 되면 케이블 → 광모듈 → 상대 포트 순서로 <b>하나씩</b> 바꿔 봅니다.'},
  hint:['가장 쉽고 돈이 안 드는 방법은 무엇일까요?','포트 3을 누르고 “커넥터를 닦고 다시 꽂기”를 고르세요.'],
  todo:'서버 그림의 포트 3을 누르고 할 일을 고르세요.',end:'포트에 초록불이 들어왔습니다. 눈으로 본 것은 단서일 뿐이고, 명령으로 확인합니다.'},
 {id:'v1',type:'cmd',fresh:1,t:'링크가 살아났는지 확인하세요',
  why:'문제를 발견한 명령으로 다시 확인합니다. 아래층부터 차례로, 먼저 1계층입니다.',
  hint:['3단계에서 본 명령을 다시 치세요.','sudo ethtool eth0. Link detected가 yes인지 봅니다.'],
  cmd:'sudo ethtool eth0',parts:[['sudo ethtool eth0','물리 연결 상태를 다시 본다']],
  ok:c=>/ethtool|ip/.test(c.cmd)&&has(c,/Link detected: yes|eth0\S*: <(?![^>]*NO-CARRIER)[^>]*LOWER_UP/),
  read:[[/Link detected: yes/,'선 양쪽이 서로를 알아봤습니다.'],[/LOWER_UP/,'아래층(물리)이 살아 있다는 뜻입니다.']],
  end:'링크가 살아났습니다. 하지만 빛이 <b>간신히</b> 들어와도 링크는 켜질 수 있습니다. 세기도 확인합니다.'},
 {id:'rx',type:'cmd',fresh:1,t:'들어오는 빛이 충분히 밝아졌는지 숫자로 확인하세요',
  why:'링크가 켜졌다고 다 나은 것은 아닙니다. 빛이 약한 채로 켜진 링크는 며칠 뒤 다시 끊깁니다. <b>고치기 전의 숫자와 비교</b>해야 정말 나아졌는지 알 수 있습니다.',
  hint:['빛 세기를 볼 때 쓴 명령을 다시 치세요.','sudo ethtool -m eth0. 고치기 전에는 -33.98 dBm이었습니다.'],
  cmd:'sudo ethtool -m eth0',parts:[['sudo ethtool -m eth0','광모듈의 빛 세기를 다시 본다']],
  ok:c=>/ethtool/.test(c.cmd)&&has(c,/-2\.61 dBm/),
  read:[[/Receiver signal average.*/,'-33.98에서 <b>-2.61 dBm</b>으로 밝아졌습니다. 내보내는 빛(-2.10)과 비슷한 정상 수준입니다.'],[/Laser rx power low alarm\s+:.*/,'빛이 약하다는 경보도 꺼졌습니다.']],
  end:'1계층은 완전히 정상입니다. 이제 실제로 통신이 되는지 봅니다.'},
 {id:'v2',type:'cmd',fresh:1,t:'게이트웨이까지 다시 통신되는지 확인하세요',
  why:'링크가 있어도 통신이 안 될 수 있습니다. <b>처음에 실패했던 것과 똑같은 시험</b>을 통과해야 끝입니다.',
  hint:['1단계에서 실패했던 명령입니다.','ping -c 3 10.20.12.1. 가끔 끊기는지도 보려면 -c 10으로 늘려 보세요.'],
  cmd:'ping -c 3 10.20.12.1',parts:[['ping -c 3 10.20.12.1','게이트웨이에 세 번 신호를 보낸다']],
  ok:c=>/ping/.test(c.cmd)&&has(c,/ 0% packet loss/),
  read:[[/64 bytes from.*/,'게이트웨이가 대답했습니다. time은 걸린 시간입니다.'],[/\d+ packets transmitted.*/,'손실 0%입니다. 보낸 만큼 모두 돌아왔습니다.']],
  q:{t:'마무리로 가장 좋은 것은?',o:[
   ['원인과 조치, 전후 빛 세기를 적고, 다시 끊기는지 지켜봐 달라고 남긴다',1,'맞습니다. 닦아서 고쳐진 것이라면 다시 나빠질 수 있습니다. 숫자를 남겨 두면 다음에 비교할 수 있습니다.'],
   ['혹시 모르니 광모듈과 케이블도 모두 새것으로 바꾼다',0,'이미 고쳐졌습니다. 멀쩡한 부품을 바꾸면 비용이 들고, 진짜 원인이 무엇이었는지도 흐려집니다.'],
   ['ping이 되니 바로 닫는다',0,'기록이 없으면 같은 포트에서 또 문제가 생겼을 때 처음부터 다시 찾아야 합니다.']]},
  end:'네트워크가 돌아왔습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;
  if(p==='power')return x.say('bad','선 문제는 서버를 끄지 않고 고칠 수 있습니다. 끄면 원인을 볼 화면도 사라집니다.');
  if(p.startsWith('port:')){const t=h.ports[+p.slice(5)];
   if(s==='blink'){if(!x.blink)return x.say('info','아직 깜빡이는 포트가 없습니다. 짐작으로 고르지 말고, 터미널에서 불빛을 깜빡이게 하는 명령을 먼저 치세요.');
    if(t.n!=='eth0')return x.say('bad',`${t.lab}은 깜빡이지 않습니다. ${t.link?'지금 잘 쓰고 있는 다른 연결입니다. 뽑으면 새 장애가 생깁니다.':'비어 있는 포트입니다.'}`);
    x.found=true;x.draw();return x.done()}
   if(t.n!=='eth0')return x.say('bad',`${t.lab}은 eth0이 아닙니다. ${t.link?'잘 되고 있는 연결을 건드리면 새 장애가 됩니다.':'비어 있는 포트입니다.'}`);
   if(s!=='fix')return x.say('info',x.idx<x.at('fix')?'아직 만질 때가 아닙니다. 지금 할 일은 “'+x.step.t+'”입니다.':'이미 고친 포트입니다.');
   const no={cable:'케이블을 새로 까는 데는 시간이 걸리고, 다른 선까지 건드리게 됩니다. 먼저 닦고 다시 꽂아 본 뒤에 해도 늦지 않습니다.',sfp:'광모듈의 받는 부분이 고장일 수도 있어 나중에는 바꿔 볼 수 있습니다. 하지만 그 전에 돈이 안 드는 더 쉬운 방법이 남아 있습니다.',nic:'네트워크 카드를 바꾸려면 서버를 꺼야 합니다. 그런데 카드가 고장이라는 근거가 없습니다.'}[a];
   if(no)return x.say('bad',no);
   return x.run(MODULE('-2.61','0.5483',0)+'\nip netns exec tor ip link set sw0 up; sleep 0.5').then(()=>{t.link=true;x.draw();x.done()})}},
 menu:(p,x)=>p.startsWith('port:')&&x.step?.id!=='blink'?[['clean','커넥터를 닦고 다시 꽂기'],['cable','케이블을 새것으로 교체'],['sfp','광모듈 교체'],['nic','네트워크 카드 교체']]:null,
 say30:'아래 계층부터 봅니다. 게이트웨이에 ping이 안 되면 ip a로 주소와 포트 상태를 봅니다. 주소는 있는데 NO-CARRIER면 물리 문제입니다. ethtool로 링크를, ethtool -m으로 광모듈의 빛 세기를 확인합니다. 들어오는 빛이 약하면 커넥터를 닦고 다시 꽂은 뒤 케이블, 광모듈, 상대 포트를 하나씩 확인합니다. 마지막에 링크, 빛 세기, ping을 다시 확인합니다.',
 en:'I start from the physical layer. If I can’t ping the gateway, I check the port with ip a. If it says NO-CARRIER, it’s a physical problem. I use ethtool to check the link and the optical power. If the receive power is low, I clean and reseat the connector first, then try the cable, the transceiver, and the switch port, one at a time.',
 follow:[['ping이 안 되면 무조건 선 문제인가요?','아닙니다. 선이 정상이면 IP 주소, 게이트웨이 설정, 상대 서버 전원, 방화벽을 차례로 봅니다. ping만 막아 둔 곳도 많아서 다른 방법으로도 확인합니다.'],
  ['같은 스위치의 서버가 한꺼번에 끊기면요?','서버 한 대의 문제가 아닙니다. 스위치나 스위치의 전원, 위쪽 연결을 의심하고 <b>영향 범위를 먼저 알립니다.</b> 서버를 하나씩 보지 않습니다.'],
  ['싱글모드와 멀티모드는 무엇이 다른가요?','싱글모드는 빛의 길이 가늘어 먼 거리, 멀티모드는 굵어서 짧은 거리에 씁니다. 케이블과 광모듈의 종류가 서로 맞아야 합니다.']],
 real:'ping, ip, ethtool의 링크 상태는 진짜이고, 광모듈의 빛 세기와 포트 불빛은 모의입니다. 포트 이름 뒤의 @if2는 가상 포트라서 붙는 표시로, 실제 서버에는 없습니다.'},

// =====================================================================
{id:'slow',cli:'④ 부하',name:'서버가 느려졌습니다',tag:'원인 가려내기',cmds:'uptime, top, iostat',
 ticket:{no:'T-1090',from:'서비스 담당자',sev:'보통',where:'B11 랙, 5번 칸',text:'오후부터 server01이 눈에 띄게 느립니다. 프로그램은 바꾼 적이 없습니다. 하드웨어 문제인지 봐 주세요.',sheet:[['시리얼 번호','SRV-6F1W35'],['CPU','1개'],['/data','밤마다 백업을 받는 디스크. RAID 아님']]},
 note:'부하는 진짜로 쌓이고 있습니다. 시간이 지나면 숫자가 조금씩 올라갑니다.',
 mem:256,view:'front',
 hw:()=>({power:true,sn:'SRV-6F1W35',dimm:{},bays:[{sn:'2000',dev:'sda'},{sn:'8000',dev:'sdd'},{sn:'4000',dev:'sdb'},{sn:'6000',dev:'sdc'}],ports:[{n:'eth0',link:true}]}),
 setup:h=>[DISKS(4),NET,DMI(h.sn,{A1:'1',A2:'2',B1:'3',B2:'4'}),SENSOR,SMART('default'),SMART('sdd',{r:412,c:228,u:17,t:41}),SERIALS,
 `for d in sdb sdc sdd; do mkfs.ext4 -q -F /dev/$d; done; mkdir -p /srv /data; mount /dev/sdb /srv; mount /dev/sdd /data; dd if=/dev/zero of=/data/backup.img bs=64k count=120 2>/dev/null; echo "백업 파일" > /data/README; sync`,
 FAULT(3,['0x28'],-4),`dd if=/data/backup.img of=/dev/null bs=64k iflag=direct 2>/dev/null; dd if=/data/backup.img of=/dev/null bs=64k iflag=direct 2>/dev/null
echo 45 > /sys/bus/pseudo/drivers/scsi_debug/delay
cat > /run/lab/backup-sync <<'X'
#!/bin/sh
while [ -e /run/lab/busy ]; do dd if=/data/backup.img of=/dev/null bs=64k iflag=direct 2>/dev/null; done
X
chmod +x /run/lab/backup-sync; touch /run/lab/busy; for i in 1 2 3 4 5 6; do setsid /run/lab/backup-sync >/dev/null 2>&1 </dev/null & done; sleep 1`].join('\n'),
 steps:[
 {id:'up',type:'cmd',t:'서버가 얼마나 바쁜지 확인하세요',
  why:'“느리다”는 느낌입니다. 고치려면 <b>숫자로 바꿔야</b> 합니다. 정말 바쁜지, 언제부터인지부터 봅니다.',
  know:{t:'부하(Load Average)',b:'매장 계산대를 떠올려 보세요. <b>계산 중인 손님과 줄 선 손님을 합친 수</b>가 부하입니다. 계산대는 CPU 코어입니다.<br><br>계산대가 1개인데 부하가 5라면, 계산 중이거나 기다리는 손님이 모두 5명이라는 뜻입니다. 여기에는 <b>창고(디스크)에서 물건이 오기를 기다리는 손님</b>도 들어갑니다. 그래서 부하는 <b>코어 수와 비교</b>해야 뜻이 있습니다. 이 서버는 코어가 1개입니다.<br><br>숫자 세 개는 왼쪽부터 <b>최근 1분, 5분, 15분</b>의 평균입니다. 왼쪽이 더 크면 점점 바빠지는 중, 작으면 나아지는 중입니다.'},
  hint:['켜진 시간(up time)과 부하를 한 줄로 보여 주는 명령입니다.','uptime 입니다. 옵션은 필요 없습니다.'],
  cmd:'uptime',parts:[['uptime','켜진 시간과 부하를 한 줄로 본다']],
  ok:c=>has(c,/load average: [\d.]+/),
  read:[[/up\s+[^,]+/,'켜진 지 얼마나 됐는지입니다. 예상보다 짧으면 <b>몰래 재부팅된 것</b>이라 그것부터 조사합니다. 여기서는 방금 켠 연습 서버라 짧습니다.'],[/load average: .*/,'왼쪽부터 최근 1분, 5분, 15분 평균입니다. 1분 값이 가장 크면 <b>점점 심해지는 중</b>입니다.']],
  q:{t:'코어가 1개인 서버에서 부하가 5라면 무슨 뜻일까요?',o:[
   ['처리 중이거나 기다리는 일이 평균 5개다. 코어보다 많아서 일이 밀려 있다',1,'맞습니다. 다만 부하만으로는 <b>무엇을 기다리는지</b> 알 수 없습니다. CPU일 수도, 디스크일 수도 있습니다.'],
   ['CPU를 5% 쓰고 있다',0,'퍼센트가 아니라 개수입니다. 하고 있거나 기다리는 일의 평균 개수입니다.'],
   ['CPU를 500% 쓰고 있으니 CPU를 바꿔야 한다',0,'부하에는 <b>디스크를 기다리는 일</b>도 들어갑니다. CPU는 한가한데 부하만 높을 수도 있습니다. 바로 다음에 확인합니다.']]},
  end:'할 일이 밀려 있습니다. 그런데 무엇을 기다리는 줄일까요? CPU인지 디스크인지 나눠 봐야 합니다.'},
 {id:'top',type:'cmd',t:'CPU가 바쁜지, 디스크를 기다리는지 가려내세요',
  why:'여기서 길이 둘로 갈립니다. <b>CPU가 바쁘면 대부분 프로그램 문제</b>라서, 과열이 아닌지만 확인하고 담당팀에 넘깁니다. <b>디스크를 기다리면 하드웨어 문제</b>일 수 있어 DCO가 계속 봅니다.',
  know:{t:'top의 %Cpu(s) 줄 읽기',b:'<code>top</code>은 계속 바뀌는 화면입니다. <b>q를 누르면 나옵니다.</b> 셋째 줄 <code>%Cpu(s)</code>만 보면 됩니다.<br>· <b>us</b> = 프로그램이 일하는 시간 (user)<br>· <b>sy</b> = 커널이 일하는 시간 (system)<br>· <b>id</b> = 쉬는 시간 (idle)<br>· <b>wa</b> = <b>디스크 대답을 기다리느라 노는 시간</b> (wait)<br><br>계산대 직원이 일은 안 하고 창고에서 물건이 오기만 기다리는 상황이 wa입니다. 창고가 느린 것이지 직원이 느린 것이 아닙니다.'},
  hint:['실시간으로 보여 주는 화면입니다. 이름이 “맨 위”라는 뜻입니다.','top을 치고 %Cpu(s) 줄에서 us와 wa를 비교하세요. 다 봤으면 q를 누릅니다.'],
  cmd:'top',parts:[['top','지금 바쁜 순서대로 실시간으로 본다. q를 누르면 나간다']],
  ok:c=>/\btop\b/.test(c.cmd)&&/[\d.]+\s*wa/.test(c.out),
  pick:c=>c.out.slice(c.out.lastIndexOf('%Cpu')),
  read:[[/%Cpu\(s\):.*/,'us(프로그램)와 wa(디스크 기다림)를 비교합니다. <b>wa가 훨씬 큽니다.</b>'],[/\d+ d-sleep|\bD\b.*/,'d-sleep은 디스크 대답을 기다리며 멈춰 있는 일(D 상태)의 수입니다. 이 칸이 없는 리눅스도 많습니다. 그때는 아래 목록의 S 칸에 D로 나옵니다.']],
  q:{t:'avail Mem은 넉넉한데 us는 낮고 wa는 높습니다. 무슨 뜻일까요?',o:[
   ['CPU는 할 일이 없고, 디스크가 늦게 대답해서 모두 기다리고 있다',1,'맞습니다. 이럴 때 CPU를 더 좋은 것으로 바꿔도 빨라지지 않습니다. 느린 디스크를 찾아야 합니다.'],
   ['CPU가 너무 바쁘다',0,'바쁘면 us나 sy가 높아야 합니다. wa는 CPU가 <b>놀면서 기다리는</b> 시간입니다.'],
   ['메모리가 부족하다',0,'메모리가 모자라 디스크를 빌려 쓸 때(swap)도 wa가 높아지므로 좋은 의심입니다. 하지만 지금은 avail Mem이 충분히 남아 있어 원인이 아닙니다.']]},
  end:'디스크를 기다리고 있습니다. 그런데 디스크가 네 개입니다. 어느 것일까요?'},
 {id:'io',type:'cmd',t:'어느 디스크가 느린지 찾으세요',
  why:'“디스크가 느리다”로는 고칠 수 없습니다. <b>범인 하나</b>를 찾아야 합니다. 디스크마다 따로 재는 명령이 있습니다.',
  know:{t:'await: 대답을 기다린 시간',b:'<code>iostat</code>은 디스크마다 얼마나 읽고 쓰는지, 얼마나 기다렸는지를 보여 줍니다. 볼 것은 <b>r_await</b>와 <b>w_await</b>입니다.<br><br>await는 “주문하고 받을 때까지 걸린 시간”이고 단위는 <b>1000분의 1초(ms)</b>입니다. 보통 SSD는 1ms 안팎, 회전하는 하드디스크는 10ms 안팎입니다.<br><br><b>첫 번째 표는 보지 않습니다.</b> 켜진 뒤 전체의 평균이라 지금 상황이 아닙니다. 두 번째 표부터가 지금 값입니다.'},
  hint:['입출력(I/O) 통계(stat)를 보는 명령입니다. 1초마다 새로 보게 하세요.','iostat -xz 1 3은 1초 간격으로 세 번 보여 줍니다. 마지막 표를 보세요.'],
  cmd:'iostat -xz 1 3',parts:[['iostat','디스크별 입출력 통계'],['-x','자세히 (extended). await가 나온다'],['-z','쉬는 디스크는 빼고'],['1 3','1초마다, 세 번']],
  ok:c=>/iostat/.test(c.cmd)&&/sdd/.test(c.out)&&/await/.test(c.out),
  near:c=>/iostat/.test(c.cmd)?'await 칸이 안 보입니다. -x를 붙이면 자세히 나옵니다.':'',
  pick:c=>c.out.slice(c.out.lastIndexOf('Device')),
  read:[[/^Device.*$/m,'칸이 많지만 r_await(읽을 때 기다린 시간)만 찾으면 됩니다.'],[/^sdd.*$/m,'마지막 표에 <b>sdd만</b> 나옵니다. 한 번 읽을 때마다 수십에서 수백 ms를 기다리고 있습니다.']],
  q:{t:'마지막 표에서 알 수 있는 것은?',o:[
   ['다른 디스크는 조용하고, sdd만 대답이 매우 느리다',1,'맞습니다. 범인을 하나로 좁혔습니다. 다만 <b>느린 이유</b>는 아직 모릅니다. 일이 많아서일 수도, 고장 나는 중일 수도 있습니다.'],
   ['네 개가 모두 느리니 서버 전체를 바꿔야 한다',0,'-z를 붙여서 쉬는 디스크는 표에 안 나옵니다. 나온 것은 sdd 하나입니다.'],
   ['sdd가 가장 많이 일하니 가장 좋은 디스크다',0,'많이 일하는 것과 빨리 대답하는 것은 다릅니다. await가 크면 느리다는 뜻입니다.']]},
  end:'sdd로 좁혔습니다. 바빠서 느린지, 고장 나서 느린지는 커널 기록이 알려 줍니다.'},
 {id:'log',type:'cmd',t:'sdd에 오류 기록이 있는지 확인하세요',
  why:'느린 것만으로는 교체할 근거가 부족합니다. 일이 몰린 것뿐이라면 디스크를 바꿔도 똑같이 느립니다. <b>오류까지 있어야</b> 고장이라고 말할 수 있습니다.',
  know:{t:'느린 디스크가 고장의 신호인 이유',b:'디스크는 잘 안 읽히는 칸을 만나면 <b>포기하지 않고 여러 번 다시 읽습니다.</b> 그동안 다른 일은 모두 기다립니다. 그래서 완전히 고장 나기 전에 먼저 느려집니다.<br><br>글씨가 흐릿한 책을 읽을 때 같은 줄을 몇 번씩 다시 읽느라 느려지는 것과 같습니다.'},
  hint:['하드웨어 오류는 커널 기록에 남습니다. sdd가 든 줄만 골라 보세요.','sudo dmesg -T | grep sdd'],
  cmd:'sudo dmesg -T | grep sdd',parts:[['sudo dmesg -T','커널 기록을 시각과 함께 본다'],['| grep sdd','sdd가 든 줄만 고른다']],
  ok:c=>/dmesg/.test(c.cmd)&&has(c,/critical medium error, dev sdd/),
  read:[[/critical medium error, dev sdd.*/,'디스크의 기록 면을 읽지 못했습니다. <b>느려진 원인이 디스크 고장</b>이라는 근거입니다.'],[/op 0x0:\(READ\)/,'읽는 중에 난 오류입니다.']],
  q:{t:'지금까지의 근거를 이으면?',o:[
   ['부하가 높다 → CPU가 아니라 디스크 대기다 → sdd만 느리다 → sdd에 읽기 오류가 있다',1,'맞습니다. 이렇게 <b>한 걸음씩 좁혀 가는 이야기</b>가 면접에서 보여 줘야 할 답입니다.'],
   ['서버가 느리다 → sdd를 바꾼다',0,'결론은 같아도 중간이 비어 있습니다. “왜 sdd인가요?”라는 꼬리 질문에 답할 수 없습니다.'],
   ['부하가 높다 → CPU를 바꾼다',0,'wa가 높았던 것을 떠올려 보세요. CPU는 기다리고만 있었습니다.']]},
  end:'원인을 찾았습니다. 하지만 바로 뽑으면 안 됩니다. 이 디스크는 RAID가 아니라서 <b>대신할 짝이 없습니다.</b>'},
 {id:'ask',type:'act',t:'뽑기 전에 무엇을 해야 할지 정하세요',
  why:'RAID 5라면 하나를 뽑아도 데이터가 남습니다. 이 디스크는 혼자입니다. 뽑는 순간 <b>안에 있는 데이터가 함께 사라집니다.</b>',
  know:{t:'기술 문제와 결정 문제',b:'고장 난 부품을 찾는 것은 DCO의 일입니다. 하지만 <b>데이터를 버려도 되는지는 데이터 주인이 결정</b>합니다.<br><br>이렇게 내 권한을 넘는 일을 알맞은 사람에게 넘기는 것을 <b>에스컬레이션</b>이라고 합니다. 못해서 넘기는 것이 아니라 절차입니다. 넘길 때는 <b>확인한 사실, 내 판단, 필요한 결정</b>을 함께 적어야 상대가 바로 답할 수 있습니다.'},
  hint:['이 디스크의 데이터를 책임지는 사람은 누구일까요?','아래에서 “서비스 담당자에게 확인 요청”을 고르세요.'],
  todo:'할 일을 고르세요.',
  choices:[['pull','sdd를 바로 뽑고 새것으로 바꾼다'],['ask','서비스 담당자에게 근거를 보내고, 교체해도 되는지 확인을 요청한다'],['reboot','서버를 다시 켜 본다']],
  end:'담당자의 답: “지난주 백업본이라 새 디스크로 바꿔도 됩니다. 백업 작업은 멈췄습니다. 연결만 풀고 진행해 주세요.”'},
 {id:'um',type:'cmd',t:'디스크와 폴더의 연결을 푸세요',
  why:'버릴 디스크라도 연결한 채로 뽑으면, 그 폴더를 쓰던 프로그램이 멈추거나 새 디스크를 넣었을 때 꼬일 수 있습니다. USB를 뽑기 전에 “안전하게 제거”를 누르는 것과 같습니다.',
  know:{t:'마운트와 언마운트',b:'리눅스는 디스크를 <b>폴더에 연결</b>해서 씁니다. 이것을 마운트(mount)라고 합니다. 이 서버에서는 sdd가 <code>/data</code>에 연결되어 있습니다. 연결을 푸는 명령이 <code>umount</code>입니다. n이 없는 것에 주의하세요.<br><br><code>target is busy</code>가 나오면 누군가 아직 그 폴더를 쓰고 있다는 뜻입니다. 내가 /data 안에 들어가 있어도 나옵니다. <code>cd</code>로 나온 뒤 다시 하세요.'},
  hint:['mount의 반대입니다. 철자에 주의하세요.','sudo umount /data'],
  cmd:'sudo umount /data',parts:[['sudo umount','연결을 푼다 (n이 없음)'],['/data','연결된 폴더']],
  ok:c=>/umount/.test(c.cmd)&&c.code===0,near:c=>/busy/.test(c.out)?'아직 누군가 /data를 쓰고 있습니다. 내가 그 폴더 안에 있다면 cd를 쳐서 나온 뒤 다시 해 보세요.':'',
  read:[],quiet:'아무 말이 없으면 성공입니다. <code>lsblk</code>를 치면 sdd 옆의 /data가 사라진 것을 볼 수 있습니다.',
  end:'이제 뽑아도 안전합니다. 어떤 디스크인지 시리얼 번호로 확인합니다.'},
 {id:'sn',type:'cmd',t:'뽑을 디스크의 시리얼 번호를 확인하세요',
  why:'sdd가 네 번째 칸에 있다는 보장은 없습니다. 이름은 리눅스가 붙인 것이고, 실물에는 시리얼 번호만 적혀 있습니다.',
  hint:['디스크 목록에서 시리얼 번호 칸까지 보이게 하세요.','lsblk -o NAME,SIZE,SERIAL,MOUNTPOINT'],
  cmd:'lsblk -o NAME,SIZE,SERIAL,MOUNTPOINT',parts:[['lsblk -o','디스크 목록에서 보고 싶은 칸을 고른다'],['NAME,SIZE,SERIAL,MOUNTPOINT','이름, 크기, 시리얼, 연결된 폴더']],
  ok:c=>/lsblk|smartctl/.test(c.cmd)&&has(c,/sdd|8000/,/8000/),
  read:[[/sdd.*/,'<b>sdd의 시리얼은 8000</b>입니다. 뒤에 연결된 폴더가 없으니 연결도 풀렸습니다.']],
  end:'서버 그림에서 S/N 8000을 찾으세요.'},
 {id:'swap',type:'act',t:'라벨을 확인하고 디스크를 교체하세요',
  why:'화면의 번호와 실물 라벨이 같을 때만 뽑습니다.',
  hint:['디스크를 하나씩 눌러 라벨을 읽어 보세요.','두 번째 칸(1번)의 라벨이 8000입니다.'],
  todo:'서버 그림에서 디스크를 눌러 라벨을 읽고, 맞는 것을 교체하세요.',end:'새 디스크를 넣었습니다. 이제 정말 빨라졌는지 봅니다.'},
 {id:'v',type:'cmd',fresh:1,t:'서버가 정말 나아졌는지 확인하세요',
  why:'“디스크를 바꿨다”가 목표가 아니라 <b>“느린 것이 해결됐다”</b>가 목표였습니다. 처음에 이상했던 값을 다시 봅니다.',
  know:{t:'부하는 천천히 내려갑니다',b:'부하는 평균이라서 바로 0이 되지 않습니다. 지금은 <b>1분 값이 먼저</b> 내려가고 15분 값은 나중에 내려갑니다. 세 숫자의 순서가 처음과 반대가 됩니다.<br><br>바로 알고 싶으면 top의 wa를 봅니다. wa는 지금 이 순간의 값입니다.'},
  hint:['지금 이 순간의 디스크 기다림을 보여 주는 화면을 다시 여세요.','top을 치고 wa가 0에 가까운지 본 뒤 q로 나옵니다.'],
  cmd:'top',parts:[['top','wa가 내려갔는지 다시 본다. q로 나간다']],
  ok:c=>{const m=[...c.out.matchAll(/([\d.]+)\s*wa/g)].pop();return /\btop\b/.test(c.cmd)&&m&&+m[1]<15},
  near:c=>/\btop\b/.test(c.cmd)?'아직 wa가 높게 나왔습니다. 몇 초 뒤에 다시 보세요.':/uptime/.test(c.cmd)?'부하는 평균이라 천천히 내려갑니다. 지금 이 순간을 보려면 top의 wa를 보세요.':'',
  pick:c=>c.out.slice(c.out.lastIndexOf('%Cpu')),
  read:[[/%Cpu\(s\):.*/,'<b>wa가 0에 가까워졌습니다.</b> 더는 디스크를 기다리지 않습니다.']],
  q:{t:'담당자에게 무엇을 전해야 할까요?',o:[
   ['원인(sdd 읽기 오류), 조치(교체), 확인(wa가 내려감), 그리고 새 디스크는 비어 있고 /data에 연결되지 않았으니 포맷과 연결을 한 뒤 백업을 다시 받아야 한다는 것',1,'맞습니다. 특히 마지막이 중요합니다. 말하지 않으면 담당자는 백업이 있다고 믿습니다. 게다가 연결 안 된 /data에 백업을 받으면 <b>운영체제 디스크가 가득 차</b> 서버가 멈출 수도 있습니다.'],
   ['고쳤다는 것만 알리면 된다',0,'새 디스크가 비어 있다는 사실을 모르면, 나중에 백업이 필요할 때 큰 사고가 됩니다.'],
   ['CPU를 더 좋은 것으로 바꾸라고 권한다',0,'CPU는 원인이 아니었습니다. 근거 없는 권유는 신뢰를 잃습니다.']]},
  end:'느린 원인을 찾아 해결했습니다.'}],
 on(x,p,a){const h=x.hw,s=x.step?.id;
  if(p==='power')return x.say('bad','다시 켜면 잠깐 나아진 것처럼 보일 수 있습니다. 하지만 원인은 그대로이고, 근거가 될 기록만 사라집니다.');
  if(p==='choice'){if(a==='ask')return x.run('rm -f /run/lab/busy; sleep 0.6; pkill -f backup-sync; echo ok').then(()=>x.done());
   return x.say('bad',a==='pull'?'이 디스크는 RAID가 아닙니다. 뽑으면 백업 데이터가 함께 사라지는데, 버려도 되는 데이터인지 아직 모릅니다.':'다시 켜도 상한 디스크는 낫지 않습니다. 켜는 동안 서비스가 멈추고, 최악의 경우 다시 켜지지 않을 수도 있습니다.')}
  if(p.startsWith('bay:')){const b=h.bays[+p.slice(4)];
   if(b.fresh)return x.say('info','이미 새로 넣은 디스크입니다.');
   if(b.sn!=='8000')return x.say('bad',`<b>멈추세요.</b> 이 디스크의 라벨은 S/N ${b.sn}이고, 정상으로 일하는 ${b.dev}입니다. 찾는 번호와 다시 맞춰 보세요.`);
   if(s!=='swap')return x.say('info',x.idx<x.at('swap')?'맞는 디스크입니다. 하지만 아직 뽑을 때가 아닙니다. 지금 할 일은 “'+x.step.t+'”입니다.':'이미 끝난 작업입니다.');
   b.busy=true;x.draw();return x.run('echo 0 > /sys/bus/pseudo/drivers/scsi_debug/delay\n'+SWAP('sdd')+'\ncat /sys/block/sdd/device/serial').then(r=>{b.busy=false;b.fresh=true;b.sn=r.out.trim().split('\n').pop();x.run(SMART('sdd'));x.draw();x.done()})}},
 menu:p=>p.startsWith('bay:')?[['swap','뽑고 새 디스크 넣기']]:null,
 say30:'uptime으로 부하가 정말 높은지 보고, top에서 us와 wa를 비교해 CPU 문제인지 디스크 문제인지 나눕니다. wa가 높으면 iostat으로 느린 디스크를 찾고, dmesg로 오류가 있는지 확인합니다. RAID가 아니라면 데이터 담당자에게 교체해도 되는지 먼저 확인하고, 시리얼을 대조해 교체한 뒤 wa가 내려갔는지 다시 봅니다. CPU가 바쁜 것이라면 과열이 아닌지 확인하고 담당팀에 근거와 함께 전달합니다.',
 en:'I check the load with uptime, and then I use top to see if the CPU is busy or waiting for the disk. If the I/O wait is high, I use iostat to find the slow disk, and dmesg to look for errors. Before I replace it, I ask the data owner. After that, I check top again to confirm the problem is solved.',
 follow:[['wa가 아니라 us가 높으면 어떻게 하나요?','대부분 프로그램이 CPU를 많이 쓰는 것입니다. 다만 <b>과열로 CPU가 스스로 느려진 것</b>일 수도 있어 온도와 기록을 먼저 봅니다. 정상이면 top에서 어떤 프로그램인지 확인해 <b>담당팀에 근거와 함께 넘깁니다.</b> CPU를 바꾸지 않습니다.'],
  ['부하가 높은데 CPU도 디스크도 한가하면요?','네트워크로 연결된 저장소(NFS)를 기다리는 경우도 부하에 들어갑니다. 메모리가 모자라 swap을 많이 쓰는지도 봅니다.'],
  ['iostat이 없다고 나오면요?','sysstat 패키지에 들어 있어서 기본으로 없을 수 있습니다. 그때는 top의 wa와 dmesg로도 어느 정도 판단할 수 있습니다.']],
 real:'부하, wa, await, 디스크 오류는 모두 진짜로 만들어진 값입니다. 다만 가상 디스크라 iostat의 %util 칸은 0으로 나옵니다. 실제 서버에서는 느린 디스크의 %util이 100에 가깝게 나옵니다.'}
];
function MODULE(rx,mw,al){return `cat > /run/lab/module_eth0 <<'X'
	Identifier                                : 0x03 (SFP)
	Connector                                 : 0x07 (LC)
	Transceiver type                          : 10G Ethernet: 10G Base-SR
	Vendor name                               : EXAMPLE OPTICS
	Laser output power                        : 0.6166 mW / -2.10 dBm
	Receiver signal average optical power     : ${mw} mW / ${rx} dBm
	Module temperature                        : 34.12 degrees C / 93.42 degrees F
	Laser output power low alarm              : Off
	Laser rx power low alarm                  : ${al?'On':'Off'}
	Laser rx power low warning                : ${al?'On':'Off'}
X`}
const SOON=[['① 하드웨어','메모리 오류 경보','dmesg, ipmitool sel list'],['① 하드웨어','서버가 저절로 재부팅됨','uptime, journalctl, ipmitool sensor'],['② 디스크','하드웨어 RAID 디스크 고장','storcli'],['② 디스크','용량은 남았는데 파일이 안 써짐','df -h, df -i'],['③ 네트워크','선이 다른 포트에 꽂힘','lldpctl'],['③ 네트워크','가끔씩 끊김','ping, mtr'],['③ 네트워크','SSH 접속이 안 됨','ss -tulnp'],['④ 부하','서버가 느림: 프로그램 때문','top'],['하드웨어','RAID 0·1·5·6·10 비교','디스크를 하나씩 뽑아 보기'],['하드웨어','30초마다 꺼졌다 켜짐, 과열','전원, 팬, 쿨러']];
