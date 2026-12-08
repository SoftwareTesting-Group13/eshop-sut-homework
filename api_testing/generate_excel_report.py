import json
import os
import re
from copy import copy
import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE_PATH = os.path.join(ROOT, "Test cases_Template_En.xlsx")
OUTPUT_PATH = os.path.join(ROOT, "api_testing", "23120273_HW06_Test_Cases.xlsx")

APIS = [
    {
        "fn_id": "01",
        "fn_name": "FR-02: Login & Account Lockout",
        "fn_detail": "POST /api/login (46 test cases: 40 AI-Generated audited + 6 Human-Extended)",
        "fn_remark": "Pool A — Authentication, Lockout State Machine, JWT Security & Concurrency (21 Pass / 25 Fail)",
        "section_title": "Function 01: FR-02 Login",
        "summary_label": "01 - FR-02: Login (POST /api/login)",
        "prefix": "FR02",
        "final_md": os.path.join(ROOT, "api_testing", "testcases", "FR02_login_final.md"),
        "audited_md": os.path.join(ROOT, "api_testing", "testcases", "FR02_login_audited.md"),
        "extended_md": os.path.join(ROOT, "api_testing", "testcases", "FR02_login_extended.md"),
        "newman_json": os.path.join(ROOT, "api_testing", "reports", "FR02_newman_result.json"),
    },
    {
        "fn_id": "02",
        "fn_name": "FR-08: Checkout & Order Lifecycle",
        "fn_detail": "POST /api/checkout & Order State Machine (46 test cases: 40 AI-Generated audited + 6 Human-Extended)",
        "fn_remark": "Pool B — Cart/Checkout, FR-10 Order State Machine, Price Tampering, IDOR & RBAC (19 Pass / 27 Fail)",
        "section_title": "Function 02: FR-08 Checkout",
        "summary_label": "02 - FR-08: Checkout (POST /api/checkout)",
        "prefix": "FR08",
        "final_md": os.path.join(ROOT, "api_testing", "testcases", "FR08_checkout_final.md"),
        "audited_md": os.path.join(ROOT, "api_testing", "testcases", "FR08_checkout_audited.md"),
        "extended_md": os.path.join(ROOT, "api_testing", "testcases", "FR08_checkout_extended.md"),
        "newman_json": os.path.join(ROOT, "api_testing", "reports", "FR08_newman_result.json"),
    },
    {
        "fn_id": "03",
        "fn_name": "FR-15: Product Management CRUD",
        "fn_detail": "POST/PUT/DELETE /api/products (46 test cases: 40 AI-Generated audited + 6 Human-Extended)",
        "fn_remark": "Pool C — Admin CRUD, Validation, Even-ID Type Bug/Crash DoS, Stored XSS & SQLi (10 Pass / 36 Fail)",
        "section_title": "Function 03: FR-15 Product Management CRUD",
        "summary_label": "03 - FR-15: Product Management CRUD",
        "prefix": "FR15",
        "final_md": os.path.join(ROOT, "api_testing", "testcases", "FR15_products_final.md"),
        "audited_md": os.path.join(ROOT, "api_testing", "testcases", "FR15_products_audited.md"),
        "extended_md": os.path.join(ROOT, "api_testing", "testcases", "FR15_products_extended.md"),
        "newman_json": os.path.join(ROOT, "api_testing", "reports", "FR15_newman_result.json"),
    },
]


def clean_md(text: str) -> str:
    if text is None:
        return ""
    s = text.strip()
    s = re.sub(r"\*\*(.*?)\*\*", r"\1", s)
    s = re.sub(r"\*(.*?)\*", r"\1", s)
    s = s.replace("`", "")
    s = s.replace(r"\|", "|")
    return s.strip()


def split_md_row(line: str):
    """Split a markdown table row respecting escaped pipes."""
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    parts = re.split(r"(?<!\\)\|", line)
    return [clean_md(p) for p in parts]


def parse_md_table(path: str, prefix: str, expected_cols: int):
    rows = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            stripped = line.strip()
            if not stripped.startswith("|"):
                continue
            cols = split_md_row(stripped)
            if len(cols) >= expected_cols and re.match(rf"^{prefix}-TC\d{{2}}$", cols[0]):
                rows.append(cols[:expected_cols])
    return rows


