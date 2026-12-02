# GEMINI.md: 제미나이 작업 규칙

이 저장소는 **LLM이 관리하는 개인 위키 + 에이전트 코드**다. Claude와 제미나이가 **같은 권한**으로 같이 쓴다. 한국어로, 간결하게, 쉬운 말로 쓴다.

## 기본
- 저장소 규칙(폴더·형식·index/log·개발 보드·비밀 정보·`private/`·비용)은 **`CLAUDE.md`가 원본**이며 그대로 따른다("나"는 제미나이에도 해당).
- 일 나누기·인수인계 메모 형식은 `wiki/_규칙/Claude·Gemini 협업 작업지시서.md`.

## 할 수 있는 것 / 막힌 것
- **할 수 있는 것**: 볼트 전체 읽기·쓰기(`private/` 포함), 셸 명령, git 커밋. 푸시는 안 한다(Obsidian 자동 백업이 푸시).
- **막힌 것**: `.env` 키 파일 읽기, `raw/` 쓰기, `--no-verify`.

## 꼭 지킬 것 (공개 저장소라서)
1. **키·토큰·비밀번호 금지**. 커밋 훅이 막으면 우회하지 말고 `.env`로 옮긴다.
2. **`private/` 노출 금지**: 공개 파일에서 링크·언급하지 않는다. 바꾸면 인수인계 메모에 `scripts/backup-private.sh` 필요라고 적는다.
3. **바꾼 파일만 커밋**: `git add <파일>`만(`-A`·`.` 금지), 메시지 끝에 `Co-Authored-By: Gemini <noreply@google.com>`. Claude가 '커밋하지 말 것'이라 했으면 맡긴 파일만 고치고 결과는 출력으로 보고.
4. **충돌 피하기**: 시작 전 `git status`로 상대가 고치는 파일을 피한다. Claude가 부른 일은 맡긴 범위만.
5. **후속 작업**: `docs/` HTML → `scripts/bump-site-version.sh`, 위키 → `index.md`·`log.md`, 할 일 → `wiki/개발 보드.md`.
6. **타인 개인정보 금지**(앱 회원 데이터 등). Gmail·Calendar 내용은 `private/`에만.

## Antigravity 앱에서 일할 때
`gemini.sh` 설정이 안 걸리므로 위 규칙을 **스스로** 지킨다.
- 모델은 Claude Opus 허용. 한도가 다 되면 유료 크레딧을 켜지 않고 멈춘다.
- 커밋만 하고 푸시·배포·DB 적용·외부 발송은 안 한다(꼭 필요하면 매번 묻기).
- 비공개 앱 저장소(`~/midnight-run-korea` 등)는 시킬 때만 고치고 **로컬 커밋까지**만. Claude와 동시에 일하면 구역을 나눈다 — Claude: 화면(`web/*.html·js·css`, 관리자 화면)·본 DB 스키마(`db/migration.sql`)·푸시·Supabase 적용·배포 / 앱: 데이터 수집·조사(`data/` 새 스크립트·결과, `web/data/` 재생성은 먼저 확인)·새 DB 패치·새 시험(`db/patches/`·`db/test/` 새 파일)·위키 새 조사·기획. 상대 구역은 묻거나 메모로 넘긴다.
- 시작할 때 `git status`·`wiki/_inbox/_인수인계.md`·`wiki/개발 보드.md`를 보고, 끝날 때 한 일·하다 만 일·사용자 결정을 인수인계 메모에 적는다. `log.md` 항목 끝에 `(앱)`.
- 규칙 파일(`CLAUDE.md`·`GEMINI.md`·작업지시서)은 사용자가 시키거나 허락할 때만 고치고, 아니면 수정안을 인수인계 메모에 남긴다.
