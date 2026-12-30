import time
from playwright.sync_api import sync_playwright
import lab,os; os.makedirs('lb',exist_ok=True)
u=lab.serve(__file__.rsplit('/scripts/',1)[0]+'/docs/linux')
V='''s=>{const e=document.querySelector(s);if(!e)return 'none';const p=document.querySelector('.lab>.stack').getBoundingClientRect(),a=document.querySelector('.act')?.getBoundingClientRect(),b=e.getBoundingClientRect(),lo=a?a.top:p.bottom;return b.top>=p.top-2&&b.top<lo-20?'보임':`안 보임 ${b.top|0}~${b.bottom|0} 칸 ${p.top|0}~${lo|0}`}'''
with sync_playwright() as p:
    for eng,dev in (('chromium',None),('webkit','iPad Pro 11'),('webkit','iPhone 13')):
        b=getattr(p,eng).launch(); c=b.new_context(**(p.devices[dev] if dev else {'viewport':{'width':1280,'height':720}})); lab.ungate(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); print('==',dev or 'mac 1280x720')
        g.goto(u+'#raid'); time.sleep(.6); g.click('#cbtn'); g.wait_for_function('X&&X.open',timeout=200000); time.sleep(1)
        for i in range(3):
            g.click('[data-hint]'); time.sleep(.7); print(' 힌트',i+1,g.evaluate(V,'.hint.new'))
        g.evaluate("X.last('시험')"); time.sleep(.6); 
        g.click('[data-type]'); g.click('#term'); g.keyboard.press('Enter'); g.wait_for_function('X.st.seen',timeout=9000); time.sleep(.8)
        print(' 결과',g.evaluate(V,'.found'))
        i=g.evaluate('X.step.q.o.findIndex(o=>o[1])'); g.click(f'[data-ans="{i}"]'); time.sleep(.8); print(' 정답 설명',g.evaluate(V,'.opts + .fb'),'| 다음 버튼 화면 안',g.evaluate("(()=>{const r=document.querySelector('[data-next]').getBoundingClientRect();return r.top>0&&r.bottom<=innerHeight})()"))
        g.click('[data-next]'); time.sleep(.8); print(' 다음 단계 제목',g.evaluate(V,'#card h2'))
        msg=[]; g.once('dialog',lambda d:(msg.append(d.message),d.dismiss())); g.click('[data-go=home]'); time.sleep(.3); print(' 나가기 물음',msg,'머무름',g.evaluate('!!X'))
        s=g.viewport_size; r0=g.evaluate('term.rows')
        g.set_viewport_size({'width':s['width'],'height':int(s['height']*.62)}); time.sleep(.9); print(' 화면 키보드 흉내',g.evaluate("[innerHeight,document.documentElement.scrollHeight,document.querySelector('.lab>.stack').clientHeight,term.rows]"),'원래 줄',r0); g.screenshot(path=f'lb/k-{eng}-{s["width"]}.png')
        g.set_viewport_size({'width':700 if s['width']>1000 else 1100,'height':800}); time.sleep(.6); print(' 폭 바꿈',g.evaluate("[document.querySelector('#last').parentElement.id||document.querySelector('#last').parentElement.className,document.querySelector('#srv').parentElement.id||'stack',document.documentElement.scrollWidth-innerWidth]")); g.set_viewport_size(s); time.sleep(.6)
        g.click('#term'); g.keyboard.type('stty size\n'); time.sleep(1.2); print(' 크기 맞음',g.evaluate("X.hist.at(-1).out.trim()"),g.evaluate('[term.rows,term.cols]'))
        g.once('dialog',lambda d:d.accept()); g.click('[data-go=home]'); time.sleep(.4); print(' 처음으로',g.inner_text('h1'),'스크롤 가능',g.evaluate("(scrollTo(0,500),scrollY)"),er); b.close()
