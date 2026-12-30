# 기기 화면별 전체 풀이 + 여러 명 동시 접속
import sys,time
from playwright.sync_api import sync_playwright
import lab
url=sys.argv[1] if sys.argv[1].startswith('http') else lab.serve(sys.argv[1])
with sync_playwright() as p:
    for eng,name,dv in [('webkit','ipad','iPad Pro 11'),('webkit','iphone','iPhone 13'),('chromium','tabs4','Galaxy Tab S4')]:
        b=getattr(p,eng).launch(**({'channel':'chrome'} if eng=='chromium' else {})); c=b.new_context(**p.devices[dv]); lab.ungate(c); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:200]))
        for i,m in enumerate(['hwraid','miscable','ssh']):
            g.goto(url+'#'+m); g.wait_for_selector('#cbtn',state='attached')
            try: print(name,lab.solve(g,m,shot=None,first=i==0))
            except Exception as e: print(name,'실패',str(e)[:500]); g.screenshot(path=f'{sys.argv[2]}/{name}-fail.png')
        g.goto(url+'#inode'); time.sleep(1); g.click('[data-book]'); time.sleep(.7); g.screenshot(path=f'{sys.argv[2]}/{name}-book.png'); g.click('[data-bx=close]')
        g.goto(url+'#raidlab'); time.sleep(.5); g.click('[data-l="6"]'); g.click('[data-pull="1"]'); g.screenshot(path=f'{sys.argv[2]}/{name}-raid.png',full_page=True); print(name,'가로넘침(RAID)',g.evaluate('document.documentElement.scrollWidth-innerWidth'))
        g.goto(url+'#noboot'); time.sleep(.5); g.screenshot(path=f'{sys.argv[2]}/{name}-noboot.png',full_page=True)
        print(name,'가로넘침',g.evaluate('document.documentElement.scrollWidth-innerWidth'),errs); b.close()
