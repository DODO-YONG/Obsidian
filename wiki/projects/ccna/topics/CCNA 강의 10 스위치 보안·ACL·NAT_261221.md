---
type: topic
tags: [CCNA, 강의]
project: ccna
date: 2026-12-21
원본: "Packt CCNA 200-301 Study Notes 섹션 27·28·29"
---

# CCNA 강의 10 — 스위치 보안·ACL·NAT (Switch Security, ACLs, and NAT)

상위: [[Packt CCNA 200-301 강의_261221]]

> **원본 섹션**: 27 Switch Security, 28 Access Control Lists, 29 NAT · **실습**: Lab 27-1, 28-1, 29-1 · **시험 영역**: 4 IP Services (10%), 5 Security Fundamentals (15%)

## 🎯 학습 목표 (Objectives)
- **Configure and verify** Layer 2 switch security features: DHCP Snooping, Dynamic ARP Inspection (DAI), 802.1X overview, and Port Security — L2 스위치 보안 기능 4가지를 설정·검증한다.
- **Configure and verify** Standard, Extended, Numbered, and Named IPv4 ACLs — 표준·확장 및 번호·이름 기반 IPv4 ACL을 작성하고 적용한다.
- **Apply** ACL processing rules, wildcard masks, sequence editing, and optimal placement — ACL 처리 순서·와일드카드·배치 원칙을 적용한다.
- **Configure and verify** Static NAT, Dynamic NAT, and PAT (NAT Overload), and distinguish Inside/Outside Local/Global addresses — Static·Dynamic NAT와 PAT를 설정하고 4가지 NAT 주소를 구분한다.

## 1. Access Layer Switch Security (스위치 보안)

### DHCP Snooping (27-02)
악성 사용자가 가짜 DHCP 서버(**Rogue DHCP Server**)를 꽂아 잘못된 게이트웨이(자신)를 배포하는 MITM 공격이나 주소 고갈 공격을 막는다.
- 스위치에서 **DHCP Snooping**(DHCP 스누핑)을 켜면 **모든 포트가 기본 Untrusted(비신뢰)** 상태가 된다.
- 비신뢰 포트에서는 DHCP 클라이언트 메시지(Discover/Request)만 허용하고, **DHCP 서버 응답(Offer/ACK)은 드롭**한다.
- 정식 DHCP 서버나 상위 라우터(Relay)가 연결된 업링크 포트만 `ip dhcp snooping trust`로 **Trusted(신뢰)** 지정한다.
- 부가 효과: 통과하는 DHCP 임대를 감시해 **DHCP Snooping Binding Table**(MAC ↔ IP ↔ VLAN ↔ 포트)을 자동 생성한다. (보충: 일부 IOS 스위치는 Option 82를 기본 삽입해 릴레이 장애를 유발하므로 필요 시 `no ip dhcp snooping information option`을 사용한다.)

### Dynamic ARP Inspection — DAI (27-03)
- **ARP Spoofing**(ARP 스푸핑): 공격자가 위조된 **Gratuitous ARP**("게이트웨이 IP의 MAC은 내 MAC이다")를 뿌려 PC와 라우터 사이 트래픽을 가로채는 **MITM**(Man-in-the-Middle) 공격이다.
- **DAI**(Dynamic ARP Inspection, 동적 ARP 검사)는 Untrusted 포트에서 들어오는 ARP 패킷의 `송신 MAC–IP` 쌍을 **DHCP Snooping Binding Table**과 대조해 불일치하면 드롭한다.
- **Trusted 포트**: 스위치 간 업링크나 DHCP를 쓰지 않는 라우터/서버 포트는 `ip arp inspection trust`로 예외 처리한다(고정 IP 단말은 별도 ARP ACL을 쓸 수도 있다).

### 802.1X Identity-Based Networking (27-04)
- **IEEE 802.1X**는 포트 기반 네트워크 접근 제어(NAC) 표준이다.
- 단말(**Supplicant**)이 스위치(**Authenticator**)를 통해 인증 서버(**Authentication Server**, RADIUS/Cisco ISE)에서 사용자·장비 인증을 통과하기 전까지는 인증 트래픽(EAP)만 허용하고 일반 데이터 트래픽은 차단한다. 인증 성공 시 해당 포트가 지정된 VLAN의 일반 Access 포트로 전환된다.

