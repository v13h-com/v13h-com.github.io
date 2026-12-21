/* Chapter 00 — Mission Control: one business day end to end, each step
   pointing to the chapter that details it. */
HUD.boot({
  page: 'index.html', code: '00', en: 'Mission Control',
  title: 'Toàn cảnh một ngày vận hành',
  subtitle: 'Từ khai báo đến chốt sổ: mô phỏng thời gian thực toàn bộ vòng đời trên TVS-PMS. Mỗi bước dẫn tới chương chi tiết ở thanh menu trên cùng (01–06). Nhấn vào một bước để nhảy tới, Space để tạm dừng, ← → để chuyển bước.',
  next: { href: 'registry.html', label: '01 · Khai báo' },
  outro: 'Một ngày làm việc trọn vẹn: dữ liệu gốc → hạn mức → tiền → phiếu → duyệt → thanh toán → giám sát → tài trợ → chốt ngày → báo cáo. Đi tiếp từng chương để xem chi tiết từng bước.',
  dur: 7500,
  modules: [
    { id: 'users', label: 'Users', route: '/admin/users', init: 'READY' },
    { id: 'registry', label: 'Registry', route: '/registry', init: 'READY' },
    { id: 'risklimits', label: 'Risk Limits', route: '/risk-limits' },
    { id: 'cash', label: 'Cash', route: '/cash' },
    { id: 'trade', label: 'Trade Entry', route: '/trade-entry' },
    { id: 'approvals', label: 'Approvals', route: '/approvals' },
    { id: 'positions', label: 'Positions', route: '/positions' },
    { id: 'exposure', label: 'Exposure & Limits', route: '/exposure' },
    { id: 'borrowing', label: 'Borrowing', route: '/borrowing' },
    { id: 'liquidity', label: 'Liquidity', route: '/liquidity' },
    { id: 'eod', label: 'EOD Batch', route: '/admin/eod' },
    { id: 'dashboard', label: 'Dashboard', route: '/dashboard' },
    { id: 'reports', label: 'Reports', route: '/reports' }
  ],
  steps: [
    {
      title: 'Người dùng, vai trò và quyền danh mục', screen: 'Users', route: '/admin/users', actor: 'admin', at: '07:45', phase: 'Chương 01',
      desc: 'Admin tạo tài khoản, gán vai trò và cấp quyền theo <b>nhóm danh mục</b>. Vai trò quyết định làm được gì; quyền danh mục quyết định thấy dữ liệu nào. Admin kiểm tra lần chốt đêm qua ở <b>EOD Batch</b>. → <a href="registry.html">Chương 01</a>',
      why: 'Không ai duyệt mục do chính mình lập — kể cả admin.',
      mods: { users: 'ACTIVE' }, nodes: ['admin', 'users', 'audit'],
      term: ['cmd|POST /admin/users  roles=[maker]', 'ok|one-time password shown once', 'cmd|POST /admin/users/{id}/portfolios  group=Treasury', 'ok|grant saved'],
      log: [['ok', 'admin', 'Tạo user, cấp quyền nhóm <b>Treasury</b>']],
      data: { kind: 'checks', title: 'Sẵn sàng giao dịch?', items: [['Users & roles', 'run'], ['Registry & assets', 'wait'], ['Risk limits', 'wait'], ['Cash funded', 'wait']] }
    },
    {
      title: 'Khai báo tổ chức, danh mục, tài sản', screen: 'Registry', route: '/registry', actor: 'maker', at: '08:30', phase: 'Chương 01',
      desc: 'Maker khai báo <b>Entities</b>, <b>Portfolios</b> và <b>Assets</b>; kế toán mở <b>Cash accounts</b>; quản lý rủi ro nhập xếp hạng. Tài sản mới chờ một checker khác duyệt rồi mới giao dịch được. → <a href="registry.html">Chương 01</a>',
      why: 'Mã nội bộ tự dựng: CD.VCB.20270601.',
      mods: { registry: 'ACTIVE' }, nodes: ['maker', 'registry', 'checker', 'approvals'], focus: 'registry',
      term: ['cmd|POST /registry/assets  issuer=VCB  coupon_rate=6.80', 'warn|CD.VCB.20270601 → MAKER_PENDING', 'cmd|POST /registry/assets/{id}/approve  (checker)', 'ok|CHECKER_APPROVED · cashflow schedule generated'],
      log: [['ok', 'maker', 'Asset <b>CD.VCB.20270601</b>'], ['ok', 'checker', 'Duyệt asset']],
      data: { kind: 'checks', title: 'Sẵn sàng giao dịch?', items: [['Users & roles', 'ok'], ['Registry & assets', 'run'], ['Risk limits', 'wait'], ['Cash funded', 'wait']] }
    },
    {
      title: 'Hạn mức rủi ro có hiệu lực', screen: 'Risk Limits', route: '/risk-limits', actor: 'risk', at: '09:00', phase: 'Chương 04',
      desc: 'Một quản lý rủi ro lập hạn mức (VD <b>SINGLE_ISSUER VCB 500 bn</b>), người thứ hai duyệt. Từ đây What-If, sàng lọc và cổng duyệt đều đo theo hạn mức này. → <a href="limits.html">Chương 04</a>',
      mods: { registry: 'DONE', risklimits: 'ACTIVE' }, nodes: ['risk', 'risklimits', 'gate'],
      term: ['cmd|POST /risk-limits  SINGLE_ISSUER VCB 500 bn', 'cmd|POST /risk-limits/{id}/approve  (second risk user)', 'ok|limit in force'],
      log: [['ok', 'risk', 'Hạn mức VCB 500 bn có hiệu lực']],
      data: { kind: 'checks', title: 'Sẵn sàng giao dịch?', items: [['Users & roles', 'ok'], ['Registry & assets', 'ok'], ['Risk limits', 'run'], ['Cash funded', 'wait']] }
    },
    {
      title: 'Kế toán nạp tiền cho tài khoản', screen: 'Cash', route: '/cash', actor: 'accountant', at: '09:20', phase: 'Chương 05',
      desc: 'Nạp tiền cho tài khoản thanh toán và giữ tài khoản phí đủ tiền; theo dõi khoản quá hạn ở <b>Receivables &amp; Payables</b>. → <a href="financing.html">Chương 05</a>',
      mods: { risklimits: 'DONE', cash: 'ACTIVE' }, nodes: ['accountant', 'cash', 'cashledger'],
      term: ['cmd|POST /cash/capital  IN  CURRENT  50,000,000,000', 'ok|CAPITAL_IN · balance_after 50,000,000,000'],
      log: [['ok', 'accountant', 'Capital in <b>50 bn</b>']],
      data: { kind: 'checks', title: 'Sẵn sàng giao dịch?', items: [['Users & roles', 'ok'], ['Registry & assets', 'ok'], ['Risk limits', 'ok'], ['Cash funded', 'ok']] }
    },
    {
      title: 'Maker lập phiếu và chạy What-If', screen: 'Trade Entry', route: '/trade-entry', actor: 'maker', at: '13:30', phase: 'Chương 02',
      desc: 'Phiếu BUY 50,000 CD.VCB.20270601: máy chủ định giá, What-If cho thấy AUM, WAY, tiền từng tài khoản và hạn mức VCB lên 87% (Near). <b>Submit</b> → MAKER_PENDING. → <a href="trading.html">Chương 02</a>',
      mods: { cash: 'DONE', trade: 'ACTIVE', approvals: 'READY' }, nodes: ['maker', 'tradeentry', 'pricing', 'whatif', 'gate'], focus: 'whatif',
      term: ['cmd|POST /api/v1/pricing/quote', 'info|gross 5,196,596,000 · yield 6.43%', 'cmd|POST /api/v1/transactions/simulate', 'warn|VCB 87% → Near', 'ok|#1042 → MAKER_PENDING'],
      log: [['ok', 'maker', 'Gửi duyệt <b>#1042</b>'], ['warn', 'system', 'PRE_TRADE warning VCB']],
      data: { kind: 'state', title: 'Ticket #1042', states: [['MAKER_PENDING', 'cur'], ['CHECKER_APPROVED', ''], ['SETTLED', '']] }
    },
    {
      title: 'Checker duyệt — vị thế thay đổi', screen: 'Approvals', route: '/approvals', actor: 'checker', at: '14:10', phase: 'Chương 03',
      desc: 'Checker (khác maker) duyệt; mọi kiểm tra chạy lại. Duyệt là lúc vị thế, WAC và lãi/lỗ đã thực hiện thay đổi. → <a href="control.html">Chương 03</a>',
      guard: 'Four-eyes: checker ≠ maker ✔',
      mods: { trade: 'DONE', approvals: 'ACTIVE', positions: 'READY' }, nodes: ['checker', 'approvals', 'gate', 'posledger'], focus: 'approvals',
      term: ['cmd|POST /api/v1/transactions/1042/approve', 'ok|gate passed · CHECKER_APPROVED', 'info|holdings applied in approval order'],
      log: [['ok', 'checker', 'Duyệt <b>#1042</b>']],
      data: { kind: 'state', title: 'Ticket #1042', states: [['MAKER_PENDING', 'done'], ['CHECKER_APPROVED', 'cur'], ['SETTLED', '']] }
    },
    {
      title: 'Thanh toán — tiền chuyển động', screen: 'Approvals → Settle', route: '/approvals', actor: 'accountant', at: '15:00', phase: 'Chương 03',
      desc: 'Phí chuyển từ tài khoản phí sang tài khoản thanh toán, rồi tới số tiền ròng. Thiếu tiền → SETTLEMENT_FAILED, nạp thêm rồi thanh toán lại. → <a href="control.html">Chương 03</a>',
      mods: { approvals: 'ACTIVE', positions: 'ACTIVE' }, nodes: ['accountant', 'approvals', 'cashledger', 'positions'], focus: 'cashledger',
      term: ['cmd|POST /api/v1/transactions/1042/settle', 'ok|FEE pair FEE-1042-1 · TRADE_SETTLEMENT', 'ok|#1042 → SETTLED'],
      log: [['ok', 'accountant', 'Thanh toán <b>#1042</b>']],
      data: { kind: 'state', title: 'Ticket #1042', states: [['MAKER_PENDING', 'done'], ['CHECKER_APPROVED', 'done'], ['SETTLED', 'cur']] }
    },
    {
      title: 'Giám sát vị thế và rủi ro tín dụng', screen: 'Positions · Exposure & Limits', route: '/positions · /exposure', actor: 'risk', at: '15:30', phase: 'Chương 04',
      desc: 'Positions cho thấy vị thế, giá vốn, lãi dồn tích, tiền, AR/AP. Exposure &amp; Limits cho thấy rủi ro theo ngành × hạng, nhóm tổ chức phát hành và headroom của từng hạn mức. → <a href="limits.html">Chương 04</a>',
      mods: { approvals: 'DONE', positions: 'DONE', exposure: 'ACTIVE' }, nodes: ['risk', 'exposure', 'posledger', 'risklimits'], focus: 'exposure',
      term: ['cmd|GET /exposure', 'warn|VCB 435.2 / 500 bn (87%) · Near'],
      log: [['warn', 'risk', 'VCB tiến sát hạn mức']],
      data: { kind: 'gauge', title: 'VCB · SINGLE_ISSUER', value: 0.87, warn: 0.85, text: 'NEAR', label: 'Cap 500 bn', sub: 'Headroom 64.8 bn' }
    },
    {
      title: 'Tài trợ và thanh khoản', screen: 'Borrowing · Liquidity', route: '/borrowing · /liquidity', actor: 'maker', at: '16:00', phase: 'Chương 05',
      desc: 'Facility được duyệt, cầm cố tài sản, giải ngân GNN; Liquidity cho thấy dòng tiền theo ngày, thang đáo hạn và tỷ lệ thanh khoản 1 ngày / 1 tuần. → <a href="financing.html">Chương 05</a>',
      mods: { exposure: 'DONE', borrowing: 'ACTIVE', liquidity: 'ACTIVE' }, nodes: ['maker', 'facilities', 'borrowing', 'liquidity', 'cashledger'], focus: 'borrowing',
      term: ['cmd|POST /borrowing/drawdowns  GNN 50 bn', 'ok|approved by checker · LOAN_DRAWDOWN', 'cmd|GET /liquidity', 'ok|1-day 11.4% · 1-week 15.2%'],
      log: [['ok', 'checker', 'Giải ngân GNN 50 bn'], ['info', 'exco', 'Liquidity 1D 11.4%']],
      data: { kind: 'bars', title: 'Liquidity ratios', items: [['1 day · 11.4%', 0.57, 'min 10%', 'ok', 0.5], ['1 week · 15.2%', 0.76, 'min 15%', 'warn', 0.75]] }
    },
    {
      title: 'Chốt cuối ngày 23:59', screen: 'EOD Batch', route: '/admin/eod', actor: 'system', at: '23:59', phase: 'Chương 06',
      desc: 'Dồn tích → giá vốn phân bổ → định giá → coupon &amp; đáo hạn → NAV → hạn mức → đối chiếu → lưu trữ Parquet có checksum. Tất cả hoặc không gì. → <a href="eod.html">Chương 06</a>',
      mods: { borrowing: 'DONE', liquidity: 'DONE', eod: 'ACTIVE' }, nodes: ['system', 'eodbatch', 'recon', 'nav', 'archive'], focus: 'eodbatch',
      term: ['cmd|python -m app.eod 2026-12-21', 'ok|steps 2–9 · reconciliation clean', 'ok|snapshot 5 files · checksum', 'ok|SUCCESS'],
      log: [['ok', 'system', 'EOD 21/12/2026 <b>SUCCESS</b>']],
      data: { kind: 'checks', title: 'EOD', items: [['Accrual · amortise · value', 'ok'], ['Coupons & maturities', 'ok'], ['NAV', 'ok'], ['Risk · reconcile', 'ok'], ['Archive + checksum', 'ok']] }
    },
    {
      title: 'Ban điều hành đọc Dashboard và Reports', screen: 'Dashboard · Reports', route: '/dashboard · /reports', actor: 'exco', at: '08:00', phase: 'Chương 06',
      desc: 'Số đã chốt: NAV, tổng tài sản, vay, thanh khoản, rủi ro tín dụng. Báo cáo đọc kho lưu trữ cho ngày đã chốt, CSV giữ số chính xác. → <a href="eod.html">Chương 06</a>',
      mods: { eod: 'DONE', dashboard: 'ACTIVE', reports: 'ACTIVE' }, nodes: ['exco', 'dashboard', 'nav', 'reports', 'archive'], focus: 'dashboard',
      term: ['cmd|GET /dashboard', 'ok|NAV 824.7 bn (as at 21/12/2026)', 'cmd|GET /reports/nav', 'info|badge: archive'],
      log: [['info', 'exco', 'Dashboard · NAV 824.7 bn']],
      data: { kind: 'kpis', title: 'Dashboard', items: [['NAV', '824.7 bn', 'chốt 21/12', 'ok'], ['Borrowings', '52.8 bn', '', 'warn'], ['Liquidity 1D', '11.4%', 'min 10%', 'ok'], ['VCB limit', '87%', 'Near', 'warn']] }
    }
  ]
});
