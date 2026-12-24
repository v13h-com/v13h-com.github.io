/* Shared content of the role guide: role registry, screen matrix, workflows, basics.
   A step elsewhere is [picture.mark, title, explanation]; pictures and marks come from tools/capture.py. */
window.GUIDE = {
  roles: {},
  /* What each role does on each screen; keep in step with the *_ROLES constants of app/routers. */
  matrix: [
    ["Dashboard", { maker: "xem", checker: "xem", accountant: "xem", risk: "xem", exco: "xem", admin: "xem" }],
    ["Positions", { maker: "xem", checker: "xem", risk: "xem", exco: "xem", admin: "xem" }],
    ["Trade Entry", { maker: "nhập", admin: "nhập" }],
    ["Blotter", { maker: "gửi, huỷ phiếu của mình", checker: "đảo phiếu", accountant: "xem", risk: "xem", exco: "xem", admin: "gửi, huỷ, đảo" }],
    ["Approvals", { checker: "duyệt, thanh toán", accountant: "thanh toán", risk: "xem", admin: "duyệt, thanh toán" }],
    ["Cash", { maker: "xem", checker: "duyệt chuyển tiền", accountant: "ghi sổ", exco: "xem", admin: "xem" }],
    ["Receivables & Payables", { maker: "xem", checker: "xem", accountant: "ghi sổ", exco: "xem", admin: "xem" }],
    ["Registry · Entities", { maker: "sửa", checker: "xem", accountant: "sửa", risk: "xếp hạng", exco: "xem", admin: "sửa" }],
    ["Registry · Portfolios", { maker: "sửa", admin: "sửa" }],
    ["Registry · Cash accounts", { accountant: "sửa", admin: "sửa" }],
    ["Registry · Assets", { maker: "nhập", checker: "duyệt", admin: "nhập, duyệt" }],
    ["Facilities", { maker: "nhập, cầm cố", checker: "duyệt", risk: "xem", admin: "nhập, duyệt" }],
    ["Borrowing", { maker: "giải ngân, trả nợ", checker: "duyệt", accountant: "trả nợ", risk: "xem", admin: "nhập, duyệt, trả nợ" }],
    ["Maturities · Liquidity · Reports", { maker: "xem", checker: "xem", accountant: "xem", risk: "xem", exco: "xem", admin: "xem" }],
    ["Exposure & Limits", { risk: "xem", exco: "xem", admin: "xem" }],
    ["Risk Limits", { risk: "lập, duyệt, override", exco: "xem", admin: "lập, duyệt" }],
    ["Bulk Import", { maker: "nhập", admin: "nhập" }],
    ["Users · Sessions · EOD Batch", { admin: "quản trị" }]
  ],

  workflows: [
    { id: "trade", tab: "Mua một trái phiếu", title: "Từ công cụ mới tới khi tiền rời tài khoản",
      why: "Tối thiểu hai người: người nhập không bao giờ là người duyệt.",
      steps: [
        ["maker", "Khai báo tổ chức phát hành và đối tác nếu chưa có. Có hiệu lực ngay khi lưu.", "maker/entity"],
        ["maker", "Khai báo tài sản, gửi duyệt.", "maker/asset"],
        ["checker", "Đối chiếu với hợp đồng, duyệt tài sản.", "checker/approve-asset"],
        ["accountant", "Bảo đảm tài khoản thanh toán và tài khoản phí đủ tiền.", "accountant/capital"],
        ["maker", "Nhập phiếu mua, Simulate, đọc What-If, gửi duyệt.", "maker/trade"],
        ["checker", "Kiểm tra và duyệt phiếu. Vị thế tăng tại bước này.", "checker/approve-ticket"],
        ["accountant", "Khi ngân hàng đã chuyển tiền, bấm Settle. Tiền rời tài khoản tại bước này.", "accountant/settle"],
        ["system", "23:59: tính lãi, định giá, tính NAV, lưu trữ ngày."]
      ] },
    { id: "breach", tab: "Phiếu vượt hạn mức", title: "Phiếu bị chặn vì vượt hạn mức rủi ro",
      why: "Vượt hạn mức chỉ chặn ở bước duyệt. Có hai cách đi tiếp: giảm quy mô phiếu, hoặc xin ngoại lệ.",
      steps: [
        ["maker", "Đọc cảnh báo ở What-If. Giảm số lượng nếu được; nếu cần giữ nguyên, báo trước cho quản lý rủi ro.", "maker/trade"],
        ["checker", "Thấy cảnh báo đỏ ở cột Checks. Bấm Approve sẽ bị từ chối.", "checker/approve-ticket"],
        ["risk", "Xem dòng vi phạm ở Risk Limits, quyết định và ghi lý do khi bấm Override.", "risk/override"],
        ["checker", "Duyệt lại phiếu.", "checker/approve-ticket"]
      ],
      notes: [["warn", "<b>Override chỉ dùng cho đúng một phiếu và một hạn mức</b>Phiếu sau vượt nữa thì phải xin lại. Nếu nhu cầu là lâu dài, hãy sửa hạn mức."]] },
    { id: "loan", tab: "Vay có tài sản bảo đảm", title: "Mở hạn mức, cầm cố, giải ngân, trả nợ",
      why: "Mỗi lần giải ngân là một giấy nhận nợ (GNN) riêng.",
      steps: [
        ["maker", "Khai báo hạn mức tín dụng theo hợp đồng.", "maker/facility"],
        ["checker", "Duyệt hạn mức.", "checker/approve-facility"],
        ["maker", "Cầm cố tài sản cho hạn mức, ghi chú số GNN mà nó bảo đảm.", "maker/pledge"],
        ["maker", "Nhập khoản giải ngân theo GNN.", "maker/drawdown"],
        ["checker", "Duyệt giải ngân. Tiền vay vào tài khoản ngay tại bước này.", "checker/approve-drawdown"],
        ["accountant", "Đến hạn: Work out amounts, đối chiếu giấy báo của ngân hàng, Repay.", "accountant/repay"],
        ["maker", "Giải chấp tài sản khi khoản vay đã trả.", "maker/release"]
      ] },
    { id: "matured", tab: "Tiền gửi cầm cố đáo hạn", title: "Tiền gửi đang cầm cố đáo hạn cùng ngày khoản vay",
      why: "Ngân hàng tất toán tiền gửi để thu nợ. Trên hệ thống: ghi nhận tiền gửi về trước, trả nợ sau.",
      steps: [
        ["system", "Lần chốt ngày đáo hạn hạch toán lãi vào tài khoản nhận mặc định và tạo phiếu đáo hạn chờ duyệt."],
        ["checker", "Xác nhận ngân hàng đã tất toán rồi duyệt phiếu đáo hạn. Hệ thống nêu khoản vay liên quan và tự giải chấp.", "checker/maturity"],
        ["accountant", "Bấm Settle: tiền gốc vào tài khoản.", "accountant/settle"],
        ["accountant", "Vào Borrowing, chọn đúng ngày ngân hàng thu nợ, Work out amounts, Repay.", "accountant/repay"]
      ],
      notes: [["danger", "<b>Không trả nợ trước khi tiền gửi về</b>Tài khoản có thể không đủ và bị từ chối. Tiền vừa về là để trả ngân hàng, đừng dùng việc khác."],
        ["warn", "<b>Tiền gửi đáo hạn trước ngày đến hạn của khoản vay</b>Phiếu đáo hạn sẽ bị từ chối. Cần trả khoản vay hoặc giải chấp trước."]] },
    { id: "transfer", tab: "Chuyển tiền giữa hai danh mục", title: "Chuyển tiền từ danh mục này sang danh mục khác",
      why: "Trong cùng một danh mục, kế toán tự ghi. Giữa hai danh mục, cần người thứ hai.",
      steps: [
        ["accountant", "Điền Transfer between portfolios, bấm Send for approval. Chưa có tiền nào chạy.", "accountant/transfer"],
        ["checker", "Duyệt ở cuối trang Cash (hoặc một kế toán khác duyệt). Hai tài khoản đổi số dư cùng lúc.", "checker/approve-transfer"]
      ] },
    { id: "portfolio", tab: "Mở danh mục mới", title: "Mở danh mục mới để giao dịch được",
      why: "Danh mục cần có tài khoản nhận mặc định, nếu không lần chốt ngày có coupon hoặc đáo hạn sẽ thất bại.",
      steps: [
        ["maker", "Tạo danh mục, để trống tài khoản nhận.", "maker/portfolio"],
        ["accountant", "Mở tài khoản tiền cho danh mục.", "accountant/cash-account"],
        ["maker", "Quay lại danh mục, chọn Default receiving account.", "maker/portfolio"],
        ["admin", "Cấp quyền xem danh mục cho từng người dùng.", "admin/access"],
        ["accountant", "Ghi vốn vào tài khoản.", "accountant/capital"]
      ] },
    { id: "fix", tab: "Sửa phiếu đã thanh toán", title: "Phát hiện phiếu sai sau khi đã thanh toán",
      why: "Không ai sửa được phiếu đã thanh toán. Đảo lại rồi nhập phiếu đúng.",
      steps: [
        ["checker", "Bấm Reverse ở Blotter, ghi lý do. Phiếu đối ứng được tạo.", "checker/reverse"],
        ["checker", "Một checker <b>khác</b> duyệt phiếu đối ứng.", "checker/approve-ticket"],
        ["accountant", "Settle phiếu đối ứng: tiền, phí và thuế trở lại đúng như cũ.", "accountant/settle"],
        ["maker", "Nhập lại phiếu đúng.", "maker/trade"]
      ],
      notes: [["warn", "<b>Chân repo không đảo được</b>Hãy đóng repo bằng một phiếu CLOSE."]] },
    { id: "rolling", tab: "Khoản phải trả đổi mỗi ngày", title: "Khoản phải trả luân chuyển (như thanh toán môi giới)",
      why: "Một khoản nợ duy nhất, số tiền và ngày đến hạn thay đổi mỗi ngày. Không tạo khoản mới.",
      steps: [
        ["accountant", "Mở đúng khoản phải trả đang có.", "accountant/rolling"],
        ["accountant", "Sửa Amount thành số mới nhất, Due date thành ngày làm việc kế tiếp. Giữ nguyên Issue date.", "accountant/rolling"],
        ["maker", "Kiểm tra trên Maturities: khoản này hiện đúng ngày và đúng số.", "maker/maturities"]
      ] }
  ],

  basics: {
    signin: "<ol><li>Mở địa chỉ hệ thống do quản trị viên cung cấp. Nhập <b>Username</b> và <b>Password</b>.</li>" +
      "<li>Lần đầu, hệ thống bắt đổi mật khẩu: ít nhất 10 ký tự, khác mật khẩu cũ. Không ai đọc được mật khẩu này, kể cả quản trị viên.</li>" +
      "<li>Menu bên trái chỉ hiện các màn hình bạn được mở. Tên và vai trò của bạn nằm ở góc trên bên phải.</li>" +
      "<li>Bấm <b>Sign out</b> khi rời máy. Phiên tự hết sau 60 phút không thao tác, hoặc 12 giờ sau khi đăng nhập.</li></ol>" +
      '<div class="note warn"><b>Sai mật khẩu 5 lần: tài khoản khoá 15 phút</b>Trong lúc khoá, mật khẩu đúng cũng bị từ chối. Chờ, hoặc nhờ quản trị viên bấm Unlock.</div>',
    principles: [
      ["", "1. Hai người cho mỗi việc quan trọng", "Người nhập không bao giờ duyệt mục của chính mình, kể cả khi có nhiều vai trò hoặc là quản trị viên."],
      ["", "2. Duyệt đổi vị thế, thanh toán đổi tiền", "Bấm Approve thì vị thế thay đổi. Bấm Settle thì tiền mới chạy. Đây là hai bước, thường do hai người làm."],
      ["", "3. Không sửa, chỉ ghi đảo", "Phiếu đã thanh toán và bút toán tiền không bao giờ bị sửa hay xoá. Sai thì ghi đảo rồi nhập lại."],
      ["", "4. Ngày đã chốt là ngày đã đóng", "Mỗi ngày làm việc được chốt lúc 23:59. Đừng ghi gì có ngày rơi vào ngày đã chốt: lần kiểm tra lại ngày đó sẽ báo lệch và báo cáo xếp mục ấy vào bảng riêng <b>Booked after the close</b>. Ngoại lệ bình thường: phiếu đáo hạn duyệt hôm sau và khoản vay trả đúng ngày ngân hàng thu."],
      ["", "5. Vai trò và quyền danh mục là hai thứ riêng", "Vai trò cho biết bạn được làm gì. Quyền danh mục cho biết bạn thấy sổ nào. Chưa có quyền danh mục thì mọi màn hình đều trống."]
    ],
    numbers: "<table><thead><tr><th>Loại số</th><th>Nhập thế nào</th><th>Đừng nhập</th></tr></thead><tbody>" +
      "<tr><td><b>Lãi suất, chiết khấu, tỷ lệ</b></td><td>Theo phần trăm: 6.80</td><td>0.068 (sai 100 lần), 6,80</td></tr>" +
      "<tr><td><b>Giá</b></td><td>Số đồng cho một đơn vị: 99,500</td><td>99.5 (giá theo 100)</td></tr>" +
      "<tr><td><b>Số tiền</b></td><td>Đủ đồng: 150000000000 hoặc 150,000,000,000</td><td>150 tỷ, 150.0 bn, 150.000.000.000</td></tr>" +
      "<tr><td><b>Ngày trên màn hình</b></td><td>Chọn trên lịch, dạng dd/mm/yyyy</td><td>Đừng chọn vội: kiểm tra cả tháng và năm</td></tr>" +
      "<tr><td><b>Ngày trong file nhập</b></td><td>2026-06-15</td><td>15/06/2026</td></tr></tbody></table>",
    trouble: [
      ["Đăng nhập được nhưng mọi màn hình đều trống", "Chưa được cấp quyền danh mục.", "Nhờ quản trị viên cấp quyền danh mục."],
      ["Mật khẩu đúng vẫn bị từ chối", "Sai 5 lần, tài khoản khoá 15 phút.", "Chờ, hoặc nhờ quản trị viên bấm Unlock."],
      ["Tự nhiên bị đăng xuất", "60 phút không thao tác, quá 12 giờ, hoặc quản trị viên đã kết thúc phiên.", "Đăng nhập lại. Những gì đã lưu vẫn còn."],
      ["Menu không có màn hình cần dùng", "Vai trò của bạn không mở màn hình đó.", "Xem bảng ở trang Tổng quan, hỏi quản trị viên nếu cần thêm vai trò."],
      ["“Your ticket” hoặc “Your entry” thay cho nút", "Bạn là người nhập mục này.", "Người khác phải xử lý."],
      ["“View only”", "Vai trò của bạn chỉ được xem.", "Không cần làm gì."],
      ["Duyệt bị chặn: “over the … limit”", "Phiếu làm hạn mức rủi ro vượt ngưỡng.", "Giảm số lượng, hoặc xin quản lý rủi ro Override."],
      ["Settlement failed", "Tài khoản thanh toán hoặc tài khoản phí không đủ tiền, hoặc có người bấm Mark failed.", "Đọc lý do, nạp tiền, bấm Settle lại. Đừng nhập lại giao dịch."],
      ["“Quantity exceeds available”", "Một phần vị thế đang bị cầm cố.", "Giảm số lượng, hoặc giải chấp trước."],
      ["“changed after you opened it. Reload”", "Có người vừa cập nhật phiếu này.", "Tải lại trang và kiểm tra lại từ đầu."],
      ["Phiếu đáo hạn bị từ chối: “pledged for…”", "Tài sản bảo đảm cho khoản vay đến hạn sau ngày nó đáo hạn.", "Trả khoản vay đó hoặc giải chấp, rồi duyệt."],
      ["Không chọn được tài sản vừa khai báo", "Tài sản chưa được duyệt, hoặc vừa bị sửa nên phải duyệt lại.", "Nhờ checker duyệt ở Approvals."],
      ["Số tiền lệch 100 lần", "Lãi suất gõ 0.068, hoặc giá gõ theo 100.", "Từ chối phiếu, nhập lại theo phần trăm và theo đồng."],
      ["Maturities hiện cả những ngày không mong muốn", "Chọn đúng ngày nhưng nhầm tháng ở ô To, hoặc đang nhìn mục Overdue (luôn hiện).", "Đọc dòng “Showing … to …” ở đầu trang rồi chọn lại."],
      ["Báo cáo ghi Live", "Ngày đó chưa được chốt.", "Bình thường. Số có thể còn thay đổi tới khi chốt."],
      ["No valuation yet, Not valued yet", "Chưa có lần chốt ngày nào kể từ khi có vị thế.", "Chờ lần chốt kế tiếp."],
      ["Chốt ngày thất bại", "Một bước không qua được; ngày đó chưa đóng.", "Quản trị viên đọc lý do ở EOD Batch, sửa nguyên nhân, chạy lại."],
      ["File nhập không Commit được", "Có dòng bị từ chối, hoặc bạn không phải người tải lên.", "Sửa các dòng được nêu rồi tải lên lại."]
    ],
    words: [
      ["Ticket (phiếu)", "Một giao dịch được nhập, chờ duyệt rồi thanh toán."],
      ["Book (sổ)", "Cách ghi nhận kế toán trong một danh mục: HTM giữ đến đáo hạn, FVTPL và AFS theo giá trị hợp lý."],
      ["Clean / dirty price", "Giá chưa gồm / đã gồm lãi dồn tích."],
      ["What-If", "Tính thử phiếu trên sổ hiện tại. Không ghi gì."],
      ["Settle (thanh toán)", "Ghi nhận tiền thực sự chuyển."],
      ["Contra (phiếu đối ứng)", "Phiếu ngược chiều để đảo một phiếu đã thanh toán."],
      ["Facility / drawdown", "Hạn mức tín dụng / một lần giải ngân theo giấy nhận nợ (GNN)."],
      ["Haircut, LTV", "Tỷ lệ chiết khấu giá trị tài sản bảo đảm; dư nợ chia cho giá trị tài sản bảo đảm."],
      ["Lowest allowed (mức sàn)", "Số dư thấp nhất của tài khoản: 0, hoặc âm tới hạn mức với tài khoản thấu chi."],
      ["Value date (ngày giá trị)", "Ngày tiền thực sự chuyển."],
      ["EOD (chốt ngày)", "Lượt chạy 23:59: tính lãi, định giá, NAV, đối chiếu, lưu trữ."]
    ]
  }
};
