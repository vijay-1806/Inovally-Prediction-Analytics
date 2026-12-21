"""Customer research and enrichment for Solid's win/loss analytics project.

The original research combined Salesforce account records, public business
licenses, company websites, industry directories, and manual identity review.
This is a reusable implementation of that workflow. The existing customer
intelligence JSON contains the URLs and reviewed labels from that research.

Run from the repository root using Python 3.10+ and the standard library.

    python3 scripts/customer_company_research.py --output /tmp/customer_research.csv

To extract fresh service evidence from the saved public sources:

    python3 scripts/customer_company_research.py --fetch-web \
        --output /tmp/customer_web_research.csv

Optional inputs:
    --source-urls CSV      Additional researched URLs, with account_id,source_url.
    --license-export PATH  Minnesota DLI CSV or ZIP. Repeat for multiple exports.

Offline mode uses saved evidence. Web mode generates candidate labels for
review alongside existing labels. Search queries for unresolved identities
are included in the CSV so a researcher can locate appropriate sources.
The script produces a separate research CSV; the dashboard data is read-only.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import logging
import re
import time
import unicodedata
import zipfile
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from html.parser import HTMLParser
from pathlib import Path
from typing import Iterator
from urllib.error import URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen


REPOSITORY_ROOT = Path(__file__).resolve().parents[1]
PROJECT_KEYS_PATH = REPOSITORY_ROOT / "data/project_keys.json"
PROJECT_DATA_PATH = REPOSITORY_ROOT / "dist/data/dashboard_data.json"
RESEARCH_MANIFEST_PATH = REPOSITORY_ROOT / "dist/data/customer_intelligence.json"
LICENSE_LOOKUP_URL = "https://www.dli.mn.gov/license-and-registration-lookup"
USER_AGENT = "SolidCustomerResearch/1.0 (public business information research)"
HTTP_TIMEOUT_SECONDS = 15
MAX_HTML_BYTES = 2_000_000

LEGAL_SUFFIXES = {
    "INC", "INCORPORATED", "LLC", "LTD", "LIMITED", "CORP", "CORPORATION",
    "CO", "COMPANY", "LP", "LLP", "PLC", "PLLC", "PA",
}

# Controlled vocabulary for multi-label service tagging. Use expressions
# describing services rather than guessing from win rates or company names.
SERVICE_PATTERNS = {
    "Custom home building": r"\bcustom (?:home|homes|home builder|home building)\b",
    "New construction": r"\b(?:new (?:home|homes|construction)|ground[- ]up construction)\b",
    "Residential remodeling": r"\b(?:home remodel\w*|residential remodel\w*|home renovation\w*|whole[- ]home remodel\w*)\b",
    "Kitchen remodeling": r"\bkitchen (?:remodel\w*|renovation\w*|design)\b",
    "Bathroom remodeling": r"\b(?:bathroom|bath) (?:remodel\w*|renovation\w*|design)\b",
    "Basement": r"\b(?:basement|lower[- ]level) (?:finish\w*|remodel\w*|renovation\w*)\b",
    "Additions": r"\b(?:home|room|building) additions?\b",
    "Design-build": r"\bdesign\s*[-/&– ]\s*build\b|\bdesign and build\b",
    "Commercial construction": r"\bcommercial (?:construction|building|remodel\w*|renovation\w*|general contractor)\b|\btenant improvement\w*\b",
    "Multifamily": r"\b(?:multi[- ]?family|apartment) (?:construction|development|housing)\b",
    "Industrial": r"\b(?:industrial|warehouse) (?:construction|building)\b",
    "Roofing": r"\b(?:roofing services|roof repair|roof replacement|roofing contractor)\b",
    "Exterior work": r"\b(?:exterior remodel\w*|siding installation|gutter installation)\b",
    "Windows and doors": r"\b(?:window|door|windows and doors) (?:installation|replacement)\b",
    "Restoration": r"\b(?:property restoration|fire damage restoration|water damage restoration|disaster restoration)\b",
    "Cabinetry / millwork": r"\b(?:custom cabinetry|cabinet installation|architectural millwork|custom cabinets)\b",
    "Carpentry": r"\b(?:finish carpentry|framing services|wood framing|carpentry services)\b",
    "Decks": r"\b(?:deck construction|deck building|deck installation|custom decks)\b",
    "Architecture and design": r"\b(?:architectural services|architecture firm|interior design)\b",
    "Construction management": r"\b(?:construction management|preconstruction services|owner representation)\b",
    "Real estate": r"\b(?:real estate development|real estate brokerage|real estate investment)\b",
    "Property management": r"\bproperty management\b",
    "Land development": r"\bland development\b",
    "Construction financing": r"\b(?:construction financing|construction loans)\b",
    "Residential construction": r"\b(?:residential construction|residential building contractor)\b",
    "Building products / materials": r"\b(?:building products|building materials|construction components)\b",
}


@dataclass
class CustomerBidSummary:
    """Outcome statistics for one stable Salesforce account ID."""

    account_id: str
    recorded_names: Counter[str] = field(default_factory=Counter)
    total_bids: int = 0
    won_bids: int = 0
    won_quote_value: Decimal = Decimal("0")
    lost_quote_value: Decimal = Decimal("0")

    @property
    def recorded_name(self) -> str:
        """Use the most frequent recorded account name across the bids."""
        return self.recorded_names.most_common(1)[0][0]

    @property
    def lost_bids(self) -> int:
        """Calculate losses from mutually exclusive final outcomes."""
        return self.total_bids - self.won_bids

    @property
    def win_rate(self) -> Decimal:
        """Calculate count-based win rate as a percentage."""
        return Decimal(self.won_bids) * 100 / self.total_bids


@dataclass(frozen=True)
class PublicLicense:
    """Minimal business-license evidence needed for classification."""

    legal_name: str
    trade_name: str
    category: str
    city: str
    state: str
    status: str
    license_number: str


@dataclass(frozen=True)
class PublicWebPage:
    """Company page content used to extract service evidence."""

    url: str
    title: str
    text: str


class BusinessPageParser(HTMLParser):
    """Collect visible text, title and description from a public HTML page."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.text_parts: list[str] = []
        self.title_parts: list[str] = []
        self.description_parts: list[str] = []
        self.hidden_depth = 0
        self.in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        """Skip scripts and styles, and preserve descriptive metadata."""
        if tag in {"script", "style", "noscript", "svg"}:
            self.hidden_depth += 1
        elif tag == "title":
            self.in_title = True
        elif tag == "meta":
            attributes = dict(attrs)
            metadata_name = attributes.get("name") or attributes.get("property")
            if metadata_name in {"description", "og:description", "og:title"}:
                self.description_parts.append(attributes.get("content") or "")

    def handle_endtag(self, tag: str) -> None:
        """Resume reading visible content when excluded elements close."""
        if tag in {"script", "style", "noscript", "svg"}:
            self.hidden_depth = max(0, self.hidden_depth - 1)
        elif tag == "title":
            self.in_title = False

    def handle_data(self, data: str) -> None:
        """Keep only readable content for business and service extraction."""
        if self.hidden_depth:
            return
        if self.in_title:
            self.title_parts.append(data)
        self.text_parts.append(data)


