# DCO 실습실 (docs/linux/)
브라우저 안에서 켜지는 진짜 리눅스(v86 + 알파인)로 장애 티켓을 푸는 실습. 서버가 없어서 몇 명이 써도 각자 자기 기기에서 돈다.

| 파일 | 하는 일 |
|---|---|
| `docs/linux/missions.js`, `missions2.js` | 리눅스 장애 상황 12개: 설명, 힌트, 판단 문제, 고장을 만드는 스크립트 |
| `docs/linux/book.js` | 실습 중에 여는 교재. 발표 자료에서 `book.py`로 자동으로 만든다(직접 고치지 않음) |
| `docs/linux/bench.js` | 하드웨어 작업대 4개(PC 조립, 화면이 안 나옴, 켜졌다가 꺼짐, RAID 비교) |
| `docs/linux/bench2.js` | 하드웨어 작업대 4개(서버 전원, 부팅이 멈춘 단계, 서버 과열, 맞는 부품 고르기). 앞의 셋은 `probe()`가 돌리고, 고장·증상·조치는 자료로만 적는다 |
| `docs/linux/hwdoc.js` | 같이 보는 HW 자료와 실습을 잇는 표. **자료 주소는 여기에 쓰지 않는다**: `hwdoc.private.json`(git 제외)에 두고, `set-password.sh`가 비밀번호로 잠가 `gate.js`에 넣는다 |
| `docs/linux/words.js` | 핵심 영단어 풀이(커서를 올리면 뜨는 설명). 단어를 더하려면 `WORDS`에 `[영어, 글에서 찾을 말, 뜻, 한 문장 설명]` 한 줄 추가. 쉬운 말까지 넣으면 글이 읽기 어려우니 한 단계에 5개 안팎으로 둔다 |
| `docs/linux/app.js` | 화면과 진행 |
| `docs/linux/box.js` | 가상 컴퓨터와 통로(ttyS1) |
| `overlay/` | 리눅스 안에 넣는 파일. `init`, 모의 명령(`ipmitool` 등) |

- **이미지 다시 만들기**: `build.py` 맨 위 설명대로 만든 뒤 `python3 sizes.py`, `app.js`의 `VER`와 `index.html`의 `?v=`를 올린다.
- **시험**: `cd test && ../../../.venv/bin/python lab.py ../../../docs/linux <저장 폴더> mem,ecc,reboot,raid,hwraid,inode,link,miscable,loss,ssh,slow,cpu,first` (전체 풀이), `bench.py`·`bench2.py`(하드웨어), `dev.py`(패드·폰 화면), `stress.py`(반복해서 켜기), `many.py`(여러 명 동시), `words.py`(영단어 풀이), `layout.py`(스크롤·버튼 위치·화면 키보드), `screens.py`(맥북·패드·폰 화면 찍기)
- **입장 비밀번호**: `set-password.sh` (직접 입력, 해시만 저장. 12자 이상. HW 자료 주소도 이때 함께 잠근다), 없애기는 `set-password.sh off`
- 진짜: dmesg, lsblk, mdadm, df, ip, ping, top, iostat 등. 모의: ipmitool, dmidecode, smartctl, storcli, lldpctl, journalctl, systemctl, ethtool -m/-S/-p (화면에 표시됨)
- **발표 자료를 고쳤다면**: 슬라이드 폴더를 내려받아 `python3 book.py <deck/project>` → `index.html`의 `?v=`를 올린다
- **사실 검토용 글 뽑기**: `node test/dump.js 저장파일 [실습id,…]`
