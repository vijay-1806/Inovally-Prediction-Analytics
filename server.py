"""Standalone HTTP server for the Sigma & Alpha dashboard copy (stdlib only)."""

import csv
import io
import json
import math
import os
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parent
DATA_DIR = ROOT / "data"
DIST_DATA_DIR = ROOT / "dist" / "data"
EVIDENCE_DIR = DIST_DATA_DIR / "evidence"
DEFAULT_PORT = 8766
MAX_UPLOAD_BYTES = 5_000_000

ALLOWLISTED_ASSETS = frozenset(
    {
        "/",
        "/index.html",
        "/style.css",
        "/app.js",
        "/sigma.js",
        "/alpha.js",
        "/insights.js",
        "/customers.js",
        "/explorer.js",
        "/charts.js",
        "/ui.js",
        "/workspace.js",
        "/assets/solid-logo.png",
        "/assets/innovalley-logo.webp",
        "/data/dashboard_data.json",
        "/data/customer_intelligence.json",
        "/data/supplements.json",
        "/data/evidence/meta.json",
    }
)
EVIDENCE_CHUNK_RE = re.compile(r"^/data/evidence/[0-9]+\.json$")


def compare_groups(project_keys: list[dict], labels: list[str]) -> dict:
    """Count each project once per (deal tier, label) matching original alpha.compare_groups."""
    buckets: dict[tuple[str, str], list[int | float]] = {}
    for record, label in zip(project_keys, labels):
        key = (record["tier"], label)
        entry = buckets.get(key)
        if entry is None:
            entry = [0, 0, 0.0, 0.0]  # count, wins, quoted_sum, lost_sum
            buckets[key] = entry
        amount = record["amount"]
        won = record["won"]
        entry[0] += 1
        entry[1] += won
        entry[2] += amount
        if not won:
            entry[3] += amount

    result: dict[str, dict[str, dict]] = {}
    for (tier, label), (count, wins, quoted, lost) in buckets.items():
        result.setdefault(tier, {})[label] = {
            "count": count,
            "wins": wins,
            "dollarRate": float((quoted - lost) / quoted) if quoted else None,
        }
    return result


def pricing_comparison(project_keys: list[dict], content: bytes) -> dict:
    """Validate an uploaded pricing CSV and join Green/Yellow/Red levels by Salesforce ID."""
    reader = csv.reader(io.StringIO(content.decode("utf-8-sig"), newline=""), strict=True)
    headers = [re.sub("[^a-z0-9]", "", name.lower()) for name in next(reader, [])]
    id_columns = [
        i for i, name in enumerate(headers) if name in ("accountid", "id", "opportunitygroupid")
    ]
    level_columns = [
        i
        for i, name in enumerate(headers)
        if name
        in (
            "customerpricinglevel",
            "customerpricinglevelc",
            "pricinglevel",
            "pricinglevelc",
        )
    ]
    if len(id_columns) != 1 or len(level_columns) != 1:
        raise ValueError(
            "Use one ID column (account_id or opportunity_group_id) and Customer Pricing Level."
        )
    by_project = headers[id_columns[0]] == "opportunitygroupid"
    id_field = "opportunity_group_id" if by_project else "account_id"

    mapping: dict[str, str] = {}
    for number, row in enumerate(reader, 2):
        if not row or not any(cell.strip() for cell in row):
            continue
        if len(row) != len(headers):
            raise ValueError(f"Check the number of columns in row {number}.")
        identifier = row[id_columns[0]].strip()
        level = row[level_columns[0]].strip().title()
        if not level:
            continue
        if not re.fullmatch(r"[A-Za-z0-9]{15}(?:[A-Za-z0-9]{3})?", identifier):
            raise ValueError(f"Row {number} needs a 15- or 18-character Salesforce ID.")
        if level not in ("Green", "Yellow", "Red"):
            raise ValueError(f"Row {number} needs Green, Yellow or Red.")
        short_id = identifier[:15]
        if short_id in mapping and mapping[short_id] != level:
            raise ValueError(
                f"Conflicting levels for the same ID at row {number}. Check the export."
            )
        mapping[short_id] = level

    matched = 0
    labels: list[str] = []
    matrix_labels: list[str] = []
    for record in project_keys:
        raw_id = record[id_field]
        level = mapping.get(raw_id[:15]) if raw_id else None
        if level is not None:
            matched += 1
            labels.append(level)
            matrix_labels.append(level)
        else:
            labels.append("Unmatched")
            matrix_labels.append("Unknown")

    if matched == 0:
        raise ValueError(
            "No pricing levels matched these projects. Check the IDs and pricing column."
        )
    return {
        "matched": matched,
        "byProject": by_project,
        "labels": labels,
        "matrix": compare_groups(project_keys, matrix_labels),
    }


def project_details(project_keys: list[dict], content: bytes) -> dict[int, dict[str, str | float]]:
    """Join optional quote-time phase and labor cost details to unique project IDs."""
    reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig"), newline=""), strict=True)
    headers = reader.fieldnames or []
    columns = {"phase", "labor_cost"} & set(headers)
    if (
        "opportunity_group_id" not in headers
        or not columns
        or len(set(headers)) != len(headers)
    ):
        raise ValueError("Use opportunity_group_id with phase, labor_cost or both.")

    indices = {record["opportunity_group_id"]: i for i, record in enumerate(project_keys)}
    matched: dict[int, dict[str, str | float]] = {}
    for number, row in enumerate(reader, 2):
        if None in row or None in row.values():
            raise ValueError(f"Check the column count in row {number}.")
        identifier = row["opportunity_group_id"].strip()
        if identifier not in indices:
            continue
        index = indices[identifier]
        details: dict[str, str | float] = {}
        if "phase" in columns and row["phase"].strip():
            details["phase"] = row["phase"].strip()
        if "labor_cost" in columns and row["labor_cost"].strip():
            try:
                value = float(row["labor_cost"])
            except ValueError:
                raise ValueError(f"Use a dollar amount without symbols in row {number}.")
            if not math.isfinite(value) or value < 0:
                raise ValueError(f"Check the labor cost in row {number}.")
            details["cost"] = value
        if not details:
            continue
        if index in matched and matched[index] != details:
            raise ValueError(f"Conflicting entries for one project in row {number}.")
        matched[index] = details
    if not matched:
        raise ValueError("No project details matched. Check the 18-character project IDs.")
    return matched