# ---------------------------------------------------------------------------
# 1. Prepare the customer population from the locked project data.
# ---------------------------------------------------------------------------

def build_customer_summaries() -> dict[str, CustomerBidSummary]:
    """Aggregate unique closed projects by account ID and validate the join."""
    project_keys = json.loads(PROJECT_KEYS_PATH.read_text(encoding="utf-8"))
    dashboard_data = json.loads(PROJECT_DATA_PATH.read_text(encoding="utf-8"))
    projects = dashboard_data["rows"]
    customers: dict[str, CustomerBidSummary] = {}
    seen_project_ids: set[str] = set()

    # The two files share the same project ordering. Verify amount, outcome
    # and quote tier so a changed row order cannot silently corrupt the join.
    for project_key, project in zip(project_keys, projects, strict=True):
        project_id = project_key["opportunity_group_id"]
        account_id = project_key["account_id"]
        amount = Decimal(str(project["amount"]))
        won = project["won"]
        if not account_id or project_id in seen_project_ids:
            raise ValueError(f"Missing account or duplicate project: {project_id}")
        if (
            won not in (0, 1)
            or won != project_key["won"]
            or amount != Decimal(str(project_key["amount"]))
            or project["tier"] != project_key["tier"]
        ):
            raise ValueError(f"Project data mismatch: {project_id}")
        seen_project_ids.add(project_id)

        customer = customers.setdefault(account_id, CustomerBidSummary(account_id))
        customer.recorded_names[project.get("customer") or "Customer name unavailable"] += 1
        customer.total_bids += 1
        customer.won_bids += won
        if won:
            customer.won_quote_value += amount
        else:
            customer.lost_quote_value += amount

    # All enrichment steps work with these account IDs. A customer with
    # multiple bids or service tags remains a single customer record.
    return customers


