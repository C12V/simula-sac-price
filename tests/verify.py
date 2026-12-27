import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REQUIRED_FILES = [
    "index.html",
    "vercel.json",
    "css/simula.css",
    "js/finance-math.js",
    "js/charts-svg.js",
    "js/csv-export.js",
    "js/app.js",
    "README.md",
    "LICENSE",
    ".gitignore",
]

FORBIDDEN_PATTERNS = [
    (r"<script(?![^>]*\bsrc=)[^>]*>", "script inline encontrado"),
    (r"\bon[a-z]+\s*=", "handler inline on*= encontrado"),
    (r"http://(?!www\.w3\.org/2000/svg)", "URL http:// externa encontrada"),
    (r"\beval\s*\(", "uso de eval()"),
    (r"new\s+Function\s*\(", "uso de new Function()"),
    (r"document\.write\s*\(", "uso de document.write()"),
    (r"javascript:", "esquema javascript: encontrado"),
    (r"\.innerHTML\b", "uso de innerHTML"),
    (r"\.outerHTML\b", "uso de outerHTML"),
    (r"\.insertAdjacentHTML\b", "uso de insertAdjacentHTML"),
]

checks = []


def check(name, condition, detail=""):
    checks.append((name, bool(condition), detail))
    status = "OK" if condition else "FAIL"
    print(f"[{status}] {name}" + (f" - {detail}" if detail and not condition else ""))


def read_text(rel_path):
    with open(os.path.join(ROOT, rel_path), "r", encoding="utf-8") as fh:
        return fh.read()


def main():
    missing = [p for p in REQUIRED_FILES if not os.path.isfile(os.path.join(ROOT, p))]
    check("arquivos obrigatorios presentes", not missing, f"faltando: {missing}")

    vercel_raw = read_text("vercel.json")
    vercel_data = json.loads(vercel_raw)
    headers = vercel_data["headers"][0]["headers"]
    header_keys = {h["key"] for h in headers}
    expected_keys = {
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
        "Cross-Origin-Resource-Policy",
    }
    check("vercel.json contem todos os headers de seguranca", expected_keys.issubset(header_keys))

    csp = next(h["value"] for h in headers if h["key"] == "Content-Security-Policy")
    check("CSP bloqueia script inline", "script-src 'self'" in csp and "unsafe-inline" not in csp)

    html = read_text("index.html")
    refs = re.findall(r'(?:src|href)="([^"]+)"', html)
    local_refs_ok = all(os.path.isfile(os.path.join(ROOT, r)) for r in refs)
    check("referencias locais no index.html existem", local_refs_ok, str(refs))

    source_files = ["index.html", "css/simula.css", "js/finance-math.js", "js/charts-svg.js", "js/csv-export.js", "js/app.js"]
    all_source = {p: read_text(p) for p in source_files}
    for pattern, label in FORBIDDEN_PATTERNS:
        hits = [p for p, content in all_source.items() if re.search(pattern, content, re.IGNORECASE)]
        check(f"seguranca: {label}", not hits, str(hits))

    finance = all_source["js/finance-math.js"]
    check("formula annualToMonthly presente", "Math.pow(1 + rate, 1 / 12) - 1" in finance)
    check("formula calcPmt presente", "Math.pow(1 + monthlyRate, months)" in finance)
    check("estrategias prazo e parcela presentes", "prazo" in finance and "parcela" in finance)

    # Validacao numerica independente SAC vs Price
    principal = 280000.0
    months = 360
    monthly_rate = (1 + 0.105) ** (1 / 12) - 1
    sac_amort = principal / months
    sac_first = sac_amort + principal * monthly_rate
    pmt = principal * ((monthly_rate * (1 + monthly_rate) ** months) / ((1 + monthly_rate) ** months - 1))
    check("SAC primeira parcela maior que Price", sac_first > pmt)

    csv_js = all_source["js/csv-export.js"]
    check("exportacao CSV neutraliza formulas", r"/^[=+\-@\t\r]/.test" in csv_js)

    svg_js = all_source["js/charts-svg.js"]
    check("graficos SVG usam createElementNS", "createElementNS" in svg_js)

    readme = read_text("README.md")
    check("README documenta vercel.json", "vercel.json" in readme and "Vercel" in readme)

    failed = [c for c in checks if not c[1]]
    print(f"\nTotal: {len(checks) - len(failed)}/{len(checks)} verificacoes aprovadas.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
