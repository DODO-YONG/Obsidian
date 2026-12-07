#!/usr/bin/env python3
"""공개 사이트(docs/) 캡처 비교 — 고치기 전 ↔ 고친 뒤 화면을 찍어 바뀐 곳만 보고서로.

실행:  scripts/docs-shots.sh                 (커밋 안 한 docs/ 변경 ↔ HEAD. 변경이 없으면 HEAD~1 ↔ HEAD)
       scripts/docs-shots.sh --base HEAD~3   (특정 커밋과 비교)
       scripts/docs-shots.sh ccna heartline/deck   (이름에 이 글자가 든 페이지만)
결과:  .cache/docs-shots/report.html  (바뀐 화면만 전·후·차이 3장, 새로 생긴 스크립트 오류)

- 두 쪽 모두 내 PC에서 띄워 찍는다(실제 사이트·DB에 접속 안 함). Supabase·통계 같은 바깥 요청은 막고,
  글꼴·CDN 라이브러리만 허용해 두 쪽이 같은 조건에서 찍히게 한다. 시각은 고정, 애니메이션은 끔.
- 데스크톱(1280)·모바일(390) 두 크기, 다크 모드(사이트 기본).
"""
import concurrent.futures, argparse, datetime, functools, html, http.server, os, shutil, subprocess, sys, tarfile, io, threading
from pathlib import Path
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / '.cache' / 'docs-shots'
SIZES = {'desktop': (1280, 800), 'mobile': (390, 844)}
MAX_H = 8000                      # 아주 긴 페이지는 위 8000px까지만
ALLOW = ('fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com')
FIXED_TIME = datetime.datetime(2026, 1, 15, 12, 0, 0)
MIN_PX = 150                      # 바뀐 픽셀이 이보다 적으면 같음(한 글자 흔들림 수준)
THRESH = 24                       # 채널 차이가 이보다 작으면 같은 픽셀로 봄(글자 가장자리 흔들림 무시)


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, check=True).stdout


def export_ref(ref, dest):
    data = subprocess.run(['git', 'archive', ref, 'docs'], cwd=ROOT, capture_output=True, check=True).stdout
    with tarfile.open(fileobj=io.BytesIO(data)) as t:
        t.extractall(dest, filter='data')
    return dest / 'docs'


def serve(directory):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=str(directory))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}'


def pages_in(d):
    return {str(p.relative_to(d)) for p in d.rglob('*.html') if 'node_modules' not in p.parts}


def shoot(browser, base_url, page_path, size, dest):
    ctx = browser.new_context(viewport={'width': size[0], 'height': size[1]}, color_scheme='dark',
                              reduced_motion='reduce', locale='ko-KR', timezone_id='Asia/Seoul')
    errors = []
    def route(r):
        host = r.request.url.split('/')[2]
        if host.startswith('127.0.0.1') or host.endswith(ALLOW):
            return r.continue_()
        return r.abort()
    ctx.route('**/*', route)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e).splitlines()[0][:200]))
    page.clock.set_fixed_time(FIXED_TIME)
    try:
        page.goto(f'{base_url}/{page_path}', wait_until='networkidle', timeout=20000)
    except Exception as e:  # networkidle 못 기다려도 찍기는 함
        errors.append(f'load: {str(e).splitlines()[0][:150]}')
    page.wait_for_timeout(400)
    page.screenshot(path=str(dest), full_page=True, animations='disabled', caret='hide')
    ctx.close()
    im = Image.open(dest)
    if im.height > MAX_H:
        im.crop((0, 0, im.width, MAX_H)).save(dest)
    return errors


_BR = None
def _init():
    global _BR
    _BR = sync_playwright().start().chromium.launch()


def _shoot_task(t):
    base_url, page_path, size, dest = t
    return shoot(_BR, base_url, page_path, size, Path(dest))


