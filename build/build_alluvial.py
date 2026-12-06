# -*- coding: utf-8 -*-
"""
lineage.json -> out/alluvial/ (per-school compact JSON) + out/alluvial.html (viewer)
"""
import json, os, collections

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "out")
ADIR = os.path.join(OUT, "alluvial")

VIEWS = [
    ("alluvial.html", "msz", "학과 계보",
     "2014–2026년 대학별 학과의 신설·통합·분리·폐지 흐름입니다. 노드 높이는 학과·학부에 묶인 전공 수입니다. 계보의 ‘폐지’는 후속 연결이 확인되지 않은 경우로, 실제 폐과 여부는 공시 상태를 확인해야 합니다."),
    ("faculty.html", "ft", "전임교원 계보",
     "2015–2025년 대학별 학과 계보입니다. 노드 높이는 전임교원 수이며, 회색 노드는 교원 수 미상입니다."),
]

def render(template, mode, title, sub):
    current = ' aria-current="page"'
    language = ' <a href="alluvial-en.html" hreflang="en" lang="en" id="english" style="font-size:1.6rem;vertical-align:middle">English →</a>'
    init = """  const exact=INDEX.schools.find(s=>s.school===qp.get("school"));
  if(exact)startFile=sel.value=exact.file;
  $("q").value=qp.get("q")||"";
  function syncEnglish(){
    const school=INDEX.schools.find(s=>s.file===sel.value);
    if(!school)return;
    const query=new URLSearchParams({school:school.school});
    if($("broad").value!=="ALL")query.set("broad",$("broad").value);
    if($("q").value)query.set("q",$("q").value);
    $("english").href="alluvial-en.html?"+query;
  }
  sel.addEventListener("change",syncEnglish);
  $("broad").addEventListener("change",syncEnglish);
  $("q").addEventListener("input",syncEnglish);
  syncEnglish();
"""
    return (template.replace("__SIZE_MODE__", mode)
                    .replace("__LANGUAGE__", language if mode == "msz" else "")
                    .replace("__LANGUAGE_INIT__", init if mode == "msz" else "")
                    .replace("__PAGE_TITLE__", title)
                    .replace("__PAGE_SUB__", sub)
                    .replace("__DEPARTMENT_CURRENT__", current if mode == "msz" else "")
                    .replace("__FACULTY_CURRENT__", current if mode == "ft" else ""))

def slug(s):
    return "".join(c if c.isalnum() else "_" for c in s)

def main():
    with open(os.path.join(ROOT, "data", "lineage.json"), encoding="utf-8") as f:
        L = json.load(f)
    os.makedirs(ADIR, exist_ok=True)
    meta = L["meta"]
    index = []
    KIND = {"cont": 0, "merge": 1, "split": 2, "soft": 3}
    for school, d in L["schools"].items():
        # nodes -> [year, dept, sub, broad, msz, evcode, members]
        # evcode bits: new=1 merge=2 split=4 dead=8 cross=16
        nodes = []
        for n in d["nodes"]:
            ev = set(n["event"])
            code = ((1 if "new" in ev else 0) | (2 if "merge" in ev else 0) |
                    (4 if "split" in ev else 0) | (8 if "dead" in ev else 0) |
                    (16 if "cross" in ev else 0))
            mem = n["members"] if n["msz"] > 1 else []
            nodes.append([n["year"], n["dept"], n["sub"], n["broad"], n["msz"], code, mem,
                          n.get("band", 0), n.get("ft"), n.get("fte")])
            # [8]=전임교원 수(교수, null 가능) · [9]=ft 출처(0 관측 / 1 계보추정 / null 미상)
        # links -> [s, t, kind, cross, crossBand]
        links = [[l["s"], l["t"], KIND.get(l["k"], 3), l["x"], l.get("xb", 0)] for l in d["links"]]
        obj = {
            "school": school,
            "years": d["years"],
            "nodes": nodes,
            "links": links,
            "deaths": d["deaths"],
            "bands": d["bands"],
            "base2014": d["base2014"],
        }
        fn = slug(school) + ".json"
        with open(os.path.join(ADIR, fn), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
        total = sum(d["n_active_by_year"].values())
        # 교수 총원: 최신 교수데이터 연도(2025) band0 합
        ftcur = round(sum(n["ft"] for n in d["nodes"]
                          if n.get("band", 0) == 0 and n["year"] == 2025 and n.get("ft")), 0)
        has_ft = any(n.get("ft") for n in d["nodes"])
        index.append({
            "school": school, "file": "alluvial/" + fn,
            "y0": d["years"][0], "y1": d["years"][-1],
            "n": len(d["nodes"]), "base": d["base2014"],
            "trib": [b["name"] for b in d["bands"]],
            "cur": d["n_active_by_year"].get(str(meta["years"][-1]), 0),
            "ftcur": ftcur, "hasft": has_ft,
        })
    index.sort(key=lambda x: x["school"])   # 가나다순
    with open(os.path.join(ADIR, "_index.json"), "w", encoding="utf-8") as f:
        json.dump({"years": meta["years"], "schools": index}, f, ensure_ascii=False)
    # write viewer html — 하나의 템플릿에서 크기 모드만 바꿔 두 페이지 생성(데이터 공유)
    with open(os.path.join(HERE, "alluvial_template.html"), encoding="utf-8") as f:
        tpl = f.read()
    for page, mode, title, sub in VIEWS:
        with open(os.path.join(OUT, page), "w", encoding="utf-8") as f:
            f.write(render(tpl, mode, title, sub))
    n_ft = sum(1 for s in index if s.get("hasft"))
    print("schools:", len(index), "| 교수데이터 학교:", n_ft, "| pages: alluvial.html, faculty.html")

if __name__ == "__main__":
    main()
