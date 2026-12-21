/* Chapter 05 — Cash, AR/AP, facilities, collateral, GNN borrowing,
   lenders and liquidity. Figures are illustrative. */
HUD.boot({
  page: 'financing.html', code: '05', en: 'Cash · Facilities · Borrowing · Liquidity',
  title: 'Tiền & tài trợ',
  subtitle: 'Kế toán giữ tiền và công nợ; maker lập hạn mức tín dụng và khoản vay, checker duyệt; Liquidity gom mọi dòng tiền theo hợp đồng để thấy ngày nào thiếu tiền.',
  next: { href: 'eod.html', label: 'Chốt ngày' },
  outro: 'Tiền đã nạp, chuyển giữa danh mục có người duyệt, công nợ theo dõi đến khi tất toán, facility VCB 200 bn được duyệt và cầm cố, khoản vay GNN giải ngân và trả lãi — tất cả hiện trên Borrowing → Lenders và Liquidity.',
  dur: 8500,
  modules: [
    { id: 'cash', label: 'Cash · Receipt / Payment', route: '/cash', init: 'READY' },
    { id: 'ptr', label: 'Transfer between portfolios', route: '/cash/transfers' },
    { id: 'arap', label: 'Receivables & Payables', route: '/receivables' },
    { id: 'facility', label: 'Facilities', route: '/facilities' },
    { id: 'pledge', label: 'Collateral pledge', route: '/facilities/{id}/pledge' },
    { id: 'drawdown', label: 'Borrowing · Drawdown', route: '/borrowing' },
    { id: 'repay', label: 'Borrowing · Repay', route: '/borrowing/drawdowns/{id}/repay' },
    { id: 'lenders', label: 'Borrowing · Lenders', route: '/borrowing' },
    { id: 'liquidity', label: 'Liquidity', route: '/liquidity' }
  ],
  steps: [
    {
      title: 'Thu, chi và chuyển khoản trong danh mục', screen: 'Cash', route: '/cash',
      actor: 'accountant', at: '08:30', phase: 'Tiền',
      desc: 'Kế toán ghi <b>Capital in/out</b>, <b>Receipt/Payment</b> theo loại (interest income, fee income, fee, tax, other…) và <b>Transfer</b> giữa hai tài khoản cùng danh mục (hai bút toán chung mã <code>TRF-…</code>). Mỗi tài khoản có sổ chi tiết với số dư chạy.',
      why: 'ADJUSTMENT chỉ để điều chỉnh sai sót. Thu/chi là nghiệp vụ một người (kế toán) — có chủ đích.',
      mods: { cash: 'ACTIVE' },
      nodes: ['accountant', 'cash', 'cashledger'],
      term: ['cmd|POST /cash/money  kind=PAYMENT  category=FEE  account=FEE_CUSTODY  amount=12,500,000', 'ok|FEE posted · balance_after 87,500,000', 'cmd|POST /cash/money  kind=TRANSFER  from=CURRENT  to=FEE_TRADING  amount=300,000,000', 'ok|TRANSFER_OUT + TRANSFER_IN · group TRF-…'],
      log: [['ok', 'accountant', 'Chi phí lưu ký 12.5 m'], ['ok', 'accountant', 'Chuyển 300 m CURRENT → FEE_TRADING']],
      data: { kind: 'kpis', title: 'Cash · Treasury · FVTPL', items: [['CURRENT', '0.50 bn', '−300 m', 'ok'], ['FEE_TRADING', '0.50 bn', '+300 m', 'ok'], ['FEE_CUSTODY', '87.5 m', '−12.5 m', 'ok'], ['OVERDRAFT_LOAN', '0.0 bn', 'limit 20 bn', '']] }
    },
    {
      title: 'Chuyển tiền giữa hai danh mục cần người thứ hai', screen: 'Cash → Transfer between portfolios', route: 'POST /cash/transfers',
      actor: 'accountant', at: '09:00', phase: 'Tiền',
      desc: 'Kế toán <b>yêu cầu</b> (tài khoản nguồn/đích thuộc hai danh mục khác nhau, số tiền, ngày giá trị ≤ hôm nay, diễn giải) → mã <code>PTR-YYYYMMDD-NNNN</code>, chưa có tiền chuyển. Một kế toán hoặc checker <b>khác</b> duyệt: PORTFOLIO_TRANSFER_OUT rồi PORTFOLIO_TRANSFER_IN, tất cả hoặc không gì.',
      why: 'Đây là dòng vốn của mỗi danh mục trong tỷ suất sinh lời ngày — không bao giờ là lãi/lỗ.',
      guard: 'approve: checker.b ≠ người yêu cầu acc.c ✔',
      mods: { ptr: 'ACTIVE' },
      nodes: ['accountant', 'cash', 'checker', 'cashledger'], focus: 'cash',
      term: ['cmd|POST /cash/transfers  from=TRE-HTM:CURRENT  to=TRE-FVTPL:CURRENT  amount=10,000,000,000', 'warn|PTR-20261221-0001 → PENDING (nothing moves)', 'cmd|POST /cash/transfers/{id}/approve   (checker.b)', 'ok|PORTFOLIO_TRANSFER_OUT · PORTFOLIO_TRANSFER_IN posted'],
      log: [['warn', 'accountant', 'Yêu cầu <b>PTR-20261221-0001</b> 10 bn'], ['ok', 'checker', 'Duyệt chuyển tiền giữa danh mục']],
      data: { kind: 'state', title: 'PTR-20261221-0001', states: [['PENDING', 'done'], ['APPROVED', 'cur'], ['REJECTED', 'off']] }
    },
    {
      title: 'Theo dõi phải thu, phải trả', screen: 'Receivables & Payables', route: '/receivables',
      actor: 'accountant', at: '09:30', phase: 'Công nợ',
      desc: 'Ghi một nghĩa vụ: chiều (RECEIVABLE/PAYABLE), loại, danh mục, đối tác, tài khoản dự kiến, số tiền, ngày phát sinh/đến hạn. <b>Settle</b> (được trả từng phần) bằng một bút toán tiền thường. Còn lại thì <b>Close</b>: WRITTEN_OFF hoặc CANCELLED (chỉ khi chưa trả gì), kèm lý do.',
      why: 'Trạng thái, đã trả, còn nợ, tuổi nợ đều tính ra từ bút toán — không lưu tay. AR/AP nằm ngoài NAV.',
      mods: { ptr: 'DONE', arap: 'ACTIVE' },
      nodes: ['accountant', 'receivables', 'cashledger'], focus: 'receivables',
      term: ['cmd|POST /receivables  PAYABLE  category=FEE  amount=40,000,000  due=31/12/2026', 'ok|item OPEN', 'cmd|POST /receivables/{id}/settle  amount=25,000,000', 'ok|OTHER_PAYMENT posted → PARTIALLY_SETTLED · still owed 15,000,000'],
      log: [['ok', 'accountant', 'Ghi phải trả phí 40 m'], ['ok', 'accountant', 'Trả một phần 25 m']],
      data: [{ kind: 'state', title: 'Payable', states: [['OPEN', 'done'], ['PARTIALLY_SETTLED', 'cur'], ['SETTLED', ''], ['WRITTEN_OFF', 'off'], ['CANCELLED', 'off']] }, { kind: 'bars', title: 'Đã trả', items: [['25 / 40 m', 0.625, '62.5%', 'ok']] }]
    },
    {
      title: 'Lập và duyệt hạn mức tín dụng', screen: 'Facilities → New', route: '/facilities/new',
      actor: 'maker', at: '10:00', phase: 'Facility',
      desc: 'Maker lập facility: bên cho vay, danh mục, loại (<b>SECURED_LOAN</b> mặc định, PLEDGE_MARGIN, UNSECURED_CREDIT, OVERDRAFT), hạn mức, lãi suất, ngày, <b>max LTV</b>, số hợp đồng. Checker khác duyệt; trạng thái chờ/duyệt/từ chối hiện trên danh sách.',
      why: 'Tài sản bảo đảm chỉ cầm cố được sau khi facility đã duyệt. Sửa facility đã duyệt đưa nó về chờ duyệt.',
      guard: 'approve: checker.b ≠ maker.a ✔',
      mods: { arap: 'DONE', facility: 'ACTIVE', pledge: 'READY' },
      nodes: ['maker', 'facilities', 'checker', 'audit'], focus: 'facilities',
      term: ['cmd|POST /facilities  lender=VCB  type=SECURED_LOAN  limit=200,000,000,000  max_ltv=85%', 'warn|state: pending', 'cmd|POST /facilities/{id}/approve  (checker.b)', 'ok|facility approved · ACTIVE'],
      log: [['ok', 'maker', 'Lập facility <b>VCB 200 bn</b>'], ['ok', 'checker', 'Duyệt facility']],
      data: { kind: 'fields', title: 'Facility', fresh: true, rows: [['Lender', 'VCB'], ['Type', 'SECURED_LOAN'], ['Limit', '200 bn'], ['Max LTV', '85%'], ['Drawn', '0'], ['State', 'Approved', 'ok']] }
    },
    {
      title: 'Cầm cố tài sản bảo đảm', screen: 'Facilities → Pledge', route: 'POST /facilities/{id}/pledge',
      actor: 'maker', at: '10:20', phase: 'Facility',
      desc: 'Chọn tài sản, số lượng, haircut — lặp lại cho nhiều tài sản. Giá trị cầm cố được cố định lúc cầm cố. Phần đã cầm cố <b>không còn tự do</b>: không bán, không repo được; muốn dùng thì Release.',
      why: 'Rủi ro tín dụng vẫn đo trên toàn bộ vị thế, kể cả phần đang cầm cố.',
      mods: { facility: 'DONE', pledge: 'ACTIVE', drawdown: 'READY' },
      nodes: ['maker', 'facilities', 'posledger'], focus: 'posledger',
      term: ['cmd|POST /facilities/{id}/pledge  asset=CD.VCB.20270601  qty=700,000  haircut=10%', 'info|pledge value 700,000 × 103,931.92 × 90% = 65.48 bn', 'ok|allocation ACTIVE · free quantity reduced'],
      log: [['ok', 'maker', 'Cầm cố 700,000 CD.VCB.20270601']],
      data: { kind: 'fields', title: 'Collateral', rows: [['Asset', 'CD.VCB.20270601'], ['Pledged qty', '700,000'], ['Haircut', '10%'], ['Pledge value', '65.48 bn', 'ok']] }
    },
    {
      title: 'Lập khoản giải ngân GNN', screen: 'Borrowing → Drawdown', route: 'POST /borrowing/drawdowns',
      actor: 'maker', at: '10:40', phase: 'Vay',
      desc: 'Maker chọn facility, <b>tài khoản nhận</b> (lọc theo danh mục của facility), mã/tên khế ước, ngày, gốc, lãi suất, kiểu trả lãi, mục đích → phiếu <code>GNN-YYYYMMDD-NNNN</code>. Kiểm tra: <b>headroom</b> (đã vay + mới ≤ hạn mức) và <b>LTV</b>.',
      why: 'ADVANCE vẫn giải ngân đủ gốc; lãi trả qua Repay.',
      mods: { pledge: 'DONE', drawdown: 'ACTIVE' },
      nodes: ['maker', 'borrowing', 'facilities'], focus: 'borrowing',
      term: ['cmd|POST /borrowing/drawdowns  facility=VCB  principal=50,000,000,000  rate=7.20%', 'info|headroom: 0 + 50 ≤ 200 bn ✓', 'info|LTV: 50 / 65.48 = 76.4% ≤ 85% ✓', 'warn|GNN-20261221-0001 → pending approval'],
      log: [['ok', 'maker', 'Lập <b>GNN-20261221-0001</b> 50 bn']],
      data: [{ kind: 'bars', title: 'Gates', items: [['Headroom 50 / 200 bn', 0.25, '25%', 'ok'], ['LTV 76.4% / max 85%', 0.764, '76.4%', 'ok', 0.85]] }]
    },
    {
      title: 'Checker duyệt: giải ngân vào tài khoản', screen: 'Borrowing → Approve', route: 'POST /borrowing/drawdowns/{id}/approve',
      actor: 'checker', at: '11:00', phase: 'Vay',
      desc: 'Duyệt ghi đồng thời <b>mức sử dụng facility</b> và <b>tiền vào</b> (LOAN_DRAWDOWN) tài khoản nhận. Lãi dồn tích mỗi đêm theo ACT/365 trên dư nợ gốc.',
      why: 'Nợ vay được trừ khỏi NAV: dư nợ gốc + lãi dồn tích.',
      guard: 'approve: checker.b ≠ maker.a ✔',
      mods: { drawdown: 'DONE', repay: 'READY' },
      nodes: ['checker', 'borrowing', 'cashledger', 'facilities'], focus: 'cashledger',
      term: ['cmd|POST /borrowing/drawdowns/{id}/approve', 'ok|facility drawn 0 → 50 bn', 'ok|CURRENT IN LOAN_DRAWDOWN 50,000,000,000', 'dim|EOD step 3 will accrue interest daily'],
      log: [['ok', 'checker', 'Duyệt GNN · giải ngân 50 bn']],
      data: { kind: 'kpis', title: 'Facility VCB', items: [['Limit', '200 bn', '', ''], ['Drawn', '50 bn', '0 → 50', 'ok'], ['Headroom', '150 bn', '', 'ok'], ['CURRENT', '50.50 bn', '+50 bn', 'ok']] }
    },
    {
      title: 'Trả lãi, trả gốc', screen: 'Borrowing → Repay', route: 'POST /borrowing/drawdowns/{id}/repay',
      actor: 'accountant', at: '15:00', phase: 'Vay',
      desc: 'Repay ghi trả <b>gốc / lãi / phạt</b> từ tài khoản nhận. Nghiệp vụ một người (maker, kế toán hoặc admin). Trả hết gốc → FULLY_REPAID.',
      why: 'Mức sàn tài khoản vẫn được kiểm tra; thiếu tiền thì không ghi gì.',
      mods: { repay: 'ACTIVE' },
      nodes: ['accountant', 'borrowing', 'cashledger'],
      term: ['cmd|POST /borrowing/drawdowns/{id}/repay  interest=9,863,014', 'ok|LOAN_INTEREST_PAY posted', 'info|outstanding principal 50 bn · status ACTIVE'],
      log: [['ok', 'accountant', 'Trả lãi GNN 9.86 m']],
      data: { kind: 'state', title: 'GNN-20261221-0001', states: [['ACTIVE', 'cur'], ['OVERDUE', 'off'], ['FULLY_REPAID', '']] }
    },
    {
      title: 'Nhìn tổng: Lenders và Liquidity', screen: 'Borrowing → Lenders · Liquidity', route: '/borrowing · /liquidity',
      actor: 'exco', at: '16:00', phase: 'Tổng hợp',
      desc: '<b>Lenders</b>: dư nợ theo công ty mẹ của bên cho vay × loại (secured / unsecured / overdraft / repo), lãi suất bình quân, hạn mức – đã dùng – còn lại. <b>Liquidity</b>: dòng tiền theo hợp đồng sau hôm nay, theo ngày và thang đáo hạn, tỷ lệ 1 ngày/1 tuần, What-If tái tục (roll-over) từng loại vay.',
      why: 'Tổng vay trên Dashboard = tổng bảng Lenders = dòng tiền ra trên Liquidity — cùng một nguồn số liệu.',
      mods: { repay: 'DONE', lenders: 'ACTIVE', liquidity: 'ACTIVE' },
      nodes: ['exco', 'borrowing', 'liquidity', 'dashboard', 'cashledger'], focus: 'liquidity',
      term: ['cmd|GET /borrowing', 'info|VCB · secured 50.0 bn · repo 2.8 bn · rate 7.08%', 'cmd|GET /liquidity?horizon=1m&rollover_secured=0', 'warn|peak cumulative shortfall 03/01/2027 · buffer coverage 1.9×', 'ok|1-day 11.4% · 1-week 15.2%'],
      log: [['info', 'exco', 'Lenders: VCB 52.8 bn'], ['warn', 'exco', 'Liquidity: điểm căng 03/01/2027']],
      data: [{ kind: 'bars', title: 'Liquidity · tuần tới (bn)', items: [['Coming in', 0.45, '+38.2', 'ok'], ['Going out', 0.62, '−52.8', 'warn'], ['Net', 0.17, '−14.6', 'err'], ['Free liquid buffer', 0.9, '96.0', 'ok']] }]
    }
  ]
});
