#!/bin/sh
# docs/ 캡처 비교(scripts/docs-shots.py) 실행 입구. 처음이면 .venv(git 제외)에 playwright·pillow를 설치한다(무료).
# 사용: scripts/docs-shots.sh [--base 커밋] [페이지 이름 일부...]  → .cache/docs-shots/report.html
cd "$(dirname "$0")/.." || exit 1
if ! .venv/bin/python -c "import playwright, PIL" 2>/dev/null; then
  python3 -m venv .venv && .venv/bin/pip install -q playwright pillow && .venv/bin/python -m playwright install chromium || exit 1
fi
exec .venv/bin/python scripts/docs-shots.py "$@"
