import sys,re,os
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
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')+'/'+parts['OUT']
    open(out,'w').write(h)
    s=re.findall(r'<script>(.*?)</script>',h,re.S)[-1]
    open('/Users/mj/Obsidian/build/quizcheck/study_check.js','w').write(s)
    r=os.system('node --check /Users/mj/Obsidian/build/quizcheck/study_check.js')
    print(out,len(h),'SYNTAX_OK' if r==0 else 'SYNTAX_ERROR')
