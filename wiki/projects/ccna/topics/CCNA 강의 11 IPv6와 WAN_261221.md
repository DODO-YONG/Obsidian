---
type: topic
tags: [CCNA, 강의]
project: ccna
date: 2026-12-21
원본: "Packt CCNA 200-301 Study Notes 섹션 30·31"
---

# CCNA 강의 11 — IPv6와 WAN (IPv6 and Wide Area Networks)

상위: [[Packt CCNA 200-301 강의_261221]]

> **원본 섹션**: 30 IPv6, 31 Wide Area Networks · **실습**: Lab 30-1 · **시험 영역**: 1 Network Fundamentals (20%), 3 IP Connectivity (25%), 5 Security Fundamentals (15%)

## 🎯 학습 목표 (Objectives)
- **Explain** the need for IPv6, dual-stack transition, address formatting, and compression rules — IPv6 도입 배경, Dual Stack, 128비트 표기 및 축약 규칙을 설명한다.
- **Compare** IPv6 address types (Global Unicast, Unique Local, Link-Local, Multicast, Anycast) and calculate EUI-64 interface IDs — IPv6 주소 유형을 구분하고 EUI-64를 계산한다.
- **Explain** SLAAC and Neighbor Discovery Protocol (NDP) and configure IPv6 addressing and static routes — SLAAC·NDP 원리를 이해하고 IPv6 주소와 정적 경로를 설정한다.
- **Compare** WAN connectivity options (Leased Line, MPLS L2/L3 VPN, Broadband/PPPoE, Optical), VPN types, WAN topologies, and Internet redundancy models — WAN 회선·VPN·토폴로지·인터넷 이중화 유형을 비교한다.

## 1. IPv6 주소 체계와 축약 (30-02, 30-03)

### 도입 배경과 Dual Stack
- NAT는 IPv4 고갈을 완화했지만, VoIP(SIP/CUCM)처럼 페이로드 안에 사설 IP를 실어 보내는 프로토콜에서 종단 간(end-to-end) 통신을 깨뜨린다.
- **IPv6**는 **128비트** 주소 공간(IPv4 32비트의 약 $7.9 \times 10^{28}$배), 내장 보안, 이동성, 브로드캐스트 제거를 제공한다.
- **Dual Stack**(듀얼 스택): 하나의 인터페이스에 IPv4와 IPv6 주소를 **동시에** 설정해 두 프로토콜을 함께 운용하는 전환 전략이다.

### 128비트 표기와 2가지 축약 규칙
- 16비트 16진수 블록(**Hextet / Quartet**) 8개를 콜론(`:`)으로 구분해 `X:X:X:X:X:X:X:X`로 쓴다.
1. **앞자리 0 생략(Leading Zeros)**: 각 16비트 블록 맨 앞의 `0`은 생략한다(`0DB8` → `DB8`, `0000` → `0`).
2. **연속 0 블록 압축(`::`)**: 연속된 all-zero 블록을 `::`로 줄인다. 모호함을 피하기 위해 **주소당 단 한 번만** 사용할 수 있다.
   - 예: `2001:0DB8:0000:0001:0000:0000:0000:0001` → `2001:DB8:0:1::1`
   - ❌ `2001::1::B` (오류: `::`를 두 번 사용함)

## 2. IPv6 주소 유형과 EUI-64 (30-04 ~ 30-07)

| 유형 | 프리픽스/주소 | 대응 IPv4 개념 | 핵심 특징 |
|---|---|---|---|
| **Global Unicast (GUA)** | `2000::/3` (`2001:DB8::/32` 문서용) | 공인 IP | 전 세계 라우팅 가능. 기관에 보통 `/48` 할당 → 16비트 서브넷(65,536개) + 호스트 **`/64`** 고정 권장 |
| **Unique Local (ULA)** | `FC00::/7` (실무 `FD00::/8`) | RFC 1918 사설 IP | 내부망 전용, 인터넷 라우팅 불가 |
| **Link-Local (LLA)** | `FE80::/10` (`FE80`–`FEBF`) | APIPA (단, 필수) | **로컬 링크 내에서만** 유효(라우터 통과 불가). 라우팅 프로토콜 Hello/업데이트·기본 게이트웨이에 사용. IPv6 활성 시 EUI-64로 자동 생성되며 수동 지정(`fe80::1`)도 여러 인터페이스에 중복 가능 |
| **Multicast** | `FF00::/8` | 멀티캐스트 (+브로드캐스트 대체) | IPv6에는 **Broadcast가 없음**. `FF02::1`(All Nodes), `FF02::2`(All Routers), `FF02::1:FFxx:xxxx`(Solicited-Node) |
| **Loopback / Unspecified** | `::1/128` / `::` | `127.0.0.1` / `0.0.0.0` | `::/0`은 기본 경로(Default Route), `::`는 주소 획득 전 출발지 |
| **Anycast** | Unicast 대역 공유 | — | 동일 IP를 여러 서버에 부여해 가장 가까운 노드로 라우팅 |

