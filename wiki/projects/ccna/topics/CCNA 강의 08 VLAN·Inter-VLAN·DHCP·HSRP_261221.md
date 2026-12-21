---
type: topic
tags: [CCNA, 강의]
project: ccna
date: 2026-12-21
원본: "Packt CCNA 200-301 Study Notes 섹션 21·22·23·24"
---

# CCNA 강의 08 — VLAN·Inter-VLAN·DHCP·HSRP (VLANs, Inter-VLAN Routing, DHCP, and HSRP)

상위: [[Packt CCNA 200-301 강의_261221]]

> **원본 섹션**: 21 VLANs, 22 Inter-VLAN Routing, 23 DHCP, 24 HSRP · **실습**: Lab 22-1, 23-1, 24-1 · **시험 영역**: 1 Network Fundamentals (20%), 2 Network Access (20%), 3 IP Connectivity (25%), 4 IP Services (10%)

## 🎯 학습 목표 (Objectives)
- **Compare** 3-tier campus, collapsed core, and spine-leaf network architectures — 3계층 캠퍼스·축약 코어·Spine-Leaf 구조를 비교한다.
- **Configure and verify** VLANs, access ports, 802.1Q trunks, native VLAN, voice VLAN, DTP, and VTP — VLAN과 트렁크, 관련 프로토콜을 설정하고 검증한다.
- **Configure and verify** inter-VLAN routing using Router on a Stick and Layer 3 switch SVIs — Router on a Stick과 L3 스위치 SVI로 VLAN 간 라우팅을 구현한다.
- **Configure and verify** Cisco IOS DHCP server, DHCP relay (`ip helper-address`), and DHCP client — DHCP 서버·릴레이·클라이언트를 설정하고 확인한다.
- **Explain and configure** First Hop Redundancy Protocols (FHRP), focusing on HSRP active/standby election, priority, and preemption — FHRP 개념과 HSRP 이중화 동작을 설정·검증한다.

## 1. Campus & Data Center Architecture (캠퍼스·데이터센터 설계)

### 3-Tier Campus Design (21-02)
확장성·성능·보안을 위해 캠퍼스 LAN을 세 계층으로 나눈다.

| Layer | 역할 | 주요 특징 |
|---|---|---|
| **Access Layer**(액세스 계층) | PC·IP 폰·서버·AP 등 단말 접속 | 포트 수가 많고 비용 효율적. 포트 보안(Port Security 등) 적용. 일반 PC는 NIC 1개, 서버는 이중 NIC로 스위치 2대에 연결 |
| **Distribution Layer**(분배 계층) | Access 스위치 집선, L3 라우팅·정책 적용 | 이중화 쌍(redundant pair) 배치. ACL·QoS 등 소프트웨어 정책 적용. 일반 단말은 연결하지 않음 |
| **Core Layer**(코어 계층) | 캠퍼스 구역 간 고속 백본 전달 | 이중화 쌍 배치. 속도와 복원력이 최우선 → 느려지는 소프트웨어 정책 적용 지양 |

- **Collapsed Core**(축약 코어 / 2-Tier): 중소 규모 캠퍼스에서는 Distribution과 Core 기능을 하나의 장비 계층으로 합쳐 비용과 복잡도를 줄인다.

### Spine-Leaf Data Center Design (21-03)
서버 간 동서(East-West) 트래픽이 많은 데이터센터에서는 **Spine-Leaf**(스파인-리프) 2계층 구조를 쓴다.
- 모든 **Leaf** 스위치(단말/서버 접속)가 모든 **Spine** 스위치(고속 백본)에 풀 메시(full-mesh)로 연결된다.
- Leaf끼리 직접 연결하지 않으며, Spine끼리도 연결하지 않는다. 어느 서버에서 다른 서버로 가든 홉 수와 지연(latency)이 일정하다.

```mermaid
flowchart TB
  S1["Spine 1"] --- L1["Leaf 1"]
  S1 --- L2["Leaf 2"]
  S1 --- L3["Leaf 3"]
  S2["Spine 2"] --- L1
  S2 --- L2
  S2 --- L3
```

