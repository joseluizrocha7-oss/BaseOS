import json
from pathlib import Path

from graphify.analyze import god_nodes, surprising_connections, suggest_questions
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.diagnostics import diagnose_extraction, format_diagnostic_report
from graphify.export import to_json
from graphify.report import generate

root = Path(__file__).parent
out = root / "graphify-out"
extraction = json.loads((out / ".graphify_extract.json").read_text(encoding="utf-8"))
detection = json.loads((out / ".graphify_detect.json").read_text(encoding="utf-8"))

graph = build_from_json(extraction, root=str(root), directed=False)
if graph.number_of_nodes() == 0:
    raise SystemExit("ERROR: Graph is empty")

communities = cluster(graph)
cohesion = score_all(graph, communities)
gods = god_nodes(graph)
surprises = surprising_connections(graph, communities)
labels = {cid: f"Community {cid}" for cid in communities}
questions = suggest_questions(graph, communities, labels)

if not to_json(graph, communities, str(out / "graph.json")):
    raise SystemExit("ERROR: refused to shrink graph.json")

report = generate(
    graph,
    communities,
    cohesion,
    labels,
    gods,
    surprises,
    detection,
    {"input": 0, "output": 0},
    str(root),
    suggested_questions=questions,
)
(out / "GRAPH_REPORT.md").write_text(report, encoding="utf-8")
(out / ".graphify_analysis.json").write_text(
    json.dumps(
        {
            "communities": {str(k): v for k, v in communities.items()},
            "cohesion": {str(k): v for k, v in cohesion.items()},
            "gods": gods,
            "surprises": surprises,
            "questions": questions,
        },
        indent=2,
        ensure_ascii=False,
    ),
    encoding="utf-8",
)

print(
    f"Graph: {graph.number_of_nodes()} nodes, "
    f"{graph.number_of_edges()} edges, {len(communities)} communities"
)
summary = diagnose_extraction(extraction, directed=False, root=str(root))
print(format_diagnostic_report(summary))
