#!/bin/sh
# Mac 예약 작업(launchd)을 감싸서 Healthchecks.io에 "시작·끝(성공/실패)" 신호를 보낸다.
# 제시간에 신호가 안 오거나 실패 코드가 오면 Healthchecks가 메일·Slack으로 알린다.
#   사용: scripts/hc-run.sh <체크이름> <명령> [인자...]
#   예:   scripts/hc-run.sh obsidian-backup /bin/sh /Users/mj/Obsidian/scripts/backup-gdrive.sh
# 값: 볼트 .env 의 HC_PING_KEY (Healthchecks 프로젝트 설정의 Ping key. 공개 금지)
#     없으면 신호 없이 명령만 실행한다(지금까지와 똑같이 동작).
# 체크는 처음 신호 때 자동으로 만들어진다(?create=1). 주기·유예 시간은 Healthchecks 화면에서 맞춘다.
# 신호 실패(인터넷 끊김 등)는 작업 결과에 영향을 주지 않는다. 명령의 종료 코드를 그대로 돌려준다.
set -u

if [ $# -lt 2 ]; then
  echo "사용: $0 <체크이름> <명령> [인자...]" >&2
  exit 2
fi
SLUG="$1"; shift
VAULT="$(cd "$(dirname "$0")/.." && pwd)"

KEY=""
if [ -f "$VAULT/.env" ]; then
  KEY="$(sed -n 's/^[[:space:]]*HC_PING_KEY[[:space:]]*=[[:space:]]*//p' "$VAULT/.env" | tail -1 | tr -d "\"' \r")"
fi
BASE="https://hc-ping.com/${KEY}/${SLUG}"

ping() {  # $1 = 붙일 경로(/start, /0, /1 …)
  [ -n "$KEY" ] || return 0
  curl -fsS -m 10 --retry 3 -o /dev/null --data-binary @- "${BASE}$1?create=1" 2>/dev/null || true
}

: | ping /start
"$@"
CODE=$?
# 로그 내용은 보내지 않는다(백업 로그에 비공개 파일 이름이 있음). 종료 코드만.
: | ping "/$CODE"
exit "$CODE"