- **복수 주소 지원**: IPv6 인터페이스는 필수 **Link-Local 1개 + 여러 개의 Global/Unique Local 주소**를 동시에 가질 수 있다(IPv4처럼 덮어쓰지 않음).

### Modified EUI-64 계산법 (30-06)
호스트 부분 64비트를 인터페이스 48비트 MAC 주소로부터 자동 생성한다.
1. MAC 주소를 반(24비트씩)으로 나눈다: `CA01.2F` | `24.0000`
2. 가운데에 **`FFFE`**를 삽입해 64비트로 만든다: `CA01:2FFF:FE24:0000`
3. 왼쪽에서 **7번째 비트(U/L 비트)**를 반전한다: `C`**`A`**(`1010`) → `C`**`8`**(`1000`) → 결과: `C801:2FFF:FE24:0`
> 실무 라우터 인터페이스에는 외우기 쉬운 수동 주소(`::1`)를 권장하며, MAC이 없는 Serial 포트는 첫 번째 이더넷 포트의 MAC을 빌려 쓴다.

## 3. SLAAC, NDP와 IPv6 라우팅 (30-09, 30-10)

### SLAAC와 Neighbor Discovery (NDP)
- **SLAAC**(Stateless Address AutoConfiguration): 호스트가 라우터에 **RS**(Router Solicitation)를 보내거나 주기적 **RA**(Router Advertisement, ICMPv6)를 받아 `/64` 프리픽스와 기본 게이트웨이(라우터의 Link-Local 주소)를 학습하고, 자신의 64비트 호스트 ID(EUI-64 또는 OS 프라이버시 랜덤 값)를 붙여 스스로 주소를 만든다.
  - 서버가 임대를 추적하는 **Stateful DHCPv6**와 달리 상태를 저장하지 않는다. DNS 서버 정보만 DHCPv6에서 받는 **Stateless DHCPv6**와 자주 결합한다.
- **NDP**(Neighbor Discovery Protocol): IPv4의 ARP를 대체하는 ICMPv6 기반 프로토콜. **NS**(Neighbor Solicitation, 대상의 하위 24비트를 담은 **Solicited-Node Multicast**로 전송)와 **NA**(Neighbor Advertisement)로 IPv6 ↔ MAC 매핑을 학습한다.

### IPv6 정적 라우팅
- IPv4와 IPv6는 라우팅 프로세스와 테이블이 완전히 분리되어 있다.
- Cisco IOS에서 IPv4 라우팅은 기본 켜져 있지만, **IPv6 라우팅은 기본 꺼져 있다** → 전역에서 **`ipv6 unicast-routing`**을 반드시 입력해야 패킷 포워딩과 RA 송신이 동작한다.
- 인터페이스에 IPv6 주소를 넣으면 Connected(`C`, `/64`)와 Local(`L`, **`/128`**) 경로가 자동 등록된다.
- 정적 경로의 Next-Hop으로 **Link-Local 주소**를 쓸 때는 어느 링크인지 구분하기 위해 **반드시 출구 인터페이스를 함께 지정**해야 한다.

## 4. WAN 연결 방식과 VPN (31-02 ~ 31-08)

### LAN · MAN · WAN 및 VPN (31-02, 31-03)
- **LAN**(건물/캠퍼스) < **MAN**(도시권) < **WAN**(지리적으로 떨어진 다수 LAN 연결).
- **VPN**(Virtual Private Network): 인터넷 같은 공용망 위에 **암호화된 가상 터널**을 뚫어 전용선처럼 안전하게 통신하는 기술(전용선 대비 저비용).

