# 영단어 풀이 시험: 마우스, 손가락, 교재 창, 한 단계의 단어 수, 명령어
import time
from playwright.sync_api import sync_playwright
import lab,os; os.makedirs('lb',exist_ok=True)
u=lab.serve(__file__.rsplit('/scripts/',1)[0]+'/docs/linux')
T="(()=>{const t=document.querySelector('#tip');if(!t||t.hidden)return '없음';const r=t.getBoundingClientRect();return t.innerText.replace(/\\n+/g,' | ').slice(0,90)+(r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight?'':' !! 화면 밖')+' ['+t.parentNode.nodeName+']'})()"
with sync_playwright() as p:
    for eng,dev in (('chromium',None),('webkit','iPad Pro 11'),('webkit','iPhone 13')):
        b=getattr(p,eng).launch(); c=b.new_context(**(p.devices[dev] if dev else {'viewport':{'width':1440,'height':800}})); lab.ungate(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e))); print('==',dev or '맥북')
        go=(lambda s:(g.hover(s),time.sleep(.35))) if not dev else (lambda s:(g.tap(s),time.sleep(.2)))
        g.goto(u); time.sleep(.8); print(' 첫 화면 단어 수',g.locator('.w').count())
        g.goto(u+'#raid'); time.sleep(.8); go('.ticket .w >> nth=0'); print(' 티켓',g.evaluate(T))
        go('#card .w >> nth=0'); print(' 설명',g.evaluate(T))
        # 모든 단어가 화면 안에 풍선을 띄우나
        bad=g.evaluate("""async()=>{let bad=0,n=0;for(const w of document.querySelectorAll('.stack .w')){if(!w.getClientRects().length)continue;w.scrollIntoView({block:'center',behavior:'instant'});await new Promise(r=>setTimeout(r,30));w.dispatchEvent(new PointerEvent('click',{bubbles:true,composed:true}));const t=document.querySelector('#tip'),r=t.getBoundingClientRect(),q=[...w.getClientRects()];n++;if(t.hidden||r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight||q.some(q=>r.top<q.bottom-1&&r.bottom>q.top+1&&r.left<q.right&&r.right>q.left))bad++}return [n,bad]}"""); print(' 단어 수, 화면 밖이거나 글을 덮음',bad)
        if dev: g.tap('#dots'); 
        else: g.mouse.move(1300,780); g.mouse.click(1300,780)
        time.sleep(.4); print(' 다른 곳',g.evaluate(T))
        g.click('#cbtn'); g.wait_for_function('X&&X.open',timeout=200000); time.sleep(1)
        for i in range(3): g.click('[data-hint]'); time.sleep(.3)
        g.click('[data-type]'); g.click('#term'); g.keyboard.press('Enter'); g.wait_for_function('X.st.seen',timeout=9000); time.sleep(.8)
        most=g.evaluate("Math.max(...MISSIONS.flatMap(m=>m.steps.map(s=>{const d=document.createElement('div');d.innerHTML=(s.why||'')+(s.know?.b||'')+(s.q?.t||'');return Gloss.deco(d).length})))"); print(' 한 단계에 가장 많은 단어 수',most,'답 버튼 안 단어',g.locator('[data-ans] .w').count()); assert most<=6
        go('#card code.w >> nth=0'); print(' 명령어',g.evaluate(T))
        g.locator('.words summary').count() and g.click('.words summary'); time.sleep(.4); print(' 모아 보기',g.evaluate("document.querySelector('.words dl')?.innerText||'없음'").replace('\n',' ')[:110]); g.screenshot(path=f'lb/wd-{eng}-{g.viewport_size["width"]}.png')
        g.click('.act [data-book]'); time.sleep(.6); go('#bstage .w >> nth=0'); print(' 교재 그림',g.evaluate(T)); g.screenshot(path=f'lb/wb-{eng}-{g.viewport_size["width"]}.png'); go('#btxt .w >> nth=0'); print(' 교재 설명',g.evaluate(T))
        if not dev: g.keyboard.press('Escape'); time.sleep(.2); print(' Esc 뒤',g.evaluate(T),'창',g.evaluate("!!document.querySelector('dialog[open]')"))
        print(' 가로 넘침',g.evaluate('document.documentElement.scrollWidth-innerWidth'),er); b.close()
