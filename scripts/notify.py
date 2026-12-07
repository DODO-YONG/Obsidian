#!/usr/bin/env python3
"""알림 보내기 공통 입구: Gmail과 Slack.

  사용: python3 scripts/notify.py "제목" "본문(마크다운)"            # 메일 + Slack
        python3 scripts/notify.py --slack-only "제목" "본문"
        python3 scripts/notify.py --mail-only "제목" "본문"
        echo "본문" | python3 scripts/notify.py "제목" -               # 본문을 표준입력으로
  코드에서: from notify import notify; notify("제목", "본문")

값은 볼트 .env 에만(저장소엔 변수 이름만 .env.example):
  Gmail: REPORT_GMAIL_USER, REPORT_GMAIL_APP_PASSWORD, REPORT_TO (work-report.py와 같은 값)
  Slack: SLACK_WEBHOOK_URL (Slack 앱의 Incoming Webhook 주소. 주소 자체가 비밀번호라 공개 금지)
설정이 없는 쪽은 건너뛰고 경고만 찍는다. 한쪽이 실패해도 다른 쪽은 보낸다.
Slack에는 회원 개인정보·리뷰 본문 같은 남의 데이터를 보내지 않는다(건수·링크만).
"""
import html
import json
import re
import smtplib
import sys
import urllib.request
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path

VAULT = Path(__file__).resolve().parent.parent
SLACK_LIMIT = 3500  # Slack 메시지 한 개에 넣을 최대 글자(넘으면 자르고 '메일 참고')


def load_env():
    env = {}
    f = VAULT / ".env"
    if f.exists():
        for line in f.read_text(encoding="utf-8").splitlines():
            m = re.match(r"\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$", line)
            if m:
                env[m.group(1)] = m.group(2).strip().strip('"').strip("'")
    return env


def md_to_html(md):
    """메일용 아주 간단한 변환(제목·목록·굵게). 다크 배경."""
    out, in_ul = [], False
    for line in md.splitlines():
        s = html.escape(line)
        s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
        s = re.sub(r"`(.+?)`", r"<code>\1</code>", s)
        li = re.match(r"\s*(?:[-*]|\d+\.)\s+(.*)", s)
        if li:
            if not in_ul:
                out.append("<ul>"); in_ul = True
            out.append(f"<li>{li.group(1)}</li>")
            continue
        if in_ul:
            out.append("</ul>"); in_ul = False
        h = re.match(r"(#{1,4})\s+(.*)", s)
        if h:
            n = min(len(h.group(1)) + 1, 4)
            out.append(f"<h{n}>{h.group(2)}</h{n}>")
        elif s.strip():
            out.append(f"<p>{s}</p>")
    if in_ul:
        out.append("</ul>")
    style = ("body{background:#15161a;color:#e6e6e6;font-family:-apple-system,sans-serif;line-height:1.6;"
             "padding:20px;max-width:680px}h1,h2,h3,h4{color:#fff;margin:18px 0 6px}"
             "code{background:#2a2c33;padding:1px 4px;border-radius:4px}li{margin:3px 0}"
             "hr{border:0;border-top:1px solid #333}")
    return f"<html><head><style>{style}</style></head><body style='background:#15161a;color:#e6e6e6'>{''.join(out)}</body></html>"


def send_mail(subject, md, env=None):
    env = env if env is not None else load_env()
    user, pw = env.get("REPORT_GMAIL_USER"), env.get("REPORT_GMAIL_APP_PASSWORD", "").replace(" ", "")
    to = env.get("REPORT_TO") or user
    if not (user and pw):
        print("⚠️ .env에 REPORT_GMAIL_USER / REPORT_GMAIL_APP_PASSWORD 가 없어 메일은 건너뜀", file=sys.stderr)
        return False
    msg = MIMEMultipart("alternative")
    msg["Subject"], msg["From"], msg["To"] = subject, user, to
    msg.attach(MIMEText(md, "plain", "utf-8"))
    msg.attach(MIMEText(md_to_html(md), "html", "utf-8"))
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=30) as s:
        s.login(user, pw)
        s.sendmail(user, [to], msg.as_string())
    return True


def md_to_slack(md):
    """마크다운 → Slack mrkdwn(굵게·제목·링크·목록 정도만)."""
    out = []
    for line in md.splitlines():
        if line.strip().startswith(("<details", "</details", "<summary")):
            continue
        h = re.match(r"\s*#{1,6}\s+(.*)", line)
        if h:
            line = f"*{h.group(1).strip()}*"
        else:
            line = re.sub(r"\*\*(.+?)\*\*", r"*\1*", line)
            line = re.sub(r"^(\s*)[-*]\s+", r"\1• ", line)
        line = re.sub(r"\[([^\]]+)\]\((https?://[^)]+)\)", r"<\2|\1>", line)
        line = re.sub(r"\[\[([^\]|]+)(?:\|([^\]]+))?\]\]", lambda m: m.group(2) or m.group(1), line)
        out.append(line)
    text = re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()
    if len(text) > SLACK_LIMIT:
        text = text[:SLACK_LIMIT].rsplit("\n", 1)[0] + "\n… (길어서 잘랐어요. 전체는 메일 참고)"
    return text


def send_slack(subject, md, env=None):
    env = env if env is not None else load_env()
    url = env.get("SLACK_WEBHOOK_URL")
    if not url:
        print("⚠️ .env에 SLACK_WEBHOOK_URL 이 없어 Slack은 건너뜀", file=sys.stderr)
        return False
    text = f"*{subject}*\n{md_to_slack(md)}" if md.strip() else f"*{subject}*"
    req = urllib.request.Request(url, data=json.dumps({"text": text}).encode(),
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.status == 200


def notify(subject, md, mail=True, slack=True):
    """메일·Slack 둘 다 시도. 보낸 곳 목록을 돌려준다."""
    env, sent = load_env(), []
    for name, on, fn in (("메일", mail, send_mail), ("Slack", slack, send_slack)):
        if not on:
            continue
        try:
            if fn(subject, md, env):
                sent.append(name)
        except Exception as ex:  # noqa: BLE001 — 한쪽 실패가 다른 쪽을 막지 않게
            print(f"⚠️ {name} 보내기 실패: {ex}", file=sys.stderr)
    return sent


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if not args:
        sys.exit(__doc__)
    subject = args[0]
    body = args[1] if len(args) > 1 else ""
    if body == "-":
        body = sys.stdin.read()
    sent = notify(subject, body,
                  mail="--slack-only" not in sys.argv,
                  slack="--mail-only" not in sys.argv)
    print("보냄:", ", ".join(sent) if sent else "없음")
    sys.exit(0 if sent else 1)


if __name__ == "__main__":
    main()