class StandaloneApplication:
    """Serve pre-bundled Sigma & Alpha data and optional local CSV joins without ML deps."""

    def __init__(self) -> None:
        self.data_dir = DATA_DIR
        self.data_bytes = (DIST_DATA_DIR / "dashboard_data.json").read_bytes()
        self.project_keys = json.loads((DATA_DIR / "project_keys.json").read_text(encoding="utf-8"))
        meta = json.loads((EVIDENCE_DIR / "meta.json").read_text(encoding="utf-8"))
        self.evidence_count = int(meta["count"])
        self.chunk_size = int(meta["chunkSize"])
        self.descriptions = meta["descriptions"]
        self._chunk_cache: dict[int, list[dict]] = {}

    def project_evidence(self, index: int) -> bytes:
        """Reconstruct and serialize project evidence JSON for a valid project index."""
        if not 0 <= index < self.evidence_count:
            raise ValueError("Unknown project")
        chunk_idx, offset = divmod(index, self.chunk_size)
        chunk = self._chunk_cache.get(chunk_idx)
        if chunk is None:
            chunk = json.loads((EVIDENCE_DIR / f"{chunk_idx}.json").read_text(encoding="utf-8"))
            self._chunk_cache[chunk_idx] = chunk
        item = dict(chunk[offset])
        item["fields"] = [
            {"name": name, "value": value, "description": self.descriptions[name]}
            for name, value in item["fields"]
        ]
        return json.dumps(item, allow_nan=False, separators=(",", ":")).encode("utf-8")

    def supplemental_data(self) -> dict:
        """Read optional customer_pricing.csv and project_details.csv from ./data/."""
        result: dict = {}
        for key, filename, parser in (
            ("pricing", "customer_pricing.csv", pricing_comparison),
            ("details", "project_details.csv", project_details),
        ):
            path = self.data_dir / filename
            if not path.is_file():
                continue
            try:
                if path.stat().st_size > MAX_UPLOAD_BYTES:
                    raise ValueError("File exceeds 5 MB.")
                result[key] = parser(self.project_keys, path.read_bytes())
            except (OSError, csv.Error, ValueError) as error:
                result[key + "Error"] = f"{filename}: {error}"
        return result


class StandaloneHandler(SimpleHTTPRequestHandler):
    """Serve allowlisted Sigma & Alpha frontend assets and local JSON endpoints."""

    def _allowed_hosts(self) -> tuple[str, str]:
        port = self.server.server_port
        return (f"localhost:{port}", f"127.0.0.1:{port}")

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self) -> None:
        host = self.headers.get("Host")
        if host not in self._allowed_hosts() or self.headers.get("Origin") != f"http://{host}":
            return self.send_error(403)
        if self.path not in ("/pricing", "/project-details"):
            return self.send_error(404)
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 < size <= MAX_UPLOAD_BYTES:
                raise ValueError("Select a nonempty CSV up to 5 MB.")
            content = self.rfile.read(size)
            parser = pricing_comparison if self.path == "/pricing" else project_details
            response = parser(self.server.application.project_keys, content)
        except (csv.Error, UnicodeError):
            response = {"error": "Save the file as a UTF-8 CSV and try again."}
        except ValueError as error:
            response = {"error": str(error)}
        self.send_json(json.dumps(response).encode("utf-8"))

    def do_GET(self) -> None:
        url = urlsplit(self.path)
        if self.headers.get("Host") not in self._allowed_hosts():
            return self.send_error(403)
        if url.path in ("/supplements", "/data/supplements.json"):
            return self.send_json(
                json.dumps(self.server.application.supplemental_data()).encode("utf-8")
            )
        if url.path in ALLOWLISTED_ASSETS or EVIDENCE_CHUNK_RE.match(url.path):
            return super().do_GET()
        params = parse_qs(url.query)
        try:
            if url.path == "/data":
                body = self.server.application.data_bytes
            elif url.path == "/project-evidence":
                body = self.server.application.project_evidence(int(params["id"][0]))
            else:
                return self.send_error(404)
        except (ValueError, KeyError, IndexError):
            return self.send_error(400)
        self.send_json(body)

    def send_json(self, body: bytes) -> None:
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        try:
            self.wfile.write(body)
        except (ConnectionResetError, BrokenPipeError):
            pass


class StandaloneServer(ThreadingHTTPServer):
    """Attach the shared standalone application instance to each request handler."""

    def __init__(self, server_address: tuple[str, int], application: StandaloneApplication) -> None:
        self.application = application
        handler = partial(StandaloneHandler, directory=ROOT / "dist")
        super().__init__(server_address, handler)


def main() -> None:
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", DEFAULT_PORT))
    application = StandaloneApplication()
    with StandaloneServer(("127.0.0.1", port), application) as server:
        print(f"Serving http://localhost:{port}/", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