def compare(a_path, b_path, diff_path):
    a, b = Image.open(a_path).convert('RGB'), Image.open(b_path).convert('RGB')
    w, h = max(a.width, b.width), max(a.height, b.height)
    pad = lambda im: im if im.size == (w, h) else (lambda c: (c.paste(im), c)[1])(Image.new('RGB', (w, h), (255, 0, 255)))
    a, b = pad(a), pad(b)
    mask = ImageChops.difference(a, b).convert('L').point(lambda v: 255 if v > THRESH else 0)
    changed = mask.histogram()[255]
    if changed < MIN_PX:
        changed = 0
    if changed:
        base = Image.blend(b, Image.new('RGB', (w, h), (0, 0, 0)), 0.65)
        base.paste(Image.new('RGB', (w, h), (255, 40, 40)), mask=mask)
        base.save(diff_path)
    return changed / (w * h), Image.open(a_path).size != Image.open(b_path).size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('only', nargs='*', help='이름에 이 글자가 든 페이지만')
    ap.add_argument('--base', help='비교 기준 커밋(기본: 커밋 안 한 변경이 있으면 HEAD, 없으면 HEAD~1)')
    args = ap.parse_args()

    dirty = bool(git('status', '--porcelain', '--', 'docs').strip())
    if args.base:
        base_ref, after_ref = args.base, None if dirty else 'HEAD'
    elif dirty:
        base_ref, after_ref = 'HEAD', None
    else:
        base_ref, after_ref = 'HEAD~1', 'HEAD'
    label_after = '지금(커밋 안 한 변경 포함)' if after_ref is None else after_ref

    if OUT.exists():
        shutil.rmtree(OUT)
    (OUT / 'img').mkdir(parents=True)
    tmp = OUT / 'src'
    before_dir = export_ref(base_ref, tmp / 'before')
    after_dir = ROOT / 'docs' if after_ref is None else export_ref(after_ref, tmp / 'after')

    pb, pa = pages_in(before_dir), pages_in(after_dir)
    allp = sorted(pb | pa)
    if args.only:
        allp = [p for p in allp if any(o in p for o in args.only)]
    sb, ub = serve(before_dir)
    sa, ua = serve(after_dir)
    print(f'비교: {base_ref} ↔ {label_after}, 페이지 {len(allp)}개 × {len(SIZES)}크기')

    tasks, plan = {}, []
    for p in allp:
        for sname, size in SIZES.items():
            key = p.replace('/', '__').removesuffix('.html') + f'.{sname}'
            fa, fb = OUT / 'img' / f'{key}.before.png', OUT / 'img' / f'{key}.after.png'
            if p in pb: tasks[str(fa)] = (ub, p, size, str(fa))
            if p in pa: tasks[str(fb)] = (ua, p, size, str(fb))
            plan.append((p, sname, key, fa, fb))
    with concurrent.futures.ProcessPoolExecutor(4, initializer=_init) as ex:
        errs = dict(zip(tasks, ex.map(_shoot_task, tasks.values())))

    rows, same = [], []
    for p, sname, key, fa, fb in plan:
        fd = OUT / 'img' / f'{key}.diff.png'
        eb, ea = errs.get(str(fa)), errs.get(str(fb))
        new_err = [e for e in (ea or []) if e not in (eb or [])]
        if eb is None or ea is None:
            rows.append((p, sname, '새 페이지' if eb is None else '없어짐', None, key, new_err))
            print(f'  ★ {p} {sname} {rows[-1][2]}')
            continue
        ratio, resized = compare(fa, fb, fd)
        if ratio or new_err:
            rows.append((p, sname, '바뀜' + (' · 길이 달라짐' if resized else ''), ratio, key, new_err))
            print(f'  ★ {p} {sname}' + (f' {ratio:.2%}' if ratio else '') + (f' 새 오류 {len(new_err)}' if new_err else ''))
        else:
            same.append(f'{p} ({sname})')
            fa.unlink(); fb.unlink()
    sb.shutdown(); sa.shutdown()
    shutil.rmtree(tmp, ignore_errors=True)
    write_report(rows, same, base_ref, label_after)
    print(f'\n바뀐 화면 {len(rows)}개, 같음 {len(same)}개 → {OUT / "report.html"}')


def write_report(rows, same, base_ref, label_after):
    e = html.escape
    cards = []
    for p, sname, state, ratio, key, errs in rows:
        imgs = ''.join(
            f'<figure><figcaption>{cap}</figcaption><a href="img/{key}.{k}.png" target="_blank"><img src="img/{key}.{k}.png"></a></figure>'
            for k, cap in (('before', f'전 · {e(base_ref)}'), ('after', '후'), ('diff', '차이(빨강)'))
            if (OUT / 'img' / f'{key}.{k}.png').exists())
        err = ''.join(f'<li>{e(x)}</li>' for x in errs)
        cards.append(f'''<section><h2>{e(p)} <span class="tag">{sname}</span> <span class="tag">{e(state)}</span>
{f'<span class="pct">{ratio:.2%} 바뀜</span>' if ratio else ''}</h2>
{f'<ul class="err"><b>새로 생긴 스크립트 오류</b>{err}</ul>' if err else ''}<div class="row">{imgs}</div></section>''')
    body = ''.join(cards) or '<p class="ok">바뀐 화면이 없습니다.</p>'
    same_html = ''.join(f'<li>{e(s)}</li>' for s in same)
    (OUT / 'report.html').write_text(f'''<!doctype html><html lang="ko"><meta charset="utf-8">
<title>docs/ 캡처 비교</title><meta name="color-scheme" content="dark">
<style>body{{background:#111418;color:#e6e6e6;font:14px/1.5 -apple-system,sans-serif;margin:24px}}
h1{{font-size:20px}} h2{{font-size:15px;margin:0 0 8px}} section{{background:#1a1f26;border-radius:10px;padding:14px;margin:16px 0}}
.tag{{background:#2a3340;border-radius:6px;padding:1px 7px;font-size:12px;font-weight:normal}} .pct{{color:#ff8080;font-size:12px}}
.row{{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;align-items:start}} figure{{margin:0}}
figcaption{{color:#9aa4b2;font-size:12px;margin-bottom:4px}} img{{width:100%;border:1px solid #2a3340;border-radius:6px}}
.err{{color:#ffb070}} .ok{{color:#7fd88f}} details{{color:#9aa4b2}}</style>
<h1>docs/ 캡처 비교 <span class="tag">{e(base_ref)} ↔ {e(label_after)}</span></h1>
<p>바뀐 화면 {len(rows)}개 · 같음 {len(same)}개. 그림을 누르면 원본 크기로 열립니다.</p>
{body}<details><summary>같은 화면 {len(same)}개</summary><ul>{same_html}</ul></details></html>''', encoding='utf-8')


if __name__ == '__main__':
    main()
