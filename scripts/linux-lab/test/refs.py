# 자료 칸 시험: 터미널을 가리지 않나, 그 단계의 자료로 가나, 읽던 위치가 남나, 하드웨어 작업대와 전체 화면도 되나
import time,os,sys
from playwright.sync_api import sync_playwright
import lab; O=sys.argv[1] if len(sys.argv)>1 else 'lb'; os.makedirs(O,exist_ok=True)
u=lab.serve(__file__.rsplit('/scripts/',1)[0]+'/docs/linux')
BOX="(s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)})"
def apart(a,b): return a[2]<=b[0]+1 or b[2]<=a[0]+1 or a[3]<=b[1]+1 or b[3]<=a[1]+1
with sync_playwright() as p:
    for n,eng,dev in (('mac','chromium',None),('pad','webkit','iPad Pro 11'),('phone','webkit','iPhone 13')):
        b=getattr(p,eng).launch(); c=b.new_context(**(p.devices[dev] if dev else {'viewport':{'width':1440,'height':800}})); lab.ungate(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); print('==',n)
        wide=lambda:g.evaluate('document.documentElement.scrollWidth-innerWidth')
        g.goto(u+'#mem'); time.sleep(.8); g.click('#cbtn'); g.wait_for_function('X&&X.open',timeout=200000); time.sleep(1)
        g.evaluate("document.querySelector('.lab>.stack').scrollTop=60"); g.click('#card .refbtn'); time.sleep(.5)
        now=g.evaluate("(()=>{const e=document.querySelector('.refp .now'),r=e.getBoundingClientRect(),q=document.querySelector('.refp').getBoundingClientRect(),b=document.querySelector('.refbar').getBoundingClientRect();return[e.dataset.r,r.top>=b.bottom-1&&r.top<q.bottom-40]})()"); assert now==['sn',True],now
        A,T=g.evaluate(BOX+"('.refp')"),g.evaluate(BOX+"('#term')"); assert apart(A,T),(A,T); print(' 자료와 터미널이 안 겹침',A,T); g.screenshot(path=f'{O}/ref-{n}-step.png')
        g.click('#term'); g.keyboard.type('sudo dmidecode -t system'); g.keyboard.press('Enter'); g.wait_for_function('X.st.seen',timeout=9000); time.sleep(.4)
        assert '찾던 결과' in g.inner_text('.refbar'); g.screenshot(path=f'{O}/ref-{n}-found.png'); print(' 자료를 편 채로 명령을 침: 됨')
        g.click('[data-refx=close]'); time.sleep(.5); assert not g.locator('.refp').count() and g.is_visible('#card')
        g.click('#card .refbtn'); g.click('.reft button >> nth=1'); assert '명령어 읽는 법' in g.inner_text('.refa h2'); g.click('[data-refx=list]'); g.fill('.refq','온도'); time.sleep(.3); assert g.locator('.refi').count()>1; g.screenshot(path=f'{O}/ref-{n}-find.png'); g.click('.refi >> text=온도와 팬은 괜찮나'); time.sleep(.3); assert g.get_attribute('.refp .now','data-r')=='temp'
        g.click('[data-refx=close]'); time.sleep(.3); print(' 목록에서 찾기: 됨, 가로 넘침',wide())
        for h in ('build','noboot','loop','stage','power','heat','raidlab','pick'):
            g.goto(u+'#'+h); time.sleep(.5); g.click('.refbtn'); time.sleep(.3); A,P=g.evaluate(BOX+"('.refp')"),g.evaluate(BOX+"('.lab>.right')"); assert apart(A,P),(h,A,P); assert wide()<=0,h
            if h in('power','heat','raidlab'): g.screenshot(path=f'{O}/ref-{n}-{h}.png')
            if h=='build':
                if n=='phone': g.click('.right .pwr'); time.sleep(.3); assert g.locator('.refp').count(); print(' 그림을 눌러도 자료가 남음')
            g.click('[data-refx=close]')
        # 하드웨어: 고른 부품과 본 증상에 맞는 칸이 바로 열리나. 답을 알아내기 전에는 답을 가리키지 않나
        g.goto('about:blank'); first=lambda:g.evaluate("(()=>{document.querySelector('.refbtn').click();const e=document.querySelector('.refp .now'),r=(e?e.dataset.r:'-')+'@'+document.querySelector('.refa h2').textContent;document.querySelector('[data-refx=close]').click();return r})()")
        def go(q,h): g.goto('about:blank'); g.goto(f'{u}{q}#{h}'); time.sleep(.5)
        go('','build'); w=[]
        for k,e in dict(cpu='cpu',ram1='ram',psu='psu',p8='s4',mon='s5').items(): g.click(f'[data-pick={k}]'); r=first(); assert r.startswith(e+'@'),(k,r); w.append(r)
        g.click('.refbtn'); assert not g.locator('.refbar .rl').count(); g.click('[data-refx=close]')
        for f,seen in dict(loose='dram',p8='cpu',gpu='vga',mon='fine',cmos='again').items():
            go('?fault='+f,'noboot'); assert first().startswith('-@화면이'); g.evaluate("X.click(null,'power')"); time.sleep(.2); r=first(); assert r.startswith(seen+'@'),(f,r); w.append(r)
        for f,e in dict(short='short',fan='hot',dust='hot',psu='cold').items(): go('?fault='+f,'loop'); g.evaluate("X.click(null,'power')"); time.sleep(.2); r=first(); assert r.startswith(e+'@'),(f,r)
        for f,e in dict(ram='post',disk='bios',grub='grub',fstab='os').items():
            go('?fault='+f,'stage'); g.click('[data-c=scr]:visible'); time.sleep(.3); r=first(); assert r.startswith('-@'),('답이 새어 나감',r); g.evaluate("X.s.stage=true;X.draw()"); r=first(); assert r.startswith(e+'@'),(f,r)
        for f,e in dict(fan='fan',blank='blank',block='cable',paste='sink',room='room').items():
            go('?fault='+f,'heat'); assert first().startswith('-@'); g.click('.refbtn'); g.evaluate("X.s.seen=Object.keys(X.D.C);X.draw()"); time.sleep(.2); assert '상황이 바뀌었습니다' in g.inner_text('.refbar'); 
            if f=='blank': g.screenshot(path=f'{O}/ref-{n}-now.png')
            g.click('.refbar .rl'); assert g.get_attribute('.refp .now','data-r')==e,f; g.click('[data-refx=close]')
        go('?fault=psu','power'); assert first().endswith('@PSU 불이 꺼졌을 때'); go('?fault=cords','power'); assert first().endswith('@서버에 전기가 들어오는 길')
        go('','raidlab'); g.click('[data-l="6"]'); assert first().startswith('r6@'); go('','pick')
        for i,e in enumerate(['-@디스크 라벨','-@디스크 라벨','ram@','psu@','sfp@','fiber@']): g.evaluate(f"X.s.i={i};X.s.ord=null;1"); r=g.evaluate("REFNOW.pick(X)"); assert (e[:-1] in r) if i>1 else r.startswith('label '),(i,r)
        print(' 하드웨어 상황별 자료: 됨',w[0],w[5]); assert wide()<=0
        # 단계마다 버튼이 그 자료를 가리키나: 모든 주제를 한 쪽 화면으로 열어 본다
        bad=[]
        for k in g.evaluate('REF.map(t=>t.id)'):
            g.evaluate(f"location.hash='ref/{k}'"); time.sleep(.08)
            if not g.locator('.refr .refa').count() or wide()>0: bad.append(k)
        print(' 한 쪽 화면 문제',bad); assert not bad
        g.evaluate("location.hash='ref/raid'"); time.sleep(.3); g.screenshot(path=f'{O}/ref-{n}-page.png'); g.evaluate("location.hash='ref/air'"); time.sleep(.3); g.screenshot(path=f'{O}/ref-{n}-air.png')
        g.evaluate("location.hash='ref'"); time.sleep(.3); g.screenshot(path=f'{O}/ref-{n}-list.png'); print(' 오류',er); assert not er; b.close()
