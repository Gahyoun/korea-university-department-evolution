"""Add annual AcademyInfo labels to an existing alluvial snapshot. Standard library only."""
import argparse
from collections import Counter, defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re
import shutil
import sqlite3
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
FIELDS = json.loads((ROOT / "build/english_fields.json").read_text(encoding="utf-8"))
METHODS = ("same_year_code", "same_year_name", "same_year_consensus", "reference_only", "unresolved")
QUERY = """
SELECT r.record_id, r.canonical_school, r.year, r.school_ko, r.school_en,
       r.dept_ko, r.dept_en, r.dept_en_reference, r.reference_year, r.match_method,
       r.present, r.status, r.broad, r.sub, r.branch, r.day_night, r.school_area,
       r.dept_area_detail, r.college_name, r.school_code, r.dept_code, r.characteristic,
       r.excel_row, n.local_id
FROM department_year r LEFT JOIN nodes n ON n.node_id = r.node_id
ORDER BY r.record_id
"""


def write(path, obj):
    path.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def normalize(s):
    return re.sub(r"\s+", " ", unicodedata.normalize("NFKC", s).casefold()).strip()


def differences(links, mapped):
    """Conservative textual differences across adjacent, unbranched graph edges."""
    outs = Counter(link[0] for link in links)
    ins = Counter(link[1] for link in links)
    changes = []
    for a, b, kind, _, transfer in links:
        if (kind not in (0, 3) or transfer or outs[a] != 1 or ins[b] != 1
                or len(mapped[a]) != 1 or len(mapped[b]) != 1):
            continue
        i, s = mapped[a][0]
        j, t = mapped[b][0]
        if t['year'] != s['year'] + 1 or any(s[col] != t[col] for col in
                ("school_ko", "branch", "day_night", "characteristic")):
            continue
        if any(s[col] and t[col] and s[col] != t[col] for col in
               ("school_code", "school_area", "dept_area_detail")):
            continue
        ko = normalize(s['dept_ko']) != normalize(t['dept_ko'])
        en = None
        if s['dept_en'] and t['dept_en']:
            en = normalize(s['dept_en']) != normalize(t['dept_en'])
        if not en and not ko:
            continue
        codes = None
        if s['dept_code'] and t['dept_code']:
            codes = s['dept_code'] == t['dept_code']
        if not ko and codes is False:
            continue
        event = ("en" if not ko else "both" if en else "ko" if en is False else "unknown")
        changes.append([i, j, event, kind, codes])
    return sorted(changes, key=lambda c: (c[1], c[0]))


def build(database, out):
    db = sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    db.execute("BEGIN")
    index = json.loads((out / "alluvial/_index.json").read_text(encoding="utf-8"))
    graph_of = {}
    names = defaultdict(Counter)
    records = defaultdict(list)
    counts = Counter()
    for graph, key in db.execute("select distinct graph_school,school from nodes"):
        assert key not in graph_of
        graph_of[key] = graph
    assert set(graph_of.values()) == {e['school'] for e in index['schools']}
    for r in db.execute(QUERY):
        key = r["canonical_school"]
        if key not in graph_of:
            assert not r["present"]
            counts['out_of_scope'] += 1
            continue
        records[graph_of[key]].append(r)
        if r["present"] and r["school_en"]:
            names[key][(r["year"], r["school_en"])] += 1

    def school_label(key):
        choices = names[key]
        if choices:
            year, en = max(choices, key=lambda x: (x[0], choices[x], x[1]))
            return en, year
        assert key == "경북외국어대학교", key
        return "Gyeongbuk University of Foreign Studies", None

    directory = out / "alluvial-en"
    directory.mkdir(exist_ok=True)
    entries = []
    for school in index["schools"]:
        key = school["school"]
        original = (out / school["file"]).read_bytes()
        graph = json.loads(original)
        nodes = db.execute("""SELECT local_id,year,dept,sub,broad,msz,band FROM nodes
                           WHERE graph_school=? ORDER BY local_id""", [key]).fetchall()
        assert graph['school'] == key and len(nodes) == len(graph['nodes']) == school['n']
        for i, (n, m) in enumerate(zip(graph['nodes'], nodes)):
            assert (i, *n[:5], n[7]) == tuple(m), (key, i)
        counts['nodes'] += len(nodes)
        mapped = defaultdict(list)
        labels, rows, aliases = {}, [], set()
        for r in records[key]:
            node = r['local_id']
            method = METHODS.index(r['match_method'])
            assert (method < 3) == bool(r['dept_en'])
            assert (method == 3) == bool(r['dept_en_reference'])
            assert not r["sub"] or r["sub"] in FIELDS
            if r["present"]:
                counts['active'] += 1
                counts[r["match_method"]] += 1
                if node is None:
                    counts['unplotted'] += 1
                else:
                    assert graph['nodes'][node][0] == r['year']
                    mapped[node].append((len(rows), r))
                aliases.update([r["school_ko"], r["school_en"], r["canonical_school"]])
            else:
                assert node is None
                counts['inactive'] += 1
            label = (r["dept_ko"], r["dept_en"] or r['dept_en_reference'], method,
                     r['reference_year'], r['school_ko'], r['school_en'], r['broad'], r['sub'],
                     r['branch'], r['day_night'], r['dept_area_detail'] or r['school_area'],
                     r['college_name'], r['school_code'], r['dept_code'])
            rows.append([r["year"], node, labels.setdefault(label, len(labels)),
                         r["status"], r["present"], r["excel_row"]])
        assert len(mapped) == len(nodes)
        diffs = differences(graph["links"], mapped)
        counts.update('change_' + c[2] for c in diffs)
        events = []
        for pred, date, kind, url, year in db.execute("""SELECT predecessor, effective_date,
                type, source_url, graph_year FROM school_evidence
                WHERE successor=? ORDER BY effective_date,predecessor""", [key]):
            assert url.startswith("https://")
            events.append([pred, date, kind, url, year])
            aliases.add(pred)
        name, name_year = school_label(key)
        band_names = [school_label(b['name'])[0] for b in graph['bands']]
        file = 'alluvial-en/' + Path(school["file"]).name
        entries.append(dict(school=key, name=name, name_year=name_year, graph=school["file"],
                            file=file, aliases=sorted(aliases - {None, key, name})))
        write(out / file, dict(school=key, sha256=sha256(original).hexdigest(),
                               bands=band_names, evidence=events, labels=list(labels),
                               rows=rows, changes=diffs))
    retrieved = sorted({r[0] for r in db.execute("select distinct retrieved_date from requests")})
    books = {yr: [sheet, digest] for yr, sheet, digest in db.execute(
        "SELECT year, sheet_name, sha256 FROM workbooks ORDER BY year")}
    write(directory / '_index.json', dict(years=index['years'], schools=entries, fields=FIELDS,
                                          retrieved=retrieved, workbooks=books, counts=dict(counts)))
    print(len(entries), "schools", dict(counts))