## 2. VLANs, Trunks, DTP, and VTP (VLAN과 트렁킹)

### Why VLANs & Access Ports (21-04, 21-05)
- 기본 스위치는 L2 장비로 모든 포트가 하나의 **Broadcast Domain**(브로드캐스트 도메인, 기본 VLAN 1)에 속한다. 브로드캐스트가 모든 호스트에 플러딩되어 대역폭 낭비·CPU 부하·보안 우회 문제가 생긴다.
- **VLAN**(Virtual Local Area Network, 가상 LAN)은 하나의 물리 스위치를 논리적으로 여러 Broadcast Domain으로 분할한다. 보통 **1 VLAN = 1 IP Subnet**의 1:1 관계다.
- **Access Port**(액세스 포트): 단말 1대가 연결되는 포트. 단 하나의 데이터 VLAN에 속하며, 단말은 VLAN 태그를 알지 못한다(untagged 프레임 송수신).

### 802.1Q Trunks, Native VLAN, Voice VLAN (21-07)
- **Trunk Port**(트렁크 포트): 스위치 간 링크처럼 **여러 VLAN 트래픽**을 한 링크로 전달할 때 사용한다. 표준 프로토콜은 **IEEE 802.1Q**(Dot1Q)이며, Cisco 독자 프로토콜인 **ISL**(Inter-Switch Link)은 구식(obsolete)이다.
  - 송신 스위치가 프레임에 4바이트 **802.1Q Tag**(VLAN ID 포함)를 삽입하고, 수신 스위치가 Access Port로 내보낼 때 태그를 제거한다.
  - 예외: **Hypervisor**(하이퍼바이저, 예: VMware)처럼 서로 다른 VLAN의 VM을 품은 가상화 호스트는 단말이지만 Trunk Port로 연결한다.
- **Voice VLAN**(보이스 VLAN): 스위치 포트 하나에 Cisco IP Phone을 꽂고, 전화기 뒤 포트에 PC를 연결하는 구조. Access Port에 `switchport access vlan <data>`와 `switchport voice vlan <voice>`를 함께 지정하면 음성(태그됨)과 데이터(비태그)가 분리된다.
- **Native VLAN**(네이티브 VLAN): Trunk Port에서 **802.1Q 태그 없이(untagged)** 송수신되는 VLAN. 기본값은 **VLAN 1**이지만 보안(VLAN Hopping 등)을 위해 미사용 VLAN(예: VLAN 199)으로 변경하는 것이 모범 사례다. 양쪽 트렁크의 Native VLAN은 반드시 일치시켜야 한다.
- **Allowed VLAN**: 기본값은 모든 VLAN(1–4094) 허용. `switchport trunk allowed vlan`으로 필요한 VLAN만 통과시켜 불필요한 플러딩을 막는다.

### DTP (21-09)
**DTP**(Dynamic Trunking Protocol, 동적 트렁킹 프로토콜)는 Cisco 스위치 간 트렁크 형성을 자동 협상하는 Cisco 독자 프로토콜이다. 보안·안정성을 위해 실무에서는 수동 설정(`access`/`trunk`)과 `switchport nonegotiate`(DTP 비활성화)를 권장한다.

| 로컬 \ 상대 | `access` | `dynamic auto` | `dynamic desirable` | `trunk` |
|---|---|---|---|---|
| **`access`** | Access | Access | Access | 불일치(통신 불가) |
| **`dynamic auto`** (신형 기본) | Access | **Access** | Trunk | Trunk |
| **`dynamic desirable`** (구형 기본) | Access | Trunk | Trunk | Trunk |
| **`trunk`** | 불일치 | Trunk | Trunk | Trunk |

