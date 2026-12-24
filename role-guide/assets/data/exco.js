window.GUIDE.roles.exco = {
  name: "Exco", vi: "Ban điều hành",
  short: "Xem toàn cảnh mọi danh mục: tài sản, khoản vay, thanh khoản, rủi ro, báo cáo.",
  mission: "Bạn xem được mọi danh mục mà không cần cấp quyền, và không ghi gì vào hệ thống. Trang này giúp bạn đọc đúng các con số.",
  can: ["Xem mọi danh mục, không cần cấp quyền", "Dashboard, Positions, Blotter, Cash, công nợ", "Maturities, Liquidity, Exposure & Limits, Risk Limits", "Tải mọi báo cáo dưới dạng CSV"],
  cannot: ["Nhập, duyệt hay thanh toán", "Lập hạn mức hoặc Override", "Xem Approvals, Facilities, Borrowing"],
  daily: [
    ["Đầu ngày", "<b>Dashboard</b>: tổng tài sản, khoản vay, thanh khoản, NAV lần chốt gần nhất", "dashboard"],
    ["Đầu ngày", "<b>Liquidity</b>: tuần này có ngày nào thiếu tiền không", "liquidity"],
    ["Hằng tuần", "<b>Exposure & Limits</b>: tập trung ở đâu, hạn mức nào gần ngưỡng", "exposure"],
    ["Cuối tháng", "<b>Reports</b>: NAV history by portfolio", "reports"]
  ],
  tasks: [
    { id: "dashboard", group: "Xem nhanh", title: "Đọc Dashboard", when: "cần bức tranh chung trong một phút.",
      steps: [
        ["dashboard.filter", "Chọn phạm vi", "Tất cả danh mục, hoặc một danh mục."],
        ["dashboard.tiles", "Đọc các thẻ chính", "Tổng tài sản, khoản vay, tài sản thanh khoản là <b>số hôm nay</b>. NAV và giá trị thị trường là <b>số của lần chốt gần nhất</b>, thẻ ghi rõ ngày."],
        ["dashboard.portfolios", "So sánh các danh mục", "Mỗi danh mục một dòng, làm tròn tỷ đồng. Số chính xác nằm ở Reports."]
      ],
      tips: [["", "<b>Vay nội bộ đã được loại</b>Cho vay giữa các công ty trong nhóm không tính vào tổng tài sản và khoản vay khi xem chung. Vì vậy cộng tay từng danh mục có thể ra số khác."],
        ["", "<b>Yield less cost of borrowing</b>Lợi suất theo giá vốn trừ lãi suất vay bình quân. Số âm nghĩa là tài sản sinh lời thấp hơn chi phí vay."]] },
    { id: "liquidity", group: "Xem nhanh", title: "Xem thanh khoản và thử kịch bản", when: "muốn biết khi nợ đến hạn thì có đủ tiền không.",
      steps: [
        ["liquidity.controls", "Chọn khoảng thời gian", "Từ 7 ngày đến 3 tháng; chỉ gốc, hoặc gốc và lãi."],
        ["liquidity.tiles", "Đọc các thẻ tổng", "Tỷ lệ thanh khoản 1 ngày và 1 tuần; mức thiếu hụt lớn nhất trong khoảng."],
        ["liquidity.tabs", "Chuyển giữa hai góc nhìn", "<b>Day by day</b>: từng ngày. <b>Maturity ladder</b>: theo khoảng thời gian dài hơn."],
        ["liquidity.whatif", "Thử What-If", "Ví dụ: chỉ 50% khoản vay được gia hạn thì sao? Không có gì được lưu."]
      ],
      tips: [["warn", "<b>Nhãn What-If applied</b>Khi thấy nhãn này, số trên trang là giả định, không phải số thực."]] },
    { id: "exposure", group: "Rủi ro", title: "Xem rủi ro và hạn mức", when: "chuẩn bị họp rủi ro.",
      steps: [
        ["exposure.tiles", "Đọc các thẻ tổng", "Nhóm tổ chức lớn nhất, số hạn mức vượt hoặc gần ngưỡng."],
        ["exposure.limits", "Bảng Limits in force", "Hạn mức nào <b>Near</b> hoặc <b>Over</b>."],
        ["exposure.groups", "Bảng Issuer groups", "Mỗi ngân hàng gồm cả chi nhánh, chia theo loại tài sản."]
      ] },
    { id: "reports", group: "Báo cáo", title: "Lấy báo cáo", when: "cần số chính xác, hoặc số tại một ngày cũ.",
      steps: [
        ["reports.cards", "Chọn báo cáo", "Muốn NAV theo danh mục, chọn <b>NAV history by portfolio</b>."],
        ["report.filters", "Chọn ngày và danh mục", "Khoảng thời gian tối đa một năm."],
        ["report.badge", "Xem nhãn nguồn số liệu", "<b>Archive</b>: ngày đã chốt, số không đổi nữa; mục ghi muộn nằm ở bảng riêng <b>Booked after the close</b>. <b>Live</b>: ngày chưa chốt, số còn thay đổi."],
        ["report.csv", "Bấm Download CSV", "Số chính xác tới đồng, mở được bằng Excel."]
      ] }
  ],
  notes: [
    ["warn", "NAV là của lần chốt gần nhất", "Các số tài sản và khoản vay là của hôm nay. Đừng trừ hai số khác ngày cho nhau."],
    ["warn", "Average coupon không phải lợi suất", "Coupon là lãi suất trên hợp đồng. Lợi suất phản ánh giá đã trả."],
    ["", "“bn” là tỷ đồng, đã làm tròn", "Dùng CSV khi cần đối chiếu hoặc trình bày số chính xác."],
    ["", "Phải thu, phải trả nằm ngoài NAV", "Nhưng có mặt trong dòng tiền ở Liquidity."],
    ["", "Báo cáo cho bên ngoài", "Chỉ dùng số của ngày có nhãn Archive."]
  ],
  quiz: [
    { q: "Báo cáo hôm nay ghi Live. Có nên gửi cho đối tác?", o: ["Nên, số đã đúng", "Chờ chốt ngày, dùng bản ghi Archive"], a: 1, why: "Số Live còn thay đổi tới 23:59." },
    { q: "Cộng tay tài sản của từng danh mục lớn hơn Total assets trên Dashboard. Vì sao?", o: ["Hệ thống lỗi", "Cho vay nội bộ đã được loại trừ khi xem chung"], a: 1, why: "Một ghi chú trên Dashboard nêu số tiền đã loại." },
    { q: "Trang Liquidity có nhãn What-If applied. Nghĩa là gì?", o: ["Số đang theo giả định bạn chọn", "Có người vừa sửa dữ liệu"], a: 0, why: "What-If chỉ đổi cách tính trên màn hình của bạn, không lưu gì." }
  ]
};
