#!/usr/bin/env python3
"""Build local source and production archives from the verified workspace."""

from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
RELEASES = ROOT / "releases"
VERSION = json.loads((ROOT / "package.json").read_text())["version"]
if not re.fullmatch(r"\d+\.\d+\.\d+(?:-[a-zA-Z0-9.]+)?", VERSION):
    raise SystemExit("Invalid package version")
NAME = f"Noise-Debt-{VERSION}"
ROOT_FILES = (
    ".env.example", ".gitignore", "AGENTS.md", "CHANGELOG.md", "DECISIONS.md",
    "KNOWN_ISSUES.md", "LICENSES.md", "README.md", "RESUME.txt", "START_HERE.txt",
    "STATUS.md", "TEST_REPORT.md", "eslint.config.mjs", "package.json", "package-lock.json",
    "playwright.config.ts", "tsconfig.json",
)
IGNORED = {"node_modules", "dist", ".git", "__pycache__", "test-results", "playwright-report"}
CODE_AND_DOCS = ("apps", "packages", "config", "docs", "prompts", "reference", "scripts", "specs", "templates",
                 "tests/unit", "tests/integration", "tests/e2e")
RUNTIME_DOCS = ("README.md", "KNOWN_ISSUES.md", "LICENSES.md", "package.json", "package-lock.json", ".env.example")


def paths(directory, include_build=False):
    folder = ROOT / directory
    for file in sorted(folder.rglob("*")):
        relative = file.relative_to(folder)
        if (file.is_file() and not file.is_symlink() and not IGNORED.intersection(relative.parts)
                and not any(part.startswith(".env") for part in relative.parts)
                and file.suffix not in {".log", ".mp4", ".webm", ".ndreplay"}
                and (include_build or relative.name != "MANIFEST.sha256")):
            yield file


def make_archive(path, files):
    entries = {}
    for source in sorted(set(files)):
        entries[source.relative_to(ROOT).as_posix()] = source.read_bytes()
    integrity = "".join(f"{sha256(data).hexdigest()}  {name}\n" for name, data in entries.items())
    entries["MANIFEST.sha256"] = integrity.encode()
    with ZipFile(path, "w") as archive:
        for name, data in entries.items():
            item = ZipInfo(f"{NAME}/{name}")
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=6)
    return integrity


def main():
    source = [ROOT / file for file in ROOT_FILES]
    source.extend(file for directory in CODE_AND_DOCS for file in paths(directory))
    source.extend(file for file in (ROOT / "tests").glob("*.ts"))
    for directory in ("tests/visual/p05", "tests/visual/p07", "tests/visual/preview-1"):
        source.extend(file for file in paths(directory) if file.suffix == ".png" and "lobby" not in file.name)

    runtime = [ROOT / file for file in RUNTIME_DOCS]
    runtime.extend(file for folder in ("apps", "packages") for file in (ROOT / folder).glob("*/package.json"))
    for directory in ("apps/game/dist", "apps/server/dist"):
        compiled = list(paths(directory, include_build=True))
        if not compiled:
            raise SystemExit(f"No production files in {directory}. Run npm run build first.")
        runtime.extend(compiled)
    for name in ("DEPLOYMENT.md", "MICROPHONE.md", "PLAYER_GUIDE.md", "PRIVACY.md", "THIRD_PARTY_NOTICES.txt"):
        runtime.append(ROOT / "docs" / name)

    RELEASES.mkdir(exist_ok=True)
    source_zip = RELEASES / f"{NAME}-source.zip"
    digest_list = make_archive(source_zip, source)
    (ROOT / "MANIFEST.sha256").write_text(digest_list)
    runtime_zip = RELEASES / f"{NAME}-runtime.zip"
    make_archive(runtime_zip, runtime)
    evidence = [file for file in sorted((RELEASES / "evidence").glob("*")) if file.is_file()]
    (RELEASES / f"{NAME}-SHA256SUMS").write_text("".join(
        f"{sha256(file.read_bytes()).hexdigest()}  {file.relative_to(RELEASES).as_posix()}\n"
        for file in [source_zip, runtime_zip, *evidence]))
    print(source_zip)
    print(runtime_zip)


if __name__ == "__main__":
    main()