def load_research_manifest() -> dict[str, dict]:
    """Load the existing sources and manually reviewed business labels."""
    profiles = json.loads(RESEARCH_MANIFEST_PATH.read_text(encoding="utf-8"))["accounts"]
    manifest = {profile["accountId"]: profile for profile in profiles}
    if len(manifest) != len(profiles):
        raise ValueError("Duplicate customer account IDs in the research manifest")
    return manifest


def normalize_business_name(name: str) -> str:
    """Normalize spelling punctuation and remove trailing legal suffixes."""
    normalized = unicodedata.normalize("NFKD", name).upper().replace("&", " AND ")
    # LLC and DBA may be recorded with periods or spaces in public registers.
    normalized = re.sub(r"\bL\s*\.?\s*L\s*\.?\s*C\b", " LLC ", normalized)
    normalized = re.sub(r"\bD\s*\.?\s*B\s*\.?\s*A\b", " DBA ", normalized)
    words = re.sub(r"[^A-Z0-9]+", " ", normalized).split()
    while words and words[-1] in LEGAL_SUFFIXES:
        words.pop()
    return " ".join(words)


# ---------------------------------------------------------------------------
# 2. Match business names to official public licensing records.
# ---------------------------------------------------------------------------

def read_license_export(path: Path) -> Iterator[dict[str, str]]:
    """Read Minnesota DLI CSV exports, including zipped CSV files."""
    if path.suffix.lower() == ".zip":
        with zipfile.ZipFile(path) as archive:
            for member in archive.namelist():
                if member.lower().endswith(".csv"):
                    with archive.open(member) as raw:
                        with io.TextIOWrapper(raw, encoding="utf-8-sig", errors="replace") as text:
                            yield from csv.DictReader(text)
    else:
        with path.open(encoding="utf-8-sig", errors="replace", newline="") as text:
            yield from csv.DictReader(text)


def build_license_index(paths: list[Path]) -> dict[str, list[PublicLicense]]:
    """Index public legal and trade names without retaining contact details."""
    index: dict[str, list[PublicLicense]] = defaultdict(list)
    for path in paths:
        for row in read_license_export(path):
            if row.get("Bus_Pers") != "Business" or row.get("License_Subtype") == "Sole Proprietor or Individual":
                continue
            record = PublicLicense(
                legal_name=row.get("Name", ""),
                trade_name=row.get("DBA_Name", ""),
                category=row.get("License_Subtype", ""),
                city=row.get("City", ""),
                state=row.get("St", ""),
                status=row.get("Status", ""),
                license_number=row.get("Lic_Number", ""),
            )
            names = {normalize_business_name(record.legal_name), normalize_business_name(record.trade_name)}
            for name in names - {""}:
                index[name].append(record)
    return index


def match_license_records(company_name: str, index: dict[str, list[PublicLicense]]) -> tuple[list[PublicLicense], str]:
    """Accept a unique normalized business match and flag ambiguous entities."""
    normalized = normalize_business_name(company_name)
    matches = list(dict.fromkeys(index.get(normalized, [])))
    if not matches:
        return [], "No matching public license in supplied exports"

    # Several license numbers can belong to one legal entity. If a trade
    # name matches several companies, prefer an exact legal-name match.
    exact_legal_matches = [record for record in matches if normalize_business_name(record.legal_name) == normalized]
    candidates = exact_legal_matches or matches
    legal_names = {record.legal_name.strip().upper() for record in candidates}
    if len(legal_names) != 1:
        return [], "Multiple potential license identities - review required"
    return candidates, "Normalized legal or trade name matched"


def license_business_type(categories: set[str]) -> str:
    """Map official license categories to a broad business-type label."""
    if "Residential Building Contractor" in categories:
        return "Residential building contractor"
    if "Residential Remodeler Contractor" in categories:
        return "Residential remodeling contractor"
    if "Business Entity" in categories:
        return "Registered construction contractor"
    return " / ".join(sorted(categories)) if categories else "Unverified"


