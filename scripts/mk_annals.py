"""يستخرج فهرس الحوليات من نصوص OpenITI: لكل سنة في كل كتاب الجزء والصفحة وفاتحة كلام المؤلف وعناوين فصولها.
الاستعمال: python3 scripts/mk_annals.py مجلد_النصوص  (kamil.txt nujum.txt tabari.txt suluk.txt jab.txt)"""
import re, sys, json
SRC = sys.argv[1]
nz = lambda s: re.sub(r"\s+", " ", re.sub("[إأآ]", "ا", re.sub("[\u064B-\u0652\u0640]", "", s)).replace("ى", "ي").replace("ة", "ه").replace("ئ", "ي").replace("ؤ", "و")).strip()
U = {"احدي":1,"احد":1,"واحده":1,"الاولي":1,"اثنتين":2,"اثنين":2,"اثنتي":2,"اثني":2,"اثنتان":2,"الثانيه":2,"ثلاث":3,"ثلاثه":3,"الثالثه":3,"اربع":4,"اربعه":4,"الرابعه":4,"خمس":5,"خمسه":5,"الخامسه":5,"ست":6,"سته":6,"السادسه":6,"سبع":7,"سبعه":7,"ثمان":8,"ثماني":8,"ثمانيه":8,"تسع":9,"تسعه":9,"عشر":10,"عشره":10,
 "عشرين":20,"ثلاثين":30,"اربعين":40,"خمسين":50,"ستين":60,"سبعين":70,"ثمانين":80,"ثممانين":80,"تسعين":90,"مايه":100,"ماييه":100,"مييه":100,"مايتين":200,"ماتين":200,"مييتين":200,"الف":1000}
U |= {"ثالث":3,"خسمين":50,"خمسن":50,"اثنتن":2,"اثنتا":2,"ثنتي":2,"ثنتين":2,"تاسع":9}  # هفوات في النص الرقمي
for k, v in {"ثلاث":3,"اربع":4,"خمس":5,"ست":6,"سبع":7,"ثمان":8,"ثماني":8,"تسع":9}.items():
    for m in ("مايه", "ميه", "مييه"): U[k + m] = v * 100
def num(s):
    """أول عدد مكتوب بالألفاظ بعد كلمة سنة"""
    t, any_, last = 0, False, 0
    for w in nz(re.sub(r"[^\w\s]", " ", s)).split():
        v = U.get(w) or (U.get(w[1:]) if w[0] == "و" else None)
        if v is None:
            if any_: break
            continue
        if v == 100 and 3 <= last <= 9 and w[0] != "و": t += last * 100 - last
        elif v == 10 and 1 <= last <= 9: t += 10
        else: t += v
        any_, last = True, v
    return t if any_ else None
B = [  # المعرّف، الملف، أول سنة وآخرها، نمط عنوان السنة
 ("T", "tabari", 1, 302), ("K", "kamil", 1, 628), ("N", "nujum", 20, 872), ("S", "suluk", 568, 844), ("J", "jab", 1106, 1236)]
clean = lambda s: re.sub(r"\s+", " ", re.sub(r"PageV\d+P\d+|\bms\d+\b|<[^>]*>|«\d+»|\(\d+\)|[\[\]«»]|\*+|%~%|@\w+@?|~~|^#+ ?|\$|\|", " ", s)).strip(" .:،-")
out, rep, KEEP = {}, {}, {}
for key, f, lo, hi in B:
    raw = open(f"{SRC}/{f}.txt", encoding="utf8").read().split("#META#Header#End#")[1].split("\n")
    L = []
    for l in raw:  # وصل الأسطر المقطوعة
        if l.startswith("~~") and L: L[-1] += " " + l[2:]
        else: L.append(l)
    pg, cur = [None] * len(L), None  # علامة الصفحة في آخرها
    for i in range(len(L) - 1, -1, -1):
        m = re.search(r"PageV(\d+)P(\d+)", L[i])
        if m: cur = (int(m[1]), int(m[2]))
        pg[i] = cur
    cand = []
    for i, l in enumerate(L):
        y = None
        if key == "N":
            if "ما وقع من الحوادث سنة" in l and "تتمة" not in l:
                m = re.search(r"سنة\s+(\d+)", l) or re.match(r"#\s*(\d+)", next((x for x in L[i+1:i+4] if x.strip()), ""))
                y = int(m[1]) if m else None
            elif re.match(r"^#+ ?\|? ?(\*\*\* ?)?\[?السنة ", l) and re.search("وه[ىي] سنة", l): y = num(re.split("وه[ىي] سنة", l, maxsplit=1)[1])
        elif l.startswith("### |") and re.search("سنة|السنة", l) and len(clean(l)) < 95 and not re.search("ومات|من توفي|بقية|عدة حوادث", l):
            t = clean(l)
            if key in "SJ" and not re.match(r"(ثم |و)*(دخلت |استهلت |أهلت |واستهلت )*سنة", t): continue
            if key in "TK" and not re.search(r"دخلت|كانت السنة|السنة (الثا|الرا|الخا)|أول سنة|(أ|ا)حداث|الأحداث", t): continue
            FIX = {"إحدى وأربع وثمانمائة": 841, "اثنتين في خمسين وسبعمائة": 752, "ثلاثين وأربعين وثمانمائة": 843, "أربع في أربعين وثمانمائة": 844}  # تحريف في النص الرقمي
            y = next((v for a, v in FIX.items() if a in t), None) or (1 if "أول سنة" in t else num(re.split("السنة|سنة", t, maxsplit=1)[1]))
        if key == "J" and "إحدى عشرة واثنتي" in l: cand.append((i, 1211, "")); y = 1212  # سنتان في عنوان واحد
        if y: cand.append((i, y, clean(l)))
    fix, prev = [], lo - 1
    for i, y, t in cand:  # المئات محذوفة من بعض العناوين
        if key == "J" and y < 1100: y = y % 100 + 1100
        elif y < 100 <= prev: y += prev // 100 * 100; y += 100 if y < prev - 50 else 0
        if lo <= y <= hi: fix.append((i, y, t)); prev = y
    best = []  # أطول تتابع صاعد: يسقط العناوين المخالفة للترتيب
    for k, (i, y, t) in enumerate(fix):
        p = max((q for q in range(k) if fix[q][1] < y), key=lambda q: best[q][0], default=None)
        best.append(((best[p][0] if p is not None else 0) + 1, p))
    k = max(range(len(best)), key=lambda q: best[q][0]); keep = set()
    while k is not None: keep.add(k); k = best[k][1]
    A = [fix[k][:2] for k in sorted(keep)]; rep[key] = [(y, t[:50]) for k, (i, y, t) in enumerate(fix) if k not in keep]
    for a, (i, y) in enumerate(A):
        end = A[a + 1][0] if a + 1 < len(A) else min(len(L), i + 400)
        heads, first = [], ""
        if end == i: end = next((A[q][0] for q in range(a + 2, len(A))), len(L))
        for l in L[i + 1:end]:
            c = clean(l)
            if l.startswith("### |") or (key == "K" and l.startswith("# ذكر ")):
                if key in "TKJ" and re.match("ذكر |خبر ", c) and len(c) < 110 and not re.search("عدة حوادث|بقية|عما كان فيها|ذكر الأحداث|الخبر عن (ذلك|سبب|مقتله|مهلكه|صفة|هذه|السبب)|سبب ذلك|كان سبب|من قال|من ذكر|عما كان من أمر", c) and c not in heads: heads.append(c)
            elif not first and l.startswith("# ") and len(c.split()) > 7 and not re.match("(ثم |و)*(دخلت )?(سنة|السنة) |ذكر ", c): first = c
        w = first.split()
        out.setdefault(y, {})[key] = [*(pg[i + 1] or (0, 0)), " ".join(w[:38]) + ("…" if len(w) > 38 else ""), heads[:24]]
    KEEP[key] = (f, A, L, pg)
    ys = [y for _, y in A]; print(key, len(ys), ys[0], ys[-1], "missing", [y for y in range(lo, hi + 1) if y not in ys][:60], "rejected", len(rep.get(key, [])), rep.get(key, [])[:14])
