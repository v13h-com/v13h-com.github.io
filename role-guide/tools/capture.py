"""Rebuild the role guide's screenshots: `uv run python docs/role-guide/tools/capture.py` (from the repo root).

Builds its own throwaway demo database in a temporary folder (never the database of `.env`, never the real
book), adds a few waiting items, starts the app on it, drives headless Chrome and writes
`assets/img/*.webp` plus `assets/shots.js`: for every picture its size and, for every named mark, the boxes to
highlight in percent of the picture. The guide's steps refer to marks by name, so after a screen changes it is
enough to run this again; a mark that no longer finds its element stops the run.

Needs Google Chrome (or Edge) and `websockets` (installed with uvicorn[standard]).
"""

import asyncio
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.request
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "docs" / "role-guide" / "assets"
PORT, DEBUG_PORT, PASSWORD, WIDTH = 8794, 9334, "tvs2026", 1440
BASE = f"http://127.0.0.1:{PORT}"
BROWSERS = (r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe", "/usr/bin/google-chrome")


# ------------------------------------------------------------------ demo world


async def prepare(db_file: Path) -> None:
    """Items waiting at every desk, entered through the app's own screens by the demo users."""
    import sqlite3

    import httpx

    from app.core import clock, security
    from app.core.config import get_settings
    from app.main import create_app
    from app.services import import_templates

    app = create_app(get_settings())
    today = clock.today_ict()
    clients: dict[str, httpx.AsyncClient] = {}

    def one(sql: str, *args):
        con = sqlite3.connect(db_file)
        try:
            row = con.execute(sql, args).fetchone()
        finally:
            con.close()
        if row is None:
            raise SystemExit(f"demo record missing: {sql} {args}")
        return row[0]

    async def as_user(name: str) -> httpx.AsyncClient:
        if name not in clients:
            c = httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://demo")
            await c.get("/login")
            r = await c.post("/auth/login", data={"username": name, "password": PASSWORD,
                                                  "csrf_token": c.cookies[security.CSRF_COOKIE]})
            assert r.status_code == 303, r.text[:300]
            clients[name] = c
        return clients[name]

    async def form(user: str, path: str, files=None, **data) -> None:
        c = await as_user(user)
        r = await c.post(path, data={**data, "csrf_token": c.cookies[security.CSRF_COOKIE]}, files=files)
        where = r.headers.get("location", "")
        if r.status_code != 303 or "error=" in where:
            raise SystemExit(f"{user} {path}: {r.status_code} {where or r.text[:1500]}")

    async def api(user: str, path: str, **body) -> dict:
        c = await as_user(user)
        r = await c.post("/api/v1/transactions" + path, json=body,
                         headers={"X-CSRF-Token": c.cookies[security.CSRF_COOKIE]})
        if r.status_code >= 400:
            raise SystemExit(f"{user} {path}: {r.status_code} {r.text[:600]}")
        return r.json()["transaction"]

    def iso(days: int) -> str:
        return (today + timedelta(days=days)).isoformat()

    pf = one("select id from portfolios where portfolio_code='PROP01'")
    vcb = one("select id from entities where entity_code='VCB'")
    ssi = one("select id from entities where entity_code='SSI'")
    current = one("select default_receiving_account_id from portfolios where id=?", pf)
    bond = one("select id from assets where internal_code like 'BOND%' or sub_asset_class='BANK_BOND'")
    cd = one("select id from assets where sub_asset_class='CD_BANK'")

    # A second bank and a second portfolio with its account
    await form("accountant", "/registry/entities", entity_code="BIDV", symbol="BID", is_active="1",
               legal_name="Joint Stock Commercial Bank for Investment and Development of Vietnam",
               short_name="BIDV", entity_type="BANK", country_code="VN",
               roles=["ISSUER", "COUNTERPARTY", "LENDER", "CUSTODIAN"])
    bidv = one("select id from entities where entity_code='BIDV'")
    await form("maker", "/registry/portfolios", portfolio_code="TRE-HTM", portfolio_name="Treasury",
               portfolio_group="TREASURY", accounting_book="HTM", status="ACTIVE",
               portfolio_type=one("select portfolio_type from portfolios where id=?", pf))
    tre = one("select id from portfolios where portfolio_code='TRE-HTM'")
    for name in ("checker", "accountant", "risk"):
        await form("admin", f"/admin/users/{one('select id from users where username=?', name)}/portfolios",
                   portfolio_group="TREASURY", access_level="READ")
    await form("accountant", "/registry/cash", portfolio_id=str(tre), bank_entity_id=str(bidv), is_active="1",
               account_code="TRE-BIDV-CUR", account_number="1200000001", account_type="CURRENT")
    tre_cur = one("select id from cash_accounts where account_code='TRE-BIDV-CUR'")
    await form("maker", f"/registry/portfolios/{tre}", portfolio_code="TRE-HTM", portfolio_name="Treasury",
               portfolio_group="TREASURY", accounting_book="HTM", status="ACTIVE",
               portfolio_type=one("select portfolio_type from portfolios where id=?", pf),
               default_receiving_account_id=str(tre_cur))
    await form("accountant", "/cash/transfers", from_account_id=str(current), to_account_id=str(tre_cur),
               amount="250,000,000", description="Funding the Treasury portfolio")

    # Tickets: one draft, two waiting (one over a limit), one approved and waiting for its cash
    async def buy(asset: int, quantity: str, price: str, submit: bool = True) -> dict:
        return await api("maker", "", portfolio_id=pf, transaction_type="BUY", asset_id=asset, submit=submit,
                         counterparty_entity_id=ssi, settlement_cash_account_id=current,
                         trade_date=today.isoformat(), quantity=quantity, clean_price=price)

    ready = await buy(bond, "1000", "100200")
    await api("checker", f"/{ready['id']}/approve", version=ready["version"])
    await buy(bond, "500", "100150")
    over = await buy(cd, "2500", "97200")
    await buy(bond, "300", "100100", submit=False)
    c = await as_user("checker")  # the refusal is the point: it records the breach risk management may override
    r = await c.post(f"/api/v1/transactions/{over['id']}/approve", json={"version": over["version"]},
                     headers={"X-CSRF-Token": c.cookies[security.CSRF_COOKIE]})
    assert r.status_code == 409, r.text

    # An asset waiting for approval
    await form("maker", "/registry/assets", sub_asset_class="TD_BANK", issuer_entity_id=str(bidv),
               asset_name="BIDV term deposit 6 months", issue_date=today.isoformat(), maturity_date=iso(182),
               contract_code="HDTG-001/2026", listing_status="NA", par_value="1,000,000,000", coupon_type="FIXED",
               coupon_frequency="AT_MATURITY", current_coupon_rate="6.20", day_count_convention="ACT_365",
               settlement_convention="T0", roll_convention="FOLLOWING", is_pledgeable="1", is_tradable="1")

    # Financing: a pledge, one loan running, one waiting; a facility waiting
    line = one("select id from credit_facilities where facility_code='VCB-HM-2026'")
    await form("maker", f"/facilities/{line}/pledge", facility_id=str(line), asset_id=str(bond), quantity="5000",
               haircut_pct="10", notes="secures KUNN-01/2026")
    async def draw(code: str, amount: str, days: int, start: int = 0) -> None:
        await form("maker", "/borrowing/drawdowns", facility_id=str(line), disbursement_account_id=str(current),
                   promissory_note_code=code, promissory_note_name=f"Promissory note {code}",
                   trade_date=iso(start), drawdown_date=iso(start), maturity_date=iso(days), principal_amount=amount,
                   interest_rate="7.20", interest_payment_type="END_OF_TERM", loan_purpose="Working capital")
    con = sqlite3.connect(db_file)  # the seed's facility starts today; the loan shown should already owe interest
    con.execute("update credit_facilities set effective_date=? where id=?", (iso(-30), line))
    con.commit()
    con.close()
    await draw("KUNN-01/2026", "150,000,000", 5, start=-20)
    first = one("select id from loan_drawdowns where promissory_note_code='KUNN-01/2026'")
    await form("checker", f"/borrowing/drawdowns/{first}/approve",
               version=str(one("select version from loan_drawdowns where id=?", first)))
    await draw("KUNN-02/2026", "80,000,000", 90)
    await form("maker", "/facilities", facility_type="UNSECURED_CREDIT", facility_code="BIDV-TC-2026",
               lender_entity_id=str(bidv), portfolio_id=str(pf), facility_contract_number="HDTD-07/2026",
               facility_limit_amount="50,000,000,000", interest_rate="7.80", max_ltv_ratio="100", effective_date=today.isoformat(),
               maturity_date=iso(365), tenor_months="12")

    # Owed to and by us: one rolling payable, one receivable
    await form("accountant", "/receivables", direction="PAYABLE", category="TRADE_SETTLEMENT", portfolio_id=str(pf),
               counterparty_entity_id=str(ssi), amount="120,000,000", issue_date=iso(-7), due_date=iso(1),
               description="Daily rolling brokerage settlement")
    await form("accountant", "/receivables", direction="RECEIVABLE", category="FEE", portfolio_id=str(pf),
               counterparty_entity_id=str(vcb), amount="35,000,000", issue_date=iso(-20), due_date=iso(-3),
               description="Custody fee refund")

    # A limit waiting for a second person
    await form("risk", "/risk-limits", limit_code="BIDV-GROUP", limit_type="ISSUER_GROUP", scope="HOUSE",
               target_entity_id=str(bidv), max_exposure_amount="3,000,000,000", warning_threshold_pct="80",
               effective_date=today.isoformat(), status="ACTIVE")

    # An import file checked and waiting for its commit
    from app.core.constants import ImportBatchType
    columns = list(import_templates.columns(ImportBatchType.ENTITIES))
    rows = [{"entity_code": "TCB", "symbol": "TCB", "legal_name": "Techcombank", "short_name": "Techcombank",
             "entity_type": "BANK", "country_code": "VN", "roles": "ISSUER"},
            {"entity_code": "MBB", "symbol": "MBB", "legal_name": "Military Commercial Joint Stock Bank",
             "short_name": "MB", "entity_type": "BANK", "country_code": "VN", "roles": "ISSUER"}]
    text = "\n".join([",".join(columns)] + [",".join(r.get(x, "") for x in columns) for r in rows])
    await form("maker", "/imports", batch_type="ENTITIES",
               files={"file": ("entities.csv", text.encode(), "text/csv")})
    # The seed has no exco login: created on Users, then given the demo password directly (throwaway database)
    c = await as_user("admin")
    r = await c.post("/admin/users", data={"username": "exco", "full_name": "Exco (demo)", "roles": ["exco"], "email": "exco@tvs-pms.local",
                                           "csrf_token": c.cookies[security.CSRF_COOKIE]})
    assert r.status_code < 400, r.text[:500]
    con = sqlite3.connect(db_file)
    con.execute("update users set must_change_password=0, password_hash=(select password_hash from users "
                "where username='maker') where username='exco'")
    con.commit()
    con.close()
    for c in clients.values():
        await c.aclose()
    await app.state.db.dispose()


# ------------------------------------------------------------------ pictures

# In the page: F = the field around an input, B = a button or link by its text, C = the card with a heading,
# R = the table row holding a text, Q = a plain selector. A mark may join several with [a, b].
HELPERS = r"""
window.__q = {
  Q: function (s) { return document.querySelector(s); },
  F: function (n, root) {  // a date field's own input is hidden behind the picker's
       var e = Array.prototype.find.call((root || document.querySelector('main')).querySelectorAll('[name="' + n + '"]'),
         function (x) { return x.type !== 'hidden' || x._flatpickr; });
       return e && (e.closest('.field') || e.closest('label') || e.parentElement); },
  B: function (t, root) { return Array.prototype.find.call((root || document.querySelector('main') || document)
       .querySelectorAll('button, a'), function (b) { return b.offsetParent && b.textContent.replace(/\s+/g, ' ').trim() === t; }); },
  H: function (t) { return Array.prototype.find.call(document.querySelectorAll('main h1, main h2'),
       function (h) { return h.textContent.replace(/\s+/g, ' ').trim().indexOf(t) === 0; }); },
  C: function (t) { var h = window.__q.H(t); return h && (h.closest('.card, section') || h.nextElementSibling); },
  T: function (t) { var e = window.__q.H(t); while (e && !(e.querySelector && e.querySelector('table'))) e = e.nextElementSibling;
       return e; },
  R: function (t) { return Array.prototype.find.call(document.querySelectorAll('main tbody tr'),
       function (r) { return r.textContent.indexOf(t) >= 0; }); },
  N: function (p) { return document.querySelector('.sidebar a[href="' + p + '"]'); }
};
"""

SHOTS: list[dict] = []


def shot(name: str, user: str | None, path: str, marks: dict[str, str], *, setup: str = "", wait: float = 0.3,
         crop: str = "") -> None:
    SHOTS.append({"name": name, "user": user, "path": path, "marks": marks, "setup": setup, "wait": wait, "crop": crop})


SET = """
function set(n, v, root) { var e = Array.prototype.find.call((root || document).querySelectorAll('[name="' + n + '"]'),
    function (x) { return x.type !== 'hidden' || x._flatpickr; });
  if (!e) throw new Error('no field ' + n);
  if (e._flatpickr) { e._flatpickr.setDate(v, true, 'Y-m-d'); return; }
  if (e.tagName === 'SELECT' && !Array.prototype.some.call(e.options, function (o) { return o.value === String(v); })) {
    var o = Array.prototype.find.call(e.options, function (o) { return o.textContent.indexOf(v) >= 0 && !o.disabled; });
    if (!o) throw new Error('no option ' + v + ' in ' + n); v = o.value; }
  e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); }
"""


def define(today: date) -> None:
    def iso(days: int) -> str:
        return (today + timedelta(days=days)).isoformat()

    # everyone
    shot("login", None, "/login", {"form": "Q('form')", "user": "Q('[name=username]')", "pass": "Q('[name=password]')",
                                   "go": "Q('form button[type=submit]')"})
    shot("password", "maker", "/change-password", {"form": "Q('main form')"})
    shot("dashboard", "exco", "/dashboard", {
        "menu": "Q('#sidebar')", "filter": "Q('main form')", "tiles": "Q('main .card-grid')",
        "top": "Q('header.topbar') || Q('.topbar')", "portfolios": "T('Portfolios')"}, wait=1.5)
    # maker
    ticket = SET + ("set('portfolio_id','Proprietary'); set('transaction_type','BUY'); set('asset_id','BOND.VCB');"
                    f"set('counterparty_entity_id','SSI'); set('settlement_cash_account_id','PROP01-CUR'); set('trade_date','{today.isoformat()}');"
                    "set('quantity','1000'); set('clean_price','100200'); document.getElementById('add-fee').click();"
                    "var amt=document.querySelector('#fee-lines tr input'); amt.value='500000'; amt.dispatchEvent(new Event('input',{bubbles:true}));")
    shot("trade-quote", "maker", "/trade-entry", {
        "portfolio": "[F('portfolio_id'), F('transaction_type')]", "asset": "[F('asset_id'), F('counterparty_entity_id')]",
        "account": "F('settlement_cash_account_id')", "numbers": "[F('trade_date'), F('quantity'), F('clean_price')]",
        "settlement": "F('settlement_date')",
        "fees": "[Q('#fee-lines'), Q('#add-fee')]", "quote": "C('Quote')", "simulate": "Q('#btn-simulate')"},
        setup=ticket, wait=2.5)
    shot("trade", "maker", "/trade-entry", {
        "whatif": "C('What-If')", "draft": "Q('#btn-draft')", "submit": "Q('#btn-submit')"},
        setup=ticket + "setTimeout(function(){document.getElementById('btn-simulate').click();},900);", wait=3)
    shot("repo", "maker", "/trade-entry", {
        "type": "F('transaction_type')", "leg": "F('repo_leg')",
        "terms": "[F('repo_rate'), F('repo_term_days'), F('repo_haircut_pct'), F('repo_price_basis')]"},
        setup=SET + "set('portfolio_id','Proprietary'); set('transaction_type','REPO_SELL_PLEDGE'); set('repo_leg','OPEN');", wait=.8)
    shot("blotter-maker", "maker", "/blotter", {
        "filters": "Q('main form') || Q('main .toolbar')", "submit": "B('Submit')", "cancel": "B('Cancel')",
        "table": "Q('main table')", "status": "Q('main th[aria-sort], main table thead')"})
    shot("entity", "maker", "/registry/entities/new", {
        "codes": "[F('entity_code'), F('symbol')]", "names": "[F('legal_name'), F('short_name')]", "type": "F('entity_type')",
        "parent": "[F('parent_entity_id'), F('branch_name')]", "roles": "Q('main fieldset') || F('roles')",
        "save": "B('Create entity')"})
    shot("portfolio", "maker", "/registry/portfolios/new", {
        "codes": "[F('portfolio_code'), F('portfolio_name'), F('portfolio_group')]", "book": "F('accounting_book')",
        "legal": "F('legal_entity_id')", "save": "B('Create portfolio')"})
    shot("portfolio-edit", "maker", "/registry/portfolios/__TRE__/edit", {
        "account": "F('default_receiving_account_id')", "save": "B('Save portfolio')"})
    shot("asset", "maker", "/registry/assets/new", {
        "class": "[F('sub_asset_class'), F('issuer_entity_id')]", "dates": "[F('maturity_date'), F('issue_date')]",
        "code": "[F('internal_code'), F('contract_code')]", "amounts": "[F('par_value'), F('redemption_value_per_unit')]",
        "interest": "[F('coupon_type'), F('coupon_frequency'), F('current_coupon_rate')]", "daycount": "F('day_count_convention')",
        "pledge": "Q('[name=is_pledgeable]:not([type=hidden])').parentElement", "save": "B('Save and send for approval')"},
        setup=SET + f"set('sub_asset_class','TD_BANK'); set('issuer_entity_id','BIDV'); set('issue_date','{today.isoformat()}'); set('maturity_date','{iso(365)}');"
              "set('contract_code','HDTG-002/2026'); set('asset_name','BIDV term deposit 12 months'); set('par_value','1,000,000,000'); set('coupon_type','FIXED'); set('coupon_frequency','AT_MATURITY'); set('current_coupon_rate','6.80');",
        wait=.8)
    shot("facility", "maker", "/facilities/new", {
        "type": "[F('facility_type'), F('facility_code')]", "lender": "[F('lender_entity_id'), F('portfolio_id')]",
        "terms": "[F('facility_limit_amount'), F('interest_rate'), F('max_ltv_ratio')]",
        "dates": "[F('effective_date'), F('maturity_date')]", "save": "B('Save for approval')"})
    shot("pledge", "maker", "/facilities", {
        "new": "B('New facility')", "table": "Q('main table')", "form": "C('Pledge collateral')",
        "qty": "[F('quantity'), F('haircut_pct')]", "notes": "F('notes')", "go": "B('Pledge')",
        "pledged": "T('Collateral pledged')", "release": "B('Release')"})
    shot("drawdown", "maker", "/borrowing", {
        "lenders": "T('Lenders')", "table": "T('Drawdowns')", "form": "C('New drawdown')",
        "line": "[F('facility_id'), F('disbursement_account_id')]", "note": "[F('promissory_note_code'), F('promissory_note_name')]",
        "dates": "[F('drawdown_date'), F('maturity_date')]", "money": "[F('principal_amount'), F('interest_rate')]",
        "go": "B('Save drawdown')", "repaylink": "B('Repay')"})
    shot("repay", "accountant", "/borrowing?repay=1&on=" + iso(0), {
        "repaylink": "B('Repay')", "pick": "Q('main form [name=repay]').closest('form')", "work": "B('Work out amounts')",
        "amounts": "[Q('#rp_principal').closest('div'), Q('#rp_interest').closest('div')]", "date": "F('repayment_date')",
        "go": "F('repayment_date').closest('form').querySelector('button[type=submit]')", "card": "C('Repay')"})
    shot("maturities", "maker", "/maturities?end=" + iso(7), {
        "range": "Q('main form.toolbar')", "period": "Q('.page-head')", "tiles": "Q('main .card-grid')",
        "overdue": "[Q('#overdue'), Q('#overdue').nextElementSibling]", "loans": "Q('#t-loans')",
        "payables": "Q('#t-payables')", "pending": "Q('#t-pending')"})
    shot("imports", "maker", "/imports", {
        "templates": "C('Templates')", "upload": "C('Upload a file')", "recent": "T('Recent imports')"})
    shot("import-batch", "maker", "/imports/1", {
        "status": "Q('main .card')", "commit": "B('Commit all rows')", "discard": "B('Discard')", "rows": "Q('main table')"})
    shot("positions", "checker", "/positions", {"filter": "Q('main form')", "tiles": "Q('main .card-grid')", "table": "Q('main table')"})
    # checker
    shot("approve", "checker", "/approvals", {
        "queue": "T('Tickets waiting for approval')", "row": "Q('main table tbody tr')", "approve": "B('Approve')",
        "reject": "B('Reject')", "settling": "T('Approved, waiting for settlement')", "settle": "B('Settle')",
        "failed": "B('Mark failed')", "assets": "T('Assets waiting for approval')"},
        setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    shot("approve-facility", "checker", "/facilities", {
        "row": "R('BIDV-TC-2026')", "approve": "B('Approve')", "reject": "B('Reject')"},
        setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    shot("approve-drawdown", "checker", "/borrowing", {
        "row": "R('KUNN-02/2026')", "approve": "B('Approve')", "reject": "B('Reject')"},
        setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    shot("reverse", "checker", "/blotter", {"table": "Q('main table')", "reverse": "B('Reverse')", "filters": "Q('main form') || Q('main .toolbar')"},
         setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    shot("transfer-approve", "checker", "/cash", {"table": "T('Transfers between portfolios')", "approve": "B('Approve')", "reject": "B('Reject')"})
    # accountant
    shot("cash", "accountant", "/cash", {
        "accounts": "Q('main table')", "capital": "C('Capital in or out')", "capgo": "B('Post capital movement')",
        "money": "C('Receipt, payment or transfer')", "kind": "F('kind')", "category": "F('category')", "moneygo": "B('Post')",
        "transfer": "C('Transfer between portfolios')", "transfergo": "B('Send for approval')",
        "transfers": "T('Transfers between portfolios')"})
    shot("cash-account", "accountant", "/registry/cash/new", {
        "owner": "[F('portfolio_id'), F('bank_entity_id')]", "codes": "[F('account_code'), F('account_number')]",
        "type": "[F('account_type'), F('overdraft_limit')]", "save": "B('Open account')"},
        setup=SET + "set('portfolio_id','Treasury'); set('account_type','OVERDRAFT_LOAN');")
    shot("receivables", "accountant", "/receivables", {
        "ageing": "C('Ageing') || T('Ageing')", "items": "T('Items')", "row": "R('AP-')", "raise": "C('Raise an item')",
        "what": "[F('direction'), F('category'), F('portfolio_id', C('Raise an item'))]",
        "amount": "[F('amount'), F('issue_date'), F('due_date')]", "go": "B('Raise item')"})
    shot("payable", "accountant", "/receivables/1", {
        "summary": "Q('main .card')", "edit": "C('Edit item')", "amount": "F('amount', C('Edit item'))", "due": "F('due_date')",
        "save": "B('Save')", "pay": "Q('main form [name=account_id]').closest('form')", "paygo": "B('Post payment')", "close": "C('Close item')"})
    shot("settle", "accountant", "/approvals", {
        "settling": "T('Approved, waiting for settlement')", "settle": "B('Settle')", "failed": "B('Mark failed')"},
        setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    # risk management
    shot("limits", "admin", "/risk-limits", {
        "new": "B('New limit')", "table": "Q('main table')", "row": "R('BIDV-GROUP')", "approve": "B('Approve')"},
        setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    shot("violations", "risk", "/risk-limits", {"table": "T('Violations')", "override": "B('Override')"},
         setup="document.querySelectorAll('main .table-card, main .table-wrap').forEach(function(t){t.scrollLeft=9999;});")
    shot("limit-form", "risk", "/risk-limits/new", {
        "type": "[F('limit_code'), F('limit_type')]", "target": "F('target_entity_id')", "scope": "F('scope')",
        "caps": "[F('max_exposure_amount'), F('max_exposure_pct'), F('warning_threshold_pct')]",
        "dates": "[F('effective_date'), F('expiry_date')]", "save": "B('Save for approval')"},
        setup=SET + "set('limit_type','ISSUER_GROUP');", wait=.6)
    shot("ratings", "risk", "/registry/entities/__BIDV__/ratings", {"form": "C('Add a rating')", "score": "F('rating_score')", "go": "B('Add rating')",
                                                                  "force": "C('Credit ratings')"})
    shot("exposure", "exco", "/exposure", {"tiles": "Q('main .card-grid')", "limits": "T('Limits in force')", "groups": "T('Issuer groups')"}, wait=1.5)
    # exco
    shot("liquidity", "exco", "/liquidity?horizon=30&basis=total", {
        "controls": "Q('main form')", "tiles": "Q('main .card-grid')", "tabs": "Q('main .tabs')", "whatif": "Q('details.whatif')"}, wait=1.5)
    shot("reports", "exco", "/reports", {"cards": "Q('main .card-grid') || Q('main')"})
    shot("report", "exco", "/reports/positions", {"filters": "Q('main form')", "csv": "B('Download CSV')", "table": "Q('main table')",
                                                 "badge": "Q('main .badge')"})
    # admin
    shot("users", "admin", "/admin/users", {"new": "B('New user')", "table": "Q('main table')"})
    shot("user-new", "admin", "/admin/users/new", {"who": "[F('username'), F('full_name'), F('email')]",
                                                  "roles": "Q('main fieldset') || F('roles')", "go": "B('Create user')"})
    shot("user", "admin", "/admin/users/__MAKER__", {"roles": "C('Roles')", "account": "C('Account')", "reset": "B('Reset password')",
                                                    "access": "B('Portfolio access')", "save": "B('Save roles')"})
    shot("access", "admin", "/admin/users/__MAKER__/portfolios", {"form": "C('Give access')", "table": "Q('main table')", "go": "B('Save access')"})
    shot("sessions", "admin", "/admin/sessions", {"table": "Q('main table')", "out": "B('Sign out')"})
    shot("eod", "admin", "/admin/eod", {"run": "Q('main form')", "go": "B('Run the close')", "history": "T('History')"})


def joined(boxes: list[list[float]]) -> list[list[float]]:
    """Neighbouring fields become one box; fields apart (other rows or columns) keep their own."""
    boxes = [list(b) for b in boxes]

    def area(b: list[float]) -> float:
        return (b[2] - b[0]) * (b[3] - b[1])

    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            a, b = boxes[i], boxes[j]
            both = [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]
            if area(both) <= 1.25 * (area(a) + area(b)):
                return joined([both] + [x for k, x in enumerate(boxes) if k not in (i, j)])
    return sorted(boxes, key=lambda b: (b[1], b[0]))


class Page:
    def __init__(self, ws) -> None:
        self.ws, self.n = ws, 0

    async def cmd(self, method: str, **params) -> dict:
        self.n += 1
        await self.ws.send(json.dumps({"id": self.n, "method": method, "params": params}))
        while True:
            reply = json.loads(await self.ws.recv())
            if reply.get("id") == self.n:
                if "error" in reply:
                    raise SystemExit(f"{method}: {reply['error']}")
                return reply["result"]

    async def js(self, code: str):
        r = await self.cmd("Runtime.evaluate", expression=code, returnByValue=True)
        if "exceptionDetails" in r:
            raise SystemExit(f"page script failed: {r['exceptionDetails'].get('exception', {}).get('description')}\n{code[:200]}")
        return r["result"].get("value")

    async def go(self, path: str) -> None:
        await self.cmd("Page.navigate", url=BASE + path)
        for _ in range(100):
            await asyncio.sleep(0.05)
            if await self.js(f"document.readyState === 'complete' && location.href !== 'about:blank' && "
                             f"location.pathname === {json.dumps(path.split('?')[0])}"):
                return
        raise SystemExit(f"{path} did not open (at {await self.js('location.href')})")


async def capture(db_file: Path) -> None:
    import sqlite3

    import websockets

    con = sqlite3.connect(db_file)
    ids = {"__BIDV__": con.execute("select id from entities where entity_code='BIDV'").fetchone()[0],
           "__MAKER__": con.execute("select id from users where username='maker'").fetchone()[0]}
    ids["__TRE__"] = con.execute("select id from portfolios where portfolio_code='TRE-HTM'").fetchone()[0]
    con.close()
    for _ in range(60):
        try:
            root = json.load(urllib.request.urlopen(f"http://127.0.0.1:{DEBUG_PORT}/json/version"))["webSocketDebuggerUrl"]
            break
        except OSError:
            await asyncio.sleep(0.25)
    else:
        raise SystemExit("the browser did not start")
    out: dict[str, dict] = {}
    problems: list[str] = []

    async def pictures(page: Page, user: str | None) -> None:
        await page.cmd("Page.enable")
        signed_in = user is None
        for s in (s for s in SHOTS if s["user"] == user):
            await page.cmd("Emulation.setDeviceMetricsOverride", width=WIDTH, height=900, deviceScaleFactor=1, mobile=False)
            if not signed_in:
                signed_in = True
                await page.go("/login")
                await page.js(f"document.querySelector('[name=username]').value={user!r};"
                              f"document.querySelector('[name=password]').value={PASSWORD!r};"
                              "document.querySelector('[name=password]').form.submit()")
                for _ in range(200):
                    await asyncio.sleep(0.05)
                    if await page.js("location.pathname !== '/login' && document.readyState === 'complete'"):
                        break
                else:
                    raise SystemExit(f"{user} could not sign in")
            path = s["path"]
            for k, v in ids.items():
                path = path.replace(k, str(v))
            await page.go(path)
            await page.js(HELPERS)
            if s["setup"]:
                await page.js("(function(){" + s["setup"] + "})()")
            await asyncio.sleep(s["wait"])
            height = await page.js("Math.max(document.querySelector('main') ? document.querySelector('main').scrollHeight + "
                                   "document.querySelector('main').getBoundingClientRect().top : 0, 700)")
            height = int(min(max(height, 700), 3000))
            await page.cmd("Emulation.setDeviceMetricsOverride", width=WIDTH, height=height, deviceScaleFactor=1, mobile=False)
            await asyncio.sleep(0.35)
            if "scrollLeft" in s["setup"]:
                await page.js(s["setup"])
            boxes = {}
            for mark, expr in s["marks"].items():
                box = await page.js(
                    "(function(){var q=window.__q,Q=q.Q,F=q.F,B=q.B,C=q.C,T=q.T,R=q.R,N=q.N;var e=" + expr + ";"
                    "e=(Array.isArray(e)?e:[e]); if(e.some(function(x){return !x||!x.getBoundingClientRect||!x.getBoundingClientRect().width;}))return null;"
                    "var r=e.map(function(x){return x.getBoundingClientRect();});"
                    f"return r.map(function(b){{return [b.left+scrollX,b.top+scrollY,Math.min(b.right,{WIDTH - 8})+scrollX,b.bottom+scrollY];}});" "})()")
                if box is None or any(b[1] >= height for b in box):
                    problems.append(f"{s['name']}.{mark}")
                    continue
                boxes[mark] = [[round(100 * (x - 5) / WIDTH, 2), round(100 * (y - 5) / height, 2),
                                round(100 * (x2 - x + 10) / WIDTH, 2), round(100 * (min(y2 + 5, height) - y + 5) / height, 2)]
                               for x, y, x2, y2 in joined(box)]
            png = await page.cmd("Page.captureScreenshot", format="webp", quality=70)
            (OUT / "img" / f"{s['name']}.webp").write_bytes(base64.b64decode(png["data"]))
            out[s["name"]] = {"w": WIDTH, "h": height, "path": s["path"].split("?")[0], "marks": boxes}

    async with websockets.connect(root, max_size=None) as ws:
        browser = Page(ws)
        opening, slots = asyncio.Lock(), asyncio.Semaphore(3)

        async def desk(user: str | None) -> None:
            """Every picture of one user, in a browser context (own cookies) of its own; three at a time."""
            async with slots:
                async with opening:
                    context = (await browser.cmd("Target.createBrowserContext"))["browserContextId"]
                    target = (await browser.cmd("Target.createTarget", url="about:blank", browserContextId=context))["targetId"]
                async with websockets.connect(f"ws://127.0.0.1:{DEBUG_PORT}/devtools/page/{target}", max_size=None) as tab:
                    await pictures(Page(tab), user)

        await asyncio.gather(*(desk(u) for u in {s["user"] for s in SHOTS}))
    if problems:
        print("marks not found: " + ", ".join(problems))
    body = ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, separators=(',', ':'))}" for k, v in sorted(out.items()))
    (OUT / "shots.js").write_text("/* Written by tools/capture.py. Each mark: its boxes, as left, top, width, height in % of the picture. */\n"
                                  "window.GUIDE_SHOTS = {\n" + body + "\n};\n", encoding="utf-8", newline="\n")
    print(f"{len(out)} pictures")
    if problems:
        sys.exit(1)


def main() -> None:
    sys.path.insert(0, str(ROOT))
    os.chdir(ROOT)
    work = Path(tempfile.mkdtemp(prefix="pms-role-guide-"))
    db = work / "demo.db"
    os.environ.update(PMS_ENVIRONMENT="test", PMS_DATABASE_URL=f"sqlite+aiosqlite:///{db.as_posix()}",
                      PMS_SYNC_DATABASE_URL=f"sqlite:///{db.as_posix()}", PMS_SNAPSHOT_ROOT=(work / "snapshots").as_posix(),
                      PYTHONUTF8="1")
    children: list[subprocess.Popen] = []
    try:
        for step in (["-m", "alembic", "upgrade", "head"], ["-m", "app.seed"]):
            subprocess.run([sys.executable, *step], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        asyncio.run(prepare(db))
        from app.core import clock
        subprocess.run([sys.executable, "-m", "app.eod"], check=False, stdout=subprocess.DEVNULL)
        define(clock.today_ict())
        children.append(subprocess.Popen([sys.executable, "-m", "uvicorn", "app.main:app", "--port", str(PORT)],
                                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        for _ in range(80):
            try:
                urllib.request.urlopen(BASE + "/health")
                break
            except OSError:
                time.sleep(0.25)
        browser = next(b for b in BROWSERS if Path(b).exists())
        children.append(subprocess.Popen([browser, "--headless=new", f"--remote-debugging-port={DEBUG_PORT}", "--lang=en-GB",
                                          "--hide-scrollbars", "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
                                          "--disable-backgrounding-occluded-windows", f"--user-data-dir={work / 'profile'}", "about:blank"],
                                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        asyncio.run(capture(db))
    finally:
        for c in reversed(children):
            c.terminate()
            c.wait(10)
        for _ in range(20):  # the browser's helper processes let go of the profile a little later
            shutil.rmtree(work, ignore_errors=True)
            if not work.exists():
                break
            time.sleep(0.5)
        else:
            print(f"delete by hand: {work}")


if __name__ == "__main__":
    main()
