---
type: topic
tags: [CCNA, 강의]
project: ccna
date: 2026-12-21
원본: "Packt CCNA 200-301 Study Notes 섹션 25·26"
---

# CCNA 강의 09 — STP와 EtherChannel (Spanning Tree Protocol and EtherChannel)

상위: [[Packt CCNA 200-301 강의_261221]]

> **원본 섹션**: 25 Spanning Tree Protocol, 26 EtherChannel · **실습**: Lab 25-1, 25-2, 26-1 · **시험 영역**: 2 Network Access (20%)

## 🎯 학습 목표 (Objectives)
- **Explain** Layer 2 loops, broadcast storms, and how STP prevents loops while providing automatic failover — L2 루프·브로드캐스트 스톰과 STP의 루프 방지 원리를 설명한다.
- **Determine** the Root Bridge, Root Ports, Designated Ports, and Blocking/Alternate Ports using Bridge ID, Path Cost, and Port ID — BID·경로 비용·포트 ID로 STP 토폴로지를 계산한다.
- **Compare** STP versions (802.1D, PVST+, 802.1w RSTP, RPVST+, 802.1s MSTP) and convergence mechanisms — STP 버전별 포트 상태·수렴 방식 차이를 비교한다.
- **Configure and verify** Root Bridge placement, PortFast, BPDU Guard, Root Guard, BPDU Filter, and Loop Guard — 루트 브리지 배치와 STP 보호 기능을 설정·검증한다.
- **Configure and verify** Layer 2 and Layer 3 EtherChannel using LACP, PAgP, and Static modes — L2/L3 EtherChannel을 구성하고 상태를 검증한다.

## 1. Spanning Tree Protocol (STP) 원리

### L2 루프와 STP가 필요한 이유 (25-02 ~ 25-04)
- L3 IP 헤더에는 **TTL**(Time to Live) 필드가 있어 라우팅 루프 패킷을 폐기하지만, L2 Ethernet 헤더에는 TTL이 없다.
- 스위치 간에 이중화 링크가 있으면 ARP 같은 브로드캐스트 프레임이 양방향으로 무한 순환하며 **Broadcast Storm**(브로드캐스트 스톰)이 발생해 스위치 CPU와 대역폭이 마비된다.
- **STP**(Spanning Tree Protocol, 스패닝 트리 프로토콜)는 스위치끼리 **BPDU**(Bridge Protocol Data Unit)를 교환해 루프 가능 경로의 한쪽 포트를 논리적으로 차단(Blocking)하고, 주 경로 장애 시 차단된 포트를 자동 개방해 페일오버한다. (초기 스위치 명칭인 **Bridge**에서 용어가 유래했다.)

### Root Bridge 선출과 경로 비용 (25-05)
- **Bridge ID (BID)**: `Bridge Priority`(기본 **32768**, 4096 배수로 0–61440 설정) + **Extended System ID**(VLAN 번호, 예: VLAN 1이면 기본값 `32769`) + 스위치 **MAC 주소**.
- **Root Bridge**(루트 브리지): 네트워크에서 **BID가 가장 낮은** 스위치. 우선순위를 바꾸지 않으면 가장 오래된(낮은 MAC) 저성능 스위치가 루트가 될 위험이 있다.
- **Root Path Cost**: Root Bridge(비용 0 광고)까지 지나가는 모든 수신 링크 비용의 합계. 대역폭이 클수록 비용이 낮다.

| 링크 속도 | Short-Mode Cost (16-bit, 기본) | Long-Mode Cost (32-bit, 신형) |
|---|---|---|
| 10 Mbps | 100 | 2,000,000 |
| 100 Mbps | 19 | 200,000 |
| 1 Gbps | 4 | 20,000 |
| 10 Gbps | 2 | 2,000 |
| 20 Gbps 이상 | 1 (구분 불가) | 1,000 (100G=200, 1T=20) |

> Long-Mode(`spanning-tree pathcost method long`)를 쓸 때는 모든 스위치에 동일하게 적용해야 한다.