### Port Security (27-05, 27-07)
- **미사용 포트 차단**: 쓰지 않는 스위치 포트는 반드시 `shutdown`하고 미사용 VLAN에 둔다.
- **Port Security**(포트 보안)는 개별 스위치 포트에서 허용할 출발지 MAC 주소의 개수나 특정 MAC 주소를 제한한다(허가되지 않은 허브·무선 AP·외부 장비 연결 차단).
- **필수 전제**: 포트가 반드시 수동 `switchport mode access`(또는 수동 trunk)여야 하며, `dynamic auto/desirable`에서는 활성화되지 않는다.
- **기본값**: 최대 MAC **1개**, 위반 동작 **`shutdown`**, 동적 학습(포트에서 기존 단말을 빼고 다른 단말을 꽂으면 교체 허용, 동시 2대 이상 송신 시 위반).
- **MAC 학습 방식**:
  - **Dynamic**: 실행 중 학습, 재부팅 시 소멸.
  - **Static**: `switchport port-security mac-address <MAC>`으로 수동 고정.
  - **Sticky**: `switchport port-security mac-address sticky`로 연결된 MAC을 자동 학습해 **`running-config`에 기록**(저장하면 재부팅 후에도 유지, 대규모 배포에 유용).

| Violation Mode | 비인가 트래픽 | 인가 트래픽 | 로그/SNMP & 카운터 | 포트 상태 |
|---|---|---|---|---|
| **`shutdown`** (기본) | 드롭 | 차단(포트 다운) | 기록 & 증가 | **`err-disabled`** (`shut`/`no shut` 또는 `errdisable recovery` 필요) |
| **`restrict`** | 드롭 | 허용 | 기록 & 증가 | Up 유지 |
| **`protect`** | 드롭 | 허용 | 기록 안 함 · 증가 안 함 | Up 유지 |

## 2. Access Control Lists — ACL (접근 제어 목록)

### ACL 역할과 종류 (28-02, 28-03)
- **ACL**(Access Control List)은 IP·프로토콜·포트 번호 등으로 패킷을 식별해 허용(`permit`) 또는 차단(`deny`)하는 **ACE**(Access Control Entry)의 목록이다. 보안 필터링 외에 **NAT·QoS** 대상 트래픽 식별에도 쓰인다.

| 구분 | Standard ACL | Extended ACL |
|---|---|---|
| **번호 범위** | `1–99`, `1300–1999` | `100–199`, `2000–2699` |
| **이름 방식** | `ip access-list standard <NAME>` | `ip access-list extended <NAME>` |
| **검사 항목** | **출발지 IP만** | 프로토콜, 출발지/목적지 IP, 출발지/목적지 포트, TCP 플래그 |
| **기본 Wildcard** | `0.0.0.0` (단일 호스트, 서브넷 지정 시 누락 주의!) | 없음(반드시 명시 또는 `host`/`any`) |
| **권장 배치 위치** | **목적지에 최대한 가깝게** | **출발지에 최대한 가깝게** |

### 문법과 연산 규칙 (28-04, 28-05)
- **Wildcard 단축키**: `host 10.10.10.10` = `10.10.10.10 0.0.0.0`, `any` = `0.0.0.0 255.255.255.255`.
- **포트 비교 연산자**: `eq`(같음), `neq`(다름), `gt`(큼), `lt`(작음), `range`(범위). 출발지 포트는 생략 시 모든 포트 매칭.
- **적용 제한**: 인터페이스당·방향(`in`/`out`)당·프로토콜(IPv4/IPv6)당 **최대 1개**만 적용(`ip access-group <id|name> <in|out>`).
- **처리 순서**: 위에서 아래로 순차 검사하며 **첫 번째 일치 규칙(first match)**에서 즉시 종료한다. 따라서 구체적인 규칙(단일 호스트)을 넓은 규칙(서브넷)보다 위에 둬야 한다.
- **시퀀스 번호 편집**: ACE는 기본적으로 `10, 20, 30...` 단위로 번호가 붙는다. Named 및 Numbered ACL 모두 `ip access-list ...` 하위에서 `15 deny ...`처럼 중간 번호를 지정해 삽입하거나 `no 20`으로 개별 삭제할 수 있다.
- **Implicit Deny All**: 모든 ACL 맨 끝에는 보이지 않는 **`deny any`**가 숨어 있다. 따라서 최소 1개 이상의 `permit` 문이 없으면 모든 트래픽이 막힌다. 차단 로그를 남기려면 명시적 `deny any log`를 끝에 넣는다. (`log` 키워드는 콘솔/Syslog 기록용이며, `show access-lists`의 hit 카운터는 `log` 없이도 올라간다.)
- **라우터 자체 생성 트래픽**: 인터페이스에 적용된 **Outbound ACL은 라우터 자신이 생성한 트래픽을 필터링하지 않는다**(통과 트래픽만 필터링).

