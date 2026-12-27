import numpy as np,cv2,subprocess,pickle,csv,io,sys,re,os
from multiprocessing import Pool
from rec import norm,hogd
clf=pickle.load(open('dig.pkl','rb'))
P=pickle.load(open('al.pkl','rb'));PM={p['pdf']:p for p in P}
def ft(m,h,w): return hogd.compute(norm(m,32,32)).ravel().tolist()+[h/20,w/12]
def paren(m,w,h):
    # tall narrow curved stroke
    return h>=17 and w<=13 and h/w>=2.1 and m.sum()/(w*h)<.62
def do(pdf):
    p=PM[pdf];fn='nt/'+p['f'][3:-4]+'.npz'
    if not os.path.exists(fn): fn='nz/'+p['f'][3:-4]+'.npz'
    g=np.unpackbits(np.load(fn)['g'],axis=1)[:,:1300][p['r']['y2']+10:1842,8:p['r']['x'][0]-4].copy()
    n,l,s,_=cv2.connectedComponentsWithStats(g,connectivity=8)
    C=[(s[i][0],s[i][1],s[i][2],s[i][3],s[i][4],i) for i in range(1,n)]
    tok=[] # (x0,x1,yc,text)
    F=[];K=[];box=set()
    for x,y,w,h,a,i in C:
        if a<6: g[l==i]=0;continue
        m=(l[y:y+h,x:x+w]==i).astype(np.uint8)
        if 15<=w<=27 and 15<=h<=27 and a<w*h*.62:
            inn=m[4:-4,4:-4]
            if inn.size and inn.mean()<.12 and m[:, :3].any(1).mean()>.85 and m[:,-3:].any(1).mean()>.85 and m[:3].any(0).mean()>.85:
                tok.append([x,x+w,y+h/2,'□']);g[y:y+h,x:x+w][m>0]=0;box.add(i);continue
        if h<=30 and w<=26 and a>=20: F.append(ft(m,h,w));K.append((x,y,w,h,a,i,m))
    if F:
        d=clf.predict(np.float32(F))
        L=[(k,c) for k,c in zip(K,d) if c not in 'w0' and k[3]>=11]
        Z=[(k,c) for k,c in zip(K,d) if k[2]<=11 and k[3]<=11]
        keep=list(L)
        def comma(x0,x1,yc):
            for c in C:
                if 4<=c[2]<=13 and 7<=c[3]<=17 and x0<=c[0] and c[0]+c[2]<=x1 and yc-2<c[1]+c[3]/2<yc+20: return c
        # zeros: dot vertically centred beside a digit
        ch=True
        while ch:
            ch=False
            for k,c in list(Z):
                for q,_ in keep:
                    dx=max(q[0]-(k[0]+k[2]),k[0]-(q[0]+q[2])); 
                    ref=q if q[3]>11 else None
                    yc=k[1]+k[3]/2
                    gx=(q[0]+q[2],k[0]) if k[0]>q[0] else (k[0]+k[2],q[0])
                    if (1<=dx<=13 or (13<dx<=26 and comma(gx[0],gx[1],q[1]+q[3]/2) is not None)) and ((ref and q[1]+q[3]*.15<yc<q[1]+q[3]*.74) or (not ref and abs(q[1]+q[3]/2-yc)<5)):
                        keep.append((k,'0'));Z.remove((k,c));ch=True;break
        # group to numbers
        keep.sort(key=lambda t:t[0][0]);used=[False]*len(keep)
        for i in range(len(keep)):
            if used[i]:continue
            grp=[keep[i]];used[i]=True
            for j in range(i+1,len(keep)):
                if used[j]:continue
                a0=grp[-1][0];b0=keep[j][0]
                gap=b0[0]-(a0[0]+a0[2])
                if abs((a0[1]+a0[3]/2)-(b0[1]+b0[3]/2))<9:
                    if gap<=26 and gap>4:
                        cc=comma(a0[0]+a0[2],b0[0],a0[1]+a0[3]/2)
                        if cc is not None and cc[5] not in [z[0][5] for z in keep]: grp.append((cc+(None,),','));grp.append(keep[j]);used[j]=True;continue
                    if 0<=gap<=13: grp.append(keep[j]);used[j]=True
            x0=min(q[0][0] for q in grp);x1=max(q[0][0]+q[0][2] for q in grp);y0=min(q[0][1] for q in grp);y1=max(q[0][1]+q[0][3] for q in grp)
            t=''.join(q[1] for q in grp);sm=max(q[0][3] for q in grp)<=17
            # parentheses around => footnote mark
            pr=[c for c in C if c[3]>=16 and c[2]<=13 and c[3]>=1.8*c[2] and c[5] not in [q[0][5] for q in grp] and abs(c[1]+c[3]/2-(y0+y1)/2)<9 and (0<=x0-(c[0]+c[2])<=9 or 0<=c[0]-x1<=9)]
            hh=max(q[0][3] for q in grp if q[1]!='5') if any(q[1]!='5' for q in grp) else 99
            fnm=len(t)<=2 and (len(pr)>=2 or (len(pr)==1 and hh<=19) or hh<=15)
            if fnm:
                for c in pr: g[l==c[5]]=0
                x0=min([x0]+[c[0] for c in pr]);x1=max([x1]+[c[0]+c[2] for c in pr]);t='⟨'+t+'⟩'
            for q in grp: g[l==q[0][5]]=0
            tok.append([x0,x1,(y0+y1)/2,t])
    im=((1-g)*255).astype(np.uint8);im=cv2.copyMakeBorder(im,20,20,20,20,cv2.BORDER_CONSTANT,value=255)
    def tess(im,psm):
        r=subprocess.run(['tesseract','-','-','--tessdata-dir','td/4.0.0','-l','ara','--psm',str(psm),'--dpi','300','-c','tessedit_create_tsv=1'],input=cv2.imencode('.png',im)[1].tobytes(),capture_output=True,env={**os.environ,'OMP_THREAD_LIMIT':'1'}).stdout.decode();o=[]
        for q in r.split('\n')[1:]:
            q=q.split('\t')
            if len(q)<12 or q[0]!='5' or not q[11].strip():continue
            x,y,w,h=map(int,q[6:10]);o.append([x-20,x-20+w,y-20+h/2,q[11].strip(),float(q[10])])
        return o
    words=tess(im,6)
    # lines from ink projection of original
    o=np.isin(l,[c[5] for c in C if c[4]>=20]);pr=o.sum(1)
    from seg import rows
    R=rows((o*255).astype(np.uint8),0)
    # merge to ~ line bands
    cen=[(a+b)/2 for a,b in R]
    if not cen:return pdf,[]
    near=lambda y:int(np.argmin([abs(c-y) for c in cen]))
    W=[[] for _ in R];T=[[] for _ in R]
    for t in words:W[near(t[2])].append(t)
    for t in tok:T[near(t[2])].append(t)
    out=[]
    for k,(a,b) in enumerate(R):
        ink=g[a:b].sum()
        if not W[k] and ink>500:
            q=((1-g[max(0,a-3):b+3])*255).astype(np.uint8);q=cv2.copyMakeBorder(q,20,20,20,20,cv2.BORDER_CONSTANT,value=255)
            W[k]=tess(q,7)
        L=list(W[k])
        for t in sorted(T[k],key=lambda t:t[0]+t[1],reverse=True):
            c=(t[0]+t[1])/2;i=0
            while i<len(L) and (L[i][0]+L[i][1])/2>c:i+=1
            L.insert(i,t)
        out.append((a,b,[(t[3],t[4] if len(t)>4 else 100,t[0],t[1]) for t in L]))
    return pdf,out
if __name__=='__main__':
    lim=[p['pdf'] for p in P if p['pdf']<=1500]
    if len(sys.argv)>1: lim=list(map(int,sys.argv[1].split(',')))
    with Pool(2) as pool: O=dict(pool.map(do,lim,chunksize=10))
    if len(sys.argv)>1:
        for k in O:
            print('=====',k)
            for a,b,L in O[k]:print(' '.join(t[0] for t in L))
    else: pickle.dump(O,open('ocr.pkl','wb'))
