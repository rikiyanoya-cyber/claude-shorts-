import json,re
R=json.load(open('v3/shots.json'))['rows']; GAP=.75; LEAD=.35
W=[];off=LEAD;ch=[]
for i in range(1,12):
    j=[x for x in json.load(open(f'voice/a{i:02d}.json'))['words'] if x['text'].strip()]
    ch.append(off); W+=[(x['text'].strip(),x['start']+off,x['end']+off,i) for x in j]; last=j[-1]['end']
    import subprocess; off+=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'voice/n{i:02d}.mp3']))+GAP
n=lambda s:re.sub(r"[^a-z0-9]","",s.lower()); k=0; rows=[]
for r in R:
    T=r['en'].split(); 
    for q,t in enumerate(T): assert n(t)==n(W[k+q][0]),(r['n'],t,W[k+q])
    rows.append(dict(n=r['n'],a=W[k][1],e=W[k+len(T)-1][2],w=[(x[0],round(x[1],2),round(x[2],2)) for x in W[k:k+len(T)]],ch=W[k][3])); k+=len(T)
assert k==len(W); END=round(W[-1][2]+2.6,2)
for x,y in zip(rows,rows[1:]): x['b']=y['a']-.08
rows[-1]['b']=END; rows[0]['a']=.08
for x,y in zip(rows,rows[1:]): y['a']=x['b']
json.dump(dict(end=END,ch=ch,rows=rows),open('tl.json','w'))
if __name__=='__main__':
    print(END); print(' '.join(f"{r['n']}:{r['b']-r['a']:.1f}" for r in rows))
