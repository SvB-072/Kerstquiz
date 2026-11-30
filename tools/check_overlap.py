import json, re, itertools, difflib, unicodedata, sys, os
CONTENT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "content")
def norm(s): return re.sub(r"[^a-z0-9 ]","",unicodedata.normalize("NFD",str(s).lower()).encode("ascii","ignore").decode()).strip()
def load(n):
    d=json.load(open(os.path.join(CONTENT, f"{n}.json"), encoding="utf-8"))
    out=[]
    for ri,r in enumerate(d["rounds"],1):
        for qi,q in enumerate(r["questions"],1):
            ans = q["options"][q["answer"]] if q["type"]=="mc" else q.get("answer","")
            out.append((f"{n} R{ri}V{qi}",q["q"],str(ans)))
    return out
a,b=load("familie1"),load("familie2")
bad=0
stop=set("de het een van in op en is wat welk welke hoe hoeveel wie die dat met voor aan zijn heet naar uit te bij als er ook of niet".split())
def kw(t): return {w for w in norm(t).split() if w not in stop and len(w)>3}
for (ia,qa,aa),(ib,qb,ab) in itertools.product(a,b):
    r=difflib.SequenceMatcher(None,norm(qa),norm(qb)).ratio()
    same_ans = norm(aa)==norm(ab) and len(norm(aa))>3
    share=len(kw(qa)&kw(qb))
    if r>0.55 or same_ans or share>=3:
        bad+=1; print(f"! {ia} vs {ib} sim={r:.2f} sameAns={same_ans} kw={sorted(kw(qa)&kw(qb))}\n   {qa}\n   {qb}")
print("mogelijke overlap:",bad)
# interne dubbele antwoorden
for n,l in (("familie1",a),("familie2",b)):
    seen={}
    for i,q,an in l:
        k=norm(an)
        if len(k)>3 and k in seen: print("zelfde antwoord binnen",n,seen[k],i,an)
        seen[k]=i
