import numpy as np
from PIL import Image, ImageDraw
names=[['streak','xp','deck_math','deck_en','rank',None],
 ['mode_flash','mode_quiz','mode_reverse','mode_match','mode_sentence','mode_picture'],
 ['mode_cloze','mode_build','mode_translate','mode_listen','mode_spell','mode_dictation']]
def runs(mask):
    out=[];s=None
    for i,v in enumerate(mask):
        if v and s is None: s=i
        if not v and s is not None: out.append((s,i)); s=None
    if s is not None: out.append((s,len(mask)))
    return [r for r in out if r[1]-r[0]>100]
import os; os.makedirs('out',exist_ok=True)
prev=Image.new('RGB',(6*140,3*140),'white')
for si in range(3):
    im=Image.open(f'sheet{si+1}.png').convert('RGB'); a=np.asarray(im).astype(int).sum(2)
    dark=a<450
    cols=runs(dark.mean(0)>0.5); rows=runs(dark.mean(1)>0.5)
    if si==0: cols=[(0,330),(350,674),(694,1024)]; rows=[(171,501),(523,853)]
    print(si,cols,rows)
    k=0
    for r in rows:
        for c in cols:
            n=names[si][k]; k+=1
            if not n: continue
            x0,x1=c; y0,y1=r; s=min(x1-x0,y1-y0)-8; cx=(x0+x1)//2; cy=(y0+y1)//2
            t=im.crop((cx-s//2,cy-s//2,cx-s//2+s,cy-s//2+s)).resize((128,128),Image.LANCZOS)
            t.save(f'out/{n}.jpg',quality=88)
            prev.paste(t,((k-1)*140+6,si*140+6))
prev.save('preview.png')
