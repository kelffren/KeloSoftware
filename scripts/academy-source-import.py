"""Import pinned, MIT-licensed LMS source snapshots for isolated engineering review.
No vendor code is executed; assets without verified rights are listed, not copied.
"""
import hashlib
import json
import pathlib
import re
import subprocess
import tarfile
import tempfile

SOURCES = [
    ("mdwt/headless-lms", "9c484435e6b9d2a854eff91b0a6f740de3bf662b", "f7bb0858a35b47d8c77d9d386d84c4f4a9c286d1"),
    ("Selleo/mentingo", "e09759f22a7edf17c03cc89a95d6f80bf3eff57d", "28625a802002f7564564b9f7c5ca5e02facad9f8"),
    ("euron-sde-team/euron-open-lms", "612cbe22461c58b99e44ddf8413eb7b49fe7f5c6", "046476bafb782aaacbd90771d81bd869b3c1f504"),
    ("euron-sde-team/euron-open-multi-tenant-lms", "0ff040b89f0424e6070b71621ed914d4c9ca7eaf", "d731ea7e04509087cc5a3b6f9a1744591f9d32aa"),
    ("kocherm/paper-lms", "543c3417892c3768a5d2a70a5e3cbe2f680623ee", "a49ac107ac82702bbc5ef6df7cf9bae7a31ab04b"),
    ("sanidhyy/duolingo-clone", "d55da9588f92f08b3c704bd7efbf0bf131c0e5ca", "8d0f5f0c2b21dd054e97bc52aa91ab1700308cc7"),
    ("guillermoscript/lms-front", "f7f2b6ad8efe93d992f7f965eb04171c31e27b6e", "6468d0d29304dfbf63ea191a4a07c43cb954f126"),
]
ROOT = pathlib.Path("Tecnologías para Despiezar")
TEXT_EXT = set(".ts .tsx .js .jsx .mjs .cjs .css .scss .sass .less .html .htm .vue .svelte .go .rs .py .sql .graphql .gql .json .yaml .yml .toml .md .mdx .txt .sh .bash .prisma .xml .ini .conf .lock .dockerfile .tf .hcl .proto .java .kt .php .rb .c .h .cpp .cs .ps1".split())
GROUPS = {
    "learning": r"lesson|curricul|course|progress|enroll|entitlement",
    "assessment": r"quiz|exam|assessment|rubric|grade|competenc",
    "media": r"player|video|media|caption|pdf|epub|hls",
    "authoring": r"editor|author|builder|designer|instructor",
    "commerce": r"payment|billing|checkout|subscription|pricing",
    "gamification": r"certificate|badge|streak|achievement|gamif|flashcard",
    "intelligence": r"assistant|tutor|ai[-_./]|adaptive|recommend",
    "visual": r"\.(css|scss|sass|less|tsx|jsx|vue|svelte|svg)$",
}
def git(*args, cwd=None):
    return subprocess.check_output(["git", *args], cwd=cwd)
def rules():
    if not hasattr(rules, "cache"):
        rules.cache = json.loads(subprocess.check_output(["node", "scripts/visual/decide.mjs", "--rules"], text=True))
    return rules.cache
def reason(path, size, repo=""):
    p = pathlib.PurePosixPath(path)
    n = p.name.lower()
    parts = {x.lower() for x in p.parts}
    if p.is_absolute() or ".." in p.parts or "\\" in path:
        return "unsafe-path"
    if parts & {".git", ".github", ".agents", ".claude", ".cursor", "node_modules", "vendor", ".next", "dist", "build"}:
        return "tooling-or-generated"
    if n.startswith(".env") or n in {".npmrc", ".netrc", ".gitconfig", ".gitattributes"} or p.suffix.lower() in {".pem", ".key", ".p12", ".pfx", ".db", ".sqlite", ".sqlite3"}:
        return "configuration-or-secret-risk"
    if n.startswith(("license", "licence", "notice", "copying", "copyright")):
        return None
    if size > 5_000_000:
        return "oversize"
    policy = rules()
    ext = p.suffix.lower()
    if n in {x.lower() for x in policy["denyNames"]} or n.startswith("github."):
        return "trademark"
    if ext in set(policy["audioExt"]):
        return "audio-license-unknown"
    if ext == ".svg" and repo == policy["lingoRepo"] and n in {x.lower() for x in policy["kenneySvg"] + policy["flagpackSvg"]}:
        return None
    if ext == ".svg" or ext in set(policy["visualExt"]):
        return "visual-license-unknown"
    if ext in TEXT_EXT or n in {"dockerfile", "makefile", "go.mod", "go.sum", ".gitignore", ".editorconfig"}:
        return None
    return "binary-or-unknown-rights"

