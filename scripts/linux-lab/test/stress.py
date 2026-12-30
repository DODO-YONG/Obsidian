import sys,time
from playwright.sync_api import sync_playwright
import lab
url=lab.serve(sys.argv[1]); N=int(sys.argv[2])
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); c=b.new_context(); lab.ungate(c); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:300])); g.on('console',lambda m:m.type=='error' and errs.append(m.text[:300]))
    g.goto(url+'#raid'); g.click('#cbtn'); ts=[]
    for i in range(N):
        t=time.time()
        try: g.wait_for_function('X&&X.open',timeout=45000); ts.append(time.time()-t)
        except Exception:
            print(i,g.evaluate('location.hash'),'멈춤:',g.inner_text('#cmsg'),'| em',g.evaluate('!!box.em&&box.em.is_running()'),'| 대기',g.evaluate('JSON.stringify(Object.keys(box.wait))'),'| 마지막 줄',g.evaluate('JSON.stringify((box.dbg||[]).slice(-6))'),errs[-2:]); 
        time.sleep([.1,1.5,3][i%3]); g.goto(url+'#'+['link','slow','mem','raid'][i%4])
    print('성공',len(ts),'/',N,'최대 %.1fs'%max(ts),errs[-3:]); b.close()
