#!/usr/bin/env python3
"""Midnight Run Korea 관리자 '처리할 일' 알림 (메일 + Slack, 건수·링크만).

  사용: ~/mcp-runs/.venv/bin/python scripts/mrk-admin-alert.py daily     # 아침 요약(처리할 일이 없어도 한 줄)
        ~/mcp-runs/.venv/bin/python scripts/mrk-admin-alert.py watch     # 새로 늘어난 게 있을 때만 Slack
        ... --dry-run                                                    # 보내지 않고 출력만
  자동: daily = 아침 보고(work-report.py morning) 뒤, watch = launchd 30분마다(com.dodo-yong.mrk-admin-watch).

읽는 곳: DB 함수 ops.todo_today() 하나. 전용 계정 ops_reader(읽기 전용·5초·접속 3개)로만 접속.
  접속 문자열은 ~/mcp-runs/.env 의 MRK_OPS_DSN (운영 MCP와 같은 값, git 밖, 권한 600).
보내는 것: 숫자와 관리자 화면 링크뿐. 이메일·이름·리뷰 본문 같은 회원 정보는 DB 함수가 처음부터 안 돌려준다.
기록: 호출마다 ~/mcp-runs/mcp_calls.log 에 '알림 경유' 한 줄(운영 MCP 기록과 같은 파일).
psycopg 가 필요해서 ~/mcp-runs/.venv 의 파이썬으로 돈다.
"""
import json
import os
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from notify import notify  # noqa: E402

RUNS = Path.home() / "mcp-runs"
STATE = RUNS / "admin-alert-state.json"
LOG = RUNS / "mcp_calls.log"
ADMIN_URL = "https://midnightrunkorea.vercel.app/admin.html"
KST = timezone(timedelta(hours=9))
# watch 에서 '늘어나면 바로 알림' 대상(급한 것). 나머지는 아침 요약에만.
URGENT = ("members_pending", "board_reports_open", "reports_last_7d", "corrections_new")
LABEL = {
    "members_pending": "가입 승인 대기",
    "board_reports_open": "게시판 신고(미처리)",
    "reports_last_7d": "리뷰 신고(최근 7일)",
    "corrections_new": "학원 정정 요청",
    "feedback_new": "건의사항",
    "search_misses_new": "검색 실패어(새로)",
    "aliases_pending": "학원 별칭 검수",
    "external_candidates_open": "외부 자료 검수",
    "board_posts": "안 본 게시판 글",
    "board_comments": "안 본 게시판 댓글",
}


def dsn():
    if os.environ.get("MRK_OPS_DSN"):
        return os.environ["MRK_OPS_DSN"]
    f = RUNS / ".env"
    for line in f.read_text(encoding="utf-8").splitlines() if f.exists() else []:
        if line.startswith("MRK_OPS_DSN="):
            return line.split("=", 1)[1].strip().strip('"').strip("'")
    sys.exit("~/mcp-runs/.env 에 MRK_OPS_DSN 이 없어요")


def log(mode, status):
    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"{datetime.now(KST).isoformat(timespec='seconds')}\t알림 경유\ttodo_today\t{{\"mode\": \"{mode}\"}}\t{status}\n")


def fetch(mode):
    import psycopg  # ~/mcp-runs/.venv
    try:
        with psycopg.connect(dsn(), connect_timeout=10, autocommit=True) as c:
            r = c.execute("select ops.todo_today()").fetchone()[0]
        log(mode, "ok")
        return r
    except Exception:
        log(mode, "error")
        raise


def counts(r):
    mp = r.get("members_pending") or []
    cn = r.get("corrections_new") or []
    fb = r.get("feedback_new") or {}
    bu = r.get("board_unseen") or {}
    c = {
        "members_pending": len(mp),
        "board_reports_open": int(r.get("board_reports_open") or 0),
        "reports_last_7d": int(r.get("reports_last_7d") or 0),
        "corrections_new": len(cn),
        "feedback_new": sum(int(v) for v in fb.values()),
        "search_misses_new": int(r.get("search_misses_new") or 0),
        "aliases_pending": int(r.get("aliases_pending") or 0),
        "external_candidates_open": int(r.get("external_candidates_open") or 0),
        "board_posts": int(bu.get("posts") or 0),
        "board_comments": int(bu.get("comments") or 0),
    }
    oldest = {
        "members_pending": max((m.get("waiting_hours") or 0 for m in mp), default=0),
        "corrections_new": max((x.get("waiting_hours") or 0 for x in cn), default=0),
    }
    return c, oldest


def wait_s(h):
    return f"{h // 24}일" if h >= 48 else f"{h}시간"


def lines_for(c, oldest, keys):
    out = []
    for k in keys:
        if c.get(k):
            extra = f" (가장 오래 {wait_s(oldest[k])})" if oldest.get(k) else ""
            out.append(f"- {LABEL[k]} **{c[k]}**{extra}")
    return out


def daily(r, dry):
    c, oldest = counts(r)
    n24 = r.get("new_last_24h") or {}
    urgent = lines_for(c, oldest, URGENT)
    rest = lines_for(c, oldest, [k for k in LABEL if k not in URGENT])
    total = sum(c[k] for k in URGENT)
    title = f"🛠️ Midnight Run 처리할 일 {total}건" if total else "🛠️ Midnight Run 처리할 일 없음"
    md = []
    if urgent:
        md += ["**먼저 볼 것**", *urgent, ""]
    if rest:
        md += ["**틈날 때**", *rest, ""]
    md.append(f"최근 24시간: 리뷰 {n24.get('reviews', 0)} · 면접 후기 {n24.get('interviews', 0)} · 가입 {n24.get('signups', 0)}")
    md.append(f"\n관리자 화면: {ADMIN_URL}")
    send(title, "\n".join(md), dry, mail=True)
    if not dry:
        save(c)


def watch(r, dry):
    c, oldest = counts(r)
    prev = load()
    if not dry:
        save(c)
    if not prev:  # 처음 실행: 지금 상태를 기준으로 삼고 알리지 않는다(아침 요약이 이미 알려 줌)
        print("기준 저장:", {k: c[k] for k in URGENT})
        return
    grew = [k for k in URGENT if c[k] > prev.get(k, 0)]
    if not grew:
        print("늘어난 것 없음:", {k: c[k] for k in URGENT})
        return
    md = [f"- {LABEL[k]} **{c[k]}** (+{c[k] - prev.get(k, 0)})" for k in grew]
    md.append(f"\n관리자 화면: {ADMIN_URL}")
    title = "🔔 Midnight Run 새로 처리할 일: " + ", ".join(LABEL[k] for k in grew)
    send(title, "\n".join(md), dry, mail=False)  # 수시 알림은 Slack만(메일함이 넘치지 않게)


def load():
    try:
        return json.loads(STATE.read_text())
    except Exception:  # noqa: BLE001 — 처음이면 0에서 시작
        return {}


def save(c):
    STATE.write_text(json.dumps(c))
    os.chmod(STATE, 0o600)


def send(title, md, dry, mail):
    if dry:
        print(title, md, sep="\n\n")
        return
    print("보냄:", ", ".join(notify(title, md, mail=mail, slack=True)) or "없음")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    mode = args[0] if args else "daily"
    if mode not in ("daily", "watch"):
        sys.exit(__doc__)
    dry = "--dry-run" in sys.argv
    r = fetch(mode)
    (daily if mode == "daily" else watch)(r, dry)


if __name__ == "__main__":
    main()