| 구분 | 종단(Termination) | 주 프로토콜 | 특징 |
|---|---|---|---|
| **Site-to-Site VPN** | 지사 라우터/방화벽 ↔ 본사 라우터/방화벽 | **IPsec** | 단말 소프트웨어 불필요. 순수 IPsec은 멀티캐스트 미지원 → **GRE over IPsec** 또는 Cisco **IPsec VTI**로 해결. 대규모 망은 Cisco **DMVPN / FlexVPN**(Hub-and-Spoke 설정으로 동적 Full Mesh) 또는 **GETVPN**(MPLS 등 비공용망용) |
| **Remote Access VPN** | 사용자 PC/모바일 클라이언트 ↔ 본사 게이트웨이 | **SSL/TLS** (또는 IPsec) | 외부 출장·재택 사용자가 인터넷으로 사내망 접속 |

### 주요 WAN 회선·광전송·백업 옵션 (31-04 ~ 31-07)

| 유형 | 특징 및 SLA | 세부 규격/용어 |
|---|---|---|
| **Leased Line (전용선)** | 두 지점 간 고정·독점 대역폭, 대칭 속도, 높은 SLA. 비용 높고 개통 기간 김 | 직렬(Serial) 회선: 북미 **T1**(1.544M, 24음성채널)·**T3**(45M), 유럽 **E1**(2M, 30채널)·**E3**(34M). 최근엔 Ethernet WAN 및 VoIP(SIP)로 대체 |
| **MPLS VPN** | 통신사 공유 코어(**P**·**PE** 라우터) 위에 고객별 가상 사설망 제공. 기본 Full Mesh, 등급별 SLA. 고객 **CE** 라우터는 MPLS 미실행 | **L3 MPLS VPN**: CE와 PE가 L3 라우팅 피어링, 지사별 다른 IP 서브넷 / **L2 MPLS VPN**: 통신사 망이 거대한 스위치처럼 투명 동작, 지사들이 같은 서브넷 공유(**VPLS** 다대다, **VPWS** 점대점) |
| **Optical Fiber (광)** | 장거리 고속 전송 | **FTTx**(FTTH/FTTP/FTTB), **SONET**(북미 OC-n) / **SDH**(기타 STM-n), **DWDM**(단일 광섬유에 여러 파장 다중화), **Dark Fiber**(미사용 광케이블 임대) |
| **Satellite (위성)** | 유선 불가 오지용, 고비용·저대역폭·고지연 | 전용선과 유사한 특성 |
| **소규모/백업 브로드밴드** | 저비용, 기업용 SLA 없음. 소규모 지사 주회선 또는 기업 인터넷 VPN 백업 | **DSL**(모뎀·라우터에서 **PPPoE** 사용, 통신사 측 **DSLAM**), **Cable**, **4G/5G Wireless** |
| **레거시 WAN** | 현대 망에서 퇴역 | PSTN, ISDN, Frame Relay, ATM, X.25 |

### WAN 토폴로지와 인터넷 이중화 (31-08)
- **WAN 토폴로지**:
  - **Hub-and-Spoke (Star)**: 단순·중앙 보안 정책 용이 / Hub가 SPOF, 지사 간 우회 경로.
  - **Redundant Hub-and-Spoke**: Hub 이중화로 SPOF 제거 / 비용 증가, 여전히 우회 경로.
  - **Full Mesh**: 모든 지사 직접 연결(최적 경로) / 복잡도·비용 최대.
  - **Partial Mesh**: 핵심 지사 위주 선택적 직접 연결(비용·성능 균형).
- **인터넷 회선 이중화 (Homing)**:

```mermaid
flowchart LR
  subgraph SH["Single-Homed"]
    C1["Customer"] --- SP1a["ISP 1"]
  end
  subgraph DH["Dual-Homed"]
    C2["Customer"] === SP1b["ISP 1 (2 Links)"]
  end
  subgraph MH["Multihomed"]
    C3["Customer"] --- SP1c["ISP 1"]
    C3 --- SP2c["ISP 2"]
  end
  subgraph DMH["Dual-Multihomed"]
    C4["Customer"] === SP1d["ISP 1 (2 Links)"]
    C4 === SP2d["ISP 2 (2 Links)"]
  end
```

## ⌨️ 설정 명령어 (Configuration)

