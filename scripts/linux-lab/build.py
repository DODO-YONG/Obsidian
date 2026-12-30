# 브라우저 리눅스 실습(docs/linux/)에 쓰는 리눅스 이미지를 만든다. 알파인 공식 저장소에서 필요한 패키지만 받아 묶는다.
# 실행(임시 폴더에서): mkdir -p alpine web && python3 <볼트>/scripts/linux-lab/build.py <패키지,쉼표로> web <볼트>/scripts/linux-lab/overlay
#   패키지: linux-lts,mdadm,lsblk,lscpu,dmesg,losetup,sfdisk,e2fsprogs,iproute2,iputils-ping,ethtool,procps-ng,bash,sudo,coreutils,openssh-server,openssh-client-default,openssh-keygen,sysstat,mtr,grep,less
#   끝나면: web/vmlinuz -> docs/linux/vmlinuz.bin, gunzip -c web/initrd.gz | zstd -19 -> docs/linux/initrd.zst
#   그다음 sizes.py 로 크기를 맞추고 app.js 의 VER 를 올린다. 에뮬레이터는 npm v86 0.5.494, 바이오스는 copy/v86 저장소의 bios/.
import urllib.request,tarfile,io,os,sys,hashlib,re,gzip,stat
B='https://dl-cdn.alpinelinux.org/alpine/v3.25/'; C='alpine/'
def get(u):
    f=C+re.sub(r'\W+','_',u[len(B):])
    if not os.path.exists(f):
        d=urllib.request.urlopen(u,timeout=60).read()
        with open(f,'wb') as h: h.write(d)
    return open(f,'rb').read()
WEB,OV=sys.argv[2:4]; want=sys.argv[1].split(','); pk={}; prov={}
for r in ('main','community'):
    t=tarfile.open(fileobj=io.BytesIO(get(B+r+'/x86/APKINDEX.tar.gz')),mode='r:gz',ignore_zeros=True)
    for blk in t.extractfile('APKINDEX').read().decode().split('\n\n'):
        d={l[0]:l[2:] for l in blk.split('\n') if len(l)>2}
        if 'P' in d and d['P'] not in pk:
            d['r']=r; pk[d['P']]=d; prov[d['P']]=d['P']
            for p in d.get('p','').split(): prov.setdefault(re.split('[=<>~]',p)[0],d['P'])
mini=get(B+'releases/x86/alpine-minirootfs-3.25.1-x86.tar.gz')
assert hashlib.sha256(mini).hexdigest()=='791a9ba30055c227a16aa05a0a21fc8c5c25c148861b0ce238c6082ca892d17e'
mt=tarfile.open(fileobj=io.BytesIO(mini))
inst=[m for m in mt.getnames() if m.endswith('apk/db/installed')][0]
have=set(re.findall(r'^P:(.+)$',mt.extractfile(inst).read().decode(),re.M))
need=[];st=list(want);miss=set()
while st:
    x=re.split('[=<>~]',st.pop())[0]
    if x.startswith('!'): continue
    n=prov.get(x)
    if not n: miss.add(x); continue
    if n in need or n in have or n in ('mkinitfs',) or n.startswith('linux-firmware'): continue
    need.append(n); st+=pk[n].get('D','').split()
print(len(need),'packages; missing',sorted(miss)[:10]); print(' '.join(need))
files={}
def add(t,filt=None):
    for m in t:
        n=m.name[2:] if m.name.startswith('./') else m.name
        n=n.rstrip('/')
        if not n or n=='.' or (n.startswith('.') and '/' not in n): continue
        if filt and not filt(n): continue
        if m.islnk():
            s=files.get(m.linkname.lstrip('./'))
            if s: files[n]=s
            continue
        if not (m.isfile() or m.issym() or m.isdir()): continue
        data=t.extractfile(m).read() if m.isfile() else (m.linkname.encode() if m.issym() else b'')
        files[n]=((m.mode&0o7777)|(stat.S_IFREG if m.isfile() else stat.S_IFLNK if m.issym() else stat.S_IFDIR),data)
