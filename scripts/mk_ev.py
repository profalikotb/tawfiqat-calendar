import pickle,re,json,collections
O=pickle.load(open('ocr.pkl','rb'))
from feat import seq
ypg=collections.OrderedDict()
for y in range(1,1311):
    ypg[y]=[]
P=pickle.load(open('al.pkl','rb'));first={}
for y in range(1,1312): first.setdefault(seq[(y-1)*12][0]['pdf'],y)
pages=[p['pdf'] for p in P if p['pdf']<=1500]
cur=None
for p in pages:
    if p in first:cur=first[p]
    if cur and cur<=1310: ypg[cur].append(p)
MN=[('ربيع (?:ال)?[أا]ول',3),('ربيع (?:ال)?ثان[يى]?|ربيع (?:ال)?[آا]خر',4),('جماد[ىي]? (?:ال)?[أا]ول[ىي]?',5),('جماد[ىي]? (?:ال)?ثان[ىي]ة?|جماد[ىي]? (?:ال)?[آا]خرة?',6),('(?:ال)?محرم',1),('صفر',2),('رجب',7),('شعبان',8),('رمضان',9),('شوال',10),('(?:ذ[ويى] )?القعدة',11),('(?:ذ[ويى] )?الحجة',12)]
def mon(s):
    b=None
    for r,m in MN:
        q=re.search(r,s)
        if q and (b is None or q.start()<b[0]): b=(q.start(),m,q.end())
    return b
NOISE=re.compile(r'^[|\.<>»«:;_~\'"\-\\/#%&*+=،؛,؟?!()\[\]{}©®°ِِْ]+$')
def cleanpage(L):
    lines=[]
    for a,b,T in L:
        w=[]
        for k,t in enumerate(T):
            x=re.sub('[\u200e\u200f\u064b-\u0652\u0640]','',t[0])
            if t[1]==100 and (x=='□' or x.startswith('⟨') or x.replace(',','').isdigit()):
                if x.isdigit() and len(x)>1 and x[0]=='0': x=x.lstrip('0') or '0'; x=x+' .'
                w.append((x,1));continue
            if x in('(1)','(2)'):continue
            if x=='©': w.append(('□',1));continue
            if k==0 and x in('0','©','ن','ح','م','هم','ل','ص','ه','ا','0©','٥','٠','O','o','()','[)','(]','[]','3','C)','ع') and (T[0][3]-T[0][2]) in range(14,30): w.append(('□',1));continue
            if re.fullmatch(r'[\d٠-٩۰-۹|.,\-_=<>:؛،]+',x): 
                continue
            x=re.sub(r'[٠-٩۰-۹0-9A-Za-z©®]+','',x)
            if not x:continue
            w.append((x,t[1]/100))
        lines.append(w)
    # الحواشي: أول سطر يبدأ بعلامة حاشية بعد آخر مربع
    lb=max([i for i,l in enumerate(lines) if any(t[0]=='□' for t in l)],default=-1)
    fn=None
    for i in range(lb+1,len(lines)):
        s=' '.join(t[0] for t in lines[i][:4])
        if re.match(r'^(:? ?⟨\d+⟩|\( ?\d ?\)|\(?[#*)(]\)?|[^ ]{1,3} ?⟨\d⟩|غير معلوم)',s): fn=i;break
    body=lines if fn is None else lines[:fn]; notes=[] if fn is None else lines[fn:]
    nm={};ncur=None
    for l in notes:
        s=' '.join(t[0] for t in l);s=re.sub(r'^\W*(\d) ?\)',r'⟨\1⟩',s);s=re.sub(r'\( ?(\d) ?\)',r'⟨\1⟩',s)
        for part in re.split(r'(?=⟨\d+⟩)',s):
            q=re.match(r'⟨(\d+)⟩(.*)',part)
            if q and re.search(r'[أا]ي',part):
                m=mon(part)
                if m:nm[int(q[1])]=(m[1],bool(re.search('[أا]ول |غرة|مستهل',part[:m[0]+12])) and bool(re.search(r'[أا]ي (?:من |في )?(?:[أا]ول|غرة|مستهل)',part)))
    return body,nm
