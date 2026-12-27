import cv2,numpy as np,glob,sys,pickle
from multiprocessing import Pool
W,H=1300,1850
def frame(a):
    b=(a<128).astype(np.uint8)
    h=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((1,60),np.uint8)); v=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((60,1),np.uint8))
    m=cv2.dilate(h|v,np.ones((9,9),np.uint8)); n,l,s,_=cv2.connectedComponentsWithStats(m)
    if n<2: return None
    i=1+np.argmax(s[1:,2]*s[1:,3]); x,y,w,hh,_=s[i]
    if w<1000 or hh<1200: return None
    c=(l==i); 
    def fit(t,u):
        t=np.array(t,float);u=np.array(u,float); k=np.ones(len(t),bool)
        best=None
        rng=np.random.default_rng(0)
        for _ in range(150):
            i1,i2=rng.integers(0,len(t),2)
            if abs(t[i1]-t[i2])<200: continue
            A=(u[i2]-u[i1])/(t[i2]-t[i1]);B=u[i1]-A*t[i1]
            n=(abs(u-A*t-B)<4).sum()
            if best is None or n>best[0]:best=(n,A,B)
        n,A,B=best;k=abs(u-A*t-B)<6
        return np.polyfit(t[k],u[k],1)
    R=np.arange(y+30,y+hh-30,4);C=np.arange(x+30,x+w-30,4)
    hc=cv2.dilate(h,np.ones((5,5),np.uint8))>0; vc=cv2.dilate(v,np.ones((5,5),np.uint8))>0
    hc&=c; vc&=c
    f=lambda m,rev:[(len(m)-1-m[::-1].argmax()) if rev else m.argmax()][0]
    LL=[(r,f(vc[r],0)) for r in R if vc[r].any()];RR=[(r,f(vc[r],1)) for r in R if vc[r].any()]
    TT=[(q,f(hc[:,q],0)) for q in C if hc[:,q].any()];BB=[(q,f(hc[:,q],1)) for q in C if hc[:,q].any()]
    L_,R_,T_,B_=[fit(*zip(*z)) for z in (LL,RR,TT,BB)]
    def X(v_,h_): # x=a y+b ; y=c x+d
        a_,b_=v_;c_,d_=h_; y_=(c_*b_+d_)/(1-a_*c_); return [a_*y_+b_,y_]
    q=np.float32([X(L_,T_),X(R_,T_),X(R_,B_),X(L_,B_)])
    q+=np.float32([[2,2],[-2,2],[-2,-2],[2,-2]])
    M=cv2.getPerspectiveTransform(q,np.float32([[0,0],[W,0],[W,H],[0,H]]))
    return M,q
def rows(col,y0):
    p=(col>0).sum(1); on=p>0; r=[];s=None
    for i,o in enumerate(on):
        if o and s is None:s=i
        if not o and s is not None:r.append([s,i]);s=None
    if s is not None:r.append([s,len(on)])
    # drop specks, merge dots/hamza bands to nearest line
    ink=lambda a:p[a[0]:a[1]].sum()
    r=[a for a in r if ink(a)>=12]
    ch=True
    while ch:
        ch=False
        for i in range(len(r)-1):
            gap=r[i+1][0]-r[i][1]; tot=r[i+1][1]-r[i][0]
            if tot<=50 and gap<12: r[i]=[r[i][0],r[i+1][1]];del r[i+1];ch=True;break
    return [(a+y0,b+y0) for a,b in r if b-a>=14]
def one(f):
    a=cv2.imread(f,0); fr=frame(a)
    if fr is None: return f,None
    g=cv2.warpPerspective(a,fr[0],(W,H),borderValue=255,flags=cv2.INTER_AREA); b=((g<140)*255).astype(np.uint8)
    v=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((80,1),np.uint8)); hz=cv2.morphologyEx(b,cv2.MORPH_OPEN,np.ones((1,80),np.uint8))
    hs=(hz>0).sum(1); yl=[y for y in range(40,500) if hs[y]>900]; 
    def grp(l):
        o=[]
        for x in l:
            if o and x-o[-1][-1]<=6:o[-1].append(x)
            else:o.append([x])
        return [int(np.mean(z)) for z in o]
    yl=grp(yl)
    if len(yl)<2: return f,('hl',yl)
    y1,y2=yl[0],yl[1]
    vs=(v[y2+20:,:]>0).sum(0); xl=grp([x for x in range(300,1290) if vs[x]>700]); 
    vh=(v[:y1,:]>0).sum(0); xh=grp([x for x in range(20,500) if vh[x]>80])
    clean=cv2.subtract(b,cv2.dilate(v,np.ones((1,5),np.uint8)))
    clean=cv2.subtract(clean,cv2.dilate(hz,np.ones((5,1),np.uint8)))
    np.savez_compressed('nz/'+f.split('/')[1][:-4],g=np.packbits(clean>0,axis=1));return f,dict(y1=y1,y2=y2,x=xl,xh=xh)
if __name__=='__main__':
    fs=sorted(glob.glob('im/p-*.png'))+sorted(glob.glob('im/q-*.png'))
    with Pool(2) as p: R=p.map(one,fs,chunksize=20)
    bad=[(f,r if not isinstance(r,dict) else (r['x'],r['xh'])) for f,r in R if not isinstance(r,dict) or len(r['x'])!=4 or len(r['xh'])!=2]
    print(len(R),len(bad)); [print(x) for x in bad[:60]]
    pickle.dump(R,open('seg.pkl','wb'))
