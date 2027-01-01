# python3 promo/us/sound.py <song.wav, 48 kHz stereo> <out.wav>   The song is not in this repository: bring your own licensed copy.
import sys,re,os,numpy as np,scipy.signal as sg
from scipy.io import wavfile
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','sound.py')).read()
exec(src[:src.index('\ndef k(t')].split('\nkicks')[0].replace('cache=True',''))   # the instruments and effects of the first film
_,S=wavfile.read(sys.argv[1]);S=S.astype(float)/32768
BT=60/143;O=.056;at=lambda k:O+k*BT
# song beats used, in order. Joins fall where the backing repeats, so the groove never breaks.
CUT=[(96,156),(316,332),(420,449)]
DUR=43.5;N=int(SR*DUR);y=np.zeros((N+SR,2));XF=int(.012*SR);LEAD=.012   # join a hair before the beat
def align(a,b):   # small lag that best lines up two spots of the song
    n=int(1.2*SR);i,j=int(at(a)*SR)-n//2,int(at(b)*SR)-n//2;w=int(.03*SR);lo=sg.butter(4,200,'low',fs=SR,output='sos')
    A=sg.sosfilt(lo,S[i:i+n].mean(1));B=sg.sosfilt(lo,S[j-w:j+n+w].mean(1));c=sg.correlate(B,A,'valid');nn=np.sqrt(np.convolve(B**2,np.ones(n),'valid')*(A**2).sum());q=c/nn;k=int(q.argmax());return (k-w),q[k]
pos=0;off=0
for n,(a,b) in enumerate(CUT):
    if n: l,q=align(CUT[n-1][1],a);off=l if q>.6 else 0;print('join %d>%d lag %.1f ms match %.2f'%(CUT[n-1][1],a,l/48,q))
    i=int((at(a)-(LEAD if n else 0))*SR)+off;e=int((at(b)-LEAD)*SR)+XF+(off);x=S[i:e].copy();st=int((pos*BT-(LEAD if n else 0))*SR)
    r=np.sin(np.linspace(0,np.pi/2,XF))[:,None]
    if n:x[:XF]*=r
    if n<len(CUT)-1:x[-XF:]*=r[::-1]
    m=min(len(x),len(y)-st);y[st:st+m]+=x[:m];pos+=b-a
y=y[:N];y[:int(.02*SR)]*=np.linspace(0,1,int(.02*SR))[:,None]
B_=lambda b:b*BT
# ring out after the last hit
i=int(B_(101.6)*SR);y[i:]*=(np.cos(np.linspace(0,np.pi/2,N-i))**1.6)[:,None]
song=y
# quiet design sounds that sit in the gaps of the song
fx=np.zeros((N,2))
def put_(t,x,g,pan=0):
    i=int(t*SR);x=np.asarray(x)
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.1
    a=max(0,-i);i=max(0,i);m=min(len(x)-a,N-i)
    if m>0:fx[i:i+m]+=x[a:a+m]*g
def buzz(d=.16,f=140):t=T(d);return fade(np.sign(np.sin(TAU*f*t))*.35+np.sign(np.sin(TAU*f*1.34*t))*.2,.01)
def ding():t=T(.5);return fade((np.sin(TAU*880*t)+.6*np.sin(TAU*1108*t)+.4*np.sin(TAU*1318*t))*np.exp(-t/.12)*.5,.02)
put_(.12,ding(),.35);put_(.95,buzz(.1),.3);put_(1.25,buzz(.16,110),.35);put_(B_(4)-.42,riser(.42,500,11000),.5)
for p in(4,12,36,44,76,84):
    t=B_(p);put_(t-.06,whoosh(.4,.3,300,7000,-.6,.6),.5);put_(t+2.43-.16,whoosh(.3,.6,500,6500,.5,-.2),.4)
    put_(t+2.66,buzz(.07,170),.22,-.3);put_(t+3.03,[ding(),buzz(.13,120)][p%8==4 and p!=84],.3,.3)
