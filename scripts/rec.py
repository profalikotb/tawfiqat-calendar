import pickle,numpy as np,cv2
from cal import *
from sklearn.svm import LinearSVC
from sklearn.model_selection import KFold
C=pickle.load(open('cells.pkl','rb'))
N=len(C);J=[h2j(i//12+1,i%12+1) for i in range(N)]
GREG=h2j(990,9)
def fr(j): return j2greg(j) if j>=GREG else j2jul(j)
exp=[(wd(j),i%12,j2copt(j),fr(j)) for i,j in enumerate(J)]
def norm(g,w,h):
    ys,xs=np.nonzero(g)
    if len(ys)==0:return np.zeros((h,w),np.uint8)
    g=g[ys.min():ys.max()+1,xs.min():xs.max()+1]*255
    s=min((w-2)/g.shape[1],(h-2)/g.shape[0]); s=min(s,1.4)
    q=cv2.resize(g,(max(1,int(g.shape[1]*s)),max(1,int(g.shape[0]*s))),interpolation=cv2.INTER_AREA)
    o=np.zeros((h,w),np.uint8);y=(h-q.shape[0])//2;x=(w-q.shape[1])//2;o[y:y+q.shape[0],x:x+q.shape[1]]=q;return o
hogw=cv2.HOGDescriptor((96,32),(16,16),(8,8),(8,8),9); hogd=cv2.HOGDescriptor((32,32),(16,16),(8,8),(8,8),9)
def groups(g):
    n,l,s,c=cv2.connectedComponentsWithStats(g.astype(np.uint8),connectivity=8)
    b=[[s[i][0],s[i][1],s[i][0]+s[i][2],s[i][1]+s[i][3],s[i][4],[i]] for i in range(1,n) if s[i][4]>=12]
    # main band: drop edge-touching slivers
    b=[q for q in b if not((q[1]==0 or q[3]>=g.shape[0]) and q[3]-q[1]<8)]
    b.sort(key=lambda q:-q[2]); return b,l
def dfeat(l,q,H):
    m=np.isin(l[q[1]:q[3],q[0]:q[2]],q[5]).astype(np.uint8)
    h=hogd.compute(norm(m,32,32)).ravel(); return np.r_[h,(q[3]-q[1])/20,(q[2]-q[0])/12,((q[1]+q[3])/2/H-.5)*2,q[4]/150]
def cv(X,Y,C_=1.0,k=5):
    X=np.asarray(X,np.float32);Y=np.asarray(Y);p=np.empty(len(Y),Y.dtype);mg=np.zeros(len(Y))
    ms=[]
    for a,b in KFold(k,shuffle=True,random_state=1).split(X):
        c=LinearSVC(C=C_,dual='auto',max_iter=3000).fit(X[a],Y[a]);d=c.decision_function(X[b])
        o=np.sort(d,1);p[b]=c.classes_[d.argmax(1)];mg[b]=o[:,-1]-o[:,-2];ms.append((a,b,c))
    return p,mg,ms
if __name__=='__main__':
    ix=[i for i in range(N) if C[i]]
    X=[hogw.compute(norm(C[i][1][0],96,32)).ravel() for i in ix];pw,mw,_=cv(X,[exp[i][0] for i in ix])
    bad=[i for i,p in zip(ix,pw) if p!=exp[i][0]];print('weekday mism',len(bad))
    X=[hogw.compute(norm(C[i][1][1],96,32)).ravel() for i in ix];pm,mm,_=cv(X,[exp[i][1] for i in ix])
    b2=[i for i,p in zip(ix,pm) if p!=exp[i][1]];print('month mism',len(b2),b2[:30])
    import collections
    print(collections.Counter(i//12+1 for i in bad).most_common(40))
    pickle.dump((ix,pw,mw,pm,mm),open('w.pkl','wb'))
