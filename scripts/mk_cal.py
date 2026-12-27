import pickle,json
from cal import *
P=pickle.load(open('al.pkl','rb'))
from feat import seq
GREG=h2j(990,9);fr=lambda j:j2greg(j) if j>=GREG else j2jul(j)
X=None
# قراءات مخالفة رأيتها بالعين: (سنة,شهر):{w,c,f,m}
D={(6,3):dict(f=(31,7)),(6,6):dict(c=(30,2)),(20,5):dict(f=(28,4)),(25,7):dict(c=(8,8)),(25,8):dict(c=(8,9)),(30,11):dict(f=(27,6)),(31,2):dict(f=(22,9)),
(41,12):dict(c=(22,8)),(53,9):dict(c=(17,12)),(55,11):dict(f=(28,9)),(56,1):dict(f=(28,11)),(57,2):dict(f=(24,12)),(61,12):dict(c=(9,12)),(64,6):dict(f=(5,1)),(64,11):dict(c=(27,10)),(64,12):dict(f=(24,7)),
(69,2):dict(f=(15,8)),(70,6):dict(w=2),(71,3):dict(f=(17,8)),(74,4):dict(c=(11,12)),(77,4):dict(f=(8,6)),(83,5):dict(f=(6,6)),(95,11):dict(c=(14,11)),(123,9):dict(f=(20,6)),
(157,8):dict(f=(17,5)),(169,5):dict(c=(23,3)),(174,1):dict(c=(15,9)),(174,2):dict(c=(15,10)),(181,4):dict(f=(3,6)),(190,6):dict(f=(25,4)),(221,10):dict(c=(30,1)),(228,12):dict(c=(22,1)),(231,10):dict(f=(30,5)),
(260,8):dict(c=(26,9)),(260,10):dict(c=(25,11)),(268,6):dict(w=2),(271,12):dict(c=(25,10)),(279,8):dict(f=(28,10)),(280,11):dict(w=4),(280,12):dict(w=0),(326,12):dict(f=(30,9)),(331,9):dict(c=(14,13)),
(340,11):dict(f=(31,3)),(344,11):dict(w=4),(387,1):dict(w=2,f=(12,1)),(391,9):dict(f=(26,7)),(403,11):dict(c=(15,9)),(403,12):dict(c=(15,10)),(419,1):dict(f=(30,1)),(441,7):dict(f=(39,11)),
(513,7):dict(f=(X,10)),(590,1):dict(f=(17,12)),(592,11):dict(f=(27,9)),(603,12):dict(f=(29,7)),(608,9):dict(f=(5,2)),(620,10):dict(m=11),(620,11):dict(m=12),(620,12):dict(m=X),(625,7):dict(f=(7,6)),(625,8):dict(f=(7,7)),
(637,11):dict(f=(25,5)),(638,12):dict(w=6),(654,3):dict(c=(30,8)),(664,5):dict(c=(14,7)),(671,1):dict(c=(25,12)),(682,12):dict(f=(21,2)),(690,11):dict(f=(21,10)),(702,10):dict(c=(24,8)),(714,3):dict(f=(16,6)),(718,4):dict(f=(3,6)),
(727,6):dict(f=(25,4)),(728,11):dict(f=(8,9)),(740,11):dict(c=(4,13)),(755,9):dict(f=X),(755,10):dict(f=(19,9)),(799,3):dict(f=(4,12)),(809,8):dict(c=(16,6)),(816,8):dict(f=(28,10)),(828,11):dict(f=(12,9)),
(834,2):dict(f=(18,10)),(834,5):dict(f=(16,1)),(848,11):dict(f=(10,2)),(854,4):dict(c=(9,9)),(858,12):dict(f=(12,11)),(868,11):dict(f=(7,7)),(881,12):dict(w=0),(893,6):dict(f=(12,5)),(898,5):dict(c=(24,12)),(905,8):dict(f=(3,3)),
(918,1):dict(c=(22,7)),(918,11):dict(c=(12,5)),(918,12):dict(c=(12,6)),(922,5):dict(f=(3,6)),(928,9):dict(f=(26,7)),(962,5):dict(f=(244,3)),(972,11):dict(f=(30,5)),(982,12):dict(w=0),(991,6):dict(f=(12,6)),(996,6):dict(f=(27,4)),(996,8):dict(f=(25,6)),
(1028,5):dict(f=(14,4)),(1091,9):dict(f=(26,9)),(1091,11):dict(f=(24,11)),(1104,6):dict(f=(9,2)),(1153,10):dict(w=1),(1165,4):dict(f=(16,2)),(1165,8):dict(c=(6,10)),(1165,11):dict(f=(11,9)),(1192,10):dict(c=(15,10)),(1206,1):dict(c=(24,12)),
(1211,5):dict(w=X),(1217,10):dict(w=1),(1219,1):dict(f=(13,4)),**{(1246,m):dict(w=X) for m in range(2,10)},(1258,10):dict(f=(2,11)),(1280,4):dict(f=(13,9)),(1308,4):dict(f=(15,11)),(1309,12):dict(f=(28,6)),(1367,12):dict(f=(9,10)),
(1385,10):dict(m=X),(1394,10):dict(f=(X,10)),(1413,1):dict(c=(15,10)),(1413,2):dict(c=(15,11)),(1417,1):dict(c=(1,9)),(1420,1):dict(f=(11,4)),(1432,1):dict(f=(18,12)),(1481,10):dict(c=(7,6)),(1483,9):dict(f=(25,1)),(1477,12):dict(w=X,c=X,f=X,m=X)}
UN={(524,11):'رقم اليوم الإفرنكي باهت في المسح',(844,2):'خانة التاريخ الإفرنكي مطموسة في المسح',(1009,9):'رقم اليوم القبطي مخدوش',(1385,2):'رقم اليوم القبطي مخدوش',(79,5):'رقم اليوم القبطي متداخل مع اسم الشهر'}
PDFSWAP={1508:1509,1509:1508}
cal=[];rev=[];WN=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];tot=0;dev=0
for y in range(1,1501):
    rows=[];pg=[];st=[]
    for m in range(1,13):
        i=(y-1)*12+m-1; q=seq[i]
        if y in(1417,1418): q=seq[(((1418 if y==1417 else 1417)-1)*12)+m-1]
        pdf=q[0]['pdf'] if q else 1568; pr=PDFSWAP.get(pdf,pdf)
        if pr not in pg:
            pg.append(pr)
            if m>1:st.append(m)
        j=h2j(y,m);_,cm,cd=j2copt(j);_,fm,fd=fr(j);w=wd(j);e=D.get((y,m),{})
        c=e.get('c',(cd,cm));f=e.get('f',(fd,fm))
        row=[e.get('w',w),*(c or (X,X)),*(f or (X,X))]
        rows.append(row);tot+=4
        for k,lab in(('w','يوم الأسبوع'),('c','التاريخ القبطي'),('f','التاريخ الإفرنكي'),('m','اسم الشهر')):
            if k in e:
                dev+=1;v=e[k]
                rev.append(dict(y=y,m=m,p=pr,field=k,printed=list(v) if isinstance(v,tuple) else v,expected={'w':w,'c':[cd,cm],'f':[fd,fm],'m':m}[k],kind='missing' if v is None or (isinstance(v,tuple) and v[0] is None) else 'misprint'))
        if (y,m) in UN: rev.append(dict(y=y,m=m,p=pr,field='c' if 'قبطي' in UN[(y,m)] else 'f',printed=None,expected=[cd,cm] if 'قبطي' in UN[(y,m)] else [fd,fm],kind='unclear',note=UN[(y,m)]))
    cal.append(dict(y=y,p=pg,**({'s':st} if st else {}),m=rows))
