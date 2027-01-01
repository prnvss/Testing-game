"""Original score and sound design for film.html, synthesised from nothing (no samples).
   python3 promo/sound.py out.wav      needs numpy, scipy, numba"""
import sys, numpy as np, scipy.signal as sg, scipy.io.wavfile as wavfile
from numba import njit
SR=48000; DUR=41.0; N=int(SR*DUR); rng=np.random.default_rng(11); TAU=2*np.pi
def T(d): return np.arange(int(d*SR))/SR
def mid(n): return 440*2**((n-69)/12)
def bus(): return np.zeros((N,2))
B={k:bus() for k in('kick','bass','snare','hats','chord','lead','pad','fx','ui','imp')}
# film.html splices six site shots into the cut. Cues keep the clock of the scenes around them; X moves them to film time.
CUTS=[(18,1),(19,1),(20,1),(21.3,1),(24.5,1.5),(25.25,1.5),(26,2)];FILM=False
def X(t): return t+sum(n for a,n in CUTS if t>=a-1e-6)
def put(b,t,x,g=1.0,pan=0.0):
    """equal-power pan; x mono or stereo"""
    i=int(round((t if FILM else X(t))*SR)); x=np.asarray(x)
    if x.ndim==1: a=(pan+1)*np.pi/4; x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.414*.75
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n>0: B[b][i:i+n]+=x[:n]*g
@njit(cache=True)
def svf(x,fc,q,mode):
    """state-variable filter whose cutoff can move every sample. 0 low, 1 band, 2 high"""
    o=np.empty_like(x);a=b=0.0
    for i in range(len(x)):
        g=np.tan(np.pi*min(fc[i],21000.)/48000.);k=1/q;h=1/(1+g*(g+k))
        v1=h*(a+g*(x[i]-b));v2=b+g*v1;a=2*v1-a;b=2*v2-b
        o[i]=v2 if mode==0 else v1*k if mode==1 else x[i]-k*v1-v2
    return o
def F(x,fc,q=.7,m=0):
    fc=np.broadcast_to(np.asarray(fc,float),x.shape[:1]).copy()
    return svf(np.ascontiguousarray(x),fc,q,m) if x.ndim==1 else np.stack([svf(np.ascontiguousarray(x[:,c]),fc,q,m) for c in(0,1)],1)
def bl(f,d,shape='saw',ph=None):
    """band-limited oscillator: polyBLEP. f may be an array"""
    n=int(d*SR); f=np.broadcast_to(f,(n,)); dt=f/SR; p=(np.cumsum(dt)+(rng.random() if ph is None else ph))%1
    def bp(p):
        o=np.zeros(n); a=p<dt; x=p[a]/dt[a]; o[a]=x+x-x*x-1; a=p>1-dt; x=(p[a]-1)/dt[a]; o[a]=x*x+x+x+1; return o
    s=2*p-1-bp(p)
    if shape=='sq': q=(p+.5)%1; s=s-(2*q-1-bp(q))
    return s
def env(d,a,dec,c=1.0):
    t=T(d); e=np.exp(-np.maximum(0,t-a)/dec); return e*np.minimum(1,t/max(a,1e-4))**c
def fade(x,o=.005):
    n=min(len(x),int(o*SR)); w=np.ones(len(x)); w[-n:]=.5+.5*np.cos(np.linspace(0,np.pi,n)); return x*(w if x.ndim==1 else w[:,None])
noise=lambda d:rng.standard_normal(int(d*SR))
def sat(x,g): return np.tanh(x*g)/np.tanh(g)
def up(f,x,k=4):   # shape at 4x so the harmonics do not fold back
    return sg.resample_poly(f(sg.resample_poly(x,k,1,axis=0)),1,k,axis=0)

# ---------------- instruments ----------------
def kick():
    t=T(.36); f=47+145*np.exp(-t/.018)+420*np.exp(-t/.0028); x=np.sin(TAU*np.cumsum(f)/SR)*np.exp(-t/.13)*np.minimum(1,t/.0006)
    x=up(lambda v:np.tanh(1.9*v),x); c=F(noise(.36),5200,.8,1)*np.exp(-t/.0035)*.28; return fade(x*.95+c,.04)
def clap():
    d=.34;t=T(d);e=sum(np.where(t>=o,np.exp(-np.maximum(0,t-o)/.006),0) for o in(0,.011,.021))*.5+np.where(t>.03,np.exp(-(t-.03)/.075),0)
    L=[F(F(noise(d),1500,.9,1)*1.5+F(noise(d),4200,.5,2)*.35,500,.7,2)*e for _ in(0,1)]
    body=np.sin(TAU*np.cumsum(185+70*np.exp(-t/.012))/SR)*np.exp(-t/.055)*.55
    m=(L[0]+L[1])*.5; return fade(np.stack([m*.7+L[0]*.4+body,m*.7+L[1]*.4+body],1),.05)*.75
def hat(d=.05,o=False):
    L=.3 if o else .09;t=T(L);m=sum(np.sign(np.sin(TAU*f*t+i)) for i,f in enumerate((3277,4283,5411,6389,7793,8921)))/6
    return fade(F(F(m*.55+noise(L)*.5,8200,.9,2),14500)*np.exp(-t/(.11 if o else d*.4))*np.minimum(1,t/.0006),.02)
