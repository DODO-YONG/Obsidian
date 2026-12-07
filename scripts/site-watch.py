#!/usr/bin/env python3
"""사이트가 안 열리면 Slack으로 알린다 (GitHub Actions .github/workflows/site-watch.yml 이 10분마다 실행).

  사용: SLACK_WEBHOOK_URL=... python3 scripts/site-watch.py [상태파일]
        python3 scripts/site-watch.py --dry-run [상태파일]     # 보내지 않고 출력만
        python3 scripts/site-watch.py --test                   # Slack 연결 확인 메시지 한 통

상태가 바뀔 때만 보낸다: 정상→다운 한 번, 다운→복구 한 번(다운 동안 반복하지 않음).
한 번 실패로는 다운으로 치지 않는다(30초 뒤 다시 열어 보고 그래도 안 되면 다운).
상태 파일(기본 .site-watch-state.json)은 Actions 캐시로 다음 실행에 넘긴다.
UptimeRobot(5분, 메일)은 그대로 두고, 이것은 Slack 쪽 알림이다. 외부 라이브러리 없음.
"""
import json
import os
import sys
import time
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from notify import send_slack  # noqa: E402

SITES = {
    "Midnight Run Korea": "https://midnightrunkorea.vercel.app/",
    "TRACER": (os.environ.get("TRACER_URL") or "https://tracer-eosin.vercel.app").rstrip("/") + "/api/health",
}
KST = timezone(timedelta(hours=9))


def check(url):
    """(정상 여부, 설명)"""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "dodo-site-watch"})
        with urllib.request.urlopen(req, timeout=20) as r:
            return 200 <= r.status < 400, f"HTTP {r.status}"
    except urllib.error.HTTPError as e:
        return False, f"HTTP {e.code}"
    except Exception as e:  # noqa: BLE001 — 시간 초과·DNS 등
        return False, type(e).__name__


def probe(url):
    ok, why = check(url)
    if not ok:
        time.sleep(30)
        ok, why2 = check(url)
        why = why if ok else f"{why} → 30초 뒤 {why2}"
    return ok, why


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    dry = "--dry-run" in sys.argv
    env = {"SLACK_WEBHOOK_URL": os.environ.get("SLACK_WEBHOOK_URL", "")}
    if "--test" in sys.argv:
        lines = [f"- {n}: {'정상' if probe(u)[0] else '안 열림'} ({u})" for n, u in SITES.items()]
        send_slack("[테스트] 🌐 사이트 감시 연결 확인", "GitHub Actions에서 보냈어요. 10분마다 확인하고, 안 열리거나 복구될 때만 알려요.\n\n" + "\n".join(lines), env)
        print("시험 메시지 보냄")
        return
    state_file = Path(args[0] if args else ".site-watch-state.json")
    prev = json.loads(state_file.read_text()) if state_file.exists() else {}
    now = datetime.now(KST).strftime("%m-%d %H:%M")
    state, msgs = {}, []
    for name, url in SITES.items():
        ok, why = probe(url)
        was = prev.get(name, {})
        state[name] = {"ok": ok, "since": was.get("since") if was.get("ok") == ok else now}
        print(f"{name}: {'정상' if ok else '다운'} ({why})")
        if not was:  # 처음 보는 사이트: 기준만 저장(다운이면 알림)
            if not ok:
                msgs.append(("🔴", f"{name} 안 열림", f"{url}\n이유: {why}\n확인 시각: {now} (KST)"))
            continue
        if was["ok"] and not ok:
            msgs.append(("🔴", f"{name} 안 열림", f"{url}\n이유: {why}\n확인 시각: {now} (KST)\n복구되면 다시 알려 드려요."))
        elif not was["ok"] and ok:
            msgs.append(("🟢", f"{name} 복구", f"{url}\n{was.get('since', '?')}부터 안 열렸다가 {now}에 다시 열림 (KST)"))
    state_file.write_text(json.dumps(state, ensure_ascii=False))
    for icon, title, body in msgs:
        if dry:
            print(f"[보낼 메시지] {icon} {title}\n{body}")
        else:
            send_slack(f"{icon} {title}", body, env)
            print("Slack 보냄:", title)


if __name__ == "__main__":
    main()
