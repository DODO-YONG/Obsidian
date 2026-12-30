// 영단어 풀이. [영어, 글에서 찾을 말(|로 구분), 뜻, 쉬운 설명]
// 영어 앞의 *는 쉬운 말이라 실습마다 처음 한 번만 영어를 붙인다. 찾을 말이 영어면 밑줄만 긋는다.
const WORDS=[
// 현장과 티켓
['*data center','데이터센터','서버 건물','서버 수천 대를 모아 전기, 냉방, 네트워크를 끊기지 않게 대 주는 건물입니다.'],
['*server','서버','서비스를 해 주는 컴퓨터','다른 컴퓨터의 요청에 답하는 컴퓨터입니다. 화면 없이 랙에 꽂혀 하루 종일 켜져 있습니다.'],
['rack','랙','서버 선반','서버를 층층이 꽂는 키 큰 철제 선반입니다. 한 층의 높이를 1U라고 합니다.'],
['ticket','티켓|Ticket','작업 요청서','고장이나 할 일을 적은 요청서입니다. 무엇을 보고 무엇을 했는지도 여기에 남깁니다.'],
['severity','Severity','급한 정도','얼마나 급한지를 나타냅니다. 서비스가 멈췄거나 데이터를 잃을 위험이 크면 높습니다.'],
['location','Location','위치','서버가 있는 곳입니다. 랙 번호와 그 안의 칸 번호로 적습니다.'],
['requester','Requester','요청한 곳','티켓을 보낸 사람이나 프로그램입니다. 끝나면 이쪽에 알립니다.'],
['work order','작업 지시서|지시서','작업 지시서','무엇을 어디에 어떻게 하라고 적은 종이나 화면입니다. 짐작하지 않고 여기 적힌 대로 합니다.'],
['purchase order','주문서','주문서','무엇을 몇 개 샀는지 적은 문서입니다. 도착한 장비와 맞는지 비교합니다.'],
['owner','서비스 담당자|담당자','담당자','그 서버나 일을 책임지는 사람입니다. 서버를 멈추게 할 수 있는 일은 먼저 물어봅니다.'],
['approval','승인','승인','해도 된다는 허락입니다. 서비스에 영향을 주는 작업은 승인을 받은 뒤에 합니다.'],
['procedure','절차','정해진 순서','누가 해도 같은 결과가 나오도록 정해 둔 순서입니다. SOP라고도 합니다.'],
['incident','장애','서비스 장애','서비스가 멈추거나 느려진 일입니다. 원인을 찾기 전에 영향부터 줄입니다.'],
['alert','경보|경고','경보','감시 프로그램이 이상을 발견해 보내는 알림입니다.'],
['monitoring','자동 감시|감시','감시','서버 상태를 계속 지켜보다가 이상하면 알리는 일입니다.'],
['symptom','증상','증상','겉으로 보이는 이상입니다. 원인과 다릅니다. “느리다”는 증상이고 “디스크 고장”은 원인입니다.'],
['root cause','원인','진짜 원인','문제를 일으킨 첫 이유입니다. 이것을 고쳐야 다시 생기지 않습니다.'],
['evidence','근거|증거','근거','판단을 뒷받침하는 기록이나 숫자입니다. 짐작과 구분해 줍니다.'],
['troubleshooting','문제 해결','문제 해결','증상을 보고 원인을 좁혀 고치는 과정입니다.'],
['verify','확인','확인하다','맞는지 직접 살펴보는 일입니다. 담당자에게 해도 되는지 확인받는 것은 confirmation이라고 합니다.'],
['maintenance','정기 점검|새벽 점검|다음 점검','정기 점검','미리 정해 둔 시간에 장비를 손보는 작업입니다.'],
['check','점검','점검, 살펴보기','이상이 없는지 하나씩 살펴보는 일입니다.'],
['replace','교체','교체하다','고장 난 부품을 빼고 새 부품을 넣는 일입니다.'],
['spare part','예비 부품|예비 메모리','예비 부품','고장에 대비해 미리 준비해 둔 같은 종류의 부품입니다.'],
['spare disk','예비 디스크','예비 디스크','미리 준비해 둔 디스크입니다. 서버에 꽂아 두고 쉬게 하는 것은 hot spare라고 합니다.'],
['improper mounting','장착 불량','잘못 끼움','부품이 고장 난 것이 아니라 제대로 고정하지 않은 상태입니다.'],
['defective','불량','불량인','제대로 만들어지지 않았거나 망가진 상태입니다. 연결이 헐거운 것은 faulty connection이라고 합니다.'],
['failure','고장','고장','부품이 제 일을 못 하게 된 상태입니다. 동사는 fail입니다.'],
['*error','오류','오류','일이 뜻대로 되지 않았다는 기록입니다. 같은 오류가 되풀이되면 부품 고장을 의심합니다.'],
['normal','정상','정상','문제없는 상태입니다. 디스크나 서버가 멀쩡하다고 말할 때는 healthy도 많이 씁니다.'],
['status','상태','상태','지금 어떤지를 나타내는 말입니다.'],
['label','라벨','이름표','장비나 선에 붙인 이름표입니다. 시리얼 번호나 포트 번호가 적혀 있습니다.'],
['serial number','시리얼 번호|시리얼','시리얼 번호','부품마다 하나씩 다른 고유 번호입니다. 사람으로 치면 주민등록번호라서, 뽑기 전에 꼭 맞춰 봅니다.'],
['manufacturer','제조사','제조사','장비를 만든 회사입니다. 고장 난 부품을 바꿔 달라고 요청하는 곳입니다.'],
['*model','모델','모델 이름','제품의 종류를 나타내는 이름입니다. 같은 모델의 부품으로 바꿔야 합니다.'],
// 하드웨어
['component','부품','부품','컴퓨터를 이루는 하나하나의 조각입니다. 짧게 part라고도 합니다.'],
['*hardware','하드웨어','눈에 보이는 장치','손으로 만질 수 있는 부품입니다. 디스크, 메모리, 팬, 케이블이 여기에 들어갑니다.'],
['*software','소프트웨어','프로그램','하드웨어 위에서 도는 프로그램입니다. 만질 수 없고 다시 설치할 수 있습니다.'],
['motherboard','메인보드','메인보드','모든 부품을 꽂아 서로 이어 주는 큰 판입니다. 서버에서는 system board라고도 합니다.'],
['CPU','CPU','중앙 처리 장치','Central Processing Unit의 줄임말입니다. 프로그램의 명령을 계산하는 두뇌입니다.'],
['socket','소켓','소켓','두 가지 뜻이 있습니다. ① 메인보드에서 CPU를 꽂는 자리 ② 네트워크로 주고받는 연결의 끝점(ss 명령이 보여 주는 것)'],
['core','코어','코어','CPU 안에서 실제로 계산하는 단위입니다. 8코어면 여덟 가지 일을 동시에 합니다.'],
['thread','스레드','스레드','코어가 처리하는 일의 흐름입니다. 코어 하나가 스레드 두 개를 맡는 기능(하이퍼스레딩)이 켜져 있으면 리눅스에는 코어의 두 배로 보입니다.'],
['*memory','메모리','메모리','지금 하는 일을 펼쳐 두는 책상입니다. 빠르지만 전원을 끄면 지워집니다. RAM이라고도 합니다.'],
['memory module','메모리 막대','메모리 막대 하나','메모리 부품 하나를 말합니다. 정식 이름은 DIMM입니다.'],
['memory slot','메모리 칸','메모리 꽂는 자리','메모리 막대를 꽂는 긴 홈입니다. A1, B2처럼 이름이 적혀 있습니다.'],
['DIMM','DIMM','메모리 막대','Dual In-line Memory Module의 줄임말입니다. 메모리 부품 하나를 부르는 이름입니다.'],
['RAM','RAM','메모리','Random Access Memory의 줄임말입니다. 메모리와 같은 말입니다.'],
['DRAM','DRAM','메모리 칩의 종류','메모리 막대에 붙은 칩의 종류입니다. 메인보드의 DRAM 불빛은 메모리 문제를 뜻합니다.'],
['ECC','ECC','오류를 고치는 메모리','Error-Correcting Code의 줄임말입니다. 한 비트가 틀리면 스스로 고칩니다. 서버 메모리는 대부분 ECC입니다.'],
['correctable error','고쳐진 오류','고쳐진 오류','메모리가 스스로 고친 오류입니다. 서비스는 멀쩡하지만 되풀이되면 교체를 준비합니다. 줄여서 CE입니다.'],
['uncorrectable error','못 고친 오류','못 고친 오류','메모리가 고치지 못한 오류입니다. 서버가 멈출 수 있어 바로 조치합니다. 줄여서 UE입니다.'],
['*disk','디스크','저장장치','파일을 저장하는 부품입니다. 전원을 꺼도 내용이 남습니다. drive라고도 합니다.'],
['storage','저장장치','저장장치','디스크와 SSD처럼 내용을 오래 보관하는 장치를 모두 부르는 말입니다.'],
['SSD','SSD','반도체 저장장치','Solid State Drive의 줄임말입니다. 돌아가는 부품이 없어 빠르고 충격에 강합니다.'],
['power supply (PSU)','전원장치','전원장치','벽의 전기를 부품에 맞는 전기로 바꿔 줍니다. 서버는 두 개를 꽂아 하나가 고장 나도 버팁니다.'],
['PSU','PSU','전원장치','Power Supply Unit의 줄임말입니다. 벽의 전기를 부품에 맞게 바꿔 주는 장치입니다.'],
['power cable','전원선','전원선','전기를 보내는 선입니다. 부품을 만지기 전에 뽑습니다.'],
['CPU power cable','CPU 보조전원선|보조전원선','CPU 전용 전원선','메인보드 왼쪽 위에 꽂는 선입니다. 빠지면 팬은 돌아도 화면이 나오지 않습니다.'],
['*power','전원','전원','장치를 움직이는 전기입니다. power on은 켜기, power off는 끄기입니다.'],
['power outage','정전','정전','전기가 끊긴 일입니다. 데이터센터는 배터리(UPS)와 발전기로 대비합니다.'],
['graphics card (GPU)','그래픽카드','그래픽카드','화면을 만들어 모니터로 보내는 부품입니다. AI 서버에서는 계산용으로 많이 씁니다.'],
['GPU','GPU','그래픽 처리 장치','Graphics Processing Unit의 줄임말입니다. 단순한 계산을 한꺼번에 많이 합니다.'],
['VGA','VGA','화면 출력','메인보드의 VGA 불빛은 그래픽카드 쪽 문제를 뜻합니다.'],
['PCIe','PCIe','확장 카드 자리','그래픽카드, 네트워크 카드, RAID 카드를 꽂는 자리와 그 규격입니다.'],
['*monitor','모니터','모니터','화면을 보여 주는 장치입니다. 동사로 쓰면 “지켜보다”라는 뜻입니다.'],
['cooler','쿨러','쿨러','CPU의 열을 식히는 부품입니다. 금속 방열판(heatsink)과 팬으로 되어 있습니다.'],
['fan','팬','팬','바람을 일으켜 열을 내보내는 날개입니다. 서버에는 여러 개가 줄지어 있습니다.'],
['airflow','바람길','공기 흐름','찬 공기가 앞에서 들어와 뒤로 빠지는 길입니다. 막히면 서버가 뜨거워집니다.'],
['thermal paste','서멀 페이스트','열 전달 크림','CPU와 쿨러 사이의 틈을 메워 열을 잘 전하게 하는 크림입니다.'],
['overheating','과열','과열','너무 뜨거워진 상태입니다. 부품을 지키려고 느려지거나 스스로 꺼집니다.'],
['temperature','온도','온도','얼마나 뜨거운지입니다. 줄여서 Temp라고 나옵니다.'],
['sensor','센서','센서','온도, 팬 속도, 전압을 재는 작은 장치입니다.'],
['RPM','RPM','1분에 도는 횟수','Revolutions Per Minute의 줄임말입니다. 팬이 0 RPM이면 멈춘 것입니다.'],
['dust','먼지','먼지','공기가 지나는 길을 막아 과열을 일으킵니다.'],
['short circuit','합선','합선','전기가 가면 안 되는 길로 흐르는 일입니다. 짧게 short라고 합니다. 켜자마자 꺼지는 원인이 됩니다.'],
['case (chassis)','케이스','케이스, 몸체','부품을 담는 금속 상자입니다. PC는 case, 서버는 chassis라고 많이 합니다.'],
['standoff','받침 나사','받침 나사','메인보드를 케이스에서 띄워 주는 작은 기둥입니다. 엉뚱한 곳에 있으면 합선이 납니다.'],
['screw','나사','나사','부품을 고정하는 나사입니다. 대각선 순서로 조금씩 조입니다.'],
['latch','걸쇠','걸쇠','부품이 빠지지 않게 잡아 주는 장치입니다. 딸깍 소리가 나야 다 꽂힌 것입니다.'],
['ESD wrist strap','정전기 방지 손목띠|손목띠','정전기 방지 손목띠','몸의 정전기를 케이스 금속으로 흘려보내는 띠입니다.'],
['ESD (electrostatic discharge)','정전기','정전기, 정전기 방전','몸에 쌓인 정전기가 부품으로 튀는 현상입니다. 느끼지 못할 만큼 작아도 부품이 망가집니다.'],
['LED','점검 불빛|불빛|표시등','표시 불빛','상태를 색이나 깜빡임으로 알려 주는 작은 불입니다.'],
['beep code','비프음','삑 소리 신호','켜질 때 나는 소리로 어떤 부품이 문제인지 알려 줍니다. 뜻은 제조사마다 다릅니다.'],
['hot swap','핫스왑|켠 채로 교체','켠 채로 교체','서버를 끄지 않고 부품을 바꾸는 일입니다. 디스크, 팬, 전원장치가 지원하는 경우가 많습니다.'],
['redundancy','이중화|여유분','이중화','같은 것을 두 개 이상 두어 하나가 고장 나도 버티게 하는 일입니다.'],
// 켜지는 과정과 관리
['*boot','부팅','부팅','전원을 켜서 운영체제가 준비될 때까지의 과정입니다.'],
['reboot','재부팅','재부팅','껐다가 다시 켜는 일입니다. 증거가 사라질 수 있어 기록부터 남깁니다.'],
['POST','POST','켜질 때 하는 자기 점검','Power-On Self-Test의 줄임말입니다. 메인보드가 CPU, 메모리, 그래픽을 차례로 점검합니다.'],
['BIOS','BIOS','메인보드의 기본 프로그램','전원을 켜면 가장 먼저 도는 프로그램입니다. 부품을 점검하고 운영체제를 부릅니다. 요즘 것은 UEFI라고 합니다.'],
['BMC','BMC','서버 안의 관리용 작은 컴퓨터','Baseboard Management Controller의 줄임말입니다. 서버가 꺼져 있어도 전원선만 꽂혀 있으면 상태를 지켜봅니다.'],
['System Event Log (SEL)','SEL|사건 일지','BMC의 사건 기록','System Event Log의 줄임말입니다. 과열, 전원 끊김, 메모리 오류가 시간순으로 적힙니다.'],
['SMBIOS','SMBIOS|부품표','메인보드에 든 부품표','System Management BIOS의 줄임말입니다. 제조사, 시리얼 번호, 메모리 칸 정보가 메인보드 안에 적혀 있습니다.'],
['remote','원격','멀리서','직접 가지 않고 네트워크로 다루는 일입니다.'],
['console','콘솔','서버의 직접 화면','서버에 바로 연결하거나 BMC로 멀리서 보는 화면과 키보드입니다. 서버의 네트워크가 끊겨도 쓸 수 있습니다.'],
// 리눅스
['Linux','리눅스','리눅스','서버에서 가장 많이 쓰는 운영체제입니다. 누구나 무료로 쓸 수 있습니다.'],
['operating system (OS)','운영체제','운영체제','하드웨어와 프로그램 사이에서 일을 나눠 주는 기본 프로그램입니다. 윈도우와 리눅스가 여기에 들어갑니다.'],
['kernel','커널','커널','운영체제의 심장입니다. 하드웨어를 직접 다루고, 이상이 생기면 기록을 남깁니다.'],
['terminal','터미널','명령 창','글자로 명령을 치고 결과를 보는 창입니다.'],
['instruction','프로그램의 명령','CPU가 받는 명령','프로그램이 CPU에 내리는 아주 작은 계산 지시입니다.'],
['command','명령어|명령','명령','터미널에서 컴퓨터에 시키는 말입니다. 치고 Enter를 누르면 실행됩니다.'],
['option','옵션','옵션','명령에 붙여 동작을 바꾸는 글자입니다. 보통 -로 시작합니다.'],
['administrator (root)','관리자','관리자','모든 것을 할 수 있는 계정입니다. 리눅스에서는 root라고 합니다. sudo로 잠깐 빌려 씁니다.'],
['permission','권한','권한','누가 읽고, 쓰고, 실행할 수 있는지 정한 것입니다. 일을 결정할 수 있는 권한은 authority라고 합니다.'],
['*file','파일','파일','내용을 담은 단위입니다. 리눅스는 장치도 파일처럼 다룹니다.'],
['directory','폴더','폴더','파일을 담는 상자입니다. 리눅스에서는 directory라고 부릅니다.'],
['file system','파일시스템|파일 시스템','파일을 정리하는 방식','디스크에 파일을 어떻게 적고 찾을지 정한 규칙입니다. ext4, xfs가 있습니다.'],
['capacity','용량','용량','얼마나 담을 수 있는지입니다. 디스크가 꽉 차면 서비스가 멈출 수 있습니다.'],
['inode','inode|번호표','파일 번호표','파일마다 하나씩 붙는 번호표입니다. 작은 파일이 너무 많으면 용량이 남아도 번호표가 떨어집니다.'],
['log','로그|커널 기록|시스템 기록|오류 기록|하드웨어 기록|리눅스 기록|부팅 기록|고장 기록','로그, 자동으로 남는 기록','장비나 운영체제가 무슨 일이 언제 있었는지 스스로 적어 둔 글입니다. 원인을 찾는 첫 단서입니다.'],
['record','기록','기록','적어서 남긴 것입니다. 장비가 자동으로 남긴 기록은 log라고 합니다.'],
['*program','프로그램','프로그램','컴퓨터가 할 일을 적어 둔 것입니다. 실행 중이면 프로세스라고 합니다.'],
['process','프로세스','실행 중인 프로그램','지금 돌고 있는 프로그램입니다. 저마다 번호(PID)가 있습니다.'],
['*service','서비스','서비스','뒤에서 계속 돌며 일을 해 주는 프로그램입니다. 웹, 데이터베이스, SSH가 여기에 들어갑니다.'],
['database','데이터베이스','데이터베이스','많은 정보를 정리해 두고 빨리 찾게 해 주는 프로그램입니다. 디스크를 많이 씁니다.'],
['*data','데이터','데이터','저장하거나 주고받는 내용입니다. 부품은 다시 살 수 있지만 데이터는 그렇지 않습니다.'],
['backup','백업','백업','잃어버릴 때를 대비한 복사본입니다. RAID는 백업이 아닙니다.'],
['load','부하','일의 양','CPU나 디스크에 몰린 일의 양입니다. uptime의 load average가 이것입니다.'],
['average','평균','평균','여러 값을 모두 더해 개수로 나눈 값입니다.'],
['I/O','I/O','읽고 쓰기','Input/Output의 줄임말입니다. 디스크나 네트워크로 데이터가 드나드는 일입니다.'],
['virtual','가상','가상의','실제 장치 대신 프로그램으로 흉내 낸 것입니다.'],
// RAID
['RAID','RAID','디스크 묶음','Redundant Array of Independent Disks의 줄임말입니다. 여러 디스크를 하나처럼 묶어 고장에 버티거나 빠르게 씁니다.'],
['RAID controller','RAID 카드','RAID 카드','디스크를 묶는 일을 맡은 전용 카드입니다. 리눅스에는 묶인 디스크가 하나로 보입니다.'],
['parity','패리티','복구용 정보','나머지 데이터로 빠진 조각을 계산해 내는 정보입니다. RAID 5는 한 개분, RAID 6은 두 개분입니다.'],
['mirror','복사본','똑같은 복사본','같은 내용을 두 디스크에 적어 둔 것입니다. RAID 1이 이 방식입니다.'],
['recovery','복구','복구, 되살리기','망가진 것을 원래대로 되돌리는 일입니다. RAID에서 새 디스크에 빠진 내용을 다시 채우는 일은 rebuild라고 합니다.'],
['SMART','SMART','디스크의 건강 기록','Self-Monitoring, Analysis and Reporting Technology의 줄임말입니다. 디스크가 스스로 적어 둔 건강 기록입니다.'],
// 네트워크
['*network','네트워크','네트워크','컴퓨터들을 이어 주는 길입니다.'],
['port','포트','포트','두 가지 뜻이 있습니다. ① 케이블을 꽂는 구멍 ② 프로그램이 손님을 받는 문 번호(SSH는 22번)'],
['cable','케이블','케이블','장비를 잇는 선입니다. 꺾이거나 덜 꽂히면 오류가 납니다.'],
['fiber cable','광케이블','광케이블','빛으로 데이터를 보내는 유리 선입니다. 끝을 만지거나 눈으로 들여다보면 안 됩니다.'],
['optical transceiver','광모듈','광모듈','전기 신호와 빛 신호를 서로 바꿔 주는 손가락만 한 부품입니다. SFP라고도 부릅니다.'],
['connector','커넥터','연결 단자','케이블 끝의 꽂는 부분입니다. 먼지가 묻으면 신호가 약해집니다.'],
['switch','스위치','스위치','여러 서버를 한 네트워크로 이어 주는 장비입니다. 랙 맨 위에 있으면 ToR 스위치라고 합니다.'],
['gateway','게이트웨이','바깥으로 나가는 문','다른 네트워크로 나갈 때 처음 거치는 장비입니다. 여기까지 ping이 되는지부터 봅니다.'],
['IP address','IP 주소','네트워크 주소','네트워크에서 컴퓨터를 찾는 주소입니다. 10.20.12.47처럼 생겼습니다.'],
['address','주소','주소','네트워크에서 상대를, 또는 장비 안에서 부품을 찾아가는 번호입니다.'],
['link','링크','연결','양쪽 장비가 선으로 이어져 서로 알아본 상태입니다. link up은 연결됨, link down은 끊김입니다.'],
['signal','신호','신호','장비끼리 주고받는 전기나 빛입니다. “교체할 신호”처럼 징후를 뜻할 때는 sign이라고 합니다.'],
['packet','소포|패킷','데이터 조각','네트워크로 보낼 때 데이터를 잘게 나눈 조각입니다.'],
['packet loss','패킷 손실|손실','사라진 조각의 비율','보낸 조각 가운데 도착하지 못한 비율입니다. 데이터센터 안에서는 0%가 정상입니다.'],
['hop','구간','거쳐 가는 한 칸','목적지까지 가면서 거치는 장비 하나하나를 말합니다.'],
['physical layer','1계층|물리 계층','선과 빛의 단계','네트워크에서 가장 아래 단계입니다. 케이블, 포트, 불빛이 여기에 들어갑니다.'],
['layer','계층','단계','네트워크를 층으로 나눈 것입니다. 1층은 선, 2층은 스위치, 3층은 IP입니다. 아래부터 확인합니다.'],
['firewall','방화벽','방화벽','정해진 것만 지나가게 막는 문지기입니다.'],
['speed','속도','속도','얼마나 빠른지입니다. 네트워크는 10Gb/s처럼 1초에 보내는 양으로 말합니다.'],
['SSH','SSH','원격 접속','Secure Shell의 줄임말입니다. 멀리 있는 서버에 안전하게 들어가 명령을 치는 방법입니다.'],
['public key','공개키','공개키','비밀번호 대신 쓰는 열쇠 한 쌍 가운데 서버에 두는 쪽입니다. 남에게 보여도 됩니다.'],
['account','계정','계정','들어갈 때 쓰는 사용자 이름입니다.'],
['CRC','CRC','데이터 검사 값','Cyclic Redundancy Check의 줄임말입니다. 받은 데이터가 깨졌는지 검사합니다. CRC 오류가 늘면 선을 의심합니다.'],
['LLDP','LLDP','이웃 장비를 알려 주는 통신','Link Layer Discovery Protocol의 줄임말입니다. 스위치가 “여기는 몇 번 포트”라고 알려 줍니다.'],
['VLAN','VLAN','나눠 쓰는 네트워크','Virtual LAN의 줄임말입니다. 스위치 하나를 여러 네트워크로 나눠 쓰는 기능입니다.'],
['TCP','TCP','받았는지 확인하는 통신','Transmission Control Protocol의 줄임말입니다. 사라진 조각을 다시 보냅니다. 웹과 SSH가 씁니다.'],
['NO-CARRIER','NO-CARRIER','선에 신호가 없음','케이블 저쪽에서 아무 신호도 오지 않는다는 뜻입니다. 선, 광모듈, 상대 포트를 봅니다.'],
];
// 명령어 이름은 영어의 줄임말이다. 무엇의 줄임말인지 알면 외우기 쉽다
const CMDS={sudo:['superuser do','이 명령 하나만 관리자 권한으로 실행합니다.'],storcli:['Storage Command Line Interface','RAID 카드와 거기에 꽂힌 디스크의 상태를 봅니다.'],lldpctl:['LLDP control','스위치 이름과 몇 번 포트에 꽂혔는지 보여 줍니다.'],journalctl:['journal control','시스템 기록을 봅니다. -b -1은 지난번에 켜져 있던 동안의 기록입니다.'],systemctl:['system control','서비스를 켜고 끄고 상태를 봅니다.'],
 hostname:'host name',whoami:'who am I',id:'identity',pwd:'print working directory',ls:'list',cat:'concatenate',cd:'change directory',free:'free memory',lscpu:'list CPU',lsblk:'list block devices',fdisk:'fixed disk',df:'disk free',du:'disk usage',dmesg:'diagnostic messages',iostat:'I/O statistics',mdadm:'multiple device administration',ip:'Internet Protocol',ss:'socket statistics',mtr:'My Traceroute',ethtool:'Ethernet tool',smartctl:'SMART control',dmidecode:'DMI table decoder',ipmitool:'IPMI tool',umount:'unmount',mount:'mount',ssh:'Secure Shell',lspci:'list PCI devices',grep:'global regular expression print',top:'top processes',uptime:'up time',poweroff:'power off'};

