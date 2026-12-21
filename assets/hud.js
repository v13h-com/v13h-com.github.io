/* TVS-PMS operations simulator — HUD engine.
 *
 * Each page loads this file, then its own scene file, which calls
 * HUD.boot(scene). The engine builds the top bar and the bento HUD, then
 * plays the scene's steps: every step switches module states
 * (STANDBY / READY -> ACTIVE -> DONE, or ALERT), types its terminal lines,
 * streams its events into the log, lights its nodes in the rotating
 * knowledge graph, and redraws the live-data card. Everything is derived
 * from the step index, so jumping to any step replays state deterministically.
 *
 * Plain ES5-style browser script, no dependencies, works from file://.
 */
(function () {
  'use strict';

  var PAGES = [
    { href: 'index.html', code: '00', vi: 'Toàn cảnh', en: 'Mission Control' },
    { href: 'registry.html', code: '01', vi: 'Khai báo', en: 'Registry' },
    { href: 'trading.html', code: '02', vi: 'Nhập giao dịch', en: 'Trade Entry' },
    { href: 'control.html', code: '03', vi: 'Kiểm soát', en: 'Approvals' },
    { href: 'limits.html', code: '04', vi: 'Hạn mức', en: 'Risk Limits' },
    { href: 'financing.html', code: '05', vi: 'Tiền & tài trợ', en: 'Cash & Borrowing' },
    { href: 'eod.html', code: '06', vi: 'Chốt ngày', en: 'EOD Batch' }
  ];

  var ROLES = {
    maker: { code: 'M', name: 'maker', vi: 'Người lập', color: '#4fc3ff',
      can: 'Khai báo Entities, Portfolios, Assets; nhập phiếu ở Trade Entry, chạy What-If; Submit / Cancel phiếu của mình; lập Facilities, khoản vay GNN, cầm cố; Bulk Import.' },
    checker: { code: 'C', name: 'checker', vi: 'Người kiểm soát', color: '#3ddc84',
      can: 'Approve / Reject phiếu, tài sản, facility, khoản vay; Settle; Reverse phiếu đã thanh toán — không bao giờ trên mục do chính mình lập.' },
    accountant: { code: 'AC', name: 'accountant', vi: 'Kế toán', color: '#ffc04d',
      can: 'Cash accounts; vốn vào/ra, thu/chi, chuyển khoản; Receivables & Payables; Settle phiếu; Repay khoản vay.' },
    risk: { code: 'RK', name: 'risk_management', vi: 'Quản lý rủi ro', color: '#ff6b7a',
      can: 'Risk Limits (hai người: một người lập, người khác duyệt); xếp hạng tín nhiệm; Override vi phạm kèm lý do.' },
    exco: { code: 'EX', name: 'exco', vi: 'Ban điều hành', color: '#9a86e6',
      can: 'Chỉ xem: Dashboard, Positions, Cash, Liquidity, Exposure & Limits, Risk Limits, Reports.' },
    admin: { code: 'A', name: 'admin', vi: 'Quản trị hệ thống', color: '#f47c22',
      can: 'Users, roles, mật khẩu tạm, mở khoá, quyền danh mục, Sessions, EOD Batch. Vẫn không được tự duyệt mục của mình.' },
    system: { code: 'SYS', name: 'system', vi: 'Hệ thống tự động', color: '#76a2db',
      can: 'Chạy chốt ngày lúc 23:59 ICT, chạy bù ngày bị lỡ khi khởi động; là maker của phiếu đáo hạn do EOD tạo.' }
  };

  /* Knowledge graph: roles, screens (menu labels as in the app), engines, books. */
  var NODES = [
    ['maker', 'maker', 'role'], ['checker', 'checker', 'role'], ['accountant', 'accountant', 'role'],
    ['risk', 'risk_management', 'role'], ['exco', 'exco', 'role'], ['admin', 'admin', 'role'], ['system', 'system · EOD', 'role'],
    ['dashboard', 'Dashboard', 'screen'], ['positions', 'Positions', 'screen'], ['tradeentry', 'Trade Entry', 'screen'],
    ['blotter', 'Blotter', 'screen'], ['approvals', 'Approvals', 'screen'], ['cash', 'Cash', 'screen'],
    ['receivables', 'Receivables & Payables', 'screen'], ['registry', 'Registry', 'screen'], ['facilities', 'Facilities', 'screen'],
    ['borrowing', 'Borrowing', 'screen'], ['liquidity', 'Liquidity', 'screen'], ['exposure', 'Exposure & Limits', 'screen'],
    ['risklimits', 'Risk Limits', 'screen'], ['reports', 'Reports', 'screen'], ['imports', 'Bulk Import', 'screen'],
    ['users', 'Users', 'screen'], ['eodbatch', 'EOD Batch', 'screen'],
    ['pricing', 'Pricing quote', 'engine'], ['whatif', 'What-If', 'engine'], ['gate', 'Limit gate', 'engine'],
    ['recon', 'Reconciliation', 'engine'],
    ['posledger', 'Position ledger', 'data'], ['cashledger', 'Cash ledger', 'data'], ['audit', 'Audit log', 'data'],
    ['archive', 'Parquet archive', 'data'], ['nav', 'NAV', 'data']
  ];
  var EDGES = [
    ['maker', 'registry'], ['maker', 'tradeentry'], ['maker', 'imports'], ['maker', 'facilities'], ['maker', 'borrowing'],
    ['checker', 'approvals'], ['checker', 'blotter'], ['checker', 'registry'], ['checker', 'facilities'], ['checker', 'borrowing'],
    ['accountant', 'cash'], ['accountant', 'receivables'], ['accountant', 'approvals'], ['accountant', 'registry'],
    ['risk', 'risklimits'], ['risk', 'exposure'], ['risk', 'approvals'], ['risk', 'registry'],
    ['exco', 'dashboard'], ['exco', 'reports'], ['exco', 'exposure'], ['admin', 'users'], ['admin', 'eodbatch'],
    ['system', 'eodbatch'], ['tradeentry', 'pricing'], ['tradeentry', 'whatif'], ['whatif', 'gate'], ['gate', 'risklimits'],
    ['approvals', 'gate'], ['approvals', 'posledger'], ['approvals', 'cashledger'], ['cash', 'cashledger'],
    ['receivables', 'cashledger'], ['borrowing', 'cashledger'], ['facilities', 'borrowing'], ['registry', 'tradeentry'],
    ['imports', 'registry'], ['imports', 'tradeentry'], ['posledger', 'positions'], ['positions', 'dashboard'],
    ['cashledger', 'liquidity'], ['posledger', 'exposure'], ['exposure', 'risklimits'], ['liquidity', 'dashboard'],
    ['eodbatch', 'nav'], ['nav', 'dashboard'], ['eodbatch', 'archive'], ['archive', 'reports'], ['eodbatch', 'recon'],
    ['recon', 'posledger'], ['recon', 'cashledger'], ['approvals', 'audit'], ['blotter', 'audit'], ['tradeentry', 'blotter'],
    ['eodbatch', 'gate'], ['users', 'audit'], ['liquidity', 'borrowing'], ['exposure', 'dashboard'], ['cash', 'approvals'],
    ['registry', 'audit'], ['risklimits', 'audit']
  ];
  var GROUP_COLOR = { screen: '#4fc3ff', engine: '#9a86e6', data: '#3ddc84' };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /* ------------------------------------------------------------------ */
  /* Top bar                                                              */
  /* ------------------------------------------------------------------ */
  function buildTop(page) {
    var top = document.getElementById('top');
    if (!top) return;
    var links = PAGES.map(function (p) {
      return '<a href="' + p.href + '"' + (p.href === page ? ' class="on"' : '') + '><span>' + p.code + '</span>' + p.vi + '</a>';
    }).join('');
    top.className = 'topbar';
    top.innerHTML =
      '<a class="brand" href="index.html"><img src="assets/tvs-logomark.svg" alt="TVS">' +
      '<div><div class="t1">TVS-PMS</div><div class="t2">OPS SIMULATOR · HƯỚNG DẪN VẬN HÀNH</div></div></a>' +
      '<nav class="nav">' + links + '</nav>' +
      '<div class="clock">SIM <b id="simClock">--:--</b> ICT<br><span id="realClock"></span></div>';
    function tickReal() {
      var el = document.getElementById('realClock');
      if (!el) return;
      try {
        el.textContent = 'LIVE ' + new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh' });
      } catch (e) { el.textContent = 'LIVE ' + new Date().toLocaleTimeString(); }
    }
    tickReal();
    setInterval(tickReal, 1000);
  }

  /* ------------------------------------------------------------------ */
  /* Knowledge graph (canvas, pseudo-3D sphere)                           */
  /* ------------------------------------------------------------------ */
  function Graph(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.angle = 0;
    this.target = null;
    this.tilt = 0.38;
    this.active = {};
    this.path = [];
    this.hover = null;
    this.byId = {};
    var n = NODES.length, golden = Math.PI * (3 - Math.sqrt(5)), self = this;
    this.nodes = NODES.map(function (d, i) {
      var y = 1 - (i + 0.5) * 2 / n, r = Math.sqrt(1 - y * y), th = i * golden;
      var node = { id: d[0], label: d[1], group: d[2], x: Math.cos(th) * r, y: y * 0.92, z: Math.sin(th) * r };
      node.color = d[2] === 'role' ? ROLES[d[0]].color : GROUP_COLOR[d[2]];
      self.byId[d[0]] = node;
      return node;
    });
    this.edges = EDGES.map(function (e) { return [self.byId[e[0]], self.byId[e[1]]]; });
    canvas.addEventListener('mousemove', function (ev) {
      var rect = canvas.getBoundingClientRect(), mx = ev.clientX - rect.left, my = ev.clientY - rect.top, best = null, bd = 14 * 14;
      self.nodes.forEach(function (nd) {
        if (nd.sx === undefined) return;
        var dx = nd.sx - mx, dy = nd.sy - my, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = nd; }
      });
      self.hover = best;
      canvas.style.cursor = best ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', function () { self.hover = null; });
  }
  Graph.prototype.setActive = function (ids, focus) {
    var self = this;
    this.active = {};
    (ids || []).forEach(function (id) { if (self.byId[id]) self.active[id] = true; });
    this.path = (ids || []).map(function (id) { return self.byId[id]; }).filter(Boolean);
    this.pulseStart = performance.now();
    var f = this.byId[focus] || this.path[1] || this.path[0];
    if (f) this.target = Math.atan2(f.x, f.z);
  };
  Graph.prototype.draw = function (now, dt) {
    var c = this.c, ctx = this.ctx, dpr = window.devicePixelRatio || 1;
    var w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // rotation: ease toward the focus node, then drift
    if (this.target !== null) {
      var diff = this.target - this.angle;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.angle += diff * Math.min(1, dt * 0.0035);
      if (Math.abs(diff) < 0.01) this.target = null;
    } else {
      this.angle += dt * 0.00012;
    }
    var a = this.angle, ca = Math.cos(a), sa = Math.sin(a), t = this.tilt + Math.sin(now * 0.0002) * 0.06;
    var ct = Math.cos(t), st = Math.sin(t);
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.38, f = 3.2;

    // HUD rings
    ctx.lineWidth = 1;
    for (var k = 0; k < 3; k++) {
      ctx.strokeStyle = 'rgba(79,195,255,' + (0.08 + k * 0.03) + ')';
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * (1.05 + k * 0.12), R * (1.05 + k * 0.12) * Math.abs(st) * 0.9 + 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.0003);
    ctx.strokeStyle = 'rgba(244,124,34,0.25)';
    ctx.setLineDash([4, 10]);
    ctx.beginPath(); ctx.arc(0, 0, R * 1.32, 0, Math.PI * 1.2); ctx.stroke();
    ctx.restore();
    ctx.setLineDash([]);

    // project
    this.nodes.forEach(function (n) {
      var x1 = n.x * ca - n.z * sa, z1 = n.x * sa + n.z * ca;
      var y2 = n.y * ct - z1 * st, z2 = n.y * st + z1 * ct;
      var s = f / (f - z2);
      n.sx = cx + x1 * R * s; n.sy = cy + y2 * R * s; n.depth = z2; n.scale = s;
    });

    var act = this.active, anyActive = this.path.length > 0;
    // edges
    this.edges.forEach(function (e) {
      var p = e[0], q = e[1], on = act[p.id] && act[q.id];
      var depth = (p.depth + q.depth) / 2;
      var alpha = on ? 0.85 : (anyActive ? 0.06 : 0.12) + (depth + 1) * 0.05;
      ctx.strokeStyle = on ? 'rgba(244,160,80,' + alpha + ')' : 'rgba(79,195,255,' + alpha + ')';
      ctx.lineWidth = on ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(q.sx, q.sy); ctx.stroke();
    });

    // packets along the step's path
    var path = this.path;
    for (var i = 0; i + 1 < path.length; i++) {
      var p0 = path[i], p1 = path[i + 1];
      for (var j = 0; j < 2; j++) {
        var u = ((now * 0.00055) + j * 0.5 + i * 0.17) % 1;
        var px = p0.sx + (p1.sx - p0.sx) * u, py = p0.sy + (p1.sy - p0.sy) * u;
        ctx.fillStyle = '#ffd2a8';
        ctx.shadowColor = '#f47c22'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(px, py, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.strokeStyle = 'rgba(244,124,34,0.35)';
      ctx.setLineDash([3, 5]);
      ctx.beginPath(); ctx.moveTo(p0.sx, p0.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke();
      ctx.setLineDash([]);
    }

    // nodes, back to front
    var sorted = this.nodes.slice().sort(function (m, n) { return m.depth - n.depth; });
    var pulse = ((now - (this.pulseStart || 0)) % 1600) / 1600, hover = this.hover;
    sorted.forEach(function (n) {
      var on = act[n.id], r = (n.group === 'role' ? 6 : n.group === 'screen' ? 4.5 : 4) * n.scale;
      var alpha = on ? 1 : (anyActive ? 0.35 : 0.6) + (n.depth + 1) * 0.18;
      ctx.globalAlpha = Math.min(1, alpha);
      if (on) {
        ctx.strokeStyle = n.color; ctx.globalAlpha = 1 - pulse; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(n.sx, n.sy, r + 4 + pulse * 16, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1; ctx.shadowColor = n.color; ctx.shadowBlur = 22;
      }
      ctx.fillStyle = n.color;
      ctx.beginPath();
      if (n.group === 'engine') { // diamond
        ctx.moveTo(n.sx, n.sy - r * 1.3); ctx.lineTo(n.sx + r * 1.3, n.sy); ctx.lineTo(n.sx, n.sy + r * 1.3); ctx.lineTo(n.sx - r * 1.3, n.sy);
      } else if (n.group === 'data') { // square
        ctx.rect(n.sx - r, n.sy - r, r * 2, r * 2);
      } else {
        ctx.arc(n.sx, n.sy, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      if (on && n.group === 'role') {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(n.sx, n.sy, r + 2, 0, Math.PI * 2); ctx.stroke();
      }
      var showLabel = on || n === hover || n.depth > (anyActive ? 0.7 : 0.35);
      if (showLabel) {
        ctx.globalAlpha = on || n === hover ? 1 : (anyActive ? 0.35 : 0.55);
        ctx.font = (on ? '600 12px ' : '11px ') + '"Cascadia Mono", Consolas, monospace';
        var tw = ctx.measureText(n.label).width, lx = n.sx + r + 6, ly = n.sy + 4;
        if (on) {
          ctx.fillStyle = 'rgba(3,9,19,0.85)';
          ctx.fillRect(lx - 4, ly - 12, tw + 8, 17);
          ctx.strokeStyle = n.color; ctx.lineWidth = 1;
          ctx.strokeRect(lx - 4, ly - 12, tw + 8, 17);
        }
        ctx.fillStyle = on ? '#fff' : '#9fb4cf';
        ctx.fillText(n.label, lx, ly);
      }
      ctx.globalAlpha = 1;
    });
  };

  /* ------------------------------------------------------------------ */
  /* Data card blocks                                                     */
  /* ------------------------------------------------------------------ */
  var prevValues = {};
  var gaugeValues = {};

  function renderBlocks(el, blocks) {
    if (!blocks) return;
    if (!Array.isArray(blocks)) blocks = [blocks];
    el.innerHTML = '';
    blocks.forEach(function (b) {
      var div = document.createElement('div');
      div.className = 'blk fade-in';
      var html = b.title ? '<h4>' + b.title + '</h4>' : '';
      var key = b.title || b.kind;
      if (b.kind === 'fields') {
        html += '<table class="kv">' + b.rows.map(function (r) {
          var k = key + '|' + r[0], cls = r[2] || '';
          if (prevValues[k] !== undefined && prevValues[k] !== r[1] && cls.indexOf('new') < 0) cls += ' new';
          if (prevValues[k] === undefined && b.fresh) cls += ' new';
          prevValues[k] = r[1];
          return '<tr class="' + cls + '"><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>';
        }).join('') + '</table>';
      } else if (b.kind === 'state') {
        html += '<div class="states">' + b.states.map(function (s, i) {
          var sep = i ? '<span class="arrow">' + (b.sep || '→') + '</span>' : '';
          return sep + '<span class="stt ' + (s[1] || '') + '">' + s[0] + '</span>';
        }).join('') + '</div>' + (b.note ? '<div class="gl" style="margin-top:8px;color:var(--muted);font-size:12.5px">' + b.note + '</div>' : '');
      } else if (b.kind === 'gauge') {
        html += '<div class="gauge"><svg viewBox="0 0 120 120" data-g="' + key + '"></svg><div><div class="gv"></div><div class="gl">' + (b.label || '') + '</div><div class="gl">' + (b.sub || '') + '</div></div></div>';
      } else if (b.kind === 'kpis') {
        html += '<div class="kpis">' + b.items.map(function (it) {
          var k = key + '|' + it[0], cls = it[3] || '';
          if (prevValues[k] !== undefined && prevValues[k] !== it[1]) cls += ' new';
          prevValues[k] = it[1];
          return '<div class="kpi ' + cls + '"><div class="kl">' + it[0] + '</div><div class="kv2">' + it[1] + '</div><div class="kd">' + (it[2] || '&nbsp;') + '</div></div>';
        }).join('') + '</div>';
      } else if (b.kind === 'checks') {
        html += '<ul class="checks">' + b.items.map(function (it) {
          return '<li class="' + it[1] + '"><span>' + it[0] + '</span></li>';
        }).join('') + '</ul>';
      } else if (b.kind === 'bars') {
        html += '<div class="bars">' + b.items.map(function (it) {
          return '<div class="row"><span>' + it[0] + '</span><span>' + it[2] + '</span></div>' +
            '<div class="track ' + (it[3] || '') + '"><i data-w="' + Math.min(100, it[1] * 100) + '"></i>' +
            (it[4] !== undefined ? '<b style="left:' + Math.min(100, it[4] * 100) + '%"></b>' : '') + '</div>';
        }).join('') + '</div>';
      } else if (b.kind === 'html') {
        html += b.html;
      }
      div.innerHTML = html;
      el.appendChild(div);
      if (b.kind === 'gauge') animateGauge(div, key, b);
    });
    setTimeout(function () {
      $all('.track i', el).forEach(function (i) { i.style.width = i.getAttribute('data-w') + '%'; });
    }, 40);
  }

  function gaugeColor(v, warn) { return v >= 1 ? '#ff4d5e' : v >= warn ? '#ffc04d' : '#4fc3ff'; }
  function arcPath(v) {
    var start = Math.PI * 0.75, sweep = Math.PI * 1.5 * Math.max(0, Math.min(v, 1.2) / 1.2);
    var r = 48, cx = 60, cy = 60, end = start + sweep;
    var x1 = cx + r * Math.cos(start), y1 = cy + r * Math.sin(start), x2 = cx + r * Math.cos(end), y2 = cy + r * Math.sin(end);
    return 'M' + x1.toFixed(2) + ' ' + y1.toFixed(2) + ' A' + r + ' ' + r + ' 0 ' + (sweep > Math.PI ? 1 : 0) + ' 1 ' + x2.toFixed(2) + ' ' + y2.toFixed(2);
  }
  function animateGauge(div, key, b) {
    var svg = $('svg', div), out = $('.gv', div), from = gaugeValues[key] || 0, to = b.value, warn = b.warn || 0.8, t0 = performance.now();
    gaugeValues[key] = to;
    var markA = Math.PI * 0.75 + Math.PI * 1.5 * (warn / 1.2), markB = Math.PI * 0.75 + Math.PI * 1.5 * (1 / 1.2);
    function mark(ang, col) {
      return '<line x1="' + (60 + 40 * Math.cos(ang)) + '" y1="' + (60 + 40 * Math.sin(ang)) + '" x2="' + (60 + 56 * Math.cos(ang)) + '" y2="' + (60 + 56 * Math.sin(ang)) + '" stroke="' + col + '" stroke-width="2"/>';
    }
    function frame(now) {
      var p = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - p, 3), v = from + (to - from) * e, col = gaugeColor(v, warn);
      svg.innerHTML =
        '<path d="' + arcPath(1.2) + '" stroke="rgba(255,255,255,0.08)" stroke-width="9" fill="none" stroke-linecap="round"/>' +
        '<path d="' + arcPath(v) + '" stroke="' + col + '" stroke-width="9" fill="none" stroke-linecap="round" style="filter:drop-shadow(0 0 6px ' + col + ')"/>' +
        mark(markA, '#ffc04d') + mark(markB, '#ff4d5e') +
        '<text x="60" y="66" text-anchor="middle" fill="#fff" font-family="Consolas,monospace" font-size="17" font-weight="700">' + Math.round(v * 100) + '%</text>';
      out.textContent = b.text || '';
      out.style.color = col;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /* Engine                                                               */
  /* ------------------------------------------------------------------ */
  function boot(scene) {
    buildTop(scene.page);
    var hud = document.getElementById('hud');
    var modCode = function (n) { return '<span class="id">' + n + '</span>'; };
    hud.innerHTML =
      '<section class="hero">' +
        '<div class="code">' + scene.code + '</div>' +
        '<div class="grow"><h1>' + scene.title + '<span class="en">' + scene.en + '</span></h1><p>' + scene.subtitle + '</p></div>' +
        '<div class="controls">' +
          '<button class="btn primary" data-act="play">❚❚ Tạm dừng</button>' +
          '<button class="btn" data-act="prev">◀ Bước trước</button>' +
          '<button class="btn" data-act="next">Bước sau ▶</button>' +
          '<button class="btn" data-act="restart">↺ Chạy lại</button>' +
          '<div class="speed"><button class="btn sm" data-speed="0.5">0.5×</button><button class="btn sm on" data-speed="1">1×</button><button class="btn sm" data-speed="2">2×</button><button class="btn sm" data-speed="4">4×</button></div>' +
          '<div class="overall"><i id="overall"></i></div>' +
        '</div>' +
      '</section>' +
      '<div class="bento">' +
        '<section class="panel a-brief">' + '<div class="ph">' + modCode('MOD.01') + 'Mission brief<span class="r" id="briefCount"></span></div><div class="brief" id="brief"></div></section>' +
        '<section class="panel a-graph"><div class="ph">' + modCode('MOD.02') + 'Knowledge graph<span class="r">rê chuột lên nút để xem tên</span></div><div class="graph-box"><canvas id="graph"></canvas></div>' +
          '<div class="legend"><span><i style="background:#f47c22"></i>Vai trò</span><span><i style="background:#4fc3ff"></i>Màn hình (menu)</span><span><i style="background:#9a86e6;border-radius:0;transform:rotate(45deg)"></i>Bộ máy tính</span><span><i style="background:#3ddc84;border-radius:0"></i>Sổ / dữ liệu</span></div></section>' +
        '<section class="panel a-actor"><div class="ph">' + modCode('MOD.03') + 'Operator<span class="r"><span class="dot"></span></span></div><div class="actor" id="actor"></div></section>' +
        '<section class="panel a-steps"><div class="ph">' + modCode('MOD.04') + 'Process pipeline<span class="r" id="stepsCount"></span></div><ol class="steps" id="steps"></ol></section>' +
        '<section class="panel a-data"><div class="ph">' + modCode('MOD.05') + 'Live data<span class="r">minh hoạ</span></div><div id="data"></div></section>' +
        '<section class="panel a-mods"><div class="ph">' + modCode('MOD.06') + 'Module status<span class="r">' + scene.modules.length + ' modules</span></div><div class="mods" id="mods"></div>' +
          '<div class="statuslegend"><span class="chip STANDBY">STANDBY</span><span class="chip READY">READY</span><span class="chip ACTIVE">ACTIVE</span><span class="chip DONE">DONE</span><span class="chip ALERT">ALERT</span><span class="chip LOCKED">LOCKED</span></div></section>' +
        '<section class="panel a-term"><div class="ph">' + modCode('MOD.07') + 'Terminal<span class="r">tvs-pms@ops</span></div><div class="term" id="term"></div></section>' +
        '<section class="panel a-log"><div class="ph">' + modCode('MOD.08') + 'Event stream · Audit<span class="r" id="logCount">0</span></div><ul class="log" id="log"></ul></section>' +
      '</div>' +
      '<div class="overlay" id="overlay"><div class="box panel"><h3>MISSION COMPLETE</h3><p id="ovText"></p><div class="controls">' +
        '<button class="btn" data-act="restart">↺ Xem lại</button>' +
        (scene.next ? '<a class="btn primary" href="' + scene.next.href + '">Chương tiếp: ' + scene.next.label + ' ▶</a>' : '') +
        '<button class="btn" data-act="close">Đóng</button></div></div></div>';

    var steps = scene.steps, N = steps.length;
    var els = {
      brief: $('#brief'), briefCount: $('#briefCount'), actor: $('#actor'), steps: $('#steps'), stepsCount: $('#stepsCount'),
      data: $('#data'), mods: $('#mods'), term: $('#term'), log: $('#log'), logCount: $('#logCount'), overall: $('#overall'),
      overlay: $('#overlay'), sim: $('#simClock'), play: $('[data-act="play"]')
    };
    var graph = new Graph($('#graph'));

    // pipeline list
    els.steps.innerHTML = steps.map(function (s, i) {
      return '<li data-i="' + i + '"><span class="n">' + pad(i + 1) + '</span><span class="t">' + s.title +
        '<small>' + (s.screen || '') + '</small></span><span class="s">·</span><span class="bar"><i></i></span></li>';
    }).join('');
    $all('li', els.steps).forEach(function (li) {
      li.addEventListener('click', function () { jump(+li.getAttribute('data-i')); setPlaying(true); });
    });

    // modules
    els.mods.innerHTML = scene.modules.map(function (m) {
      return '<div class="mod" id="mod-' + m.id + '"><div class="ml">' + m.label + '</div><div class="mr">' + (m.route || '') + '</div><div class="st"><span class="chip"></span></div></div>';
    }).join('');

    var st = { i: 0, elapsed: 0, playing: true, speed: 1, lines: [], li: 0, ci: 0, acc: 0, logs: [], logNext: 0, logTotal: 0, done: false };
    var modState = {};

    function statesAt(idx) {
      var s = {};
      scene.modules.forEach(function (m) { s[m.id] = m.init || 'STANDBY'; });
      for (var k = 0; k <= idx; k++) {
        var set = steps[k].mods || {};
        Object.keys(s).forEach(function (id) { if (s[id] === 'ACTIVE' && !set[id]) s[id] = 'DONE'; });
        Object.keys(set).forEach(function (id) { s[id] = set[id]; });
      }
      return s;
    }

    function paintModules(idx) {
      var next = statesAt(idx);
      scene.modules.forEach(function (m) {
        var el = document.getElementById('mod-' + m.id), v = next[m.id];
        if (modState[m.id] !== v) {
          el.className = 'mod ' + v;
          var chip = $('.chip', el);
          chip.className = 'chip ' + v;
          chip.textContent = v;
        }
      });
      modState = next;
    }

    function parseLine(line) {
      var m = /^(cmd|ok|warn|err|info|dim|sep)\|/.exec(line);
      return m ? { cls: m[1], text: line.slice(m[0].length) } : { cls: '', text: line };
    }

    function lastData(idx) {
      for (var k = idx; k >= 0; k--) if (steps[k].data) return steps[k].data;
      return scene.data || null;
    }

    function addLog(entry, instant) {
      var li = document.createElement('li');
      var role = ROLES[entry[1]];
      li.className = entry[0];
      li.innerHTML = '<span class="tm">' + entry[3] + '</span><span><span class="who" style="color:' + (role ? role.color : '') + '">' +
        (role ? role.code : entry[1]).toUpperCase() + '</span>' + entry[2] + '</span>';
      if (instant) li.style.animation = 'none';
      els.log.appendChild(li);
      while (els.log.children.length > 80) els.log.removeChild(els.log.firstChild);
      els.log.scrollTop = els.log.scrollHeight;
      st.logTotal++;
      els.logCount.textContent = st.logTotal + ' events';
    }

    function flash(sel) {
      var p = $(sel);
      if (!p) return;
      p.classList.add('flash');
      setTimeout(function () { p.classList.remove('flash'); }, 900);
    }

    function enter(idx, replay) {
      var s = steps[idx];
      st.i = idx; st.elapsed = 0; st.done = false;
      // brief
      els.briefCount.textContent = 'STEP ' + pad(idx + 1) + '/' + pad(N);
      els.brief.innerHTML = '<div class="fade-in"><div class="brief-step">BƯỚC ' + pad(idx + 1) + (s.phase ? ' · ' + s.phase : '') + '</div>' +
        '<h2>' + s.title + '</h2>' +
        (s.screen ? '<div class="screen">MENU ▸ <b>' + s.screen + '</b>' + (s.route ? ' &nbsp;<span style="color:var(--dim)">' + s.route + '</span>' : '') + '</div>' : '') +
        '<div class="desc">' + s.desc + '</div>' + (s.why ? '<div class="why">' + s.why + '</div>' : '') + '</div>';
      // actor
      var r = ROLES[s.actor] || ROLES.system;
      var guard = s.guard ? '<div class="guard ' + (s.guardLevel || '') + '">' + s.guard + '</div>' : '';
      els.actor.innerHTML = '<div class="avatar fade-in" style="color:' + r.color + ';border-color:' + r.color + '">' + r.code + '</div>' +
        '<div class="fade-in"><div class="nm" style="color:' + r.color + '">' + r.name + '</div><div class="vi">' + r.vi + '</div></div>' +
        '<div class="can">' + r.can + '</div>' + guard;
      // pipeline
      $all('li', els.steps).forEach(function (li, k) {
        li.className = k < idx ? 'done' : k === idx ? 'cur' : '';
        $('.s', li).textContent = k < idx ? 'DONE' : k === idx ? 'RUN' : '·';
        $('.bar i', li).style.width = '0%';
      });
      var cur = els.steps.children[idx];
      els.steps.scrollTop = Math.max(0, cur.offsetTop - els.steps.clientHeight / 2 + cur.clientHeight / 2);
      els.stepsCount.textContent = pad(idx) + '/' + pad(N) + ' DONE';
      // modules, graph, data
      paintModules(idx);
      graph.setActive(s.nodes, s.focus);
      renderBlocks(els.data, s.data || (replay ? lastData(idx) : null));
      // terminal
      st.lines = (['sep|── ' + pad(idx + 1) + ' · ' + (s.screen || s.title) + ' ──']).concat(s.term || []).map(parseLine);
      st.li = 0; st.ci = 0; st.acc = 0;
      // log
      st.logs = (s.log || []).map(function (e) { return [e[0], e[1], e[2], s.at || '--:--']; });
      st.logNext = 0;
      if (s.at) els.sim.textContent = s.at;
      ['.a-brief', '.a-actor', '.a-data'].forEach(flash);
    }

    function jump(idx) {
      idx = Math.max(0, Math.min(N - 1, idx));
      els.overlay.classList.remove('on');
      els.term.innerHTML = '';
      els.log.innerHTML = '';
      st.logTotal = 0;
      prevValues = {};
      for (var k = 0; k < idx; k++) {
        (steps[k].log || []).forEach(function (e) { addLog([e[0], e[1], e[2], steps[k].at || '--:--'], true); });
      }
      if (idx > 0) {
        var pd = lastData(idx - 1);
        if (pd) renderBlocks(document.createElement('div'), pd); // seed diff memory
      }
      enter(idx, true);
    }

    function typeTick(dt) {
      var rate = 0.075 * st.speed; // chars per ms for commands
      st.acc += dt;
      while (st.li < st.lines.length) {
        var line = st.lines[st.li];
        if (!line.el) {
          var div = document.createElement('div');
          div.className = line.cls;
          els.term.appendChild(div);
          line.el = div;
        }
        var cps = line.cls === 'cmd' ? rate : rate * 3.5;
        var need = 1 / cps;
        if (st.acc < need) break;
        var n = Math.min(line.text.length - st.ci, Math.floor(st.acc / need));
        st.acc -= n * need;
        st.ci += n;
        line.el.textContent = line.text.slice(0, st.ci);
        if (st.ci >= line.text.length) {
          st.li++; st.ci = 0;
          st.acc -= 120 / st.speed; // short pause between lines
        } else break;
      }
      var caret = $('.caret', els.term);
      if (caret) caret.parentNode.removeChild(caret);
      var last = els.term.lastChild;
      if (last) { var c = document.createElement('span'); c.className = 'caret'; last.appendChild(c); }
      while (els.term.children.length > 220) els.term.removeChild(els.term.firstChild);
      els.term.scrollTop = els.term.scrollHeight;
    }

    function setPlaying(p) {
      st.playing = p;
      els.play.textContent = p ? '❚❚ Tạm dừng' : '▶ Chạy';
    }

    function finish() {
      st.done = true;
      setPlaying(false);
      $all('li', els.steps).forEach(function (li) { li.className = 'done'; $('.s', li).textContent = 'DONE'; });
      els.stepsCount.textContent = pad(N) + '/' + pad(N) + ' DONE';
      var s = statesAt(N - 1);
      Object.keys(s).forEach(function (id) { if (s[id] === 'ACTIVE') s[id] = 'DONE'; });
      scene.modules.forEach(function (m) {
        var el = document.getElementById('mod-' + m.id);
        el.className = 'mod ' + s[m.id];
        var chip = $('.chip', el); chip.className = 'chip ' + s[m.id]; chip.textContent = s[m.id];
      });
      $('#ovText').innerHTML = scene.outro || 'Đã chạy hết quy trình.';
      els.overlay.classList.add('on');
    }

    var last = performance.now();
    function frame(now) {
      var dt = Math.min(100, now - last);
      last = now;
      graph.draw(now, dt);
      if (st.playing && !st.done) {
        var s = steps[st.i], dur = (s.dur || scene.dur || 8000);
        st.elapsed += dt * st.speed;
        typeTick(dt);
        var p = Math.min(1, st.elapsed / dur);
        var bar = $('.bar i', els.steps.children[st.i]);
        if (bar) bar.style.width = (p * 100) + '%';
        els.overall.style.width = (((st.i + p) / N) * 100) + '%';
        while (st.logNext < st.logs.length && st.elapsed >= dur * (st.logNext + 1) / (st.logs.length + 1)) {
          addLog(st.logs[st.logNext]); st.logNext++;
        }
        if (p >= 1 && st.li >= st.lines.length && st.logNext >= st.logs.length) {
          if (st.i + 1 < N) enter(st.i + 1); else finish();
        }
      }
      requestAnimationFrame(frame);
    }

    // controls
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-act],[data-speed]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      if (b.hasAttribute('data-speed')) {
        st.speed = +b.getAttribute('data-speed');
        $all('[data-speed]').forEach(function (x) { x.classList.toggle('on', x === b); });
      } else if (act === 'play') {
        if (st.done) { jump(0); setPlaying(true); } else setPlaying(!st.playing);
      } else if (act === 'next') { if (st.i + 1 < N) jump(st.i + 1); else finish(); }
      else if (act === 'prev') { jump(st.i - 1); }
      else if (act === 'restart') { jump(0); setPlaying(true); }
      else if (act === 'close') { els.overlay.classList.remove('on'); }
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
      if (ev.key === ' ') { ev.preventDefault(); setPlaying(!st.playing); }
      else if (ev.key === 'ArrowRight') { if (st.i + 1 < N) jump(st.i + 1); }
      else if (ev.key === 'ArrowLeft') { jump(st.i - 1); }
    });

    // boot sequence
    var bootEl = document.createElement('div');
    bootEl.className = 'boot';
    bootEl.innerHTML = '<pre id="bootTxt"></pre>';
    document.body.appendChild(bootEl);
    var bootLines = [
      '> TVS-PMS OPS SIMULATOR v1.0',
      '> loading chapter ' + scene.code + ' · ' + scene.en.toUpperCase(),
      '> mounting ' + scene.modules.length + ' modules ......... OK',
      '> knowledge graph ' + NODES.length + ' nodes / ' + EDGES.length + ' links .. OK',
      '> maker-checker guard ............ ARMED',
      '> ' + N + ' steps queued — HUD ONLINE'
    ];
    var bi = 0, bootTxt = $('#bootTxt');
    (function bootStep() {
      if (bi < bootLines.length) {
        bootTxt.textContent += bootLines[bi++] + '\n';
        setTimeout(bootStep, 140);
      } else {
        setTimeout(function () {
          bootEl.classList.add('off');
          setTimeout(function () { bootEl.parentNode && bootEl.parentNode.removeChild(bootEl); }, 600);
        }, 250);
      }
    })();

    jump(0);
    setPlaying(!scene.paused);
    requestAnimationFrame(frame);
  }

  window.HUD = { boot: boot, ROLES: ROLES, PAGES: PAGES };
})();