def shaker(): t=T(.1); return fade(F(noise(.1),7000,1.2,1)*np.minimum(1,t/.018)*np.exp(-t/.022),.02)
def rim(): t=T(.09); return fade((np.sin(TAU*1710*t)*.6+np.sin(TAU*820*t)*.5)*np.exp(-t/.011)+F(noise(.09),3500,1,1)*np.exp(-t/.004)*.5)
def bassn(n,d,cut=900,acc=1.0,gl=None):
    f=mid(n)*np.ones(int((d+.06)*SR))
    if gl: t=T(d+.06); f=mid(n)*2**((gl*np.exp(-t/.03))/12)
    t=T(d+.06);g=np.minimum(1,t/.003)*np.where(t<d,1,np.exp(-(t-d)/.014))
    o=(bl(f,d+.06,'saw',0)[:len(t)]*.5+bl(f*1.003,d+.06,'sq',.3)[:len(t)]*.32)
    o=F(o,110+cut*acc*np.exp(-t/.085),1.5)
    o=up(lambda v:np.tanh(2.2*v),o)*.5; sub=np.sin(TAU*np.cumsum(f)/SR)*.72
    return fade((F(o,120,.7,2)*.8+sub)*g*(.62+.38*np.exp(-t/.2)))
def stab(ns,d=.2,cut=3200,q=.9,wide=1.0,a=.002):
    L=d+.35;t=T(L);o=np.zeros((len(t),2))
    for n in ns:
        for j,dt in enumerate((-.13,-.06,0,.07,.14)):
            w=bl(mid(n+dt),L)*.2;p=(j-2)/2*wide;o[:,0]+=w*np.sqrt((1-p)/2)*1.4;o[:,1]+=w*np.sqrt((1+p)/2)*1.4
    fc=260+cut*np.exp(-t/(d*.6));o=F(F(o,fc,q),170,.7,2)
    return fade(o*(np.minimum(1,t/a)*np.where(t<d,1,np.exp(-(t-d)/.06)))[:,None]/len(ns)**.6,.05)
def epiano(n,d=.9,v=1.):   # two-operator FM: glassy bell on a round body
    t=T(d);f=mid(n);b=np.sin(TAU*f*t+1.5*v*np.exp(-t/.16)*np.sin(TAU*f*t))*np.exp(-t/.34)
    k=np.sin(TAU*f*t+.9*v*np.exp(-t/.05)*np.sin(TAU*f*7.01*t))*np.exp(-t/.13);return fade((b*.7+k*.35)*np.minimum(1,t/.0015)*v,.06)
def pluck(n,d=.3,br=1.):
    t=T(d);w=bl(mid(n),d,'sq')*.45+bl(mid(n)*1.005,d)*.5;return fade(F(w,300+6500*br*np.exp(-t/.045),1.6)*np.exp(-t/.11)*np.minimum(1,t/.001)*.6,.05)
def padc(ns,d,c0,c1,a=.3,r=.4):
    t=T(d);o=np.zeros((len(t),2))
    for n in ns:
        for s in(0,1):
            for dt in(-.11,.0,.09): o[:,s]+=bl(mid(n+dt+.03*s+.03*np.sin(TAU*.4*t+s*2+n)),d)*.15
    fc=c0*(c1/c0)**(t/d);o=F(F(o,fc,.8),160,.7,2);return o*(np.minimum(1,t/a)*np.minimum(1,(d-t)/r))[:,None]/len(ns)**.5
def vox(n,d,f1,f2,g=0):   # sung "ah/oh" chop: saw through three moving vowel resonances
    t=T(d);f=mid(n)*2**((-1.5*np.exp(-t/.035)+.18*np.sin(TAU*5.6*t)*np.minimum(1,t/.25))/12)
    s=bl(f,d)+.06*noise(d);o=sum(F(s,a+(b-a)*np.minimum(1,t/.12),9,1)*w for a,b,w in zip(f1,f2,(1,.62,.25)))
    return fade(o*np.minimum(1,t/.012)*np.exp(-t/(d*.55))*1.7,.04)
AH=(790,1180,2750);OH=(460,820,2650);EE=(330,2150,2900)

# ---------------- sound effects ----------------
def whoosh(d,pk=.6,lo=250,hi=5200,p0=-.8,p1=.8):
    t=T(d);x=t/d;e=np.where(x<pk,(x/pk)**2.4,((1-x)/(1-pk))**1.7);o=F(noise(d),lo*(hi/lo)**e,1.1,1)+.35*F(noise(d),lo*.6,.8)*1
    a=(p0+(p1-p0)*x+1)*np.pi/4;return np.stack([o*np.cos(a),F(o,9000)*np.sin(a)],1)*e[:,None]
def riser(d,lo=300,hi=9000,tone=None):
    t=T(d);x=t/d;o=np.stack([F(noise(d),lo*(hi/lo)**x,2.2,1) for _ in(0,1)],1)*.8
    if tone: o+=(bl(mid(tone)*2**(x**2*1.0),d)*.12*x)[:,None]
    return fade(o*(x**2.2)[:,None],.008)
def impact(f=40,d=1.6):
    t=T(d);b=np.sin(TAU*np.cumsum(f+70*np.exp(-t/.05))/SR)*np.exp(-t/(d*.24));n=np.stack([F(noise(d),2600*np.exp(-t/.13)+140,.7) for _ in(0,1)],1)*np.exp(-t/.16)[:,None]
    return fade(b[:,None]*.9+n*.75,.3)
