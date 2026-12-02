---
type: topic
tags: [위키운영, 규칙, 협업]
date: 2026-11-23
상태: 개정(2026-12-02, 대폭 축소)
---

# 🤝 Claude·Gemini 협업 작업지시서

상위: [[00_홈]]

> Claude와 agy가 일을 나누는 방법만 적는다. 저장소 규칙·비밀 정보·비용·외부 AI 기준은 `CLAUDE.md`, agy 혼자 지킬 것·Antigravity 앱 규칙은 `GEMINI.md`가 원본이다. 같은 내용은 한 파일에만 쓴다.

## 1. 역할
- **agy**: 많이 읽는 일(자료 ingest, 큰 PDF·공식 문서, 한국어 이름 대조 같은 대량 대조), 최신 정보 조사(출처 URL 필수), 다 짠 코드 검토, **화면·DB 시험 작성(기본)**, 문서 초안.
- **Claude**: 조각을 잇는 핵심 코드, agy에게 줄 명세, agy 결과 확인, 규칙 문서, 볼트 밖 비공개 저장소의 푸시·Supabase 적용·배포, 계정 대시보드(Claude in Chrome — 본인 확인·동의·비밀값만 사용자에게).
- 애매하면 누가 해도 된다. 같은 파일만 동시에 고치지 않는다.

## 2. 부르는 법 (`scripts/gemini.sh`)
```
scripts/gemini.sh "raw/projects/ccna/ospf.pdf 를 ingest 해서 위키에 반영하고 커밋해 줘"
scripts/gemini.sh -m gemini-4-neon-medium "OSPF hello 간격 기본값을 공식 문서로 확인해 줘"
```
| 옵션 | 뜻 |
|---|---|
| `-m <모델>` | 모델(기본 `gemini-4-neon-high`, 고르는 법은 `CLAUDE.md`) |
| `-e low\|medium\|high` | 생각 강도 |
| `-w` | 진행을 보이게. 터미널 패널 탭에서 `scripts/gemini.sh -w ... 2>&1 \| tee <로그>` |
| `-d <폴더>` | 볼트 밖 비공개 저장소(`REPOS`). 그 폴더만 열고 `.env`·푸시 차단, 푸시는 Claude |

- 권한(`scripts/agy-settings.json`): 볼트 전체 읽기·쓰기·셸·커밋. 막힘: 키 파일 읽기·`raw/` 쓰기·`--no-verify`. 푸시는 안 함(Obsidian 자동 백업).
- 안전장치: 사용자 Google AI Pro 로그인으로만, 유료 크레딧이 켜져 있거나 한도가 다 되면 멈춤.

## 3. 큰 작업은 병렬로
1. **명세 → agy 먼저 출발(백그라운드) → Claude 자기 몫**. 순서에 매이지 않는 일은 Claude가 시작하기 전에 띄운다.
2. agy에게 "이 파일만 고치고 커밋하지 말 것"을 적고, 그 파일은 끝날 때까지 Claude가 손대지 않는다. Claude가 확인한 뒤 함께 커밋.
3. 코드는 기본 **Claude가 짜고 agy가 검토**한다(agy가 먼저 짜도 Claude 사용량이 줄지 않았음).
4. agy 결과는 실행해 보고 연결부를 확인한 뒤 쓴다. "폐쇄·비활성" 같은 단정은 직접 열어 확인.

### 명세 쓰는 요령 (실제 작업에서 얻은 것)
- 바로 코드를 짤 수 있을 만큼 정확하게: 함수 모양(`admin_report(p_days) → {...}`), **DOM 약속(id·클래스·문구)**.
- 요소 id·새 `data-` 속성 이름은 **코드에서 grep해 확인**하고 적는다(겹침·오타 방지).
- 문구·표를 바꾸면 옛 시험이 깨진다 → "옛 동작을 기대해 깨진 시험은 고쳐도 됨, **화면 버그는 고치지 말고 보고만**"을 적는다.
- 작은 DB 시험은 Claude가 바로 쓰고 화면 시험만 맡기면 기다림이 짧다.

## 4. 인수인계 메모 `wiki/_inbox/_인수인계.md`
- 맨 아래에 추가만. `## [YYYY-MM-DD] gemini → claude`(또는 `claude → gemini`) 아래 "한 일 / 부탁 / 주의".
- Claude는 agy·앱 작업 뒤 돌아오면 **맨 먼저** 마지막 `claude →` 뒤의 `gemini →` 항목을 읽고, 거기 적힌 결정·부탁을 할 일로 삼는다. 처리 끝난 옛 항목은 가끔 `_인수인계 보관.md`로.
- 이 문서가 바뀌면 Claude가 메모에 `claude → gemini: 작업지시서 바뀜(요약)`을 남긴다.
