import sys,threading,http.server,functools,time,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=d)); srv.daemon_threads=True; threading.Thread(target=srv.serve_forever,daemon=True).start(); return f'http://127.0.0.1:{srv.server_port}/'
def solve(g,mid,shot=None,typ=True,first=True):
    t0=time.time()
    if first: g.click('#cbtn')
    g.wait_for_function('X&&X.open',timeout=200000); boot=time.time()-t0; time.sleep(1.2); wrongs=0; bads=[]
    n=g.evaluate('X.m.steps.length'); g.evaluate('window.__setup=X.setupOut'); 
    for i in range(n):
        s=g.evaluate('({id:X.step.id,type:X.step.type,cmd:X.step.cmd,early:!!X.st.seen,fresh:X.step.fresh})')
        def cmd(c):
            g.evaluate("box.key('\\x15')"); g.click('#term'); g.keyboard.type(c,delay=6); g.keyboard.press('Enter')
        if shot and i in shot: g.screenshot(path=f'{sys.argv[2]}/{mid}-{i}a.png')
        if s['type']=='cmd' and not s['early']:
            if mid=='mem' and s['id']=='verify': g.click('[data-power=on]'); g.wait_for_function('X.open',timeout=60000); time.sleep(1.5)
            if i==0:  # 힌트를 끝까지 열어 본다
                while g.locator('[data-hint]').count(): g.click('[data-hint]')
                g.screenshot(path=f'{sys.argv[2]}/{mid}-hint.png') if shot else None
            for k in range(40):
                cmd(s['cmd'])
                if s['cmd']=='top': time.sleep(1.5); g.keyboard.press('q')
                try: g.wait_for_function('X.st.seen',timeout=6000 if s['id'] not in('rebuild','v') else 2500); break
                except Exception: pass
            else: raise Exception(f'{mid} {s["id"]} 명령이 통과 안 됨: '+g.inner_text('#last')+' // '+str(g.evaluate('X.hist.at(-1)')))
            if shot and i in shot: g.screenshot(path=f'{sys.argv[2]}/{mid}-{i}b.png')
        if s['type']=='cmd':
            q=g.evaluate('X.step.q?X.step.q.o.map(o=>o[1]):null')
            if q:
                for j,ok in enumerate(q):
                    if not ok: g.click(f'[data-ans="{j}"]'); assert '다시 생각해' in g.inner_text('#card'); wrongs+=1
                g.click(f'[data-ans="{q.index(1)}"]')
        else:
            if s['id']=='off': cmd(s['cmd'])
            if mid=='mem' and s['id']=='seat':
                g.wait_for_function('!X.hw.power'); time.sleep(.6)
                g.click('[data-part="dimm:A1"]'); g.click('[data-act=reseat]'); bads.append(g.inner_text('#say')[:60]); g.click('[data-part="dimm:B2"]'); g.click('[data-act=replace]'); bads.append(g.inner_text('#say')[:60]); g.click('[data-act=reseat]')
            if s['id']=='swap':
                g.click('[data-part="bay:2"]'); g.click('[data-act=swap]'); bads.append(g.inner_text('#say')[:60]); g.screenshot(path=f'{sys.argv[2]}/{mid}-bad.png') if shot else None
                g.click('[data-part="bay:1"]'); g.click('[data-act=swap]')
            if s['id']=='ask': g.click('[data-choice=pull]'); bads.append(g.inner_text('#say')[:60]); g.click('[data-choice=ask]')
            if s['id']=='blink':
                g.click('[data-part="port:2"]'); bads.append(g.inner_text('#say')[:50]); cmd(s['cmd']); g.wait_for_function('X.blink',timeout=9000); g.screenshot(path=f'{sys.argv[2]}/{mid}-blink.png') if shot else None
                g.click('[data-part="port:0"]'); g.click('[data-part="port:2"]'); g.click('#term'); g.keyboard.press('Control+c'); g.wait_for_function('!X.blink',timeout=9000)
            if s['id']=='fix': g.click('[data-part="port:2"]'); g.click('[data-act=nic]'); bads.append(g.inner_text('#say')[:50]); g.click('[data-act=clean]')
            g.wait_for_function('X.st.done',timeout=20000)
        g.click('[data-next]'); time.sleep(.15)
    g.wait_for_function('!X.step'); 
    if shot: g.screenshot(path=f'{sys.argv[2]}/{mid}-end.png',full_page=True)
    return f'{mid}: {n}단계 완료, 켜기 {boot:.1f}s, 전체 {time.time()-t0:.0f}s, 일부러 틀린 답 {wrongs}개, 막은 위험 행동 {len(bads)}개'
if __name__=='__main__':
    url=sys.argv[1] if sys.argv[1].startswith('http') else serve(sys.argv[1])
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome'); c=b.new_context(viewport=dict(width=1360,height=900)); g=c.new_page(); errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:200]))
        g.goto(url); time.sleep(1); g.screenshot(path=sys.argv[2]+'/home.png',full_page=True)
        for k,m in enumerate(sys.argv[3].split(',')):
            g.goto(url+'#'+m); g.wait_for_selector('#cbtn',state='attached')
            try: print(solve(g,m,shot=(1,3),first=k==0))
            except Exception as e: print('실패',m,str(e)[:900]); g.screenshot(path=f'{sys.argv[2]}/{m}-fail.png'); print(str(g.evaluate('X.setupOut&&X.setupOut.out'))[-800:])
            print('오류',errs); errs.clear()
        b.close()