def validate_snapshot(out):
    """Check every published link and count without requiring the source database."""
    index = json.loads((out / "alluvial-en/_index.json").read_bytes())
    graphs = json.loads((out / "alluvial/_index.json").read_bytes())
    assert [(e["school"], e["graph"]) for e in index["schools"]] == [
        (e["school"], e["file"]) for e in graphs["schools"]]
    assert index["fields"] == FIELDS
    counts = Counter()
    sources = set()
    for e in index["schools"]:
        raw = (out / e["graph"]).read_bytes()
        graph = json.loads(raw)
        d = json.loads((out / e["file"]).read_bytes())
        assert graph["school"] == d["school"] == e["school"]
        assert sha256(raw).hexdigest() == d["sha256"], e["school"]
        nodes = graph["nodes"]
        edges = {(a,b,k) for a,b,k,_,_ in graph["links"]}
        counts["nodes"] += len(nodes)
        assigned = set()
        for y, node, lid, status, active, row in d["rows"]:
            assert (y, row) not in sources
            sources.add((y, row))
            label = d["labels"][lid]
            assert len(label) == 14 and label[0] and (label[2] == 4) == (not label[1])
            assert label[2] != 3 or (label[3] and label[3] != y)
            if active:
                counts["active"] += 1
                counts[METHODS[label[2]]] += 1
                if node is None:
                    counts["unplotted"] += 1
                else:
                    assigned.add(node)
                    assert nodes[node][0] == y
            else:
                assert node is None
                counts["inactive"] += 1
        assert assigned == set(range(len(nodes)))
        for i,j,t,k,codes in d["changes"]:
            a,b = d["rows"][i],d["rows"][j]
            assert b[0] == a[0]+1 and (a[1],b[1],k) in edges
            assert t in ("en", "ko", "both", "unknown")
            if t != "unknown":
                assert all(d["labels"][r[2]][2] < 3 for r in (a,b))
            counts["change_" + t] += 1
    assert counts == Counter({k:v for k,v in index["counts"].items() if k != "out_of_scope"})
    print("OK · English lineages ·", len(index["schools"]), "schools ·", len(sources), "source rows")


def copy_snapshot(out):
    """Fail on stale graph IDs rather than attaching labels to different nodes."""
    index = json.loads((ROOT / 'alluvial-en/_index.json').read_text(encoding='utf-8'))
    graph_index = json.loads((out / 'alluvial/_index.json').read_text(encoding='utf-8'))
    assert [e['school'] for e in index['schools']] == [e['school'] for e in graph_index['schools']]
    for e in index['schools']:
        payload = json.loads((ROOT / e['file']).read_bytes())
        if sha256((out / e['graph']).read_bytes()).hexdigest() != payload['sha256']:
            raise ValueError("Graph changed for " + e['school'] + ". Supply a matching ENGLISH_DB.")
    if out != ROOT:
        shutil.copytree(ROOT / "alluvial-en", out / "alluvial-en", dirs_exist_ok=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path, help="directory containing alluvial/")
    parser.add_argument("--db", type=Path, help="read-only annual department database. Omit to verify the snapshot")
    args = parser.parse_args()
    target = args.out.resolve()
    if args.db:
        build(args.db, target)
    else:
        copy_snapshot(target)
    validate_snapshot(target)
    if target != ROOT:
        shutil.copyfile(ROOT / "alluvial-en.html", target / "alluvial-en.html")