## 3. Network Address Translation — NAT (네트워크 주소 변환)

### RFC 1918 사설 IP와 NAT 필요성 (29-02)
- IPv4 주소 고갈을 완화하기 위해 내부망은 **RFC 1918 Private IP**(사설 IP)를 쓰고, 인터넷 경계 라우터에서 공인 IP로 변환하는 **NAT**(Network Address Translation)를 사용한다.
  - `10.0.0.0/8` (`10.0.0.0 – 10.255.255.255`)
  - `172.16.0.0/12` (`172.16.0.0 – 172.31.255.255`)
  - `192.168.0.0/16` (`192.168.0.0 – 192.168.255.255`)

### 4가지 NAT 주소 용어 (29-04)

| 용어 | 뜻 | 예시 (내부 PC `10.0.1.10` → 외부 웹서버 `203.0.113.20`) |
|---|---|---|
| **Inside Local** | 내부 호스트 OS에 실제 설정된 사설 IP | `10.0.1.10` |
| **Inside Global** | 외부망에서 내부 호스트를 바라보는 변환된 공인 IP | `203.0.113.3` |
| **Outside Local** | 내부망에서 외부 호스트를 바라보는 IP | `203.0.113.20` (단방향 NAT에서는 Outside Global과 동일) |
| **Outside Global** | 외부 호스트 소유자가 실제 부여한 공인 IP | `203.0.113.20` |

### 3가지 NAT 방식 비교 (29-03, 29-06, 29-08)

| 방식 | 매핑 비율 | 주 용도 | 특징 |
|---|---|---|---|
| **Static NAT** | 영구 1:1 | 외부 접속을 받아야 하는 내부 웹/메일 서버 | 양방향 변환. 공인 IP 1개 고정 점유 |
| **Dynamic NAT** | 동적 다대다 (Pool) | 외부 발신 전용 내부 호스트 | 선착순으로 Pool에서 공인 IP 대여. Pool 소진 시 신규 통신 실패 |
| **PAT (NAT Overload)** | 다대일 / 다대소수 | 다수의 내부 호스트가 단일/소수 공인 IP 공유 | L4 **포트 번호**까지 변환·추적. DHCP로 받은 단일 WAN 인터페이스 주소(`interface f0/0 overload`)에도 적용 가능 |

```mermaid
flowchart LR
  H1["PC1<br/>10.10.10.12:49152"] --> R1["NAT Router (PAT)<br/>Inside → Outside"]
  H2["PC2<br/>10.10.10.13:49152"] --> R1
  R1 -- "203.0.113.6:4098" --> EXT["Ext Server<br/>203.0.113.11:80"]
  R1 -- "203.0.113.6:4099" --> EXT
```

## ⌨️ 설정 명령어 (Configuration)