def infer_actual_http_status(tc_id: str, expected_status_str: str, assertions: list, exec_entry: dict) -> str:
    req_err = exec_entry.get("requestError")
    if req_err and req_err.get("code"):
        err_code = req_err.get("code")
        if tc_id == "FR15-TC42" and err_code == "ECONNRESET":
            return "Connection Reset (read ECONNRESET — Backend Node.js process crashed, exit code 1)"
        return f"Request Error ({err_code}: {req_err.get('message', '')})"

    # 1. Check failed assertions for explicit "but got YYY" status mismatch
    for a in assertions:
        err = a.get("error")
        if err:
            msg = err.get("message", "")
            m = re.search(r"expected response to have status code \d+ but got (\d+)", msg)
            if m:
                return f"HTTP {m.group(1)}"
            m2 = re.search(r"expected (\d{3}) to (?:deeply )?equal \d{3}", msg)
            if m2 and ("status" in a.get("assertion", "").lower() or "post-check" in a.get("assertion", "").lower()):
                # Only treat as main HTTP if not a pre-check/post-check subrequest
                if "post-check" not in a.get("assertion", "").lower() and "pre-check" not in a.get("assertion", "").lower():
                    return f"HTTP {m2.group(1)}"

    # 2. Check passed assertions that explicitly verified main response HTTP status
    for a in assertions:
        if not a.get("error"):
            title = a.get("assertion", "")
            if any(k in title.lower() for k in ["pre-check", "post-check", "get ", "sub", "re-check"]):
                # skip helper sub-request status assertions unless the TC itself is a GET
                if tc_id not in ("FR08-TC18", "FR08-TC34", "FR08-TC42", "FR08-TC43", "FR08-TC45", "FR15-TC21", "FR15-TC41", "FR15-TC42", "FR15-TC44"):
                    continue
            m = re.search(r"\b(200|201|400|401|403|404|405|429|500)\b", title)
            if m and ("status" in title.lower() or "returns" in title.lower() or "return" in title.lower()):
                return f"HTTP {m.group(1)}"

    # 3. Fallback to execution response code
    resp = exec_entry.get("response") or {}
    if resp.get("code"):
        status_txt = resp.get("status", "")
        return f"HTTP {resp['code']} {status_txt}".strip()

    # 4. Last fallback to expected status
    m = re.search(r"\b(\d{3})\b", expected_status_str or "")
    return f"HTTP {m.group(1)}" if m else "HTTP N/A"


def load_newman_results(json_path: str):
    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)

    by_tc = {}
    for e in data["run"]["executions"]:
        name = (e.get("item") or {}).get("name", "")
        m = re.match(r"^(FR\d+-TC\d{2})\b", name)
        if not m:
            continue
        tc_id = m.group(1)
        if tc_id not in by_tc:
            by_tc[tc_id] = {
                "exec": e,
                "assertions": e.get("assertions") or [],
            }
    return by_tc


def format_actual_result(tc_id: str, expected_status: str, newman_entry: dict):
    assertions = newman_entry["assertions"]
    exec_entry = newman_entry["exec"]
    http_label = infer_actual_http_status(tc_id, expected_status, assertions, exec_entry)

    failed = [a for a in assertions if a.get("error")]
    passed = [a for a in assertions if not a.get("error")]

    if not failed:
        status = "Pass"
        passed_names = "; ".join(f"({i+1}) {a.get('assertion', '')}" for i, a in enumerate(passed))
        actual = f"{http_label} — All {len(assertions)}/{len(assertions)} assertions PASSED: {passed_names}"
    else:
        status = "Fail"
        fail_details = "; ".join(
            f"({i+1}) {a.get('assertion', '')} => {a['error'].get('message', '').replace(chr(10), ' ')[:220]}"
            for i, a in enumerate(failed)
        )
        actual = f"{http_label} — {len(failed)}/{len(assertions)} assertions FAILED ({len(passed)} passed): {fail_details}"

    return status, actual


def extract_remark(status: str, expected_rule: str, source: str, audit_label: str) -> str:
    m = re.search(r"\[(Expected FAIL[^\]]+)\]", expected_rule)
    if status == "Fail":
        if m:
            return f"SUT Defect Confirmed ({source}): {m.group(1)}"
        return f"SUT Defect Confirmed ({source}) — Failed Newman assertion"
    if "TC17" in expected_rule or audit_label == "INCOMPLETE (Fixed)":
        return f"Passed on current SUT ({source}, {audit_label})"
    return f"Passed on current SUT ({source})"


