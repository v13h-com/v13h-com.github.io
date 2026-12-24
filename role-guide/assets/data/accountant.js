window.GUIDE.roles.accountant = {
  name: "Accountant", vi: "Kế toán",
  short: "Mở tài khoản, ghi vốn, thu, chi, chuyển tiền; quản lý phải thu, phải trả; thanh toán phiếu; trả nợ vay.",
  mission: "Bạn giữ cho số tiền trên hệ thống khớp với ngân hàng. Chỉ bạn được ghi sổ tiền và sổ phải thu, phải trả; quản trị viên cũng không làm thay được.",
  can: ["Mở và sửa tài khoản tiền", "Ghi vốn, thu, chi, chuyển tiền trong cùng danh mục", "Đề nghị chuyển tiền giữa hai danh mục; duyệt đề nghị của kế toán khác", "Tạo, sửa, thu, chi, đóng khoản phải thu và phải trả", "Thanh toán phiếu đã duyệt", "Ghi trả nợ vay", "Khai báo tổ chức"],
  cannot: ["Duyệt phiếu giao dịch hay giải ngân", "Xem Positions", "Sửa hoặc xoá bút toán đã ghi", "Gõ thẳng số dư tài khoản"],
  daily: [
    ["Đầu ngày", "Đối chiếu số dư ở <b>Cash</b> với sao kê ngân hàng", "statement"],
    ["Đầu ngày", "Xem <b>Maturities</b>: hôm nay cần bao nhiêu tiền, ở tài khoản nào", "maturities"],
    ["Đầu ngày", "Nạp tiền cho tài khoản thanh toán và tài khoản phí", "capital"],
    ["Trong ngày", "Cập nhật khoản phải trả luân chuyển: số tiền mới nhất, đến hạn ngày làm việc kế tiếp", "rolling"],
    ["Trong ngày", "Thanh toán phiếu đã duyệt khi tiền đã chuyển", "settle"],
    ["Trong ngày", "Ghi trả nợ vay đến hạn", "repay"],
    ["Cuối ngày", "Mọi khoản tiền ngân hàng của hôm nay đã được ghi trước 23:59", "receipt"]
  ],
  tasks: [
    { id: "capital", group: "Tiền", title: "Ghi vốn vào hoặc ra", when: "chủ sở hữu góp vốn, rút vốn, hoặc khi nhập số dư đầu kỳ.", words: "nạp tiền tài khoản capital",
      steps: [
        ["cash.capital", "Mở Cash, tìm mục Capital in or out", "Chọn <b>Capital in</b> hoặc <b>Capital out</b> và tài khoản."],
        ["cash.capital", "Nhập số tiền, ngày giá trị, mô tả", "Ngày giá trị là ngày tiền thực sự vào ngân hàng. Để trống là hôm nay."],
        ["cash.capgo", "Bấm Post capital movement", "Ghi sổ ngay, không qua duyệt."]
      ],
      tips: [["warn", "<b>Chỉ dùng cho vốn</b>Lãi, phí, coupon phải ghi ở Receipt, payment or transfer. Ghi nhầm vào vốn thì lợi suất của danh mục sẽ sai."]] },
    { id: "receipt", group: "Tiền", title: "Ghi thu, chi, chuyển tiền trong danh mục", when: "có tiền vào hoặc ra mà không gắn với phiếu giao dịch nào.", words: "phí ngân hàng lãi tài khoản nạp tài khoản phí",
      steps: [
        ["cash.kind", "Chọn Kind", "<b>Receipt</b> tiền vào, <b>Payment</b> tiền ra, <b>Transfer</b> giữa hai tài khoản của cùng danh mục."],
        ["cash.category", "Chọn What for", "Lựa chọn này quyết định khoản tiền được ghi vào đâu. Chọn Other thì phải có mô tả."],
        ["cash.money", "Nhập danh mục, tài khoản, số tiền, ngày", "Ngày giá trị không được ở tương lai."],
        ["cash.moneygo", "Bấm Post", "Ghi sổ ngay."]
      ],
      tips: [["danger", "<b>Đừng ghi hai lần</b>Coupon và lãi của tài sản đang nắm giữ được lần chốt ngày ghi tự động. Tiền của phiếu được ghi khi Settle. Tiền vay được ghi khi checker duyệt giải ngân."],
        ["", "<b>Ghi nhầm?</b>Ghi một giao dịch ngược chiều. Không sửa được bút toán cũ."]] },
    { id: "transfer", group: "Tiền", title: "Chuyển tiền sang danh mục khác", when: "ví dụ chuyển từ Treasury sang Cassa.",
      steps: [
        ["cash.transfer", "Tìm mục Transfer between portfolios", "Chọn tài khoản đi, tài khoản đến, số tiền, ngày giá trị."],
        ["cash.transfergo", "Bấm Send for approval", "Chưa có tiền nào chạy."],
        ["cash.transfers", "Theo dõi ở bảng cuối trang", "Checker hoặc một kế toán khác duyệt. Bạn không tự duyệt được."]
      ] },
    { id: "statement", group: "Tiền", title: "Đối chiếu số dư với ngân hàng", when: "mỗi sáng, và khi nghi ngờ lệch số.",
      steps: [
        ["cash.accounts", "Xem cột Balance", "Số dư là tổng mọi giao dịch của tài khoản, không ai gõ vào được."],
        ["cash.accounts", "Bấm mã tài khoản để mở sao kê", "Từng giao dịch, kèm số dư sau mỗi lần. So với sao kê ngân hàng từ dưới lên để tìm dòng lệch đầu tiên."]
      ],
      tips: [["", "<b>Lowest allowed</b>Số dư thấp nhất được phép. Bút toán làm tài khoản xuống dưới mức này bị từ chối."]] },
    { id: "cash-account", group: "Tiền", title: "Mở tài khoản tiền", when: "công ty mở thêm tài khoản ngân hàng.",
      steps: [
        ["cash-account.owner", "Registry → Cash accounts → New cash account", "Chọn danh mục và ngân hàng."],
        ["cash-account.codes", "Đặt mã, nhập số tài khoản", "<em>Mã tài khoản không bao giờ đổi về sau.</em> Đặt cho rõ, ví dụ TRE-BIDV-CUR."],
        ["cash-account.type", "Chọn loại", "Thanh toán, phí, hay thấu chi. Với thấu chi, nhập hạn mức được âm."],
        ["cash-account.save", "Bấm Open account", "Số dư bắt đầu từ 0. Ghi số dư đầu bằng Capital in."]
      ],
      tips: [["warn", "<b>Một tài khoản ngân hàng thật = một tài khoản trên hệ thống</b>Các sổ HTM, FVTPL của cùng danh mục dùng chung tài khoản. Đừng mở riêng cho từng sổ."]] },
    { id: "settle", group: "Thanh toán", title: "Thanh toán phiếu đã duyệt", when: "ngân hàng xác nhận tiền đã chuyển.", words: "settle",
      steps: [
        ["settle.settling", "Approvals, mục Approved, waiting for settlement", "Đối chiếu Net và ngày Settlement với chứng từ ngân hàng. Phiếu ghi <b>Settles on …</b> là chưa đến ngày, chưa bấm được."],
        ["settle.settle", "Bấm Settle", "Phí chuyển từ tài khoản phí, rồi số tiền ròng ra hoặc vào tài khoản thanh toán."],
        ["settle.failed", "Ngân hàng báo lỗi: Mark failed", "Ghi lý do. Xử lý xong thì Settle lại."]
      ],
      tips: [["warn", "<b>Settlement failed vì thiếu tiền</b>Xem lý do để biết tài khoản nào thiếu; <em>tài khoản phí rỗng cũng làm hỏng cả phiếu</em>. Nạp tiền rồi Settle lại."]] },
    { id: "repay", group: "Thanh toán", title: "Ghi trả nợ vay", when: "ngân hàng đã thu nợ gốc, lãi.", words: "trả gốc lãi khoản vay GNN repay",
      steps: [
        ["repay.repaylink", "Ở Borrowing, bấm Repay tại khoản vay", "Hoặc chọn khoản vay trong mục Repay."],
        ["repay.pick", "Chọn ngày ngân hàng thu nợ", "Dùng ngày ngân hàng <em>thực sự thu</em>, không phải ngày bạn nhập liệu."],
        ["repay.work", "Bấm Work out amounts", "Hệ thống tính gốc còn nợ và lãi tới ngày đó, trừ lãi đã trả."],
        ["repay.amounts", "Đối chiếu với giấy báo ngân hàng", "Lệch thì sửa theo giấy báo. Phạt chậm trả, nếu có, nhập ở ô riêng."],
        ["repay.go", "Bấm Repay", "<em>Ghi sổ ngay, không qua duyệt.</em> Đọc lại trước khi bấm. Trả hết gốc thì khoản vay đóng."]
      ],
      tips: [["warn", "<b>Khoản vay có tiền gửi cầm cố đáo hạn cùng ngày</b>Phiếu đáo hạn phải được duyệt và Settle trước, tài khoản mới đủ tiền."],
        ["warn", "<b>Ngày trả nợ rơi vào ngày đã chốt</b>Bình thường khi trả nợ bằng tiền đáo hạn: vẫn chọn đúng ngày ngân hàng thu. Báo cáo Cash ledger xếp bút toán này vào bảng <b>Booked after the close</b>; đối chiếu với ngân hàng bằng tổng gộp cả hai bảng."]] },
    { id: "raise", group: "Phải thu, phải trả", title: "Tạo khoản phải thu hoặc phải trả", when: "có tiền nợ nhưng chưa chuyển.", words: "công nợ receivable payable",
      steps: [
        ["receivables.what", "Ở mục Raise an item, chọn chiều, nội dung, danh mục", "<b>Receivable</b>: người khác nợ ta. <b>Payable</b>: ta nợ người khác. Chiều không đổi được về sau."],
        ["receivables.amount", "Nhập số tiền, ngày phát sinh, ngày đến hạn", "Ngày đến hạn quyết định khoản này nằm ở đâu trên Maturities và Liquidity."],
        ["receivables.go", "Bấm Raise item", "Tiền chưa chuyển động. Khoản nợ có mã AR-… hoặc AP-…"]
      ],
      tips: [["warn", "<b>Đừng tạo phải thu cho lãi của tài sản đang nắm giữ</b>Lãi đó đã có trong lãi dồn tích. Tạo thêm là tính hai lần trên Liquidity."]] },
    { id: "rolling", group: "Phải thu, phải trả", title: "Cập nhật khoản phải trả hằng ngày", when: "khoản nợ luân chuyển, số tiền đổi mỗi ngày (như thanh toán môi giới).",
      steps: [
        ["receivables.row", "Mở đúng khoản đang có", "Bấm mã AP-… trong bảng Items. Không tạo khoản mới."],
        ["payable.amount", "Sửa Amount", "Nhập số tiền mới nhất theo thông báo của môi giới."],
        ["payable.due", "Sửa Due date", "Ngày làm việc kế tiếp. Bỏ qua cuối tuần và ngày lễ. <em>Giữ nguyên Issue date.</em>"],
        ["payable.save", "Bấm Save", "Kiểm tra lại trên Maturities."]
      ],
      tips: [["warn", "<b>Đã trả một phần thì không sửa được nữa</b>Khi có tiền chuyển động, khoản nợ khoá lại. Tất toán hoặc đóng khoản cũ rồi tạo khoản mới."]] },
    { id: "pay", group: "Phải thu, phải trả", title: "Thu, chi, hoặc đóng khoản nợ", when: "tiền đã chuyển, hoặc khoản nợ không còn đúng.",
      steps: [
        ["receivables.items", "Mở khoản nợ từ bảng Items", "Bảng Ageing phía trên cho biết khoản nào quá hạn lâu."],
        ["payable.pay", "Chọn tài khoản, số tiền, ngày", "Trả từng phần được, không vượt số còn nợ."],
        ["payable.paygo", "Bấm Post payment (hoặc Post receipt)", "Ghi sổ ngay."],
        ["payable.close", "Không thu chi nữa: Close item", "<b>Cancel</b> khi khoản này lẽ ra không có. <b>Write off</b> khi phần còn lại sẽ không được trả. Cả hai cần lý do."]
      ],
      tips: [["", "<b>Ghi thu chi nhầm</b>Mở khoản nợ, bấm <b>Reverse</b> ở dòng đó và ghi lý do. Khoản nợ mở lại."], ["danger", "<b>Đừng ghi thêm ở Cash</b>Thu chi tại đây đã ghi tiền rồi."]] },
    { id: "maturities", group: "Theo dõi", title: "Lập kế hoạch tiền trong ngày", when: "mỗi sáng.",
      steps: [
        ["maturities.range", "Mở Maturities", "Mặc định từ hôm nay đến ngày làm việc kế tiếp."],
        ["maturities.tiles", "Đọc các thẻ tổng", "Tiền vào, tiền ra, và khoản vay cần nguồn tiền khác."],
        ["maturities.overdue", "Xử lý mục Overdue", "Ghi thu chi, hoặc sửa ngày đến hạn nếu đã thay đổi."],
        ["maturities.pending", "Xem phiếu đã duyệt chờ thanh toán", "Có tổng riêng, không nằm trong các thẻ phía trên."]
      ] }
  ],
  notes: [
    ["danger", "Nhiều bút toán của bạn không qua người thứ hai", "Vốn, thu, chi, trả nợ và công nợ ghi sổ ngay khi bấm. Đọc lại số tiền và tài khoản trước khi bấm."],
    ["danger", "Tránh ghi hai lần", "Coupon do chốt ngày ghi, tiền phiếu do Settle ghi, tiền vay do duyệt giải ngân ghi."],
    ["warn", "Giữ tiền trong tài khoản phí", "Tài khoản phí hết tiền thì cả phiếu không thanh toán được."],
    ["warn", "Ngày giá trị là ngày của ngân hàng", "Ghi trong ngày. Ghi lùi vào ngày đã chốt sẽ làm lần kiểm tra ngày đó báo lệch."],
    ["warn", "Phân biệt Capital với Receipt", "Vốn không được tính là lãi. Lãi ghi vào vốn thì lợi suất bị thấp đi."],
    ["", "Cash by book có thể âm", "Bình thường: sổ này đang dùng tiền của sổ khác trong cùng danh mục. Chỉ số dư tài khoản mới phải không âm."],
    ["", "Phải thu, phải trả nằm ngoài NAV", "Nhưng có mặt trên Maturities và Liquidity."]
  ],
  quiz: [
    { q: "Ngân hàng trả coupon trái phiếu đang nắm giữ, đúng ngày. Bạn làm gì?", o: ["Ghi Receipt, loại coupon", "Không ghi; kiểm tra sau lần chốt ngày", "Ghi Capital in"], a: 1, why: "Lần chốt ngày tự ghi coupon vào tài khoản nhận mặc định. Ghi tay sẽ thành hai lần." },
    { q: "Settle báo thất bại dù tài khoản thanh toán còn nhiều tiền. Kiểm tra gì trước?", o: ["Tài khoản phí", "Hạn mức rủi ro", "Xếp hạng tín nhiệm"], a: 0, why: "Mỗi khoản phí rút từ tài khoản phí của nó. Tài khoản phí rỗng thì cả phiếu không chạy." },
    { q: "Khoản phải trả môi giới hôm nay đổi số tiền. Bạn làm gì?", o: ["Tạo khoản mới", "Sửa số tiền và ngày đến hạn của khoản đang có", "Ghi Payment ở Cash"], a: 1, why: "Một khoản nợ duy nhất, cập nhật mỗi ngày, giữ nguyên ngày phát sinh." },
    { q: "Ngân hàng thu nợ ngày 21, hôm nay ngày 23 bạn mới ghi. Work out amounts chọn ngày nào?", o: ["21", "23", "Ngày đến hạn trên hợp đồng, bất kể khi nào thu"], a: 0, why: "Lãi tính tới ngày ngân hàng thực sự thu. Vì ngày 21 đã chốt, báo quản trị viên biết trước khi ghi." }
  ]
};