### VTP (21-10)
**VTP**(VLAN Trunking Protocol)는 한 스위치에서 VLAN을 생성·수정·삭제하면 같은 **VTP Domain**(도메인)의 다른 스위치에 VLAN DB를 자동 동기화한다(포트 할당은 수동).
- **VTP Server**: VLAN 추가·수정·삭제 가능. 다른 Server의 **Configuration Revision Number**가 더 높으면 그 DB로 덮어쓴다.
- **VTP Client**: VLAN 편집 불가. 가장 높은 Revision Number를 가진 광고를 받아 동기화한다.
- **VTP Transparent**: VTP 도메인에 참여하지 않고 로컬 VLAN만 관리. 받은 VTP 광고는 다른 스위치로 중계(pass through)한다.
- ⚠️ **주의**: Revision Number가 더 높은 중고 스위치를 도메인에 꽂으면 운영 중인 전체 VLAN이 날아갈 수 있다. 또한 DTP와 VTP를 함께 쓸 때 VTP Domain 이름이 다르면 DTP 트렁크가 맺어지지 않는다.

## 3. Inter-VLAN Routing (VLAN 간 라우팅)

서로 다른 VLAN은 서로 다른 IP 서브넷이므로 L3 장비(라우터 또는 L3 스위치)를 거쳐야 통신한다.

| 방식 | 구성 (22-02 ~ 22-04) | 장점 | 단점 |
|---|---|---|---|
| **Option 1: Separate Interfaces** | VLAN마다 라우터 물리 포트 1개씩 연결(Access Port) | 설정 단순, 대역폭 분리 | VLAN 수만큼 라우터 포트 소모, 확장성 낮음 |
| **Option 2: Router on a Stick (ROAS)** | 스위치 Trunk ↔ 라우터 물리 포트 1개에 **Subinterface**(서브인터페이스) 여러 개 생성 | 라우터 포트 절약 | 단일 물리 링크에 VLAN 간 트래픽이 왕복(대역폭 경합) |
| **Option 3: Layer 3 Switch (SVI)** | L3 스위치에서 `ip routing` 켜고 VLAN별 **SVI**(Switched Virtual Interface)에 게이트웨이 IP 부여 | 스위치 백플레인에서 고속 하드웨어 라우팅 | WAN 연결·고급 NAT/VPN은 별도 라우터 필요할 수 있음 |

- L3 스위치에서 외부 라우터로 가는 포트처럼 L3 전용 물리 포트가 필요하면 `no switchport`로 **Routed Port**(라우티드 포트)로 전환해 IP를 직접 할당한다.

## 4. DHCP (동적 호스트 구성 프로토콜)

### 동작 원리와 역할 (23-02)
**DHCP**(Dynamic Host Configuration Protocol)는 클라이언트에게 IP 주소, Subnet Mask, Default Gateway, DNS 서버 등을 자동 할당하는 클라이언트/서버 프로토콜이다(UDP 67=서버, 68=클라이언트).
- **DORA 4단계**: **D**iscover(클라이언트 브로드캐스트) → **O**ffer(서버 제안) → **R**equest(클라이언트 요청) → **A**cknowledge(서버 확정).
- PC·노트북 등 다수의 이동/일반 단말에 적합하다. 반면 서버·라우터·스위치 같은 인프라 장비는 고정(Static) IP를 수동 설정한다.

### 3가지 Cisco IOS 구성 (23-03 ~ 23-05)
1. **Cisco IOS DHCP Server**: 라우터 자체가 DHCP 풀을 운영. 고정 IP로 쓸 대역(게이트웨이·서버 등)은 반드시 `ip dhcp excluded-address`로 먼저 제외한다.
2. **DHCP Relay Agent (External DHCP Server)**: DHCP 서버가 다른 서브넷에 있을 때, 라우터는 기본적으로 클라이언트 브로드캐스트(DHCP Discover)를 넘기지 않는다. 클라이언트가 연결된 라우터 인터페이스에 `ip helper-address <DHCP-server-IP>`를 넣으면 브로드캐스트를 유니캐스트로 바꿔 DHCP 서버로 전달한다.
3. **Cisco Router as DHCP Client**: 고정 공인 IP를 구매하지 않은 소규모 지사 라우터의 WAN(outside) 인터페이스에 `ip address dhcp`를 설정해 ISP로부터 공인 IP를 자동 수신한다.

