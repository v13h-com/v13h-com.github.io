/* TVS-PMS role guide: builds every page from the content files (assets/data/*.js) and the pictures
   (assets/shots.js). Works from file:// — nothing is sent anywhere; ticks stay in this browser. */
(function () {
  "use strict";
  var G = window.GUIDE, SHOTS = window.GUIDE_SHOTS || {}, ROLES = G.roles;
  var ORDER = ["maker", "checker", "accountant", "risk", "exco", "admin"];
  var page = document.body.getAttribute("data-page");
  var main = document.querySelector("main");

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (attrs[k] === false || attrs[k] == null) return;
      e.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }
  function load(k) { try { return JSON.parse(localStorage.getItem("tvsPmsRoleGuide." + k) || "{}"); } catch (e) { return {}; } }
  function save(k, v) { try { localStorage.setItem("tvsPmsRoleGuide." + k, JSON.stringify(v)); } catch (e) { /* storage off */ } }
  function plain(s) {
    return s.replace(/<[^>]+>/g, " ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  }
  function roleTag(r) { return '<span class="tag" data-role="' + r + '">' + (r === "system" ? "Hệ thống" : ROLES[r].name) + "</span>"; }
  function taskUrl(ref) { var p = ref.split("/"); return p[0] + ".html#" + p[1]; }
  function findTask(ref) {
    var p = ref.split("/");
    return ROLES[p[0]].tasks.filter(function (t) { return t.id === p[1]; })[0];
  }
  function h2(id, text) { return el("h2", { id: id }, text); }

  /* ---------- Header, side menu, search ---------- */
  function chrome() {
    var top = el("header", { "class": "topbar" },
      '<img src="assets/tvs-logomark.svg" alt=""><a class="brand" href="index.html">TVS-PMS</a>' +
      '<span class="sub">Hướng dẫn sử dụng theo vai trò</span>');
    var box = el("div", { "class": "search" }), input = el("input", {
      type: "search", placeholder: "Tôi muốn… (vd: nhập lệnh mua, trả nợ vay)", "aria-label": "Tìm việc cần làm" });
    var list = el("ul", { hidden: true });
    var all = [];
    ORDER.forEach(function (r) {
      ROLES[r].tasks.forEach(function (t) {
        all.push({ r: r, t: t, title: plain(t.title), text: plain(t.title + " " + t.when + " " + (t.words || "") + " " +
          t.steps.map(function (s) { return s[1]; }).join(" ")) });
      });
    });
    input.addEventListener("input", function () {
      var words = plain(input.value).split(/\s+/).filter(Boolean);
      list.innerHTML = "";
      list.hidden = !words.length;
      var hits = all.filter(function (x) { return words.every(function (w) { return x.text.indexOf(w) >= 0; }); });
      hits.sort(function (a, b) { return score(b) - score(a); });
      function score(x) { return words.filter(function (w) { return x.title.indexOf(w) >= 0; }).length; }
      hits.slice(0, 12).forEach(function (x) {
        add(list, el("li", {}, '<a href="' + x.r + ".html#" + x.t.id + '">' + roleTag(x.r) + "<span>" + x.t.title + "</span></a>"));
      });
      if (words.length && !hits.length) add(list, el("li", { "class": "none" }, "Không thấy việc nào khớp. Thử từ khác, ví dụ “thanh toán”, “cầm cố”, “hạn mức”."));
    });
    document.addEventListener("click", function (e) { if (!box.contains(e.target) || e.target.closest("li a")) list.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") list.hidden = true; });
    add(box, input, list); add(top, box);
    document.body.insertBefore(top, document.body.firstChild);

    var toc = document.getElementById("toc"), html = "<p>Bắt đầu</p>";
    function link(file, label, role) {
      var on = file === page + ".html";
      html += '<a href="' + file + '"' + (on ? ' aria-current="page"' : "") + ">" +
        (role ? '<span class="dot" data-role="' + role + '"></span>' : "") + "<span>" + label + "</span></a>";
      if (on) Array.prototype.forEach.call(main.querySelectorAll("h2[id]"), function (h) {
        html += '<a class="in" href="#' + h.id + '">' + h.textContent + "</a>";
      });
    }
    link("index.html", "Tổng quan"); link("basics.html", "Kiến thức chung"); link("workflows.html", "Quy trình phối hợp");
    html += "<p>Theo vai trò</p>";
    ORDER.forEach(function (r) { link(r + ".html", ROLES[r].name + "<small>" + ROLES[r].vi + "</small>", r); });
    toc.innerHTML = html;
    add(main, el("div", { "class": "footer" }, "Ảnh chụp lấy từ dữ liệu mẫu, không phải sổ thật. Nút và ô nhập giữ nguyên tiếng Anh như trên màn hình. " +
      "Hướng dẫn chi tiết từng màn hình có trong mục <b>Help</b> của ứng dụng."));
  }

  /* ---------- Task player ---------- */
  function player(role) {
    var tasks = ROLES[role].tasks, wrap = el("div"), seen = load("seen"), task, at = 0, whole = false, timer = null;
    var groups = [];
    tasks.forEach(function (t) { if (groups.indexOf(t.group) < 0) groups.push(t.group); });
    var picks = {};
    groups.forEach(function (g) {
      var row = add(el("div", { "class": "picker" }), el("span", { "class": "group" }, g));
      tasks.filter(function (t) { return t.group === g; }).forEach(function (t) {
        var b = el("button", { type: "button", "class": "pick", "aria-pressed": "false" }, t.title);
        b.addEventListener("click", function () { history.replaceState(null, "", "#" + t.id); open(t, 0); });
        picks[t.id] = b; add(row, b);
      });
      add(wrap, row);
    });
    var card = el("section", { "class": "card player", id: "player", "aria-label": "Hướng dẫn từng bước" });
    var head = el("header"), steps = el("ol", { "class": "steps" }), after = el("div", { "class": "after" });
    var bar = el("div", { "class": "screenbar" }), path = el("span", { "class": "path" }), who = el("span", { "class": "who" }, "Đăng nhập: " + ROLES[role].name);
    var zoomB = el("button", { type: "button", "class": "sp" }), openB = el("button", { type: "button" }, "Mở ảnh gốc");
    var stage = el("div", { "class": "stage" }), canvas = el("div", { "class": "canvas" }), img = el("img", { alt: "" });
    var spot = el("div", { "class": "spots" }), pins = el("div");
    var prev = el("button", { type: "button", "class": "btn" }, "← Trước"), next = el("button", { type: "button", "class": "btn primary" }, "Tiếp →");
    var auto = el("button", { type: "button", "class": "btn", "aria-pressed": "false" }, "Tự chạy"), prog = el("div", { "class": "bar" }, "<i></i>");
    var count = el("span", { "class": "muted small", "aria-live": "polite" });
    add(bar, path, who, zoomB, openB); add(canvas, img, spot, pins); add(stage, canvas);
    add(card, head, add(el("div", { "class": "play" }), steps, add(el("div", { "class": "screen" }), bar, stage)),
      add(el("div", { "class": "controls" }), prev, prog, count, auto, next), after);
    add(wrap, card);

    function ref() { return task.steps[at][0].split("."); }
    function around(boxes) {  // the box holding all of a mark's boxes
      var l = Math.min.apply(0, boxes.map(function (b) { return b[0]; })), t = Math.min.apply(0, boxes.map(function (b) { return b[1]; }));
      return [l, t, Math.max.apply(0, boxes.map(function (b) { return b[0] + b[2]; })) - l, Math.max.apply(0, boxes.map(function (b) { return b[1] + b[3]; })) - t];
    }
    function light(boxes) {  // everything outside the boxes is dimmed (even-odd path), each box is framed
      spot.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill-rule="evenodd" d="M0 0H100V100H0Z' +
        boxes.map(function (b) { return "M" + b[0] + " " + b[1] + "h" + b[2] + "v" + b[3] + "h-" + b[2] + "Z"; }).join("") + '"/></svg>' +
        boxes.map(function (b) { return '<i style="left:' + b[0] + "%;top:" + b[1] + "%;width:" + b[2] + "%;height:" + b[3] + '%"></i>'; }).join("");
    }
    function fit() {
      var shot = SHOTS[ref()[0]], m = around(shot.marks[ref()[1]]), W = stage.clientWidth, H = stage.clientHeight, ih = W * shot.h / shot.w;
      if (!W) return;
      var all = Math.min(1, H / ih), s = all, x, y;
      if (!whole) {
        var bw = m[2] * W / 100, bh = m[3] * ih / 100;
        s = Math.max(all, Math.min(W / (bw * 1.15 + 40), H / (bh * 1.2 + 60), Math.max(1.35, 1150 / W)));
      }
      var cx = (m[0] + m[2] / 2) * W / 100 * s, cy = (m[1] + m[3] / 2) * ih / 100 * s;
      x = W * s <= W ? (W - W * s) / 2 : Math.min(0, Math.max(W - W * s, W / 2 - cx));
      y = ih * s <= H ? 0 : Math.min(0, Math.max(H - ih * s, H / 2 - cy));
      canvas.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
      canvas.style.setProperty("--inv", String(1 / s));
    }
    function show(i) {
      at = i;
      var r = ref(), shot = SHOTS[r[0]], m = shot && shot.marks[r[1]];
      if (!m) { console.error("guide: missing mark " + r.join(".")); return; }
      var src = "assets/img/" + r[0] + ".webp";
      if (img.getAttribute("src") !== src) img.setAttribute("src", src);
      img.width = shot.w; img.height = shot.h;
      img.alt = "Màn hình " + shot.path + " — " + task.steps[i][1];
      path.textContent = shot.path.replace(/\/\d+(?=\/|$)/g, "/…");
      light(m);
      pins.innerHTML = "";
      task.steps.forEach(function (s, n) {
        var q = s[0].split(".");
        if (q[0] !== r[0] || (n !== i && task.steps[i][0] === s[0])) return;
        var b = SHOTS[q[0]].marks[q[1]][0], pin = el("button", { type: "button", "class": "pin" + (n === i ? " on" : ""), title: s[1], "aria-label": "Bước " + (n + 1) + ": " + s[1] }, String(n + 1));
        pin.style.left = b[0] + "%"; pin.style.top = b[1] + "%";
        pin.addEventListener("click", function () { stop(); show(n); });
        add(pins, pin);
      });
      Array.prototype.forEach.call(steps.children, function (li, n) {
        li.className = n === i ? "on" : n < i ? "past" : "";
        if (n === i) { li.firstChild.setAttribute("aria-current", "step"); steps.scrollTop = Math.max(0, li.offsetTop - 80); }
        else li.firstChild.removeAttribute("aria-current");
      });
      prev.disabled = i === 0;
      var last = i === task.steps.length - 1;
      next.textContent = last ? "Xem lại từ đầu" : "Tiếp →";
      prog.firstChild.style.width = 100 * (i + 1) / task.steps.length + "%";
      count.textContent = "Bước " + (i + 1) + "/" + task.steps.length;
      after.hidden = false;
      if (last && !seen[role + "/" + task.id]) { seen[role + "/" + task.id] = 1; save("seen", seen); picks[task.id].classList.add("seen"); }
      zoomB.textContent = whole ? "Phóng to chỗ cần bấm" : "Xem cả màn hình";
      fit();
    }
    function open(t, i) {
      stop(); task = t;
      Object.keys(picks).forEach(function (k) {
        picks[k].setAttribute("aria-pressed", String(k === t.id));
        picks[k].classList.toggle("seen", !!seen[role + "/" + k]);
      });
      head.innerHTML = "<h3>" + t.title + "</h3><p><b>Khi nào:</b> " + t.when + "</p>";
      steps.innerHTML = "";
      t.steps.forEach(function (s, n) {
        var li = el("li"), b = el("button", { type: "button" }, '<span class="n">' + (n + 1) + '</span><span><span class="t">' + s[1] + '</span><span class="d">' + s[2] + "</span></span>");
        b.addEventListener("click", function () { stop(); show(n); });
        add(steps, add(li, b));
        new Image().src = "assets/img/" + s[0].split(".")[0] + ".webp";
      });
      after.innerHTML = "";
      (t.tips || []).forEach(function (n) { add(after, el("div", { "class": "note " + n[0] }, n[1])); });
      if (t.then) add(after, el("div", { "class": "note ok" }, "<b>Việc tiếp theo</b>" + t.then));
      show(i || 0);
    }
    function stop() { clearInterval(timer); timer = null; auto.setAttribute("aria-pressed", "false"); auto.textContent = "Tự chạy"; }
    function go(d) { var n = at + d; if (n >= task.steps.length) n = 0; if (n >= 0) show(n); }
    prev.addEventListener("click", function () { stop(); go(-1); });
    next.addEventListener("click", function () { stop(); go(1); });
    auto.addEventListener("click", function () {
      if (timer) { stop(); return; }
      auto.setAttribute("aria-pressed", "true"); auto.textContent = "Dừng";
      timer = setInterval(function () { if (at === task.steps.length - 1) stop(); else go(1); }, 6000);
    });
    zoomB.addEventListener("click", function () { whole = !whole; show(at); });
    openB.addEventListener("click", function () { window.open("assets/img/" + ref()[0] + ".webp", "_blank"); });
    document.addEventListener("keydown", function (e) {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") { stop(); go(1); } else if (e.key === "ArrowLeft") { stop(); go(-1); }
    });
    window.addEventListener("resize", fit);
    function fromHash(scroll) {
      var id = location.hash.slice(1), t = tasks.filter(function (x) { return x.id === id; })[0];
      if (t) { open(t, 0); if (scroll) card.scrollIntoView(); }
      return !!t;
    }
    window.addEventListener("hashchange", function () { fromHash(true); });
    return { node: wrap, start: function () { if (!fromHash(false)) open(tasks[0], 0); else setTimeout(function () { card.scrollIntoView(); }, 60); } };
  }

  /* ---------- Shared blocks ---------- */
  function quiz(items) {
    var box = el("div", { "class": "quiz" }), right = 0, done = 0, score = el("p", { "class": "muted", "aria-live": "polite" }, "Chọn một đáp án cho mỗi tình huống.");
    items.forEach(function (q, n) {
      var fs = add(el("fieldset"), el("legend", {}, (n + 1) + ". " + q.q)), opts = el("div", { "class": "opts" }), why = el("div", { "class": "why note", hidden: true });
      q.o.forEach(function (text, k) {
        var b = el("button", { type: "button" }, text);
        b.addEventListener("click", function () {
          Array.prototype.forEach.call(opts.children, function (c, j) { c.disabled = true; if (j === q.a) c.classList.add("right"); });
          if (k === q.a) right++; else b.classList.add("wrong");
          done++;
          why.className = "why note " + (k === q.a ? "ok" : "danger");
          why.innerHTML = "<b>" + (k === q.a ? "Đúng" : "Chưa đúng") + "</b>" + q.why; why.hidden = false;
          score.textContent = "Đúng " + right + "/" + done + (done === items.length ? " — đã xong. Tải lại trang để làm lại." : "");
        });
        add(opts, b);
      });
      add(box, add(fs, opts, why));
    });
    return add(box, score);
  }
  function notes(list) {
    return add.apply(null, [el("div", { "class": "notes" })].concat(list.map(function (n) {
      return el("div", { "class": "note " + n[0] }, "<b>" + n[1] + "</b>" + n[2]);
    })));
  }
  function daily(role) {
    var today = new Date(), day = [today.getFullYear(), today.getMonth() + 1, today.getDate()].join("-");
    var key = "daily." + role, st = load(key);
    if (st.day !== day) st = { day: day };
    var card = el("section", { "class": "card" }), ul = el("ul", { "class": "checks" }), bar = el("div", { "class": "bar" }, "<i></i>"), label = el("span", { "class": "muted small" });
    var reset = el("button", { type: "button", "class": "btn" }, "Bỏ đánh dấu");
    function paint() {
      var n = 0;
      Array.prototype.forEach.call(ul.children, function (li, i) { var on = !!st[i]; li.classList.toggle("done", on); li.querySelector("input").checked = on; n += on; });
      bar.firstChild.style.width = 100 * n / ul.children.length + "%";
      label.textContent = n + "/" + ul.children.length + " việc hôm nay (đánh dấu tự xoá khi sang ngày mới, chỉ lưu trên máy này)";
      save(key, st);
    }
    ROLES[role].daily.forEach(function (d, i) {
      var li = el("li", {}, '<input type="checkbox" id="d' + i + '"><span class="when">' + d[0] + '</span><label class="what" for="d' + i + '">' + d[1] + "</label>" +
        (d[2] ? '<a href="#' + d[2] + '">Cách làm</a>' : "<span></span>"));
      li.querySelector("input").addEventListener("change", function () { if (this.checked) st[i] = 1; else delete st[i]; paint(); });
      add(ul, li);
    });
    reset.addEventListener("click", function () { st = { day: day }; paint(); });
    add(card, add(el("div", { "class": "checkhead" }), label, reset), bar, ul);
    paint();
    return card;
  }
  function matrix() {
    var card = el("div", { "class": "card scroll" }), t = el("table", { "class": "matrix" });
    t.innerHTML = "<thead><tr><th>Màn hình</th>" + ORDER.map(function (r) {
      return '<th><button type="button" data-role="' + r + '" data-k="' + r + '" aria-pressed="false">' + ROLES[r].name + "</button></th>";
    }).join("") + "</tr></thead><tbody>" + G.matrix.map(function (row) {
      return "<tr><td>" + row[0] + "</td>" + ORDER.map(function (r) {
        var v = row[1][r]; return '<td data-k="' + r + '" class="' + (!v ? "x" : v === "xem" ? "r" : "w") + '">' + (v || "—") + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody>";
    t.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var on = b.getAttribute("aria-pressed") !== "true", k = b.getAttribute("data-k");
      Array.prototype.forEach.call(t.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", String(on && x === b)); });
      t.classList.toggle("pick1", on);
      Array.prototype.forEach.call(t.querySelectorAll("td[data-k]"), function (x) { x.classList.toggle("off", on && x.getAttribute("data-k") !== k); });
    });
    return add(card, t);
  }

  /* ---------- Ticket simulator ---------- */
  function simulator() {
    var FLOW = ["Nháp", "Chờ duyệt", "Đã duyệt", "Đã thanh toán"], AMOUNT = 100349041, OPENING = 500000000;
    var st, as = "maker", card = el("section", { "class": "card" });
    function fresh() { return { s: "none", over: false, poor: false, waived: false, pos: 0, cash: OPENING, log: [] }; }
    function money(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ",") + " VND"; }
    function log(text, bad) { st.log.unshift('<li class="' + (bad ? "bad" : "") + '">' + text + "</li>"); }
    var ACTS = [
      ["maker", "Nhập và gửi duyệt", ["none", "rejected"], function () { st.s = "pending"; log("<b>Maker</b> bấm <b>Submit for approval</b>. Vị thế và tiền chưa đổi."); if (st.over) log("Hệ thống ghi cảnh báo vượt hạn mức, nhưng vẫn cho gửi.", true); }],
      ["maker", "Huỷ phiếu", ["pending"], function () { st = keep(fresh()); log("<b>Maker</b> huỷ phiếu đang chờ. Không có gì thay đổi trên sổ."); }],
      ["maker", "Tự duyệt phiếu của mình", ["pending"], function () { log("Bị từ chối: không ai được duyệt phiếu do chính mình nhập.", true); }],
      ["risk", "Override hạn mức", ["pending"], function () { if (!st.over) return log("Phiếu không vượt hạn mức nào, không có gì để override.", true); st.waived = true; log("<b>Risk</b> bấm <b>Override</b>, ghi lý do. Chỉ có hiệu lực cho phiếu này."); }],
      ["checker", "Duyệt", ["pending"], function () { if (st.over && !st.waived) return log("Bị chặn: phiếu làm hạn mức vượt ngưỡng. Cần Risk override hoặc maker giảm số lượng.", true); st.s = "approved"; st.pos = 1000; log("<b>Checker</b> bấm <b>Approve</b>. <b>Vị thế tăng 1,000 đơn vị</b>; tiền chưa chạy."); }],
      ["checker", "Từ chối", ["pending"], function () { st.s = "rejected"; log("<b>Checker</b> bấm <b>Reject</b> và ghi lý do. Maker nhập phiếu mới."); }],
      ["checker accountant", "Settle (thanh toán)", ["approved", "failed"], function () { if (st.poor) { st.s = "failed"; return log("Tài khoản không đủ tiền: không đồng nào chạy, phiếu chuyển <b>Settlement failed</b>. Vị thế giữ nguyên.", true); } st.s = "settled"; st.cash -= AMOUNT; log("Bấm <b>Settle</b>: <b>tiền rời tài khoản " + money(AMOUNT) + "</b>. Hoàn tất."); }],
      ["accountant", "Nạp tiền vào tài khoản", ["approved", "failed"], function () { st.poor = false; log("<b>Accountant</b> ghi <b>Capital in</b> hoặc chuyển tiền ở Cash. Giờ có thể Settle lại."); }],
      ["checker", "Reverse (đảo phiếu)", ["settled"], function () { st.s = "contra"; log("<b>Checker</b> bấm <b>Reverse</b>. Phiếu đối ứng được tạo, chờ <b>một người khác</b> duyệt và thanh toán để tiền và vị thế trở lại."); }]
    ];
    function keep(n) { n.over = st.over; n.poor = st.poor; n.log = st.log; return n; }
    function draw() {
      var idx = { none: 0, rejected: 1, pending: 1, approved: 2, failed: 3, settled: 3, contra: 3 }[st.s];
      var flow = FLOW.map(function (f, i) {
        var bad = (st.s === "rejected" && i === 1) || (st.s === "failed" && i === 3), text = f;
        if (st.s === "rejected" && i === 1) text = "Bị từ chối";
        if (st.s === "failed" && i === 3) text = "Thanh toán lỗi";
        if (st.s === "contra" && i === 3) text = "Đã đảo · chờ phiếu đối ứng";
        return '<li class="' + (bad ? "bad" : i < idx ? "past" : i === idx ? "on" : "") + '">' + text + "</li>";
      }).join("");
      card.innerHTML = '<div class="sim"><div><p class="muted" style="margin:0">Phiếu mua 1,000 trái phiếu, trị giá ' + money(AMOUNT) + ". Chọn bạn đang đóng vai ai, rồi thử bấm.</p>" +
        '<ol class="flow">' + flow + '</ol><div class="seg" role="group" aria-label="Đóng vai">' +
        ["maker", "checker", "accountant", "risk"].map(function (r) { return '<button type="button" data-role="' + r + '" data-as="' + r + '" aria-pressed="' + (as === r) + '">' + ROLES[r].name + "</button>"; }).join("") +
        '</div><div class="picker" data-acts></div><p><label><input type="checkbox" data-t="over"' + (st.over ? " checked" : "") + "> Phiếu này vượt hạn mức rủi ro</label> &nbsp; " +
        '<label><input type="checkbox" data-t="poor"' + (st.poor ? " checked" : "") + "> Tài khoản không đủ tiền</label></p>" +
        '<div class="effects"><div>Vị thế<b>' + String(st.pos).replace(/\B(?=(\d{3})+$)/g, ",") + " đơn vị</b></div><div>Tiền trong tài khoản<b>" + money(st.cash) + "</b></div></div></div>" +
        '<div><h3>Điều gì vừa xảy ra</h3><ol class="log" reversed aria-live="polite">' + (st.log.join("") || '<li class="muted">Bắt đầu với vai Maker: bấm “Nhập và gửi duyệt”.</li>') + '</ol><button type="button" class="btn" data-reset>Làm lại từ đầu</button></div></div>';
      var acts = card.querySelector("[data-acts]");
      ACTS.filter(function (a) { return a[0].split(" ").indexOf(as) >= 0; }).forEach(function (a) {
        var ok = a[2].indexOf(st.s) >= 0, b = el("button", { type: "button", "class": "btn" + (ok ? " primary" : ""), disabled: !ok, title: ok ? null : "Chưa làm được ở trạng thái này" }, a[1]);
        b.addEventListener("click", function () { a[3](); draw(); });
        add(acts, b);
      });
    }
    card.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-as")) { as = b.getAttribute("data-as"); draw(); }
      if (b.hasAttribute("data-reset")) { st = fresh(); as = "maker"; draw(); }
    });
    card.addEventListener("change", function (e) { var k = e.target.getAttribute("data-t"); if (k) { st[k] = e.target.checked; draw(); } });
    st = fresh(); draw();
    return card;
  }

  /* ---------- Pages ---------- */
  function rolePage(r) {
    var R = ROLES[r], p = player(r);
    document.body.setAttribute("data-role", r);
    add(main, el("section", { "class": "card hero" }, '<span class="tag">' + R.name + "</span><h1>" + R.vi + '</h1><p class="lead">' + R.mission + "</p>"),
      h2("scope", "Được làm gì, không được làm gì"),
      add(el("div", { "class": "two" }), el("section", { "class": "card" }, '<h3>Được làm</h3><ul class="ok"><li>' + R.can.join("</li><li>") + "</li></ul>"),
        el("section", { "class": "card" }, '<h3>Không được làm</h3><ul class="no"><li>' + R.cannot.join("</li><li>") + "</li></ul>")),
      h2("daily", "Việc trong ngày"), daily(r),
      h2("tasks", "Hướng dẫn từng bước"),
      el("p", { "class": "muted" }, "Chọn việc cần làm. Khung cam chỉ đúng chỗ cần nhìn trên màn hình thật. Bấm số trên ảnh, nút Tiếp, hoặc phím ← → để chuyển bước."),
      p.node, h2("notes", "Lưu ý quan trọng"), notes(R.notes), h2("quiz", "Tự kiểm tra"), quiz(R.quiz));
    return p.start;
  }
  function indexPage() {
    add(main, el("header", {}, "<h1>Bạn làm việc với vai trò nào?</h1><p class=\"lead\">Mỗi vai trò có một trang riêng: nhiệm vụ, việc trong ngày, hướng dẫn từng bước trên ảnh màn hình thật và các lưu ý. Một người có thể giữ nhiều vai trò; hãy đọc trang của từng vai trò.</p>"));
    var grid = el("div", { "class": "grid", style: "margin-top:20px" });
    ORDER.forEach(function (r) {
      add(grid, el("a", { "class": "card rolecard", href: r + ".html", "data-role": r }, "<b>" + ROLES[r].name + "</b> <span class=\"muted\">· " + ROLES[r].vi + "</span><p>" + ROLES[r].short + "</p><span class=\"small muted\">" + ROLES[r].tasks.length + " hướng dẫn từng bước</span>"));
    });
    add(main, grid,
      el("p", { "class": "note", style: "margin-top:16px" }, "<b>Mới dùng lần đầu?</b>Đọc <a href=\"basics.html\">Kiến thức chung</a> trước (đăng nhập, cách nhập lãi suất và giá, xử lý lỗi thường gặp), rồi mở trang vai trò của bạn. Không chắc ai phải làm gì? Xem <a href=\"workflows.html\">Quy trình phối hợp</a>. Vai trò <b>guest</b> chỉ xem Dashboard, Blotter và Help."),
      h2("simulator", "Thử vận hành một phiếu giao dịch"), simulator(),
      h2("matrix", "Ai dùng được màn hình nào"), el("p", { "class": "muted" }, "Bấm tên vai trò để làm nổi cột đó. Menu của bạn chỉ hiện các màn hình vai trò của bạn mở được."), matrix());
  }
  function workflowsPage() {
    var tabs = el("div", { "class": "tabs", role: "group", "aria-label": "Chọn quy trình" }), body = el("div"), cur = 0, at = 0, btns = [];
    function draw() {
      var w = G.workflows[cur];
      btns.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i === cur)); });
      body.innerHTML = "<h3 style=\"font-size:18px\">" + w.title + '</h3><p class="muted">' + w.why + "</p>";
      var ol = el("ol", { "class": "wf" });
      w.steps.forEach(function (s, i) {
        var li = el("li", { "data-role": s[0], "class": i === at ? "on" : i < at ? "past" : "" }, '<span class="n">' + (i + 1) + "</span><span>" + roleTag(s[0]) + "</span><span>" + s[1] + "</span>" +
          (s[2] ? '<a class="btn" href="' + taskUrl(s[2]) + '">Cách làm</a>' : "<span></span>"));
        li.addEventListener("click", function (e) { if (!e.target.closest("a")) { at = i; draw(); } });
        add(ol, li);
      });
      var back = el("button", { type: "button", "class": "btn", disabled: at === 0 }, "← Bước trước"), fwd = el("button", { type: "button", "class": "btn primary", disabled: at === w.steps.length - 1 }, "Bước tiếp →");
      back.addEventListener("click", function () { at--; draw(); }); fwd.addEventListener("click", function () { at++; draw(); });
      add(body, ol, add(el("div", { "class": "picker" }), back, fwd));
      (w.notes || []).forEach(function (n) { add(body, el("div", { "class": "note " + n[0], style: "margin-top:10px" }, n[1])); });
    }
    G.workflows.forEach(function (w, i) {
      var b = el("button", { type: "button", "class": "btn", "aria-pressed": "false" }, w.tab);
      b.addEventListener("click", function () { cur = i; at = 0; history.replaceState(null, "", "#" + w.id); draw(); });
      btns.push(b); add(tabs, b);
      if (location.hash === "#" + w.id) cur = i;
    });
    add(main, el("header", {}, "<h1>Quy trình phối hợp giữa các vai trò</h1><p class=\"lead\">Nhiều việc cần từ hai người trở lên. Chọn một tình huống để xem ai làm bước nào, theo thứ tự nào, và mở hướng dẫn chi tiết của bước đó.</p>"), tabs, body);
    draw();
  }
  function basicsPage() {
    add(main, el("header", {}, "<h1>Kiến thức chung cho mọi vai trò</h1><p class=\"lead\">Năm phút đọc trước khi dùng: đăng nhập, cách nhập số, nguyên tắc hai người, và cách xử lý khi hệ thống từ chối.</p>"),
      h2("signin", "Đăng nhập"), el("section", { "class": "card" }, G.basics.signin),
      h2("principles", "Năm nguyên tắc của hệ thống"), notes(G.basics.principles),
      h2("numbers", "Nhập số cho đúng"), el("div", { "class": "card scroll" }, G.basics.numbers),
      h2("practice", "Tập nhập số"), practice(),
      h2("trouble", "Khi gặp sự cố"));
    var f = el("input", { "class": "filter", type: "search", placeholder: "Gõ điều bạn thấy trên màn hình…", "aria-label": "Lọc sự cố" });
    var t = el("table", {}, "<thead><tr><th>Bạn thấy gì</th><th>Vì sao</th><th>Làm gì</th></tr></thead><tbody>" + G.basics.trouble.map(function (r) { return "<tr><td><b>" + r[0] + "</b></td><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>"; }).join("") + "</tbody>");
    var none = el("p", { "class": "muted", hidden: true }, "Không có mục nào khớp. Đọc kỹ dòng thông báo trên màn hình, hoặc hỏi quản trị viên.");
    f.addEventListener("input", function () {
      var w = plain(f.value).split(/\s+/).filter(Boolean), n = 0;
      Array.prototype.forEach.call(t.tBodies[0].rows, function (r) { var ok = w.every(function (x) { return plain(r.textContent).indexOf(x) >= 0; }); r.hidden = !ok; n += ok; });
      none.hidden = n > 0;
    });
    add(main, f, add(el("div", { "class": "card scroll" }), t, none), h2("words", "Từ hay gặp"),
      el("div", { "class": "card scroll" }, "<table><tbody>" + G.basics.words.map(function (w) { return "<tr><td><b>" + w[0] + "</b></td><td>" + w[1] + "</td></tr>"; }).join("") + "</tbody></table>"));
  }
  function practice() {
    var box = el("div", { "class": "try" });
    function item(title, hint, value, check) {
      var c = el("section", { "class": "card" }, "<h3>" + title + "</h3><p class=\"muted\" style=\"margin:0\">" + hint + "</p>");
      var i = el("input", { type: "text", inputmode: "decimal", placeholder: value, "aria-label": title }), o = el("output");
      i.addEventListener("input", function () { var v = i.value.trim(); if (!v) { o.innerHTML = ""; return; } var r = check(v); o.innerHTML = '<div class="note ' + (r[0] ? "ok" : "danger") + '">' + r[1] + "</div>"; });
      add(box, add(c, i, o));
    }
    item("Lãi suất 6,80 %/năm", "Gõ vào ô Coupon rate như trên form.", "Gõ ở đây", function (v) {
      if (v === "6.80" || v === "6.8") return [1, "Đúng. Hệ thống hiểu là 6.80%."];
      if (/^0?\.0?68/.test(v)) return [0, "Sai 100 lần: hệ thống sẽ hiểu là <strong>" + v + "%</strong>. Gõ theo phần trăm: 6.80."];
      if (v.indexOf(",") >= 0) return [0, "Dùng dấu chấm cho phần thập phân: 6.80. Dấu phẩy chỉ để ngăn hàng nghìn."];
      return [0, "Chưa đúng. Đáp án là 6.80."];
    });
    item("Giá clean 99,5 % mệnh giá", "Trái phiếu mệnh giá 100,000 VND. Gõ vào ô Clean price (VND per unit).", "Gõ ở đây", function (v) {
      var n = v.replace(/,(?=\d{3}(\D|$))/g, "");
      if (Number(n) === 99500) return [1, "Đúng: 99,500 VND cho một đơn vị."];
      if (v === "99.5" || v === "99,5") return [0, "Sai: đó là giá theo 100. Hệ thống cần số đồng cho <strong>một đơn vị</strong>: 99,500."];
      return [0, "Chưa đúng. 100,000 × 99.5% = 99,500."];
    });
    item("150 tỷ đồng", "Gõ vào ô Amount (VND).", "Gõ ở đây", function (v) {
      var n = v.replace(/,/g, "");
      if (n === "150000000000") return [1, "Đúng: 150,000,000,000 (150 và chín số 0)."];
      if (/^150+$/.test(n)) return [0, "Bạn đang gõ " + (n.length - 2) + " chữ số 0 sau số 15; 150 tỷ là 15 và mười số 0. Đọc lại theo từng nhóm ba số."];
      if (/\./.test(v)) return [0, "Đừng dùng dấu chấm ngăn hàng nghìn. Gõ liền, hoặc dùng dấu phẩy."];
      return [0, "Chưa đúng. Gõ 150000000000 hoặc 150,000,000,000."];
    });
    return box;
  }

  var start = null;
  if (ROLES[page]) start = rolePage(page);
  else ({ index: indexPage, workflows: workflowsPage, basics: basicsPage })[page]();
  chrome();
  if (start) start();
  if (location.hash && !start) { var tgt = document.getElementById(location.hash.slice(1)); if (tgt) tgt.scrollIntoView(); }
})();
