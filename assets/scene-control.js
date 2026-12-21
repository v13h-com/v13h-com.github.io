/* Chapter 03 — Control: approvals under four-eyes, settlement, settlement
   failure and re-settle, reversal by contra ticket, audit. */
(function () {
  function life(cur, extra) {
    var order = ['MAKER_PENDING', 'CHECKER_APPROVED', 'SETTLED'];
    var idx = order.indexOf(cur);
    var states = order.map(function (s, i) { return [s, i < idx ? 'done' : i === idx ? 'cur' : '']; });
    return { kind: 'state', title: 'Ticket #1042 · lifecycle', states: states.concat(extra || []) };
  }
  HUD.boot({
    page: 'control.html', code: '03', en: 'Approvals · Settlement · Blotter',
    title: 'Kiểm soát hai người',
    subtitle: 'Maker-checker ở mọi bước có hệ quả: duyệt làm đổi vị thế, thanh toán làm tiền chuyển động, đảo phiếu bằng phiếu đối ứng. Không ai duyệt, thanh toán hay đảo phiếu do chính mình nhập.',
    next: { href: 'limits.html', label: 'Hạn mức' },
    outro: 'Phiếu #1042 đã đi trọn vòng: duyệt → thanh toán thất bại → nạp tiền → thanh toán lại → đảo bằng phiếu đối ứng. Mọi bước để lại dấu vết append-only; không bản ghi nào bị sửa hay xoá.',
    dur: 8500,
    modules: [
      { id: 'pending', label: 'Approvals · Pending tickets', route: '/approvals', init: 'READY' },
      { id: 'gate', label: 'Approval re-validation', route: 'price · qty · cash · limits' },
      { id: 'positions', label: 'Positions', route: '/positions' },
      { id: 'awaiting', label: 'Approvals · Awaiting settlement', route: '/approvals' },
      { id: 'cashledger', label: 'Cash ledger', route: '/cash/{account_id}' },
      { id: 'funding', label: 'Cash · Capital in', route: '/cash' },
      { id: 'blotter', label: 'Blotter · Reverse', route: '/blotter' },
      { id: 'contra', label: 'Contra ticket', route: 'MAKER_PENDING' },
      { id: 'audit', label: 'Audit log', route: 'append-only' }
    ],
    steps: [
      {
        title: 'Checker mở hàng chờ duyệt', screen: 'Approvals', route: '/approvals',
        actor: 'checker', at: '14:10', phase: 'Duyệt',
        desc: 'Approvals có ba phần: <b>phiếu chờ duyệt</b> (checker; quản lý rủi ro xem để biết vi phạm), <b>phiếu đã duyệt chờ thanh toán</b> (checker và kế toán), <b>tài sản chờ duyệt</b> (checker). Nút nào không được dùng thì không hiện; dòng đó ghi <i>view only</i>, hoặc <i>Your ticket</i> nếu chính bạn nhập.',
        why: 'Ẩn nút chưa đủ: gọi thẳng API cũng bị từ chối 403 nếu người gọi là maker của phiếu.',
        guard: 'Four-eyes: maker.a ≠ checker.b ✔',
        mods: { pending: 'ACTIVE', gate: 'READY' },
        nodes: ['checker', 'approvals', 'risk'],
        term: ['cmd|GET /approvals', 'info|pending tickets: #1042 BUY (maker.a) · repo leg (maker.a)', 'info|#1042 carries a PRE_TRADE warning: VCB 87%', 'dim|maker.a sees "Your ticket" — no buttons'],
        log: [['info', 'checker', 'Mở <b>Approvals</b>: 2 phiếu chờ'], ['info', 'risk', 'Quản lý rủi ro xem cảnh báo #1042 (view only)']],
        data: [life('MAKER_PENDING', [['REJECTED', 'off'], ['CANCELLED', 'off']]), { kind: 'fields', title: 'Ticket #1042', fresh: true, rows: [['Type', 'BUY'], ['Asset', 'CD.VCB.20270601'], ['Net amount', '5,197,115,660'], ['Maker', 'maker.a'], ['Limit', 'VCB 87% · Near', 'warn']] }]
      },
      {
        title: 'Approve: mọi kiểm tra chạy lại ngay lúc duyệt', screen: 'Approvals → Approve', route: 'POST /api/v1/transactions/{id}/approve',
        actor: 'checker', at: '14:12', phase: 'Duyệt',
        desc: 'Số dư và mức rủi ro có thể đã đổi từ lúc nhập, nên khi duyệt hệ thống chạy lại <b>giá, số lượng tự do, mức sàn tiền và mọi hạn mức</b>. Hạn mức VCB ở 87%: chưa vượt ngưỡng nên chỉ cảnh báo. <b>Reject</b> thì bắt buộc nhập lý do, lưu cùng phiếu.',
        why: 'Một hạn mức chỉ chặn khi phiếu làm nó vượt ngưỡng VÀ làm tăng mức sử dụng (xem chương Hạn mức).',
        guard: 'approve: actor ≠ ticket maker ✔',
        mods: { gate: 'ACTIVE' },
        nodes: ['checker', 'approvals', 'gate', 'risklimits'], focus: 'gate',
        term: [
          'cmd|POST /api/v1/transactions/1042/approve',
          'info|re-quote ✓ · free quantity ✓ · cash floor (pro-forma) ✓',
          'warn|VCB SINGLE_ISSUER 87% < 100% → warning only, not blocked',
          'ok|gate passed'
        ],
        log: [['ok', 'checker', 'Kiểm tra lại #1042: đạt'], ['warn', 'system', 'VCB 87% — chỉ cảnh báo']],
        data: { kind: 'checks', title: 'Approval gate', items: [['Giá máy chủ khớp', 'ok'], ['Số lượng tự do đủ', 'ok'], ['Tài khoản không xuống dưới mức sàn', 'ok'], ['Hạn mức VCB 87% — Near (không chặn)', 'warn'], ['Người duyệt ≠ người lập', 'ok']] }
      },
      {
        title: 'Duyệt xong: vị thế đổi, tiền chưa đổi', screen: 'Positions', route: '/positions',
        actor: 'checker', at: '14:12', phase: 'Duyệt',
        desc: 'Duyệt là lúc <b>vị thế, giá vốn bình quân (WAC) và lãi/lỗ đã thực hiện</b> thay đổi. Vị thế được ghi theo <b>thứ tự duyệt</b>, không theo ngày giao dịch — kể cả khi phiếu lùi ngày. Tiền chỉ chuyển khi thanh toán.',
        why: 'Một hàm ghi duy nhất cho mỗi hiệu ứng sổ, có dấu chống ghi trùng trong cùng giao dịch DB.',
        mods: { gate: 'DONE', positions: 'ACTIVE', awaiting: 'READY', pending: 'DONE' },
        nodes: ['checker', 'approvals', 'posledger', 'positions'], focus: 'posledger',
        term: ['ok|status → CHECKER_APPROVED', 'info|holdings applied in approval order (ledger_applied_at)', 'info|CD.VCB.20270601: 10,000 → 60,000 · clean WAC 100,120 → 100,145', 'dim|cash: unchanged until settlement'],
        log: [['ok', 'checker', 'Duyệt <b>#1042</b>'], ['info', 'system', 'Positions: CD.VCB.20270601 → 60,000']],
        data: [life('CHECKER_APPROVED'), { kind: 'kpis', title: 'Positions · Treasury · FVTPL', items: [['Quantity', '60,000', '+50,000', 'ok'], ['Clean WAC', '100,145', '100,120 → 100,145', 'ok'], ['AUM', '817.6 bn', '+5.2 bn', 'ok'], ['CURRENT', '50.00 bn', 'chưa thanh toán', 'warn']] }]
      },
      {
        title: 'Settle — tài khoản không đủ tiền', screen: 'Approvals → Awaiting settlement → Settle', route: 'POST /api/v1/transactions/{id}/settle',
        actor: 'accountant', at: '15:00', phase: 'Thanh toán',
        desc: 'Kế toán bấm <b>Settle</b>. Trước đó trong ngày CURRENT đã chi cho phiếu khác, chỉ còn 4.00 bn — không đủ 5.20 bn. Kiểm tra mức sàn thất bại: <b>không có gì được hạch toán</b>, phiếu sang <b>SETTLEMENT_FAILED</b> kèm lý do. Vị thế vẫn giữ nguyên.',
        why: '<i>Mark failed</i> dùng khi tạm dừng vì lý do bên ngoài (lỗi ngân hàng, lưu ký), cũng phải kèm lý do.',
        guardLevel: 'err', guard: 'Cash floor: CURRENT 4.00 bn − 5.20 bn < 0 ✖',
        mods: { positions: 'DONE', awaiting: 'ALERT', cashledger: 'ALERT' },
        nodes: ['accountant', 'approvals', 'cashledger'], focus: 'cashledger',
        term: [
          'cmd|POST /api/v1/transactions/1042/settle',
          'info|planned: FEE_TRADING OUT 519,660 → CURRENT IN 519,660; CURRENT OUT 5,197,115,660',
          'err|CURRENT would fall below its floor (0): balance 4,000,000,000',
          'warn|status → SETTLEMENT_FAILED · no movement written'
        ],
        log: [['err', 'accountant', 'Thanh toán #1042 thất bại: CURRENT thiếu tiền'], ['warn', 'system', '#1042 → SETTLEMENT_FAILED']],
        data: [life('CHECKER_APPROVED', [['SETTLEMENT_FAILED', 'err']]), { kind: 'bars', title: 'CURRENT vs cần chi', items: [['Số dư CURRENT', 0.77, '4.00 bn', 'err'], ['Cần cho #1042 (gross)', 1, '5.20 bn', 'warn']] }]
      },
      {
        title: 'Kế toán nạp tiền vào tài khoản', screen: 'Cash → Capital in', route: 'POST /cash/capital',
        actor: 'accountant', at: '15:10', phase: 'Thanh toán',
        desc: 'Ở <b>Cash</b>, kế toán nạp thêm tiền (Capital in, hoặc Transfer giữa hai tài khoản cùng danh mục). Chuyển tiền <b>giữa hai danh mục</b> thì cần người thứ hai duyệt (xem chương Tiền &amp; tài trợ).',
        why: 'Số dư chỉ thay đổi qua bút toán; mỗi bút toán lưu balance_after.',
        mods: { funding: 'ACTIVE', cashledger: 'READY' },
        nodes: ['accountant', 'cash', 'cashledger'],
        term: ['cmd|POST /cash/capital  direction=IN  account=CURRENT  amount=2,000,000,000', 'ok|CAPITAL_IN posted · balance_after 6,000,000,000'],
        log: [['ok', 'accountant', 'Capital in <b>2.0 bn</b> → CURRENT']],
        data: { kind: 'bars', title: 'CURRENT vs cần chi', items: [['Số dư CURRENT', 1, '6.00 bn', 'ok'], ['Cần cho #1042 (gross)', 0.87, '5.20 bn', 'ok']] }
      },
      {
        title: 'Settle lại — tiền chuyển động', screen: 'Approvals → Settle', route: 'POST /api/v1/transactions/{id}/settle',
        actor: 'accountant', at: '15:12', phase: 'Thanh toán',
        desc: 'Từng khoản phí chuyển <b>từ tài khoản phí sang tài khoản thanh toán</b> trước (cặp bút toán chung mã <code>FEE-…</code>), rồi tới số tiền ròng (TRADE_SETTLEMENT). Kết quả: CURRENT giảm đúng bằng <b>giá trị gộp</b>, FEE_TRADING giảm đúng bằng khoản phí.',
        why: 'Thanh toán được làm bởi checker hoặc kế toán — nhưng không phải maker của phiếu.',
        guard: 'settle: actor acc.c ≠ maker.a ✔',
        mods: { funding: 'DONE', awaiting: 'DONE', cashledger: 'ACTIVE' },
        nodes: ['accountant', 'approvals', 'cashledger', 'audit'], focus: 'cashledger',
        term: [
          'cmd|POST /api/v1/transactions/1042/settle',
          'ok|FEE_TRADING  OUT FEE          519,660   group FEE-1042-1',
          'ok|CURRENT      IN  TRANSFER_IN  519,660   group FEE-1042-1',
          'ok|CURRENT      OUT TRADE_SETTLEMENT 5,197,115,660',
          'info|CURRENT 6,000,000,000 → 803,404,000 (moved by gross 5,196,596,000)',
          'ok|status → SETTLED'
        ],
        log: [['ok', 'accountant', 'Thanh toán <b>#1042</b>: 3 bút toán'], ['ok', 'system', '#1042 → SETTLED']],
        data: [life('SETTLED', [['SETTLEMENT_FAILED', 'done']]), { kind: 'fields', title: 'Cash ledger', fresh: true, rows: [['FEE_TRADING · FEE', '−519,660'], ['CURRENT · TRANSFER_IN', '+519,660'], ['CURRENT · TRADE_SETTLEMENT', '−5,197,115,660'], ['CURRENT balance_after', '803,404,000', 'ok']] }]
      },
      {
        title: 'Phát hiện sai: Reverse trên Blotter', screen: 'Blotter → Reverse', route: 'POST /api/v1/transactions/{id}/reverse',
        actor: 'checker', at: '16:00', phase: 'Sửa sai',
        desc: 'Phiếu đã thanh toán <b>không bao giờ bị sửa</b>. Trên <b>Blotter</b>, checker bấm <b>Reverse</b>, nhập lý do và xác nhận: phiếu gốc chuyển <b>REVERSED</b>, một <b>phiếu đối ứng</b> (chiều ngược lại, cùng số lượng, giá, tài khoản phí) được tạo ở MAKER_PENDING. Hai phiếu liên kết nhau ("reversed by" / "contra of").',
        why: 'Chỉ đảo được phiếu đã thanh toán và không phải chân repo — repo thì đóng repo.',
        guard: 'reverse: actor checker.b ≠ maker.a ✔',
        mods: { blotter: 'ACTIVE', contra: 'READY', cashledger: 'DONE' },
        nodes: ['checker', 'blotter', 'audit'], focus: 'blotter',
        term: ['cmd|POST /api/v1/transactions/1042/reverse  reason="Sai đối tác"', 'ok|#1042 → REVERSED', 'ok|contra #1043 (SELL 50,000, same price & fee accounts) → MAKER_PENDING', 'dim|links: #1042 reversed by #1043 · #1043 contra of #1042'],
        log: [['warn', 'checker', 'Đảo phiếu <b>#1042</b>: "Sai đối tác"'], ['info', 'system', 'Tạo phiếu đối ứng <b>#1043</b>']],
        data: [life('SETTLED', [['REVERSED', 'cur']]), { kind: 'fields', title: 'Contra #1043', fresh: true, rows: [['Type', 'SELL (contra)'], ['Quantity', '50,000'], ['Contra of', '#1042'], ['Status', 'MAKER_PENDING', 'warn']] }]
      },
      {
        title: 'Người khác duyệt và thanh toán phiếu đối ứng', screen: 'Approvals → Approve / Settle', route: '/approvals',
        actor: 'checker', at: '16:20', phase: 'Sửa sai',
        desc: 'Một người <b>khác người đảo phiếu</b> duyệt và thanh toán phiếu đối ứng. Khi thanh toán, tiền được <b>hoàn lại chính xác</b>, kể cả phí và thuế về đúng tài khoản. Sau đó maker nhập lại phiếu đúng.',
        why: 'Lãi/lỗ đã thực hiện của phiếu đối ứng không gồm phí — sổ trở về đúng như chưa từng có phiếu sai.',
        guard: 'approve contra: checker.d ≠ checker.b (người đảo) ✔',
        mods: { blotter: 'DONE', contra: 'ACTIVE' },
        nodes: ['checker', 'approvals', 'posledger', 'cashledger'],
        term: ['cmd|POST /api/v1/transactions/1043/approve', 'ok|holdings 60,000 → 10,000', 'cmd|POST /api/v1/transactions/1043/settle', 'ok|CURRENT +5,197,115,660 · FEE_TRADING +519,660 (exact mirror)', 'ok|#1043 → SETTLED'],
        log: [['ok', 'checker', 'Duyệt + thanh toán <b>#1043</b>'], ['ok', 'system', 'Tiền và phí hoàn lại chính xác']],
        data: { kind: 'state', title: 'Contra #1043', states: [['MAKER_PENDING', 'done'], ['CHECKER_APPROVED', 'done'], ['SETTLED', 'cur']] }
      },
      {
        title: 'Dấu vết kiểm toán không thể xoá', screen: 'Audit log · Blotter', route: '/blotter',
        actor: 'exco', at: '16:30', phase: 'Kiểm toán',
        desc: 'Bút toán tiền, dòng lãi dồn tích và nhật ký kiểm toán là bảng <b>append-only</b> — được bảo vệ bằng trigger trong cơ sở dữ liệu. Mọi điều chỉnh là bút toán đối ứng. Blotter cho thấy toàn bộ lịch sử phiếu, người lập, người duyệt và liên kết đảo.',
        why: 'Nhật ký kiểm toán lưu 10 năm; ứng dụng không bao giờ cắt bớt.',
        mods: { contra: 'DONE', audit: 'ACTIVE' },
        nodes: ['exco', 'blotter', 'audit', 'cashledger'], focus: 'audit',
        term: ['cmd|GET /blotter?asset=CD.VCB.20270601', 'info|#1042 BUY  REVERSED   maker.a / checker.b', 'info|#1043 SELL SETTLED   contra of #1042', 'dim|UPDATE cash_movements … → blocked by trigger (append-only)'],
        log: [['info', 'exco', 'Xem Blotter: chuỗi #1042 ↔ #1043'], ['ok', 'system', 'Audit trail đầy đủ']],
        data: { kind: 'checks', title: 'Bảng chỉ ghi thêm', items: [['cash_movements', 'ok'], ['interest_accruals', 'ok'], ['audit_log', 'ok'], ['Sửa / xoá → trigger chặn', 'err']] }
      }
    ]
  });
})();