## 5. Network Redundancy & HSRP (네트워크 이중화와 HSRP)

### FHRP 개요 (24-02, 24-03)
게이트웨이 라우터가 하나뿐이면 **SPOF**(Single Point of Failure, 단일 장애점)가 된다. 호스트는 Default Gateway를 하나만 쓰므로, 여러 물리 라우터를 묶어 하나의 **Virtual IP**(VIP, 가상 IP)와 **Virtual MAC**을 공유하게 만드는 기술이 **FHRP**(First Hop Redundancy Protocol)다.

| 프로토콜 | 표준 여부 | 동작 방식 | 특징 |
|---|---|---|---|
| **HSRP** (Hot Standby Router Protocol) | Cisco 독자 | Active / Standby | 기본 Priority 100, Preempt 기본 꺼짐. 가장 중요 |
| **VRRP** (Virtual Router Redundancy Protocol) | 개방 표준 | Master / Backup | HSRP와 유사, Preempt 기본 켜짐 |
| **GLBP** (Gateway Load Balancing Protocol) | Cisco 독자 | **Active / Active** | 단일 그룹에서 여러 라우터로 부하 분산 |

### HSRP 동작·선출·버전 (24-04, 24-05)
- 두 라우터 인터페이스에 각자 고유한 물리 IP를 부여하고, 동일한 그룹 번호와 **VIP**를 설정한다.
- **Active** 라우터가 VIP와 Virtual MAC을 소유하며 ARP 응답과 트래픽 전달을 맡는다. **Standby** 라우터는 Hello 메시지(기본 **Hello 3초 / Hold 10초**)를 감시하다가 Active가 응답하지 않으면 즉시 Active로 승격한다.
- **선출 기준**: **Priority**가 높은 라우터(기본 100, 범위 0–255) → 동률이면 인터페이스의 **IP 주소가 높은** 라우터.
- **Preemption**(선점): 기본값은 **비활성화**. 꺼져 있으면 장애 후 복구된 높은 Priority 라우터도 Standby로 남는다. `standby <group> preempt`를 켜야 복구 시 Active 권한을 되찾는다.
- **HSRP Version**: 기본값은 **Version 1**(그룹 0–255, Virtual MAC `0000.0C07.ACxx`, 멀티캐스트 `224.0.0.2`). **Version 2**는 그룹 0–4095, Virtual MAC `0000.0C9F.Fxxx`, 멀티캐스트 `224.0.0.102` 지원. 양쪽 버전이 일치해야 한다.
- **Active/Active 부하 분산 패턴**:
  - 같은 서브넷에 HSRP 그룹 2개(VIP 2개)를 두고 PC 절반씩 다른 VIP를 쓰거나(Option 1),
  - **VLAN/서브넷마다** R1과 R2의 Active 역할을 교차 배치한다(예: VLAN 10은 R1 Active, VLAN 20은 R2 Active — 실무 표준, Option 2).

## ⌨️ 설정 명령어 (Configuration)

