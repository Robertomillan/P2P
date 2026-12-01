"""Confere se o numero da versao do jogo e igual em todos os lugares.

Uso (na pasta do projeto):  python -I tools/check_versions.py
Sai com codigo 1 se algo divergir. A versao do jogo e o numero inteiro N (ex.: 121);
package.json e Android usam 0.N.0. versionCode do Android NAO e checado: ele so
pode crescer em relacao ao APK/AAB ja instalado ou publicado (decisao manual).
"""
import json, re, sys, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
dist = root / "dist"
html = (dist / "index.html").read_text(encoding="utf-8")
sw = (dist / "sw.js").read_text(encoding="utf-8")

found = {
    "index.html abertura (intro-version)": re.search(r'intro-version">v(\d+)<', html),
    "index.html rodape (VERSAO)": re.search(r"VERS\u00c3O (\d+)", html),
    "sw.js nome do cache": re.search(r"CACHE='push-to-pass-v(\d+)", sw),
}
values = {k: m.group(1) if m else None for k, m in found.items()}

pkg = json.loads((root / "package.json").read_text(encoding="utf-8"))["version"]
gradle = re.search(r'versionName "([^"]+)"', (root / "android/app/build.gradle").read_text(encoding="utf-8"))
values["package.json"] = pkg
values["android versionName"] = gradle.group(1) if gradle else None

def norm(v):
    if v is None:
        return None
    m = re.fullmatch(r"0\.(\d+)\.0", v)
    return m.group(1) if m else v

target = values["index.html abertura (intro-version)"]
bad = 0
for k, v in values.items():
    n = norm(v)
    flag = "ok " if n == target else "ERRO"
    bad += n != target
    print(f"{flag} {k}: {v}")
print("versao do jogo:", target)
sys.exit(1 if bad else 0)