add(mt)
MODS='scsi_debug sd_mod raid456 raid1 ext4 crc32c_generic crc32c_intel veth sch_netem dm-mod loop ata_piix'.split()
DROP=re.compile(r'usr/share/(man|doc|locale|info|bash-completion|misc|terminfo/(?!x/xterm-256color|l/linux))|usr/lib/(python|gconv)|etc/ssl|usr/share/apk')
for n in need:
    p=pk[n]; t=tarfile.open(fileobj=io.BytesIO(get(B+f"{p['r']}/x86/{n}-{p['V']}.apk")),mode='r:gz',ignore_zeros=True)
    if n.startswith('linux-'):
        dep=[m for m in t.getmembers() if m.name.endswith('modules.dep')][0]; D={}
        for l in t.extractfile(dep).read().decode().splitlines():
            x,y=l.split(':'); D[x]=y.split()
        nm=lambda x:re.sub(r'\.ko.*','',x.split('/')[-1]).replace('-','_')
        keep=set(); q=[x for x in D if nm(x) in [m.replace('-','_') for m in MODS]]
        while q:
            x=q.pop()
            if x not in keep: keep.add(x); q+=D[x]
        add(t,lambda x: (any(x.endswith('/'+k) for k in keep) if re.search(r'\.ko(\.\w+)?$',x) else x.startswith('boot/vmlinuz') or x.endswith(('modules.dep','modules.builtin'))))
    else: add(t,lambda x: not DROP.search(x))
k=[n for n in files if n.startswith('boot/vmlinuz')][0]
with open(WEB+'/vmlinuz','wb') as h: h.write(files[k][1])
files={n:v for n,v in files.items() if not n.startswith('boot/')}
print('modules',sum('.ko' in n for n in files))
for d in ('proc','sys','dev','run','tmp','mnt','root','data'): files.setdefault(d,(stat.S_IFDIR|0o755,b''))
for r_,_,fs in os.walk(OV):
    for f in fs:
        q=os.path.join(r_,f); files[os.path.relpath(q,OV)]=(stat.S_IFREG|0o755,open(q,'rb').read())
for n in list(files):
    p=os.path.dirname(n)
    while p:
        files.setdefault(p,(stat.S_IFDIR|0o755,b'')); p=os.path.dirname(p)
for n in [n for n in files if n.startswith(('sbin/apk','etc/apk','lib/apk','usr/lib/apk','var/cache','usr/lib/libapk','lib/libapk'))]: del files[n]
# 이미지 안에서 쓰는 패키지가 없으면 암호 라이브러리(4.6MB)를 뺀다
if not any('libcrypto' in pk[n].get('D','') for n in need):
    for n in [n for n in files if 'libcrypto' in n or 'libssl' in n or n.endswith(('ssl_client','ossl-modules'))]: del files[n]
big=sorted(((len(v[1]),n) for n,v in files.items()),reverse=True)[:14]; print(big)
out=io.BytesIO(); ino=1
def ent(n,mode,data,rd=(0,0)):
    global ino; ino+=1; b=n.encode()+b'\0'
    h='070701'+''.join('%08x'%v for v in(ino,mode,0,0,1,0,len(data),0,0,rd[0],rd[1],len(b),0))
    out.write(h.encode()+b); out.write(b'\0'*((-out.tell())%4)); out.write(data); out.write(b'\0'*((-out.tell())%4))
for n in sorted(files,key=lambda x:(x.count('/'),x)): ent(n,*files[n])
ent('dev/console',stat.S_IFCHR|0o600,b'',(5,1)); ent('dev/null',stat.S_IFCHR|0o666,b'',(1,3)); ent('TRAILER!!!',0,b'')
raw=out.getvalue(); z=gzip.compress(raw,9)
with open(WEB+'/initrd.gz','wb') as h: h.write(z)
print('initrd raw %.1fMB gz %.1fMB'%(len(raw)/1e6,len(z)/1e6),'kernel %.1fMB'%(os.path.getsize(WEB+'/vmlinuz')/1e6))