```text
! === 1. VLAN · Access · Trunk · Voice · Native · DTP · VTP ===
SW1(config)# vlan 10
SW1(config-vlan)# name Eng
SW1(config)# vlan 199
SW1(config-vlan)# name Native

SW1(config)# interface range FastEthernet 0/3 - 5
SW1(config-if-range)# switchport mode access           ! 수동 Access 포트
SW1(config-if-range)# switchport access vlan 10        ! 데이터 VLAN 할당
SW1(config-if-range)# switchport voice vlan 20         ! IP 폰용 Voice VLAN

SW1(config)# interface GigabitEthernet 0/1
SW1(config-if)# switchport trunk encapsulation dot1q   ! 일부 L3 스위치에서 필수
SW1(config-if)# switchport mode trunk                  ! 수동 Trunk 포트
SW1(config-if)# switchport nonegotiate                 ! DTP 비활성화
SW1(config-if)# switchport trunk native vlan 199       ! Native VLAN 변경
SW1(config-if)# switchport trunk allowed vlan 10,20    ! 허용 VLAN 제한 (추가 시 add 사용)

SW1(config)# vtp domain Flackbox
SW1(config)# vtp mode transparent                      ! server | client | transparent

! === 2. Inter-VLAN Routing (ROAS vs L3 Switch SVI) ===
! [ROAS] 라우터 서브인터페이스
R1(config)# interface FastEthernet 0/1
R1(config-if)# no ip address                           ! 물리 인터페이스 IP 제거
R1(config-if)# no shutdown
R1(config)# interface FastEthernet 0/1.10
R1(config-subif)# encapsulation dot1q 10               ! Native VLAN이면 끝에 native 추가
R1(config-subif)# ip address 10.10.10.1 255.255.255.0

! [L3 Switch] SVI 및 Routed Port
SW2(config)# ip routing                                ! L3 라우팅 활성화 필수
SW2(config)# interface vlan 10
SW2(config-if)# ip address 10.10.10.1 255.255.255.0
SW2(config-if)# no shutdown
SW2(config)# interface GigabitEthernet 0/1
SW2(config-if)# no switchport                          ! L3 Routed Port 전환
SW2(config-if)# ip address 10.10.100.1 255.255.255.0

! === 3. DHCP (Server · Relay · Client) ===
R1(config)# ip dhcp excluded-address 10.10.10.1 10.10.10.10
R1(config)# ip dhcp pool 10.10.10.0_Clients
R1(dhcp-config)# network 10.10.10.0 255.255.255.0
R1(dhcp-config)# default-router 10.10.10.1
R1(dhcp-config)# dns-server 10.10.20.10

R1(config)# interface FastEthernet 0/1                 ! 클라이언트 측 인터페이스
R1(config-if)# ip helper-address 10.10.20.10           ! 외부 DHCP 서버로 릴레이

R1(config)# interface FastEthernet 0/0                 ! WAN(ISP) 측 인터페이스
R1(config-if)# ip address dhcp                         ! DHCP 클라이언트로 IP 수신
R1(config-if)# no shutdown

! === 4. HSRP ===
R1(config)# interface GigabitEthernet 0/1
R1(config-if)# ip address 10.10.10.2 255.255.255.0
R1(config-if)# standby version 2                       ! 양쪽 동일 버전 필수 (기본 v1)
R1(config-if)# standby 1 ip 10.10.10.1                 ! 가상 게이트웨이 IP (VIP)
R1(config-if)# standby 1 priority 110                  ! 기본 100, 높을수록 Active
R1(config-if)# standby 1 preempt                       ! 복구 시 Active 권한 선점
```

## 🔍 확인 명령어 (Verification)

| Command | 무엇을 보나 |
|---|---|
| `show vlan brief` | 생성된 VLAN 목록, 상태(`active`), 각 VLAN에 속한 **Access Port** (Trunk Port는 미표시) |
| `show interfaces trunk` | Trunk 포트 목록, 캡슐화(`802.1q`), Native VLAN, Allowed/Active VLAN |
| `show interfaces <int> switchport` | 포트의 Admin/Operational 모드, Access VLAN, Native VLAN, Voice VLAN, DTP 협상 여부 |
| `show vtp status` | VTP 버전, 도메인명, 동작 모드(Server/Client/Transparent), **Configuration Revision** |
| `show ip interface brief` | SVI, 서브인터페이스, 물리 포트의 IP 및 Up/Up 상태 확인 |
| `show ip dhcp pool` | DHCP 풀별 전체/임대(Leased)/제외(Excluded) 주소 수 |
| `show ip dhcp binding` | 현재 DHCP로 임대된 IP 주소와 클라이언트 MAC/Client-ID 매핑 |
| `show dhcp lease` | 라우터가 DHCP 클라이언트로 받은 IP, 임대 기간(Lease/Renewal/Rebind), 서버 IP |
| `show standby` / `show standby brief` | HSRP 그룹별 상태(Active/Standby), VIP, Virtual MAC, Priority, Preempt, Hello/Hold 타이머 |