json.dump(out, open("data/annals.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
for y in (): print(y, json.dumps(out.get(y), ensure_ascii=False)[:1500])

# ---- أوائل الشهور كما نص عليها المؤرخون: «المحرم أوله يوم الأحد» ----
MON = [("المحرم|محرم",1),("صفر",2),("ربيع الاول",3),("ربيع الاخر|ربيع الثاني",4),("جمادي الاولي|جمادي الاول",5),("جمادي الاخره|جمادي الثانيه|جمادي الاخر|جمادي الثاني",6),("رجب",7),("شعبان",8),("رمضان",9),("شوال",10),("ذي القعده|ذو القعده",11),("ذي الحجه|ذو الحجه|الحجه",12)]
MI = {n: k for a, k in MON for n in a.split("|")}; WD = {"الاحد":0,"الاثنين":1,"الثلاثاء":2,"الثلثاء":2,"الاربعاء":3,"الخميس":4,"الجمعه":5,"السبت":6}
RX = re.compile(r"(?<!\w)(" + "|".join(sorted(MI, key=len, reverse=True)) + r")( (الحرام|الفرد|المعظم|المكرم|المبارك|سنه \w+( \w+){0,4}))?[ :،.-]*(اوله|استهل|اهل|واستهل)( هلاله)?( (ب)?يوم| ب)? ?(الاحد|الاثنين|الثلاثاء|الثلثاء|الاربعاء|الخميس|الجمعه|السبت)(?!\w)")
LEAP = {2,5,7,10,13,16,18,21,24,26,29}
def h2j(y, m): c, r = divmod(y - 1, 30); return 1948440 + c * 10631 + r * 354 + sum(q <= r for q in LEAP) + 29 * (m - 1) + m // 2
def firsts(key, f, A, L, pg):
    res, bad = [], []
    for a, (i, y) in enumerate(A):
        for n in range(i, A[a + 1][0] if a + 1 < len(A) else len(L)):
            for m in RX.finditer(nz(clean(L[n]))):
                mo, w = MI[m[1]], WD[m[9]]; k = (w - (h2j(y, mo) + 1)) % 7; k = k - 7 if k > 3 else k
                (res if abs(k) <= 2 else bad).append([y, mo, w, k, key, *(pg[n] or (0, 0))])
    return res, bad
ALL, BAD = [], []
for key in "NSJ":
    r, b = firsts(key, *KEEP[key]); ALL += r; BAD += b; print(key, len(r), "خارج يومين", len(b), b[:6])
seen = {}
for r in ALL: seen.setdefault((r[0], r[1], r[4]), r)
ALL = sorted(seen.values()); json.dump(ALL, open("data/month-firsts.json", "w"), separators=(",", ":"))
from collections import Counter
print(len(ALL), Counter(r[3] for r in ALL), Counter(r[0] // 100 for r in ALL), ALL[:5])
D2 = {}
for r in ALL: D2.setdefault((r[0], r[1]), {})[r[4]] = r[3]
print("شهور لها شاهدان", sum(len(v) > 1 for v in D2.values()), "مختلفة", [(k, v) for k, v in D2.items() if len(set(v.values())) > 1][:10])