# ---------------------------------------------------------------------------
# 3. Locate public sources and extract company service evidence.
# ---------------------------------------------------------------------------

def load_additional_sources(path: Path | None) -> dict[str, str]:
    """Read researcher-selected public URLs keyed by Salesforce account ID."""
    if path is None:
        return {}
    sources: dict[str, str] = {}
    with path.open(encoding="utf-8-sig", newline="") as source_file:
        reader = csv.DictReader(source_file)
        if not {"account_id", "source_url"}.issubset(reader.fieldnames or []):
            raise ValueError("Source CSV requires account_id and source_url columns")
        for row in reader:
            account_id = row["account_id"].strip()
            url = row["source_url"].strip()
            if account_id in sources:
                raise ValueError(f"Duplicate source account ID: {account_id}")
            if urlsplit(url).scheme not in {"http", "https"} or not urlsplit(url).hostname:
                raise ValueError(f"Invalid public source URL for {account_id}")
            sources[account_id] = url
    return sources


def choose_company_source(profile: dict, additional_url: str) -> str:
    """Prefer a researcher-selected page or a saved company-specific URL."""
    if additional_url:
        return additional_url
    source_url = profile.get("source", "")
    if source_url and profile.get("status") != "Matched public business record":
        return source_url
    # A government lookup page supports the license classification, but its
    # generic page text is unsuitable for inferring a company's services.
    return profile.get("directorySource", "")


def build_search_url(company_name: str, city: str, state: str) -> str:
    """Generate a company/location search for manual source discovery."""
    query = " ".join(value for value in (company_name, city, state, "company services") if value)
    return "https://www.google.com/search?" + urlencode({"q": query})


def fetch_public_page(url: str) -> PublicWebPage:
    """Retrieve a bounded HTML response and extract descriptive page text."""
    if urlsplit(url).scheme not in {"http", "https"} or not urlsplit(url).hostname:
        raise ValueError("Expected a public HTTP or HTTPS URL")
    request = Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html"})
    with urlopen(request, timeout=HTTP_TIMEOUT_SECONDS) as response:
        if response.headers.get_content_type() not in {"text/html", "application/xhtml+xml"}:
            raise ValueError("Source is not an HTML company page")
        content = response.read(MAX_HTML_BYTES + 1)
        if len(content) > MAX_HTML_BYTES:
            raise ValueError("Source exceeds the configured HTML size limit")
        html = content.decode(response.headers.get_content_charset() or "utf-8", errors="replace")
        final_url = response.geturl()

    parser = BusinessPageParser()
    parser.feed(html)
    title = " ".join(" ".join(parser.title_parts).split())
    text = " ".join(" ".join(parser.description_parts + parser.text_parts).split())
    return PublicWebPage(url=final_url, title=title, text=text)


def name_matches_page(company_name: str, page: PublicWebPage) -> bool:
    """Check whether the recorded business name is present in the page."""
    name = normalize_business_name(company_name)
    if len(name.replace(" ", "")) < 5:
        return False
    page_identity = normalize_business_name(page.title + " " + (urlsplit(page.url).hostname or ""))
    if name.replace(" ", "") in page_identity.replace(" ", ""):
        return True
    # A name appearing in page content is a useful candidate, although a
    # researcher must still confirm its identity and location independently.
    return f" {name} " in f" {normalize_business_name(page.text)} "


def extract_service_tags(page_text: str) -> dict[str, str]:
    """Return service labels with the matching source phrase as evidence."""
    tags: dict[str, str] = {}
    for service, pattern in SERVICE_PATTERNS.items():
        match = re.search(pattern, page_text, re.IGNORECASE)
        if match:
            start = max(0, match.start() - 35)
            end = min(len(page_text), match.end() + 35)
            tags[service] = page_text[start:end].strip()
    # Each key occurs once per company. The phrase allows a reviewer to
    # validate context, such as whether a service is actually offered.
    return tags