```text
! === 1. DHCP Snooping & DAI ===
SW1(config)# ip dhcp snooping                            ! 전역 활성화
SW1(config)# ip dhcp snooping vlan 10                    ! 대상 VLAN 지정
SW1(config)# ip arp inspection vlan 10                   ! DAI 활성화
SW1(config)# interface FastEthernet 0/1                  ! 업링크/DHCP 서버 방향
SW1(config-if)# ip dhcp snooping trust                   ! DHCP Snooping 신뢰 포트
SW1(config-if)# ip arp inspection trust                  ! DAI 신뢰 포트

! === 2. Port Security ===
SW1(config)# interface FastEthernet 0/2
SW1(config-if)# switchport mode access                   ! 수동 Access 필수
SW1(config-if)# switchport port-security                 ! 기본값: max 1, shutdown
SW1(config-if)# switchport port-security maximum 2       ! 최대 MAC 수 (예: IP폰+PC)
SW1(config-if)# switchport port-security violation restrict   ! shutdown | restrict | protect
SW1(config-if)# switchport port-security mac-address sticky   ! 학습 MAC을 running-config에 저장
SW1(config)# errdisable recovery cause psecure-violation ! err-disabled 자동 복구 (선택)
SW1(config)# errdisable recovery interval 600

! === 3. IPv4 ACL (Standard / Extended / Named) ===
! Numbered Standard ACL
R1(config)# access-list 1 deny 10.10.10.10               ! 기본 와일드카드 0.0.0.0
R1(config)# access-list 1 permit 10.10.10.0 0.0.0.255

! Named Extended ACL 및 중간 삽입
R1(config)# ip access-list extended WEB-FILTER
R1(config-ext-nacl)# 10 deny tcp host 10.10.10.10 10.10.20.0 0.0.0.255 eq 80 log
R1(config-ext-nacl)# 20 permit ip any any
R1(config-ext-nacl)# 15 permit tcp host 10.10.10.11 host 10.10.50.10 eq 23

R1(config)# interface GigabitEthernet 0/1
R1(config-if)# ip access-group WEB-FILTER in             ! 인터페이스·방향별 최대 1개

! === 4. NAT & PAT ===
R1(config)# interface FastEthernet 1/0
R1(config-if)# ip nat inside                             ! 내부 인터페이스 지정 필수
R1(config)# interface FastEthernet 0/0
R1(config-if)# ip nat outside                            ! 외부 인터페이스 지정 필수

! [Static NAT]
R1(config)# ip nat inside source static 10.0.1.10 203.0.113.3

! [Dynamic NAT / Pool Overload]
R1(config)# access-list 1 permit 10.0.2.0 0.0.0.255
R1(config)# ip nat pool PUBLIC-POOL 203.0.113.4 203.0.113.14 netmask 255.255.255.240
R1(config)# ip nat inside source list 1 pool PUBLIC-POOL overload   ! overload 생략 시 순수 Dynamic NAT

! [Single Interface PAT (DHCP WAN 환경)]
R1(config)# ip nat inside source list 1 interface FastEthernet 0/0 overload
```

## 🔍 확인 명령어 (Verification)

| Command | 무엇을 보나 |
|---|---|
| `show ip dhcp snooping [binding]` | DHCP Snooping 활성 VLAN, Trusted 포트, IP–MAC 바인딩 테이블 |
| `show ip arp inspection [interfaces]` | DAI 활성 VLAN, Trust 상태, ARP 드롭/허용 통계 |
| `show port-security` | 포트 보안이 켜진 전체 인터페이스 요약(최대·현재 MAC 수, 위반 횟수, 액션) |
| `show port-security interface <int>` | 개별 포트의 `Port Status`(`Secure-up`/`Secure-shutdown`), 위반 모드, 마지막 출발지 MAC |
| `show port-security address` | 정적·동적·Sticky로 등록된 보안 MAC 주소 목록 |
| `show access-lists [id\|name]` | 모든 ACL의 시퀀스 번호, ACE 규칙, **매칭 횟수(match count)** |
| `show ip interface <int>` | 해당 인터페이스에 적용된 `Inbound`/`Outgoing access list` 확인 |
| `show ip nat translations` | 현재 활성 Static/Dynamic/PAT 변환 테이블(Inside/Outside Local·Global) |
| `show ip nat statistics` | 총 활성 변환 수, Inside/Outside 인터페이스, Hit/Miss, Pool 사용률 |
| `clear ip nat translation *` | 동적 NAT 변환 테이블 초기화(NAT 설정 수정 전·트러블슈팅 시 사용) |
| `debug ip nat` | 실시간 NAT/PAT 변환 패킷 추적(운영망에서는 주의, 확인 후 `undebug all`) |