### 포트 역할 결정 4단계 (25-05)
1. **Root Bridge 결정**: 가장 낮은 BID. **Root Bridge의 모든 포트는 Designated Port(DP)**.
2. **Root Port(RP) 결정**: Non-Root 스위치마다 **정확히 1개**, Root Bridge로 가는 최단 경로 포트.
   - 타이브레이커 순서: ① 누적 Root Path Cost 최소 → ② **상대(송신) 스위치의 BID** 최소 → ③ **상대(송신) 스위치의 Port ID**(Port Priority 기본 128 + Port Number) 최소 → ④ 로컬 Port ID 최소.
3. **Designated Port(DP) 결정**: 각 링크(세그먼트)마다 1개. Root Port 반대편은 무조건 DP이며, 남은 링크에서는 Root까지 비용이 더 낮은(동률이면 BID가 낮은) 스위치 쪽이 DP.
4. **Blocking / Alternate Port 결정**: RP도 DP도 아닌 남은 포트(더 우수한 BPDU를 수신하는 쪽). 한 링크의 한쪽 포트만 차단되며, 데이터는 막지만 DP가 보내는 BPDU는 계속 수신한다.

```mermaid
flowchart TB
  RB["Root Bridge (Core1)<br/>BID 24577"] -- "DP (Cost 4)" ---|"RP"| SW1["Dist1<br/>BID 28673"]
  RB -- "DP (Cost 4)" ---|"RP"| SW2["Dist2<br/>BID 32769"]
  SW1 -- "DP" ---|"Altn / BLK"| SW2
```

## 2. STP 버전, 포트 상태와 수렴 (25-06, 25-16, 25-17)

| 버전 | 표준/독자 | VLAN 인스턴스 | 수렴 속도 | 특징 |
|---|---|---|---|---|
| **802.1D (STP)** | IEEE 표준 | 전체 VLAN 1개 | 느림 (최대 50초) | 타이머 기반 원조 STP |
| **PVST+** | Cisco 독자 | VLAN당 1개 | 느림 (최대 50초) | 대부분 Cisco 스위치 기본값. VLAN별 부하 분산 가능 |
| **802.1w (RSTP)** | IEEE 표준 | 전체 VLAN 1개 | 빠름 (수 초) | Proposal/Agreement 핸드셰이크 사용 |
| **RPVST+** | Cisco 독자 | VLAN당 1개 | 빠름 (수 초) | Cisco 권장(`spanning-tree mode rapid-pvst`) |
| **802.1s (MSTP)** | IEEE 표준 | VLAN 그룹별 | 빠름 (수 초) | 대규모 망에서 여러 VLAN을 소수 인스턴스로 매핑 |

- **802.1D / PVST+ 포트 상태 및 타이머**:
  - `Disabled` → `Blocking`(**Max Age 20초**) → `Listening`(Forward Delay **15초**, BPDU 송수신, MAC 미학습) → `Learning`(Forward Delay **15초**, MAC 학습, 데이터 미전달) → `Forwarding`. Hello 타이머 기본 **2초**.
  - 새 링크 활성화 시 30초(Listening+Learning), 간접 장애 시 최대 50초(Max Age+30초) 소요.
- **802.1w / RPVST+ 포트 상태 및 역할**:
  - 상태를 3개로 단순화: **`Discarding`**(기존 Disabled·Blocking·Listening 통합) → **`Learning`** → **`Forwarding`**.
  - 차단 포트를 세분화: **Alternate Port**(Root Port의 예비, 즉시 페일오버 가능) vs **Backup Port**(허브가 연결된 Half-Duplex 공유 세그먼트에서 DP의 예비, 고속 수렴 불가).
  - **Proposal/Agreement Sync** 고속 수렴은 **Full-Duplex Point-to-Point** 링크에서만 동작한다(Half-Duplex Shared 링크는 불가). 구버전 STP 스위치가 섞이면 해당 포트만 하위 호환 모드로 폴백한다.

## 3. Root 배치, HSRP 정렬 및 STP 보호 기능

### Root Bridge 배치와 HSRP 정렬 (25-09, 25-10)
- 코어/분배 이중화 쌍을 각각 `root primary`(Priority `24576`, 현재 루트가 더 낮으면 그보다 4096 낮게 설정)와 `root secondary`(Priority `28672`)로 지정한다.
- **STP·HSRP 정렬**: VLAN 10의 STP Root Bridge와 HSRP Active 라우터를 같은 장비(또는 같은 쪽 Core/Dist)로, VLAN 20은 반대쪽 장비로 맞추면 트래픽이 불필요하게 스위치 간 링크를 우회하지 않고 부하 분산된다.

