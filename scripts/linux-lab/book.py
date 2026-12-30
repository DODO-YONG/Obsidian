# 발표 자료(슬라이드 원본 폴더)를 실습실 교재 docs/linux/book.js 로 바꾼다.  실행: python3 book.py <deck/project 폴더>
import sys,re,json,os,html
P=sys.argv[1]; D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../docs/linux/')
SKIP={'cover','asked','english','quiz1','quiz2','wrap'}   # 면접 조사·발표용 쪽은 공개 교재에 넣지 않는다
BAN=re.compile(r'한국|후기|이력서|면접에서 실제|발표|노란 표시|실제로 나온 질문')
# 대본은 소리 내어 읽기 좋게 쓴 글이라, 교재에서는 명령어 표기로 바꾼다
SAY=[('슬래시 etc','/etc'),('슬래시 var 슬래시 log','/var/log'),('슬래시 var','/var'),('etc 아래 ssh 아래 sshd_config','/etc/ssh/sshd_config'),('대시 h','-h'),('대시 p','-p'),('대시 구','-9'),('이더넷툴','ethtool'),('백 기가','100GB'),('구십이 퍼센트','92%'),('이십이 번','22번'),('타임드 아웃','timed out'),('리퓨즈드','refused'),('퍼미션 디나이드','permission denied'),('일 분, 오 분, 십오 분','1분, 5분, 15분'),('육백','600'),('시스템디','systemd'),('그럽','GRUB'),('스타트','start'),('이네이블','enable'),('링크 디텍티드가 예스','Link detected가 yes'),('노라고','no라고'),('커널 패닉','Kernel panic'),('이머전시 모드','emergency mode'),('그냥 킬','그냥 kill'),('킬은','kill은')]
order=json.load(open(P+'/deck.json'))['order']; out=[]
def conn(m):
    a=dict(re.findall(r'(\w[\w-]*)="([^"]*)"',m.group(0))); st=a.get('style',''); col=re.search(r'color:(#\w+)',st); w=re.search(r'border-width:(\d+)',st); col=col.group(1) if col else '#8FA0AC'; w=int(w.group(1)) if w else 3
    x1,y1,x2,y2=[float(a[k]) for k in('x1','y1','x2','y2')]; L=max(((x2-x1)**2+(y2-y1)**2)**.5,1); ux,uy=(x2-x1)/L,(y2-y1)/L; h=13
    pts=f'{x2},{y2} {x2-ux*h-uy*h*.6:.1f},{y2-uy*h+ux*h*.6:.1f} {x2-ux*h+uy*h*.6:.1f},{y2-uy*h-ux*h*.6:.1f}'
    return f'<svg class="cn" aria-hidden="true"><line x1="{x1}" y1="{y1}" x2="{x2-ux*h}" y2="{y2-uy*h}" stroke="{col}" stroke-width="{w}"/><polygon points="{pts}" fill="{col}"/></svg>'
for n,i in enumerate(order,1):
    if i in SKIP: continue
    t=open(f'{P}/slides/{i}.html').read(); note=html.unescape(re.search(r'<aside>(.*?)</aside>',t,re.S).group(1)).strip(); t=re.sub(r'<aside>.*?</aside>','',t,flags=re.S)
    t=re.sub(r'<p class="tag">.*?</p>','',t); t=re.sub(r'<x-connector[^>]*></x-connector>',conn,t)
    t=re.sub(r'href="https://dodo-yong\.github\.io/Obsidian/linux/(#\w+)"',r'href="\1"',t)
    for x,y in SAY: note=note.replace(x,y)
    paras=[]
    for p in note.split('\n'):
        ss=re.split(r'(?<=[.?])\s+',p.strip()); p=' '.join(s for s in ss if not BAN.search(s)); 
        if p.strip(): paras.append(p.strip())
    if BAN.search(re.sub('<[^>]+>','',t)): print('확인 필요',i,BAN.findall(re.sub('<[^>]+>','',t)))
    out.append({'id':i,'n':n,'t':re.sub('<[^>]+>','',re.search(r'<h2>(.*?)</h2>',t).group(1)),'h':t.strip(),'s':paras})
with open(D+'book.js','w') as f: f.write('// 자동으로 만든 교재(발표 자료). 고치려면 발표 자료를 고친 뒤 scripts/linux-lab/book.py 를 다시 실행한다\nconst BOOKCSS='+json.dumps(open(P+'/deck.css').read(),ensure_ascii=False)+';\nconst BOOK='+json.dumps(out,ensure_ascii=False)+';\n')
print(len(out),'쪽',os.path.getsize(D+'book.js')//1024,'KB')
