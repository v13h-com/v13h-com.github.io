/* Chapter 01 — Registry & setup: users, portfolio access, entities, ratings,
   portfolios, cash accounts, assets under maker-checker, bulk import. */
HUD.boot({
  page: 'registry.html', code: '01', en: 'Registry & Setup',
  title: 'Khai báo dữ liệu gốc',
  subtitle: 'Trước khi giao dịch đầu tiên được nhập: người dùng và quyền, tổ chức, xếp hạng, danh mục, tài khoản tiền và tài sản. Phiếu lệnh chỉ tham chiếu được những gì đã khai báo đúng ở đây.',
  next: { href: 'trading.html', label: 'Nhập giao dịch' },
  outro: 'Dữ liệu gốc đã sẵn sàng: user có vai trò và quyền nhóm danh mục, VCB có xếp hạng, sổ Treasury · FVTPL có tài khoản tiền và tài khoản nhận mặc định, tài sản <b>CD.VCB.20270601</b> đã CHECKER_APPROVED.',
  dur: 8500,
  modules: [
    { id: 'users', label: 'Users', route: '/admin/users', init: 'READY' },
    { id: 'grants', label: 'Portfolio access', route: '/admin/users/{id}/portfolios' },
    { id: 'entities', label: 'Entities', route: '/registry/entities' },
    { id: 'ratings', label: 'Ratings', route: '/registry/entities/{id}/ratings' },
    { id: 'portfolios', label: 'Portfolios', route: '/registry/portfolios' },
    { id: 'cashacc', label: 'Cash accounts', route: '/registry/cash' },
    { id: 'capital', label: 'Cash · Capital in', route: '/cash' },
    { id: 'assets', label: 'Assets', route: '/registry/assets' },
    { id: 'approvals', label: 'Approvals · Pending assets', route: '/approvals' },
    { id: 'imports', label: 'Bulk Import', route: '/imports' }
  ],
  steps: [
    {
      title: 'Admin tạo người dùng và gán vai trò', screen: 'Users → New user', route: '/admin/users/new',
      actor: 'admin', at: '08:00', phase: 'Người dùng',
      desc: 'Admin tạo tài khoản và tích chọn vai trò: <b>maker</b>, <b>checker</b>, <b>accountant</b>, <b>risk_management</b>, <b>exco</b>, <b>admin</b>. Một người có thể giữ nhiều vai trò. Hệ thống sinh <b>mật khẩu tạm một lần</b>, chỉ hiện một lần trên màn hình kết quả; lần đăng nhập đầu buộc đổi mật khẩu (<code>/change-password</code>).',
      why: 'Người dùng không bao giờ bị xoá, chỉ Deactivate. Admin không thao tác trên chính mình và không gỡ được admin cuối cùng. 5 lần sai mật khẩu → khoá 15 phút.',
      guard: 'Guard: không tự sửa mình · không bỏ admin cuối cùng',
      mods: { users: 'ACTIVE', grants: 'READY' },
      nodes: ['admin', 'users', 'audit'],
      term: [
        'cmd|POST /admin/users  username=maker.a  roles=[maker]',
        'info|password hash: argon2id · must_change_password = true',
        'ok|User created — one-time password shown once (never in URL, log or audit)',
        'cmd|POST /admin/users  username=checker.b  roles=[checker]',
        'ok|User created',
        'cmd|POST /admin/users  username=acc.c  roles=[accountant]',
        'ok|User created',
        'dim|audit_log ← USER_CREATE ×3 · roles before/after stored'
      ],
      log: [['ok', 'admin', 'Tạo user <b>maker.a</b> · maker'], ['ok', 'admin', 'Tạo user <b>checker.b</b> · checker'], ['ok', 'admin', 'Tạo user <b>acc.c</b> · accountant'], ['info', 'admin', 'Ghi Audit log: USER_CREATE']],
      data: { kind: 'fields', title: 'Users · maker.a', fresh: true, rows: [['Username', 'maker.a'], ['Roles', 'maker'], ['Must change password', 'Yes', 'warn'], ['Active', 'Yes', 'ok'], ['Session', '720 phút · idle 60 phút']] }
    },
    {
      title: 'Cấp quyền theo nhóm danh mục', screen: 'Users → Portfolio access', route: '/admin/users/{id}/portfolios',
      actor: 'admin', at: '08:10', phase: 'Người dùng',
      desc: 'Vai trò quyết định <i>làm được gì</i>; quyền danh mục quyết định <i>thấy dữ liệu nào</i>. Admin cấp theo <b>nhóm danh mục</b> (READ hoặc WRITE): cấp nhóm "Treasury" là đọc mọi sổ của nhóm — <code>TRE-HTM</code>, <code>TRE-FVTPL</code> — kể cả sổ thêm về sau.',
      why: 'Không có dòng quyền = không thấy dữ liệu (fail closed). admin và exco xem toàn công ty theo vai trò.',
      mods: { grants: 'ACTIVE', entities: 'READY' },
      nodes: ['admin', 'users', 'audit'],
      term: [
        'cmd|POST /admin/users/{maker.a}/portfolios  group=Treasury  level=WRITE',
        'info|group Treasury = TRE-HTM + TRE-FVTPL → 2 grant rows',
        'ok|Grant saved · effective on next request',
        'cmd|POST /admin/users/{checker.b}/portfolios  group=Treasury  level=READ',
        'ok|Grant saved'
      ],
      log: [['ok', 'admin', 'Cấp <b>Treasury</b> WRITE cho maker.a'], ['ok', 'admin', 'Cấp <b>Treasury</b> READ cho checker.b']],
      data: { kind: 'fields', title: 'Portfolio access · maker.a', fresh: true, rows: [['Group', 'Treasury'], ['Books', 'TRE-HTM · TRE-FVTPL'], ['Level', 'WRITE', 'ok'], ['Không có quyền', '= không có dữ liệu']] }
    },
    {
      title: 'Maker khai báo tổ chức (Entities)', screen: 'Registry → Entities', route: '/registry/entities/new',
      actor: 'maker', at: '08:30', phase: 'Registry',
      desc: 'Tổ chức phát hành, đối tác, ngân hàng, lưu ký, bên cho vay. Mỗi entity có <b>symbol</b> (2–10 chữ in hoa, VD <code>VCB</code>), loại (BANK, CORPORATE, GOVERNMENT…), vai trò (ISSUER, COUNTERPARTY, CUSTODIAN, LENDER…) và mã quốc gia. Chi nhánh trỏ tới <b>công ty mẹ</b> để rủi ro được cộng dồn lên cả tập đoàn.',
      why: 'Entities không qua maker-checker: có hiệu lực ngay khi lưu (maker, accountant, admin được sửa).',
      mods: { entities: 'ACTIVE', ratings: 'READY' },
      nodes: ['maker', 'registry', 'audit'],
      term: [
        'cmd|POST /registry/entities  symbol=VCB  type=BANK  roles=[ISSUER,COUNTERPARTY,LENDER]',
        'info|symbol ^[A-Z]{2,10}$ ✓ · country_code VN ✓',
        'ok|Entity saved — live immediately',
        'cmd|POST /registry/entities  name="VCB – Chi nhánh Hà Nội"  parent=VCB',
        'ok|Branch linked → exposure pools to top parent VCB'
      ],
      log: [['ok', 'maker', 'Entity <b>VCB</b> · BANK · ISSUER/COUNTERPARTY/LENDER'], ['info', 'maker', 'Chi nhánh gắn vào công ty mẹ VCB']],
      data: { kind: 'fields', title: 'Entity', fresh: true, rows: [['Symbol', 'VCB'], ['Entity type', 'BANK'], ['Roles', 'ISSUER · COUNTERPARTY · LENDER'], ['Country', 'VN'], ['Parent', '— (top parent)'], ['Hiệu lực', 'Ngay khi lưu', 'ok']] }
    },
    {
      title: 'Quản lý rủi ro nhập xếp hạng tín nhiệm', screen: 'Registry → Entities → Ratings', route: '/registry/entities/{id}/ratings',
      actor: 'risk', at: '08:45', phase: 'Registry',
      desc: 'Xếp hạng <b>AGENCY</b> hoặc <b>INTERNAL</b>, outlook (STABLE, POSITIVE…), ngày hiệu lực. Chi nhánh mang hạng của công ty mẹ. Hạng được dùng cho hạn mức RATING_TIER, SECTOR và bảng sector × rating ở <b>Exposure &amp; Limits</b>.',
      why: 'Tổ chức chưa có xếp hạng được tính là chưa xếp hạng khi đo hạn mức theo hạng.',
      mods: { ratings: 'ACTIVE', portfolios: 'READY' },
      nodes: ['risk', 'registry', 'exposure'],
      term: [
        'cmd|POST /registry/entities/{VCB}/ratings  type=INTERNAL  rating=AA  outlook=STABLE',
        'ok|Rating added · effective today',
        'info|branches inherit the parent rating'
      ],
      log: [['ok', 'risk', 'Xếp hạng VCB: <b>AA</b> · STABLE (INTERNAL, minh hoạ)']],
      data: { kind: 'fields', title: 'Rating · VCB', fresh: true, rows: [['Rating type', 'INTERNAL'], ['Rating', 'AA'], ['Outlook', 'STABLE'], ['Dùng cho', 'RATING_TIER · SECTOR · Exposure']] }
    },
    {
      title: 'Tạo danh mục (Portfolios) theo nhóm và sổ', screen: 'Registry → Portfolios', route: '/registry/portfolios/new',
      actor: 'maker', at: '09:00', phase: 'Registry',
      desc: 'Mỗi portfolio là <b>một sổ kế toán</b> trong một nhóm: HTM (giá vốn phân bổ), FVTPL hoặc AFS (giá thị trường). Mỗi nhóm có tối đa một sổ mỗi loại và dùng chung một tên. Khai báo custodian và <b>Legal entity</b> (dùng để loại trừ cho vay nội bộ giữa các nhóm khi xem chung).',
      why: 'Người tạo portfolio được tự động cấp WRITE. Một portfolio mới phải dùng đúng tên của nhóm và một loại sổ còn trống.',
      mods: { portfolios: 'ACTIVE', cashacc: 'READY' },
      nodes: ['maker', 'registry', 'audit'],
      term: [
        'cmd|POST /registry/portfolios  code=TRE-FVTPL  group=Treasury  book=FVTPL',
        'info|one portfolio per (group, book) ✓ · name = group name ✓',
        'ok|Portfolio created · creator granted WRITE',
        'warn|Default receiving account: chưa có — cần trước lần chốt ngày đầu tiên'
      ],
      log: [['ok', 'maker', 'Portfolio <b>TRE-FVTPL</b> (Treasury · FVTPL)'], ['warn', 'maker', 'Chưa có Default receiving account']],
      data: { kind: 'fields', title: 'Portfolio', fresh: true, rows: [['Code', 'TRE-FVTPL'], ['Group / Name', 'Treasury'], ['Accounting book', 'FVTPL'], ['Legal entity', 'TVS'], ['Default receiving account', 'chưa chọn', 'warn']] }
    },
    {
      title: 'Kế toán mở tài khoản tiền và nạp vốn', screen: 'Registry → Cash accounts · Cash', route: '/registry/cash · /cash',
      actor: 'accountant', at: '09:20', phase: 'Tiền',
      desc: 'Tài khoản theo mục đích: <b>CURRENT</b> (thanh toán), <b>FEE_TRADING / FEE_CUSTODY / FEE_MANAGEMENT</b> (quỹ phí), <b>OVERDRAFT_DEPOSIT / OVERDRAFT_LOAN</b> (thấu chi có overdraft_limit). Số dư <b>không bao giờ</b> sửa tay: tiền vào bằng <b>Capital in</b> ở màn Cash. Sau đó maker chọn tài khoản CURRENT làm <b>Default receiving account</b> của portfolio.',
      why: 'Mức sàn: CURRENT và FEE_* ≥ 0; tài khoản thấu chi ≥ −overdraft_limit. Mọi bút toán tiền là append-only — sai thì ghi bút toán đối ứng.',
      mods: { cashacc: 'ACTIVE', capital: 'ACTIVE', portfolios: 'DONE' },
      nodes: ['accountant', 'registry', 'cash', 'cashledger'],
      term: [
        'cmd|POST /registry/cash  portfolio=TRE-FVTPL  bank=VCB  type=CURRENT',
        'ok|Account created · balance 0 (not editable)',
        'cmd|POST /registry/cash  type=FEE_TRADING',
        'ok|Account created',
        'cmd|POST /cash/capital  direction=IN  account=CURRENT  amount=50,000,000,000',
        'ok|CAPITAL_IN posted · balance_after 50,000,000,000',
        'cmd|POST /cash/capital  direction=IN  account=FEE_TRADING  amount=200,000,000',
        'ok|CAPITAL_IN posted',
        'dim|cash_movements ← 2 rows (append-only trigger)',
        'ok|Portfolio TRE-FVTPL · default_receiving_account = CURRENT'
      ],
      log: [['ok', 'accountant', 'Mở TK <b>CURRENT</b> và <b>FEE_TRADING</b>'], ['ok', 'accountant', 'Capital in 50 bn → CURRENT'], ['ok', 'accountant', 'Capital in 0.2 bn → FEE_TRADING'], ['ok', 'maker', 'Chọn Default receiving account']],
      data: [
        { kind: 'kpis', title: 'Cash · TRE-FVTPL', items: [['CURRENT', '50.0 bn', 'sàn ≥ 0', 'ok'], ['FEE_TRADING', '0.2 bn', 'quỹ phí', 'ok'], ['FEE_CUSTODY', '0.0 bn', 'chưa nạp', 'warn'], ['Default receiving', 'CURRENT', 'nhận coupon / đáo hạn', 'ok']] }
      ]
    },
    {
      title: 'Maker nhập tài sản mới (Asset)', screen: 'Registry → Assets → New', route: '/registry/assets/new',
      actor: 'maker', at: '10:00', phase: 'Tài sản',
      desc: 'Chọn issuer (symbol tự điền, chỉ đọc), loại (VD <b>CD BANK</b>), coupon, kỳ trả, <b>day count</b> (bắt buộc), ngày phát hành / đáo hạn, mệnh giá. Mặc định settlement <b>T0</b>, roll <b>FOLLOWING</b>. Mã nội bộ tự dựng <code>LOẠI.TỔCHỨC.YYYYMMDD</code> → <code>CD.VCB.20270601</code>; hợp đồng thứ hai thêm <code>.02</code>.',
      why: 'Form nhận lãi suất dạng phần trăm (6.80), không phải 0.068. Lịch coupon tuỳ chỉnh (CUSTOM_SCHEDULE) bị từ chối.',
      mods: { assets: 'ACTIVE', approvals: 'READY' },
      nodes: ['maker', 'registry', 'audit'],
      term: [
        'cmd|POST /registry/assets  issuer=VCB  sub_asset_class=CD_BANK  coupon_rate=6.80',
        'info|percent on forms: 6.80 → stored as 0.068',
        'info|internal_code ← CD.VCB.20270601',
        'info|tenor 12 months → amortisation EFFECTIVE_INTEREST',
        'warn|status = MAKER_PENDING · chưa giao dịch được'
      ],
      log: [['ok', 'maker', 'Tạo asset <b>CD.VCB.20270601</b>'], ['warn', 'maker', 'Asset chờ duyệt: MAKER_PENDING']],
      data: [
        { kind: 'fields', title: 'Asset', fresh: true, rows: [['Internal code', 'CD.VCB.20270601'], ['Issuer / Symbol', 'VCB'], ['Sub-asset class', 'CD BANK'], ['Coupon', '6.80% FIXED · ANNUAL'], ['Day count', 'ACT_365'], ['Issue → Maturity', '01/06/2026 → 01/06/2027'], ['Par value', '100,000'], ['Settlement / Roll', 'T0 · FOLLOWING']] },
        { kind: 'state', title: 'Asset status', states: [['MAKER_PENDING', 'cur'], ['CHECKER_APPROVED', ''], ['REJECTED', 'off']] }
      ]
    },
    {
      title: 'Checker khác người duyệt tài sản', screen: 'Approvals → Pending assets', route: '/approvals',
      actor: 'checker', at: '10:20', phase: 'Tài sản',
      desc: 'Checker kiểm điều khoản rồi <b>Approve</b> (hoặc Reject kèm lý do). Duyệt là lúc hệ thống <b>sinh lịch dòng tiền</b>: các kỳ coupon tính tiến từ ngày phát hành, kỳ cuối ngắn hơn nếu lẻ. Có thể duyệt ngay trong danh sách Assets.',
      why: 'Sửa một tài sản đã duyệt sẽ đưa nó về chờ duyệt lại. Người nhập không bao giờ tự duyệt.',
      guard: 'Four-eyes: maker.a ≠ checker.b ✔',
      mods: { assets: 'DONE', approvals: 'ACTIVE' },
      nodes: ['checker', 'approvals', 'registry', 'audit'],
      term: [
        'cmd|POST /registry/assets/{CD.VCB.20270601}/approve',
        'info|guard: approver ≠ maker ✓',
        'ok|status → CHECKER_APPROVED',
        'ok|cashflow schedule: COUPON 01/06/2027 · PRINCIPAL 01/06/2027',
        'dim|audit_log ← ASSET_APPROVE'
      ],
      log: [['ok', 'checker', 'Duyệt asset <b>CD.VCB.20270601</b>'], ['info', 'checker', 'Sinh lịch dòng tiền: 1 coupon + gốc']],
      data: [
        { kind: 'state', title: 'Asset status', states: [['MAKER_PENDING', 'done'], ['CHECKER_APPROVED', 'cur'], ['REJECTED', 'off']] },
        { kind: 'fields', title: 'Cashflow schedule', rows: [['01/06/2027 · COUPON', '6,800 / đơn vị'], ['01/06/2027 · PRINCIPAL', '100,000 / đơn vị'], ['Trade Entry', 'đã chọn được', 'ok']] }
      ]
    },
    {
      title: 'Đường tắt: nhập hàng loạt (Bulk Import)', screen: 'Bulk Import', route: '/imports',
      actor: 'maker', at: '11:00', phase: 'Import',
      desc: 'Tải template <b>ENTITIES → ASSETS → TRADES</b> (.xlsx, có sheet Notes mô tả từng cột), điền rồi tải lên. Mỗi dòng được chạy thử qua <b>đúng bộ ghi của màn hình</b> (dry run, rollback) và báo <b>VALID / INVALID</b> kèm lỗi thật. <b>Commit</b> chỉ được khi mọi dòng VALID — một dòng lỗi là cả lô không ghi.',
      why: 'Entities có hiệu lực ngay; Assets và Trades vào hàng chờ MAKER_PENDING như nhập tay — checker vẫn phải duyệt.',
      mods: { approvals: 'DONE', imports: 'ACTIVE' },
      nodes: ['maker', 'imports', 'registry', 'tradeentry'],
      term: [
        'cmd|POST /imports  type=ASSETS  file=assets.xlsx',
        'info|dry run: one savepoint per row, always rolled back',
        'ok|row 2  VALID',
        'ok|row 3  VALID',
        'err|row 4  INVALID — day_count_convention is required',
        'info|fix the file, upload again',
        'ok|12/12 rows VALID → Commit',
        'ok|batch COMMITTED · 12 assets MAKER_PENDING'
      ],
      log: [['err', 'maker', 'Lô ASSETS: dòng 4 INVALID'], ['ok', 'maker', 'Tải lại: 12/12 VALID'], ['ok', 'maker', 'Commit lô · 12 asset chờ duyệt']],
      data: [
        { kind: 'checks', title: 'Batch · ASSETS', items: [['Row 2 · VALID', 'ok'], ['Row 3 · VALID', 'ok'], ['Row 4 · INVALID — day_count_convention', 'err'], ['Upload lại → 12/12 VALID', 'ok'], ['Commit (tất cả hoặc không gì)', 'ok']] },
        { kind: 'state', title: 'Batch status', states: [['VALIDATING', 'done'], ['STAGED', 'done'], ['COMMITTED', 'cur'], ['FAILED', 'off']] }
      ]
    }
  ]
});
