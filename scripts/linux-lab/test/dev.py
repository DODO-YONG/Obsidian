# 기기 화면별 전체 풀이 + 여러 명 동시 접속
import sys,time
from playwright.sync_api import sync_playwright
import lab
url=sys.argv[1] if sys.argv[1].startswith('http') else lab.serve(sys.argv[1])
with sync_playwright() as p:
    for eng,name,dv in [('webkit','ipad','iPad Pro 11'),('webkit','iphone','iPhone 13'),('chromium','tabs4','Galaxy Tab S4')]:
        b=getattr(p,eng).launch(**({'channel':'chrome'} if eng=='chromium' else {})); c=b.new_context(**p.devices[dv]); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:200]))
        for i,m in enumerate(['raid','link']):
            g.goto(url+'#'+m); g.wait_for_selector('#cbtn',state='attached')
            try: print(name,lab.solve(g,m,shot=(1,) if m=='raid' else None,first=i==0))
            except Exception as e: print(name,'실패',str(e)[:500]); g.screenshot(path=f'{sys.argv[2]}/{name}-fail.png')
            if m=='raid':
                import shutil; [shutil.move(f'{sys.argv[2]}/raid-{k}.png',f'{sys.argv[2]}/{name}-{k}.png') for k in('1b','hint','end','bad')]
        g.goto(url+'#noboot'); time.sleep(.5); g.screenshot(path=f'{sys.argv[2]}/{name}-noboot.png',full_page=True)
        print(name,'가로넘침',g.evaluate('document.documentElement.scrollWidth-innerWidth'),errs); b.close()
