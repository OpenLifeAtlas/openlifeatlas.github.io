#!/usr/bin/env python3
# /// script
# requires-python = ">=3.10"
# dependencies = [
#   "jsonschema[format]",
# ]
# ///
"""Validate tree.json, openlifeatlas-manifest.schema.json, and manifest files."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any

from jsonschema import Draft202012Validator
from jsonschema.exceptions import SchemaError

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_TREE = ROOT / "tree.json"
DEFAULT_SCHEMA = ROOT / "schemas" / "openlifeatlas-manifest.schema.json"

EXPECTED_DOMAINS = ["Eukaryota", "Bacteria", "Archaea", "Viruses"]
EXPECTED_SUPERGROUPS = [
    "TSAR",
    "CRuMs",
    "Disparia",
    "Amorphea",
    "Archaeplastida",
    "Discoba",
    "Metamonada",
    "Haptista",
    "Cryptista",
]
EXPECTED_IDENTIFIERS = [
    "wikidata_qid",
    "ncbi_taxid",
    "insdc_accession",
    "sha256_protein",
    "uniprot",
    "doi",
    "pdb",
]
VALID_RANKS = {
    "domain",
    "backbone_clade",
    "supergroup",
    "clade",
    "subkingdom",
    "infrakingdom",
    "superphylum",
    "kingdom",
    "phylum",
    "class",
    "order",
    "family",
    "genus",
    "species",
}
VALID_SUPPORT = {"consensus", "hypothesized", "paraphyletic_grade"}


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def validate_schema(schema: dict[str, Any]) -> None:
    try:
        Draft202012Validator.check_schema(schema)
    except SchemaError as exc:
        raise ValueError(f"Invalid Draft 2020-12 schema: {exc.message}") from exc

    tax = schema["properties"]["taxonomy"]
    if tax.get("required") != ["clade_name"] or not tax.get("anyOf"):
        raise ValueError("taxonomy must require clade_name and anyOf(supergroup, domain)")
    if tax.get("additionalProperties") is not False:
        raise ValueError("taxonomy.additionalProperties must be false")
    for opt_key in ("wikidata_qid", "ncbi_taxid", "lineage_path"):
        if opt_key not in tax["properties"] or opt_key in tax["required"]:
            raise ValueError(f"taxonomy.{opt_key} must exist and be optional")

    if schema["$defs"]["domain"]["enum"] != EXPECTED_DOMAINS:
        raise ValueError("schema $defs.domain.enum does not match expected 4 domains")
    if schema["$defs"]["supergroup"]["enum"] != EXPECTED_SUPERGROUPS:
        raise ValueError("schema $defs.supergroup.enum does not match expected 9 supergroups")
    if schema["$defs"]["identifier_type"]["enum"] != EXPECTED_IDENTIFIERS:
        raise ValueError("schema $defs.identifier_type.enum does not match expected identifiers")


def validate_tree(tree: dict[str, Any]) -> tuple[dict[tuple[str, str], list[str]], dict[str, int]]:
    if tree.get("supergroups") != EXPECTED_SUPERGROUPS:
        raise ValueError("tree.json supergroups do not match expected 9 supergroups")

    seen_ids: set[str] = set()
    seen_names: set[str] = set()
    seen_aliases: set[str] = set()
    supergroup_nodes: list[str] = []
    placement_index: dict[tuple[str, str], list[str]] = {}
    stats = {"nodes": 0, "supergroups": 0, "wikidata_qid": 0, "ncbi_taxid": 0}

    def walk(node: dict[str, Any], inherited_sg: str | None, path: list[str]) -> None:
        stats["nodes"] += 1
        nid = node["id"]
        cname = node["clade_name"]

        if not isinstance(nid, str) or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", nid):
            raise ValueError(f"Invalid node id: {nid!r}")
        if nid in seen_ids:
            raise ValueError(f"Duplicate node id: {nid}")
        seen_ids.add(nid)

        if not isinstance(cname, str) or not cname.strip() or cname.strip() != cname:
            raise ValueError(f"Invalid clade_name: {cname!r}")
        if cname in seen_names:
            raise ValueError(f"Duplicate clade_name: {cname}")
        seen_names.add(cname)

        if node.get("rank") not in VALID_RANKS:
            raise ValueError(f"Invalid rank on {cname}: {node.get('rank')!r}")
        if not isinstance(node.get("is_supergroup"), bool):
            raise ValueError(f"is_supergroup must be boolean on {cname}")
        if not isinstance(node.get("children"), list):
            raise ValueError(f"children must be list on {cname}")
        if node.get("support_status") is not None and node["support_status"] not in VALID_SUPPORT:
            raise ValueError(f"Invalid support_status on {cname}: {node['support_status']!r}")

        if node["is_supergroup"]:
            if node["rank"] != "supergroup" or inherited_sg is not None or node.get("supergroup") != cname:
                raise ValueError(f"Invalid supergroup node configuration: {cname}")
            current_sg: str | None = cname
            supergroup_nodes.append(cname)
        else:
            current_sg = inherited_sg
            if node.get("supergroup") != current_sg:
                raise ValueError(f"Supergroup mismatch on {cname}: {node.get('supergroup')!r} != {current_sg!r}")

        if "wikidata_qid" in node:
            qid = node["wikidata_qid"]
            if not isinstance(qid, str) or not re.fullmatch(r"Q[1-9][0-9]*", qid):
                raise ValueError(f"Invalid wikidata_qid on {cname}: {qid!r}")
            stats["wikidata_qid"] += 1

        if "ncbi_taxid" in node:
            taxid = node["ncbi_taxid"]
            if type(taxid) is not int or taxid < 1:
                raise ValueError(f"Invalid ncbi_taxid on {cname}: {taxid!r}")
            stats["ncbi_taxid"] += 1

        lineage = path + [cname]
        if current_sg is not None:
            placement_index[(current_sg, cname)] = lineage

        for alias in node.get("aliases", []):
            if not isinstance(alias, str) or not alias.strip() or alias.strip() != alias:
                raise ValueError(f"Invalid alias on {cname}: {alias!r}")
            if alias in seen_aliases:
                raise ValueError(f"Duplicate alias: {alias}")
            seen_aliases.add(alias)
            if current_sg is not None:
                placement_index[(current_sg, alias)] = lineage

        for child in node["children"]:
            walk(child, current_sg, lineage)

    walk(tree["root"], None, [])

    # Register top-level multi-domain slots (v1.1.0: Eukaryota, Bacteria, Archaea, Viruses)
    for dom in tree.get("domains", []):
        dname = dom.get("clade_name")
        if dname in EXPECTED_DOMAINS:
            placement_index[("domain:" + dname, dname)] = [dname]

    if sorted(supergroup_nodes) != sorted(EXPECTED_SUPERGROUPS):
        raise ValueError(f"Supergroup nodes mismatch: {supergroup_nodes}")
    overlap = seen_names & seen_aliases
    if overlap:
        raise ValueError(f"Clade names overlap aliases: {sorted(overlap)}")
    stats["supergroups"] = len(supergroup_nodes)
    return placement_index, stats


def validate_manifest_doc(
    manifest: dict[str, Any],
    validator: Draft202012Validator,
    placement_index: dict[tuple[str, str], list[str]],
    label: str,
) -> None:
    errors = sorted(validator.iter_errors(manifest), key=lambda e: list(e.absolute_path))
    if errors:
        detail = "; ".join(f"{list(e.absolute_path)}: {e.message}" for e in errors)
        raise ValueError(f"{label}: schema validation failed: {detail}")

    tax = manifest["taxonomy"]
    if "supergroup" in tax:
        key = (tax["supergroup"], tax["clade_name"])
    else:
        dom = tax["domain"]
        if dom == "Eukaryota":
            raise ValueError(f"{label}: Eukaryota manifests must also specify taxonomy.supergroup")
        key = ("domain:" + dom, tax["clade_name"])
    if key not in placement_index:
        raise ValueError(f"{label}: ({key[0]!r}, {key[1]!r}) not found in tree.json")

    if "lineage_path" in tax:
        expected_path = placement_index[key]
        if tax["lineage_path"] != expected_path:
            raise ValueError(
                f"{label}: lineage_path {tax['lineage_path']} does not match tree.json path {expected_path}"
            )


def run_self_tests(
    validator: Draft202012Validator,
    placement_index: dict[tuple[str, str], list[str]],
) -> tuple[int, int]:
    valid_cases = [
        (
            "minimal Disparia/Caelestes",
            {
                "schema_version": "1.0.0",
                "atlas_id": "open-caelestes",
                "title": "OpenCaelestes",
                "taxonomy": {"supergroup": "Disparia", "clade_name": "Caelestes"},
                "identifiers_supported": ["wikidata_qid", "sha256_protein"],
            },
        ),
        (
            "full Archaeplastida/Embryophyta",
            {
                "schema_version": "1.0.0",
                "atlas_id": "open-plant-nlr",
                "title": "OpenPlantNLR",
                "updated_at": "2026-12-25",
                "homepage": "https://openplantnlr.org",
                "doi": "10.5281/zenodo.1234567",
                "taxonomy": {
                    "supergroup": "Archaeplastida",
                    "clade_name": "Embryophyta",
                    "wikidata_qid": "Q192154",
                    "ncbi_taxid": 3193,
                    "lineage_path": [
                        "Eukaryota",
                        "Diphoda",
                        "Diaphoretickes",
                        "Archaeplastida",
                        "Viridiplantae",
                        "Streptophyta",
                        "Embryophyta",
                    ],
                },
                "identifiers_supported": EXPECTED_IDENTIFIERS,
            },
        ),
        (
            "alias lookup Metazoa -> Animalia",
            {
                "schema_version": "1.0.0",
                "atlas_id": "open-metazoa",
                "title": "OpenMetazoa",
                "taxonomy": {"supergroup": "Amorphea", "clade_name": "Metazoa"},
                "identifiers_supported": ["wikidata_qid", "uniprot"],
            },
        ),
        (
            "domain Bacteria",
            {
                "schema_version": "1.0.0",
                "atlas_id": "openbacteria",
                "title": "OpenBacteria",
                "taxonomy": {
                    "domain": "Bacteria",
                    "clade_name": "Bacteria",
                    "wikidata_qid": "Q10876",
                    "ncbi_taxid": 2,
                    "lineage_path": ["Bacteria"],
                },
                "identifiers_supported": ["wikidata_qid", "ncbi_taxid", "insdc_accession", "sha256_protein"],
            },
        ),
    ]
    for label, doc in valid_cases:
        validate_manifest_doc(doc, validator, placement_index, f"self-test valid ({label})")

    invalid_cases = [
        ("missing supergroup", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"clade_name": "Fungi"}, "identifiers_supported": ["doi"]}),
        ("missing clade_name", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea"}, "identifiers_supported": ["doi"]}),
        ("bad supergroup", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Excavata", "clade_name": "Euglenozoa"}, "identifiers_supported": ["doi"]}),
        ("bad wikidata_qid", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Disparia", "clade_name": "Provora", "wikidata_qid": "Q0"}, "identifiers_supported": ["doi"]}),
        ("string ncbi_taxid", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi", "ncbi_taxid": "4751"}, "identifiers_supported": ["doi"]}),
        ("zero ncbi_taxid", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi", "ncbi_taxid": 0}, "identifiers_supported": ["doi"]}),
        ("bool ncbi_taxid", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi", "ncbi_taxid": True}, "identifiers_supported": ["doi"]}),
        ("extra taxonomy key", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi", "taxid": 4751}, "identifiers_supported": ["doi"]}),
        ("unknown identifier", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi"}, "identifiers_supported": ["orcid"]}),
        ("duplicate identifier", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi"}, "identifiers_supported": ["wikidata_qid", "wikidata_qid"]}),
        ("bad date format", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "updated_at": "2026-13-45", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi"}, "identifiers_supported": ["doi"]}),
        ("bad uri format", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "homepage": "not a uri", "taxonomy": {"supergroup": "Amorphea", "clade_name": "Fungi"}, "identifiers_supported": ["doi"]}),
        ("unknown clade placement", {"schema_version": "1.0.0", "atlas_id": "a", "title": "A", "taxonomy": {"supergroup": "TSAR", "clade_name": "Fungi"}, "identifiers_supported": ["doi"]}),
    ]
    for label, doc in invalid_cases:
        try:
            validate_manifest_doc(doc, validator, placement_index, f"self-test invalid ({label})")
        except ValueError:
            pass
        else:
            raise ValueError(f"Expected validation failure for self-test: {label}")

    return len(valid_cases), len(invalid_cases)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifests", nargs="*", type=Path, help="Optional manifest JSON files to validate.")
    parser.add_argument("--tree", type=Path, default=DEFAULT_TREE, help="Path to tree.json")
    parser.add_argument("--schema", type=Path, default=DEFAULT_SCHEMA, help="Path to manifest JSON Schema")
    parser.add_argument("--skip-self-test", action="store_true", help="Skip built-in valid/invalid fixture checks.")
    args = parser.parse_args()

    schema = load_json(args.schema)
    validate_schema(schema)
    validator = Draft202012Validator(schema, format_checker=Draft202012Validator.FORMAT_CHECKER)

    tree = load_json(args.tree)
    placement_index, stats = validate_tree(tree)

    checked_formats = sorted(validator.format_checker.checkers.keys())
    print(
        f"Schema OK (Draft 2020-12 meta-schema valid; format checkers: {', '.join(f for f in ('date', 'uri') if f in checked_formats) or 'none'})."
    )
    print(
        f"Tree OK: {stats['nodes']} nodes, {stats['supergroups']} supergroups, "
        f"{stats['wikidata_qid']} wikidata_qid, {stats['ncbi_taxid']} ncbi_taxid."
    )

    if not args.skip_self_test:
        n_valid, n_invalid = run_self_tests(validator, placement_index)
        print(f"Self-test OK: {n_valid} valid accepted, {n_invalid} invalid rejected.")

    for manifest_path in args.manifests:
        doc = load_json(manifest_path)
        validate_manifest_doc(doc, validator, placement_index, str(manifest_path))
        print(f"Manifest OK: {manifest_path}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
