#!/usr/bin/env python3
"""Preserve and verify immutable La Pestaña v1 download bytes after Jekyll."""
import hashlib
import json
from pathlib import Path
import shutil
import sys

BOOKS = ("LP-AX-001", "LP-AX-002", "LP-AX-003", "LP-AX-004", "LP-AX-005", "LP-AX-006")
FILES = ("text.md", "text.txt", "text.csv", "text.tex", "text.pdf", "text.epub")
LIB = Path("la-pestana/biblioteca")


def check(file, entry):
    data = file.read_bytes()
    actual = hashlib.sha256(data).hexdigest()
    if len(data) != entry["bytes"] or actual != entry["sha256"]:
        raise ValueError(f"{file}: expected {entry['bytes']} bytes and {entry['sha256']}, "
                         f"got {len(data)} bytes and {actual}")


def preserve(source, destination):
    source, destination = Path(source).resolve(), Path(destination).resolve()
    if source == destination or not destination.is_dir():
        raise ValueError("Expected distinct source and existing built site")
    catalog_path = LIB / "catalog.json"
    catalog = json.loads((source / catalog_path).read_text(encoding="utf-8"))
    if (source / catalog_path).read_bytes() != (destination / catalog_path).read_bytes():
        raise ValueError("Built editorial catalog is not byte-exact")
    expected = []
    books=[r for r in catalog["records"] if r["type"]=="book"]
    assert len(books)==15 and len({(r["id"],r["version"]) for r in books})==15
    for book in books:
        entries=book["files"]
        if len(entries)!=len(FILES) or {e["name"] for e in entries}!=set(FILES):
            raise ValueError(f"Wrong format set for {book['id']}")
        expected_path="v1.1" if book["version"]=="1.1.0" else "v1"
        directory=LIB / "registre" / book["id"].lower() / expected_path
        if book["canonical"]!="https://hypenosys.com/"+str(directory)+"/":
            raise ValueError("Unexpected canonical path")
        # Excluded from Jekyll; an HTML shadow must never be published.
        if (destination / directory / "text.html").exists() or (destination / directory / "text" / "index.html").exists():
            raise ValueError(f"Unexpected rendered Markdown for {book}")
        for e in entries:
            relative = directory / e["name"]
            check(source / relative, e)
            if e["name"] != "text.md":
                check(destination / relative, e)
            expected.append((relative, e))
    # Only the explicitly excluded front-matter documents are copied.
    # Their paths and published hashes are unchanged; no other output is modified.
    for relative, _ in expected:
        if relative.name == "text.md":
            shutil.copyfile(source / relative, destination / relative)
    for relative, entry in expected:
        check(destination / relative, entry)
        print(f"PASS {relative}: {entry['bytes']} bytes sha256={entry['sha256']}")
    print(f"PASS La Pestaña immutable downloads: {len(expected)}/{len(expected)} byte-exact")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: verify_la_pestana_downloads.py SOURCE BUILT_SITE")
    preserve(*sys.argv[1:])
