#!/usr/bin/env python3
"""Midnight Run Korea의 Google Search Console 주간 요약을 메일·Slack으로 보낸다.

  사용: python3 scripts/gsc-weekly.py            # 만들어서 보냄
        python3 scripts/gsc-weekly.py --dry-run  # 보내지 않고 출력만
  자동: 일요일 밤 work-report.py auto 가 부른다.

무엇: 최근 7일(검색 데이터가 2~3일 늦게 나와서 사흘 전까지) 클릭·노출·평균 순위를 지난주와 비교,
      상위 검색어·상위 페이지 10개씩. 검색어 집계라 회원 개인정보는 없다.
인증: 구글 클라우드 서비스 계정(무료) JSON 키. 키 파일은 저장소 밖에 두고 경로만 .env 에:
        GSC_SA_KEY_FILE=~/.config/dodo-yong/gsc-service-account.json
        GSC_SITE=sc-domain:midnightrunkorea.me      (생략하면 이 값)
      서비스 계정 이메일을 Search Console 속성의 사용자(제한된 권한)로 추가해야 읽힌다.
외부 라이브러리 없이 동작(서명은 macOS 기본 openssl).
"""
import base64
import datetime as dt
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from notify import load_env, notify  # noqa: E402

SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
TOKEN_URL = "https://oauth2.googleapis.com/token"
API = "https://searchconsole.googleapis.com/webmasters/v3/sites/{site}/searchAnalytics/query"
DEFAULT_SITE = "sc-domain:midnightrunkorea.me"  # 2026-12-08 새 도메인 속성(옛 vercel.app은 308로 넘어감)
LAG_DAYS = 3


def b64(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=")


def access_token(key):
    now = int(time.time())
    head = b64(json.dumps({"alg": "RS256", "typ": "JWT"}).encode())
    claims = b64(json.dumps({"iss": key["client_email"], "scope": SCOPE, "aud": TOKEN_URL,
                             "iat": now, "exp": now + 3600}).encode())
    unsigned = head + b"." + claims
    fd, pem = tempfile.mkstemp(suffix=".pem")  # 0600, 서명 직후 지움
    try:
        with os.fdopen(fd, "w") as f:
            f.write(key["private_key"])
        sig = subprocess.run(["openssl", "dgst", "-sha256", "-sign", pem],
                             input=unsigned, capture_output=True, check=True).stdout
    finally:
        os.remove(pem)
    body = urllib.parse.urlencode({"grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                                   "assertion": (unsigned + b"." + b64(sig)).decode()}).encode()
    with urllib.request.urlopen(urllib.request.Request(TOKEN_URL, data=body), timeout=20) as r:
        return json.load(r)["access_token"]


def query(token, site, start, end, dims=(), limit=10):
    url = API.format(site=urllib.parse.quote(site, safe=""))
    body = {"startDate": start.isoformat(), "endDate": end.isoformat(), "rowLimit": limit}
    if dims:
        body["dimensions"] = list(dims)
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={
        "Authorization": f"Bearer {token}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r).get("rows", [])


def totals(rows):
    r = rows[0] if rows else {}
    return r.get("clicks", 0), r.get("impressions", 0), r.get("position")


def delta(now, before):
    d = now - before
    return f"{d:+,}" if before or now else "±0"


def build(token, site, today):
    end = today - dt.timedelta(days=LAG_DAYS)
    start = end - dt.timedelta(days=6)
    p_end, p_start = start - dt.timedelta(days=1), start - dt.timedelta(days=7)
    c, i, pos = totals(query(token, site, start, end))
    pc, pi, ppos = totals(query(token, site, p_start, p_end))
    q_rows = query(token, site, start, end, ("query",))
    p_rows = query(token, site, start, end, ("page",))
    pos_s = f"{pos:.1f}" if pos else "-"
    if pos and ppos:
        pos_s += f" (지난주 {ppos:.1f}, 숫자가 작을수록 위)"
    lines = [f"**기간** {start} ~ {end} (검색 데이터는 {LAG_DAYS}일쯤 늦게 나와요)", "",
             f"- 클릭 **{int(c):,}** ({delta(int(c), int(pc))})",
             f"- 노출 **{int(i):,}** ({delta(int(i), int(pi))})",
             f"- 평균 순위 {pos_s}", "", "## 상위 검색어"]
    lines += [f"- {r['keys'][0]} — 클릭 {int(r['clicks'])}, 노출 {int(r['impressions'])}, 순위 {r['position']:.1f}"
              for r in q_rows] or ["- (아직 없음)"]
    lines += ["", "## 상위 페이지"]
    lines += [f"- {urllib.parse.unquote(urllib.parse.urlparse(r['keys'][0]).path) or '/'} — 클릭 {int(r['clicks'])}, 노출 {int(r['impressions'])}"
              for r in p_rows] or ["- (아직 없음)"]
    lines += ["", "🔎 Search Console: https://search.google.com/search-console?resource_id="
              + urllib.parse.quote(site, safe="")]
    title = f"🔎 Midnight Run 검색 유입 {start} ~ {end} — 클릭 {int(c):,} · 노출 {int(i):,}"
    return title, "\n".join(lines)


def main():
    env = load_env()
    key_file = Path(os.path.expanduser(env.get("GSC_SA_KEY_FILE", "~/.config/dodo-yong/gsc-service-account.json")))
    if not key_file.exists():
        print(f"⚠️ 서비스 계정 키가 없어 건너뜀: {key_file} (.env GSC_SA_KEY_FILE)", file=sys.stderr)
        return
    site = env.get("GSC_SITE") or DEFAULT_SITE
    token = access_token(json.loads(key_file.read_text()))
    title, md = build(token, site, dt.date.today())
    if "--dry-run" in sys.argv:
        print(title, md, sep="\n\n")
        return
    print("보냄:", ", ".join(notify(title, md)) or "없음")


if __name__ == "__main__":
    main()
