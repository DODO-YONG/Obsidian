#!/bin/sh
# DCO 실습실 입장 비밀번호 정하기. 비밀번호 자체는 저장하지 않고, 되돌릴 수 없게 바꾼 값(해시)만 docs/linux/gate.js 에 적는다.
#   정하기: scripts/linux-lab/set-password.sh      없애기: scripts/linux-lab/set-password.sh off
# hwdoc.private.json(HW 자료 주소, git에 안 올라감)이 있으면 그 주소를 비밀번호로 잠가(AES-GCM) gate.js 에 함께 적는다.
# 공개 사이트라 짐작하기 쉬운 비밀번호는 금방 풀린다. 길게 정하고, 다른 곳에서 쓰는 비밀번호를 쓰지 말 것.
cd "$(dirname "$0")/../.." || exit 1
exec python3 - "$1" <<'PY'
import sys,os,re,json,time,getpass,subprocess
P='docs/linux/gate.js'; Q='scripts/linux-lab/hwdoc.private.json'; H='// 입장 비밀번호. 비워 두면 누구나 들어온다. doc은 비밀번호로 잠근 HW 자료 주소. 바꾸기: scripts/linux-lab/set-password.sh\n'
JS='''const c=require('crypto'),{pw,doc}=JSON.parse(require('fs').readFileSync(0)),n=600000,r=k=>c.randomBytes(k),h=s=>c.pbkdf2Sync(pw,s,n,32,'sha256'),s=r(16),o={salt:s.toString('hex'),iter:n,hash:h(s).toString('hex')};
if(doc){const d=r(16),iv=r(12),e=c.createCipheriv('aes-256-gcm',h(d),iv),x=Buffer.concat([e.update(doc,'utf8'),e.final(),e.getAuthTag()]);o.doc={salt:d.toString('hex'),iv:iv.toString('hex'),data:x.toString('hex')}}
console.log(JSON.stringify(o))'''
if sys.argv[1]=='off': v='null'
else:
    a=getpass.getpass('새 비밀번호(12자 이상, 글자와 숫자를 섞어서. 화면에 안 보입니다): '); b=getpass.getpass('한 번 더: ')
    if a!=b: sys.exit('두 번 입력한 값이 다릅니다. 바꾸지 않았습니다.')
    if len(a)<12 or a.isdigit() or len(set(a))<6: sys.exit('너무 쉽습니다. 12자 이상으로, 숫자만 쓰지 말고 정해 주세요. 예: 서로 상관없는 낱말 서너 개. 바꾸지 않았습니다.')
    doc=json.dumps(json.load(open(Q)),separators=(',',':')) if os.path.exists(Q) else ''
    v=subprocess.run(['node','-e',JS],input=json.dumps({'pw':a,'doc':doc}),text=True,capture_output=True,check=True).stdout.strip()
with open(P,'w') as f: f.write(H+'const GATE='+v+';\n')
i='docs/linux/index.html'; s=open(i).read()
with open(i,'w') as f: f.write(re.sub(r'gate\.js\?v=\d+','gate.js?v='+str(int(time.time())),s))
print(('저장했습니다.'+(' HW 자료 주소도 잠갔습니다.' if '"doc"' in v else '')+' 사이트에 올려야 적용됩니다.') if v!='null' else '비밀번호를 없앴습니다. 사이트에 올려야 적용됩니다.')
PY
