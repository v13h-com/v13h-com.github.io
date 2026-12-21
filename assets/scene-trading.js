/* Chapter 02 — Trade Entry: form, server quote, fees, What-If, submit,
   refusal reasons, repo legs. Figures are illustrative. */
HUD.boot({
  page: 'trading.html', code: '02', en: 'Trade Entry & What-If',
  title: 'Nhập giao dịch',
  subtitle: 'Maker lập phiếu ở Trade Entry, máy chủ định giá, What-If cho thấy sổ “như thể” phiếu đã ghi — rồi gửi duyệt. Không có gì ở màn hình này chạm vào sổ: vị thế chỉ đổi khi một người khác duyệt.',
  next: { href: 'control.html', label: 'Kiểm soát' },
  outro: 'Phiếu BUY 50,000 <b>CD.VCB.20270601</b> đã ở <b>MAKER_PENDING</b> trong hàng chờ Approvals; cảnh báo hạn mức VCB (Near) đã được ghi lại để checker và quản lý rủi ro thấy.',
  dur: 8500,
  modules: [
    { id: 'form', label: 'Trade Entry · Ticket form', route: '/trade-entry', init: 'READY' },
    { id: 'picker', label: 'Asset / Account pickers', route: 'scoped by portfolio' },
    { id: 'quote', label: 'Quote panel', route: '/api/v1/pricing/quote' },
    { id: 'fees', label: 'Fees & tax', route: 'fee lines' },
    { id: 'whatif', label: 'What-If panel', route: '/api/v1/transactions/simulate' },
    { id: 'limits', label: 'Limit check (pre-trade)', route: 'Risk Limits' },
    { id: 'submit', label: 'Save draft / Submit', route: '/api/v1/transactions' },
    { id: 'queue', label: 'Approvals queue', route: '/approvals' },
    { id: 'repo', label: 'Repo legs', route: 'REPO_SELL_PLEDGE' }
  ],
  steps: [
    {
      title: 'Chọn danh mục và loại phiếu', screen: 'Trade Entry', route: '/trade-entry',
      actor: 'maker', at: '13:30', phase: 'Lập phiếu',
      desc: 'Bốn loại phiếu trên cùng một form: <b>BUY</b>, <b>SELL</b>, <b>REPO_SELL_PLEDGE</b> (cầm cố trái phiếu của ta để vay tiền) và <b>REVERSE_REPO_BUY</b> (cho vay tiền, nhận trái phiếu bảo đảm). Danh mục hiện theo tên nhóm; khi nhóm có nhiều sổ thì hiện "Treasury · FVTPL".',
      why: 'Trade Entry chỉ dành cho maker và admin. Màn hình này không ghi gì vào sổ.',
      mods: { form: 'ACTIVE', picker: 'READY' },
      nodes: ['maker', 'tradeentry'],
      term: ['cmd|GET /trade-entry', 'info|portfolios in scope: Treasury · HTM, Treasury · FVTPL', 'ok|form ready · trade date defaults to today (ICT)'],
      log: [['info', 'maker', 'Mở <b>Trade Entry</b>']],
      data: { kind: 'fields', title: 'Ticket', fresh: true, rows: [['Portfolio', 'Treasury · FVTPL'], ['Transaction type', 'BUY'], ['Asset', '—'], ['Counterparty', '—'], ['Settlement account', '—']] }
    },
    {
      title: 'Chọn tài sản, đối tác, tài khoản thanh toán', screen: 'Trade Entry → Asset / Counterparty', route: '/trade-entry',
      actor: 'maker', at: '13:31', phase: 'Lập phiếu',
      desc: 'Ô <b>Asset</b> tìm được theo mã nội bộ và mã hợp đồng; chỉ tài sản đã <b>CHECKER_APPROVED</b> mới có. <b>Settlement account</b> chỉ liệt kê tài khoản đang hoạt động của đúng danh mục đã chọn.',
      why: 'Tài sản chưa duyệt không thể giao dịch — đó là lý do chương Khai báo phải xong trước.',
      mods: { form: 'ACTIVE', picker: 'ACTIVE', quote: 'READY' },
      nodes: ['maker', 'tradeentry', 'registry'],
      term: ['info|asset search "VCB" → CD.VCB.20270601 (CHECKER_APPROVED)', 'info|settlement accounts scoped to TRE-FVTPL → CURRENT · VCB', 'ok|asset, counterparty, account selected'],
      log: [['info', 'maker', 'Chọn <b>CD.VCB.20270601</b> · đối tác VCB']],
      data: { kind: 'fields', title: 'Ticket', rows: [['Portfolio', 'Treasury · FVTPL'], ['Transaction type', 'BUY'], ['Asset', 'CD.VCB.20270601'], ['Counterparty', 'VCB'], ['Settlement account', 'CURRENT · VCB']] }
    },
    {
      title: 'Nhập ngày, số lượng, giá sạch', screen: 'Trade Entry → Trade details', route: '/trade-entry',
      actor: 'maker', at: '13:32', phase: 'Lập phiếu',
      desc: 'Ngày giao dịch (mặc định hôm nay), <b>Quantity</b> và <b>Clean price</b> tính bằng <b>đồng trên một đơn vị</b> — VD 100,150 chứ không phải 100.15. Lợi suất (yield) không bắt buộc: bỏ trống thì máy chủ tự giải.',
      why: 'Ngày giao dịch không được ở tương lai và phải là ngày làm việc.',
      mods: { form: 'ACTIVE', picker: 'DONE', quote: 'READY' },
      nodes: ['maker', 'tradeentry'],
      term: ['info|trade_date 21/12/2026 (business day ✓)', 'info|quantity 50,000 · clean_price 100,150 VND/unit', 'dim|trade_yield: blank → server solves'],
      log: [['info', 'maker', 'Qty <b>50,000</b> · clean <b>100,150</b>']],
      data: { kind: 'fields', title: 'Ticket', rows: [['Asset', 'CD.VCB.20270601'], ['Trade date', '21/12/2026'], ['Quantity', '50,000'], ['Clean price', '100,150'], ['Trade yield', '(server)']] }
    },
    {
      title: 'Máy chủ định giá (Quote)', screen: 'Trade Entry → Quote panel', route: 'POST /api/v1/pricing/quote',
      actor: 'maker', at: '13:32', phase: 'Định giá',
      desc: 'Bảng Quote tự làm mới từ máy chủ: ngày thanh toán, lãi dồn tích (AI), giá bẩn, giá trị gộp, giá trị ròng, lợi suất. <b>Máy chủ là nơi duy nhất định giá</b> — số trên trình duyệt chỉ để hiển thị.',
      why: 'Thứ tự làm tròn cố định (HALF_UP): AI/đơn vị → giá bẩn → gộp → ròng. API nhận lãi suất dạng phân số ("0.068"), form nhận phần trăm (6.80).',
      mods: { quote: 'ACTIVE', fees: 'READY' },
      nodes: ['maker', 'tradeentry', 'pricing'], focus: 'pricing',
      term: [
        'cmd|POST /api/v1/pricing/quote {asset:"CD.VCB.20270601", qty:"50000", clean:"100150"}',
        'info|settlement T0 → 21/12/2026',
        'info|AI/unit = 6,800 × 203/365 = 3,781.92',
        'info|dirty = 100,150 + 3,781.92 = 103,931.92',
        'info|gross = 50,000 × 103,931.92 = 5,196,596,000',
        'ok|yield solved 6.43% · quote returned'
      ],
      log: [['info', 'maker', 'Quote: gross <b>5,196,596,000</b>']],
      data: { kind: 'fields', title: 'Quote (server)', fresh: true, rows: [['Settlement date', '21/12/2026'], ['Accrued interest / unit', '3,781.92'], ['Dirty price', '103,931.92'], ['Gross amount', '5,196,596,000'], ['Net amount', '5,196,596,000'], ['Yield', '6.43%']] }
    },
    {
      title: 'Thêm phí và thuế, chọn tài khoản chịu', screen: 'Trade Entry → Fees & tax', route: '/trade-entry',
      actor: 'maker', at: '13:33', phase: 'Định giá',
      desc: 'Mỗi khoản một dòng: BROKERAGE, CUSTODY, TRANSFER, WITHHOLDING_TAX, VAT… và <b>tài khoản chịu khoản đó</b>. Tài khoản phí thường dùng được chọn sẵn (môi giới → FEE_TRADING), maker có thể đổi sang bất kỳ tài khoản đang hoạt động nào của danh mục.',
      why: 'Phí thiếu tài khoản bị từ chối khi lưu. Phí trừ vào chính tài khoản thanh toán chỉ là cảnh báo, không phải lỗi.',
      mods: { fees: 'ACTIVE', whatif: 'READY' },
      nodes: ['maker', 'tradeentry', 'pricing'],
      term: ['info|fee line: BROKERAGE 519,660 → FEE_TRADING (pre-selected)', 'cmd|POST /api/v1/pricing/quote (with fees)', 'ok|net = gross + fees + tax = 5,197,115,660'],
      log: [['info', 'maker', 'Phí môi giới 519,660 → <b>FEE_TRADING</b>']],
      data: { kind: 'fields', title: 'Quote (server)', rows: [['Gross amount', '5,196,596,000'], ['BROKERAGE · FEE_TRADING', '519,660'], ['Tax', '0'], ['Net amount', '5,197,115,660'], ['Yield', '6.43%']] }
    },
    {
      title: 'Simulate: xem sổ “như thể” đã ghi', screen: 'Trade Entry → Simulate (What-If)', route: 'POST /api/v1/transactions/simulate',
      actor: 'maker', at: '13:34', phase: 'What-If',
      desc: 'What-If cho thấy trước/sau: AUM, giá vốn bình quân (clean/dirty WAC), WACoupon, WAY, modified duration, <b>số dư cuối từng tài khoản</b> và mọi hạn mức rủi ro mà phiếu sẽ vi phạm hoặc tiến sát. <b>Không ghi gì cả.</b>',
      why: 'Tài khoản thanh toán thay đổi đúng bằng giá trị gộp; mỗi tài khoản phí thay đổi đúng bằng khoản phí của nó. Vi phạm chỉ được liệt kê, không bao giờ là lỗi ở bước này.',
      mods: { whatif: 'ACTIVE', limits: 'ACTIVE' },
      nodes: ['maker', 'tradeentry', 'whatif', 'gate', 'risklimits'], focus: 'whatif',
      term: [
        'cmd|POST /api/v1/transactions/simulate',
        'info|exposure set = holdings at amortised cost + open reverse repos + this leg',
        'info|AUM 812.4 bn → 817.6 bn · WAY 6.42% → 6.43%',
        'info|CURRENT 50.00 bn → 44.80 bn (≥ 0 ✓) · FEE_TRADING 200.0 m → 199.5 m',
        'warn|VCB · SINGLE_ISSUER 435.2 / 500 bn = 87% → Near (warning 85%)',
        'dim|nothing written'
      ],
      log: [['info', 'maker', 'What-If: AUM 817.6 bn'], ['warn', 'maker', 'Hạn mức VCB tiến sát ngưỡng (87%)']],
      data: [
        { kind: 'kpis', title: 'What-If · trước → sau', items: [['AUM', '817.6 bn', '812.4 → 817.6', 'ok'], ['WAY', '6.43%', '6.42 → 6.43', 'ok'], ['CURRENT', '44.80 bn', '50.00 → 44.80', 'ok'], ['FEE_TRADING', '199.5 m', '200.0 → 199.5', 'ok']] },
        { kind: 'bars', title: 'Limit headroom', items: [['VCB · SINGLE_ISSUER', 0.87, '435.2 / 500 bn · Near', 'warn', 0.85], ['CD BANK · SUB_ASSET_CLASS', 0.62, '62%', 'ok', 0.8]] }
      ]
    },
    {
      title: 'Submit for approval', screen: 'Trade Entry → Submit', route: 'POST /api/v1/transactions',
      actor: 'maker', at: '13:35', phase: 'Gửi duyệt',
      desc: '<b>Save draft</b> để làm tiếp, hoặc <b>Submit</b>. Khi gửi, máy chủ <b>định giá lại</b> và từ chối nếu số liệu lệch. Phiếu vào trạng thái <b>MAKER_PENDING</b>, chờ ở Approvals. Cảnh báo hạn mức được ghi lại (PRE_TRADE) — không chặn.',
      why: 'Trong lúc chờ, chỉ chính maker được Cancel phiếu. Maker không bao giờ được duyệt phiếu của mình.',
      mods: { submit: 'ACTIVE', queue: 'READY', limits: 'DONE', whatif: 'DONE' },
      nodes: ['maker', 'tradeentry', 'pricing', 'blotter', 'approvals'], focus: 'approvals',
      term: [
        'cmd|POST /api/v1/transactions {…, submit:true}  X-CSRF-Token ✓',
        'info|server re-quote → matches browser figures ✓',
        'info|validations: asset approved ✓ · business day ✓ · fee accounts ✓',
        'warn|risk_limit_violations ← PRE_TRADE (WARNING) · VCB 87%',
        'ok|ticket #1042 → MAKER_PENDING'
      ],
      log: [['ok', 'maker', 'Gửi duyệt phiếu <b>#1042</b> BUY'], ['warn', 'system', 'Ghi PRE_TRADE warning · VCB'], ['info', 'system', 'Approvals: +1 phiếu chờ duyệt']],
      data: [
        { kind: 'state', title: 'Ticket #1042', states: [['DRAFT_SIMULATION', 'done'], ['MAKER_PENDING', 'cur'], ['CHECKER_APPROVED', ''], ['SETTLED', '']] },
        { kind: 'fields', title: 'Ticket', rows: [['Type', 'BUY'], ['Asset', 'CD.VCB.20270601'], ['Quantity', '50,000'], ['Net amount', '5,197,115,660'], ['Maker', 'maker.a'], ['Status', 'MAKER_PENDING', 'warn']] }
      ]
    },
    {
      title: 'Vì sao một phiếu có thể bị từ chối', screen: 'Trade Entry → SELL (ví dụ lỗi)', route: 'POST /api/v1/transactions',
      actor: 'maker', at: '13:40', phase: 'Kiểm tra',
      desc: 'Thử bán nhiều hơn số lượng tự do: máy chủ từ chối ngay. Các lý do thường gặp: số liệu trình duyệt lệch giá máy chủ; bán/repo vượt <b>số lượng tự do</b> (chưa cầm cố); thanh toán làm tài khoản <b>xuống dưới mức sàn</b>; tài sản chưa duyệt, ngày ở tương lai/không phải ngày làm việc; khoản phí thiếu tài khoản.',
      why: 'Lỗi được trả về đúng câu chữ cho người dùng; không có trạng thái nửa vời nào được ghi.',
      guardLevel: 'err', guard: 'Refused: không có gì được ghi',
      mods: { submit: 'ALERT' },
      nodes: ['maker', 'tradeentry', 'posledger'], focus: 'posledger',
      term: [
        'cmd|POST /api/v1/transactions {type:"SELL", qty:"80000"}',
        'info|free quantity = holding 60,000 − pledged 30,000 = 30,000',
        'err|409 — quantity exceeds the free (unpledged) quantity',
        'dim|nothing written'
      ],
      log: [['err', 'maker', 'SELL 80,000 bị từ chối: vượt số lượng tự do']],
      data: { kind: 'checks', title: 'Validation', items: [['Giá trình duyệt = giá máy chủ', 'ok'], ['Số lượng ≤ số lượng tự do (30,000)', 'err'], ['Tài khoản không xuống dưới mức sàn', 'ok'], ['Tài sản đã duyệt · ngày làm việc', 'ok'], ['Mọi khoản phí có tài khoản', 'ok']] }
    },
    {
      title: 'Repo: cầm cố trái phiếu để vay tiền', screen: 'Trade Entry → REPO_SELL_PLEDGE', route: '/trade-entry',
      actor: 'maker', at: '14:00', phase: 'Repo',
      desc: 'Với repo, tài sản là tài sản bảo đảm. Nhập <b>lãi suất</b> (%/năm), <b>kỳ hạn</b> (ngày), <b>haircut</b> (%), cơ sở giá <b>DIRTY</b> (mặc định) hoặc CLEAN. Tiền nhận = số lượng × giá − haircut; số tiền mua lại cộng lãi đơn ACT/365. Đóng repo: chọn chân mở đang hiệu lực, mọi thứ khác lấy từ chân đó.',
      why: 'Chân repo không đảo (Reverse) được — muốn kết thúc thì đóng repo. Reverse repo tính vào rủi ro tín dụng theo gốc cho vay.',
      mods: { repo: 'ACTIVE', submit: 'DONE', queue: 'ACTIVE' },
      nodes: ['maker', 'tradeentry', 'pricing', 'cashledger'], focus: 'pricing',
      term: [
        'info|collateral 30,000 × dirty 103,931.92 = 3,117,957,600',
        'info|haircut 10% → cash received 2,806,161,840',
        'info|interest 5.20% × 14/365 → 5,596,947 (whole đồng)',
        'ok|repurchase amount 2,811,758,787',
        'cmd|POST /api/v1/transactions {type:"REPO_SELL_PLEDGE", submit:true}',
        'ok|repo leg → MAKER_PENDING'
      ],
      log: [['ok', 'maker', 'Repo vay <b>2.81 bn</b> · 14 ngày · 5.20%'], ['info', 'system', 'Approvals: +1 phiếu chờ duyệt']],
      data: { kind: 'fields', title: 'Repo leg', fresh: true, rows: [['Type', 'REPO_SELL_PLEDGE'], ['Collateral', '30,000 CD.VCB.20270601'], ['Price basis', 'DIRTY'], ['Haircut', '10%'], ['Cash received', '2,806,161,840'], ['Rate · Term', '5.20% · 14 ngày'], ['Repurchase amount', '2,811,758,787']] }
    }
  ]
});