def infer_business_type(service_tags: set[str], fallback_type: str) -> str:
    """Suggest a business classification from extracted service evidence."""
    residential = bool(service_tags & {"Custom home building", "New construction", "Residential remodeling", "Residential construction"})
    commercial = bool(service_tags & {"Commercial construction", "Multifamily", "Industrial"})
    if residential and commercial:
        return "Residential and commercial construction contractor"
    if commercial:
        return "Commercial construction contractor"
    if {"Custom home building", "Residential remodeling"} <= service_tags:
        return "Custom home builder and remodeler"
    if "Custom home building" in service_tags or "New construction" in service_tags:
        return "Residential home builder"
    if "Residential remodeling" in service_tags:
        return "Residential remodeling contractor"
    if "Restoration" in service_tags:
        return "Property restoration contractor"
    if "Roofing" in service_tags or "Exterior work" in service_tags:
        return "Exterior remodeling contractor"
    if "Property management" in service_tags:
        return "Property management firm"
    return fallback_type


# ---------------------------------------------------------------------------
# 4. Assemble enrichment records with provenance and review status.
# ---------------------------------------------------------------------------

def create_research_row(
    customer: CustomerBidSummary,
    profile: dict,
    license_index: dict[str, list[PublicLicense]],
    additional_source: str,
    fetch_web: bool,
    delay_seconds: float,
    page_cache: dict[str, PublicWebPage | Exception],
) -> dict[str, str | int]:
    """Combine bid statistics, saved evidence and newly extracted candidates."""
    company_name = profile.get("name") or customer.recorded_name
    records, match_method = match_license_records(company_name, license_index)
    categories = {record.category for record in records if record.category}
    license_category = " | ".join(sorted(categories)) or profile.get("licenseCategory", "")
    license_city = " | ".join(sorted({record.city for record in records if record.city})) or profile.get("licenseCity", "")
    license_state = " | ".join(sorted({record.state for record in records if record.state})) or profile.get("licenseState", "")
    license_status = " | ".join(sorted({record.status for record in records if record.status})) or profile.get("licenseStatus", "")
    license_name = " | ".join(sorted({record.legal_name for record in records})) or profile.get("licenseName", "")
    license_source = LICENSE_LOOKUP_URL if records else profile.get("licenseSource", "")
    business_type = profile.get("businessType") or license_business_type(categories)
    source_url = choose_company_source(profile, additional_source)

    # Extract new evidence independently of the saved manual classification.
    # Keep the proposed labels separate so a website change cannot silently
    # replace previously reviewed customer information.
    candidate_type = license_business_type(categories) if categories else ""
    candidate_tags: dict[str, str] = {}
    extracted_title = ""
    extracted_url = ""
    web_status = "Saved research evidence" if source_url else "Source discovery required"
    web_note = ""
    if fetch_web and source_url:
        # Reuse successful downloads and failed attempts for shared URLs.
        if source_url not in page_cache:
            try:
                page_cache[source_url] = fetch_public_page(source_url)
            except (URLError, OSError, ValueError, LookupError) as error:
                page_cache[source_url] = error
            time.sleep(delay_seconds)
        result = page_cache[source_url]
        if isinstance(result, Exception):
            web_status = "Source unavailable - review required"
            web_note = str(result)
        else:
            extracted_title = result.title
            extracted_url = result.url
            candidate_tags = extract_service_tags(result.text)
            candidate_type = infer_business_type(set(candidate_tags), candidate_type or business_type)
            if not name_matches_page(company_name, result):
                web_status = "Possible company match - review identity"
            elif candidate_tags:
                web_status = "Web service tags - review advised"
            else:
                web_status = "Service details require review"

    # Preserve the authoritative bid counts and quoted values. The candidate
    # fields record the proposed enrichment and the source used to derive it.
    return {
        "account_id": customer.account_id,
        "company_name": company_name,
        "recorded_customer_name": customer.recorded_name,
        "total_bids": customer.total_bids,
        "won_bids": customer.won_bids,
        "lost_bids": customer.lost_bids,
        "win_rate_pct": f"{customer.win_rate:.2f}",
        "loss_rate_pct": f"{100-customer.win_rate:.2f}",
        "won_quote_value": f"{customer.won_quote_value:.2f}",
        "lost_quote_value": f"{customer.lost_quote_value:.2f}",
        "business_type": business_type,
        "business_type_group": profile.get("group", "Unverified / review"),
        "specialization": profile.get("specialization", ""),
        "specialization_tags": " | ".join(profile.get("tags", [])),
        "research_status": profile.get("status", "Matched public business record" if records else "Needs identity review"),
        "research_basis": profile.get("basis", "Official public license" if records else "Research pending"),
        "saved_source_url": profile.get("source", ""),
        "saved_research_notes": profile.get("notes", ""),
        "license_name": license_name,
        "license_category": license_category,
        "license_city": license_city,
        "license_state": license_state,
        "license_status": license_status,
        "license_match_method": match_method if license_index else "Saved license evidence" if license_name else "License research pending",
        "license_source_url": license_source,
        "research_search_url": (
            "" if profile.get("status") == "Account type requires review"
            else build_search_url(company_name, license_city, license_state)
        ),
        "public_source_url": source_url,
        "extracted_source_url": extracted_url,
        "extracted_source_title": extracted_title,
        "suggested_business_type": candidate_type,
        "suggested_specialization_tags": " | ".join(candidate_tags),
        "suggested_tag_evidence": json.dumps(candidate_tags, ensure_ascii=False),
        "web_research_status": web_status,
        "web_research_note": web_note,
        "extraction_date": date.today().isoformat() if fetch_web and source_url else "",
    }