## ⚠️ 시험 포인트 (Exam Tips)
- **`show vlan brief` 함정**: Trunk로 동작 중인 포트는 `show vlan brief` 출력에 나타나지 않는다. Trunk 확인은 `show interfaces trunk`를 쓴다.
- **Allowed VLAN 덮어쓰기 함정**: 이미 허용된 VLAN 목록에 VLAN 30을 추가하려면 `switchport trunk allowed vlan add 30`을 써야 한다. `add`를 빼면 기존 VLAN이 전부 차단된다.
- **DTP 양쪽 `dynamic auto`**: 신형 스위치 기본값은 `dynamic auto`이므로, 양쪽 모두 기본 상태면 트렁크가 만들어지지 않고 Access 모드가 된다.
- **SVI가 Up/Up이 되려면**: (1) 해당 VLAN이 VLAN DB에 존재, (2) 그 VLAN을 나르는 Access 또는 Trunk 포트가 최소 1개 Up 상태, (3) `interface vlan X`가 `no shutdown` 상태여야 한다.
- **ROAS 물리 인터페이스**: 물리 인터페이스(`f0/1`)에는 IP를 넣지 말고 반드시 `no shutdown`을 해야 하위 서브인터페이스들이 살아난다.
- **DHCP Relay 위치**: `ip helper-address`는 DHCP 서버 쪽 인터페이스가 아니라 **클라이언트(브로드캐스트가 들어오는) 쪽 게이트웨이 인터페이스**에 설정한다.
- **HSRP 기본값 암기**: Version 1, Priority **100**, Hello **3초** / Hold **10초**, Preempt **Disabled**, v1 Virtual MAC `0000.0C07.ACxx`(xx=그룹 16진수).
- **HSRP Preempt 함정**: R1의 Priority를 110으로 올렸더라도 R2가 이미 Active이고 R1에 `preempt`가 없으면, R2가 내려가기 전까지 R1은 Active가 되지 않는다.

## 🧪 실습 (Lab)
- **Lab 22-1 (`22-1 VLAN and Inter-VLAN Routing Configuration.pkt`)**: SW1(VTP Server)·SW2(Transparent)·SW3(Client) 구성 → Trunk 및 Native VLAN 199 설정 → PC 포트 VLAN 할당 → Inter-VLAN Routing 3가지 방식(물리 인터페이스 분리 → Router on a Stick → L3 스위치 SVI)을 순서대로 구현·검증.
- **Lab 23-1 (`23-1 DHCP Configuration.pkt`)**: R1 외부 포트(`Fa0/0`)를 DHCP 클라이언트로 설정해 ISP에서 IP 획득 → R1을 내부 DHCP 서버로 설정(10.10.10.1–10 제외, DNS 포함) 후 PC 임대·도메인 핑 확인 → R1 DHCP 서버 제거 후 외부 DHCP 서버(10.10.20.10)를 위해 `ip helper-address` 설정·검증.
- **Lab 24-1 (`24-1 HSRP Configuration.pkt`)**: 10.10.10.0/24에 VIP `10.10.10.1`로 기본 HSRP 설정 → 물리 MAC과 Virtual MAC 비교 및 PC ARP 확인 → R1에 Priority·Preempt 적용 → PC에서 연속 핑(`ping 10.10.10.1 -n 1000`)을 걸어 둔 채 R1을 재부팅하여 R2로 페일오버 후 R1 복구 시 자동 선점(preemption) 확인.

## 📖 영어 용어집 (Glossary)

