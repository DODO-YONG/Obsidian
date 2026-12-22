import sys,re,os,json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
eng=open('engine.html').read()
for src in sys.argv[1:]:
    t=open(src).read()
    parts=dict((m.group(1),m.group(2).strip()) for m in re.finditer(r'###(\w+)\n(.*?)(?=\n###\w+\n|\Z)',t,re.S))
    h=eng
    for k in ['TITLE','KICK','H1','LEAD','SEARCH','KEY']:
        h=h.replace('{{'+k+'}}',parts[k])
    q=parts.get('QUIZ','')
    h=h.replace('{{QUIZ}}',f'<a class="q" href="{q}">실전 문제 풀기</a>' if q else '')
    h=h.replace('/*DATA*/[]',parts['SEC']).replace('/*SUM*/[]',parts['SUM']).replace('/*QZ*/{}',parts.get('QZ','{}'))
    # easyNN.txt: @@섹션id 아래 W(이게 뭐예요) X(쉬운 예) T(용어|뜻) U(실제로는) C(헷갈리기 쉬운 것) R(이것만 기억)
    ez={};cur=None;ef=src.replace('ch','easy')
    if os.path.exists(ef):
        for l in open(ef).read().splitlines():
            if l.startswith('@@'): cur=ez.setdefault(l[2:].strip(),dict(W=[],X=[],T=[],U=[],C=[],R=[]))
            elif l.strip():
                k,v=l.split(':',1);v=v.strip();cur[k].append([x.strip() for x in v.split('|',1)] if k=='T' else v)
    ids=re.findall(r"^\{id:'([^']+)'",parts['SEC'],re.M)
    if set(ids)!=set(ez): print('EASY 불일치',set(ids)^set(ez))
    for i,x in ez.items():
        if not(x['W'] and x['R']): print('EASY 빈칸',i)
    h=h.replace('/*EZ*/{}',json.dumps(ez,ensure_ascii=False).replace('</','<\\/'))
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'+parts['OUT']
    open(out,'w').write(h)
    s=re.findall(r'<script>(.*?)</script>',h,re.S)[-1]
    open('/Users/mj/Obsidian/build/quizcheck/study_check.js','w').write(s)
    r=os.system('node --check /Users/mj/Obsidian/build/quizcheck/study_check.js')
    print(out,len(h),'SYNTAX_OK' if r==0 else 'SYNTAX_ERROR')