### STP 확장·보호 기능 비교 (25-11 ~ 25-15)

| 기능 | 목적 및 적용 대상 | 위반(트리거) 시 동작 | 복구 방식 |
|---|---|---|---|
| **PortFast** (Edge Port) | 단말 1대 연결 포트(Access)가 30초 대기 없이 즉시 Forwarding. 트렁크 단말(ROAS·하이퍼바이저)은 `portfast trunk` | BPDU 수신 시 Edge 상태 해제 후 일반 STP 포트로 전환 | 자동 |
| **BPDU Guard** | PortFast 포트에 무단 스위치 연결로 인한 루프 차단 | BPDU 수신 즉시 **`err-disabled`**(포트 다운) | 수동 `shut`/`no shut` (또는 `errdisable recovery`) |
| **Root Guard** | 하위 포트에서 무단 스위치가 Root Bridge가 되는 것 방지 (DP에 적용) | 더 우수한(Superior) BPDU 수신 시 **`root-inconsistent`**(차단) | 우수 BPDU 중단 시 자동 복구 |
| **BPDU Filter** | 특수 상황(레거시 스위치 등)에서 BPDU 필터링. **일반적으로 비권장** | 전역: PortFast 포트에서 송신 중단, 수신 시 일반 STP 복귀 / **인터페이스**: 송수신 모두 차단(**사실상 STP 끄기**) | — |
| **Loop Guard** | 광케이블 단선 등 단방향 링크 장애로 Root/Alternate 포트가 DP로 바뀌며 생기는 루프 방지 | BPDU 미수신 시 **`loop-inconsistent`**(`*LOOP_Inc`, 차단) | BPDU 재수신 시 자동 복구 |

- **Loop Guard vs Root Guard**: 동일 포트에 함께 적용할 수 없다(상호 배타적). 또한 Loop Guard는 DP(단말 포트 포함)에는 영향을 주지 않는다. 단방향 링크 장애의 또 다른 L2 해법은 **UDLD**(Unidirectional Link Detection)다.

## 4. EtherChannel (이더채널 / LAG)

### 개념과 부하 분산 (26-02, 26-03)
- 캠퍼스 설계의 **Oversubscription**(초과 가입비) 기준은 보통 Access→Distribution **20:1**, Distribution→Core **4:1**이다.
- 스위치 간 업링크를 여러 개 꽂아도 STP가 1개만 남기고 나머지를 Blocking한다. **EtherChannel**(Port Channel / LAG)은 최대 8개의 활성 물리 링크(LACP는 예비 포함 최대 16개 구성)를 **하나의 논리 인터페이스**로 묶어 STP 차단을 피하고 대역폭 확장과 이중화를 동시에 얻는다. (서버 측 유사 기술은 **NIC Teaming / Bonding**.)
- **Per-Flow Load Balancing**: 동일 통신 흐름(Flow, 예: PC-1→Server-1)의 패킷은 순서 뒤바뀜을 막기 위해 항상 같은 물리 링크 1개만 탄다(라운드 로빈 방식이 아님). 따라서 단일 Flow의 최대 속도는 멤버 링크 1개 속도이고, 여러 Flow가 모일 때 전체 합산 대역폭을 활용한다.

### 협상 프로토콜과 모드 조합 (26-04)

| 프로토콜 | 표준 여부 | 성립 조합 | 실패 조합 |
|---|---|---|---|
| **LACP** (802.3ad / 802.1AX) | IEEE 개방 표준 (**권장**) | `active`–`active`, `active`–`passive` | `passive`–`passive` |
| **PAgP** | Cisco 독자 | `desirable`–`desirable`, `desirable`–`auto` | `auto`–`auto` |
| **Static (`on`)** | 협상 없음 | `on`–`on` | `on`과 LACP/PAgP 혼합 |

- **양쪽 일치 필수 조건**: 속도(Speed), 이중화(Duplex), Access/Trunk 모드, Access VLAN, Trunk의 Native VLAN 및 Allowed VLAN 목록. 채널 생성 후에는 물리 포트가 아니라 **`interface port-channel X`**에 설정하는 것이 안전하다.

