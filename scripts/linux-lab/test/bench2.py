# 하드웨어 작업대 2 시험: 서버 전원, 멈춘 단계, 과열, 부품 고르기를 모든 고장으로 끝까지 푼다
import sys,time,os
from playwright.sync_api import sync_playwright
from lab import serve,ungate
O=sys.argv[2]; os.makedirs(O,exist_ok=True)
u=sys.argv[1] if sys.argv[1].startswith('http') else serve(sys.argv[1])
CASES=dict(power=['cord','psu','feedB','sameA','cords','board'],stage=['ram','disk','order','grub','fstab'],heat=['fan','paste','block','blank','room'])
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); c=b.new_context(viewport=dict(width=1360,height=900)); ungate(c); g=c.new_page(); g.set_default_timeout(8000); er=[]; g.on('pageerror',lambda e:er.append(str(e)[:200]))
    say=lambda:g.inner_text('#say').replace('\n',' ')
    def look(k):
        if g.locator(f'[data-c="{k}"]').first.is_visible(): g.click(f'[data-c="{k}"]')
        else: g.locator({'cab':'[data-p=cab]','pdu':'[data-p=pduA]'}.get(k,f'[data-p={k}]')).first.dispatch_event('click')
        if k=='scr': g.wait_for_function('!X.busy',timeout=15000)
        t=g.inner_text('main'); assert 'undefined' not in t and 'NaN' not in t,(k,t[:300])
    for L,fs in CASES.items():
        for f in fs:
            g.goto('about:blank'); g.goto(f'{u}?fault={f}#{L}'); g.wait_for_selector('[data-tip]'); g.click('[data-tip]'); tip0=say()
            ks=g.evaluate('Object.keys(X.D.C)'); right=g.evaluate('X.D.F[X.fault].act'); alla=g.evaluate('X.D.A.map(a=>a[0])'); n=0; early=''
            for k in ks:
                look(k)
                if L=='stage' and k=='scr':
                    for s in '0123':
                        if g.locator(f'[data-st="{s}"]').count(): g.click(f'[data-st="{s}"]'); assert 'undefined' not in say()
                if not early and g.evaluate('X.left().length')>1: g.click(f'[data-a={right}]'); early=say()[:40]
            assert g.evaluate('X.left().length')==1,(f,g.evaluate('X.left()'))
            for a in alla:
                if a!=right: g.click(f'[data-a={a}]'); t=say(); assert t.startswith('잠깐') and 'undefined' not in t and len(t)>25,(f,a,t); n+=1
            g.click('[data-tip]'); assert 'undefined' not in say()
            g.click(f'[data-a={right}]')
            if f=='order':
                g.click('[data-x=save]'); assert 'Disabled' in say(),say(); g.click('[data-x=up][data-i="2"]'); g.click('[data-x=save]'); assert '맨 위' in say(),say(); g.click('[data-x=up][data-i="1"]')
                g.click('[data-x=save]')
            assert g.evaluate('X.s.fix'),(f,say())
            if f in('sameA','blank','order'): g.screenshot(path=f'{O}/{L}-{f}-fix.png')
            for k in g.evaluate('X.D.verify'): look(k)
            assert g.evaluate('X.s.end'),(f,say()); assert '원인을 찾아 고쳤습니다' in g.inner_text('h1')
            t=g.inner_text('main'); assert 'undefined' not in t
            if f in('sameA','fstab','room'): g.screenshot(path=f'{O}/{L}-{f}-end.png')
            print(L,f,'통과. 막은 조치',n,'| 성급한 조치:',early,'| 첫 힌트:',tip0[3:40])
        g.click('[data-new]'); print(L,'새로 시작:',g.inner_text('h1'))
    g.goto('about:blank'); g.goto(u+'#pick'); w=0
    for i in range(g.evaluate('PICK.length')):
        r=g.evaluate(f'({{o:PICK[{i}].o.map(o=>o[1]===1),h:PICK[{i}].h}})')
        for j,ok in enumerate(r['o']):
            if not ok: g.click(f'[data-o="{j}"]'); assert '다시' in say(); w+=1
        g.click(f'[data-o="{r["o"].index(True)}"]'); g.click(f'[data-h={"cold" if r["h"]=="hot" else "hot"}]'); assert '다시' in say(); g.click(f'[data-h={r["h"]}]'); assert 'undefined' not in g.inner_text('main'); g.click('[data-nx]')
    print('부품 고르기 끝:',g.inner_text('h1'),'틀린 것',w); g.screenshot(path=O+'/pick-end.png',full_page=True); print('완료 기록',g.evaluate("Object.keys(JSON.parse(localStorage.getItem('dcolab.done')))"),'오류',er); b.close()
