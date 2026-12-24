window.GUIDE.roles.checker = {
  name: "Checker", vi: "Người kiểm soát và duyệt",
  short: "Duyệt hoặc từ chối phiếu, tài sản, hạn mức vay, giải ngân; thanh toán; đảo phiếu sai.",
  mission: "Bạn là chốt chặn thứ hai. Duyệt nghĩa là bạn đã tự đối chiếu với chứng từ gốc, không phải chỉ đọc lại màn hình. Ngay khi bạn duyệt, vị thế thay đổi.",
  can: ["Duyệt hoặc từ chối phiếu giao dịch, kể cả phiếu đáo hạn do hệ thống tạo", "Duyệt tài sản, hạn mức tín dụng, khoản giải ngân", "Duyệt chuyển tiền giữa các danh mục", "Thanh toán phiếu đã duyệt", "Đảo phiếu đã thanh toán"],
  cannot: ["Nhập phiếu, khai báo dữ liệu", "Xử lý bất cứ mục nào do chính mình tạo, kể cả phiếu đối ứng khi bạn bấm Reverse", "Duyệt phiếu vượt hạn mức khi chưa có Override", "Ghi tiền ở Cash, ghi trả nợ vay"],
  daily: [
    ["Đầu ngày", "Mở <b>Approvals</b>: xử lý phiếu đáo hạn hệ thống vừa tạo cho hôm nay", "maturity"],
    ["Đầu ngày", "Duyệt tài sản mới để maker giao dịch được", "approve-asset"],
    ["Trong ngày", "Đối chiếu và duyệt phiếu", "approve-ticket"],
    ["Trong ngày", "Xem <b>Facilities</b>, <b>Borrowing</b> và <b>Cash</b>: các mục chờ duyệt ở đó không nằm trong Approvals", "approve-drawdown"],
    ["Trong ngày", "Thanh toán các phiếu đến ngày, phối hợp với kế toán", "settle"],
    ["Cuối ngày", "Không để phiếu của hôm nay chờ qua 23:59", "approve-ticket"]
  ],
  tasks: [
    { id: "approve-ticket", group: "Duyệt", title: "Duyệt hoặc từ chối phiếu", when: "có phiếu ở mục Tickets waiting for approval.", words: "approve reject lệnh giao dịch",
      steps: [
        ["approve.queue", "Mở Approvals", "Mục đầu tiên là phiếu chờ duyệt. Kéo ngang bảng để xem đủ cột."],
        ["approve.row", "Đối chiếu với chứng từ gốc", "Danh mục, sổ, tài sản, chiều mua bán, số lượng, giá, ngày, tài khoản. So <b>Net</b> với xác nhận của đối tác."],
        ["approve.queue", "Đọc cột Checks", "<b>Ready</b>: không vướng gì. Chữ đỏ: phiếu vượt hạn mức, <em>chưa duyệt được</em>. Liên hệ quản lý rủi ro hoặc trả lại maker. <b>Cash needed</b>: phiếu trả tiền ngày sau mà hôm nay chưa đủ tiền; vẫn duyệt được, nhưng hãy báo kế toán chuẩn bị tiền."],
        ["approve.approve", "Bấm Approve", "Hệ thống kiểm tra lại mọi thứ ngay lúc đó. Vị thế thay đổi ngay; tiền thì chưa."],
        ["approve.reject", "Hoặc bấm Reject", "Ghi lý do cụ thể để maker sửa đúng chỗ. Phiếu bị từ chối không dùng lại được."]
      ],
      tips: [["warn", "<b>Thứ tự duyệt có ý nghĩa</b>Giá vốn bình quân và lãi lỗ tính theo thứ tự duyệt. Có cả lệnh mua và lệnh bán cùng tài sản thì duyệt theo đúng thứ tự thực tế."]],
      then: "Kế toán hoặc checker thanh toán khi tiền chuyển." },
    { id: "maturity", group: "Duyệt", title: "Duyệt phiếu đáo hạn", when: "một tài sản đáo hạn hôm nay; hệ thống đã tự tạo phiếu từ đầu ngày.", words: "tiền gửi đáo hạn cầm cố khoản vay",
      steps: [
        ["approve.queue", "Tìm phiếu do System tạo", "Trong danh sách chờ duyệt ở Approvals. Nếu tài sản đang cầm cố, dòng đó nêu khoản vay nó bảo đảm."],
        ["approve.row", "Xác nhận với ngân hàng", "Ngân hàng đã trả tiền, hoặc đã tất toán tiền gửi để thu nợ? Chỉ duyệt khi có xác nhận."],
        ["approve.approve", "Bấm Approve", "Nếu khoản vay cũng đã đến hạn, tài sản được giải chấp tự động. Nếu khoản vay đến hạn <em>sau</em>, phiếu bị từ chối."],
        ["approve.settle", "Thanh toán", "Bấm <b>Settle</b> (bạn hoặc kế toán). Tiền gốc và lãi đến hạn vào tài khoản."]
      ],
      tips: [["", "<b>Tiền lãi</b>Settle đúng ngày đáo hạn thì tiền lãi về cùng tiền gốc, ghi thành dòng riêng. Để sang hôm sau thì lần chốt ngày đã ghi lãi rồi."],
        ["", "<b>Khoản vay đến hạn</b>Mục <em>Loans due</em> của Approvals liệt kê khoản vay phải trả hôm nay. Trả nợ không cần duyệt: maker hoặc kế toán ghi ở Borrowing."]],
      then: "Nhắc kế toán hoặc maker ghi trả nợ ở Borrowing, đúng ngày ngân hàng thu nợ." },
    { id: "approve-asset", group: "Duyệt", title: "Duyệt tài sản mới", when: "maker vừa khai báo hoặc sửa một tài sản.",
      steps: [
        ["approve.assets", "Cuối trang Approvals: Assets waiting for approval", "Bấm mã tài sản nếu cần xem đầy đủ trong Registry."],
        ["approve.assets", "Đối chiếu từng mục với hợp đồng", "Tổ chức phát hành, ngày phát hành, ngày đáo hạn, lãi suất, kỳ trả lãi, cách tính ngày, mệnh giá. <em>Sai ở đây thì mọi phép tính lãi về sau đều sai.</em>"],
        ["approve.assets", "Bấm Approve hoặc Reject", "Duyệt xong là giao dịch được ngay."]
      ] },
    { id: "approve-facility", group: "Duyệt", title: "Duyệt hạn mức tín dụng", when: "maker nhập hoặc sửa một hạn mức.",
      steps: [
        ["approve-facility.row", "Mở Facilities, tìm dòng chờ duyệt", "Mục này không hiện ở Approvals."],
        ["approve-facility.row", "Đối chiếu với hợp đồng", "Bên cho vay, hạn mức, lãi suất, LTV tối đa, ngày hiệu lực và hết hạn."],
        ["approve-facility.approve", "Bấm Approve", "Từ lúc này mới cầm cố và giải ngân được."]
      ] },
    { id: "approve-drawdown", group: "Duyệt", title: "Duyệt khoản giải ngân", when: "maker nhập một giấy nhận nợ mới.", words: "vay GNN giải ngân",
      steps: [
        ["approve-drawdown.row", "Mở Borrowing, tìm dòng chờ duyệt", "Trong bảng Drawdowns."],
        ["approve-drawdown.row", "Đối chiếu với giấy nhận nợ", "Số GNN, gốc, lãi suất, ngày giải ngân, ngày đến hạn, tài khoản nhận."],
        ["approve-drawdown.approve", "Bấm Approve khi ngân hàng đã giải ngân", "<em>Tiền vay vào tài khoản ngay tại bước này</em>, không có bước Settle."],
        ["approve-drawdown.reject", "Hoặc Reject", "Kèm lý do."]
      ],
      tips: [["warn", "<b>Bị từ chối vì LTV?</b>Tài sản bảo đảm chưa đủ. Maker phải cầm cố thêm trước."]] },
    { id: "approve-transfer", group: "Duyệt", title: "Duyệt chuyển tiền giữa danh mục", when: "kế toán gửi đề nghị chuyển tiền.",
      steps: [
        ["transfer-approve.table", "Mở Cash, xem bảng Transfers between portfolios", "Kiểm tra tài khoản đi, tài khoản đến, số tiền, ngày giá trị."],
        ["transfer-approve.approve", "Bấm Approve", "Hai tài khoản thay đổi cùng lúc. Bị từ chối nếu tài khoản đi không đủ tiền."],
        ["transfer-approve.reject", "Hoặc Reject", "Không ghi gì vào sổ."]
      ] },
    { id: "settle", group: "Sau khi duyệt", title: "Thanh toán phiếu", when: "tiền đã thực sự chuyển ở ngân hàng.",
      steps: [
        ["approve.settling", "Approvals, mục Approved, waiting for settlement", "Kiểm tra cột Settlement. Phiếu chưa đến ngày thanh toán ghi <b>Settles on …</b> và chưa có nút Settle."],
        ["approve.settle", "Bấm Settle", "Tiền và phí rời hoặc vào tài khoản."],
        ["approve.failed", "Có trục trặc ở ngân hàng: Mark failed", "Ghi lý do. Vị thế giữ nguyên; bấm Settle lại khi xong."]
      ],
      tips: [["warn", "<b>Thông báo không đủ tiền</b>Phiếu chuyển sang Settlement failed. Nhờ kế toán nạp tiền rồi Settle lại; đừng yêu cầu nhập phiếu mới."]] },
    { id: "reverse", group: "Sau khi duyệt", title: "Đảo phiếu đã thanh toán", when: "phát hiện phiếu sai sau khi tiền đã chạy.", words: "sửa sai reverse contra",
      steps: [
        ["reverse.filters", "Tìm phiếu ở Blotter", "Lọc theo mã hoặc ngày."],
        ["reverse.reverse", "Bấm Reverse, ghi lý do", "Hệ thống tạo phiếu đối ứng ngược chiều, chờ duyệt."],
        ["approve.queue", "Một người khác duyệt và thanh toán phiếu đối ứng", "<em>Bạn là người tạo phiếu đối ứng, nên bạn không duyệt được.</em> Sau khi thanh toán, tiền và phí trở lại đúng như cũ."]
      ],
      then: "Maker nhập lại phiếu đúng." }
  ],
  notes: [
    ["danger", "Đối chiếu chứng từ, không đối chiếu màn hình", "Máy tính đúng với số nhập vào. Chỉ bạn mới phát hiện được số nhập vào bị sai."],
    ["danger", "Để ý sai 100 lần", "Lãi suất 0.07% hoặc giá 99.5 đồng là dấu hiệu nhập sai đơn vị. Từ chối ngay."],
    ["warn", "Duyệt giải ngân là tiền vào ngay", "Khác với phiếu giao dịch, không có bước thanh toán riêng."],
    ["warn", "Có bốn nơi chờ bạn duyệt", "Approvals, Facilities, Borrowing và cuối trang Cash."],
    ["warn", "Đừng duyệt phiếu đáo hạn khi chưa có xác nhận của ngân hàng", "Duyệt làm vị thế biến mất và tài sản được giải chấp."],
    ["", "Thấy “Your ticket” hay “Your entry”", "Bạn là người tạo mục đó. Nhờ người khác xử lý."],
    ["", "Từ chối thì viết lý do cụ thể", "“Sai ngày đáo hạn, hợp đồng ghi 23/12/2027” tốt hơn “Sai”."]
  ],
  quiz: [
    { q: "Bạn bấm Approve cho một phiếu mua. Điều gì thay đổi ngay?", o: ["Tiền rời tài khoản", "Vị thế tăng, tiền chưa chạy", "Chưa có gì tới khi chốt ngày"], a: 1, why: "Duyệt đổi vị thế; Settle mới đổi tiền." },
    { q: "Bạn vừa Reverse một phiếu. Ai duyệt phiếu đối ứng?", o: ["Bạn", "Một checker khác", "Maker của phiếu gốc"], a: 1, why: "Người bấm Reverse là người tạo phiếu đối ứng, nên phải là người khác duyệt." },
    { q: "Cột Checks báo đỏ vì vượt hạn mức. Ai gỡ được?", o: ["Quản trị viên", "Quản lý rủi ro", "Bạn, nếu có lý do"], a: 1, why: "Chỉ quản lý rủi ro có quyền Override. Cách khác là maker giảm số lượng." },
    { q: "Bạn duyệt khoản giải ngân 80 tỷ. Bước tiếp theo để tiền vào tài khoản?", o: ["Bấm Settle ở Approvals", "Kế toán ghi Capital in", "Không cần, tiền đã vào"], a: 2, why: "Duyệt giải ngân đồng thời ghi tiền vào tài khoản nhận. Ghi thêm Capital in sẽ thành tính hai lần." }
  ]
};