### Multi-Chassis EtherChannel & Layer 3 EtherChannel (26-06, 26-07)
- 일반 EtherChannel은 물리 스위치 1쌍 사이에서만 맺어진다. 상위 이중화 스위치 2대에 걸쳐 하나의 EtherChannel을 맺으려면 **Multi-Chassis EtherChannel** 기술이 필요하다:
  - **StackWise** (Catalyst 3750/3850/9000), **VSS** (Catalyst 4500/6500), **vPC** (Nexus).
- **Layer 3 EtherChannel**: L3 스위치 간 라우티드 번들. 물리 멤버 포트에 먼저 `no switchport`를 준 뒤 `channel-group`으로 묶고, `interface port-channel X`에 IP 주소를 할당한다. L3 포트이므로 STP가 포트를 차단하지 않는다.

## ⌨️ 설정 명령어 (Configuration)

```text
! === 1. STP 모드 · Root Bridge · 비용 ===
SW1(config)# spanning-tree mode rapid-pvst               ! RPVST+ 활성화
SW1(config)# spanning-tree pathcost method long          ! 32비트 경로 비용 (전체 스위치 통일)
Core1(config)# spanning-tree vlan 10 root primary        ! Priority 24576 자동 설정
Core2(config)# spanning-tree vlan 10 root secondary      ! Priority 28672 자동 설정
Core1(config)# spanning-tree vlan 10 priority 4096       ! 직접 지정 (4096 배수, 0~61440)
SW3(config-if)# spanning-tree cost 1                     ! 인터페이스 STP 비용 수동 조정

! === 2. STP 보호 기능 ===
SW1(config)# spanning-tree portfast default              ! 모든 Access 포트에 PortFast
SW1(config)# spanning-tree portfast bpduguard default    ! PortFast 포트에 BPDU Guard 전역 적용
SW1(config)# interface FastEthernet 0/10
SW1(config-if)# spanning-tree portfast                   ! 개별 포트 PortFast (트렁크는 끝에 trunk)
SW1(config-if)# spanning-tree bpduguard enable           ! 개별 포트 BPDU Guard
SW1(config-if)# spanning-tree guard root                 ! Root Guard (하위 스위치 방향 DP)
SW1(config-if)# spanning-tree guard loop                 ! Loop Guard (Root/Alternate 포트)
SW1(config)# errdisable recovery cause bpduguard         ! err-disabled 자동 복구 (선택)
SW1(config)# errdisable recovery interval 30             ! 자동 복구 대기 시간(초)

! === 3. Layer 2 EtherChannel (LACP) ===
SW1(config)# interface range FastEthernet 0/23 - 24
SW1(config-if-range)# channel-group 1 mode active        ! LACP: active/passive | PAgP: desirable/auto | Static: on
SW1(config)# interface port-channel 1
SW1(config-if)# switchport mode trunk                    ! 논리 포트채널에 트렁크 설정

! === 4. Layer 3 EtherChannel ===
SW1(config)# interface range GigabitEthernet 1/0/1 - 2
SW1(config-if-range)# no switchport                      ! 먼저 L3 포트로 전환
SW1(config-if-range)# channel-group 1 mode active
SW1(config)# interface port-channel 1
SW1(config-if)# no switchport
SW1(config-if)# ip address 192.168.0.1 255.255.255.252
SW1(config-if)# no shutdown
```

## 🔍 확인 명령어 (Verification)

| Command | 무엇을 보나 |
|---|---|
| `show spanning-tree [vlan <id>]` | Root ID, 자체 Bridge ID, 각 인터페이스의 Role(`Root`/`Desg`/`Altn`), 상태(`FWD`/`BLK`), Cost, Prio.Nbr, Type(`P2p`/`Shr`) |
| `show spanning-tree summary` | 현재 STP 모드(`pvst`/`rapid-pvst`/`mst`), PortFast·BPDU Guard·Loop Guard 전역 상태, VLAN별 상태 포트 수 |
| `show spanning-tree interface <int> detail` | 특정 포트의 PortFast·Loop Guard 적용 여부, 송수신 BPDU 카운터, 링크 타입 |
| `show spanning-tree pathcost method` | 현재 경로 비용 방식(`short` vs `long`) |
| `show mac address-table` | 스위치 MAC 학습 테이블(STP 포워딩 경로 확인) |
| `show etherchannel summary` | 포트채널 번호, 프로토콜(`LACP`/`PAgP`/`-`), 상태 플래그(`SU`=L2 정상, `RU`=L3 정상, `P`=번들 참여, `I`=단독, `s`=중단) |
| `show interfaces port-channel <num>` | 포트채널의 합산 대역폭, 업/다운 상태, 트래픽 카운터 |