print(tot,dev,len(rev),sum(r['kind']=='misprint' for r in rev),sum(r['kind']=='missing' for r in rev))
# النيل
N=json.load(open('nile0.json'))
O={39:('16','5'),213:('15','15h'),220:('16','17h'),228:('16','6'),252:('17','22'),293:('16','6'),160:('16','00'),505:('17','4'),577:('18','5'),579:('17','23'),580:('18','13'),722:('16','21'),748:('17','8'),831:('20','00'),862:('18','15'),883:('',''),920:('20','16'),1010:('18','21'),1012:('19','19'),1040:('17','00'),1033:('*',''),1205:('21','18'),1243:('22','18'),1295:('26','6'),1224:('8','00'),363:('16','20'),401:('','18')}
F1=set([363,577,579]);nile=[]
for y in range(1,1310):
    d,q=O.get(y) or N[str(y)]
    st='ok';note=0
    if y>=872 and (d=='*' or (len(d)>2 and not d[-2:] in('18','11','??','10') ) and not (d[-2:].isdigit() and 15<=int(d[-2:])<=26)): pass
    nile.append((y,d,q))
UNK=set();out=[]
fn_only=set([437,544,649,656,694,697,774,835,869,874,*range(875,881),883,886,888,890,891,892,893,894,895,896,897,898,903,904,905,912])
for y,d,q in nile:
    pr=None
    if y in O: dd,qq=O[y];note=y in(577,579,831,862,1040,1224,363)
    else:
        dd=d;note=False
        if len(d)>2 and d[-2:].isdigit() and 15<=int(d[-2:])<=26 and y>=363 and y not in fn_only and len(d)==5: dd=d[-2:];note=True
        qq=q
    p=seq[(y-1)*12][0]['pdf']
    r=dict(y=y,p=p,d=None,q=None,s='ok')
    if y in fn_only:
        r['s']='note'
        if y in(437,544,649,656,694,697): r['q']=float(q) if q else None
    elif 1216<=y<=1240 and y not in(1224,1228): r['s']='zeros'
    elif dd.isdigit() and 12<=int(dd)<=26 and len(dd)==2 or y in(302,):
        r['d']=int(dd)
        if qq=='':r['q']=None
        elif qq.endswith('h'): r['q']=(int(qq[:-1]) if qq[:-1] else 0)+.5
        elif qq.isdigit() and int(qq)<=30: r['q']=int(qq)
        else:r['s']='check:'+qq
        if note:r['n']=1
    elif y==1224: r['s']='unclear'
    elif dd=='' and qq=='': r['s']='blank'
    elif dd=='' and qq.isdigit() and y in(401,433): r['q']=int(qq);r['s']='partial'
    else:r['s']='unknown'
    if y in(20,60):r['s']='odd'
    out.append(r)
import collections;print(collections.Counter(r['s'] for r in out));print([ (r['y'],r['s'],N[str(r['y'])]) for r in out if r['s'].startswith('check') or (r['s']=='unknown' and r['y']<929)]);print([(r['y'],r['d'],r['q']) for r in out if r['d'] and (r['d']<13 or r['d']>24)])
def dump(fn,L):open('/home/claude/al-tawfiqat-calendar/data/'+fn,'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in L)+'\n]\n')
dump('calendar-data.json',cal);dump('nile-flood-data.json',out);dump('extraction-review.json',rev)
