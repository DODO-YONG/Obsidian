// 가상 컴퓨터 하나. ttyS0 = 사용자 터미널, ttyS1 = 상황을 만드는 통로
class Box{
 constructor(files){this.f=files;this.on={};this.n=0;this.wait={};this.rx='';this.em=null;this.dead=true;this.gen=0;this.ack={};this.q=Promise.resolve()}
 async power(mem=256){
  if(this.em)await this.off();
  const f=this.f,copy=b=>b.slice(0);this.wait={};this.ack={};this.q=Promise.resolve();this.dead=false;const gen=++this.gen;
  const em=this.em=new V86({wasm_fn:async o=>(await WebAssembly.instantiate(f['v86.wasm'],o)).instance.exports,memory_size:mem*1048576,vga_memory_size:2*1048576,uart1:true,
   bios:{buffer:copy(f['seabios.bin'])},vga_bios:{buffer:copy(f['vgabios.bin'])},bzimage:{buffer:copy(f['vmlinuz.bin'])},initrd:{buffer:copy(f['initrd.zst'])},
   cmdline:'console=ttyS0 quiet loglevel=3 tsc=reliable mitigations=off random.trust_cpu=on rdinit=/init',autostart:true,disable_speaker:true,disable_keyboard:true,disable_mouse:true});
  let q=[];const fl=()=>{const u=new Uint8Array(q);q=[];this.on.out?.(u)};
  em.add_listener('serial0-output-byte',b=>{if(!q.length)setTimeout(fl,8);q.push(b)});
  const boot=new Promise(r=>this.booted=r),dec=new TextDecoder();let l=[];
  em.add_listener('serial1-output-byte',b=>{if(b===10){if(gen===this.gen)this.line(dec.decode(new Uint8Array(l)).replace(/\r$/,''));l=[]}else l.push(b)});
  await boot;
 }
 line(s){let m;
  if(s.includes('@@BOOT'))return this.booted();
  if(m=s.match(/@@EV (.*)/))return this.on.ev?.(m[1]);
  if(m=s.match(/@@DONE (\d+) (\d+)/)){const w=this.wait[m[1]];if(w){delete this.wait[m[1]];w({code:+m[2],out:w.buf.join('\n')})}return}
  if(m=s.match(/@@A (\S+)/))return this.ack[m[1]]?.();
  for(const k in this.wait){this.wait[k].buf.push(s);break}
 }
 // 한 줄을 보내고 받았다는 답(@@A 열쇠)을 기다린다. 직렬 통로는 글자를 흘릴 수 있어, 답이 없으면 다시 보낸다
 async line1(key,cmd,gen){for(let n=0;n<12;n++){
   const ok=await new Promise(r=>{this.ack[key]=()=>r(1);this.raw(1,(n?'\n':'')+cmd+'\n');setTimeout(()=>r(0),1500+n*1500)});
   delete this.ack[key];if(ok||gen!==this.gen)return ok;this.retry=(this.retry||0)+1}
  throw Error('가상 컴퓨터가 대답하지 않습니다')}
 // 스크립트를 작게 나눠 보내 파일로 만든 뒤 실행한다. 한 번에 하나씩만 한다
 run(sc){const gen=this.gen,id=++this.n,job=async()=>{
   if(gen!==this.gen||!this.em)return{code:-1,out:''};
   const b=btoa(String.fromCharCode(...new TextEncoder().encode(sc))),P='/run/lab/x'+id,K=900,c=Math.ceil(b.length/K)||1;
   for(let i=0;i<c;i++){const part=b.slice(i*K,i*K+K);await this.line1(id+'.'+i,`s=${part}; [ \${#s} = ${part.length} ] && echo $s >${P}.${i} && echo "@@A ${id}.${i}"`,gen);if(gen!==this.gen)return{code:-1,out:''}}
   const done=new Promise(r=>{r.buf=[];this.wait[id]=r});
   await this.line1(id+'.go',`[ -e ${P}.r ] || { :>${P}.r; echo "@@A ${id}.go"; for i in $(seq 0 ${c-1}); do cat ${P}.$i; done | tr -d '\\n' | base64 -d >${P}; bash ${P} </dev/null 2>&1; echo "@@DONE ${id} $?"; }; echo "@@A ${id}.go"`,gen);
   return gen!==this.gen?{code:-1,out:''}:done};
  return this.q=this.q.then(job,job)}
 raw(p,s){if(this.em)this.em.serial_send_bytes(p,new TextEncoder().encode(s))}
 key(s){this.raw(0,s)}
 async off(){this.gen++;const e=this.em;this.em=null;this.dead=true;if(e){try{await e.stop();await e.destroy()}catch(x){}}}
}