for i,p in enumerate((20,24,28,32)):put_(B_(p)-.08,whoosh(.34,.35,400,7000,(-1)**i*.7,-(-1)**i*.5),.5)
for i in range(3):put_(B_(21+i*.75)+.02,coin(),.3,.4);put_(B_(21+i*.75),pop(260+40*i,760),.4,.4)
for i in range(5):put_(B_(25)+i*.12,tick(1500+220*i,.02),.3,-.4+.2*i)
put_(B_(26.5),coin(),.3)
for i in range(4):put_(B_(29)+i*.12,key_(),.5,.2)
put_(B_(30.5),pop(500,1700,.12),.4);put_(B_(33),click(),.5,-.4);put_(B_(34.4),block(220),.6)
for i in range(16):put_(B_(36)+.25+i*.048,key_(),.38,.1)
for i in range(4):put_(B_(44+i),click(),.45,-.3)
for i in range(46):u=(i/46)**.8;put_(B_(52)+.03+u*1.58,tick(1100+2300*u,.014),.14+.12*u,(-1)**i*(.2+.5*u))
put_(B_(54),riser(.82,400,12000),.35);put_(B_(56),coin(),.45);put_(B_(56),whoosh(.8,.06,7000,500,-.2,.5),.4)
t0=28.0
for i in range(34):   # the bottle slows down: ticks spread out
    u=i/33;tt=t0+.25+3.0*(1-(1-u)**.42);put_(tt,tick(2300-500*u,.018),.26,np.sin(i*1.1)*.6)
put_(B_(76)-.5,riser(.5,400,12000),.55);put_(B_(92)-.1,whoosh(.4,.4,300,6000,-.5,.5),.45)
for i in range(18):put_(B_(96)+.1+i*.035,tick(1900+300*((i*7)%9),.018),.22,((i*5)%9)/4.5-1)
put_(B_(100)-.6,riser(.6,400,12000),.4);put_(B_(100),impact(40,1.3),.35)
fx=sg.sosfilt(sg.butter(2,180,'high',fs=SR,output='sos'),fx,axis=0)
def loud(x):
    z=sg.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0);z=sg.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],z,axis=0)
    w=int(.4*SR);c=np.cumsum(np.vstack([[0,0],z**2]),0);q=((c[w::4800]-c[:-w:4800][:len(c[w::4800])])/w).sum(1);L=-.691+10*np.log10(q+1e-12);q=q[L>-70];r=-.691+10*np.log10(q.mean())-10;return -.691+10*np.log10(q[-.691+10*np.log10(q)>r].mean())
song*=10**((-14.3-loud(song))/20);print('fx peak %.2f song peak %.2f'%(abs(fx).max(),abs(song).max()))
mix=song+fx*.26
from scipy.ndimage import minimum_filter1d
def limit(x,ceil):
    pk=np.abs(sg.resample_poly(x,4,1,axis=0)).max(1);pk=pk[:len(pk)//4*4].reshape(-1,4).max(1)[:len(x)];w=int(.004*SR);m=minimum_filter1d(np.minimum(1,ceil/np.maximum(pk,1e-9)),2*w+1);h=np.hanning(w);return x*np.minimum(np.convolve(m,h/h.sum(),'same'),1)[:,None]
g=1.
for _ in range(4):z=limit(mix*g,10**(-1.5/20));g*=10**((-14-loud(z))/20)
z=limit(mix*g,10**(-1.5/20));print('loudness %.1f, true peak %.2f'%(loud(z),20*np.log10(np.abs(sg.resample_poly(z,4,1,axis=0)).max())),'length %.2f'%(len(z)/SR))
wavfile.write(sys.argv[2],SR,np.round(np.clip(z,-1,1)*32767).astype(np.int16));wavfile.write(sys.argv[2].replace('.wav','-song.wav'),SR,np.round(np.clip(song*.8,-1,1)*32767).astype(np.int16))