## ⚠️ 시험 포인트 (Exam Tips)
- **DHCP Snooping & DAI 기본 상태**: 둘 다 켜는 순간 **모든 포트가 Untrusted**다. 업링크에 `trust`를 빠뜨리면 정상 DHCP 임대와 ARP가 전부 차단된다!
- **Port Security `protect` vs `restrict`**: 둘 다 비인가 프레임만 드롭하고 포트는 살려 두지만, **`restrict`만** Syslog/SNMP 로그를 남기고 Security Violation Count를 올린다.
- **Sticky MAC 영구 저장 함정**: `switchport port-security mac-address sticky`는 `running-config`에만 기록한다. `copy running-config startup-config`를 하지 않으면 스위치 재부팅 시 사라진다.
- **Standard ACL 와일드카드 실수**: `access-list 1 deny 10.10.10.0`처럼 와일드카드를 빼먹으면 기본값 `0.0.0.0`이 적용되어 서브넷 전체가 아니라 단일 주소 `10.10.10.0`만 매칭된다.
- **ACL 배치 원칙**: Standard ACL은 **목적지 근처**, Extended ACL은 **출발지 근처**에 둔다.
- **ACL 자체 생성 트래픽 예외**: 라우터 인터페이스 Outbound에 `deny tcp any any eq 23`을 걸어도, 그 라우터 CLI에서 직접 거는 `telnet`은 차단되지 않는다.
- **NAT `inside`/`outside` 누락**: `ip nat inside source ...`를 완벽하게 쳐도 인터페이스에 `ip nat inside`와 `ip nat outside`를 지정하지 않으면 변환이 전혀 일어나지 않는다.
- **PAT `overload` 키워드**: `ip nat inside source list 1 pool NAME` 뒤에 **`overload`**가 없으면 Pool 크기를 넘는 순간 신규 호스트가 인터넷에 나가지 못한다.

## 🧪 실습 (Lab)
- **Lab 27-1 (`27-1 Port Security Configuration.pkt`)**: SW1 미사용 포트 전면 `shutdown` → `Fa0/1`에 최대 MAC 2개 및 PC1 MAC 수동 등록(트래픽 발생 전 등록 주의) → `Fa0/2`에 기본 설정으로 Port Security 활성화 → 핑 트래픽 생성 후 `show port-security` 계열 명령어로 MAC 학습 및 설정 검증.
- **Lab 28-1 (`28-1 ACL Configuration.pkt`)**: R1에 Numbered Standard ACL로 `10.0.2.0/24`의 R2 접근만 차단(내부 PC 간 통신은 유지) → Numbered Extended ACL로 PC1만 R2 Telnet 허용 후 매칭 카운트 확인 → 기존 Extended ACL을 인터페이스에서 제거한 뒤 Named Extended ACL(PC1=Telnet만, PC2=Ping만)로 교체 검증.
- **Lab 29-1 (`29-1 NAT Configuration.pkt`)**: 내부 웹서버(`10.0.1.10`)를 공인 IP `203.0.113.3`에 Static NAT 매핑해 외부 브라우저 접속 검증 → `10.0.2.0/24`에 Dynamic NAT 풀 적용 및 `debug ip nat` 확인 → `overload` 추가해 PAT 전환 → 기존 NAT 삭제 후 `Fa0/0`을 ISP DHCP 클라이언트로 바꾸고 단일 인터페이스 PAT(`interface f0/0 overload`) 구성·검증.

## 📖 영어 용어집 (Glossary)