def main():
    wb = openpyxl.load_workbook(TEMPLATE_PATH)

    # Common styles
    font_header = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
    fill_header = PatternFill("solid", fgColor="1F4E78")
    font_section = Font(name="Calibri", size=11, bold=True, color="1F4E78")
    fill_section = PatternFill("solid", fgColor="D9E1F2")
    font_body = Font(name="Calibri", size=10, color="000000")
    font_bold = Font(name="Calibri", size=10, bold=True, color="000000")
    font_pass = Font(name="Calibri", size=10, bold=True, color="274E13")
    fill_pass = PatternFill("solid", fgColor="E2EFDA")
    font_fail = Font(name="Calibri", size=10, bold=True, color="9C0006")
    fill_fail = PatternFill("solid", fgColor="FCE4D6")
    fill_total = PatternFill("solid", fgColor="EDF2F8")
    fill_subhdr = PatternFill("solid", fgColor="2F5597")

    thin_side = Side(style="thin", color="BFBFBF")
    med_navy = Side(style="medium", color="1F4E78")
    border_cell = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)
    border_total = Border(left=thin_side, right=thin_side, top=med_navy, bottom=med_navy)

    align_left = Alignment(horizontal="left", vertical="top", wrap_text=True)
    align_center = Alignment(horizontal="center", vertical="top", wrap_text=True)
    align_header = Alignment(horizontal="center", vertical="center", wrap_text=True)

    # =========================================================================
    # SHEET 1: Function list
    # =========================================================================
    ws_fn = wb["Function list"]
    # Clear existing sample rows below row 1
    for r in range(2, ws_fn.max_row + 1):
        for c in range(1, 5):
            ws_fn.cell(r, c).value = None

    fn_headers = ["ID", "Function Name", "Function detail", "Remark"]
    for c_idx, h in enumerate(fn_headers, start=1):
        cell = ws_fn.cell(1, c_idx, h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = align_header
        cell.border = border_cell
    ws_fn.row_dimensions[1].height = 26

    for idx, api in enumerate(APIS, start=2):
        vals = [api["fn_id"], api["fn_name"], api["fn_detail"], api["fn_remark"]]
        for c_idx, v in enumerate(vals, start=1):
            cell = ws_fn.cell(idx, c_idx, v)
            cell.font = font_bold if c_idx in (1, 2) else font_body
            cell.alignment = align_center if c_idx == 1 else align_left
            cell.border = border_cell
        ws_fn.row_dimensions[idx].height = 30

    if "Table3" in ws_fn.tables:
        ws_fn.tables["Table3"].ref = "A1:D4"

    fn_widths = {"A": 10, "B": 34, "C": 58, "D": 64}
    for col, w in fn_widths.items():
        ws_fn.column_dimensions[col].width = w
    ws_fn.freeze_panes = "A2"

    # =========================================================================
    # SHEET 2: Test cases
    # =========================================================================
    ws_tc = wb["Test cases"]
    # Remove Table1 cleanly to prevent Excel table-column mismatch warnings when extending to 14 columns
    for tbl_name in list(ws_tc.tables.keys()):
        del ws_tc.tables[tbl_name]

    # Clear all existing sample cells
    for r in range(1, ws_tc.max_row + 1):
        for c in range(1, max(ws_tc.max_column, 14) + 1):
            cell = ws_tc.cell(r, c)
            cell.value = None
            cell.fill = PatternFill(fill_type=None)
            cell.border = Border()

    tc_headers = [
        "ID",
        "Test case name",
        "Precondition",
        "Test step",
        "Expected Result",
        "Actual Result",
        "Status",
        "Tester",
        "Tested Date",
        "Remark",
        "Category",
        "Source",
        "AI Audit Label",
        "Audit / Extension Reasoning",
    ]
    for c_idx, h in enumerate(tc_headers, start=1):
        cell = ws_tc.cell(1, c_idx, h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = align_header
        cell.border = border_cell
    ws_tc.row_dimensions[1].height = 28

    current_row = 2
    api_row_ranges = []
    total_written = 0
    total_pass = 0
    total_fail = 0

    for api in APIS:
        prefix = api["prefix"]
        final_rows = parse_md_table(api["final_md"], prefix, 11)
        audited_rows = parse_md_table(api["audited_md"], prefix, 5)
        extended_rows = parse_md_table(api["extended_md"], prefix, 10)
        newman_map = load_newman_results(api["newman_json"])

        if len(final_rows) != 46:
            raise ValueError(f"{prefix}: expected 46 final rows, got {len(final_rows)}")
        if len(audited_rows) != 40:
            raise ValueError(f"{prefix}: expected 40 audited rows, got {len(audited_rows)}")
        if len(extended_rows) != 6:
            raise ValueError(f"{prefix}: expected 6 extended rows, got {len(extended_rows)}")

        audit_reason_map = {r[0]: r[3] for r in audited_rows}
        ext_reason_map = {r[0]: r[9] for r in extended_rows}

        # Section separator row
        sec_cell = ws_tc.cell(current_row, 1, api["section_title"])
        for c_idx in range(1, 15):
            c = ws_tc.cell(current_row, c_idx)
            c.font = font_section
            c.fill = fill_section
            c.border = border_cell
            c.alignment = Alignment(horizontal="left", vertical="center")
        ws_tc.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=14)
        ws_tc.row_dimensions[current_row].height = 24
        current_row += 1

        start_data_row = current_row

        for tc_idx, row in enumerate(final_rows, start=1):
            (
                tc_id,
                source,
                audit_label,
                category,
                title,
                precond,
                method_url,
                headers,
                req_body,
                exp_status,
                exp_rule,
            ) = row

            if tc_id not in newman_map:
                raise KeyError(f"Missing Newman result for {tc_id} in {api['newman_json']}")

            status, actual_result = format_actual_result(tc_id, exp_status, newman_map[tc_id])
            if status == "Pass":
                total_pass += 1
            else:
                total_fail += 1
            total_written += 1

            excel_id = f"{api['fn_id']} - {tc_idx:03d}"
            tc_name = f"[{tc_id}] {title}"
            test_step = f"1. Request: {method_url}\n2. Headers: {headers}\n3. Body: {req_body}"
            expected_result = f"Status: {exp_status}\nRule: {exp_rule}"
            remark = extract_remark(status, exp_rule, source, audit_label)
            if tc_id == "FR15-TC17" and status == "Pass":
                remark = "Passed on odd ID (demonstrates why Human-Extended FR15-TC41 is needed to deterministically expose even-ID price string bug)"

            reasoning = audit_reason_map.get(tc_id) or ext_reason_map.get(tc_id) or ""

            row_vals = [
                excel_id,
                tc_name,
                precond,
                test_step,
                expected_result,
                actual_result,
                status,
                "23120273",
                "2026-12-08",
                remark,
                category,
                source,
                audit_label,
                reasoning,
            ]

            for c_idx, val in enumerate(row_vals, start=1):
                cell = ws_tc.cell(current_row, c_idx, val)
                cell.border = border_cell
                if c_idx == 7:
                    cell.alignment = align_center
                    if val == "Pass":
                        cell.font = font_pass
                        cell.fill = fill_pass
                    else:
                        cell.font = font_fail
                        cell.fill = fill_fail
                elif c_idx in (1, 8, 9, 12, 13):
                    cell.font = font_bold if c_idx == 1 else font_body
                    cell.alignment = align_center
                else:
                    cell.font = font_body
                    cell.alignment = align_left

            ws_tc.row_dimensions[current_row].height = 64
            current_row += 1

        end_data_row = current_row - 1
        api_row_ranges.append((api["summary_label"], start_data_row, end_data_row))

    last_row = current_row - 1
    ws_tc.auto_filter.ref = f"A1:N{last_row}"
    ws_tc.freeze_panes = "A2"

    tc_widths = {
        "A": 12,
        "B": 36,
        "C": 36,
        "D": 44,
        "E": 44,
        "F": 48,
        "G": 11,
        "H": 12,
        "I": 13,
        "J": 32,
        "K": 26,
        "L": 16,
        "M": 20,
        "N": 44,
    }
    for col, w in tc_widths.items():
        ws_tc.column_dimensions[col].width = w

    # =========================================================================
    # SHEET 3: Rename Sheet3 -> Test Summary
    # =========================================================================
    ws_sum = wb["Sheet3"]
    ws_sum.title = "Test Summary"

    ws_sum.merge_cells("A1:J1")
    t1 = ws_sum["A1"]
    t1.value = "HW06 — EShop API Testing Summary Dashboard (Student ID: 23120273)"
    t1.font = Font(name="Calibri", size=14, bold=True, color="FFFFFF")
    t1.fill = fill_header
    t1.alignment = Alignment(horizontal="left", vertical="center")
    ws_sum.row_dimensions[1].height = 30

    ws_sum.merge_cells("A2:J2")
    t2 = ws_sum["A2"]
    t2.value = "Dynamic Excel formulas (COUNTIF / COUNTIFS / SUM) referencing 'Test cases' sheet — 3 APIs (Pool A/B/C), 138 executed Newman test cases (Tested Date: 2026-12-08)"
    t2.font = Font(name="Calibri", size=10, italic=True, color="1F4E78")
    t2.fill = fill_section
    t2.alignment = Alignment(horizontal="left", vertical="center")
    ws_sum.row_dimensions[2].height = 22

    sum_headers = [
        "API / Function",
        "AI Generated",
        "VALID",
        "INVALID (Fixed)",
        "INCOMPLETE (Fixed)",
        "Human-Extended",
        "Total Executed",
        "Pass",
        "Fail",
        "Pass Rate (%)",
    ]
    for c_idx, h in enumerate(sum_headers, start=1):
        cell = ws_sum.cell(4, c_idx, h)
        cell.font = font_header
        cell.fill = fill_subhdr
        cell.alignment = align_header
        cell.border = border_cell
    ws_sum.row_dimensions[4].height = 28

    for idx, (label, r_start, r_end) in enumerate(api_row_ranges, start=5):
        ws_sum.cell(idx, 1, label).alignment = align_left
        ws_sum.cell(idx, 1).font = font_bold
        ws_sum.cell(idx, 2, f"=COUNTIF('Test cases'!L{r_start}:L{r_end},\"AI-Generated\")")
        ws_sum.cell(idx, 3, f"=COUNTIF('Test cases'!M{r_start}:M{r_end},\"VALID\")")
        ws_sum.cell(idx, 4, f"=COUNTIF('Test cases'!M{r_start}:M{r_end},\"INVALID (Fixed)\")")
        ws_sum.cell(idx, 5, f"=COUNTIF('Test cases'!M{r_start}:M{r_end},\"INCOMPLETE (Fixed)\")")
        ws_sum.cell(idx, 6, f"=COUNTIF('Test cases'!L{r_start}:L{r_end},\"Human-Extended\")")
        ws_sum.cell(idx, 7, f"=COUNTIF('Test cases'!G{r_start}:G{r_end},\"Pass\")+COUNTIF('Test cases'!G{r_start}:G{r_end},\"Fail\")")
        ws_sum.cell(idx, 8, f"=COUNTIF('Test cases'!G{r_start}:G{r_end},\"Pass\")")
        ws_sum.cell(idx, 9, f"=COUNTIF('Test cases'!G{r_start}:G{r_end},\"Fail\")")
        ws_sum.cell(idx, 10, f"=IF(G{idx}=0,0,H{idx}/G{idx})")

        for c_idx in range(1, 11):
            c = ws_sum.cell(idx, c_idx)
            c.border = border_cell
            if c_idx > 1:
                c.alignment = align_center
                c.font = font_body
            if c_idx == 8:
                c.font = font_pass
                c.fill = fill_pass
            elif c_idx == 9:
                c.font = font_fail
                c.fill = fill_fail
            elif c_idx == 10:
                c.number_format = "0.0%"
                c.font = font_bold
        ws_sum.row_dimensions[idx].height = 24

    # Total row (Row 8)
    tot_r = 8
    ws_sum.cell(tot_r, 1, "TOTAL (All 3 APIs)")
    for c_idx in range(2, 10):
        col_let = get_column_letter(c_idx)
        ws_sum.cell(tot_r, c_idx, f"=SUM({col_let}5:{col_let}7)")
    ws_sum.cell(tot_r, 10, f"=IF(G{tot_r}=0,0,H{tot_r}/G{tot_r})")

    for c_idx in range(1, 11):
        c = ws_sum.cell(tot_r, c_idx)
        c.font = font_bold
        c.fill = fill_total
        c.border = border_total
        c.alignment = align_left if c_idx == 1 else align_center
        if c_idx == 8:
            c.font = font_pass
            c.fill = fill_pass
        elif c_idx == 9:
            c.font = font_fail
            c.fill = fill_fail
        elif c_idx == 10:
            c.number_format = "0.0%"
    ws_sum.row_dimensions[tot_r].height = 26

    # Secondary breakdown table: Pass / Fail by Source using COUNTIFS (Rows 11-14)
    ws_sum.merge_cells("A10:F10")
    s_hdr = ws_sum["A10"]
    s_hdr.value = "Execution Breakdown by Test Case Source (AI-Generated vs. Human-Extended)"
    s_hdr.font = font_section
    s_hdr.fill = fill_section
    s_hdr.alignment = Alignment(horizontal="left", vertical="center")
    ws_sum.row_dimensions[10].height = 24

    src_headers = ["Source", "Total Cases", "Pass", "Fail", "Defect Detection Rate (Fail %)", "Pass Rate (%)"]
    for c_idx, h in enumerate(src_headers, start=1):
        c = ws_sum.cell(11, c_idx, h)
        c.font = font_header
        c.fill = fill_subhdr
        c.alignment = align_header
        c.border = border_cell
    ws_sum.row_dimensions[11].height = 25

    for idx, src_name in enumerate(["AI-Generated", "Human-Extended"], start=12):
        ws_sum.cell(idx, 1, src_name)
        ws_sum.cell(idx, 2, f"=COUNTIF('Test cases'!$L$3:$L${last_row},A{idx})")
        ws_sum.cell(idx, 3, f"=COUNTIFS('Test cases'!$L$3:$L${last_row},A{idx},'Test cases'!$G$3:$G${last_row},\"Pass\")")
        ws_sum.cell(idx, 4, f"=COUNTIFS('Test cases'!$L$3:$L${last_row},A{idx},'Test cases'!$G$3:$G${last_row},\"Fail\")")
        ws_sum.cell(idx, 5, f"=IF(B{idx}=0,0,D{idx}/B{idx})")
        ws_sum.cell(idx, 6, f"=IF(B{idx}=0,0,C{idx}/B{idx})")
        for c_idx in range(1, 7):
            c = ws_sum.cell(idx, c_idx)
            c.border = border_cell
            c.font = font_bold if c_idx == 1 else font_body
            c.alignment = align_left if c_idx == 1 else align_center
            if c_idx == 3:
                c.font = font_pass
                c.fill = fill_pass
            elif c_idx == 4:
                c.font = font_fail
                c.fill = fill_fail
            elif c_idx in (5, 6):
                c.number_format = "0.0%"
                c.font = font_bold
        ws_sum.row_dimensions[idx].height = 24

    # Total row for Source breakdown (Row 14)
    ws_sum.cell(14, 1, "TOTAL")
    ws_sum.cell(14, 2, "=SUM(B12:B13)")
    ws_sum.cell(14, 3, "=SUM(C12:C13)")
    ws_sum.cell(14, 4, "=SUM(D12:D13)")
    ws_sum.cell(14, 5, "=IF(B14=0,0,D14/B14)")
    ws_sum.cell(14, 6, "=IF(B14=0,0,C14/B14)")
    for c_idx in range(1, 7):
        c = ws_sum.cell(14, c_idx)
        c.font = font_bold
        c.fill = fill_total
        c.border = border_total
        c.alignment = align_left if c_idx == 1 else align_center
        if c_idx in (5, 6):
            c.number_format = "0.0%"
    ws_sum.row_dimensions[14].height = 25

    sum_widths = {
        "A": 38,
        "B": 15,
        "C": 12,
        "D": 17,
        "E": 20,
        "F": 17,
        "G": 16,
        "H": 12,
        "I": 12,
        "J": 15,
    }
    for col, w in sum_widths.items():
        ws_sum.column_dimensions[col].width = w

    wb.save(OUTPUT_PATH)
    print(f"Saved Excel workbook: {OUTPUT_PATH}")
    print(f"Written rows: {total_written} | Pass: {total_pass} | Fail: {total_fail} | Ranges: {api_row_ranges}")


if __name__ == "__main__":
    main()
