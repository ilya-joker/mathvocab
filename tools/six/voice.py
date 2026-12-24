# voice.py <n> <ogg_dir/wav> : озвучить один выпуск в общий кэш wav (имена как в build.py), по 2 потока на процесс —
# выпуски можно запускать одновременно. Потом build.py соберёт всё из кэша.
import sys,re,os,hashlib,importlib.util,time
n=int(sys.argv[1]); wav=sys.argv[2]; os.makedirs(wav,exist_ok=True)
import onnxruntime as ort, soundfile as sf
from kokoro_onnx import Kokoro
o=ort.SessionOptions(); o.intra_op_num_threads=2
K=os.path.join(os.environ.get('KOKORO_DIR') or os.path.expanduser('~/kokoro-tts'),'')  # папка с моделью и голосами
kk=Kokoro.from_session(ort.InferenceSession(K+'kokoro-v1.0.onnx',o,providers=['CPUExecutionProvider']),K+'voices-v1.0.bin')
A=[]
for f in sorted(os.listdir('tools/six/src')):
    if f.endswith('.py'):
        s=importlib.util.spec_from_file_location(f[:-3],'tools/six/src/'+f);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);A+=m.EPISODES
E=[e for e in A if e['n']==n][0]; V={c:x[1] for c,x in E['speakers'].items()}; J=[]
for ln in E['script'].strip().split('\n'):
    c,t=ln[0],ln[3:]
    J+=[(re.sub(r'\{([^|{}]+)\|([^{}]+)\}',r'\2',x.strip()),V[c]) for x in re.findall(r'.*?[.!?]["”’)]*(?=\s|$)',t)]
for term,ru,de,ex,gap,ans in E['vocab']: J+=[(t,'af_heart') for t in (term,ex,gap.replace('___',ans))]
t0=time.time(); d=0
for i,(t,v) in enumerate(J):
    p=os.path.join(wav,hashlib.sha1((v+'|'+t).encode()).hexdigest()[:20]+'.wav')
    if os.path.exists(p): continue
    a,sr=kk.create(t,voice=v,speed=1.0,lang='en-gb' if v[0]=='b' else 'en-us'); d+=len(a)/sr
    tmp=p+f'.{n}.tmp'; sf.write(tmp,a,sr,format='WAV')
    if os.path.exists(p): os.remove(tmp)
    else: os.replace(tmp,p)
    if i%20==0: print(n,i,len(J),round(d),'s audio in',round(time.time()-t0),'s',flush=True)
print(n,'done',len(J),round(time.time()-t0))
