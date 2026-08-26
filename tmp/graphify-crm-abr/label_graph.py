import json
from pathlib import Path

from graphify.analyze import suggest_questions
from graphify.build import build_from_json
from graphify.export import to_json
from graphify.report import generate

root = Path(__file__).parent
out = root / "graphify-out"
extraction = json.loads((out / ".graphify_extract.json").read_text(encoding="utf-8"))
detection = json.loads((out / ".graphify_detect.json").read_text(encoding="utf-8"))
analysis = json.loads((out / ".graphify_analysis.json").read_text(encoding="utf-8"))

labels = {
    0: "Shared Data Utilities",
    1: "Funnel Domain Model",
    2: "Lead Workflow Actions",
    3: "User Management Actions",
    4: "Authorization and Sessions",
    5: "Guard Verification Script",
    6: "AI Lead Analysis",
    7: "Pipeline Kanban",
    8: "Lead Intake API",
    9: "CSV Material Importer",
    10: "Select UI Component",
    11: "Dashboard Reporting",
    12: "Commissions and Renewals",
    13: "Team Management UI",
    14: "Table UI Component",
    15: "Card UI Component",
    16: "Carrier Management",
    17: "Executive Dashboard",
    18: "Project Financial Metrics",
    19: "WhatsApp Communication",
    20: "ESLint Configuration",
    21: "Pricing Table Actions",
    22: "Account Password UI",
    23: "Financial Page",
    24: "Lead Detail Page",
    25: "Renewals Page",
    26: "Root Layout Metadata",
    27: "Leads Listing Page",
    28: "Pricing Tables Page",
    29: "Login Page",
    30: "Automatic Refresh",
    31: "Navigation Sidebar",
    32: "Carriers Page",
    33: "Print and Share",
    34: "Badge UI Component",
    35: "Button UI Component",
    36: "Spreadsheet Sync",
    37: "Password Utilities",
    38: "Routing Middleware",
    39: "Next Configuration",
    40: "Next Environment Types",
    41: "PostCSS Configuration",
    42: "Authentication API Route",
    43: "Authenticated App Shell",
    44: "Application Index Route",
    45: "Report Print Button",
    46: "Input UI Component",
    47: "Switch UI Component",
    48: "Textarea UI Component",
    49: "Authentication Client",
    50: "Brand Constants",
    51: "Class Name Utilities",
    52: "Drizzle Configuration",
    53: "Auth Client Exports",
}

graph = build_from_json(extraction, root=str(root), directed=False)
communities = {int(k): v for k, v in analysis["communities"].items()}
cohesion = {int(k): v for k, v in analysis["cohesion"].items()}
questions = suggest_questions(graph, communities, labels)
report = generate(
    graph,
    communities,
    cohesion,
    labels,
    analysis["gods"],
    analysis["surprises"],
    detection,
    {"input": 0, "output": 0},
    str(root),
    suggested_questions=questions,
)
(out / "GRAPH_REPORT.md").write_text(report, encoding="utf-8")
(out / ".graphify_labels.json").write_text(
    json.dumps({str(k): v for k, v in labels.items()}, ensure_ascii=False),
    encoding="utf-8",
)
if not to_json(graph, communities, str(out / "graph.json"), community_labels=labels):
    raise SystemExit("ERROR: refused to shrink graph.json")
print("Report updated with community labels")