```text
! === 1. IPv6 라우팅 활성화 및 주소 설정 ===
R1(config)# ipv6 unicast-routing                         ! 필수! 기본값은 비활성화

R1(config)# interface FastEthernet 0/0
R1(config-if)# ipv6 address 2001:db8:0:1::1/64           ! 수동 Global Unicast
R1(config-if)# ipv6 address fe80::1 link-local           ! 수동 Link-Local (프리픽스 길이 없음)
R1(config-if)# no shutdown

R1(config)# interface FastEthernet 0/1
R1(config-if)# ipv6 address 2001:db8:0:2::/64 eui-64     ! EUI-64 자동 생성

! === 2. IPv6 정적 경로 (일반 · 요약 · 기본 · Link-Local Next-Hop) ===
R1(config)# ipv6 route 2001:db8:0:3::/64 2001:db8:0:1::2          ! 일반 정적 경로
R1(config)# ipv6 route 2001:db8:0::/48 2001:db8:0:1::2            ! 요약 경로
R1(config)# ipv6 route ::/0 2001:db8:3::2                         ! 기본 경로 (Default Route)
R1(config)# ipv6 route 2001:db8:0:4::/64 FastEthernet0/0 fe80::2  ! Link-Local 넥스트홉은 출구 I/F 필수
```

## 🔍 확인 명령어 (Verification)

| Command | 무엇을 보나 |
|---|---|
| `show ipv6 interface brief` | 인터페이스 Up/Up 상태, Link-Local 및 Global Unicast 주소 목록 |
| `show ipv6 interface <int>` | 전체 IPv6 주소, 참여 중인 멀티캐스트 그룹(`FF02::1`, Solicited-Node 등), MTU, RA 설정 |
| `show ipv6 neighbors` | IPv6 NDP 이웃 테이블(IPv6 ↔ MAC, 상태 `REACH`/`STALE`) — IPv4 `show arp` 대응 |
| `show ipv6 route` | IPv6 라우팅 테이블(`C` Connected `/64`, `L` Local `/128`, `S` Static) |
| `show ipv6 protocols` | 현재 실행 중인 IPv6 동적 라우팅 프로토콜 확인 |
| `ping <ipv6-address>` | IPv6 연결성 테스트(Link-Local 핑 시 출구 인터페이스 지정 프롬프트 출력) |

## ⚠️ 시험 포인트 (Exam Tips)
- **`ipv6 unicast-routing` 누락 함정**: 라우터에 IPv6 주소와 정적 경로를 다 넣어도 `ipv6 unicast-routing`이 꺼져 있으면 패킷 포워딩과 SLAAC RA 송신이 전혀 안 된다.
- **`::` 1회 제한**: 축약 문제에서 `::`가 두 번 들어간 보기(예: `2001::1::1`)는 무조건 오답이다.
- **EUI-64 7번째 비트 반전**: MAC 첫 바이트의 **두 번째 16진수 자리**에 `2`(이진수 `0010`)를 XOR한다(`0↔2`, `4↔6`, `8↔A`, `C↔E` 등). 예: `CA` → `C8`, `00` → `02`.
- **IPv6 Local 경로 마스크**: IPv4의 `L` 경로는 `/32`, IPv6의 `L` 경로는 **`/128`**이다.
- **Link-Local 주소 범위와 특징**: `FE80::/10`이며, **라우터를 넘지 못하므로** 한 라우터의 모든 인터페이스에 같은 `fe80::1`을 써도 충돌하지 않는다.
- **순수 IPsec vs GRE over IPsec**: 순수 IPsec Site-to-Site 터널은 **멀티캐스트를 지원하지 않아** OSPF 같은 동적 라우팅 Hello를 못 보낸다 → GRE over IPsec이나 IPsec VTI를 쓴다.
- **L3 vs L2 MPLS VPN**: CE가 PE와 라우팅 피어를 맺고 지사별 서브넷이 다르면 **L3 MPLS VPN**, 통신사 망이 스위치처럼 투명하고 지사들이 같은 서브넷을 쓰면 **L2 MPLS VPN(VPLS/VPWS)**.
- **Dual-Homed vs Multihomed**: ISP 1곳에 회선 2개 = **Dual-Homed**, ISP 2곳에 각 1회선 = **Multihomed**, ISP 2곳에 각 2회선 = **Dual-Multihomed**.

