window.GUIDE.roles.risk = {
  name: "Risk management", vi: "Quản lý rủi ro",
  short: "Đặt và duyệt hạn mức, xếp hạng tín nhiệm, xử lý vi phạm, cho phép ngoại lệ.",
  mission: "Bạn đặt giới hạn và là người duy nhất được cho phép vượt giới hạn, từng phiếu một, có lý do.",
  can: ["Lập, sửa hạn mức rủi ro", "Duyệt hạn mức do người khác lập", "Override một hạn mức cho một phiếu, kèm lý do", "Ghi xếp hạng tín nhiệm", "Xem Approvals, Positions, Exposure, Facilities, Borrowing, Liquidity, Reports"],
  cannot: ["Duyệt hạn mức do mình lập hoặc sửa gần nhất", "Override phiếu do chính mình nhập", "Duyệt hay thanh toán phiếu", "Xem Cash, Receivables & Payables"],
  daily: [
    ["Đầu ngày", "Xem <b>Risk Limits</b>: vi phạm ghi nhận từ lần chốt đêm qua", "review"],
    ["Đầu ngày", "Xem <b>Exposure & Limits</b>: hạn mức Near hoặc Over, tổ chức No limit", "exposure"],
    ["Trong ngày", "Xem <b>Approvals</b>: phiếu có cảnh báo đỏ", "review"],
    ["Trong ngày", "Quyết định các đề nghị ngoại lệ", "override"],
    ["Hằng tuần", "Rà xếp hạng tín nhiệm có thay đổi, hạn mức sắp hết hiệu lực", "rating"]
  ],
  tasks: [
    { id: "review", group: "Theo dõi", title: "Rà soát vi phạm", when: "mỗi sáng, và khi maker hoặc checker báo có phiếu bị chặn.",
      steps: [
        ["violations.table", "Risk Limits, bảng Violations", "Mỗi dòng nêu hạn mức, phiếu, rủi ro sau giao dịch và mức sử dụng."],
        ["violations.table", "Đọc cột When", "<b>Before approval</b>: phiếu đang chờ. Dòng do chốt ngày ghi là vi phạm đang tồn tại trên sổ, không gắn với phiếu."],
        ["violations.table", "Bấm mã phiếu để xem chi tiết", "Vi phạm tự đóng khi phiếu bị từ chối, huỷ, hoặc không còn gây vượt."]
      ] },
    { id: "exposure", group: "Theo dõi", title: "Xem rủi ro tập trung ở đâu", when: "chuẩn bị báo cáo, hoặc trước khi đặt hạn mức.",
      steps: [
        ["exposure.tiles", "Exposure & Limits: các thẻ tổng", "Tổng rủi ro, nhóm lớn nhất, số hạn mức vượt hoặc gần ngưỡng."],
        ["exposure.limits", "Bảng Limits in force", "Mức sử dụng của từng hạn mức. Số tiền làm tròn tỷ đồng; cần số chính xác thì tải CSV."],
        ["exposure.groups", "Bảng Issuer groups", "Nhãn <b>No limit</b>: tổ chức chưa ai đặt hạn mức."]
      ] },
    { id: "override", group: "Quyết định", title: "Cho phép ngoại lệ (Override)", when: "một phiếu bị chặn nhưng có lý do chính đáng để thực hiện.", words: "vượt hạn mức ngoại lệ",
      steps: [
        ["violations.table", "Tìm dòng của phiếu", "Đọc Exposure, Limit và Used: vượt bao nhiêu?"],
        ["violations.override", "Bấm Override", "Ghi lý do: ai đề nghị, căn cứ gì, khi nào về dưới hạn mức. Lý do được lưu vĩnh viễn kèm tên bạn."],
        ["violations.table", "Kiểm tra lại dòng", "Lý do hiện ở cột Reason. Báo checker duyệt lại phiếu."]
      ],
      tips: [["danger", "<b>Một phiếu có thể vượt nhiều hạn mức</b>Mỗi hạn mức cần một lần Override riêng. Còn sót một cái thì phiếu vẫn bị chặn."],
        ["warn", "<b>Override lặp lại nhiều lần cho cùng một tên</b>Đó là dấu hiệu hạn mức không còn phù hợp. Hãy xem lại hạn mức."]] },
    { id: "limit", group: "Hạn mức", title: "Lập hạn mức mới", when: "có quyết định hạn mức, hoặc một tổ chức mới chưa có hạn mức.",
      steps: [
        ["limits.new", "Risk Limits, bấm New limit", "Sửa hạn mức cũ thì bấm <b>Edit</b> ở dòng đó."],
        ["limit-form.type", "Đặt mã, chọn loại", "Một tổ chức, nhóm tổ chức (gồm chi nhánh), hạng tín nhiệm, loại tài sản, ngành, tập trung danh mục, hoặc tỷ lệ thanh khoản."],
        ["limit-form.target", "Chọn đối tượng", "Với ngân hàng, nên dùng nhóm tổ chức để gộp cả chi nhánh."],
        ["limit-form.scope", "Chọn phạm vi", "Một danh mục, một nhóm danh mục, hoặc toàn công ty."],
        ["limit-form.caps", "Nhập ngưỡng và mức cảnh báo", "Bằng số tiền hoặc tỷ lệ phần trăm. Mức cảnh báo, ví dụ 80, làm hạn mức hiện <b>Near</b>."],
        ["limit-form.dates", "Nhập thời hạn", "Để trống ngày hết hạn nếu không giới hạn."],
        ["limit-form.save", "Bấm Save for approval", "<em>Chưa có hiệu lực</em> cho tới khi người khác duyệt."]
      ],
      tips: [["warn", "<b>Tỷ lệ thanh khoản là mức tối thiểu</b>Khác các loại khác. Kiểm tra trên màn hình và khi chốt ngày, không chặn phiếu."]] },
    { id: "approve-limit", group: "Hạn mức", title: "Duyệt hạn mức", when: "một quản lý rủi ro khác, hoặc quản trị viên, vừa lập hay sửa hạn mức.",
      steps: [
        ["limits.row", "Tìm dòng Waiting for approval", "Đối chiếu với quyết định hạn mức: đối tượng, ngưỡng, phạm vi, thời hạn."],
        ["limits.approve", "Bấm Approve", "Hạn mức có hiệu lực. Thấy “Your entry” nghĩa là bạn lập hoặc sửa gần nhất, phải là người khác duyệt."]
      ],
      tips: [["", "<b>Chỉ có một người giữ vai trò này?</b>Quản trị viên có thể duyệt hạn mức do bạn lập."]] },
    { id: "rating", group: "Hạn mức", title: "Ghi xếp hạng tín nhiệm", when: "tổ chức xếp hạng công bố kết quả mới.",
      steps: [
        ["ratings.force", "Registry → Entities → chọn tổ chức → Ratings", "Xem các xếp hạng đã ghi."],
        ["ratings.form", "Điền mục Add a rating", "Hạng, nguồn (nội bộ hay tổ chức xếp hạng), ngày hiệu lực. Hạng có ngày hiệu lực mới nhất được dùng; cùng ngày thì xếp hạng nội bộ được ưu tiên."],
        ["ratings.score", "Nhập đúng ký hiệu hạng", "Hạn mức theo hạng tín nhiệm dò đúng ký hiệu này, nên hãy ghi thống nhất."],
        ["ratings.go", "Bấm Add rating", "Có hiệu lực ngay. Hạn mức theo hạng tính lại từ lúc này."]
      ],
      tips: [["", "<b>Chi nhánh</b>Dùng xếp hạng của ngân hàng mẹ. Chỉ cần ghi cho ngân hàng mẹ."]] }
  ],
  notes: [
    ["danger", "Sửa hạn mức làm nó ngừng hiệu lực", "Mọi chỉnh sửa đưa hạn mức về chờ duyệt. Trong lúc chờ, <b>hạn mức đó không chặn phiếu nào</b>. Sắp xếp người duyệt trước khi sửa."],
    ["warn", "Override không phải miễn trừ lâu dài", "Chỉ cho đúng một phiếu và một hạn mức."],
    ["warn", "Chưa duyệt thì chưa chặn", "Hạn mức chỉ hoạt động khi đã duyệt, đang ACTIVE và còn trong thời hạn."],
    ["", "Cách đo rủi ro", "Theo giá vốn phân bổ, gồm cả phần đã cầm cố, cộng tiền cho vay qua reverse repo. Tiền gửi thanh toán không tính."],
    ["", "Phiếu làm giảm vi phạm không bị chặn", "Khi một hạn mức đang vượt sẵn, lệnh bán làm giảm rủi ro vẫn duyệt được."],
    ["", "Tổ chức chưa có xếp hạng", "Được tính là “chưa xếp hạng”, không phải bỏ qua."]
  ],
  quiz: [
    { q: "Bạn sửa ngưỡng của một hạn mức đang có hiệu lực. Trong lúc chờ duyệt, phiếu mới có bị hạn mức này chặn không?", o: ["Có, theo ngưỡng cũ", "Có, theo ngưỡng mới", "Không"], a: 2, why: "Chỉ hạn mức đã duyệt mới có hiệu lực. Vì vậy cần có người duyệt sẵn sàng." },
    { q: "Phiếu vượt cả hạn mức CD và hạn mức nhóm VCB. Bạn Override hạn mức CD. Checker duyệt được chưa?", o: ["Được", "Chưa, còn hạn mức nhóm VCB"], a: 1, why: "Mỗi lần Override chỉ cho một hạn mức." },
    { q: "Tỷ lệ thanh khoản 1 ngày xuống dưới mức tối thiểu. Phiếu mua có bị chặn không?", o: ["Có", "Không, chỉ ghi nhận vi phạm khi chốt ngày"], a: 1, why: "Mức tối thiểu về thanh khoản được theo dõi, không chặn phiếu." }
  ]
};