## ⚠️ 시험 포인트 (Exam Tips)
- **BID 우선순위 숫자 함정**: HSRP는 Priority가 **높을수록** Active이지만, STP는 Bridge Priority(와 MAC, Cost, Port ID 모두)가 **낮을수록** 우선한다!
- **Port ID 타이브레이커 기준**: 같은 이웃 스위치로 가는 동일 비용 경로가 2개일 때, **내 포트 번호가 아니라 상대(송신) 스위치의 Port ID**가 더 낮은 쪽이 Root Port가 된다.
- **802.1D vs RSTP 상태 매핑**: RSTP의 `Discarding` = 802.1D의 `Disabled` + `Blocking` + `Listening`. RSTP에는 `Listening` 상태가 없다.
- **BPDU Guard vs Root Guard vs Loop Guard 구분**:
  - 단말 포트 BPDU 수신 → **BPDU Guard** (`err-disabled`, 수동 복구)
  - 하위 스위치 Superior BPDU 수신 → **Root Guard** (`root-inconsistent`, 자동 복구)
  - Root/Altn 포트 BPDU 끊김(단방향 장애) → **Loop Guard** (`loop-inconsistent`, 자동 복구)
- **BPDU Filter 인터페이스 설정 위험**: 인터페이스에서 `spanning-tree bpdufilter enable`을 쓰면 BPDU 송수신을 모두 무시해 사실상 STP가 꺼진다.
- **EtherChannel 프로토콜 불일치**: 한쪽은 `mode on`, 다른 쪽은 `mode active`로 설정하면 EtherChannel이 **절대 형성되지 않는다**(한쪽만 번들되어 루프·차단 발생).
- **`show etherchannel summary` 플래그**: `Po1(SU)` + `Fa0/23(P) Fa0/24(P)`가 정상 L2 EtherChannel, `Po1(RU)`가 정상 L3 EtherChannel이다. `SD`나 `I`(stand-alone)가 보이면 설정 불일치를 의심한다.
- **단일 Flow 최대 속도**: 1Gbps 포트 4개를 EtherChannel로 묶어도 PC 1대와 서버 1대 사이의 단일 세션 최대 속도는 **1Gbps**다(4Gbps 아님).

## 🧪 실습 (Lab)
- **Lab 25-1 (`25-1 STP Troubleshooting.pkt`)**: Packet Tracer에서 Link Lights 표시를 끈 뒤, CLI 명령어(`show spanning-tree`, `show mac address-table`)만으로 현재 Root Bridge(Acc3)와 차단 포트를 파악하고 PC1·PC2에서 인터넷(203.0.113.9)까지 실제 우회 경로를 도식화.
- **Lab 25-2 (`25-2 STP Configuration.pkt`)**: 전 스위치 모드를 `rapid-pvst`로 전환 → 코어/분배 스위치를 Primary/Secondary Root Bridge로 배치해 최단 경로 확보 → 단말 포트에 PortFast와 BPDU Guard 적용 → 비인가 Root 선출 방지를 위해 Root Guard 구성.
- **Lab 26-1 (`26-1 EtherChannel Configuration.pkt`)**: Acc3 업링크(LACP), Acc4 업링크(PAgP), CD1–CD2 링크(Static)를 L2 EtherChannel로 구성해 가용 대역폭 증가 확인 → 별도 L3 스위치 3대(Switch1~3) 간에 L3 LACP EtherChannel 구성 후 OSPF Area 0 이웃 형성 및 L3 포트에서 STP가 차단하지 않음을 검증.

## 📖 영어 용어집 (Glossary)

