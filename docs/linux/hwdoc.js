// 같이 보는 HW 자료와 실습을 잇는다. 자료 주소는 비밀번호로 잠겨 gate.js에 있고, 맞는 비밀번호를 넣은 사람에게만 풀린다(app.js openDoc)
// url이 비어 있으면 링크 없이 “몇 번, 어떤 제목”인지만 보여 준다. s: 이름표 → [자료 번호, 제목, 문단 주소]
const HWDOC={url:'',s:{
 rack:[0,'실제 랙은 이렇게 생겼다'],in:[1,'한눈에 보는 서버 내부'],cpu:[2,'CPU: 연산을 처리하는 장치'],ecc:[2,'오류는 두 종류다: CE와 UE'],ram:[2,'RAM이 고장 나면'],psu2:[2,'Hot-swap PSU'],psu:[2,'PSU가 고장 나면'],cool:[2,'냉각에 문제가 생기면'],swap:[2,'켠 채로 바꿀 수 있나?'],
 order:[3,'켜지는 순서'],bios:[3,'DCO가 BIOS/UEFI 화면을 보는 때'],noboot:[3,'서버가 부팅되지 않으면'],conn:[4,'연결 방식 비교'],diskf:[4,'디스크가 고장 나면'],fit:[4,'교체할 때 맞아야 하는 것'],
 raidt:[5,'먼저 알아야 할 기술 3가지'],raidtab:[5,'외울 표'],raidf:[5,'RAID에서 디스크가 고장 나면'],raids:[5,'상태를 확인하는 방법'],bmc:[6,'서버에 문제가 생기면 BMC에서 보는 순서'],sshb:[6,'SSH와 BMC 중 무엇을 먼저 보나'],ipmi:[6,'이것만 알아 두면 되는 명령어'],
 step5:[7,'교체 5단계'],care:[7,'부품별로 특히 조심할 것'],esd:[7,'정전기(ESD) 예방'],ramx:[7,'전원을 끄고 바꾸는 예: RAM'],story:[8,'디스크가 고장 난 날'],
 s1:[9,'상황 1. 화면이 안 나온다'],s2:[9,'상황 2. PSU 하나의 불이 꺼졌다'],s3:[9,'상황 3. 같은 슬롯에서 CE가 계속 나온다'],s4:[9,'상황 4. SSH 접속이 안 된다'],s5:[9,'상황 5. 전원 버튼에 반응이 없다'],s6:[9,'상황 6. 온도가 높다는 경고'],qa:[10,'예상 면접 질문']}};
// 실습 → 자료에서 볼 곳. 상황이 나뉘는 실습은 이름:상황
const HWLAB={build:['in','cpu','esd'],'power:one':['s2','psu','bmc'],'power:dead':['s5','psu2','bmc'],stage:['noboot','order','bios'],noboot:['s1','noboot','esd'],loop:['cool','cpu'],heat:['s6','cool','swap'],raidlab:['raidt','raidtab','raidf'],pick:['fit','conn','care','swap'],
 mem:['ram','in','ramx'],ecc:['s3','ecc','ramx'],reboot:['s6','cool','ipmi'],raid:['raidf','raids','story'],hwraid:['raids','raidf','step5'],slow:['diskf','step5'],ssh:['s4','sshb'],link:['s4','rack'],first:['cpu']};
// 자료 번호 → [읽을 것, 이어서 할 실습]
const HWMAP=[[1,'서버는 어떻게 생겼나','in',['build','mem']],[2,'CPU, ECC RAM, PSU, 냉각','ecc',['ecc','power','heat','loop']],[3,'켜지는 과정(POST, BIOS/UEFI)','order',['noboot','stage']],[4,'디스크 연결(SATA, SAS, NVMe)','conn',['pick','slow']],[5,'RAID','raidt',['raidlab','raid','hwraid']],[6,'원격 관리(BMC, IPMI)','bmc',['reboot','ssh']],[7,'부품 교체 절차','step5',['pick','ecc','hwraid']],[9,'장애 상황 1~6','s1',['noboot','power','ecc','ssh','power','heat']]];
const hwA=(k,t)=>{const s=HWDOC.s[k],n=t||`${s[0]}번 ${s[1]}`;return HWDOC.url?`<a class="ref" href="${HWDOC.url}${s[2]?'#'+s[2]:''}" target="_blank" rel="noopener noreferrer">${n} ↗</a>`:`<span class="ref">${n}</span>`};
// 링크가 없으면 눌러지지 않는 이름표라 헷갈린다. 그때는 실습 안에 보여 주지 않는다(실습 안 자료는 refui.js)
const hwRefs=(id,sc)=>{if(!HWDOC.url)return'';const l=HWLAB[id+':'+sc]||HWLAB[id];return l?`<div class="refs"><b>HW 자료에서 볼 곳</b>${l.map(k=>hwA(k)).join('')}</div>`:''};