## 🧪 실습 (Lab)
- **Lab 30-1 (`30-1 IPv6 Addressing.pkt`)**: 기존 IPv4 연결성을 확인한 뒤 R1·R2·R3에 Global Unicast, PC1·PC2에 EUI-64 주소를 추가해 Dual Stack 구성 → 자동 생성된 Link-Local 확인 및 `fe80::1/2/3` 수동 지정 후 NDP 이웃 확인 → `ipv6 unicast-routing`이 꺼진 상태에서 라우팅 실패 원인을 체감한 뒤 활성화 → 정적 경로로 PC1↔PC2 IPv6 종단 통신 완성.
- **섹션 31 (WAN)**: 별도 Packet Tracer 실습 없음. VPN 유형·MPLS L2/L3·인터넷 이중화 4모델·SONET/T1/E1 개념을 비교표로 정리하고 Anki 카드로 복습 권장.

## 📖 영어 용어집 (Glossary)

| English | 한국어 | 한 줄 뜻 |
|---|---|---|
| Dual Stack | 듀얼 스택 | 한 장비/인터페이스에서 IPv4와 IPv6를 동시에 운영하는 전환 방식 |
| Global Unicast Address (GUA) | 글로벌 유니캐스트 주소 | `2000::/3` 대역의 전 세계 라우팅 가능한 공인 IPv6 주소 |
| Unique Local Address (ULA) | 고유 로컬 주소 | `FC00::/7` 대역의 내부망 전용 사설 IPv6 주소 |
| Link-Local Address (LLA) | 링크 로컬 주소 | `FE80::/10` 대역의 단일 링크 전용 필수 IPv6 주소 |
| Modified EUI-64 | EUI-64 변환 | 48비트 MAC 중간에 `FFFE`를 넣고 7번째 비트를 반전해 64비트 호스트 ID를 만드는 방식 |
| SLAAC | 비상태 주소 자동 구성 | 라우터의 RA 프리픽스를 받아 호스트가 스스로 IPv6 주소를 생성하는 방식 |
| NDP (Neighbor Discovery Protocol) | 이웃 탐색 프로토콜 | IPv4 ARP를 대체해 ICMPv6(NS/NA, RS/RA)로 L2 MAC과 라우터를 찾는 프로토콜 |
| Solicited-Node Multicast | 요청 노드 멀티캐스트 | 대상 IPv6 하위 24비트를 이용해 NDP 요청 대상을 최소화하는 `FF02::1:FFxx:xxxx` 주소 |
| Site-to-Site VPN | 사이트 간 VPN | 지사·본사 라우터/방화벽 사이에 암호화 터널(주로 IPsec)을 맺는 VPN |
| Remote Access VPN | 원격 접속 VPN | 개별 사용자 단말의 클라이언트 소프트웨어로 본사 게이트웨이에 접속하는 VPN(주로 SSL) |
| GRE over IPsec | GRE over IPsec | 멀티캐스트를 지원하는 GRE 터널을 IPsec으로 암호화하는 Site-to-Site 구성 |
| Leased Line | 전용선 | 두 지점 간 고정·독점 대역폭을 보장하는 물리 WAN 회선(T1/E1 등) |
| MPLS VPN | MPLS VPN | 통신사 공유 코어(P/PE)에서 라벨 스위칭으로 고객별 가상 사설 WAN을 제공하는 서비스 |
| VPLS / VPWS | L2 MPLS VPN | 통신사 망을 다대다 스위치(VPLS) 또는 점대점 L2 회선(VPWS)처럼 제공하는 기술 |
| DWDM | 고밀도 파장 분할 다중화 | 단일 광섬유에 서로 다른 파장의 광신호 여러 개를 동시에 실어 용량을 늘리는 기술 |
| PPPoE | 이더넷 위 PPP | DSL 브로드밴드 환경에서 인증과 세션 관리를 위해 쓰는 프로토콜 |
| Multihomed | 멀티홈드 | 장애 대비를 위해 서로 다른 2개 이상의 ISP에 연결하는 인터넷 이중화 구조 |

## ✅ 확인 문제 (Practice Questions)

**Q1.** Which shortened IPv6 address is a valid compression of `2001:0DB8:0000:0000:00A0:0000:0000:0001`?
- A. `2001:DB8::A::1`
- B. `2001:DB8::A0:0:0:1`
- C. `2001:DB8:0:0:A::1`
- D. `2001:DB8::00A0::1`

**Q2.** A router interface `Gi0/0` has MAC address `001A.2B3C.4D5E` and is configured with `ipv6 address 2001:db8:1:10::/64 eui-64`. What IPv6 address is generated on `Gi0/0`?
- A. `2001:DB8:1:10:001A:2BFF:FE3C:4D5E`
- B. `2001:DB8:1:10:021A:2BFF:FE3C:4D5E`
- C. `2001:DB8:1:10:011A:2BFF:FE3C:4D5E`
- D. `2001:DB8:1:10:021A:2BFE:FF3C:4D5E`