// ---------- 글에서 단어를 찾아 밑줄을 긋고 영어를 붙인다 ----------
const Gloss=(()=>{
 const by={},JOSA='은|는|이|가|을|를|의|에|로|으|와|과|도|만|까|부터|처|마|보다|라|입|였|인(?![가-힣])|인가|인지|인데|하|합|한|해|했|할|되|됩|된|됐|들|끼|씩|별|뿐',$1=(s,r=document)=>r.querySelector(s);
 WORDS.forEach((w,i)=>w[1].split('|').forEach(k=>by[k]=i));
 const keys=Object.keys(by).sort((a,b)=>b.length-a.length),q=s=>s.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&'),ko=k=>/[가-힣]$/.test(k);
 const RE=new RegExp(`(?:(?:${keys.filter(ko).map(q).join('|')})(?=${JOSA}|[^가-힣]|$))|(?:(?:${keys.filter(k=>!ko(k)).map(q).join('|')})(?![A-Za-z0-9_-]))`,'g');
 const SKIP='pre,code,h1,h2,h3,summary,textarea,svg,style,[lang=en],.w,.words,button:not([data-ans]):not([data-choice]),a,.top1,.keys,.sus';
 let easy={},page=null;                       // 쉬운 말은 실습에서 처음 나온 단계에만 영어를 붙인다
 const en=w=>w[0].replace(/^\*/,'');
 // el 안의 글을 꾸민다. key: 지금 단계, plain: 영어를 끼워 넣지 않고 밑줄만
 function deco(el,key='',plain){
  if(!el)return[];const seen=new Set(),used=new Set(),nodes=[],tw=document.createTreeWalker(el,4);
  while(tw.nextNode()){const n=tw.currentNode;if(n.data.trim()&&!n.parentElement?.closest(SKIP))nodes.push(n)}
  for(const n of nodes){const t=n.data;let m,at=0,f=null;RE.lastIndex=0;
   const box=n.parentElement.closest('.know,.hint,.fb,.sec,button,dl,.ticket')||el;box._w||=new Set();
   while(m=RE.exec(t)){const p=t[m.index-1],i=by[m[0]];
    if(p&&/[가-힣A-Za-z0-9_\-\/.]/.test(p)){RE.lastIndex=m.index+1;continue}
    used.add(i);if(box._w.has(i))continue;box._w.add(i);
    f||=document.createDocumentFragment();f.append(t.slice(at,m.index));
    const s=document.createElement('span');s.className='w';s.dataset.w=i;s.textContent=m[0];at=m.index+m[0].length;
    const e=en(WORDS[i]).replace(/ \(.*/,''),soft=WORDS[i][0][0]==='*',first=!seen.has(i);if(!n.parentElement.closest('details:not([open])'))seen.add(i);
    if(soft&&easy[i]===undefined)easy[i]=key;
    if(!plain&&first&&ko(m[0])&&!/^\s*[(/]/.test(t.slice(at))&&(!soft||easy[i]===key)){const x=document.createElement('i');x.textContent=`(${e})`;s.append(x)}
    f.append(s)}
   if(f){f.append(t.slice(at));n.replaceWith(f)}}
  el.querySelectorAll?.('code').forEach(c=>{if(c.closest('pre,button,a,.w,.words'))return;const k=c.textContent.trim().split(/\s+/),n=k[0]==='sudo'&&k[1]?k[1]:k[0];if(info(n)){c.classList.add('w');c.dataset.c=n}});
  return[...used]}
 // 명령어 풀이
 function info(n){const d=typeof DICT!=='undefined'&&Object.hasOwn(DICT,n)?DICT[n][0]:'',c=Object.hasOwn(CMDS,n)?CMDS[n]:null;return Array.isArray(c)?c:d?[c||'',d]:null}
 const list=u=>u.length?`<details class="words"><summary>이 단계의 영단어 ${u.length}개 모아 보기</summary><dl>${u.map(i=>[en(WORDS[i]),WORDS[i]]).sort((a,b)=>a[0].localeCompare(b[0],'en',{sensitivity:'base'})).map(([e,w])=>`<dt lang="en">${e}</dt><dd><b>${w[2]}</b> ${w[3]}</dd>`).join('')}</dl></details>`:'';
 // 풍선 설명
 const tip=document.createElement('div');tip.id='tip';tip.setAttribute('role','tooltip');tip.hidden=true;let now=null,tm;
 function show(s){clearTimeout(tm);if(now===s&&!tip.hidden)return;now=s;
  if(s.dataset.c){const n=s.dataset.c,[a,b]=info(n);tip.innerHTML=`<b lang="en">${n}</b>${a&&a!==n?`<span lang="en">${a}</span>`:''}<p>${b}</p>`}
  else{const w=WORDS[s.dataset.w];tip.innerHTML=`<b lang="en">${en(w)}</b><span>${w[2]}</span><p>${w[3]}</p>`}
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
 return{deco,list,hide,watch,reset(){easy={};hide()}};
})();