| English | 한국어 | 한 줄 뜻 |
|---|---|---|
| Broadcast Storm | 브로드캐스트 스톰 | L2 루프에서 브로드캐스트 프레임이 무한 증폭되어 네트워크가 마비되는 현상 |
| BPDU | 브리지 프로토콜 데이터 단위 | 스위치끼리 STP 토폴로지 정보를 교환하는 제어 프레임 |
| Bridge ID (BID) | 브리지 ID | Priority(4096 배수 + VLAN ID)와 MAC 주소로 구성된 스위치 식별자 |
| Root Bridge | 루트 브리지 | 가장 낮은 BID를 가져 STP 트리의 최상단 기준점이 되는 스위치 |
| Root Port (RP) | 루트 포트 | Non-Root 스위치에서 Root Bridge로 가는 최단 경로 출구 포트(스위치당 1개) |
| Designated Port (DP) | 지정 포트 | 각 링크 세그먼트에서 Root 쪽 트래픽을 하위로 전달하는 포워딩 포트 |
| Alternate Port | 대체 포트 | RSTP에서 Root Port의 예비 역할을 하는 Discarding 상태 포트 |
| Backup Port | 백업 포트 | RSTP에서 허브 등 공유 세그먼트의 Designated Port 예비 포트 |
| RPVST+ | 고속 VLAN별 STP | Cisco 독자 802.1w 확장으로 VLAN마다 고속 수렴 STP 인스턴스 실행 |
| PortFast | 포트패스트 | 단말 연결 포트가 Listening/Learning을 건너뛰고 즉시 Forwarding 되게 하는 기능 |
| BPDU Guard | BPDU 가드 | PortFast 포트에 BPDU가 들어오면 즉시 `err-disabled`로 차단하는 보안 기능 |
| Root Guard | 루트 가드 | 더 우수한 BPDU가 들어온 포트를 `root-inconsistent`로 막아 Root 탈취 방지 |
| Loop Guard | 루프 가드 | 단방향 링크 장애로 BPDU가 끊긴 Root/Altn 포트를 `loop-inconsistent`로 차단 |
| EtherChannel | 이더채널 | 여러 물리 이더넷 링크를 하나의 논리 인터페이스(Port Channel)로 묶는 기술 |
| LACP | 링크 집선 제어 프로토콜 | IEEE 개방 표준 EtherChannel 동적 협상 프로토콜(`active`/`passive`) |
| PAgP | 포트 집선 프로토콜 | Cisco 독자 EtherChannel 동적 협상 프로토콜(`desirable`/`auto`) |
| Multi-Chassis EtherChannel | 멀티섀시 이더채널 | StackWise·VSS·vPC를 이용해 물리 스위치 2대에 걸쳐 하나의 EtherChannel을 구성하는 기술 |

## ✅ 확인 문제 (Practice Questions)

**Q1.** Refer to the `show spanning-tree vlan 10` output from SW3 below:
```text
VLAN0010
  Spanning tree enabled protocol rstp
  Root ID    Priority    24586
             Address     0011.2233.4455
             Cost        23
             Port        24 (FastEthernet0/24)
  Bridge ID  Priority    32778  (priority 32768 sys-id-ext 10)
             Address     00aa.bbcc.ddee

Interface        Role Sts Cost      Prio.Nbr Type
---------------- ---- --- --------- -------- --------------------------------
Fa0/21           Altn BLK 19        128.21   P2p
Fa0/24           Root FWD 19        128.24   P2p
```
Which statement is true based on this output?
- A. SW3 is the Root Bridge for VLAN 10.
- B. SW3 is running legacy 802.1D PVST+.
- C. The Root Bridge has a configured base priority of 24576.
- D. Fa0/21 is connected to a hub running at half duplex.

**Q2.** A switch has two equal-cost FastEthernet uplinks (`Fa0/1` and `Fa0/2`) directly connected to the same neighbor switch SW-Dist (`Fa0/10` and `Fa0/5`, respectively). Both switches use default STP port priorities. Which port on the local switch becomes the Root Port?
- A. `Fa0/1`, because it has the lower local port number.
- B. `Fa0/2`, because it connects to the neighbor's lower Port ID (`Fa0/5`).
- C. Both `Fa0/1` and `Fa0/2` will forward traffic using STP load balancing.
- D. Neither port; both will enter `err-disabled` due to a loop.

