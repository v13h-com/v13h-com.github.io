/* Chapter 04 — Risk limits: dual-controlled limits, the exposure set, the
   pre-trade / approval gate (Q13), override, liquidity floors, EOD rows. */
(function () {
  function g(v, text, sub) {
    return { kind: 'gauge', title: 'VCB · SINGLE_ISSUER · Treasury', value: v, warn: 0.85, text: text, label: 'Cap 500 bn · cảnh báo từ 85%', sub: sub };
  }
  HUD.boot({
    page: 'limits.html', code: '04', en: 'Risk Limits · Exposure & Limits',
    title: 'Thiết lập & giám sát hạn mức',
    subtitle: 'Hạn mức do hai người quản lý rủi ro lập và duyệt; một bộ đo rủi ro duy nhất phục vụ What-If, sàng lọc và cổng duyệt. Phiếu chỉ bị chặn khi làm hạn mức vượt ngưỡng và làm tăng mức sử dụng.',
    next: { href: 'financing.html', label: 'Tiền & tài trợ' },
    outro: 'Hạn mức VCB đã đi hết vòng: lập → duyệt → đo → cảnh báo → chặn → ngoại lệ có lý do → vi phạm thường trực mỗi đêm → tự RESOLVED khi về dưới ngưỡng.',
    dur: 8500,
    modules: [
      { id: 'propose', label: 'Risk Limits · New limit', route: '/risk-limits/new', init: 'READY' },
      { id: 'approve', label: 'Risk Limits · Approve', route: 'POST /risk-limits/{id}/approve' },
      { id: 'exposure', label: 'Exposure & Limits', route: '/exposure' },
      { id: 'whatif', label: 'What-If (pre-trade)', route: '/trade-entry' },
      { id: 'gate', label: 'Approval gate', route: '/approvals' },
      { id: 'violations', label: 'Violations', route: '/risk-limits' },
      { id: 'override', label: 'Override', route: 'POST …/violations/{id}/override' },
      { id: 'liquidity', label: 'Liquidity floors', route: '/liquidity' },
      { id: 'eod', label: 'EOD · step 8', route: '/admin/eod' }
    ],
    steps: [
      {
        title: 'Quản lý rủi ro thứ nhất lập hạn mức', screen: 'Risk Limits → New limit', route: '/risk-limits/new',
        actor: 'risk', at: '09:00', phase: 'Lập hạn mức',
        desc: 'Chọn loại: <b>SINGLE_ISSUER</b>, <b>ISSUER_GROUP</b> (công ty mẹ + chi nhánh), <b>RATING_TIER</b>, <b>SUB_ASSET_CLASS</b>, <b>PORTFOLIO_CONCENTRATION</b>, <b>SECTOR</b>, hoặc mức tối thiểu <b>LIQUIDITY_1D / LIQUIDITY_1W</b>. Phạm vi: một danh mục, một nhóm hoặc toàn công ty. Trần bằng số tiền và/hoặc %, ngưỡng cảnh báo, ngày hiệu lực / hết hạn.',
        why: 'Hạn mức mới ở trạng thái chờ duyệt — chưa đo, chưa chặn gì.',
        mods: { propose: 'ACTIVE', approve: 'READY' },
        nodes: ['risk', 'risklimits', 'audit'],
        term: ['cmd|POST /risk-limits  type=SINGLE_ISSUER  target=VCB  scope=group:Treasury', 'info|amount cap 500,000,000,000 · warning 85% · effective 21/12/2026', 'warn|state: pending approval (approved_at = NULL)'],
        log: [['ok', 'risk', 'risk.a lập hạn mức <b>VCB · SINGLE_ISSUER</b> 500 bn'], ['warn', 'system', 'Hạn mức chờ duyệt']],
        data: [{ kind: 'fields', title: 'Limit', fresh: true, rows: [['Type', 'SINGLE_ISSUER'], ['Target', 'VCB'], ['Scope', 'Portfolio group · Treasury'], ['Amount cap', '500 bn'], ['Warning', '85%'], ['Maker', 'risk.a'], ['State', 'Pending', 'warn']] }]
      },
      {
        title: 'Người thứ hai duyệt — hạn mức có hiệu lực', screen: 'Risk Limits → Approve', route: 'POST /risk-limits/{id}/approve',
        actor: 'risk', at: '09:15', phase: 'Lập hạn mức',
        desc: 'Một quản lý rủi ro <b>khác</b> duyệt. Hạn mức chỉ có hiệu lực khi <b>đã duyệt, đang ACTIVE và còn trong thời hạn</b>. Mọi chỉnh sửa sau đó đưa hạn mức về chờ duyệt, người sửa trở thành maker.',
        why: 'Dual control giữa hai người quản lý rủi ro — admin cũng không tự duyệt hạn mức mình lập.',
        guard: 'approve: risk.b ≠ risk.a ✔',
        mods: { approve: 'ACTIVE', exposure: 'READY' },
        nodes: ['risk', 'risklimits', 'gate', 'audit'], focus: 'risklimits',
        term: ['cmd|POST /risk-limits/{id}/approve', 'info|guard: approver ≠ maker ✓', 'ok|approved_at set → in force'],
        log: [['ok', 'risk', 'risk.b duyệt hạn mức VCB']],
        data: [{ kind: 'fields', title: 'Limit', rows: [['Type', 'SINGLE_ISSUER'], ['Target', 'VCB'], ['Amount cap', '500 bn'], ['Approver', 'risk.b'], ['State', 'In force', 'ok']] }]
      },
      {
        title: 'Đo rủi ro trên Exposure & Limits', screen: 'Exposure & Limits', route: '/exposure',
        actor: 'risk', at: '09:30', phase: 'Đo lường',
        desc: 'Một <b>bộ đo duy nhất</b>: vị thế theo <b>giá vốn phân bổ</b> (kể cả phần đang cầm cố) + reverse repo đang mở theo gốc. Chi nhánh gộp lên công ty mẹ. Màn hình cho thấy sector × rating, các hạn mức đang áp dụng (measured, limit, headroom, used, status) và nhóm tổ chức phát hành.',
        why: 'What-If, sàng lọc khi gửi và cổng duyệt đều dùng đúng bộ đo này — không bao giờ đo hạn mức theo cách khác.',
        mods: { approve: 'DONE', exposure: 'ACTIVE', whatif: 'READY' },
        nodes: ['risk', 'exposure', 'posledger', 'risklimits'], focus: 'exposure',
        term: ['cmd|GET /exposure?portfolio=Treasury', 'info|VCB group = VCB + branches → 435 bn (amortised cost)', 'warn|VCB · SINGLE_ISSUER 87% → Near', 'info|sector BANKING · AA: 612 bn'],
        log: [['info', 'risk', 'Exposure VCB <b>435 bn</b> / 500 bn']],
        data: [g(0.87, 'NEAR', 'Measured 435.2 bn · headroom 64.8 bn'), { kind: 'bars', title: 'Sector × rating', items: [['BANKING · AA', 0.75, '612 bn'], ['BANKING · A', 0.22, '178 bn'], ['CORPORATE · BBB', 0.03, '27 bn']] }]
      },
      {
        title: 'Phiếu lớn: What-If báo vượt ngưỡng', screen: 'Trade Entry → Simulate · Submit', route: '/trade-entry',
        actor: 'maker', at: '10:10', phase: 'Trước giao dịch',
        desc: 'Maker nhập BUY 800,000 CD.VCB.20270601 (~83.1 bn). What-If báo <b>Over</b>: 518.3 / 500 bn. Khi lưu và gửi, vi phạm được <b>ghi lại (PRE_TRADE)</b> nhưng <b>không bao giờ chặn</b> ở bước này.',
        why: 'Mục đích của What-If là cho thấy trước — quyết định nằm ở cổng duyệt.',
        mods: { exposure: 'DONE', whatif: 'ACTIVE', violations: 'ACTIVE' },
        nodes: ['maker', 'tradeentry', 'whatif', 'gate', 'risklimits'], focus: 'whatif',
        term: ['cmd|POST /api/v1/transactions/simulate {qty:"800000"}', 'err|VCB · SINGLE_ISSUER 435.2 → 518.3 bn (103.7%) · BREACH', 'cmd|POST /api/v1/transactions {submit:true}', 'warn|risk_limit_violations ← PRE_TRADE (BREACH) · ticket #1050', 'ok|#1050 → MAKER_PENDING (not blocked)'],
        log: [['err', 'maker', 'What-If: VCB <b>103.7%</b>'], ['warn', 'system', 'Ghi PRE_TRADE BREACH · #1050']],
        data: [g(1.037, 'OVER', 'Pro-forma 518.3 bn · vượt 18.3 bn')]
      },
      {
        title: 'Cổng duyệt chặn phiếu', screen: 'Approvals → Approve', route: 'POST /api/v1/transactions/{id}/approve',
        actor: 'checker', at: '10:30', phase: 'Cổng duyệt',
        desc: 'Checker bấm Approve. Phiếu làm hạn mức <b>vượt ngưỡng</b> <i>và</i> <b>làm tăng mức sử dụng</b> → bị chặn (409). Vi phạm được ghi lại là <b>POST_TRADE</b>. Phiếu vẫn ở MAKER_PENDING; quản lý rủi ro thấy đường dẫn Override.',
        why: 'Không có quyền vượt mặc định: admin cũng bị chặn như mọi người.',
        guardLevel: 'err', guard: 'LimitBreach 409 · VCB 103.7% ↑',
        mods: { whatif: 'DONE', gate: 'ALERT', violations: 'ALERT', override: 'READY' },
        nodes: ['checker', 'approvals', 'gate', 'risklimits', 'audit'], focus: 'gate',
        term: ['cmd|POST /api/v1/transactions/1050/approve', 'info|assess: before 87.0% → after 103.7% · over cap ✓ · raises use ✓', 'err|409 LimitBreach — VCB SINGLE_ISSUER', 'warn|violation recorded: POST_TRADE (fresh transaction)'],
        log: [['err', 'checker', 'Duyệt <b>#1050</b> bị chặn: vượt hạn mức VCB'], ['warn', 'system', 'Ghi POST_TRADE BREACH']],
        data: [g(1.037, 'BLOCKED', 'Vượt ngưỡng VÀ tăng mức dùng'), { kind: 'checks', title: 'Quy tắc chặn', items: [['Sau phiếu > trần', 'err'], ['Phiếu làm tăng mức sử dụng', 'err'], ['→ Chặn khi duyệt', 'err']] }]
      },
      {
        title: 'Ngoại lệ (Override) có lý do', screen: 'Risk Limits → Violations → Override', route: 'POST /risk-limits/violations/{id}/override',
        actor: 'risk', at: '11:00', phase: 'Ngoại lệ',
        desc: 'Quản lý rủi ro cho phép <b>ngoại lệ một hạn mức cho đúng một phiếu</b>, bắt buộc nhập lý do. Sau đó checker duyệt lại và phiếu qua cổng. Ngoại lệ <b>không</b> phải miễn trừ lâu dài: phiếu khác vẫn bị chặn.',
        why: 'Chỉ risk_management được Override, và không bao giờ cho phiếu do chính mình nhập.',
        guard: 'override: risk.b ≠ maker của #1050 ✔',
        mods: { gate: 'ACTIVE', violations: 'DONE', override: 'ACTIVE' },
        nodes: ['risk', 'risklimits', 'approvals', 'checker', 'gate'], focus: 'risklimits',
        term: ['cmd|POST /risk-limits/violations/{id}/override  reason="Ban điều hành chấp thuận tạm thời"', 'ok|violation → OVERRIDDEN (limit VCB, ticket #1050)', 'cmd|POST /api/v1/transactions/1050/approve', 'ok|gate passed (override on record) → CHECKER_APPROVED'],
        log: [['ok', 'risk', 'Override VCB cho <b>#1050</b> kèm lý do'], ['ok', 'checker', 'Duyệt lại #1050: qua cổng']],
        data: [g(1.037, 'OVERRIDDEN', 'Measured 518.3 bn · ngoại lệ cho #1050'), { kind: 'state', title: 'Violation', states: [['OPEN', 'done'], ['OVERRIDDEN', 'cur'], ['RESOLVED', '']] }]
      },
      {
        title: 'Phiếu làm giảm vi phạm thì không bị chặn', screen: 'Approvals → Approve (SELL)', route: '/approvals',
        actor: 'checker', at: '14:00', phase: 'Cổng duyệt',
        desc: 'Hạn mức đang vượt (103.7%). Một phiếu SELL 50,000 đưa nó về 102.6% — vẫn vượt, nhưng <b>giảm</b> mức sử dụng → chỉ <b>cảnh báo</b>, không chặn. Ai cũng được phép làm giảm rủi ro.',
        why: 'Quy tắc Q13: chặn chỉ khi phiếu để hạn mức vượt trần VÀ làm tăng mức dùng.',
        guardLevel: 'warn', guard: 'Warning only: 103.7% → 102.6% ↓',
        mods: { override: 'DONE', gate: 'ACTIVE' },
        nodes: ['checker', 'approvals', 'gate'],
        term: ['cmd|POST /api/v1/transactions/1051/approve  (SELL 50,000)', 'info|assess: 103.7% → 102.6% · over cap ✓ · raises use ✗', 'warn|warning only', 'ok|#1051 → CHECKER_APPROVED'],
        log: [['warn', 'checker', 'SELL <b>#1051</b>: cảnh báo, không chặn']],
        data: [g(1.026, 'OVER ↓', 'Measured 513.1 bn · đang giảm')]
      },
      {
        title: 'Mức tối thiểu thanh khoản 1 ngày / 1 tuần', screen: 'Risk Limits · Liquidity', route: '/liquidity',
        actor: 'risk', at: '15:00', phase: 'Thanh khoản',
        desc: '<b>LIQUIDITY_1D / LIQUIDITY_1W</b> là mức <b>sàn</b>, không phải trần: tài sản thanh khoản tự do phải ≥ một tỷ lệ của tổng tài sản. Được kiểm trên màn <b>Liquidity</b> (dưới thẻ tỷ lệ) và mỗi lần chốt ngày.',
        why: 'Hạn mức thanh khoản không bao giờ là cổng chặn phiếu.',
        mods: { gate: 'DONE', liquidity: 'ACTIVE' },
        nodes: ['risk', 'liquidity', 'risklimits', 'cashledger'], focus: 'liquidity',
        term: ['cmd|GET /liquidity?horizon=7d', 'info|free liquid assets 96 bn · total assets 842 bn', 'ok|1-day ratio 11.4% ≥ minimum 10% ✓', 'warn|1-week ratio 15.2% vs minimum 15% → near'],
        log: [['ok', 'risk', 'Tỷ lệ 1 ngày 11.4% ≥ 10%'], ['warn', 'risk', 'Tỷ lệ 1 tuần sát mức tối thiểu']],
        data: [{ kind: 'bars', title: 'Liquidity ratios vs minimum', items: [['LIQUIDITY_1D · 11.4%', 0.57, 'min 10%', 'ok', 0.5], ['LIQUIDITY_1W · 15.2%', 0.76, 'min 15%', 'warn', 0.75]] }]
      },
      {
        title: 'Chốt ngày: vi phạm thường trực, tự RESOLVED', screen: 'EOD Batch · step 8', route: '/admin/eod',
        actor: 'system', at: '23:59', phase: 'EOD',
        desc: 'Mỗi lần chốt, bước 8 đánh giá lại mọi hạn mức: mỗi (hạn mức, danh mục đang hoạt động) đang vượt có <b>một vi phạm EOD OPEN thường trực</b>, được làm mới mỗi đêm; khi về dưới trần thì tự <b>RESOLVED</b>. Sáng hôm sau quản lý rủi ro xem ở Risk Limits.',
        why: 'Mức "Near" không được lưu thành vi phạm — chỉ hiện trên màn hình.',
        mods: { liquidity: 'DONE', eod: 'ACTIVE', violations: 'ACTIVE' },
        nodes: ['system', 'eodbatch', 'gate', 'risklimits'], focus: 'eodbatch',
        term: ['info|EOD 21/12 step 8: VCB 102.6% → OPEN EOD violation (Treasury)', 'info|EOD 22/12 step 8: VCB 102.6% → same row refreshed', 'info|23/12: maturity & sales → VCB 94.0%', 'ok|EOD 23/12 step 8: EOD violation → RESOLVED'],
        log: [['warn', 'system', 'EOD 21/12: vi phạm thường trực VCB'], ['ok', 'system', 'EOD 23/12: VCB về 94% → RESOLVED']],
        data: [g(0.94, 'NEAR', 'Ngày 23/12 · vi phạm EOD đã RESOLVED'), { kind: 'state', title: 'EOD violation', states: [['OPEN', 'done'], ['OPEN (refreshed)', 'done'], ['RESOLVED', 'cur']] }]
      }
    ]
  });
})();