def refs(body,nm):
    # أكمل أرقام الإشارات التي لم تُقرأ إذا حصرها ما قبلها وما بعدها في رقم واحد
    seqm=[]
    for i,l in enumerate(body):
        for k,(t,c) in enumerate(l):
            q=re.fullmatch(r'⟨(\d+)⟩',t)
            if q: seqm.append((int(q[1]),None))
            elif re.match(r'^(?:و|ف)?(?:منه|فيه|نصفه|[أا]وله|[أا]واخره|[أا]وائله|مستهله|آخره|غرته)(?![\u0621-\u064a])',t):
                nx=l[k+1][0] if k+1<len(l) else (body[i+1][0][0] if i+1<len(body) and body[i+1] else '')
                if not re.fullmatch(r'⟨\d+⟩',nx): seqm.append((None,(i,k)))
    top=max(nm,default=0);ins=[]
    for z,(n,pos) in enumerate(seqm):
        if n is not None:continue
        a=next((seqm[u][0] for u in range(z-1,-1,-1) if seqm[u][0]),0);b=next((seqm[u][0] for u in range(z+1,len(seqm)) if seqm[u][0]),top+1)
        gap=[u for u in range(a+1,b)];un=[u for u in range(len(seqm)) if seqm[u][0] is None and (next((seqm[v][0] for v in range(u-1,-1,-1) if seqm[v][0]),0),next((seqm[v][0] for v in range(u+1,len(seqm)) if seqm[v][0]),top+1))==(a,b)]
        if len(gap)==len(un) and gap: ins.append((pos,gap[un.index(z)]))
    for (i,k),n in sorted(ins,reverse=True): body[i].insert(k+1,('⟨%d⟩'%n,1))
ev=[];eqs=0;vocab=collections.Counter();raw=[]
for y,pgs in ypg.items():
    cur=None
    for p in pgs:
        if p not in O:continue
        body,nm=cleanpage(O[p]);refs(body,nm)
        for l in body:
            for t,c in l:
                for t in t.split(' '):
                    if t=='□': cur=dict(y=y,p=p,w=[],c=[]);raw.append(cur);continue
                    if cur is None: cur=dict(y=y,p=p,w=[],c=[]);raw.append(cur)
                    q=re.fullmatch(r'⟨(\d+)⟩',t)
                    if q:
                        n=int(q[1]);cur['w'].append('⟨M%d%s⟩'%(nm[n][0],'A' if nm[n][1] else '') if n in nm else '');continue
                    cur['w'].append(t);cur['c'].append(c)
W0=collections.Counter()
strip=lambda w:re.sub(r'^[^\u0621-\u064a]+|[^\u0621-\u064a]+$','',w)
for e in raw:
    for w in e['w']:W0[strip(w)]+=1
KEEP={'جزء','الجزء','ملء','بدء','عبء','مرء','المرء','كفء','درء','شيء','النسيء','سوء','ضوء','بطء'}
conf=[set(s) for s in('بتثنيذ','جحخ','دذ','رز','سش','صض','طظ','عغ','فق','هة','اأإآ','وؤ','ىي','نذ')]
nfix=collections.Counter()
def fixw(w):
    b=strip(w)
    if not b:return w
    if w in('ق','قِ','قٍ','ف','قي','لق'):return 'في'
    if w in('وق','وف','وقي'):return 'وفي'
    if w=='ء':return '،'
    if b.endswith(('هاء','ياء','شاء')) and len(b)>4 and W0[b[:-1]]>W0[b]: return w[:w.index(b)]+b[:-1]+'،'
    lead=w[:w.index(b)];tail=w[w.index(b)+len(b):]
    if b.endswith('ء') and b not in KEEP and len(b)>3 and (b[-2] not in 'اويى' or W0[b[:-1]]>3*W0[b]): b=b[:-1];tail='،'
    if len(b)>=5 and W0[b]<=2:
        c=[]
        for i,ch in enumerate(b):
            for s in conf:
                if ch in s:
                    for z in s-{ch}:
                        v=b[:i]+z+b[i+1:]
                        if W0[v]>=25:c.append((W0[v],v))
        if c:
            c.sort(reverse=True)
            if len(c)==1 or c[0][0]>5*c[1][0]: nfix[(b,c[0][1])]+=1;b=c[0][1]
    tail=re.sub('[؛;,»>]+','،',tail) if not lead else tail
    return lead+b+tail
