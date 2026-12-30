import sys,threading,http.server,functools,time,json
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d):
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=d)); srv.daemon_threads=True; threading.Thread(target=srv.serve_forever,daemon=True).start(); return f'http://127.0.0.1:{srv.server_port}/'

def ungate(c,d=None):
    import re,os
    h=re.search(r'"hash":"([0-9a-f]+)"',open(os.path.expanduser('~/Obsidian/docs/linux/gate.js')).read())
    if h: c.add_init_script("try{localStorage.setItem('dcolab.gate','\"%s\"')}catch(e){}"%h.group(1))
# 그림에서 할 일: 단계 -> [(부품, 할 일, 틀린 행동인가)]
ACT={('mem','seat'):[('dimm:A1','reseat',1),('dimm:B2','replace',1),('dimm:B2','reseat',0)],('raid','swap'):[('bay:2','swap',1),('bay:1','swap',0)],('slow','swap'):[('bay:2','swap',1),('bay:1','swap',0)],
 ('ecc','swap'):[('dimm:A1','replace',1),('dimm:B2','reseat',1),('dimm:B2','replace',0)],('reboot','fix'):[('fan:FAN1','swap',1),('fan:FAN3','slow',1),('fan:FAN3','swap',0)],('hwraid','swap'):[('slot:2','swap',1),('slot:3','swap',0)],
 ('miscable','move'):[('sw:16',None,1),('sw:18',None,1),('sw:17','move',0)],('loss','r1'):[('port:0','nic',1),('port:0','reseat',0)],('loss','r2'):[('port:0','reseat',1),('port:0','cable',0)],('link','fix'):[('port:2','nic',1),('port:2','clean',0)]}
def solve(g,mid,shot=None,typ=True,first=True):
    t0=time.time(); O=sys.argv[2]
    if first and g.locator('#cbtn').is_visible(): g.click('#cbtn')
    g.wait_for_function('X&&X.open',timeout=200000); boot=time.time()-t0; time.sleep(1.2); wrongs=0; bads=[]
    n=g.evaluate('X.m.steps.length')
    def cmd(c):
        g.evaluate("box.key('\\x15')"); g.click('#term'); g.keyboard.type(c,delay=6); g.keyboard.press('Enter')
    def pick(p,a):
        if g.evaluate('X.sel')!=p: g.click(f'[data-part="{p}"]')
        if a: g.click(f'[data-act={a}]')
    for i in range(n):
        s=g.evaluate('({id:X.step.id,type:X.step.type,cmd:X.step.cmd,early:!!X.st.seen,ch:(X.step.choices||[]).map(c=>c[0])})'); k=(mid,s['id'])
        if s['type']=='cmd' and not s['early']:
            if g.evaluate('!X.hw.power'): g.click('[data-power=on]'); g.wait_for_function('X.open',timeout=60000); time.sleep(1.5)
            if i==0:
                while g.locator('[data-hint]').count(): g.click('[data-hint]')
            for q in range(40):
                cmd(s['cmd'])
                if s['cmd']=='top': time.sleep(1.5); g.keyboard.press('q')
                if k==('ssh','v2') and q==0: time.sleep(2.5); g.keyboard.type('yes'); g.keyboard.press('Enter')
                try: g.wait_for_function('X.st.seen',timeout=32000 if 'mtr' in s['cmd'] else 2500 if s['id'] in('rebuild','v','pg','crc2') else 7000); break
                except Exception: pass
            else: raise Exception(f'{mid} {s["id"]} 명령이 통과 안 됨: '+g.inner_text('#last')+' // '+str(g.evaluate('X.hist.at(-1)')))
            if shot and i in shot: g.screenshot(path=f'{O}/{mid}-{i}.png')
        if s['type']=='cmd':
            rd=g.evaluate('(X.step.read||[]).map(r=>r[0].test(X.step.pick?X.step.pick(X.st.seen):X.st.seen.out))')
            if rd and not any(rd): print('  !! 읽기 설명이 하나도 안 나옴',k)
            elif rd and not all(rd): print('  · 일부 읽기 안 나옴',k,[g.evaluate('i=>String(X.step.read[i][0])',j) for j,x in enumerate(rd) if not x])
            q=g.evaluate('X.step.q?X.step.q.o.map(o=>o[1]):null')
            if q:
                for j,ok in enumerate(q):
                    if not ok: g.click(f'[data-ans="{j}"]'); assert '다시 생각해' in g.inner_text('#card'); wrongs+=1
                g.click(f'[data-ans="{q.index(1)}"]')
        else:
            if s['id']=='off': cmd(s['cmd']); g.wait_for_function('!X.hw.power')
            elif s['id']=='blink': pick('port:2',None); cmd(s['cmd']); g.wait_for_function('X.blink',timeout=9000); pick('port:0',None); pick('port:2',None); g.click('#term'); g.keyboard.press('Control+c'); g.wait_for_function('!X.blink',timeout=9000)
            elif s['ch']:
                for c in s['ch']:
                    g.click(f'[data-choice={c}]'); time.sleep(.15)
                    if g.evaluate('X.st.done'): break
                    if g.locator('#say.bad').is_visible(): bads.append(g.inner_text('#say'))
                    else:
                        try: g.wait_for_function('X.st.done',timeout=9000); break
                        except Exception: raise Exception(f'{k} {c} 반응 없음')
            else:
                time.sleep(.4)
                for p,a,bad in ACT[k]:
                    pick(p,a)
                    if bad: time.sleep(.1); assert not g.evaluate('X.st.done'),(k,p,a); assert g.locator('#say').is_visible(),(k,p,a); bads.append(g.inner_text('#say'))
                if shot: g.screenshot(path=f'{O}/{mid}-act.png')
            g.wait_for_function('X.st.done',timeout=20000)
        g.click('[data-next]'); time.sleep(.15)
    g.wait_for_function('!X.step')
    if shot: g.screenshot(path=f'{O}/{mid}-end.png',full_page=True)
    return f'{mid}: {n}단계 완료, 켜기 {boot:.1f}s, 전체 {time.time()-t0:.0f}s, 틀린 답 {wrongs}, 막은 행동 {len(bads)}, 다시 보냄 {g.evaluate("box.retry||0")}'
if __name__=='__main__':
    url=sys.argv[1] if sys.argv[1].startswith('http') else serve(sys.argv[1])
    with sync_playwright() as p:
        b=p.chromium.launch(channel='chrome'); c=b.new_context(viewport=dict(width=1360,height=900)); ungate(c); g=c.new_page(); errs=[]
        g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:200]))
        g.goto(url); time.sleep(1); g.screenshot(path=sys.argv[2]+'/home.png',full_page=True)
        for k,m in enumerate(sys.argv[3].split(',')):
            g.goto(url+'#'+m); g.wait_for_selector('#cbtn',state='attached')
            try: print(solve(g,m,shot=(1,3),first=True))
            except Exception as e: print('실패',m,str(e)[:900]); g.screenshot(path=f'{sys.argv[2]}/{m}-fail.png'); print(str(g.evaluate('X.setupOut&&X.setupOut.out'))[-800:])
            print('오류',errs); errs.clear()
        b.close()
