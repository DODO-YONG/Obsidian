# 발표 자료에서 지난번 뒤로 바뀐 쪽과, 그래서 고쳐야 할 실습실 자료(ref.js, ref-hw.js)를 알려 준다. 자료 글은 사람이 읽기 좋게 따로 쓴 것이라 자동으로 덮어쓰지 않는다
# 보기: python3 deck.py <발표 자료 project 폴더> <리눅스|하드웨어>      자료에 반영한 뒤 기억하기: 끝에 --save
import sys,re,json,os,html,hashlib
P,K=sys.argv[1:3]; F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'deck-seen.json')
SKIP=set('cover asked english quiz1 quiz2 wrap hcover hasked hsay hen hquiz1 hquiz2 hwrap find hfind hsay2'.split())   # 면접 조사·발표용 쪽과 찾아보기 쪽은 공개 자료에 넣지 않는다
# 쪽 이름 → 자료 주제 (이름이 같으면 적지 않는다)
TO=dict(cmds='cli1 cli2 cli3 cli4',bootfail='stage',hmethod='method',hinside='inside',hparts='parts',hbuild='build',hpost='stage boot',hnoboot='nodisplay',hswap='stick',hloop='loop',hstage='stage',hbios='stage',hscope='scope',hpower='power',hpsu='psu',hair='air',hheat='heat',hraid='raid',hparity='raid',hraidfail='raidfail',hraidpick='raidpick',hlabel='label',hlabel2='label2',hhot='hot',hsteps='steps',hticket='method psu')
seen=json.load(open(F)) if os.path.exists(F) else {}; old=seen.get(K,{}); new={}
for i in json.load(open(P+'/deck.json'))['order']:
    if i in SKIP: continue
    t=re.sub(r'<p class="tag[^"]*">.*?</p>','',open(f'{P}/slides/{i}.html').read(),flags=re.S)
    new[i]=hashlib.sha256(' '.join(html.unescape(re.sub('<[^>]+>',' ',t)).split()).encode()).hexdigest()[:16]
ch=[i for i in new if old.get(i)!=new[i]]; gone=[i for i in old if i not in new]
for i in ch: print('바뀜' if i in old else '새 쪽',i,'→ 자료',TO.get(i,i))
for i in gone: print('없어짐',i,'→ 자료',TO.get(i,i))
print(f'{K}: {len(new)}쪽 가운데 {len(ch)+len(gone)}쪽 다름')
if '--save' in sys.argv: seen[K]=new; json.dump(seen,open(F,'w'),ensure_ascii=False,indent=1); print('기억했습니다')