| English | 한국어 | 한 줄 뜻 |
|---|---|---|
| Rogue DHCP Server | 비인가 DHCP 서버 | 공격자나 실수로 연결되어 잘못된 IP·게이트웨이를 뿌리는 가짜 DHCP 서버 |
| DHCP Snooping | DHCP 스누핑 | 비신뢰 포트의 DHCP 서버 응답을 차단하고 IP–MAC 바인딩 테이블을 만드는 스위치 보안 |
| ARP Spoofing | ARP 스푸핑 | 위조된 ARP 응답으로 타인의 트래픽을 공격자에게 가로채는 L2 MITM 공격 |
| Dynamic ARP Inspection (DAI) | 동적 ARP 검사 | DHCP Snooping 바인딩 테이블을 기준으로 비신뢰 포트의 위조 ARP 패킷을 차단하는 기능 |
| IEEE 802.1X | 802.1X 포트 인증 | 인증 서버(RADIUS 등) 검증을 통과한 사용자·장비에만 스위치 포트를 열어주는 NAC 표준 |
| Port Security | 포트 보안 | 스위치 포트의 허용 MAC 주소 수나 특정 MAC을 제한해 무단 장비 접속을 막는 기능 |
| Sticky MAC | 스티키 MAC | 동적으로 학습한 MAC 주소를 `running-config`에 자동 기록하는 Port Security 옵션 |
| ACL (Access Control List) | 접근 제어 목록 | 패킷의 IP·프로토콜·포트를 기준으로 허용/차단 또는 정책 대상을 식별하는 규칙 목록 |
| ACE (Access Control Entry) | 접근 제어 항목 | ACL을 구성하는 개별 `permit`/`deny` 규칙 한 줄 |
| Wildcard Mask | 와일드카드 마스크 | `0`은 정확히 일치, `1`은 무시(don't care)를 뜻하는 ACL·OSPF용 비트 마스크 |
| Implicit Deny | 묵시적 거부 | 모든 ACL 맨 끝에 자동으로 존재해 어떤 규칙에도 안 맞은 패킷을 드롭하는 규칙 |
| RFC 1918 | 사설 IP 표준 | 인터넷에서 라우팅되지 않는 사설 IPv4 대역(`10/8`, `172.16/12`, `192.168/16`) 정의 |
| Inside Local | 내부 로컬 주소 | 내부 호스트에 실제 설정된 사설 IP 주소 |
| Inside Global | 내부 글로벌 주소 | 외부 네트워크에서 내부 호스트를 식별하기 위해 NAT로 변환된 공인 IP 주소 |
| Outside Global | 외부 글로벌 주소 | 외부 호스트의 실제 공인 IP 주소 |
| Static NAT | 정적 NAT | 내부 사설 IP와 외부 공인 IP를 1:1로 영구 매핑하는 방식 |
| PAT (NAT Overload) | 포트 주소 변환 | L4 포트 번호를 함께 변환해 다수의 내부 호스트가 단일/소수 공인 IP를 공유하는 방식 |

## ✅ 확인 문제 (Practice Questions)

**Q1.** A switch port `Fa0/5` is configured with Port Security and `switchport port-security violation restrict`. When an unauthorized MAC address sends frames into `Fa0/5`, what happens?
- A. The port enters `err-disabled` state and drops all traffic.
- B. Frames from the unauthorized MAC are dropped silently with no log or counter increment.
- C. Frames from the unauthorized MAC are dropped, a Syslog message is generated, the violation counter increments, and authorized traffic continues to flow.
- D. The unauthorized MAC automatically overwrites the previously learned MAC address.

**Q2.** Which two statements are true about DHCP Snooping and Dynamic ARP Inspection (DAI) on a Cisco switch? *(Choose two.)*
- A. By default, all ports are trusted until manually configured as untrusted.
- B. By default, all ports are untrusted, so uplinks toward the DHCP server or router must be configured as trusted.
- C. DAI relies on the DHCP Snooping binding table to validate ARP packets on untrusted ports.
- D. DHCP Snooping blocks all DHCP Discover messages arriving on untrusted ports.
- E. DAI encrypts ARP requests using 802.1X credentials.

**Q3.** Refer to the ACL configured on R1 and applied inbound on `Gi0/0`:
```text
ip access-list extended CORP-IN
 10 permit tcp host 10.10.10.5 host 10.10.50.10 eq 443
 20 deny tcp 10.10.10.0 0.0.0.255 host 10.10.50.10 eq 443
 30 permit ip 10.10.10.0 0.0.0.255 any
```
What happens to an HTTPS (TCP 443) packet from `10.10.10.5` to `10.10.50.10`, and an ICMP ping from `10.10.20.5` to `10.10.50.10`?
- A. Both are permitted.
- B. Both are denied.
- C. The HTTPS packet is permitted; the ICMP ping is denied by the implicit deny.
- D. The HTTPS packet is denied by line 20; the ICMP ping is permitted by line 30.

**Q4.** Where should a Standard IPv4 ACL generally be placed, and why?
- A. As close to the source as possible, to save bandwidth on intermediate links.
- B. As close to the destination as possible, because Standard ACLs filter only on source IP and placing them near the source could block legitimate traffic to other destinations.
- C. On the WAN outside interface only, because Standard ACLs require NAT.
- D. On both inbound and outbound directions of the same interface simultaneously.

**Q5.** Refer to the `show ip nat translations` output on R1 below:
```text
Pro Inside global        Inside local       Outside local      Outside global
tcp 203.0.113.2:4098     10.0.2.11:51234    198.51.100.10:80   198.51.100.10:80
tcp 203.0.113.2:4099     10.0.2.12:51234    198.51.100.10:80   198.51.100.10:80
```
Which type of NAT is operating, and what is the **Inside Local** address of the second host?
- A. Static NAT — `203.0.113.2`
- B. Dynamic NAT (without overload) — `198.51.100.10`
- C. PAT (NAT Overload) — `10.0.2.12`
- D. PAT (NAT Overload) — `203.0.113.2`

**Q6.** An administrator enters `ip nat inside source list 1 interface f0/0 overload` on a branch router whose `f0/0` interface receives its public IP address via DHCP from the ISP. Why is referencing `interface f0/0` preferred over specifying a pool with the current public IP address?
- A. Because `interface f0/0` enables Static NAT for internal web servers automatically.
- B. Because if the ISP assigns a different DHCP IP address later, NAT continues working automatically with the new interface IP.
- C. Because Cisco IOS does not support `overload` with a NAT pool.
- D. Because it eliminates the need to configure `ip nat inside` and `ip nat outside`.

> [!success]- 정답과 해설
> **Q1. C** — `restrict` 모드는 비인가 트래픽만 드롭하면서 로그 기록·위반 카운터 증가를 수행하고, 기존 인가 트래픽은 계속 통과시킨다. (A는 `shutdown`, B는 `protect` 동작이므로 오답)
>
> **Q2. B, C** — DHCP Snooping과 DAI 모두 기본적으로 모든 포트가 Untrusted이므로 정식 서버/업링크에 `trust`를 설정해야 하며, DAI는 DHCP Snooping 바인딩 테이블로 ARP를 검증한다. (D는 클라이언트의 Discover가 아니라 서버 응답 Offer/ACK를 차단하므로 오답)
>
> **Q3. C** — `10.10.10.5`의 TCP 443은 10번 규칙에 먼저 일치해 허용되고 즉시 평가가 끝난다. 반면 `10.10.20.5`의 ICMP는 10·20·30번 어디에도 일치하지 않아 맨 끝의 묵시적 `deny any`에 걸려 차단된다. (D는 10번이 먼저 매칭되므로 오답)
>
> **Q4. B** — Standard ACL은 출발지 IP만 보므로 출발지 가까이에 두면 다른 정상 목적지로 가는 트래픽까지 차단할 수 있어 목적지에 가장 가깝게 배치한다. (A는 Extended ACL의 배치 원칙)
>
> **Q5. C** — 서로 다른 내부 호스트(`10.0.2.11`, `10.0.2.12`)가 동일한 공인 IP(`203.0.113.2`)의 서로 다른 포트(`4098`, `4099`)로 변환되었으므로 PAT(Overload)이며, 두 번째 호스트의 Inside Local 주소는 `10.0.2.12`다. (D의 `203.0.113.2`는 Inside Global)
>
> **Q6. B** — ISP DHCP로 받은 공인 IP는 바뀔 수 있으므로, 특정 IP 대신 외부 인터페이스를 지정해야 IP가 변경되어도 PAT가 중단 없이 동작한다. (C는 풀에도 `overload`를 쓸 수 있으므로 오답, D는 `ip nat inside/outside`가 여전히 필수)