# ---------------------------------------------------------------------------
# 5. Validate and export a reviewable company-level dataset.
# ---------------------------------------------------------------------------

def export_research_csv(output_path: Path, records: list[dict[str, str | int]]) -> None:
    """Write one row per account with labels, metrics and source evidence."""
    if not records:
        raise ValueError("No customer records available to export")
    if output_path.suffix.lower() != ".csv":
        raise ValueError("The research output must be a CSV file")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8-sig", newline="") as output_file:
        writer = csv.DictWriter(output_file, fieldnames=list(records[0]))
        writer.writeheader()
        writer.writerows(records)


def validate_research_records(customers: dict[str, CustomerBidSummary], records: list[dict[str, str | int]]) -> None:
    """Verify that enrichment preserves every account and all bid counts."""
    account_ids = {row["account_id"] for row in records}
    if len(records) != len(account_ids) or account_ids != set(customers):
        raise ValueError("Research output does not contain exactly one row per customer")
    for row in records:
        customer = customers[str(row["account_id"])]
        if (row["total_bids"], row["won_bids"], row["lost_bids"]) != (customer.total_bids, customer.won_bids, customer.lost_bids):
            raise ValueError(f"Bid counts changed for {customer.account_id}")


def parse_arguments() -> argparse.Namespace:
    """Define explicit inputs for offline review and optional web extraction."""
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--output", required=True, type=Path, help="Path to the separate enrichment CSV")
    parser.add_argument("--fetch-web", action="store_true", help="Fetch known public company and industry pages")
    parser.add_argument("--source-urls", type=Path, help="Optional CSV of account IDs and company source URLs")
    parser.add_argument("--license-export", type=Path, action="append", default=[], help="Optional Minnesota DLI CSV or ZIP export")
    parser.add_argument("--delay", type=float, default=1.0, help="Seconds between new website requests")
    arguments = parser.parse_args()
    if arguments.delay < 0:
        parser.error("--delay must be nonnegative")
    return arguments


def main() -> None:
    """Run each research stage and report the reconciled output totals."""
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    arguments = parse_arguments()
    customers = build_customer_summaries()
    manifest = load_research_manifest()
    license_index = build_license_index(arguments.license_export)
    additional_sources = load_additional_sources(arguments.source_urls)
    unknown_ids = set(additional_sources) - set(customers)
    if unknown_ids:
        raise ValueError(f"Unknown source account IDs: {', '.join(sorted(unknown_ids))}")

    page_cache: dict[str, PublicWebPage | Exception] = {}
    records = []
    # Research high-volume customers first, matching the prioritization used
    # in the original customer research. Every account still receives a row.
    for customer in sorted(customers.values(), key=lambda account: (-account.total_bids, account.account_id)):
        records.append(create_research_row(
            customer, manifest.get(customer.account_id, {}), license_index,
            additional_sources.get(customer.account_id, ""), arguments.fetch_web,
            arguments.delay, page_cache,
        ))
    validate_research_records(customers, records)
    export_research_csv(arguments.output, records)
    logging.info("Exported %s customer accounts to %s", len(records), arguments.output)
    logging.info("Preserved %s closed bids (%s wins, %s losses)",
                 sum(customer.total_bids for customer in customers.values()),
                 sum(customer.won_bids for customer in customers.values()),
                 sum(customer.lost_bids for customer in customers.values()))


if __name__ == "__main__":
    main()
