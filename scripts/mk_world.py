"""يبني data/world-events.json من scripts/world.tsv: صفحة ويكيبيديا|التاريخ (j في آخره = يولياني)|العنوان|النوع"""
import json, re
J = []
for l in open("scripts/world.tsv", encoding="utf8"):
    t, d, h, k = l.rstrip("\n").split("|"); n = [int(x) for x in re.findall(r"\d+", d)]; n += [0] * (3 - len(n))
    J.append([*n, int(d.endswith("j") or tuple(n) < (1582, 10, 5)), h, k, t.replace(" ", "_")])
json.dump(J, open("data/world-events.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