out=[]
for e in raw:
    ws=[fixw(w) for w in e['w'] if w];s=' '.join(ws)
    s=re.sub(r' ([،.])',r'\1',s);s=re.sub(r'\s+',' ',s).strip()
    s=re.sub(r'(?<![\u0621-\u064a\d⟩])[|\\/_<>»«"\'~:;#*+]+(?= |$)','',s);s=re.sub(r'(?:(?<= )|^)[|\\/_<>»«"\'~;#*+.،]+(?=[\u0621-\u064a])','',s)
    s=re.sub(r'[|_~<>#*+]','',s);s=s.replace('سئة','سنة').replace('سثة','سنة').replace('ابوبكر','ابو بكر');s=re.sub(r'\s+',' ',s).strip(' -–')
    s=re.sub(r'،+','،',s);s=re.sub(r'\.{2,}','.',s);s=re.sub(r' ([،.])',r'\1',s)
    plain=re.sub(r'⟨[^⟩]*⟩','',s)
    if re.match(r'^[\s\-\[\]().]*(1|ا|١)? ?[\]\[(]* ?(يناير|توت|ينابر|بناير|تون|توب|نوت|يذاير|ينأير|بنابر|1 يناير|1 توت)',plain[:22]) and len(plain)<140: eqs+=1;continue
    if len(re.findall(r'[\u0621-\u064a]',plain))<10:continue
    if re.search(r'(طوب|كيهك|اغسطس|سبتمبر)',plain) and re.search(r'(توت|يناير)',plain[:30]) and len(plain)<120: eqs+=1;continue
    if len(re.findall(r'\d+',plain))>=4 and len(plain)<130 and re.search('الأحد|الاحد|الاثنين|الثلاث|الأربع|الاربع|الخميس|الجمعة|السبت',plain) and re.search('توت|طوب|كيهك|يناير',plain): eqs+=1;continue
    WDY='الأحد|الاحد|الاثنين|الإثنين|الثلاث|الثلاثاء|الأربع|الاربع|الأريع|الخميس|الجمعة|السبت|الاحذ'
    q=re.search(r'[ .،\]\[(-]*(?:غرة |1 ?)[\[ ]*(?:توت|يناير|ينابر|ينليز|يتاير)[^.]{0,120}?(?:%s)[^.]{0,45}?(?:\d{1,4}|$)[ .\])-]*'%WDY,s)
    if q and re.search('طوب|كيهك|طوي|[أا]غ[سش]?طس|سبتمبر|توت',q[0]):
        s=(s[:q.start()]+(' ' if s[q.end():].strip() else '')+s[q.end():]).strip(' -[].');eqs+=1
        if len(re.findall(r'[\u0621-\u064a]',s))<14: continue
        plain=re.sub(r'⟨[^⟩]*⟩','',s)
    if re.search('توت|طوب|طوي|كيهك',plain) and re.search(WDY,plain) and len(plain)<115 and len(re.findall(r'\d+',plain))>=3: eqs+=1;continue
    # التاريخ
    d=m=None;pr='y'
    hd=s[:46]
    q=re.search(r'(?:^|و)ف?ي? ?ي? ?(\d{1,2}) (?:منه ?)?⟨M(\d+)A?⟩',hd)
    if q and 1<=int(q[1])<=30:d,m=int(q[1]),int(q[2]);pr='d'
    if not m:
        q=re.search(r'(?:[أا]وله|مستهله|غرته|[أا]ول منه|[أا]ول يوم منه)[^⟨]{0,3}⟨M(\d+)A?⟩',hd)
        if q:d,m,pr=1,int(q[1]),'d'
    if not m:
        q=re.search(r'⟨M(\d+)(A?)⟩',s[:34])
        if q:m=int(q[1]);pr='m'
        if q and q[2]:d,pr=1,'d'
    if not m:
        b=mon(re.sub(r'⟨[^⟩]*⟩','',hd))
        t=re.sub(r'⟨[^⟩]*⟩','',hd)
        if b and b[0]<26:
            q=re.search(r'(\d{1,2}) (?:من )?(?:شهر )?\[?(?:من )?$',t[:b[0]])
            if q and 1<=int(q[1])<=30:d,m,pr=int(q[1]),b[1],'d'
            elif re.search(r'(غرة|مستهل|[أا]ول) (?:شهر )?$',t[:b[0]]):d,m,pr=1,b[1],'d'
            elif re.search(r'(في|من|شهر|[أا]واخر|[أا]وائل|منتصف|[أا]واسط|نصف) \[?$',t[:b[0]]):m,pr=b[1],'m'
    if d==30 and m and m%2==0 and m!=12:d=None;pr='m'
    s=re.sub(r' ?⟨[^⟩]*⟩','',s);s=re.sub(r'\s+',' ',s);s=re.sub(r' ([،.])',r'\1',s).strip(' -')
    out.append(dict(y=e['y'],p=e['p'],m=m,d=d,t=s,c=round(sum(e['c'])/max(1,len(e['c'])),2)))

