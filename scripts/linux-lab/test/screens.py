import sys,time
from playwright.sync_api import sync_playwright
from PIL import Image
import lab,os; os.makedirs('lb',exist_ok=True)
u=lab.serve(__file__.rsplit('/scripts/',1)[0]+'/docs/linux')
S={'mac':((1440,800),0),'pad':((834,1194),1),'phone':((390,844),1)}
def sheet(fs,out,H):
    ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((int(i.width*H/i.height),H)) for i in ims]
    W=Image.new('RGB',(sum(i.width+16 for i in ims),H),(120,120,120)); x=0
    for i in ims: W.paste(i,(x,0)); x+=i.width+16
    W.save(out)
want=sys.argv[1].split(',') if len(sys.argv)>1 else list(S)
with sync_playwright() as p:
    b=p.chromium.launch()
    for n in want:
        (w,h),touch=S[n]
        c=b.new_context(viewport={'width':w,'height':h},has_touch=bool(touch)); lab.ungate(c); g=c.new_page(); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
        def shot(k): g.screenshot(path=f'lb/u-{n}-{k}.png')
        g.goto(u); time.sleep(1); shot('home')
        g.goto(u+'#raid'); time.sleep(.6); g.click('#cbtn'); g.wait_for_function('X&&X.open',timeout=200000); time.sleep(1); shot('start')
        def cmd(t): g.evaluate("box.key('\\x15')"); g.click('#term'); g.keyboard.type(t,delay=8); g.keyboard.press('Enter'); time.sleep(1.6)
        cmd('lsblkk'); shot('wrong')
        g.click('[data-hint]'); time.sleep(.3); cmd(g.evaluate('X.step.cmd')); time.sleep(1); shot('found')
        g.evaluate("openBook(['cli2','disk'])"); time.sleep(.6); shot('book'); g.click('[data-bx=close]')
        g.goto(u+'#noboot'); time.sleep(.5); shot('noboot')
        g.click('[data-p=power]',force=True) if g.locator('[data-p=power]').count() else None
        time.sleep(1.2); g.click('[data-p=gpu]',force=True) if g.locator('[data-p=gpu]').count() else None; time.sleep(.4); shot('noboot2')
        g.goto(u+'#build'); time.sleep(.4); g.click('[data-pick=cpu]'); time.sleep(.5); shot('build')
        g.goto(u+'#raidlab'); time.sleep(.4); g.click('[data-l="5"]'); g.click('[data-pull="1"]'); time.sleep(.5); shot('raidlab')
        print(n,er,'가로 넘침',g.evaluate('document.documentElement.scrollWidth-innerWidth'))
    b.close()
K=['home','start','wrong','found','book','noboot','noboot2','build','raidlab']
for n in want:
    if n=='mac':
        for a in range(0,9,2): sheet([f'lb/u-mac-{k}.png' for k in K[a:a+2]],f'lb/U-mac-{a//2}.png',800)
    else:
        for a in range(0,9,5): sheet([f'lb/u-{n}-{k}.png' for k in K[a:a+5]],f'lb/U-{n}-{a//5}.png',1100 if n=='pad' else 844)
