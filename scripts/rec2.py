from rec import *
import collections
ix=[i for i in range(N) if C[i]]
def run(col,k):
    G={};Xd=[];Yd=[];ref=[];skip=[]
    for i in ix:
        g=C[i][1][col];b,l=groups(g);G[i]=(b,l,g.shape[0])
        d=str(exp[i][k][2]); 
        if len(b)<len(d)+1: skip.append(i);continue
        for t,q in enumerate(b[:len(d)+1]):
            y=d[::-1][t] if False else (d[-1-t] if t<len(d) else 'w')
            Xd.append(dfeat(l,q,g.shape[0]));Yd.append(y);ref.append((i,t))
    p,mg,ms=cv(Xd,Yd)
    # held-out sequential read: digits from the right until letter
    rd=collections.defaultdict(dict)
    for (i,t),y,m in zip(ref,p,mg):rd[i][t]=(y,m)
    out={}
    for i in ix:
        s='';mm=9
        for t in sorted(rd[i]):
            y,m=rd[i][t];mm=min(mm,m)
            if y=='w':break
            s=y+s
        out[i]=(s,mm)
    # word: comps after expected-length digits, cut trailing year if a wide gap or digits at left
    Xw=[];Yw=[]
    for i in ix:
        b,l,H=G[i];nd=len(out[i][0]) or 1; w=b[nd:] or b
        if not w: Xw.append(hogw.compute(np.zeros((32,96),np.uint8)).ravel());Yw.append(exp[i][k][1]);print('EMPTY',col,i//12+1,i%12+1,C[i][0]);continue
        x1=max(q[2] for q in w); g=C[i][1][col][:,:x1].copy()
        yr=(k==2 and exp[i][2][1]==1) or (k==3 and exp[i][3][1]==1)
        # digits of an attached year: strip isolated thin comps from left is unreliable; use right part only
        g=g[:, -92:] if col==2 else g[:,-88:]
        Xw.append(hogw.compute(norm(g,96,32)).ravel());Yw.append(exp[i][k][1])
    pw,mw,_=cv(Xw,Yw)
    bd=[i for i in ix if out[i][0]!=str(exp[i][k][2])];bw=[i for i,q in zip(ix,pw) if q!=exp[i][k][1]]
    print(col,'day mism',len(bd),'skip',len(skip),'month mism',len(bw))
    print(collections.Counter(i//12+1 for i in bd).most_common(25));print(collections.Counter(i//12+1 for i in bw).most_common(25))
    return out,dict(zip(ix,zip(pw.tolist(),mw.tolist())))
R={c:run(c,k) for c,k in((2,2),(3,3))}
pickle.dump(R,open('d.pkl','wb'))
