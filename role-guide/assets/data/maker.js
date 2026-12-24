window.GUIDE.roles.maker = {
  name: "Maker", vi: "Người nhập liệu và giao dịch",
  short: "Khai báo tổ chức, tài sản, danh mục; nhập phiếu mua bán; nhập hạn mức vay, cầm cố và giải ngân.",
  mission: "Bạn đưa dữ liệu vào hệ thống. Mọi thứ bắt đầu từ bạn: khai báo đúng, nhập đúng, tự kiểm tra bằng What-If, rồi gửi cho người khác duyệt.",
  can: ["Khai báo tổ chức, danh mục, tài sản ở Registry", "Nhập phiếu mua, bán, repo, reverse repo", "Gửi duyệt hoặc huỷ phiếu <b>của chính mình</b>",
    "Nhập hạn mức tín dụng, cầm cố, giải chấp, giải ngân", "Ghi nhận trả nợ vay (<a href=\"accountant.html#repay\">cách làm</a>)", "Nạp dữ liệu hàng loạt từ file"],
  cannot: ["Duyệt, từ chối, thanh toán hay đảo phiếu", "Ghi tiền ở Cash hoặc tạo khoản phải thu, phải trả", "Mở tài khoản tiền (việc của kế toán)", "Sửa phiếu đã gửi: phải huỷ rồi nhập lại"],
  daily: [
    ["Đầu ngày", "Xem <b>Maturities</b> từ hôm nay đến ngày làm việc kế tiếp: tài sản, khoản vay nào đến hạn, có gì quá hạn", "maturities"],
    ["Đầu ngày", "Báo kế toán những tài khoản cần tiền trong ngày", ""],
    ["Trước giao dịch", "Khai báo tổ chức và tài sản mới, nhắc checker duyệt", "asset"],
    ["Trong ngày", "Nhập phiếu, Simulate, gửi duyệt", "trade"],
    ["Trong ngày", "Xem <b>Blotter</b>: phiếu nào bị từ chối thì đọc lý do và nhập lại", "track"],
    ["Cuối ngày", "Không để phiếu nháp hoặc phiếu chờ duyệt sót lại ngoài ý muốn", "track"]
  ],
  tasks: [
    { id: "trade", group: "Giao dịch", title: "Nhập phiếu mua hoặc bán", when: "vừa thoả thuận xong một giao dịch và đã có xác nhận của đối tác.", words: "lệnh mua bán trái phiếu tiền gửi CD ticket",
      steps: [
        ["trade-quote.portfolio", "Chọn danh mục và loại phiếu", "Portfolio là danh mục kèm sổ, ví dụ “Treasury · FVTPL”. Type là <b>Buy</b> hoặc <b>Sell</b>. Chọn nhầm sổ thì cách định giá sẽ khác."],
        ["trade-quote.asset", "Chọn tài sản và đối tác", "Gõ vài chữ vào ô <b>Type to filter…</b> để lọc danh sách. Không thấy tài sản? Nó chưa được khai báo hoặc chưa được duyệt."],
        ["trade-quote.account", "Chọn tài khoản thanh toán", "Tiền sẽ ra hoặc vào tài khoản này khi thanh toán."],
        ["trade-quote.numbers", "Nhập ngày, số lượng, giá clean", "Giá là <em>số đồng cho một đơn vị</em>: 99,500, không phải 99.5. Ngày giao dịch không được ở tương lai và phải là ngày làm việc."],
        ["trade-quote.settlement", "Kiểm tra ngày thanh toán", "<b>Settlement date</b> tự lấy theo ngày giao dịch. Nếu hôm nay giao dịch mà hôm sau mới trả tiền, chọn ngày đó. Lãi dồn tích tính đến ngày thanh toán, nên phải chọn đúng thì <b>Net cash</b> mới khớp."],
        ["trade-quote.fees", "Thêm phí và thuế nếu có", "Bấm <b>Add a fee or tax</b>, mỗi khoản một dòng, và chọn tài khoản chịu khoản đó."],
        ["trade-quote.quote", "Đối chiếu bảng Quote", "Bảng tự hiện khi đủ thông tin. So <b>Net cash</b>, <b>Accrued interest</b> và <b>Yield</b> với xác nhận giao dịch của đối tác. Lệch thì dừng lại tìm nguyên nhân."],
        ["trade-quote.simulate", "Bấm Simulate", "Hệ thống tính thử. Chưa ghi gì vào sổ, thử bao nhiêu lần cũng được."],
        ["trade.whatif", "Đọc bảng What-If", "Xem vị thế, số dư tài khoản sau giao dịch và cảnh báo hạn mức. Cảnh báo vượt hạn mức không chặn việc gửi, nhưng <em>sẽ chặn ở bước duyệt</em>."],
        ["trade.submit", "Bấm Submit for approval", "Phiếu sang trạng thái chờ duyệt. Muốn hoàn thiện sau thì bấm <b>Save draft</b>."]
      ],
      tips: [["warn", "<b>Bán tài sản đang cầm cố</b>Chỉ bán được phần còn tự do. Phần cầm cố phải giải chấp trước."]],
      then: "Một checker duyệt, rồi kế toán hoặc checker thanh toán. Bạn theo dõi ở Blotter." },
    { id: "track", group: "Giao dịch", title: "Theo dõi, gửi hoặc huỷ phiếu", when: "muốn biết phiếu đã tới đâu, hoặc phát hiện nhập sai trước khi được duyệt.",
      steps: [
        ["blotter-maker.filters", "Mở Blotter và lọc", "Lọc theo danh mục, trạng thái, loại, ngày, hoặc gõ mã phiếu."],
        ["blotter-maker.table", "Đọc trạng thái", "Nháp → chờ duyệt → đã duyệt → đã thanh toán. Phiếu bị từ chối có kèm lý do của checker."],
        ["blotter-maker.submit", "Gửi một phiếu nháp", "Bấm <b>Submit</b> ở dòng của phiếu."],
        ["blotter-maker.cancel", "Huỷ phiếu nhập sai", "Bấm <b>Cancel</b> khi phiếu còn là nháp hoặc đang chờ duyệt, rồi nhập phiếu mới."]
      ],
      tips: [["warn", "<b>Phiếu đã được duyệt thì bạn không huỷ được nữa</b>Báo checker. Sau khi thanh toán, chỉ còn cách đảo phiếu."]] },
    { id: "repo", group: "Giao dịch", title: "Nhập repo hoặc reverse repo", when: "vay tiền có cầm cố trái phiếu (repo), hoặc cho vay tiền có nhận trái phiếu (reverse repo).",
      steps: [
        ["repo.type", "Chọn loại phiếu", "<b>Repo</b>: ta vay tiền, trái phiếu của ta bị cầm cố. <b>Reverse repo</b>: ta cho vay tiền."],
        ["repo.leg", "Mở mới hay đóng", "<b>Open a new repo</b> để mở. Tới ngày mua lại, tạo phiếu thứ hai với <b>Close an open repo</b> và chọn đúng chân mở."],
        ["repo.terms", "Nhập điều khoản", "Lãi suất theo % một năm, kỳ hạn theo số ngày, chiết khấu theo %. Khi đóng, mọi số lấy sẵn từ chân mở."]
      ],
      tips: [["", "<b>Các bước còn lại giống phiếu mua</b>Simulate, đọc What-If, gửi duyệt."], ["warn", "<b>Repo không đảo được</b>Kiểm tra thật kỹ trước khi gửi. Muốn kết thúc phải đóng repo."]] },
    { id: "entity", group: "Khai báo", title: "Khai báo tổ chức", when: "giao dịch với một tổ chức phát hành, ngân hàng hoặc đối tác chưa có trong Registry.", words: "ngân hàng chi nhánh đối tác tổ chức phát hành entity",
      steps: [
        ["entity.codes", "Nhập mã và ký hiệu", "Tìm trước trong danh sách để tránh khai trùng. <b>Symbol</b> dùng để ghép mã tài sản, ví dụ TD.<b>BID</b>.20271223. Hãy nhập đúng ngay từ đầu: khi tổ chức đã phát hành tài sản, cả mã và Symbol đều bị khóa."],
        ["entity.names", "Nhập tên pháp lý và tên ngắn", "Tên pháp lý ghi đúng như trên hợp đồng."],
        ["entity.type", "Chọn loại tổ chức", "Loại quyết định tổ chức được xếp vào ngành nào khi đo rủi ro."],
        ["entity.parent", "Chi nhánh: chọn công ty mẹ", "Nhờ đó rủi ro của các chi nhánh được cộng dồn về ngân hàng mẹ, và chi nhánh dùng xếp hạng của mẹ."],
        ["entity.roles", "Đánh dấu vai trò của tổ chức", "Phát hành, đối tác, bên cho vay, lưu ký… Có thể chọn nhiều."],
        ["entity.save", "Bấm Create entity", "<em>Có hiệu lực ngay, không qua duyệt.</em> Hãy đọc lại trước khi bấm."]
      ] },
    { id: "asset", group: "Khai báo", title: "Khai báo tài sản mới", when: "sắp giao dịch một trái phiếu, CD hoặc tiền gửi chưa có trong hệ thống.", words: "trái phiếu tiền gửi có kỳ hạn chứng chỉ công cụ coupon",
      steps: [
        ["asset.class", "Chọn loại tài sản và tổ chức phát hành", "Ví dụ TD BANK là tiền gửi có kỳ hạn, CD BANK là chứng chỉ tiền gửi."],
        ["asset.dates", "Nhập ngày phát hành và ngày đáo hạn", "Theo đúng hợp đồng, kể cả khi rơi vào cuối tuần. Mục Holiday roll lo việc dời ngày."],
        ["asset.code", "Kiểm tra mã, nhập số hợp đồng", "Mã nội bộ được tạo tự động. <b>Contract code</b> bắt buộc khi đã có một hợp đồng khác cùng tổ chức và cùng ngày đáo hạn."],
        ["asset.amounts", "Nhập mệnh giá một đơn vị", "Để trống Redemption nếu hoàn trả đúng mệnh giá."],
        ["asset.interest", "Nhập lãi suất và kỳ trả lãi", "Lãi suất gõ <em>6.80</em>, không gõ 0.068. <b>At maturity</b>: lãi trả cùng gốc. <b>Upfront</b>: lãi trả trước."],
        ["asset.daycount", "Chọn cách tính ngày", "Xem hợp đồng. Chọn sai thì lãi mỗi ngày sẽ lệch."],
        ["asset.pledge", "Cho phép cầm cố hay không", "Phải đánh dấu <b>Can be pledged as collateral</b> thì sau này mới cầm cố được."],
        ["asset.save", "Bấm Save and send for approval", "Tài sản chờ checker duyệt, chưa giao dịch được."]
      ],
      tips: [["warn", "<b>Sửa tài sản đã duyệt sẽ đưa nó về chờ duyệt lại</b>Trong lúc chờ, không nhập được phiếu mới cho tài sản đó."]],
      then: "Báo checker duyệt tài sản, rồi mới nhập phiếu." },
    { id: "portfolio", group: "Khai báo", title: "Mở danh mục mới", when: "công ty mở thêm danh mục hoặc thêm một sổ cho danh mục đang có.",
      steps: [
        ["portfolio.codes", "Nhập mã, tên và nhóm", "Thêm sổ cho danh mục đang có thì dùng đúng tên và nhóm của danh mục đó."],
        ["portfolio.book", "Chọn sổ kế toán", "HTM giữ đến đáo hạn; FVTPL và AFS theo giá trị hợp lý. Mỗi danh mục chỉ có một sổ cho mỗi loại."],
        ["portfolio.legal", "Chọn pháp nhân", "Dùng để loại trừ khoản vay nội bộ khi xem nhiều danh mục cùng lúc."],
        ["portfolio.save", "Bấm Create portfolio", "Bạn tự động có quyền với danh mục này; người khác thì chưa."],
        ["portfolio-edit.account", "Sau khi kế toán mở tài khoản: chọn tài khoản nhận mặc định", "Mở lại danh mục, chọn <b>Default receiving account</b>. <em>Thiếu bước này, lần chốt ngày có coupon hoặc đáo hạn sẽ thất bại.</em>"],
        ["portfolio-edit.save", "Bấm Save portfolio", "Danh mục sẵn sàng."]
      ],
      then: "Nhờ quản trị viên cấp quyền danh mục cho những người cần dùng." },
    { id: "import", group: "Khai báo", title: "Nạp dữ liệu từ file", when: "có nhiều tổ chức, tài sản hoặc giao dịch cần nhập cùng lúc.", words: "excel csv bulk import hàng loạt",
      steps: [
        ["imports.templates", "Tải file mẫu", "Đọc sheet <b>Notes</b> để biết cách điền từng cột. Lãi suất theo phần trăm, ngày dạng 2026-06-15."],
        ["imports.upload", "Chọn loại và tải file lên", "Nạp theo thứ tự: tổ chức → tài sản → giao dịch. Chỉ là chạy thử, chưa ghi gì."],
        ["import-batch.rows", "Đọc kết quả từng dòng", "Dòng bị từ chối có lý do bên cạnh. Sửa trong file rồi tải lên lại."],
        ["import-batch.commit", "Bấm Commit all rows", "Chỉ bấm được khi mọi dòng hợp lệ. Hoặc ghi tất cả, hoặc không ghi gì."],
        ["import-batch.discard", "Hoặc bỏ file", "Bấm <b>Discard</b> nếu tải nhầm."]
      ],
      then: "Tổ chức có hiệu lực ngay. Tài sản và giao dịch chờ checker duyệt." },
    { id: "facility", group: "Vay và cầm cố", title: "Khai báo hạn mức tín dụng", when: "ký hợp đồng hạn mức mới với ngân hàng.",
      steps: [
        ["facility.type", "Chọn loại và đặt mã", "Vay cầm cố, có bảo đảm, tín chấp hay thấu chi."],
        ["facility.lender", "Chọn bên cho vay và danh mục", "Tổ chức cho vay phải có trong Registry trước."],
        ["facility.terms", "Nhập hạn mức, lãi suất, LTV tối đa", "Lãi suất và LTV theo phần trăm."],
        ["facility.dates", "Nhập ngày hiệu lực và ngày hết hạn", "Theo hợp đồng."],
        ["facility.save", "Bấm Save for approval", "Dùng được sau khi checker duyệt. Mọi lần sửa sau này đều phải duyệt lại."]
      ] },
    { id: "pledge", group: "Vay và cầm cố", title: "Cầm cố tài sản", when: "ngân hàng yêu cầu tài sản bảo đảm trước khi giải ngân.",
      steps: [
        ["pledge.form", "Ở Facilities, tìm mục Pledge collateral", "Chọn hạn mức đã duyệt và tài sản đang nắm giữ."],
        ["pledge.qty", "Nhập số lượng và tỷ lệ chiết khấu", "Giá trị bảo đảm = số lượng × giá, trừ chiết khấu, <em>cố định tại lúc cầm cố</em>."],
        ["pledge.notes", "Ghi chú số giấy nhận nợ", "Ví dụ “secures KUNN-01/2026”. Hệ thống dựa vào ghi chú này để biết tài sản bảo đảm cho khoản vay nào."],
        ["pledge.go", "Bấm Pledge", "Có hiệu lực ngay. Phần đã cầm cố không bán được."]
      ],
      tips: [["warn", "<b>Để trống ghi chú</b>Khi đó tài sản được hiểu là bảo đảm cho mọi khoản vay của hạn mức, và phiếu đáo hạn của nó có thể bị chặn."]] },
    { id: "drawdown", group: "Vay và cầm cố", title: "Nhập khoản giải ngân", when: "đã ký giấy nhận nợ (GNN) với ngân hàng.", words: "vay tiền khế ước giấy nhận nợ",
      steps: [
        ["drawdown.line", "Ở Borrowing, chọn hạn mức và tài khoản nhận", "Mục <b>New drawdown</b>. Chỉ hiện hạn mức đã duyệt."],
        ["drawdown.note", "Nhập số và tên giấy nhận nợ", "Ghi đúng như trên chứng từ."],
        ["drawdown.dates", "Nhập ngày giải ngân và ngày đến hạn", "Kiểm tra kỹ cả tháng và năm trên lịch."],
        ["drawdown.money", "Nhập số tiền gốc và lãi suất", "Gốc đủ đồng, lãi suất theo phần trăm."],
        ["drawdown.go", "Bấm Save drawdown", "Checker duyệt thì tiền mới vào tài khoản."]
      ],
      tips: [["", "<b>Lãi trả trước</b>Vẫn giải ngân đủ gốc, rồi ghi phần lãi trả trước bằng Repay."]] },
    { id: "release", group: "Vay và cầm cố", title: "Giải chấp tài sản", when: "khoản vay đã trả, hoặc hạn mức còn dư tài sản bảo đảm.",
      steps: [
        ["pledge.pledged", "Ở Facilities, tìm bảng Collateral pledged", "Tìm đúng tài sản và hạn mức."],
        ["pledge.release", "Bấm Release", "Bị từ chối nếu phần còn lại không đủ bảo đảm cho dư nợ. Khi đó hãy trả nợ trước."]
      ],
      tips: [["ok", "<b>Tài sản đáo hạn thì không cần giải chấp bằng tay</b>Khi checker duyệt phiếu đáo hạn, hệ thống tự giải chấp nếu khoản vay đến hạn cùng lúc."]] },
    { id: "maturities", group: "Theo dõi", title: "Xem các khoản sắp đến hạn", when: "mỗi sáng, và khi lập kế hoạch tiền.",
      steps: [
        ["maturities.range", "Chọn khoảng ngày", "Mặc định từ hôm nay đến ngày làm việc kế tiếp. Có sẵn nút 7, 30, 90 ngày."],
        ["maturities.period", "Đọc lại khoảng ngày đang hiển thị", "Dòng <b>Showing … to …</b>. Lỗi hay gặp là chọn đúng ngày nhưng nhầm tháng."],
        ["maturities.overdue", "Xử lý mục Overdue trước", "Luôn hiện, dù chọn khoảng ngày nào, và không cộng vào tổng."],
        ["maturities.loans", "Xem khoản vay đến hạn", "<b>Other cash needed</b> nghĩa là tài sản bảo đảm không về kịp; cần nguồn tiền khác."],
        ["maturities.payables", "Xem khoản phải trả", "Báo kế toán nếu số tiền hoặc ngày đã thay đổi."]
      ] }
  ],
  notes: [
    ["danger", "Lãi suất gõ theo phần trăm", "6.80 là 6,80%. Gõ 0.068 là sai 100 lần, và hệ thống không biết đó là lỗi."],
    ["danger", "Giá là đồng trên một đơn vị", "99,500 chứ không phải 99.5."],
    ["warn", "Đối chiếu Quote và Simulate trước khi gửi", "So Net cash với xác nhận của đối tác, rồi xem What-If. Đây là cơ hội bắt lỗi tốt nhất của bạn."],
    ["warn", "Tổ chức không qua duyệt", "Lưu là có hiệu lực. Khai trùng một ngân hàng hai lần sẽ làm rủi ro bị tách đôi."],
    ["warn", "Đừng nhập lùi ngày vào ngày đã chốt", "Hệ thống cho lùi ngày giao dịch, nhưng nếu ngày đó đã chốt thì kho lưu trữ sẽ lệch. Hỏi quản trị viên trước."],
    ["", "Ghi số GNN khi cầm cố", "Tài sản có ghi chú rõ ràng sẽ đáo hạn và trả nợ trơn tru hơn."],
    ["", "Phiếu bị từ chối không dùng lại được", "Đọc lý do, rồi nhập phiếu mới."]
  ],
  quiz: [
    { q: "Hợp đồng ghi lãi suất 7,2 %/năm. Bạn gõ gì?", o: ["0.072", "7.20", "7,2"], a: 1, why: "Mọi ô lãi suất trên màn hình nhận phần trăm, dùng dấu chấm." },
    { q: "What-If báo phiếu vượt hạn mức CD. Bạn vẫn bấm Submit được không?", o: ["Không, bị chặn ngay", "Được, nhưng sẽ bị chặn khi duyệt", "Được, và duyệt bình thường"], a: 1, why: "Cảnh báo không chặn việc gửi. Checker không duyệt được cho tới khi quản lý rủi ro Override hoặc bạn giảm số lượng." },
    { q: "Phiếu đang chờ duyệt, bạn phát hiện sai số lượng. Làm gì?", o: ["Nhờ checker sửa giúp", "Huỷ phiếu, nhập phiếu mới", "Nhập thêm một phiếu bù"], a: 1, why: "Không ai sửa được phiếu đã gửi. Bạn huỷ phiếu của mình rồi nhập lại." },
    { q: "Vừa khai báo tài sản xong nhưng không thấy trong Trade Entry. Vì sao?", o: ["Tài sản chưa được duyệt", "Phải đăng nhập lại", "Phải chờ chốt ngày"], a: 0, why: "Chỉ tài sản đã được checker duyệt mới giao dịch được." }
  ]
};