def tick(f=2600,d=.03,g=1): t=T(d+.02);return fade((np.sin(TAU*f*t)*np.exp(-t/(d*.25))+F(noise(d+.02),f*1.8,1.4,1)*np.exp(-t/.0016)*.5)*g)
def click(): a=tick(1900,.02);o=np.zeros(int(.1*SR));o[:len(a)]+=a*.9;b=tick(2700,.014);i=int(.062*SR);n=min(len(b),len(o)-i);o[i:i+n]+=b[:n]*.55;t=T(.1);return o+np.sin(TAU*190*t)*np.exp(-t/.012)*.5
def pop(f0=320,f1=980,d=.07): t=T(d+.04);return fade(np.sin(TAU*np.cumsum(f1-(f1-f0)*np.exp(-t/.014))/SR)*np.exp(-t/(d*.4))*np.minimum(1,t/.002),.02)
def key_(): t=T(.05);return fade(F(noise(.05),2300*(1+.3*rng.random()),1.3,1)*np.exp(-t/.0035)+np.sin(TAU*240*t)*np.exp(-t/.008)*.4)
def coin(): t=T(.7);return fade(sum(np.sin(TAU*f*t)*np.exp(-np.maximum(0,t-o)/.16)*(t>=o)*.3 for f,o in((1318.5,0),(1975.5,.065),(2637,.065))),.1)
def block(f): t=T(.22);return fade(sum(np.sin(TAU*f*r*t)*np.exp(-t/q)*a for r,q,a in((1,.045,.8),(2.71,.02,.45),(5.1,.009,.3)))+F(noise(.22),1200,.8)*np.exp(-t/.006)*.7)

