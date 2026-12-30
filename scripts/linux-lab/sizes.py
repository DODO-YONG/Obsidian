# docs/linux/app.js 의 FILES(받을 파일과 크기)를 실제 파일에 맞춘다
import os,re,json
D=os.path.join(os.path.dirname(__file__),'../../docs/linux/'); p=D+'app.js'; t=open(p).read()
s={f:os.path.getsize(D+f) for f in('vmlinuz.bin','initrd.zst','v86.wasm','seabios.bin','vgabios.bin')}
t=re.sub(r'FILES=/\*FILES\*/\{.*?\};','FILES=/*FILES*/'+json.dumps(s)+';',t); open(p,'w').write(t); print(s,round(sum(s.values())/1048576,1),'MB')