| English | 한국어 | 한 줄 뜻 |
|---|---|---|
| Access Layer | 액세스 계층 | PC·IP 폰·AP 등 최종 단말이 연결되는 캠퍼스 최하단 계층 |
| Collapsed Core | 축약 코어 | 중소 규모 망에서 Distribution과 Core 계층을 하나로 합친 설계 |
| Spine-Leaf | 스파인-리프 | 모든 Leaf가 모든 Spine에 풀 메시로 연결되는 2계층 데이터센터 구조 |
| Broadcast Domain | 브로드캐스트 도메인 | L2 브로드캐스트 프레임이 도달하는 범위(VLAN/라우터로 분리) |
| VLAN | 가상 LAN | 스위치 포트를 논리적으로 묶어 별도의 Broadcast Domain을 만드는 기술 |
| Access Port | 액세스 포트 | 단일 데이터 VLAN에 속하며 단말에 untagged 프레임을 전달하는 포트 |
| Trunk Port | 트렁크 포트 | 802.1Q 태그를 붙여 여러 VLAN 트래픽을 동시에 전달하는 링크 |
| 802.1Q (Dot1Q) | 802.1Q 트렁킹 | 이더넷 프레임에 4바이트 VLAN 태그를 삽입하는 IEEE 표준 프로토콜 |
| Native VLAN | 네이티브 VLAN | 트렁크 링크에서 802.1Q 태그 없이 전달되는 VLAN(기본 VLAN 1) |
| Voice VLAN | 보이스 VLAN | IP 폰의 음성 트래픽을 PC 데이터 VLAN과 분리해 전달하는 포트 설정 |
| DTP | 동적 트렁킹 프로토콜 | Cisco 스위치 간 트렁크 여부를 자동 협상하는 독자 프로토콜 |
| VTP | VLAN 트렁킹 프로토콜 | 도메인 내 스위치끼리 VLAN 데이터베이스를 동기화하는 Cisco 프로토콜 |
| Router on a Stick (ROAS) | 라우터 온 어 스틱 | 라우터 물리 포트 1개에 서브인터페이스를 나눠 VLAN 간 라우팅하는 방식 |
| SVI | 스위치 가상 인터페이스 | L3 스위치에서 특정 VLAN의 L3 게이트웨이 역할을 하는 논리 인터페이스 |
| DHCP Relay Agent | DHCP 릴레이 에이전트 | 다른 서브넷의 DHCP 서버로 클라이언트 브로드캐스트를 유니캐스트 전달(`ip helper-address`) |
| FHRP | 첫 홉 이중화 프로토콜 | 여러 라우터가 가상 IP·MAC을 공유해 게이트웨이 장애를 자동 복구하는 기술군 |
| HSRP | 핫 스탠바이 라우터 프로토콜 | Cisco 독자 Active/Standby 방식의 FHRP |
| Preemption | 선점 | 장애에서 복구된 더 높은 Priority의 라우터가 Active 역할을 되찾는 기능 |

## ✅ 확인 문제 (Practice Questions)

**Q1.** Two Cisco switches are connected with a crossover cable. SW1's Gi0/1 is configured with `switchport mode dynamic auto` and SW2's Gi0/1 is left at the default setting on a modern Catalyst switch (`dynamic auto`). What is the resulting operational mode of the link?
- A. Trunk (802.1Q)
- B. Static access
- C. Dynamic access (no trunk formed)
- D. Err-disabled

**Q2.** A network engineer configures Router on a Stick on R1 for VLAN 10 (10.10.10.0/24) and VLAN 20 (10.10.20.0/24). Subinterfaces `Fa0/1.10` and `Fa0/1.20` are configured with IP addresses and `encapsulation dot1q`, and the switch port is set to trunk. However, hosts cannot ping their default gateway, and `show ip interface brief` shows `Fa0/1.10` and `Fa0/1.20` as `administratively down`. What is the most likely cause?
- A. `ip routing` is not enabled on R1.
- B. The physical interface `Fa0/1` is still shut down.
- C. The Native VLAN was not configured on `Fa0/1.10`.
- D. DTP is disabled on the switch trunk port.

**Q3.** Which two statements accurately describe DHCP relay (`ip helper-address`) on a Cisco router? *(Choose two.)*
- A. It must be configured on the router interface facing the DHCP clients.
- B. It must be configured on the router interface facing the DHCP server.
- C. It converts incoming DHCP client broadcast messages into unicast packets sent to the DHCP server.
- D. It requires the Cisco router to also host a local `ip dhcp pool` for the client subnet.
- E. It operates at Layer 2 by tagging DHCP Discover frames with the Native VLAN.