def import_source(repo, sha, license_blob, dest):
    """Importa el snapshot. Si la carpeta ya existe, solo añade archivos que ahora están autorizados y faltan. No pisa bytes distintos."""
    incremental = dest.exists()
    with tempfile.TemporaryDirectory() as d:
        git("init", "-q", cwd=d)
        git("fetch", "--depth=1", "https://github.com/" + repo + ".git", sha, cwd=d)
        assert git("rev-parse", "FETCH_HEAD", cwd=d).decode().strip() == sha
        assert git("rev-parse", sha + ":LICENSE", cwd=d).decode().strip() == license_blob
        license_text = git("show", sha + ":LICENSE", cwd=d)
        assert b"MIT License" in license_text
        archive = pathlib.Path(d) / "snapshot.tar"
        git("archive", "--format=tar", "-o", str(archive), sha, cwd=d)
        if not incremental:
            dest.mkdir(parents=True)
        included, omitted, candidates = [], [], {k: [] for k in GROUPS}
        with tarfile.open(archive) as tar:
            for member in tar:
                if member.isdir():
                    continue
                path = member.name
                why = reason(path, member.size, repo) if member.isfile() else "non-regular-file"
                if why:
                    omitted.append({"path":path, "reason":why})
                    continue
                data = tar.extractfile(member).read()
                if b"\0" in data:
                    omitted.append({"path":path, "reason":"binary"})
                    continue
                if path.lower().endswith(".svg") and (b"<script" in data.lower() or b"javascript:" in data.lower() or b"<foreignobject" in data.lower()):
                    omitted.append({"path": path, "reason": "active-content"})
                    continue
                try:
                    data.decode("utf-8")
                except UnicodeDecodeError:
                    omitted.append({"path":path, "reason":"not-utf8"})
                    continue
                out = dest / path
                digest = hashlib.sha256(data).hexdigest()
                if out.exists():
                    prev = out.read_bytes()
                    if prev != data:
                        omitted.append({"path": path, "reason": "local-differs-not-overwritten"})
                        included.append({"path": path, "sha256": hashlib.sha256(prev).hexdigest(), "size": len(prev), "kept": True})
                        continue
                else:
                    out.parent.mkdir(parents=True, exist_ok=True)
                    out.write_bytes(data)
                included.append({"path": path, "sha256": digest, "size": len(data)})
                for group, pattern in GROUPS.items():
                    if re.search(pattern, path, re.I):
                        candidates[group].append(path)
        assert (dest / "LICENSE").read_bytes() == license_text
        (dest / "UPSTREAM.txt").write_text(f"https://github.com/{repo}\n{sha}\nMIT (root LICENSE; per-file rights still require review)\n")
        (dest / "KELO-INVENTORY.json").write_text(json.dumps({
            "upstream":repo, "sha":sha, "license_blob":license_blob,
            "files":included, "omitted":omitted, "candidates":candidates,
            "status":"Static reference only; candidates are not approved or integrated."
        }, indent=2)+"\n")
        print(f"{repo}: {len(included)} source files; {len(omitted)} omissions", flush=True)
        return {"path": str(dest) + "/", "included": len(included), "omitted": len(omitted)}

def main():
    result = []
    for repo, sha, lic in SOURCES:
        name = repo.split("/")[-1]
        if name == "duolingo-clone" and (ROOT / "lingo").exists():
            name = "lingo"
        dest = ROOT / name
        try:
            r = import_source(repo, sha, lic, dest)
            result.append(r)
        except Exception as e:
            print(f"Failed {repo}: {e}")
            result.append({"path": str(dest)+"/", "error": str(e)})
    # Ucademy reference only
    uca = ROOT / "ucademy-reference"
    uca.mkdir(exist_ok=True)
    (uca / "UPSTREAM.txt").write_text("https://github.com/ICLIPTER/Ucademy\na3e706015d3ec2a580fcff38d00fa9785fb6250f\nPrivate project. All rights reserved. (from README)\nNo source code imported.\n")
    (uca / "KELO-INVENTORY.json").write_text(json.dumps({
        "upstream": "ICLIPTER/Ucademy",
        "sha": "a3e706015d3ec2a580fcff38d00fa9785fb6250f",
        "license": "All rights reserved",
        "status": "Reference only; redistribution not permitted",
        "files": [],
        "omitted": [{"path": "*", "reason": "license"}]
    }, indent=2)+"\n")
    # Lo omitido (audio, imágenes sin licencia por archivo, marcas) no se pierde: va a quarantine/visual con hash,
    # de forma incremental y deduplicada. Nunca bajo site/, así que no se publica (scripts/visual/quarantine.mjs).
    q = subprocess.run(["node", "scripts/visual/quarantine.mjs"], text=True, capture_output=True)
    result["quarantine"] = (q.stdout or q.stderr).strip()[-300:]
    print(json.dumps(result))
    pathlib.Path("/tmp/kelo-academy-import-results.json").write_text(json.dumps(result))

if __name__ == "__main__":
    main()
