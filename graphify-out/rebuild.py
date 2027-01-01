"""Rebuild the local symbol index with Graphify 0.9.107. No project code is imported."""
import json
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from graphify.build import build_from_json
from graphify.extract import extract

ROOT = Path(__file__).resolve().parents[1]
FILES = """
src/App.tsx
src/components/CartDrawer.tsx
src/components/ExcelUpload.tsx
src/components/Layout.tsx
src/components/ProductCard.tsx
src/hooks/useCart.ts
src/pages/Admin.tsx
src/pages/Cart.tsx
src/pages/Home.tsx
src/pages/ProductDetail.tsx
src/pages/Products.tsx
""".splitlines()[1:]
paths = [ROOT / name for name in FILES]
for path in paths:
    if not path.is_file() or path.resolve() != path or not path.is_relative_to(ROOT) or ".." in path.parts:
        raise ValueError(f"Check the source list at {path.name}")

with TemporaryDirectory() as scratch:
    data = extract(paths, root=ROOT, cache_root=Path(scratch), parallel=False)
graph = build_from_json(data, root=ROOT, directed=True)
lines = {name: len((ROOT / name).read_text(encoding="utf-8").splitlines()) for name in FILES}


def located(row):
    loc = re.fullmatch(r"L([1-9][0-9]*)", row.get("source_location") or "")
    return loc and int(loc[1]) <= lines.get(row.get("source_file"), 0)


# Keep identifiers and line references only. Drop comments, snippets and external targets.
nodes = []
for key, node in sorted(graph.nodes(data=True)):
    if located(node) and re.fullmatch(r"[\w.$/<>-]+(?:\(\))?", node["label"]):
        nodes.append(dict(id=key, label=node["label"], file_type="code",
                          source_file=node["source_file"], source_location=node["source_location"]))
ids = {node["id"] for node in nodes}
links = []
for src, dst, edge in sorted(graph.edges(data=True)):
    if src in ids and dst in ids and src != dst and located(edge) and edge.get("confidence") == "EXTRACTED":
        links.append(dict(source=src, target=dst, relation=edge["relation"], confidence="EXTRACTED",
                          source_file=edge["source_file"], source_location=edge["source_location"]))
if not links:
    raise ValueError("No source links found. Check the source list and Graphify version.")
result = dict(directed=True, multigraph=False, graph={"schema_version": 1}, nodes=nodes, links=links)
target = Path(__file__).with_name("graph.json")
target.write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2) + "\n", encoding="utf-8")
print(f"{len(nodes)} nodes and {len(links)} links")
