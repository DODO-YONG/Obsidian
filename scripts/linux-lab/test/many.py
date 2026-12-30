# 여러 명이 동시에: 서로 다른 브라우저 프로필 N개가 같은 주소에서 각자 실습
import sys,time
from playwright.sync_api import sync_playwright
import lab
url=sys.argv[1] if sys.argv[1].startswith('http') else lab.serve(sys.argv[1]); N=int(sys.argv[2])
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome'); gs=[]; t=time.time()
    for i in range(N):
        c=b.new_context(); lab.ungate(c); g=c.new_page(); g.goto(url+'#'+['raid','cpu','loss','ssh'][i%4]); gs.append(g)
    for g in gs: g.click('#cbtn')
    for g in gs: g.wait_for_function('X.open',timeout=300000)
    print(f'{N}명 모두 켜짐 {time.time()-t:.1f}s'); time.sleep(4)
    def sh(g,c,w=.0):
        n=g.evaluate('X.hist.length'); g.evaluate('c=>box.key(c+"\\n")',c); g.wait_for_function('n=>X.hist.length>n',arg=n,timeout=60000); return g.evaluate('X.hist.at(-1).out')
    for i,g in enumerate(gs): sh(g,f'echo user{i} > /tmp/me; echo ok')
    bad=[i for i,g in enumerate(gs) if sh(g,'cat /tmp/me; ls /tmp').split()[:2]!=[f'user{i}','me']]
    t=time.time(); sh(gs[0],'sudo mdadm --manage /dev/md0 --remove /dev/sdc'); 
    r=[sh(gs[i],'cat /proc/mdstat') for i in range(0,N,4)]
    print('각자 파일만 보이나:', '예' if not bad else bad, '| 1번이 sdc를 뺀 뒤 다른 RAID 실습자들의 sdc:', ['그대로' if 'sdc' in x else '사라짐' for x in r]); b.close()