**Q3.** Refer to the `show ipv6 interface brief` output on R1:
```text
FastEthernet0/0            [up/up]
    FE80::1
    2001:DB8:0:1::1
FastEthernet0/1            [up/up]
    FE80::1
    2001:DB8:0:2::1
```
PC1 (`2001:DB8:0:1::10/64`, default gateway `FE80::1`) can ping `2001:DB8:0:1::1`, and PC2 (`2001:DB8:0:2::10/64`) can ping `2001:DB8:0:2::1`, but PC1 cannot ping PC2. What is the most likely reason?
- A. Both interfaces on R1 have the same Link-Local address `FE80::1`, causing an IP conflict.
- B. `ipv6 unicast-routing` has not been enabled on R1.
- C. `FE80::1` cannot be used as a default gateway for hosts.
- D. R1 requires a static route between directly connected IPv6 subnets.

**Q4.** Which two statements are true about IPv6 addressing and Neighbor Discovery? *(Choose two.)*
- A. IPv6 uses `255.255.255.255` for subnet broadcasts.
- B. `FF02::1` is the all-nodes link-local multicast address.
- C. Neighbor Discovery uses ICMPv6 Neighbor Solicitation and Neighbor Advertisement instead of ARP.
- D. Unique Local Addresses are assigned from the `2000::/3` range.
- E. A Cisco router interface can have only one IPv6 address at a time.

**Q5.** An enterprise wants to connect two branch offices over an MPLS service provider network so that servers in both offices can share the **same IP subnet** for application clustering. Which WAN service meets this requirement?
- A. Layer 3 MPLS VPN
- B. Layer 2 MPLS VPN (VPLS/VPWS)
- C. Pure IPsec Site-to-Site tunnel
- D. PPPoE over DSL

**Q6.** A company connects its headquarters router to **two different ISPs**, with **two redundant links to each ISP** (four WAN links total). Which Internet redundancy topology is this?
- A. Single-Homed
- B. Dual-Homed
- C. Single-Multihomed (Multihomed)
- D. Dual-Multihomed

> [!success]- 정답과 해설
> **Q1. B** — `::`는 한 번만 쓸 수 있고 각 블록의 **앞자리 0**만 생략한다(`00A0` → `A0`, 뒷자리 `0`은 생략 불가). 따라서 `2001:DB8::A0:0:0:1`이 맞다. (A·D는 `::`를 두 번 써서 오답, C는 `00A0`의 뒷자리 0을 지워 `A`로 바꿔 오답)
>
> **Q2. B** — MAC `001A.2B3C.4D5E` 중간에 `FFFE`를 넣어 `001A:2BFF:FE3C:4D5E`를 만들고, 첫 바이트 `00`(`0000 0000`)의 7번째 비트를 반전하면 `0000 0010` = `02`가 된다. (A는 7번째 비트를 반전하지 않아 오답, D는 `FEFF`로 잘못 삽입)
>
> **Q3. B** — Cisco IOS에서 IPv6 라우팅은 기본 비활성화되어 있어 `ipv6 unicast-routing`을 입력하기 전에는 직접 연결된 서브넷 간에도 포워딩하지 않는다. (A는 Link-Local이 링크 범위이므로 여러 인터페이스에 같은 `FE80::1`을 써도 정상)
>
> **Q4. B, C** — IPv6는 브로드캐스트가 없으며 `FF02::1`이 링크 로컬 전체 노드 멀티캐스트이고, ARP 대신 ICMPv6 기반 NDP(NS/NA)를 사용한다. (D의 `2000::/3`은 Global Unicast이며 ULA는 `FC00::/7`, E는 복수 주소 가능)
>
> **Q5. B** — L2 MPLS VPN(VPLS/VPWS)은 통신사 망이 거대한 스위치처럼 동작해 원격 지사들이 동일한 IP 서브넷을 공유할 수 있다. (A인 L3 MPLS VPN은 지사마다 다른 IP 서브넷을 사용)
>
> **Q6. D** — ISP 2곳(Multihomed) 각각에 이중 회선(Dual)을 연결했으므로 **Dual-Multihomed**다. (B는 단일 ISP에 2회선, C는 2개 ISP에 각 1회선)