# ---------------- score: 120 bpm, F minor ----------------
K,C,Hc,Ho,Sh,Rm=kick(),clap(),hat(),hat(o=True),shaker(),rim()
CH=[[53,60,63,67,68],[49,56,60,63,65],[56,60,63,67,70],[51,58,61,65,68]]       # Fm9, Dbmaj9, Abmaj9, Eb11
RT=[29,25,32,27]
ch=lambda t:int(((t-3)//2))%4
kicks=[]
def k(t,g=1): kicks.append(t if FILM else X(t));put('kick',t,K,g)
SW=.012                                                              # a little swing on the off-sixteenths
def groove(a,b,hats=1,clapg=1,bass=1,chords=1):   # a and b are film time
    global FILM;FILM=True
    for s in range(int(round(a*8)),int(round(b*8))):
        t=s/8+(SW if s%2 else 0);st=s%16
        if st in(0,4,8,12) or st==7 and s%32>15 or st==14 and s%32>15: k(s/8,1 if st%4==0 else .78)
        if clapg and st in(4,12): put('snare',s/8,C,clapg)
        if hats:
            if st%4==2: put('hats',t,Ho,.34*hats,.12)
            else: put('hats',t,Hc,(.34 if st%2==0 else .2)*hats*(1+.15*rng.standard_normal()),-.18 if s%2 else .22)
            put('hats',t,Sh,(.2 if st%2 else .1)*hats,-.45)
            if st in(3,11,14): put('hats',t,Rm,.16*hats,.5)
        if bass:
            r=RT[ch(s/8)];m={2:(0,.11,1),3:(12,.06,.7),6:(0,.16,1.1),8:(0,.05,.5),10:(7,.1,.9),11:(12,.07,1.1),14:(0,.11,1),15:(10,.07,.8)}.get(st)
            if m: put('bass',t,bassn(r+m[0]+(12 if r<27 else 0),m[1],800+500*bass,m[2],-5 if st==6 else None),.9*bass)
        if chords and st in(0,3,6,10,13): put('chord',t,stab(CH[ch(s/8)],.13 if st!=6 else .22,2400+1900*(st in(0,6)),.95),.62*chords*(1 if st in(0,6) else .72))
    FILM=False
# 0.0 letters flicker on, 0.8 they lock
for i in range(19): put('ui',.08+i*.021,pluck([77,80,84,87,89,92][(i*5)%6]-(12 if i%3==0 else 0),.16,.6),.2+.1*(i%2),(-1)**i*.7)
for i in range(18): put('ui',.3+i*.026,tick(2000+300*((i*7)%9),.018),.16,((i*5)%9)/4.5-1)
put('fx',.1,riser(.66,500,9000),.34);put('imp',.78,impact(44,1.0),.5);put('chord',.78,stab([53,60,65,68,72],.3,3600),.62)
for i,n in enumerate((84,87,91,96)): put('lead',.78+i*.0625,epiano(n,.8,.7),.2,(-.5,.4,-.2,.6)[i])
# 1.5 wall of sites: wide chords, one chime for each site that lights up
put('fx',1.12,whoosh(.62,.7,200,4000,0,0),.6);put('imp',1.52,impact(38,1.5),.55)
put('pad',1.5,padc([41,53,60,63,67,72],1.75,500,5200,.06,.14),.8)
for s in range(13): put('lead',1.625+s*.125,epiano([72,79,75,84,80,87,79,91,84,87,92,96,99][s],.6,.55+.03*s),.25,((s*5)%7)/3.5-1)
for b in(1.5,2,2.5): put('kick',b,F(K,420),.62)
for s in range(14): put('hats',1.5+s*.125,F(Hc,4500+450*s,.7),.2,(-1)**s*.3)
put('fx',2.6,riser(.62,400,8000,53),.3);put('fx',2.98,whoosh(.68,.45,220,7500,-1,1),1.0)
# 3.25-7 title lines and dock: bass and drums walk in
put('imp',3.27,impact(41,.8),.35);put('chord',3.5,stab(CH[0],.16,1500),.4);k(3.5,.8)
put('lead',3.95,epiano(72,.7),.3,-.2);put('lead',3.95,epiano(79,.7),.28,.2);put('chord',3.75,stab(CH[0],.1,2200),.4)
groove(4,7,.75,.8,.9,.55)
for t,n in((4.5,77),(5.0,80),(5.125,84)): put('lead',t,epiano(n,.7),.32,.15)
put('fx',5.36,whoosh(.5,.5,300,4200,.6,-.3),.4)
for i in range(5): put('ui',5.93+i*.118,pop(300+60*i,760+150*i,.06),.34,-.7+i*.17)
put('ui',6.42,pop(420,1400,.1),.45);put('fx',6.35,riser(.72,250,11000,65),.42);put('fx',6.66,whoosh(.56,.72,160,7000,0,0),.85)
# 7 beat drops out, letters fall as notes; each diary row brings in its own instrument
put('imp',7.0,impact(36,1.1),.55);put('chord',7.0,stab(CH[2],.34,4200),.55)
for i in range(13): put('lead',7.3+i*.024,pluck([96,92,89,87,84,82,80,77,75,72,70,68,65][i],.14,.5),.25,-.8+i*.13)
for i in range(13): put('ui',7.56+i*.02,block(430+45*((i*5)%7)),.16,-.8+i*.13)
for t in(7.75,8.0,8.25,8.5,8.75,9,9.25,9.5): k(t,.96)
for s in range(62,78):
    t=s/8+(SW if s%2 else 0);put('hats',t,Hc,.34 if s%2==0 else .2,.2);put('hats',t,Sh,.16,-.4)
    if s%4==2: put('hats',t,Ho,.3,.12)
for t in(8.0,8.5,9,9.5): put('snare',t,C,.85)
for s in range(66,78):
    st=(s-66)%8
    if st not in(1,4): put('bass',s/8+(SW if s%2 else 0),bassn([32,32,44,32,39,42,44,39][st]-(0 if s<72 else 5),.1,1300,1),.9)
for t in(8.75,8.94,9.125,9.375,9.5,9.625): put('chord',t,stab(CH[3 if t>9 else 2],.12,4200),.58)
for i,n in enumerate((84,87,91,92,91,87)): put('lead',9.25+i*.0625,pluck(n,.24,1.1),.38,(-1)**i*.45)
for a,sc in((7.76,(1500,40)),(8.29,(1900,40)),(8.79,(2300,50)),(9.29,(2700,50))):
    for j in range(8): put('ui',a+j*.052,tick(sc[0]+sc[1]*j*2,.02),.15,-.7+j*.2)
# 9.75 store: half-time, filtered, leaves room for the shutter and the price tags
put('imp',9.74,impact(39,.8),.4);put('pad',9.75,padc([49,56,60,63,68],1.9,420,2600,.05,.25),.72);k(9.75,.9);k(10.5);put('snare',10.25,C,.5);put('snare',11.0,C,.7);k(10.875,.7);k(11.25,.8)
for t,n in((9.75,25),(10.0,25),(10.375,37),(10.5,25),(10.875,32),(11.0,37),(11.25,27)): put('bass',t,bassn(n+12 if n<27 else n,.13,700,1),.85)
for s in range(78,92): put('hats',s/8+(SW if s%2 else 0),Hc,.2 if s%2 else .1,.25)
put('ui',10.43,pop(260,700),.4);put('fx',10.58,whoosh(.42,.4,500,6000,-.3,.3),.5)
for i in range(5): put('ui',10.7+i*.085,tick(3100+160*i,.03),.24,-.4+i*.2)
put('ui',10.95,coin(),.3,.2);put('fx',11.05,whoosh(.6,.72,180,6000,0,0),.85);put('imp',11.5,impact(42,.7),.45)
# 11.5 laptop, tablet, phone: the groove builds under typing and snapping
groove(11.5,14,.9,.95,1,.7)
put('ui',11.84,click(),.4)
for a,n in((11.9,4),(12.75,5),(13.3,8),(13.62,7)):
    for j in range(n): put('ui',a+j*.22/n,key_(),.42,-.15+.07*j)
for i,t in enumerate((12.125,12.25,12.375,12.5)): put('ui',t,pluck((77,72,84,80)[i],.13,.9),.33,(-.3,.3,-.3,.3)[i])
for i,t in enumerate((12.75,13.25,13.5,13.75,14.0,14.25)): put('lead',t,vox((65,68,72,75,77,80)[i],.34,OH if i%2 else AH,AH),.34,(-.25,.25)[i%2]);put('lead',t,epiano((77,80,84,87,89,92)[i],.6),.24)
put('fx',13.12,whoosh(.5,.55,260,4200,.3,-.3),.45);put('fx',13.98,whoosh(.5,.55,300,5200,-.3,.3),.5)
# 14-17 breathe, flick through phones, then through the shop door
put('imp',14.0,impact(36,1.6),.5);put('pad',14.0,padc([44,56,60,63,67,70],3.0,520,1500,.05,.3),.95);put('pad',15.0,padc([72,75,79,84],2.0,700,7000,.9,.06),.5)
for i,t in enumerate((14.5,14.68,14.86,15.04,15.2)): put('fx',t-.05,whoosh(.2,.45,700,6500,-.4+.2*i,.2*i),.42);put('ui',t+.05,pop(300+40*i,700+110*i,.05),.34,-.3+.15*i);put('lead',t+.04,epiano((79,82,84,87,91)[i],.9,.7),.26,-.4+.2*i)
put('fx',15.3,whoosh(.72,.68,130,5200,0,0),.85);put('imp',15.84,impact(33,1.5),.55)
for i,t in enumerate((16.0,16.25,16.5,16.625,16.75,16.8125,16.875,16.9375)): put('snare',t,F(C,1200+1100*i,.7),.3+.06*i)
put('fx',15.9,riser(1.08,220,12000,53),.52)
# 17 drop: one verb a second, each with its own gesture
put('imp',17.0,impact(40,1.3),.7);groove(17,21,1,1,1.05,1);groove(21,25.5,1.1,1,1.05,1.05);FILM=True
for s in range(17*8,204):                                            # hook
    st=s%32;h={0:77,3:80,6:84,10:82,12:80,15:77,16:75,19:77,22:80,26:84,28:87,30:84}.get(st)
    if h: put('lead',s/8+(SW if s%2 else 0),pluck(h,.26,1),.34 if s<168 else .3,.25 if s%2 else -.25);s>=168 and put('lead',s/8+(SW if s%2 else 0),epiano(h+12,.4,.7),.2,-.4)
FILM=False
for t,n,v in((17,65,AH),(17.375,68,OH),(18.5,72,AH),(19,63,AH),(19.375,65,OH),(20.5,70,EE)): put('lead',t,vox(n,.3,OH,v),.36)
for i in range(7): put('ui',17.14+i*.045,pop(260+35*i,620+70*i,.04),.28,(-.7,.3,-.5,.6,0,.4,.7)[i])
put('fx',17.3,whoosh(.28,.7,500,3800,.7,.1),.42);put('ui',17.55,click(),.62,.1);put('ui',17.56,coin()[:int(.25*SR)],.16)
for i in range(7): put('ui',18.02+i*.107,tick(1100+330*((i*3)%7),.045),.34,(-1)**i*.45);put('ui',18.02+i*.107,pluck(72+[0,3,7,10,12,15,19][i],.1,.8),.26,(-1)**i*-.45)
put('fx',18.74,whoosh(.25,.3,900,9000,-.2,.2),.4)
for i in range(26): u=(i/25)**1.7;put('ui',19.02+u*.68,tick(1500-240*u,.016),.32*(1-.5*u),.3)
put('ui',19.72,block(520),.34)
for j in range(11): put('ui',20.04+j*.03,key_(),.36,-.5+.1*j)
t=T(.9);x=t/.9;gl=np.sin(TAU*np.cumsum(420+260*np.sin(TAU*(x*.95-.2))+900*x**4)/SR)*np.sin(np.pi*x)**.7;put('ui',20.38,fade(gl+.25*F(noise(.9),2200,3,1)*x),.17,.0);put('fx',20.78,whoosh(.55,.75,260,8200,-.5,1),.7)
# 21.5 the joke: everything stops, letters clatter down, silence, undo
for i in range(3): put('ui',21.64+i*.045,F(noise(.03),3000,1,1)*env(.03,.0005,.004),.55,(-.4,.3,0)[i])
land=[21.78+((i*5)%9)*.028+.33 for i in range(9)]
for i,t0 in enumerate(land): put('ui',t0,block(190+37*((i*4)%9)),.62,-.6+i*.15);put('ui',t0+.16,block(260+50*((i*4)%9)),.16,-.6+i*.15);put('ui',t0+.23,block(420+50*((i*2)%9)),.04,-.6+i*.15)
put('imp',22.11,F(impact(58,.26),300),.3)
put('ui',22.76,click(),.95)
rv=impact(60,.5)[::-1]*.5;put('fx',22.9-.02,whoosh(.3,.86,300,9000,.5,-.5),1.0);put('fx',23.1-len(rv)/SR,rv,.55)
for i in range(9): put('ui',22.9+i*.022,pluck(60+[0,3,7,8,12,15,19,20,24][i],.1,.7),.28,.7-i*.16)
put('chord',23.1,stab(CH[1],.28,4600),.75);put('imp',23.1,impact(44,.6),.4);put('fx',23.16,riser(.34,800,11000),.4)
# 23.5 back in for the last run
put('imp',23.5,impact(40,1.0),.55);groove(27.5,32.25,1,1,1.05,1);FILM=True
for s in range(220,258):
    h={0:84,3:87,6:91,8:89,10:87,12:84}.get((s-220)%16)
    if h: put('lead',s/8+(SW if s%2 else 0),pluck(h,.26,1.1),.34,.25 if s%2 else -.25)
# the site shots, in film time: each opens on an air push and has the sound of what you see
for t in(18,20,22,24.3,28.5,30.75): put('fx',t-.1,whoosh(.34,.42,300,5600,-.3,.3),.62);put('imp',t,impact(50,.45),.3);put('chord',t,stab(CH[ch(t)],.2,4200),.4)
def sweep(f0,f1,d,g=1): t=T(d);x=t/d;f=f0*(f1/f0)**(x*x*(3-2*x));p=TAU*np.cumsum(f)/SR;return fade((np.sin(p)+.35*np.sin(2*p)+.12*np.sin(3*p))*np.sin(np.pi*x)**.6*g*.5,.02)   # the sound of something stretching
put('ui',18.0,click(),.5,-.7);put('ui',18.02,sweep(220,700,.26),.34,-.2);put('ui',18.25,tick(2400,.03),.4,.5);put('ui',18.36,click(),.6,-.4);put('fx',18.37,whoosh(.34,.6,400,3200,-.7,.3),.4);put('ui',18.66,block(230),.75);put('imp',18.66,impact(60,.3),.35);put('ui',18.7,pop(300,900,.09),.4)
put('ui',19.9,pop(200,700,.1),.4,.2)
for i in range(3): put('ui',20.02+i*.05,pop(150+60*i,520+150*i,.13),.5,(-.4,.4,0)[i])
put('fx',20.05,whoosh(.45,.7,160,5200,0,0),.75)
put('ui',22.0,sweep(900,260,.3),.26,.5);put('ui',24.3,sweep(300,980,.3),.28);put('ui',24.58,tick(3000,.05),.4)
put('ui',28.52,sweep(360,1050,.32),.42);put('ui',28.84,pop(420,1300,.08),.55);put('fx',28.84,whoosh(.3,.4,500,5200,0,0),.55)
put('ui',30.58,pop(180,620,.14),.7);put('ui',30.78,sweep(300,820,.3),.34,.2);put('ui',31.08,pop(500,1100,.06),.4,.35)
for i,t in enumerate((20.34,20.5,20.66,20.82)): put('ui',t,click(),.55,-.35);put('lead',t,vox((65,68,72,77)[i],.24,(OH,AH,EE,AH)[i],AH),.32,.2);put('ui',t,pluck((77,80,84,89)[i],.18,1),.3,.3)
for i in range(30): u=i/29;put('ui',22.26+.7*(u+.045*np.sin(4*np.pi*u)),tick(1700-420*np.sin(np.pi*u),.014),.26,.35)
put('fx',22.2,whoosh(.45,.5,300,3600,0,0),.38);put('fx',22.55,whoosh(.45,.5,350,4600,0,0),.42)
for i in range(9): put('lead',24.42+i*.085,epiano([72,75,79,80,84,87,91,92,96][i],.7,.7),.22,-.7+i*.17)
put('fx',24.45,whoosh(.8,.5,260,3400,-.8,.8),.5)
for i,t in enumerate((29.22,29.34,29.46,29.58)): put('ui',t,key_(),.6,-.1);put('ui',t,pluck((72,75,79,84)[i],.14,.8),.22,(-1)**i*.3)
put('ui',29.66,pop(500,1700,.12),.5);put('ui',29.66,coin(),.28)
put('fx',30.8,whoosh(.48,.6,300,5600,-.3,.6),.6);put('fx',30.95,whoosh(.3,.8,600,4200,-.6,.5),.34)
for i,t in enumerate((31.25,31.55,31.85)):
    if i: put('fx',t-.3,whoosh(.32,.8,600,4200,-.6,.5),.34)
    put('ui',t,pop(210+40*i,640+90*i,.1),.75,.3);put('ui',t+.012,coin(),.42,.35);put('ui',t+.21,pop(260,480,.05),.25,.3);put('imp',t,impact(62,.25),.3)
FILM=False
# 100,000+: the count climbs for two beats and lands on 34
FILM=True
put('chord',33,stab(CH[ch(33)],.3,2600),.5);put('imp',33,impact(50,.5),.35);put('fx',33.0,riser(.98,300,12000,65),.5);put('pad',33,padc([53,60,65,68,72],1.0,400,4200,.1,.05),.5)
for i in range(44): u=(i/44)**.8;put('ui',33.02+u*.94,tick(1100+2300*u,.014),.2+.16*u,(-1)**i*(.2+.5*u))
for i in range(16): put('lead',33+i*.0625,pluck([65,68,72,75,77,80,84,87,89,92][min(9,i*10//16)],.14,.7+.02*i),.16+.012*i,(-1)**i*.45)
for i in range(6): put('snare',33.625+i*.0625,F(C,1600+1200*i),.16+.06*i)
put('imp',34,impact(38,1.3),.85);put('fx',34,whoosh(.8,.06,7000,500,-.2,.5),.5);put('chord',34,stab([53,60,65,68,72,77],.4,5200),.75);put('ui',34.0,coin(),.5);put('ui',34.06,pop(420,1400,.1),.35,.4)
for i,n in enumerate((84,89,92,96,101)): put('lead',34+i*.0625,epiano(n,1.,.8),.3,-.6+i*.3)
FILM=False
t=T(.62);put('ui',23.5,fade(np.sin(TAU*np.cumsum(700+700*np.sin(np.pi*t/.62)+40*np.sin(TAU*9*t))/SR)*np.sin(np.pi*t/.62)),.12,0);put('ui',24.06,pop(600,1900,.12),.42)
for i in range(3): put('ui',24.54+i*.17,coin(),.44-.05*i,(-.4,.4,0)[i]);put('ui',24.52+i*.17,pop(220,520),.3)
t=T(.42);put('fx',25.25,fade(np.sin(TAU*np.cumsum(260-130*t/.42)/SR)*.5*np.sin(np.pi*t/.42)),.45);put('fx',25.36,riser(.3,300,5000),.35);k(25.25);k(25.5,.8)
for i in range(6): put('snare',25.26+i*.0625,F(C,1800+900*i),.24+.05*i)
put('fx',25.58,whoosh(.52,.25,260,11000,0,0),1.25);put('imp',25.64,impact(46,.7),.75);put('fx',25.64,fade(bl(110*2**(3*T(.4)/.4),.4)*np.exp(-T(.4)/.16)),.16)
# 26 offer and roll call, full band
put('chord',26,stab(CH[0],.3,3600),.7);put('imp',26.0,impact(40,.8),.4);groove(33,34,1,0,.35,.35);groove(34,37.75,1,1,1.05,1)
for i in range(6): put('lead',26.56+i*.0625,epiano((84,87,91,94,96,99)[i],.8,.8),.3,-.5+i*.2)
for i in range(8): t=27.25+i*.18;put('ui',t+.1,tick(1300+130*i,.04),.36,(-1)**i*.2);put('ui',t+.1,pluck((65,68,72,75,77,80,84,87)[i],.16,1),.36,(-1)**i*-.3)
put('fx',28.1,riser(.68,300,12000,65),.42)
for i in range(5): put('snare',28.25+i*.125,F(C,2200+1400*i),.3+.07*i)
# 28.8 letters flicker, last chord, long tail
for i in range(19): put('ui',28.9+i*.021,pluck([77,80,84,87,89,92][(i*5)%6],.16,.7),.24,(-1)**i*.7)
for i in range(16): put('ui',29.1+i*.028,tick(2000+300*((i*7)%9),.018),.16,((i*5)%9)/4.5-1)
put('fx',28.95,riser(.64,500,11000),.32);E=29.6
k(E);put('imp',E,impact(37,2.0),.85);put('chord',E,stab([41,53,60,63,67,72],.5,5200),1.0);put('bass',E,(lambda b:b*np.exp(-np.arange(len(b))/SR/.45))(bassn(29,1.1,500)),.9);put('pad',E,padc([53,60,63,67,72,79],1.9,4200,420,.01,1.3),.62)
for i,n in enumerate((84,87,91,96,99,103)): put('lead',E+i*.0625,epiano(n,1.3,.8),.3,-.6+i*.24)

# silences are part of the score: nothing musical rings through them
def gate(names,a,b,f=.012):
    a,b=X(a),X(b)
    e=np.ones(N);i,j,m=int(a*SR),int(b*SR),int(f*SR);e[i:j]=0;e[i-m:i]=np.linspace(1,0,m);e[j:j+m]=np.linspace(0,1,m)
    for n in names:B[n]*=e[:,None]
gate(('kick','bass','hats','chord','lead','snare'),21.5,22.0);gate(('bass','chord'),25.64,25.995);gate(('kick','bass','hats'),28.78,29.595)

# ---------------- mix ----------------
def eq(x,f0,g,q=.8,kind='peak'):
    A=10**(g/40);w=TAU*f0/SR;al=np.sin(w)/2/q;c=np.cos(w)
    if kind=='peak':b,a=[1+al*A,-2*c,1-al*A],[1+al/A,-2*c,1-al/A]
    else:
        s=2*np.sqrt(A)*al;h=1 if kind=='high' else -1
        b=[A*((A+1)+h*(A-1)*c+s),-2*h*A*((A-1)+h*(A+1)*c),A*((A+1)+h*(A-1)*c-s)];a=[(A+1)-h*(A-1)*c+s,2*h*((A-1)-h*(A+1)*c),(A+1)-h*(A-1)*c-s]
    return sg.lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
hp=lambda x,f,o=2:sg.sosfilt(sg.butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
lp=lambda x,f,o=2:sg.sosfilt(sg.butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
duck=np.ones(N);t=T(.3);shape=1-np.exp(-((t/.075)**1.6))
for a in kicks:
    i=int(a*SR);n=min(len(t),N-i)
    if not(25.5<=a<26 or 37.78<=a<38.59): duck[i:i+n]=np.minimum(duck[i:i+n],shape[:n])
D=lambda amt:(1-amt*(1-duck))[:,None]
def verb(x,d,pre,bright,low=260):   # velvet-noise-like stereo tail whose highs die first, plus early reflections
    n=int(d*1.15*SR);t=np.arange(n)/SR;ir=np.zeros((n,2))
    for c in(0,1):
        w=rng.standard_normal(n)
        for f1,f2,k_ in((low,900,1.),(900,3200,.8),(3200,bright,.45)): ir[:,c]+=sg.sosfilt(sg.butter(2,(f1,f2),'band',fs=SR,output='sos'),w)*np.exp(-6.9*t/(d*k_))
        ir[:,c]*=np.minimum(1,t/.012)
        for e in range(7): ir[int((.006+.0075*e+.0021*((e*3+c*2)%5))*SR),c]+=(3.2 if c==e%2 else 1.7)*.75**e
    ir/=np.sqrt((ir**2).sum(0))[None]
    p=int(pre*SR);y=np.stack([sg.fftconvolve(x[:,c],ir[:,c])[:N] for c in(0,1)],1);return np.concatenate([np.zeros((p,2)),y])[:N]
def pingpong(x,dt,fb=.42,n=6):
    o=np.zeros((N,2));m=hp(x.mean(1),450)
    for i in range(1,n+1):
        m=lp(m,5200-450*i);j=int(dt*i*SR);o[j:,i%2]+=m[:N-j]*fb**i*1.5;o[j:,1-i%2]+=m[:N-j]*fb**i*.35
    return o
M={}
M['kick']=eq(B['kick'],60,-1.0,.9)*.50
M['bass']=eq(B['bass'],230,-2.5,1)*D(.8)*.80
M['snare']=eq(hp(B['snare'],130),3500,1.5)*.66
M['hats']=hp(B['hats'],3200)*.72*D(.2)
M['chord']=eq(hp(B['chord'],190),380,-1.0)*D(.5)*1.25
M['lead']=eq(hp(B['lead'],240),2800,1.0)*D(.25)*1.05
M['pad']=eq(hp(B['pad'],120),350,-1)*D(.5)*1.0
M['fx']=hp(B['fx'],130)*.62*D(.2)
M['ui']=hp(B['ui'],150)*.92
M['imp']=hp(B['imp'],34)*.42
room=verb(M['snare']*.8+M['ui']*.55+M['hats']*.1+M['chord']*.3,.55,.006,9000)
hall=verb(M['lead']*.9+M['pad']*.5+M['chord']*.5+M['fx']*.45+M['imp']*.4+M['snare']*.2,2.2,.024,7500,320)
g=np.ones(N);i,j=int(25.5*SR),int(26.95*SR);g[i:j]=np.maximum(0,np.exp(-T((j-i)/SR)/.05)[:j-i]);g[j:j+2400]=np.linspace(0,1,2400)   # dry air for the joke
echo=pingpong(M['lead'],.375)*D(.3)
if '--stems' in sys.argv:
    for n,x in M.items(): print('%-6s %6.1f dB'%(n,20*np.log10(np.sqrt((x**2).mean())+1e-9)))
mix=sum(M.values())+room*.30+(hall*.36+echo*.42)*g[:,None]
# mono lows, a touch of air, gentle glue
ms=mix.mean(1);sd=hp((mix[:,0]-mix[:,1])/2,140)*1.12;mix=np.stack([ms+sd,ms-sd],1);mix=eq(mix,6500,-1.8,.6,'high');mix=eq(mix,170,1.8,.7);mix=hp(mix,27)
@njit(cache=True)
def comp(x,thr,ratio,at,rl):
    g=np.empty(len(x));e=0.0
    for i in range(len(x)):
        l=20*np.log10(max(abs(x[i,0]),abs(x[i,1]),1e-7));o=max(0.,l-thr)*(1-1/ratio);c=at if o>e else rl;e=o+(e-o)*c;g[i]=10**(-e/20)
    return g
def loud(x):   # ITU-R BS.1770 integrated loudness
    y=sg.lfilter([1.53512485958697,-2.69169618940638,1.19839281085285],[1,-1.69065929318241,.73248077421585],x,axis=0);y=sg.lfilter([1,-2,1],[1,-1.99004745483398,.99007225036621],y,axis=0)
    w=int(.4*SR);c=np.cumsum(np.vstack([[0,0],y**2]),0);z=((c[w::4800]-c[:-w:4800][:len(c[w::4800])])/w).sum(1);L=-.691+10*np.log10(z+1e-12);z=z[L>-70];r=-.691+10*np.log10(z.mean())-10;return -.691+10*np.log10(z[-.691+10*np.log10(z)>r].mean())
# quiet before loud: the opening and the walk sit back so the beats land
au=np.interp(np.arange(N)/SR,(0,3.45,3.5,13.95,14.1,16.6,16.99,17,41),(.6,.62,1,1,.8,.78,.9,1,1));mix*=au[:,None]
mix*=10**((-15-loud(mix))/20);c=lambda s:np.exp(-1/(s*SR));mix*=comp(mix,-9.,1.8,c(.022),c(.16))[:,None]
mix=up(lambda v:np.tanh(v*1.12)/1.12,mix)
def limit(x,ceil):   # look-ahead limiter on the 4x oversampled peak
    pk=np.abs(sg.resample_poly(x,4,1,axis=0)).max(1);pk=pk[:len(pk)//4*4].reshape(-1,4).max(1)[:len(x)];need=np.minimum(1,ceil/np.maximum(pk,1e-9))
    from scipy.ndimage import minimum_filter1d
    w=int(.004*SR);m=minimum_filter1d(need,2*w+1);r=c(.07);o=np.empty(len(m));e=1.
    for i,v in enumerate(m): e=v if v<e else v+(e-v)*r;o[i]=e
    h=np.hanning(w);h/=h.sum();return x*np.minimum(np.convolve(o,h,'same'),1)[:,None]
tgt=-14.0;gain=1.
for _ in range(5): y=limit(mix*gain,10**(-1.3/20));gain*=10**((tgt-loud(y))/20)
y=limit(mix*gain,10**(-1.3/20));f=np.ones(N);i=int(40.0*SR);f[i:]=np.cos(np.linspace(0,np.pi/2,N-i))**1.5;y*=f[:,None]
print('loudness %.1f LUFS, true peak %.2f dBTP'%(loud(y),20*np.log10(np.abs(sg.resample_poly(y,4,1,axis=0)).max())))
wavfile.write(sys.argv[1],SR,np.round(np.clip(y+(rng.random(y.shape)-rng.random(y.shape))/32768,-1,1)*32767).astype(np.int16))
