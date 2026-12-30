#!/bin/sh
# DCO 실습실 입장 비밀번호 정하기. 비밀번호 자체는 저장하지 않고, 되돌릴 수 없게 바꾼 값(해시)만 docs/linux/gate.js 에 적는다.
#   정하기: scripts/linux-lab/set-password.sh      없애기: scripts/linux-lab/set-password.sh off
# 공개 사이트라 '입장용'일 뿐이다. 다른 곳에서 쓰는 비밀번호를 쓰지 말 것.
cd "$(dirname "$0")/../.." || exit 1
exec python3 - "$1" <<'PY'
import sys,os,hashlib,getpass
P='docs/linux/gate.js'; H='// 입장 비밀번호. 비워 두면 누구나 들어온다. 바꾸기: scripts/linux-lab/set-password.sh\n'
if sys.argv[1]=='off': v='null'
else:
    a=getpass.getpass('새 비밀번호(8자 이상, 화면에 안 보입니다): '); b=getpass.getpass('한 번 더: ')
    if a!=b: sys.exit('두 번 입력한 값이 다릅니다. 바꾸지 않았습니다.')
    if len(a)<8: sys.exit('8자 이상으로 정해 주세요. 바꾸지 않았습니다.')
    s=os.urandom(16); n=600000; v='{"salt":"%s","iter":%d,"hash":"%s"}'%(s.hex(),n,hashlib.pbkdf2_hmac('sha256',a.encode(),s,n).hex())
with open(P,'w') as f: f.write(H+'const GATE='+v+';\n')
import re,time
i='docs/linux/index.html'; s=open(i).read()
with open(i,'w') as f: f.write(re.sub(r'gate\.js\?v=\d+','gate.js?v='+str(int(time.time())),s))
print('저장했습니다. 사이트에 올려야 적용됩니다.' if v!='null' else '비밀번호를 없앴습니다. 사이트에 올려야 적용됩니다.')
PY