# الأنواع
K={'death':r'توف[يىا]|توفيت|وفاة|مات |ماتت|قتل |قتلت|مقتولا|موت |هلك','birth':r'ولد |ولدت|ولادة|مولد','war':r'غزو|غزا|غزة |وقعة|واقعة|موقعة|معركة|فتح |فتحت|افتتح|إفتتح|حصار|حاصر|حرب|محارب|هزم|انتصر|استول|إستول|قاتل|عساكر|جيش|جيوش','rule':r'خلافة|بويع|سلطنة|تولى|تولية|تولي |ولاية|ولى |عزل|خلع|ملك بعد|جلس على|تتويج|استخلف|وزارة|الوزير|حكم ','build':r'بناء|بنى |بنيت|أنشا|انشا|إنشا|أنشأ|عمارة|عمر جامع|جامع|قناطر|قلعة|مدرسة|خليج|ترعة|تأسيس|تاسيس|سور ','sci':r'اختراع|إختراع|اكتش|إكتش|رصد|كوكب|كسوف|خسوف|مطبعة|كتاب|علم الفلك|عالم|الرياضي|الشاعر|تلسكوب|ساعة ','dis':r'زلزل|زلازل|زلزلة|وباء|طاعون|قحط|غلاء|مجاعة|حريق|حرق|غرق|سيل|جراد|برد ','treaty':r'معاهدة|صلح|هدنة|مهادنة|اتفاق','eco':r'سعر|أسعار|اسعار|دينار|درهم|نقود|ضرب السكة|خراج|ضريبة|ضرائب|فرنك|قمح|تجارة|دراهم','egypt':r'مصر|القاهرة|الاسكندرية|دمياط|الصعيد|النيل|الفسطاط|القطائع|قلعة الجبل|الأزهر|الازهر|المحروسة|رشيد |الفيوم|اسكندرية|قوص|أسوان|اسوان|بولاق','euro':r'فرانسا|فرنسا|الفرنساو|انكلترا|إنكلترا|انكلتر|الانكليز|المانيا|ألمانيا|جرمانيا|إسبانيا|اسبانيا|ايطاليا|إيطاليا|رومة|رومية|البابا|باريس|باريز|لوندره|لوندرة|الروسيا|البولونيا|السويد|أسوج|الدانمرك|هولاند|الهولاندة|البورتغال|البورتوغال|اوربا|أوربا|أوروبا|اوروبا|النمسا|امبراطور|إمبراطور|شرلمان|شارلمان|لويز|لويس|هنري|كارلوس|اميركا|أميركا|امريكا|الصين|اليابون|اليابان|جمهورية|جنوه|جنوة|البندقية|الافرنكية|الافرنجية|شارل|فيليب|غليوم|بوهيميا|المجر|سويسه|السويسه|نابليون|بونابر'}
def kinds(t):
    r=[k for k,x in K.items() if re.search(x,t+' ')]
    return r
rv={}
for l in open('/home/claude/al-tawfiqat-calendar/scripts/reviewed-events.tsv',encoding='utf8'):
    y,d,mm,t=l.rstrip('\n').split('\t');rv.setdefault(int(y),[]).append(dict(y=int(y),p=int(y)+32,d=int(d) if d else None,m=int(mm) if mm else None,t=t,v=1))
F=[]
for y in range(1,1311):
    if y in rv:F+=rv[y];continue
    for o in out:
        if o['y']==y: F.append(dict(y=y,p=o['p'],d=o['d'],m=o['m'],t=o['t'],v=0))
import calendar as _c
from cal import h2j
L=[]
for i,e in enumerate(F):
    if e['d'] and e['d']>(h2j(e['y'],e['m']+1) if e['m']<12 else h2j(e['y']+1,1))-h2j(e['y'],e['m']): e['d']=None
    r={'y':e['y'],'p':e['p'],'t':e['t'],'k':kinds(e['t'])}
    if e['m']:r['m']=e['m']
    if e['d']:r['d']=e['d']
    if e['v']:r['v']=1
    L.append(r)
open('/home/claude/al-tawfiqat-calendar/data/historical-events.json','w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in L)+'\n]\n')
print(len(raw),eqs,len(L),'day',sum('d' in x for x in L),'month',sum('m' in x for x in L),'rev',sum('v' in x for x in L),'untyped',sum(not x['k'] for x in L))
print('missing years',[y for y in range(1,1311) if not any(x['y']==y for x in L)])
print(collections.Counter(k for x in L for k in x['k']))
# قياس الدقة: قارن الآلي بالمراجَع في 1-34
import difflib
A=' '.join(o['t'] for o in out if o['y']<=34).split();B=' '.join(e['t'] for y in rv for e in rv[y]).split()
nz=lambda w:re.sub('[^\u0621-\u064a0-9]','',re.sub('[أإآ]','ا',w))
A=[nz(w) for w in A if nz(w)];B=[nz(w) for w in B if nz(w)]
s=difflib.SequenceMatcher(None,A,B,autojunk=False);print('word acc',sum(b.size for b in s.get_matching_blocks())/len(B),len(B))
dt=[(o['y'],o['d'],o['m']) for o in out if o['y']<=34 and o['m']];dv={(e['y'],e['d'],e['m']) for y in rv for e in rv[y] if e['m']};print('dates auto',len(dt),'wrong',[x for x in dt if x not in dv],'of',len(dv))
import random;random.seed(11)
for x in random.sample([x for x in L if 'v' not in x],14):print(x)
