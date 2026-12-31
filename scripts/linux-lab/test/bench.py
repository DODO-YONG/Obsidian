import sys,time
from playwright.sync_api import sync_playwright
from lab import serve,ungate
O=sys.argv[2]
def bump(g,k):
    if k=='case': return g.locator('[data-p=case] > rect').first.click(force=True,position=dict(x=14,y=200))
    g.locator(f'[data-p="{k}"] > rect').last.click(force=True)
with sync_playwright() as p:
    u=serve(sys.argv[1]); b=p.chromium.launch(channel='chrome'); c=b.new_context(viewport=dict(width=1360,height=950)); ungate(c); g=c.new_page(); errs=[]; g.on('pageerror',lambda e:errs.append(str(e)[:300]))
    g.goto(u+'#build'); say=lambda:g.inner_text('#say').replace('\n',' ')[:110]
    g.screenshot(path=O+'/b0.png')
    g.click('[data-pick=cpu]'); bump(g,'cpu'); print('순서 틀림:',say())
    def put(i,at): g.click(f'[data-pick={i}]'); bump(g,at)
    put('strap','board'); print('띠를 보드에:',say()); bump(g,'case'); put('cpu','cpu'); put('cooler','cpu'); print('쿨러 먼저:',say()); put('paste','cpu'); put('cooler','cpu'); put('ram1','A1'); print('A1:',say()); bump(g,'A2'); put('ram2','B2'); g.screenshot(path=O+'/b1.png')
    put('ssd','m2'); put('mount','board'); put('psu','psu'); put('p24','p24'); put('gpu','pcie'); put('mon','gport'); bump(g,'power'); print('보조전원 빠짐:',say()); g.screenshot(path=O+'/b2.png'); bump(g,'power'); put('p8','p8'); print(say()); bump(g,'power')
    g.wait_for_selector('[data-go=first]',timeout=30000); time.sleep(.3); g.screenshot(path=O+'/b3.png'); print('조립 끝:',say()); g.click('[data-go=first]'); g.wait_for_selector('#cbtn',state='attached'); print('이어짐:',g.inner_text('h1'),errs)
    for f in ['loose','s1','s2','A2','B2','p8','gpu','mon','psu','cmos']:
        g.goto('about:blank'); g.goto(f'{u}?fault={f}#noboot'); tests=0
        P=lambda:bump(g,'power')
        def do(k,a): 
            bump(g,k)
            if not g.locator(f'[data-do="{a}"]').count(): bump(g,k)
            g.click(f'[data-do="{a}"]')
            if g.locator('[data-safe]').count(): g.click('[data-safe]'); assert '손목띠를 찼습니다' in say()
        def left(): return g.evaluate("[...document.querySelectorAll('.sus span:not(.no)')].map(e=>e.textContent)")
        P(); r=g.evaluate('X.s.tests.at(-1).r'); P()
        if f=='s1': g.screenshot(path=O+'/n0.png')
        seq={'CPU':[('p8','re')],'VGA':[('pcie','re')],'NOSIG':[('gport','re')],'LOOP':[('cmos','clr'),('psu','sw')],'DRAM':[('A2','re'),('A2','out'),('B2','out'),None]}[r]
        for a in seq:
            if a is None: break
            do(*a); P(); r2=g.evaluate('X.s.tests.at(-1).r')
            if r2=='OK': break
            P()
        # 메모리: 남은 용의자를 가르는 시험
        n=0
        while g.evaluate('X.s.tests.at(-1).r')!='OK' or len(left())>1:
            n+=1; assert n<9,(f,left())
            if g.evaluate('X.s.on'): P()
            L=left(); ram=g.evaluate('X.s.c.ram')
            # 정상 예비를 A1에만 → 확실한 정상 기준에서 의심 하나씩
            for k in list(ram): do(k,'out')
            if '메모리 막대 1 불량' in L and len(L)>1: do('A1','in1')
            elif '메모리 막대 2 불량' in L and len(L)>1: do('A1','in2')
            elif '메모리 칸 A2 불량' in L and len(L)>1: do('A2','in9')
            elif '메모리 칸 B2 불량' in L and len(L)>1: do('B2','in9')
            else: do('A1','in9')
            P()
        L=left(); nm=g.evaluate('X.D.F[X.fault].n'); others=[x for x in ['전원장치 약해짐','메모리 막대 2 불량'] if x!=nm][0]
        g.click(f'button:text-is("{others}")'); w=say()
        if f=='s1': g.screenshot(path=O+'/n1.png')
        g.click(f'button:text-is("{nm}")'); time.sleep(.2); ok='증명했습니다' in g.inner_text('h1')
        print(f, '첫 증상',r,'시험',g.evaluate('X.s.tests.length'),'남은',L,'증명' if ok else 'X 실패: '+say(),'| 틀린 지목:',w[:80])
    # 전원장치와 BIOS 설정을 한꺼번에 바꿔도 되돌려서 가려낼 수 있어야 한다
    for f in ['psu','cmos']:
        g.goto('about:blank'); g.goto(f'{u}?fault={f}#noboot'); P=lambda:bump(g,'power')
        P(); P(); do('cmos','clr'); do('psu','sw'); P(); g.click('[data-tip]'); assert '되돌려' in say(),say(); two=left(); P(); do('psu','old'); P(); r=g.evaluate('X.s.tests.at(-1).r')
        if r!='OK': P(); do('psu','sw'); P()
        print('한꺼번에 바꾼 뒤',f,two,'→',left())
    # 켜졌다가 꺼지는 PC
    for f in ['short','fan','paste','dust','psu','ram','gpu']:
        g.goto('about:blank'); g.goto(f'{u}?fault={f}#loop'); P=lambda:bump(g,'power')
        def do(k,a):
            bump(g,k)
            if not g.locator(f'[data-do="{a}"]').count(): bump(g,k)
            g.click(f'[data-do="{a}"]')
            if g.locator('[data-safe]').count(): g.click('[data-safe]'); assert '손목띠를 찼습니다' in say()
        left=lambda: g.evaluate("[...document.querySelectorAll('.sus span:not(.no)')].map(e=>e.textContent)")
        P(); r=g.evaluate('X.s.tests.at(-1).r'); P(); 
        for k,a in {'FAST':[('board','short')],'NOFAN':[('cpu','fan')],'HOT':[('cpu','paste')],'SLOW':[('case','clean')],'LOOP':[('psu','newpsu'),('A2','ramnew'),('pcie','gnew')]}[r]:
            do(k,a); P()
            if g.evaluate('X.s.tests.at(-1).r')=='OK': break
            P()
        g.click('[data-tip]'); L=left(); g.click(f"button:text-is(\"{g.evaluate('X.D.F[X.fault].n')}\")"); time.sleep(.2); print('loop',f,r,'시험',g.evaluate('X.s.tests.length'),'남은',L,'증명' if '증명했습니다' in g.inner_text('h1') else 'X '+say())
        if f=='gpu': g.screenshot(path=O+'/l1.png',full_page=True)
    # RAID 비교
    g.goto(u+'#raidlab'); d=lambda n:g.click(f'[data-pull="{n}"]'); L=lambda l:g.click(f'[data-l="{l}"]'); R=lambda:g.click('[data-rst]')
    d(0); print('RAID0:',say()); L(5); d(1); print('RAID5 1개:',say()); g.click('[data-reb]'); time.sleep(2.2); print(say()); d(1); d(2); print('RAID5 2개:',say()); g.click('[data-reb]'); print(say()); g.screenshot(path=O+'/r1.png')
    L(6); d(0); d(3); print('RAID6 2개:',say()); L(10); d(0); d(2); print('RAID10 다른 짝:',say()); R(); d(0); d(1); print('RAID10 같은 짝:',say())
    for bad,ok in ((5,0),(5,1),(5,6),(5,10)): g.click(f'[data-rq="{bad}"]'); assert '다시 생각' in g.inner_text('.stack'); g.click(f'[data-rq="{ok}"]')
    print('RAID 끝:', g.locator('text=RAID를 끝냈습니다').count()); g.screenshot(path=O+'/r2.png',full_page=True)
    # 교재 창
    g.goto(u+'#'); g.click('[data-book]'); time.sleep(.6); g.screenshot(path=O+'/k1.png'); g.click('[data-bk=cli3]'); g.click('[data-bx=next]'); print('교재 쪽:',g.inner_text('#bpg')); g.click('[data-bk=cli2]'); g.evaluate("dlg.root.querySelector('a[href=\"#raid\"]').click()"); time.sleep(.6); print('교재에서 실습으로:',g.inner_text('h1'),'| 창 닫힘',not g.evaluate('dlg.open'))
    g.click('[data-book]'); time.sleep(.4); g.screenshot(path=O+'/k2.png'); g.keyboard.press('Escape'); print('Esc 닫힘',not g.evaluate('dlg.open'))
    g.screenshot(path=O+'/n2.png',full_page=True); print('오류',errs); b.close()