**Q4.** Refer to the `show standby` output below from R1:
```text
GigabitEthernet0/1 - Group 1
  State is Standby
  Virtual IP address is 10.10.10.1
  Active virtual MAC address is 0000.0C07.AC01
  Hello time 3 sec, hold time 10 sec
  Preemption disabled
  Active router is 10.10.10.3, priority 100 (expires in 8.432 sec)
  Standby router is local
  Priority 120 (configured 120)
```
Why is R1 currently in the **Standby** state even though its priority (120) is higher than R2's priority (100)?
- A. R1 is running HSRP version 1 while R2 is running HSRP version 2.
- B. HSRP selects the lowest priority as the Active router.
- C. R2 has a higher IP address (10.10.10.3), which overrides priority.
- D. Preemption is disabled on R1, so R1 did not take over from the existing Active router.

**Q5.** Which FHRP protocol is an open standard, and which Cisco proprietary FHRP supports active/active load balancing within a single group?
- A. VRRP / GLBP
- B. HSRP / VRRP
- C. GLBP / HSRP
- D. VRRP / HSRP

**Q6.** Which two requirements must be met for a Layer 3 switch SVI (`interface vlan 20`) to reach an `up/up` state and route traffic between VLANs? *(Choose two.)*
- A. `ip routing` must be enabled globally on the Layer 3 switch.
- B. `no switchport` must be configured under `interface vlan 20`.
- C. VLAN 20 must exist in the VLAN database and have at least one active access or trunk port carrying it.
- D. VTP mode must be set to `server` on the Layer 3 switch.
- E. `encapsulation dot1q 20` must be configured under `interface vlan 20`.

> [!success]- 정답과 해설
> **Q1. C** — `dynamic auto`는 상대가 `trunk`나 `dynamic desirable`일 때만 트렁크를 맺는다. 양쪽 모두 `dynamic auto`이면 트렁크가 형성되지 않고 Access 모드로 동작한다. (A는 한쪽 이상이 `trunk` 또는 `desirable`일 때만 해당)
>
> **Q2. B** — ROAS에서 서브인터페이스는 상위 물리 인터페이스의 상태를 상속한다. `Fa0/1`에 `no shutdown`을 하지 않으면 모든 서브인터페이스가 `administratively down` 상태로 남는다. (A는 라우터에서 `ip routing`이 기본 활성화되어 있어 오답)
>
> **Q3. A, C** — `ip helper-address <서버IP>`는 클라이언트 브로드캐스트가 유입되는 게이트웨이 인터페이스에 설정하며, 브로드캐스트를 유니캐스트로 변환해 외부 DHCP 서버에 전달한다. (B는 서버 측이 아니라 클라이언트 측에 넣어야 하므로 오답)
>
> **Q4. D** — 출력에 `Preemption disabled`로 되어 있다. R2가 이미 Active인 상태에서 R1이 나중에 올라오거나 Priority를 높였더라도 Preempt가 꺼져 있으면 Active를 빼앗지 못한다. (B는 높은 Priority가 우선이므로 오답, C는 IP 주소는 Priority 동률일 때만 타이브레이커)
>
> **Q5. A** — VRRP는 개방 표준(Active/Standby), GLBP는 Cisco 독자 프로토콜로 단일 그룹 내 Active/Active 부하 분산을 지원한다. (HSRP는 Cisco 독자 Active/Standby)
>
> **Q6. A, C** — L3 스위치는 전역 `ip routing`이 필요하며, SVI 프로토콜이 Up 되려면 해당 VLAN이 DB에 존재하고 이를 전달하는 활성 포트가 1개 이상 있어야 한다. (`no switchport`는 물리 포트를 Routed Port로 바꿀 때 쓰며 SVI에는 쓰지 않으므로 B는 오답)
