// node patch_asar.js <app.asar> <src root> <out.asar|--diff> [--skip prefix,...]: replace/add files that differ from source; rest is copied byte for byte
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const [,,asar,root,out,,skip='']=process.argv, skips=skip.split(',').filter(Boolean);
const buf=fs.readFileSync(asar), hp=buf.readUInt32LE(4), jl=buf.readUInt32LE(12), H=JSON.parse(buf.toString('utf8',16,16+jl)), base=8+hp;
const own=['main.js','preload.js','server.js','ai.js','seed_words.csv','package.json'];
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>{const p=d+'/'+e.name;return e.isDirectory()?walk(p):[p]});
const src=[...own,...walk('static').filter(p=>!p.startsWith('static/audio/'))].filter(p=>!skips.some(s=>p.startsWith(s)));
const get=p=>p.split('/').reduce((n,k)=>n&&n.files&&n.files[k],H);
const old=n=>buf.subarray(base+ +n.offset,base+ +n.offset+n.size);
const BS=4194304,sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const integ=b=>{const blocks=[];for(let i=0;i<b.length||!i;i+=BS)blocks.push(sha(b.subarray(i,i+BS)));return{algorithm:'SHA256',hash:sha(b),blockSize:BS,blocks}};
const fresh=new Map(),log=[];
for(const p of src){const n=get(p);let b=fs.readFileSync(path.join(root,p));
  if(p==='package.json'){const a=JSON.parse(old(n));const v=JSON.parse(b).version;if(a.version===v)continue;a.version=v;b=Buffer.from(JSON.stringify(a,null,2));}
  if(n&&n.size===b.length&&old(n).equals(b))continue;log.push((n?'M ':'A ')+p);
  if(n)fresh.set(n,b);else{let d=H;const ks=p.split('/'),f=ks.pop();for(const k of ks)d=d.files[k]||(d.files[k]={files:{}});d.files[f]={};fresh.set(d.files[f],b);}}
const inAsar=[];(function w(n,p){for(const k in n.files){const c=n.files[k],q=p?p+'/'+k:k;if(q==='node_modules')continue;c.files?w(c,q):inAsar.push(q)}})(H,'');
for(const p of inAsar)if(!src.includes(p)&&!skips.some(s=>p.startsWith(s)))log.push('only in asar: '+p);
console.log(log.join('\n')||'no differences');
if(out==='--diff')process.exit();
const parts=[];let off=0;
(function w(n){for(const k in n.files){const c=n.files[k];if(c.files){w(c);continue}if(c.link!==undefined||c.unpacked)continue;const b=fresh.get(c)||old(c);if(fresh.has(c)){c.size=b.length;c.integrity=integ(b)}c.offset=String(off);off+=b.length;parts.push(b)}})(H);
const j=Buffer.from(JSON.stringify(H)),pad=(4-j.length%4)%4,h=Buffer.alloc(16);h.writeUInt32LE(4,0);h.writeUInt32LE(8+j.length+pad,4);h.writeUInt32LE(4+j.length+pad,8);h.writeUInt32LE(j.length,12);
fs.writeFileSync(out,Buffer.concat([h,j,Buffer.alloc(pad),...parts]));console.log('written',fs.statSync(out).size);
