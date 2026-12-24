window.GUIDE.roles.admin = {
  name: "Admin", vi: "Quản trị viên",
  short: "Quản lý người dùng, vai trò, quyền danh mục, phiên đăng nhập và chốt cuối ngày.",
  mission: "Bạn giữ cho đúng người làm đúng việc và mỗi ngày được chốt đúng hạn. Bạn cũng mở được màn hình của maker và checker, nhưng vẫn không duyệt được mục do mình nhập.",
  can: ["Tạo người dùng, đổi vai trò, cấp lại mật khẩu, mở khoá", "Cấp và gỡ quyền danh mục", "Kết thúc phiên đăng nhập", "Chạy và kiểm tra chốt ngày", "Làm thay maker hoặc checker khi cần", "Duyệt hạn mức rủi ro do người khác lập"],
  cannot: ["Ghi tiền ở Cash, tạo công nợ (chỉ kế toán)", "Override hạn mức (chỉ quản lý rủi ro)", "Tự đổi vai trò, tự cấp lại mật khẩu, tự khoá tài khoản mình", "Duyệt mục do chính mình nhập", "Xoá người dùng"],
  daily: [
    ["Đầu ngày", "<b>EOD Batch</b>: ngày làm việc trước đã <b>Closed</b> chưa", "eod"],
    ["Đầu ngày", "Có lỗi thì đọc lý do, xử lý, chạy lại trước giờ giao dịch", "eod"],
    ["Khi có yêu cầu", "Tạo người dùng, cấp quyền, mở khoá", "user"],
    ["Hằng tháng", "Rà danh sách người dùng: ai nghỉ việc, ai đổi nhiệm vụ", "roles"]
  ],
  tasks: [
    { id: "user", group: "Người dùng", title: "Tạo người dùng mới", when: "có nhân sự mới cần dùng hệ thống.",
      steps: [
        ["users.new", "Users, bấm New user", "Kiểm tra trước xem người này đã có tài khoản chưa."],
        ["user-new.who", "Nhập tên đăng nhập, họ tên, e-mail", "Tên đăng nhập gắn vĩnh viễn với mọi thứ người đó làm. Một người một tài khoản."],
        ["user-new.roles", "Chọn vai trò", "Chỉ chọn vai trò thực sự cần."],
        ["user-new.go", "Bấm Create user", "<em>Mật khẩu tạm chỉ hiện một lần.</em> Gửi riêng cho người dùng; họ phải đổi ở lần đăng nhập đầu."]
      ],
      then: "Cấp quyền danh mục. Thiếu bước này, người dùng thấy mọi màn hình trống." },
    { id: "access", group: "Người dùng", title: "Cấp quyền danh mục", when: "sau khi tạo người dùng, hoặc khi mở danh mục mới.",
      steps: [
        ["user.access", "Mở người dùng, bấm Portfolio access", "Exco và admin thấy mọi danh mục, không cần cấp."],
        ["access.form", "Chọn danh mục và mức quyền", "Quyền bao gồm mọi sổ của danh mục, kể cả sổ thêm sau."],
        ["access.go", "Bấm Save access", "Có hiệu lực ngay."],
        ["access.table", "Kiểm tra bảng quyền hiện có", "Gỡ quyền tại đây khi không còn cần."]
      ] },
    { id: "roles", group: "Người dùng", title: "Đổi vai trò, cấp lại mật khẩu, khoá", when: "người dùng đổi nhiệm vụ, quên mật khẩu, bị khoá hoặc nghỉ việc.", words: "unlock mở khoá reset mật khẩu nghỉ việc deactivate",
      steps: [
        ["users.table", "Bấm tên người dùng", "Bảng cho biết trạng thái và lần đăng nhập cuối."],
        ["user.roles", "Đổi vai trò, bấm Save roles", "Có hiệu lực ở lần bấm tiếp theo của người đó."],
        ["user.reset", "Quên mật khẩu: Reset password", "Người dùng bị đăng xuất; mật khẩu tạm hiện một lần."],
        ["user.account", "Mở khoá hoặc ngừng hoạt động", "<b>Unlock</b> khi sai mật khẩu 5 lần. <b>Deactivate</b> khi nghỉ việc: đăng xuất ngay ở mọi nơi. Tài khoản không bao giờ bị xoá."]
      ] },
    { id: "sessions", group: "Người dùng", title: "Kết thúc một phiên đăng nhập", when: "mất máy, hoặc nghi có người dùng tài khoản của người khác.",
      steps: [
        ["sessions.table", "Mở Sessions", "Ai đang đăng nhập, từ đâu, từ khi nào."],
        ["sessions.out", "Bấm Sign out ở phiên đó", "Người đó bị đăng xuất ở lần bấm tiếp theo. Nghi lộ mật khẩu thì Reset password luôn."]
      ] },
    { id: "eod", group: "Vận hành", title: "Kiểm tra và chạy chốt ngày", when: "mỗi sáng; chạy tay khi lần tự động thất bại.", words: "end of day close chốt cuối ngày",
      steps: [
        ["eod.history", "EOD Batch, xem History", "Dòng của ngày làm việc trước phải là <b>Closed</b>. Hệ thống tự chạy lúc 23:59 và chạy bù ngày bị lỡ khi khởi động."],
        ["eod.history", "Nếu thất bại, mở Steps", "Đọc bước lỗi và lý do. Thường gặp: danh mục thiếu tài khoản nhận mặc định, hoặc một số tổng không khớp."],
        ["eod.run", "Sửa nguyên nhân, chọn đúng ngày", "Ngày chốt theo thứ tự, không nhảy cóc, không ở tương lai, không vào ngày nghỉ."],
        ["eod.go", "Bấm Run the close", "Thất bại thì ngày đó hoàn toàn chưa thay đổi; chạy lại được. Chạy lại ngày đã chốt chỉ là kiểm tra kho lưu trữ còn khớp."]
      ],
      tips: [["danger", "<b>Không chạy chốt hôm nay khi còn đang giao dịch</b>Phiếu nhập sau đó sẽ rơi vào ngày đã đóng. Để 23:59 hệ thống tự chạy."]] },
    { id: "limit", group: "Vận hành", title: "Duyệt hạn mức thay quản lý rủi ro", when: "chỉ có một quản lý rủi ro, và người đó là người lập hạn mức.",
      steps: [
        ["limits.row", "Risk Limits, tìm dòng Waiting for approval", "Đối chiếu với quyết định hạn mức đã ký."],
        ["limits.approve", "Bấm Approve", "Hạn mức có hiệu lực."]
      ] }
  ],
  notes: [
    ["danger", "Tách nhiệm vụ", "Tránh giao một người cả maker và checker. Hệ thống vẫn chặn tự duyệt, nhưng hai người như vậy có thể duyệt chéo cho nhau."],
    ["danger", "Mật khẩu tạm hiện đúng một lần", "Lỡ đóng trang thì Reset password để lấy mật khẩu khác. Không gửi vào nhóm chat chung."],
    ["warn", "Cần ít nhất hai người ở mỗi khâu duyệt", "Nếu chỉ có một checker, người đó Reverse phiếu thì không ai duyệt được phiếu đối ứng, trừ bạn."],
    ["warn", "Sáng nào cũng xem EOD Batch", "Một ngày chưa chốt sẽ giữ lại mọi ngày sau nó."],
    ["warn", "Lịch ngày lễ", "Hệ thống dựa vào danh sách ngày lễ đã nạp. Khi có thông báo nghỉ bù hoặc đổi lịch, báo bộ phận kỹ thuật cập nhật trước ngày đó."],
    ["", "Quản trị viên cuối cùng", "Hệ thống không cho gỡ vai trò hoặc khoá quản trị viên cuối cùng. Nên có hai quản trị viên."],
    ["", "Mọi thao tác đều được ghi lại", "Ai, khi nào, giá trị trước và sau, kể cả các lần bị từ chối."]
  ],
  quiz: [
    { q: "Người dùng mới đăng nhập được nhưng không thấy vị thế nào. Thiếu gì?", o: ["Vai trò", "Quyền danh mục", "Đổi mật khẩu"], a: 1, why: "Vai trò mở màn hình, quyền danh mục mở dữ liệu." },
    { q: "Kế toán nghỉ phép, cần ghi một khoản chi ở Cash. Bạn làm được không?", o: ["Được, admin làm được mọi thứ", "Không; cần một người khác có vai trò accountant"], a: 1, why: "Chỉ kế toán ghi sổ tiền. Hãy chuẩn bị người thay thế có vai trò accountant." },
    { q: "Nhân viên nghỉ việc. Làm gì với tài khoản?", o: ["Xoá", "Deactivate", "Đổi tên cho người mới dùng"], a: 1, why: "Lịch sử giao dịch gắn với tài khoản, nên chỉ ngừng hoạt động; người mới có tài khoản riêng." }
  ]
};
