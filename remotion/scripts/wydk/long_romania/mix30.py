# Opening 30 s sound for "Stay or Leave?": code-made SFX (roulette ticks, click, whooshes, card pops, count ticks, barrier creak)
# + the generated ElevenLabs ambiences. No comedy stingers. Narration (if present) at in/narration.wav, else SFX only.
import sys, os, subprocess, wave, numpy as np
SR=48000; END=32.9; N=int(END*SR); rng=np.random.default_rng(3)
ld=lambda p: np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
t_=lambda d: np.arange(int(d*SR))/SR
def lp(x,f):  # one-pole lowpass
    a=np.exp(-2*np.pi*f/SR); y=np.empty_like(x); s=0.0
    for i in range(len(x)): s=(1-a)*x[i]+a*s; y[i]=s
    return y
out=np.zeros((N,2),np.float32)
def put(x,t,db,pan=0.0):
    x=np.asarray(x,np.float32); 
    if x.ndim==2: x=x.mean(1)
    x=x/max(1e-6,np.abs(x).max())*10**(db/20); a=int(t*SR); b=min(N,a+len(x))
    if b<=a: return
    out[a:b,0]+=x[:b-a]*np.sqrt((1-pan)/2)*1.4; out[a:b,1]+=x[:b-a]*np.sqrt((1+pan)/2)*1.4
def tick(f=2600,d=.025): t=t_(d); return np.sin(2*np.pi*f*t)*np.exp(-t/.004)+.3*rng.standard_normal(len(t))*np.exp(-t/.002)
def whoosh(d=.45): n=rng.standard_normal(int(d*SR)); e=np.sin(np.pi*t_(d)/d)**2; return (n-lp(n,600))*e
def pop(): t=t_(.12); f=500+400*np.exp(-t/.02); return np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.04)
def thump(f=60,d=.5): t=t_(d); return np.sin(2*np.pi*f*t)*np.exp(-t/.12)
def creak(d=.9): t=t_(d); f=180+60*np.sin(2*np.pi*3*t); x=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*(.6+.4*rng.random(len(t))); return lp(x,1800)*np.sin(np.pi*t/d)
def ding(f=1320,d=.9): t=t_(d); return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*2*f*t))*np.exp(-t/.25)
def roomtone(d,f=300): n=rng.standard_normal(int(d*SR)); return lp(lp(n,f),f)
# 0-8.9: quiet room tone under the hook
put(roomtone(13.4)*np.minimum(1,t_(13.4)/.5),0,-40)
put(whoosh(.4),8.9-.05,-30,.3); put(whoosh(.4),10.9-.05,-30,-.3)
for t in (5.8,9.3): put(pop(),t,-20)
# 4.6M count-up ticks (accelerating, then a soft coin cascade at the end)
k=9.35; g=.09
while k<11.1: put(tick(2400+800*(k-9.35)),k,-30); k+=g; g=max(.035,g*.9)
c=ld('sfx/coins.mp3'); put(c[:int(1.6*SR)]*np.linspace(1,0,int(1.6*SR))[:,None],11.1,-24)
put(ding(),11.12,-30)
# 13.5 globe roulette: ticks slowing down, click, zoom whoosh, landing thump
k=13.5; g=.045
while k<15.1: put(tick(),k,-26); k+=g; g*=1.075
put(tick(1800,.05),15.1,-18); put(whoosh(1.4),15.12,-22); put(thump(55),16.6,-14); 
for j in range(3): put(ding(1046,.25),16.6+.16*2*j,-30)
put(pop(),15.9,-20)
# 18.3 Europe map: whoosh into the map, glow chime, count ticks for 19,000,000, pops for cards and arrow
put(whoosh(.6),17.25,-22); put(ding(880,1.2),17.75,-32)
put(pop(),18.2,-20); k=18.6; g=.08
while k<20.2: put(tick(2200+600*(k-18.6)),k,-31); k+=g; g=max(.035,g*.92)
put(whoosh(.5),22.45,-28,.4); put(pop(),22.5,-22)
# 26.3 border at dawn: wind + distant village, barrier creak as the doors open
amb=ld('sfx/snow_village.mp3'); d=int(6.6*SR); a=amb[:d]*np.minimum(1,np.arange(d)/SR/.4)[:,None]
put(a,26.1,-30); put(whoosh(.4),26.2,-30,.3); put(creak(1.0),29.4,-22,.3); put(thump(80,.3),30.35,-24,.3)
nar='in/narration.wav'
mix=out + (np.pad(ld(nar),((0,N),(0,0)))[:N] if os.path.exists(nar) else 0)
mix*=np.minimum(1,(END-np.arange(N)/SR)/.6)[:,None]
m=(mix/max(1,np.abs(mix).max()/.9)*32767).astype('<i2')
with wave.open('mix30.wav','wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(m.tobytes()); print('ok', os.path.exists(nar))