**Q3.** Which two statements accurately compare BPDU Guard and Root Guard? *(Choose two.)*
- A. BPDU Guard places a port in `err-disabled` state when any BPDU is received.
- B. Root Guard places a port in `err-disabled` state when a superior BPDU is received.
- C. Root Guard automatically recovers the port once superior BPDUs stop arriving.
- D. BPDU Guard and Loop Guard cannot be enabled on the same switch.
- E. Root Guard is primarily configured on access ports connected to PCs.

**Q4.** An engineer wants to form an EtherChannel between SW1 and SW2 using LACP. Which two mode combinations will successfully form the Port Channel? *(Choose two.)*
- A. SW1: `active` — SW2: `active`
- B. SW1: `active` — SW2: `passive`
- C. SW1: `passive` — SW2: `passive`
- D. SW1: `active` — SW2: `on`
- E. SW1: `desirable` — SW2: `active`

**Q5.** Refer to the `show etherchannel summary` output on SW1:
```text
Group  Port-channel  Protocol    Ports
------+-------------+-----------+-----------------------------------------------
1      Po1(SD)         LACP      Gi0/1(I)    Gi0/2(I)
```
What does this output indicate?
- A. Port-channel 1 is an operational Layer 2 EtherChannel forwarding traffic on both ports.
- B. Port-channel 1 is an operational Layer 3 EtherChannel.
- C. Port-channel 1 is down, and `Gi0/1` and `Gi0/2` are operating as stand-alone ports (likely due to LACP mismatch on the neighbor).
- D. Port-channel 1 is blocked by Loop Guard due to a unidirectional fiber link.

**Q6.** Four 1 Gbps links are bundled into a single EtherChannel between SW1 and SW2. A single file transfer (one TCP flow) runs from PC1 to Server1 across this EtherChannel. What is the maximum theoretical bandwidth that this single flow can utilize?
- A. 4 Gbps, because packets are sent round-robin across all four links.
- B. 1 Gbps, because a single flow is hashed onto one member link to avoid out-of-order delivery.
- C. 2 Gbps, because STP blocks half of the EtherChannel members.
- D. 500 Mbps, because EtherChannel forces links into half duplex.

> [!success]- 정답과 해설
> **Q1. C** — Root ID Priority가 `24586`이고 VLAN이 10(`sys-id-ext 10`)이므로 설정된 기본 Priority는 `24586 - 10 = 24576`이다. (A는 Root ID MAC과 Bridge ID MAC이 다르므로 오답, B는 `protocol rstp`이므로 RPVST+, D는 `P2p`이므로 풀 듀플렉스)
>
> **Q2. B** — 동일 이웃 스위치로의 동일 비용 경로에서 STP는 **상대(송신) 스위치의 가장 낮은 Port ID**를 기준으로 Root Port를 고른다. 따라서 상대의 `Fa0/5`에 연결된 로컬 `Fa0/2`가 Root Port가 된다. (A는 로컬 포트 번호를 먼저 보지 않으므로 오답)
>
> **Q3. A, C** — BPDU Guard는 어떤 BPDU든 수신하면 포트를 `err-disabled`로 내리고, Root Guard는 Superior BPDU 수신 시 `root-inconsistent`로 차단했다가 중단되면 자동 복구한다. (B는 `err-disabled`가 아니라 `root-inconsistent`이므로 오답, E는 PC 포트가 아니라 하위 스위치 방향 DP에 적용)
>
> **Q4. A, B** — LACP는 `active–active` 또는 `active–passive` 조합에서만 성립한다. (`passive–passive`는 협상을 시작하는 쪽이 없어 실패, `on`과 `active`는 협상 불일치, `desirable`은 PAgP 모드이므로 오답)
>
> **Q5. C** — `SD`는 Layer 2 Port-channel이 Down 상태임을, `(I)`는 멤버 포트가 번들되지 않고 Stand-alone으로 동작 중임을 뜻한다. 정상 L2 EtherChannel이라면 `Po1(SU)`와 `(P)`가 표시된다. (A·B는 정상 상태 설명이므로 오답)
>
> **Q6. B** — EtherChannel은 패킷 순서 꼬임을 방지하기 위해 플로우 단위로 단일 물리 링크에 해싱한다. 따라서 단일 플로우는 멤버 링크 1개 속도인 최대 1 Gbps까지만 사용한다. (A는 라운드 로빈이 아니므로 오답)
