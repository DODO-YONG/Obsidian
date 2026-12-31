// 자료와 실습의 연결이 끊기지 않았는지 본다: node refs.js  (자료나 실습 단계를 고친 뒤 실행)
const fs=require('fs'),path=require('path'),D=path.join(__dirname,'../../../docs/linux/'),rd=f=>fs.readFileSync(D+f+'.js','utf8');
const R=new Function(rd('ref')+rd('ref-hw')+';return{REF,REFG,REFSTEP,REFLAB}')(),M=new Function('document','location',['missions','missions2','bench','bench2'].map(rd).join('\n')+';return{MISSIONS,BENCH}')({createElement:()=>({}),addEventListener(){}},{});
let bad=0;const no=(...a)=>{bad++;console.log('문제:',...a)},ok=k=>{const[t,r]=k.split('.'),x=R.REF.find(x=>x.id===t);return x&&(!r||x.b.includes(`data-r="${r}"`))};
const ids=R.REF.map(x=>x.id);ids.forEach((d,i)=>ids.indexOf(d)!==i&&no('이름이 겹침',d));
for(const x of R.REF){if(!R.REFG.some(g=>g[0]===x.g))no('묶음 없음',x.id);for(const m of x.b.matchAll(/data-ref="([^"]+)"/g))if(!ok(m[1]))no('본문 링크',x.id,m[1]);if(/undefined|\$\{/.test(x.b))no('깨진 글',x.id)}
for(const[m,o]of Object.entries(R.REFSTEP))for(const[s,k]of Object.entries(o)){if(!M.MISSIONS.find(x=>x.id===m)?.steps.some(x=>x.id===s))no('없는 단계',m,s);k.split(' ').forEach(k=>ok(k)||no('없는 자료',m,s,k))}
for(const m of M.MISSIONS)for(const s of m.steps)R.REFSTEP[m.id]?.[s.id]||no('자료가 없는 단계',m.id,s.id);
for(const b of M.BENCH)(R.REFLAB[b.id]||(no('자료가 없는 작업대',b.id),'')).split(' ').filter(Boolean).forEach(k=>ok(k)||no('없는 자료',b.id,k));
for(const k of rd('ref-hw').split('const REFNOW=')[1].replace(/\/\/.*/g,'').matchAll(/'([a-z0-9]+(?:\.[a-z0-9]+)?(?: [a-z0-9.]+)*)'/g))for(const x of k[1].split(' '))if(x.includes('.')||k[1].includes(' '))ok(x)||no('상황별 표에 없는 자료',x);
for(const x of ['label2.ram','label2.psu','label2.sfp','label2.fiber','raid.r0','raid.r1','raid.r5','raid.r6','raid.r10','raidpick','hot'])ok(x)||no('상황별 표에 없는 자료',x);
console.log(R.REF.length+'개 주제,',bad?bad+'개 문제':'연결 모두 정상');process.exit(bad?1:0);
