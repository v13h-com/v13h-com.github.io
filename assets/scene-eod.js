/* Chapter 06 — EOD close: the pipeline in its real order (step 7 before
   step 6), reconciliation, Parquet archive, then Dashboard and Reports. */
(function () {
  var ORDER = [['1 Lock', 'lock'], ['2 Accrual', 'accrual'], ['3 Financing', 'fin'], ['4 Amortise', 'amort'], ['5 Valuation', 'val'],
    ['7 Events', 'events'], ['6 NAV', 'nav'], ['8 Risk', 'risk'], ['9 Reconcile', 'recon'], ['10 Snapshot', 'snap']];
  function pipe(curKey, failed) {
    var seen = false;
    return {
      kind: 'state', title: 'Pipeline · 21/12/2026', sep: '›',
      states: ORDER.map(function (o) {
        if (o[1] === curKey) { seen = true; return [o[0], failed ? 'err' : 'cur']; }
        return [o[0], seen ? '' : 'done'];
      }),
      note: 'Bước 7 (sự kiện) chạy trước bước 6 (NAV) để coupon nhận hôm nay đã nằm trong tiền khi tính NAV.'
    };
  }
  HUD.boot({
    page: 'eod.html', code: '06', en: 'EOD Batch · Dashboard · Reports',
    title: 'Chốt cuối ngày & báo cáo',
    subtitle: 'Mỗi ngày làm việc lúc 23:59 ICT (hoặc chạy tay ở EOD Batch), hệ thống chốt sổ trong một lượt “tất cả hoặc không gì”: dồn tích, định giá, sự kiện, NAV, hạn mức, đối chiếu và lưu trữ có mã kiểm tra.',
    next: { href: 'index.html', label: 'Về Toàn cảnh' },
    outro: 'Ngày 21/12/2026 đã chốt <b>SUCCESS</b>: NAV từng danh mục được ghi, kho Parquet 5 tệp có checksum, Dashboard và Reports đọc số chốt. Chạy lại ngày đã chốt chỉ so checksum — ngày đã chốt không bao giờ thay đổi.',
    dur: 7500,
    modules: [
      { id: 'lock', label: '1 · Run & lock', route: 'eod_runs RUNNING', init: 'READY' },
      { id: 'accrual', label: '2 · Interest accrual', route: 'true-up' },
      { id: 'fin', label: '3 · Financing accruals', route: 'GNN · repo' },
      { id: 'amort', label: '4 · Amortised cost', route: 'EIR / straight-line' },
      { id: 'val', label: '5 · Valuation', route: 'marks · carrying' },
      { id: 'events', label: '7 · Events', route: 'coupons · maturities' },
      { id: 'nav', label: '6 · NAV', route: 'per portfolio' },
      { id: 'risk', label: '8 · Risk limits', route: 'EOD violations' },
      { id: 'recon', label: '9 · Reconciliation', route: 'cache = ledger' },
      { id: 'snap', label: '10 · Parquet snapshot', route: 'checksum' },
      { id: 'dash', label: 'Dashboard', route: '/dashboard' },
      { id: 'reports', label: 'Reports', route: '/reports' }
    ],
    steps: [
      {
        title: 'Khởi động lượt chốt', screen: 'EOD Batch', route: '/admin/eod',
        actor: 'system', at: '23:59', phase: 'Bước 1',
        desc: 'Bộ hẹn giờ trong ứng dụng chạy lúc <b>23:59 ICT</b> (khởi động lại thì chạy bù ngày bị lỡ); admin cũng có thể chạy tay một ngày ở <b>EOD Batch</b>. Ghi dòng <b>RUNNING</b> và giữ khoá tệp độc quyền. Các bước 2–10 nằm trong <b>một giao dịch</b>: lỗi ở đâu thì cả ngày rollback, ghi FAILED kèm bước và lý do.',
        why: 'Chỉ ngày làm việc; theo thứ tự, không bỏ ngày, không ở tương lai, không lùi trước ngày chốt gần nhất.',
        mods: { lock: 'ACTIVE', accrual: 'READY' },
        nodes: ['system', 'eodbatch'],
        term: ['cmd|python -m app.eod 2026-12-21', 'info|business day ✓ · previous close 18/12/2026 SUCCESS · no gap ✓', 'ok|eod_runs ← RUNNING (trigger TIMER) · lock acquired'],
        log: [['info', 'system', 'EOD 21/12/2026 bắt đầu (TIMER)']],
        data: pipe('lock')
      },
      {
        title: 'Dồn tích lãi coupon (true-up)', screen: 'EOD · step 2', route: 'interest_accruals',
        actor: 'system', at: '23:59', phase: 'Bước 2',
        desc: 'Mỗi (danh mục, tài sản) một dòng: <code>làm tròn(SL × AI/đơn vị hôm nay) − Σ các dòng trước</code>. Dòng có thể âm (ngày trả coupon, sau khi bán). Công cụ zero-coupon không ghi dòng nào.',
        why: 'Bảng dồn tích là append-only; đối chiếu ở bước 9: lãi dồn tích = Σ các dòng.',
        mods: { lock: 'DONE', accrual: 'ACTIVE', fin: 'READY' },
        nodes: ['system', 'eodbatch', 'posledger'],
        term: ['info|CD.VCB.20270601 · 60,000 × AI/unit 3,781.92 = 226,915,200', 'info|Σ prior rows 225,797,400 → row +1,117,800', 'ok|interest_accruals ← 184 rows'],
        log: [['ok', 'system', 'Bước 2: 184 dòng dồn tích']],
        data: pipe('accrual')
      },
      {
        title: 'Dồn tích lãi vay và repo', screen: 'EOD · step 3', route: 'loan / repo interest',
        actor: 'system', at: '23:59', phase: 'Bước 3',
        desc: 'Lãi khoản vay GNN: lãi đơn ACT/365 trên dư nợ gốc. Lãi phải trả của repo đang mở.',
        mods: { accrual: 'DONE', fin: 'ACTIVE', amort: 'READY' },
        nodes: ['system', 'eodbatch', 'borrowing'],
        term: ['info|GNN-20261221-0001 · 50 bn × 7.20% / 365 = 9,863,014', 'info|repo leg · 2,806,161,840 × 5.20% / 365', 'ok|financing accruals written'],
        log: [['ok', 'system', 'Bước 3: lãi vay + repo']],
        data: pipe('fin')
      },
      {
        title: 'Giá vốn phân bổ', screen: 'EOD · step 4', route: 'amortised cost',
        actor: 'system', at: '23:59', phase: 'Bước 4',
        desc: 'Tính lại giá vốn phân bổ cho mọi vị thế: kỳ hạn gốc <b>dưới 12 tháng → đường thẳng</b>, còn lại theo <b>lãi suất thực (EIR)</b>.',
        mods: { fin: 'DONE', amort: 'ACTIVE', val: 'READY' },
        nodes: ['system', 'eodbatch', 'posledger'],
        term: ['info|CD.VCB.20270601 · tenor 12 m → EFFECTIVE_INTEREST', 'ok|amortised cost refreshed for 61 holdings'],
        log: [['ok', 'system', 'Bước 4: giá vốn phân bổ']],
        data: pipe('amort')
      },
      {
        title: 'Định giá sổ', screen: 'EOD · step 5', route: 'valuation',
        actor: 'system', at: '23:59', phase: 'Bước 5',
        desc: 'Giá = giá đã duyệt gần nhất (VBMA → BROKER_QUOTE → MODEL). Không có giá → giá vốn phân bổ. <b>Giá trị ghi sổ</b>: HTM = giá vốn phân bổ; FVTPL/AFS = giá thị trường. Lãi/lỗ chưa thực hiện: FVTPL vào P&amp;L, AFS vào OCI. Giá cũ quá 5 ngày làm việc → đánh dấu stale.',
        mods: { amort: 'DONE', val: 'ACTIVE', events: 'READY' },
        nodes: ['system', 'eodbatch', 'posledger', 'positions'],
        term: ['info|no approved mark → market value = amortised cost', 'warn|3 marks older than 5 business days → stale', 'ok|valuation done · duration refreshed'],
        log: [['ok', 'system', 'Bước 5: định giá'], ['warn', 'system', '3 giá stale']],
        data: pipe('val')
      },
      {
        title: 'Sự kiện: coupon và đáo hạn', screen: 'EOD · step 7 (trước NAV)', route: 'events',
        actor: 'system', at: '23:59', phase: 'Bước 7',
        desc: 'Coupon đến hạn hôm nay được ghi tiền <b>COUPON</b> vào <b>Default receiving account</b> của danh mục (khoá <code>CPN-&lt;portfolio&gt;-&lt;asset&gt;-&lt;date&gt;</code>, không ghi trùng). Đáo hạn → tạo <b>phiếu MATURITY_SETTLEMENT ở MAKER_PENDING</b> do user hệ thống lập — checker vẫn phải duyệt. Coupon quá hạn chỉ được <b>báo</b>, không bao giờ ghi muộn.',
        why: 'Thiếu Default receiving account thì lượt chốt thất bại.',
        mods: { val: 'DONE', events: 'ACTIVE', nav: 'READY' },
        nodes: ['system', 'eodbatch', 'cashledger', 'approvals'], focus: 'approvals',
        term: ['ok|COUPON 1,250,000,000 → TRE-HTM:CURRENT · key CPN-TRE-HTM-BOND.ABC.20281221-2026-12-21', 'ok|MATURITY_SETTLEMENT ticket for CD.XYZ.20261221 → MAKER_PENDING (maker: system)', 'warn|overdue coupon reported: none'],
        log: [['ok', 'system', 'Ghi coupon 1.25 bn'], ['info', 'system', 'Phiếu đáo hạn chờ checker duyệt']],
        data: pipe('events')
      },
      {
        title: 'NAV từng danh mục', screen: 'EOD · step 6', route: 'nav',
        actor: 'system', at: '23:59', phase: 'Bước 6',
        desc: '<b>NAV</b> = giá trị ghi sổ + lãi dồn tích + tiền + reverse repo đang mở + thanh toán đang chờ − nợ vay (gốc + lãi GNN, gốc + lãi repo). Kèm WACoupon, WAY, duration và <b>tỷ suất sinh lời ngày</b> (dòng vốn tính theo ngày giá trị). Dòng NAV là <b>as at</b> ngày đó.',
        why: 'Chốt muộn cho kết quả giống hệt chốt đúng giờ: phiếu và tiền có ngày sau ngày chốt không nằm trong NAV của nó.',
        mods: { events: 'DONE', nav: 'ACTIVE', risk: 'READY' },
        nodes: ['system', 'eodbatch', 'nav', 'cashledger', 'posledger'], focus: 'nav',
        term: ['info|carrying 817.6 + accrued 9.4 + cash 50.5 + reverse repo 0 + pending 0', 'info|− borrowings 52.8 bn (GNN 50.0 + repo 2.8) − accrued interest 0.02', 'ok|NAV Treasury · FVTPL = 824.7 bn · daily return +0.021%'],
        log: [['ok', 'system', 'NAV Treasury · FVTPL <b>824.7 bn</b>']],
        data: [pipe('nav'), { kind: 'kpis', title: 'NAV · Treasury · FVTPL', items: [['Carrying value', '817.6 bn', '', ''], ['Accrued + cash', '59.9 bn', '', ''], ['Borrowings', '−52.8 bn', '', 'warn'], ['NAV', '824.7 bn', '+0.021% / ngày', 'ok']] }]
      },
      {
        title: 'Hạn mức rủi ro', screen: 'EOD · step 8', route: 'risk',
        actor: 'system', at: '23:59', phase: 'Bước 8',
        desc: 'Đánh giá lại mọi hạn mức và mức tối thiểu thanh khoản; mỗi (hạn mức, danh mục) đang vượt có một vi phạm EOD thường trực; hết vượt thì RESOLVED.',
        mods: { nav: 'DONE', risk: 'ACTIVE', recon: 'READY' },
        nodes: ['system', 'eodbatch', 'gate', 'risklimits'],
        term: ['warn|VCB SINGLE_ISSUER 102.6% → OPEN EOD violation', 'ok|LIQUIDITY_1D 11.4% ≥ 10% ✓'],
        log: [['warn', 'system', 'Bước 8: 1 vi phạm thường trực']],
        data: pipe('risk')
      },
      {
        title: 'Đối chiếu: số chạy phải khớp sổ gốc', screen: 'EOD · step 9', route: 'reconciliation',
        actor: 'system', at: '23:59', phase: 'Bước 9',
        desc: 'Mỗi số tổng đang chạy được <b>tính lại từ dữ liệu gốc</b> bằng hàm riêng của nó: số dư tiền = Σ bút toán; vị thế = dựng lại từ phiếu; số lượng cầm cố = Σ phân bổ; lãi dồn tích = Σ dòng; dư nợ facility = Σ giải ngân − trả nợ… Lệch một đồng → <b>ReconciliationError</b>, cả ngày rollback.',
        why: 'Thất bại ồn ào là có chủ đích: không bao giờ chốt một ngày mà sổ không khớp.',
        mods: { risk: 'DONE', recon: 'ACTIVE', snap: 'READY' },
        nodes: ['system', 'eodbatch', 'recon', 'posledger', 'cashledger'], focus: 'recon',
        term: ['ok|cash balance = Σ movements (42 accounts)', 'ok|holdings = rebuild_holdings (61)', 'ok|pledged qty = Σ active allocations', 'ok|accrued = Σ accrual rows', 'ok|facility drawn = Σ drawdowns − repayments', 'ok|mark used = latest approved mark'],
        log: [['ok', 'system', 'Bước 9: đối chiếu khớp 100%']],
        data: [pipe('recon'), { kind: 'checks', title: 'Reconciliation', items: [['Cash balance = Σ movements', 'ok'], ['Holdings = rebuild', 'ok'], ['Pledged = Σ allocations', 'ok'], ['Accrued = Σ accruals', 'ok'], ['Facility drawn = Σ drawdowns − repaid', 'ok'], ['Mark used = latest approved', 'ok']] }]
      },
      {
        title: 'Lưu trữ Parquet và checksum', screen: 'EOD · step 10', route: 'snapshot',
        actor: 'system', at: '23:59', phase: 'Bước 10',
        desc: 'Năm tệp cho ngày: <b>positions, cash_ledger, accruals, transactions, nav</b> — mỗi tệp là góc nhìn as-at dựng lại từ dữ liệu gốc, số thập phân ghi dạng chữ. <b>Checksum SHA-256</b> trên dữ liệu. Chỉ khi ghi xong mới đánh dấu <b>SUCCESS</b>.',
        why: 'Chạy lại một ngày đã chốt: dựng lại và so checksum; khác → một dòng FAILED nêu tệp nào đổi, kho lưu trữ giữ nguyên.',
        mods: { recon: 'DONE', snap: 'ACTIVE', lock: 'DONE' },
        nodes: ['system', 'eodbatch', 'archive'], focus: 'archive',
        term: ['ok|year=2026/month=12/day=21/positions.parquet', 'ok|…/cash_ledger.parquet · accruals.parquet · transactions.parquet · nav.parquet', 'info|checksum sha256: 9f3c…e71a', 'ok|eod_runs → SUCCESS · lock released'],
        log: [['ok', 'system', 'Lưu trữ 5 tệp · checksum'], ['ok', 'system', 'EOD 21/12/2026 <b>SUCCESS</b>']],
        data: [pipe('zz'), { kind: 'checks', title: 'Archive 2026-12-21', items: [['positions.parquet', 'ok'], ['cash_ledger.parquet', 'ok'], ['accruals.parquet', 'ok'], ['transactions.parquet', 'ok'], ['nav.parquet', 'ok'], ['Run → SUCCESS', 'ok']] }]
      },
      {
        title: 'Sáng hôm sau: Dashboard và Reports', screen: 'Dashboard · Reports', route: '/dashboard · /reports',
        actor: 'exco', at: '08:00', phase: 'Sau chốt',
        desc: '<b>Dashboard</b> hiện NAV, giá trị thị trường, lãi dồn tích, lãi/lỗ chưa thực hiện từ lần chốt SUCCESS gần nhất (trước đó: "No valuation yet", không bao giờ là 0), cùng tổng tài sản, vay, thanh khoản và rủi ro tín dụng. <b>Reports</b>: ngày đã chốt đọc từ kho lưu trữ (badge <i>archive</i>), ngày khác dựng trực tiếp (<i>live</i>); CSV giữ số chính xác.',
        why: 'Admin kiểm tra EOD Batch đầu ngày; quản lý rủi ro xem vi phạm qua đêm ở Risk Limits.',
        mods: { snap: 'DONE', dash: 'ACTIVE', reports: 'ACTIVE' },
        nodes: ['exco', 'dashboard', 'nav', 'reports', 'archive'], focus: 'dashboard',
        term: ['cmd|GET /dashboard', 'ok|valuation as at 21/12/2026 · NAV 824.7 bn', 'cmd|GET /reports/nav?start=2026-12-01&end=2026-12-21', 'info|source: archive (closed days) — badge "archive"', 'cmd|GET /reports/positions/csv', 'ok|UTF-8 CSV · exact decimals · Total line'],
        log: [['info', 'admin', 'EOD 21/12 SUCCESS ✓'], ['info', 'exco', 'Dashboard: NAV 824.7 bn'], ['ok', 'exco', 'Tải CSV báo cáo Positions']],
        data: { kind: 'kpis', title: 'Dashboard · 21/12/2026', items: [['NAV', '824.7 bn', 'chốt 21/12', 'ok'], ['Total assets', '877.5 bn', '', ''], ['Borrowings', '52.8 bn', '7.08%', 'warn'], ['Yield − cost', '−0.65%', 'WAY 6.43%', 'warn'], ['Liquidity 1D', '11.4%', 'min 10%', 'ok'], ['Pending tickets', '1', 'phiếu đáo hạn', 'warn']] }
      }
    ]
  });
})();
