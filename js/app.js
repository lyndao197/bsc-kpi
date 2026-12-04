/* Giao diện prototype: mỗi màn là một hàm trả về HTML; sự kiện bắt qua data-action. */
(function () {
  const S = window.SEED;
  const $app = document.getElementById('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = () => Store.get();
  const ui = { step: 1, khoi: 'all', modal: null, toast: '' };

  const TYPE = { cong_don: 'Cộng dồn', ty_le: 'Tỷ lệ', dinh_tinh: 'Định tính' };
  const DIR = { up: '↑ Tăng là tốt', down: '↓ Giảm là tốt', done: 'Hoàn thành / chưa' };
  const RESP = { chua: 'Chờ phản hồi', chap_thuan: 'Chấp thuận', khieu_nai: 'Khiếu nại', tu_choi: 'Từ chối' };
  const BATCH = { soan: 'Đang soạn phân bổ', cho_phan_hoi: 'Chờ đơn vị phản hồi', kich_hoat: 'Đã kích hoạt' };

  function session() { const s = st().session; return { ...s, user: Store.user(s.userId), unit: Store.unit(s.unitId) }; }
  function go(route) { location.hash = route; }
  function commit(msg) { if (msg) Store.log(msg); Store.save(); render(); }
  function toast(t) { ui.toast = t; render(); setTimeout(() => { ui.toast = ''; render(); }, 2600); }

  /* ---------- Việc cần làm theo role ---------- */
  function tasksFor(role, unitId) {
    const s = st(), t = [];
    const r = s.responses[unitId];
    if (role === 'tcns') {
      if (s.batch.status === 'soan') t.push({ text: 'Phân bổ KPI cho ' + Store.receivers().length + ' đơn vị và công bố batch', go: '#/phan-bo', due: 'trong vòng 3 ngày' });
      const open = s.complaints.filter(c => !c.verdict).length;
      if (open) t.push({ text: open + ' khiếu nại phân bổ cần phán quyết', go: '#/khieu-nai', due: 'trong vòng 2 ngày' });
      if (s.batch.status === 'cho_phan_hoi') {
        if (Rules.readiness().every(x => x.ok)) t.push({ text: 'Đợt giao đã sẵn sàng: kích hoạt để sinh phiếu đơn vị', go: '#/phan-bo', due: 'hôm nay' });
        else t.push({ text: 'Theo dõi phản hồi các đơn vị', go: '#/phan-hoi', due: '' });
      }
    }
    if (role === 'ld_dh') {
      const n = Store.receivers().filter(u => s.responses[u.id].status === 'chap_thuan' && s.responses[u.id].approved === null).length;
      if (n) t.push({ text: n + ' phương án đơn vị chờ duyệt', go: '#/duyet-phuong-an', due: 'trong vòng 4 ngày' });
    }
    if (role === 'ld_dv' && r) {
      if (s.batch.status === 'cho_phan_hoi' && (r.status === 'chua' || r.approved === false)) t.push({ text: r.note ? 'Lập lại phương án: ' + r.note : 'Lập phương án và phản hồi KPI Đại học giao', go: '#/lap-phuong-an', due: 'trong vòng 3 ngày' });
      if (s.batch.status === 'kich_hoat') t.push({ text: 'Phân bổ tiếp KPI xuống cấp dưới', go: '#/phieu-don-vi', due: 'trong vòng 3 ngày' });
    }
    if (role === 'ql') {
      Object.entries(s.phieu).forEach(([uid, p]) => {
        if (p.unit === unitId && p.status === 'cho_duyet') t.push({ text: 'Duyệt phiếu KPI của ' + Store.user(uid).name, go: '#/duyet-phieu', due: 'trong vòng 2 ngày' });
      });
    }
    if (role === 'cn') {
      const p = s.phieu[s.session.userId];
      if (p && p.unit === unitId) {
        if (p.status === 'nhap' || p.status === 'tra_lai') t.push({ text: p.status === 'tra_lai' ? 'Sửa phiếu KPI bị trả lại: ' + p.reason : 'Hoàn thiện phiếu KPI cá nhân và gửi duyệt', go: '#/phieu-ca-nhan', due: 'trong vòng 4 ngày' });
        if (p.status === 'duyet') t.push({ text: 'Ký xác nhận phiếu KPI đã được duyệt', go: '#/phieu-ca-nhan', due: 'trong vòng 1 ngày' });
      }
    }
    return t;
  }

  function myRoles() { const s = session(); return s.user ? s.user.roles.filter(r => r.unit === s.unitId).map(r => r.role) : []; }
  function allTasks() { const s = session(); return myRoles().flatMap(r => tasksFor(r, s.unitId)); }

  /* ---------- Khung trang ---------- */
  function nav() {
    const roles = myRoles(), items = [['#/viec-can-lam', 'Việc cần làm']];
    if (roles.includes('tcns')) items.push(['#/phan-bo', 'Phân bổ KPI'], ['#/phan-hoi', 'Đơn vị & phản hồi'], ['#/khieu-nai', 'Khiếu nại phân bổ']);
    if (roles.includes('ld_dh')) items.push(['#/duyet-phuong-an', 'Duyệt phương án']);
    if (roles.includes('ld_dv')) items.push(['#/lap-phuong-an', 'Lập phương án'], ['#/phieu-don-vi', 'Phiếu đơn vị']);
    if (roles.includes('ql')) items.push(['#/duyet-phieu', 'Duyệt phiếu cá nhân']);
    if (roles.includes('cn')) items.push(['#/phieu-ca-nhan', 'Phiếu KPI của tôi']);
    items.push(['#/nhat-ky', 'Nhật ký']);
    const cur = location.hash;
    return items.map(([h, t]) => `<a href="${h}" class="nav-item${cur === h ? ' active' : ''}">${t}</a>`).join('');
  }

  /* ---------- Chuyển đổi tổ chức (đầu sidebar) ---------- */
  const svg = p => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const ICON = {
    school: svg('<path d="M4 21V10l8-5 8 5v11"/><path d="M9.5 21v-4.5h5V21"/><circle cx="12" cy="11" r="1.6"/><path d="M2.5 21h19"/>'),
    cap: svg('<path d="M2 9.5 12 4.5l10 5-10 5z"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5"/>'),
    bank: svg('<path d="M3 9 12 4l9 5"/><path d="M5.5 9.5v8M10 9.5v8M14 9.5v8M18.5 9.5v8"/><path d="M3 20.5h18"/>'),
    manage: svg('<path d="M4 7h9M19 7h1M4 17h2M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>'),
    check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
    chevron: svg('<path d="m6.5 9.5 5.5 5.5 5.5-5.5"/>')
  };
  const unitIcon = u => u.type === 'Đại học' ? ICON.cap : u.type === 'Trường thuộc' ? ICON.school : ICON.bank;

  function orgSwitcher() {
    const s = session();
    const ids = [...new Set(s.user.roles.map(r => r.unit))];
    const list = [s.unitId, ...ids.filter(id => id !== s.unitId)].map(id => Store.unit(id));
    return `<div class="org${ui.orgOpen ? ' open' : ''}">
      <button class="org-trigger" data-action="org-toggle" aria-haspopup="menu" aria-expanded="${ui.orgOpen ? 'true' : 'false'}">
        <span class="org-icon is-current">${unitIcon(s.unit)}</span>
        <span class="org-name">${esc(s.unit.name)}</span>
        <span class="org-chev">${ICON.chevron}</span>
      </button>
      ${ui.orgOpen ? `<div class="org-menu" role="menu">
        <div class="org-label">Chuyển đổi tổ chức</div>
        ${list.map(u => `<button class="org-item" role="menuitem" data-action="org-pick" data-unit="${u.id}">
          <span class="org-icon${u.id === s.unitId ? ' is-current' : ''}">${unitIcon(u)}</span>
          <span class="org-text"><b>${esc(u.name)}</b><span>${esc(u.type)} · Cấp ${u.level}</span></span>
          ${u.id === s.unitId ? `<span class="org-check">${ICON.check}</span>` : ''}
        </button>`).join('')}
        <div class="org-sep"></div>
        <button class="org-item org-manage" role="menuitem" data-action="switch">
          <span class="org-icon is-outline">${ICON.manage}</span><span class="org-text"><b>Quản lý tổ chức</b></span>
        </button>
      </div>` : ''}
    </div>`;
  }

  function shell(title, sub, body) {
    const s = session();
    return `
    <header class="topbar">
      <div class="brand">BSC/KPI <span class="muted">· Prototype</span></div>
      <div class="topbar-right">
        <span class="chip">${esc(S.period.name)}</span>
        <span class="who">${esc(s.user.name)}</span>
      </div>
    </header>
    <div class="layout">
      <aside class="sidebar">${orgSwitcher()}<nav class="nav">${nav()}</nav></aside>
      <main class="main">
        <div class="page-head"><div><h1>${title}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div></div>
        ${body}
      </main>
    </div>`;
  }

  /* ---------- Màn chọn đơn vị ---------- */
  function viewSelect() {
    const s = st(), uid = s.session.userId || S.users[0].id, user = Store.user(uid);
    const units = [...new Set(user.roles.map(r => r.unit))];
    return `
    <div class="center-wrap">
      <div class="select-card">
        <div class="demo-box">
          <label>Giả lập đăng nhập với tư cách
            <select data-action="pick-user">${S.users.map(u => `<option value="${u.id}" ${u.id === uid ? 'selected' : ''}>${esc(u.name)} – ${esc(u.title)}</option>`).join('')}</select>
          </label>
          <button class="btn btn-ghost" data-action="reset">Đặt lại dữ liệu demo</button>
        </div>
        <h1>Chọn đơn vị làm việc</h1>
        <p class="muted">Đơn vị bạn chọn quyết định dữ liệu và việc cần làm trong phiên này.</p>
        <div class="unit-list">
          ${units.map(id => {
            const u = Store.unit(id), roles = user.roles.filter(r => r.unit === id).map(r => r.role);
            const n = roles.flatMap(r => tasksFor(r, id)).length;
            return `<button class="unit-card" data-action="enter" data-unit="${id}">
              <span class="unit-icon" aria-hidden="true">${u.level === 0 ? 'ĐH' : u.khoi === 'Vận hành' ? 'VH' : 'HT'}</span>
              <span class="unit-text"><b>${esc(u.name)}</b><span class="muted">${esc(u.type)}${u.khoi ? ' · Khối ' + u.khoi : ''} · ${roles.map(r => S.roleNames[r]).join(', ')}</span></span>
              ${n ? `<span class="badge badge-warn">${n} việc chờ</span>` : '<span class="badge">Không có việc chờ</span>'}
              <span aria-hidden="true">›</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>`;
  }

  /* ---------- Việc cần làm ---------- */
  function viewTasks() {
    const t = allTasks();
    const body = t.length ? `<div class="task-list">${t.map(x => `<a class="task" href="${x.go}"><span>${esc(x.text)}</span>${x.due ? `<span class="badge badge-warn">${esc(x.due)}</span>` : ''}<span aria-hidden="true">›</span></a>`).join('')}</div>`
      : `<div class="empty">Không có việc đang chờ bạn ở đơn vị này. Thử đổi sang vai trò khác để đi tiếp luồng.</div>`;
    return shell('Việc cần làm', 'Trạng thái đợt giao: ' + BATCH[st().batch.status], body + flowHint());
  }

  function flowHint() {
    return `<details class="hint"><summary>Gợi ý đi hết luồng demo</summary><ol>
      <li>Nguyễn Thu Hà (Ban TCNS) · Đại học: Phân bổ KPI → Điền dữ liệu mẫu → Công bố batch.</li>
      <li>Lê Văn Hùng · Trường Kỹ thuật và Phạm Thị Lan · Ban TCKT: Lập phương án → Rà soát & gửi → Chấp thuận (hoặc thử Khiếu nại).</li>
      <li>Trần Minh Đức (Lãnh đạo ĐH): Duyệt phương án.</li>
      <li>Ban TCNS: Kích hoạt đợt giao.</li>
      <li>Đỗ Quang Minh (giảng viên): Phiếu KPI của tôi → Gửi duyệt; Lê Văn Hùng: Duyệt phiếu; Đỗ Quang Minh: Ký xác nhận.</li></ol></details>`;
  }

  /* ---------- Phân bổ KPI (Ban TCNS) ---------- */
  function viewAllocate() {
    const s = st(), locked = s.batch.status === 'kich_hoat';
    const us = Store.receivers().filter(u => ui.khoi === 'all' || u.khoi === ui.khoi);
    const ready = Rules.readiness(), unc = Rules.unclassified(), errs = Rules.kpiErrors();
    let rows = '';
    S.perspectives.forEach(p => {
      const objs = S.objectives.filter(o => o.p === p.id); if (!objs.length) return;
      rows += `<tr class="row-p"><th colspan="${6 + us.length}">▾ ${esc(p.name)}</th></tr>`;
      objs.forEach(o => {
        rows += `<tr class="row-o"><th colspan="${6 + us.length}">▾ ${esc(o.name)}</th></tr>`;
        S.kpis.filter(k => k.o === o.id).forEach(k => {
          const chk = Rules.checkKpi(k), keep = s.keep[k.id];
          rows += `<tr><th class="sticky kpi-cell"><b>${k.id}</b><span>${esc(k.name)}</span></th>
            <td>${TYPE[k.type]}<br><span class="muted small">${DIR[k.dir]}</span></td>
            <td class="num"><b>${esc(k.target)}${k.unit && k.unit !== 'Bài' ? k.unit : k.unit ? ' ' + k.unit : ''}</b><br><span class="muted small">TT ${k.weight}%</span></td>
            <td class="num"><button class="link" data-action="open-keep" data-kpi="${k.id}" ${locked ? 'disabled' : ''}>${keep.contrib ? esc(keep.target || '–') + ' · ' + esc(keep.contrib) + '%' : 'Không giữ'}</button></td>
            ${us.map(u => {
              const c = s.cells[k.id][u.id];
              return `<td><div class="cell cell-${c.cls || 'none'}">
                <select aria-label="Phân loại ${k.id} – ${esc(u.name)}" data-action="cls" data-kpi="${k.id}" data-unit="${u.id}" ${locked ? 'disabled' : ''}>
                  <option value="" ${!c.cls ? 'selected' : ''}>Chưa phân loại</option>
                  <option value="giao" ${c.cls === 'giao' ? 'selected' : ''}>Đã giao</option>
                  <option value="thamkhao" ${c.cls === 'thamkhao' ? 'selected' : ''}>Chỉ tham khảo</option></select>
                <span class="small">${c.target !== '' ? esc(c.target) + ' · đóng góp ' + esc(c.contrib || 0) + '%' : '<span class="muted">Chưa nhập chỉ tiêu</span>'}</span>
                <button class="link small" data-action="open-cell" data-kpi="${k.id}" data-unit="${u.id}">Xem chi tiết</button></div></td>`;
            }).join('')}
            <td class="num"><b>${esc(chk.sum)}</b><br><span class="muted small">đóng góp ${chk.contrib}%</span></td>
            <td class="${chk.ok ? 'ok' : 'bad'} small">${chk.ok ? '✓ ' : '✕ '}${esc(chk.msg)}</td></tr>`;
        });
      });
    });
    const canPublish = s.batch.status === 'soan' && unc === 0 && errs === 0;
    const canActivate = s.batch.status === 'cho_phan_hoi' && ready.every(x => x.ok);
    const body = `
      <div class="toolbar">
        <span class="badge ${s.batch.status === 'kich_hoat' ? 'badge-ok' : 'badge-warn'}">${BATCH[s.batch.status]}</span>
        <label>Khối <select data-action="khoi"><option value="all">Tất cả</option><option ${ui.khoi === 'Học thuật' ? 'selected' : ''}>Học thuật</option><option ${ui.khoi === 'Vận hành' ? 'selected' : ''}>Vận hành</option></select></label>
        <span class="grow"></span>
        ${s.batch.status === 'soan' ? '<button class="btn" data-action="fill-demo">Điền dữ liệu mẫu</button>' : ''}
        <button class="btn btn-primary" data-action="activate" ${canActivate ? '' : 'disabled'}>Kích hoạt đợt giao</button>
      </div>
      <div class="readiness">${ready.map(x => `<span class="${x.ok ? 'ok' : 'bad'}">${x.ok ? '✓' : '✕'} ${esc(x.text)}</span>`).join('')}</div>
      <div class="table-wrap"><table class="matrix">
        <thead><tr><th class="sticky">Khía cạnh / Mục tiêu / KPI</th><th>Loại · Chiều</th><th class="num">Chỉ tiêu cha</th><th class="num">Giữ lại tại cha</th>
        ${us.map(u => `<th>${esc(u.name)}<br><span class="muted small">Khối ${esc(u.khoi)}</span></th>`).join('')}<th class="num">TB / ∑</th><th>Kiểm tra</th></tr></thead>
        <tbody>${rows}</tbody></table></div>
      <div class="bottombar">
        <span><b class="${unc ? 'warn' : 'ok'}">${unc} chưa phân loại</b> · <b class="${errs ? 'bad' : 'ok'}">${errs} KPI còn lỗi</b></span>
        <span class="grow"></span>
        <button class="btn" data-action="save-alloc" ${locked ? 'disabled' : ''}>Lưu dữ liệu phân bổ</button>
        <button class="btn btn-primary" data-action="publish" ${canPublish ? '' : 'disabled'} title="${canPublish ? '' : 'Cần 0 ô chưa phân loại và 0 KPI lỗi'}">Công bố batch</button>
      </div>`;
    return shell('Phân bổ KPI', 'BSC cấp Đại học · Ma trận KPI × đơn vị nhận', body);
  }

  function modalCell() {
    const m = ui.modal, s = st(), k = Store.kpi(m.kpi);
    const isKeep = m.type === 'keep';
    const c = isKeep ? s.keep[k.id] : s.cells[k.id][m.unit];
    const title = isKeep ? 'Phần giữ lại tại cha' : 'Chi tiết KPI giao xuống';
    return `<div class="modal-bg"><div class="modal" role="dialog" aria-label="${title}">
      <h2>${title}</h2><p class="muted">${k.id} · ${esc(k.name)}${isKeep ? '' : ' → ' + esc(Store.unit(m.unit).name)}</p>
      <p class="small">Chỉ tiêu cha: <b>${esc(k.target)} ${esc(k.unit)}</b> · Loại ${TYPE[k.type]}</p>
      <div class="grid2">
        <label>Chỉ tiêu ${isKeep ? 'giữ lại' : 'đơn vị'}<input id="m-target" value="${esc(c.target)}" ${s.batch.status === 'kich_hoat' ? 'disabled' : ''}></label>
        <label>Đóng góp vào KPI cha (%)<input id="m-contrib" value="${esc(c.contrib)}" ${s.batch.status === 'kich_hoat' ? 'disabled' : ''}></label>
      </div>
      <p class="muted small">Tổng đóng góp của các đơn vị con và phần giữ lại phải bằng 100%. ${k.type === 'dinh_tinh' ? 'KPI định tính: chép nguyên nội dung chỉ tiêu cha.' : ''}</p>
      <div class="modal-foot"><button class="btn" data-action="close">Hủy</button><button class="btn btn-primary" data-action="save-modal" ${s.batch.status === 'kich_hoat' ? 'disabled' : ''}>Áp dụng</button></div>
    </div></div>`;
  }

  function fillDemo() {
    const s = st(), us = Store.receivers();
    const plan = {
      TC02: { TKT: ['giao', 0.9, 42], TYD: ['giao', 0.65, 30], TCKT: ['thamkhao', '', ''], TCNS: ['thamkhao', '', ''], keep: [0.6, 28] },
      KH01: { TKT: ['giao', 90, 50], TYD: ['giao', 90, 50], TCKT: ['thamkhao', '', ''], TCNS: ['thamkhao', '', ''] },
      KH03: { TKT: ['giao', 92, 50], TYD: ['giao', 92, 50], TCKT: ['thamkhao', '', ''], TCNS: ['thamkhao', '', ''] },
      KH04: { TKT: ['giao', 360, 64.3], TYD: ['giao', 200, 35.7], TCKT: ['thamkhao', '', ''], TCNS: ['thamkhao', '', ''] },
      QT01: { TKT: ['thamkhao', '', ''], TYD: ['thamkhao', '', ''], TCKT: ['thamkhao', '', ''], TCNS: ['giao', 'A: 100%; B: 85%', 100] },
      HH01: { TKT: ['giao', 80, 30], TYD: ['giao', 80, 20], TCKT: ['giao', 80, 20], TCNS: ['giao', 80, 30] }
    };
    S.kpis.forEach(k => {
      us.forEach(u => { const v = plan[k.id][u.id]; s.cells[k.id][u.id] = { cls: v[0], target: v[1], contrib: v[2] }; });
      const kp = plan[k.id].keep; s.keep[k.id] = kp ? { target: kp[0], contrib: kp[1] } : { target: '', contrib: '' };
    });
    commit('Ban TCNS điền dữ liệu phân bổ mẫu');
  }

  function autoPlan(unitId) {
    const s = st(), items = [];
    S.kpis.forEach(k => { const c = s.cells[k.id][unitId]; if (c.cls) items.push({ kpi: k.id, chon: c.cls, target: c.target, quydoi: '', bm: { giaithich: '', congviec: '', phutrach: '' } }); });
    const g = items.filter(i => i.chon === 'giao'), tw = g.reduce((a, i) => a + Store.kpi(i.kpi).weight, 0);
    let left = 85;
    g.forEach((i, idx) => { const v = idx === g.length - 1 ? left : Math.round(85 * Store.kpi(i.kpi).weight / tw); i.quydoi = v; left -= v; });
    return { items, muc2: [{ name: 'KPI nội bộ theo chức năng', weight: 10 }], muc3: [{ name: 'Công việc nội bộ khác', weight: 5 }] };
  }

  /* ---------- Đơn vị & phản hồi ---------- */
  function viewResponses() {
    const s = st();
    const rows = Store.receivers().map(u => {
      const r = s.responses[u.id], pl = r.plan ? Rules.checkPlan(r.plan) : null;
      return `<tr><th>${esc(u.name)}<br><span class="muted small">Khối ${esc(u.khoi)}</span></th>
        <td><span class="badge ${r.status === 'chap_thuan' ? 'badge-ok' : r.status === 'chua' ? '' : 'badge-bad'}">${RESP[r.status]}</span></td>
        <td class="num">${pl ? Math.round(pl.m1 * 10) / 10 + ' / ' + pl.m2 + ' / ' + pl.m3 : '–'}</td>
        <td class="num">${pl ? pl.total + '%' : '–'}</td>
        <td>${s.complaints.filter(c => c.unit === u.id && !c.verdict).length}</td>
        <td>${r.approved === true ? '<span class="ok">✓ Đã duyệt</span>' : r.approved === false ? '<span class="bad">Trả lại</span>' : '<span class="muted">Chưa duyệt</span>'}</td></tr>`;
    }).join('');
    return shell('Đơn vị & phản hồi', 'Trạng thái đợt giao: ' + BATCH[s.batch.status],
      `<div class="table-wrap"><table><thead><tr><th>Đơn vị</th><th>Phản hồi</th><th class="num">Tổng I / II / III</th><th class="num">Tổng trọng số</th><th>Khiếu nại mở</th><th>Đại học duyệt</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  }

  /* ---------- Khiếu nại phân bổ ---------- */
  function viewComplaints() {
    const s = st();
    const list = s.complaints.length ? s.complaints.map((c, i) => `<div class="card">
      <div class="card-head"><b>${esc(Store.unit(c.unit).name)}</b><span class="muted small">${esc(c.at)}</span></div>
      <p>${esc(c.reason)}</p>
      ${c.verdict ? `<p class="small"><b>Phán quyết:</b> ${c.verdict === 'giu' ? 'Giữ nguyên phân bổ' : 'Chấp nhận, đã sửa phân bổ'}</p>`
        : `<div class="row-actions"><button class="btn" data-action="verdict" data-i="${i}" data-v="giu">Giữ nguyên</button><button class="btn btn-primary" data-action="verdict" data-i="${i}" data-v="chap_nhan">Chấp nhận, sửa phân bổ</button></div>`}
    </div>`).join('') : '<div class="empty">Chưa có khiếu nại nào.</div>';
    return shell('Khiếu nại phân bổ', 'Còn khiếu nại mở thì chưa kích hoạt được đợt giao', list);
  }

  /* ---------- Lập phương án (lãnh đạo đơn vị) ---------- */
  function viewPlan() {
    const s = st(), unitId = s.session.unitId, r = s.responses[unitId];
    if (s.batch.status === 'soan') return shell('Lập phương án', '', '<div class="empty">Ban TCNS chưa công bố phân bổ. Chưa có KPI để lập phương án.</div>');
    if (!r.plan) { r.plan = autoPlan(unitId); Store.save(); }
    const ro = s.batch.status === 'kich_hoat' || (r.status === 'chap_thuan' && r.approved !== false) || r.status === 'khieu_nai';
    const pl = r.plan, chk = Rules.checkPlan(pl);
    const steps = ['Phân bổ', 'Hoàn thiện biểu mẫu', 'Rà soát & gửi'];
    let body = `<div class="steps">${steps.map((t, i) => `<button class="step${ui.step === i + 1 ? ' active' : ''}" data-action="step" data-n="${i + 1}">${i + 1}. ${t}</button>`).join('')}</div>`;
    if (r.note) body += `<div class="alert">${esc(r.note)}</div>`;
    if (ro) body += `<div class="alert alert-info">Phương án đang ở trạng thái <b>${RESP[r.status]}</b>${r.approved === true ? ', đã được Đại học duyệt' : ''}. Màn chỉ để xem.</div>`;
    if (ui.step === 1) {
      body += `<h2>Mục I · KPI Đại học giao</h2><div class="table-wrap"><table><thead><tr><th>KPI</th><th class="num">TT ĐH</th><th class="num">Chỉ tiêu đơn vị</th><th>Chọn</th><th class="num">Quy đổi (%)</th></tr></thead><tbody>
      ${pl.items.map((it, i) => { const k = Store.kpi(it.kpi); return `<tr><th><b>${k.id}</b> ${esc(k.name)}</th><td class="num">${k.weight}%</td><td class="num">${esc(it.target || '–')}</td>
        <td><select data-action="plan-chon" data-i="${i}" ${ro ? 'disabled' : ''}><option value="giao" ${it.chon === 'giao' ? 'selected' : ''}>Đã giao</option><option value="thamkhao" ${it.chon === 'thamkhao' ? 'selected' : ''}>Chỉ tham khảo</option></select></td>
        <td class="num"><input class="w80" data-action="plan-qd" data-i="${i}" value="${esc(it.quydoi)}" ${ro || it.chon !== 'giao' ? 'disabled' : ''}></td></tr>`; }).join('')}
      </tbody></table></div>
      ${['muc2', 'muc3'].map(m => `<h2>${m === 'muc2' ? 'Mục II · KPI nội bộ theo chức năng' : 'Mục III · KPI, công việc nội bộ khác'}</h2>
        <div class="table-wrap"><table><tbody>${pl[m].map((x, i) => `<tr><td><input data-action="m-name" data-m="${m}" data-i="${i}" value="${esc(x.name)}" ${ro ? 'disabled' : ''}></td><td class="num"><input class="w80" data-action="m-w" data-m="${m}" data-i="${i}" value="${esc(x.weight)}" ${ro ? 'disabled' : ''}> %</td><td><button class="link" data-action="m-del" data-m="${m}" data-i="${i}" ${ro ? 'disabled' : ''}>Xóa</button></td></tr>`).join('')}</tbody></table></div>
        <button class="btn" data-action="m-add" data-m="${m}" ${ro ? 'disabled' : ''}>+ Thêm KPI</button>`).join('')}`;
    } else if (ui.step === 2) {
      body += `<p class="muted">Biểu mẫu BM02/BM03 cho từng KPI Đã giao. Thiếu thông tin chỉ cảnh báo, không chặn gửi.</p>
      ${pl.items.filter(i => i.chon === 'giao').map(it => { const k = Store.kpi(it.kpi), i = pl.items.indexOf(it), full = it.bm.giaithich && it.bm.congviec && it.bm.phutrach;
        return `<div class="card"><div class="card-head"><b>${k.id} · ${esc(k.name)}</b><span class="badge ${full ? 'badge-ok' : 'badge-warn'}">${full ? 'Đã đủ' : 'Còn thiếu'}</span></div>
        <div class="grid3">${[['giaithich', 'D · Giải thích'], ['congviec', 'J · Công việc'], ['phutrach', 'K · Phụ trách']].map(([f, l]) => `<label>${l}<input data-action="bm" data-i="${i}" data-f="${f}" value="${esc(it.bm[f])}" ${ro ? 'disabled' : ''}></label>`).join('')}</div></div>`; }).join('')}`;
    } else {
      const missing = pl.items.filter(i => i.chon === 'giao' && !(i.bm.giaithich && i.bm.congviec && i.bm.phutrach)).length;
      body += `<div class="stats"><div class="stat"><span>Mục I</span><b>${Math.round(chk.m1 * 10) / 10}%</b></div><div class="stat"><span>Mục II</span><b>${chk.m2}%</b></div><div class="stat"><span>Mục III</span><b>${chk.m3}%</b></div><div class="stat"><span>Tổng</span><b>${chk.total}%</b></div></div>
      <h2>Điều kiện chốt phương án</h2><ul class="conds">${chk.conds.map(c => `<li class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '✓' : '✕'} ${esc(c.text)}</li>`).join('')}</ul>
      ${missing ? `<div class="alert">${missing} KPI còn thiếu biểu mẫu BM02/BM03. Có thể gửi trước, bổ sung sau.</div>` : ''}
      ${ro ? '' : `<h2>Quyết định</h2><label>Lý do (bắt buộc khi khiếu nại hoặc từ chối)<textarea id="reason" rows="3"></textarea></label>
      <div class="row-actions"><button class="btn btn-primary" data-action="respond" data-v="chap_thuan" ${chk.ok ? '' : 'disabled'}>Chấp thuận toàn bộ</button>
      <button class="btn" data-action="respond" data-v="khieu_nai">Khiếu nại</button><button class="btn" data-action="respond" data-v="tu_choi">Từ chối toàn bộ</button></div>`}`;
    }
    return shell('Lập phương án và phản hồi', esc(Store.unit(unitId).name) + ' · Phản hồi: ' + RESP[r.status], body);
  }

  /* ---------- Duyệt phương án (Lãnh đạo ĐH) ---------- */
  function viewApprove() {
    const s = st();
    const list = Store.receivers().map(u => {
      const r = s.responses[u.id], pl = r.plan ? Rules.checkPlan(r.plan) : null;
      const pending = r.status === 'chap_thuan' && r.approved === null;
      return `<div class="card"><div class="card-head"><b>${esc(u.name)}</b><span class="badge ${r.approved === true ? 'badge-ok' : pending ? 'badge-warn' : ''}">${r.approved === true ? 'Đã duyệt' : pending ? 'Chờ duyệt' : RESP[r.status]}</span></div>
        ${pl ? `<p class="small">Mục I ${Math.round(pl.m1 * 10) / 10}% · Mục II ${pl.m2}% · Mục III ${pl.m3}% · Tổng ${pl.total}%</p>
        <p class="small muted">${r.plan.items.filter(i => i.chon === 'giao').map(i => i.kpi + ' (' + i.quydoi + '%)').join(', ')}</p>` : '<p class="muted small">Chưa có phương án.</p>'}
        ${pending ? `<div class="row-actions"><button class="btn" data-action="approve" data-unit="${u.id}" data-v="0">Trả lại</button><button class="btn btn-primary" data-action="approve" data-unit="${u.id}" data-v="1">Duyệt</button></div>` : ''}</div>`;
    }).join('');
    return shell('Duyệt phương án đơn vị', 'Chỉ duyệt được phương án đã được đơn vị chấp thuận', list);
  }

  /* ---------- Phiếu đơn vị ---------- */
  function viewUnitCard() {
    const s = st(), r = s.responses[s.session.unitId];
    if (s.batch.status !== 'kich_hoat') return shell('Phiếu đơn vị', '', '<div class="empty">Phiếu đơn vị (DIST) được sinh khi Ban TCNS kích hoạt đợt giao.</div>');
    const items = r.plan.items.filter(i => i.chon === 'giao');
    return shell('Phiếu đơn vị DIST-' + s.session.unitId, 'Đã kích hoạt · Đây là nguồn để phân bổ tiếp xuống cấp dưới',
      `<div class="table-wrap"><table><thead><tr><th>Mục</th><th>KPI</th><th class="num">Chỉ tiêu</th><th class="num">Trọng số</th></tr></thead><tbody>
      ${items.map(i => { const k = Store.kpi(i.kpi); return `<tr><td>I</td><td><b>${k.id}</b> ${esc(k.name)}</td><td class="num">${esc(i.target)}</td><td class="num">${i.quydoi}%</td></tr>`; }).join('')}
      ${r.plan.muc2.map(x => `<tr><td>II</td><td>${esc(x.name)}</td><td class="num">–</td><td class="num">${x.weight}%</td></tr>`).join('')}
      ${r.plan.muc3.map(x => `<tr><td>III</td><td>${esc(x.name)}</td><td class="num">–</td><td class="num">${x.weight}%</td></tr>`).join('')}
      </tbody></table></div>
      <div class="alert alert-info">Bước tiếp theo: dùng phiếu này làm BSC nguồn, mở Phân bổ KPI để giao cho Khoa / vị trí / cá nhân, lặp lại vòng phân bổ → phương án → duyệt → kích hoạt. Prototype chưa dựng vòng lặp này (cần xác nhận với đội dự án).</div>`);
  }

  /* ---------- Phiếu cá nhân ---------- */
  function viewPhieu(asManager) {
    const s = st();
    if (asManager) {
      const list = Object.entries(s.phieu).filter(([, p]) => p.unit === s.session.unitId);
      if (!list.length) return shell('Duyệt phiếu cá nhân', '', '<div class="empty">Chưa có phiếu nào. Phiếu sinh ra khi đợt giao được kích hoạt.</div>');
      return shell('Duyệt phiếu cá nhân', 'Quản lý trực tiếp duyệt phiếu KPI của nhân sự', list.map(([uid, p]) => phieuCard(uid, p, true)).join(''));
    }
    const p = s.phieu[s.session.userId];
    if (!p) return shell('Phiếu KPI của tôi', '', '<div class="empty">Chưa có phiếu. Phiếu được sinh khi đợt giao của đơn vị được kích hoạt.</div>');
    return shell('Phiếu KPI của tôi', 'Mẫu BM.TCNS.03.06 · ' + SEED.personalRules[p.loai].label, phieuCard(s.session.userId, p, false));
  }

  function phieuCard(uid, p, asManager) {
    const edit = !asManager && (p.status === 'nhap' || p.status === 'tra_lai'), chk = Rules.checkPhieu(p);
    const ST = { nhap: 'Đang soạn', cho_duyet: 'Chờ duyệt', duyet: 'Đã duyệt, chờ ký', tra_lai: 'Bị trả lại', da_ky: 'Đã ký' };
    return `<div class="card"><div class="card-head"><b>${esc(Store.user(uid).name)}</b><span class="badge ${p.status === 'da_ky' ? 'badge-ok' : p.status === 'tra_lai' ? 'badge-bad' : 'badge-warn'}">${ST[p.status]}</span></div>
      ${p.reason && p.status === 'tra_lai' ? `<div class="alert">Lý do trả lại: ${esc(p.reason)}</div>` : ''}
      <div class="table-wrap"><table><thead><tr><th>Phần</th><th>Mã cấp trên</th><th>Chỉ tiêu (kết quả kỳ vọng)</th><th class="num">Chỉ tiêu</th><th class="num">Trọng số (%)</th>${edit ? '<th></th>' : ''}</tr></thead><tbody>
      ${p.rows.map((r, i) => `<tr><td>${r.part}</td><td>${esc(r.code)}</td><td>${edit && r.part === 'A' ? `<input data-action="ph" data-i="${i}" data-f="name" value="${esc(r.name)}">` : esc(r.name)}</td>
        <td class="num">${edit && r.part === 'A' ? `<input class="w80" data-action="ph" data-i="${i}" data-f="target" value="${esc(r.target)}">` : esc(r.target)}</td>
        <td class="num">${edit ? `<input class="w80" data-action="ph" data-i="${i}" data-f="weight" value="${esc(r.weight)}">` : esc(r.weight)}</td>
        ${edit ? `<td>${r.code === 'MTCV' || r.code === 'ĐX' ? `<button class="link" data-action="ph-del" data-i="${i}">Xóa</button>` : ''}</td>` : ''}</tr>`).join('')}
      </tbody></table></div>
      ${edit ? '<button class="btn" data-action="ph-add">+ Thêm việc theo mô tả công việc</button>' : ''}
      <ul class="conds">${chk.conds.map(c => `<li class="${c.ok ? 'ok' : 'bad'}">${c.ok ? '✓' : '✕'} ${esc(c.text)}</li>`).join('')}</ul>
      <div class="row-actions">
        ${edit ? `<button class="btn btn-primary" data-action="ph-send" ${chk.ok ? '' : 'disabled'}>Đồng ý và gửi duyệt</button>` : ''}
        ${asManager && p.status === 'cho_duyet' ? `<input id="ph-reason" placeholder="Lý do trả lại"><button class="btn" data-action="ph-review" data-u="${uid}" data-v="0">Trả lại</button><button class="btn btn-primary" data-action="ph-review" data-u="${uid}" data-v="1">Duyệt</button>` : ''}
        ${!asManager && p.status === 'duyet' ? '<button class="btn btn-primary" data-action="ph-sign">Ký xác nhận</button>' : ''}
      </div></div>`;
  }

  function makePhieu() {
    const s = st();
    S.users.forEach(u => {
      const r = u.roles.find(x => x.role === 'cn'); if (!r) return;
      const plan = s.responses[r.unit] && s.responses[r.unit].plan; if (!plan) return;
      const rule = SEED.personalRules.chuyen_vien;
      const rows = plan.items.filter(i => i.chon === 'giao').slice(0, 3).map(i => { const k = Store.kpi(i.kpi); return { part: 'A', code: k.id, name: k.name, target: i.target, weight: 15 }; });
      rows.push({ part: 'A', code: 'MTCV', name: 'Hoàn thành nhiệm vụ theo mô tả công việc', target: '100%', weight: 100 - rule.c - rule.bMax - rows.length * 15 });
      rows.push({ part: 'B', code: 'PH', name: 'Tính phối hợp', target: '0 lần nhắc nhở', weight: rule.bMax });
      rows.push({ part: 'C', code: 'TT', name: 'Tính tuân thủ', target: '0 lần nhắc nhở', weight: rule.c });
      s.phieu[u.id] = { unit: r.unit, loai: 'chuyen_vien', status: 'nhap', reason: '', rows };
    });
  }

  /* ---------- Nhật ký ---------- */
  function viewLog() {
    return shell('Nhật ký', 'Lịch sử thao tác trong prototype', `<div class="card"><ul class="log">${st().log.map(l => `<li><span class="muted small">${esc(l.at)}</span> ${esc(l.text)}</li>`).join('')}</ul></div>`);
  }

  /* ---------- Điều hướng ---------- */
  const routes = {
    '#/viec-can-lam': viewTasks, '#/phan-bo': viewAllocate, '#/phan-hoi': viewResponses, '#/khieu-nai': viewComplaints,
    '#/lap-phuong-an': viewPlan, '#/duyet-phuong-an': viewApprove, '#/phieu-don-vi': viewUnitCard,
    '#/phieu-ca-nhan': () => viewPhieu(false), '#/duyet-phieu': () => viewPhieu(true), '#/nhat-ky': viewLog
  };

  function render() {
    const s = st();
    let html;
    if (!s.session.unitId || location.hash === '#/chon-don-vi' || !location.hash) html = viewSelect();
    else html = (routes[location.hash] || viewTasks)();
    if (ui.modal) html += modalCell();
    if (ui.toast) html += `<div class="toast">${esc(ui.toast)}</div>`;
    $app.innerHTML = html;
  }

  /* ---------- Sự kiện ---------- */
  document.addEventListener('click', e => {
    if (ui.orgOpen && !e.target.closest('.org')) { ui.orgOpen = false; render(); }
    const el = e.target.closest('[data-action]'); if (!el || el.tagName === 'SELECT' || el.tagName === 'INPUT') return;
    const a = el.dataset.action, s = st(), N = Rules.num;
    if (a === 'org-toggle') { ui.orgOpen = !ui.orgOpen; render(); }
    if (a === 'org-pick') {
      ui.orgOpen = false;
      if (el.dataset.unit !== s.session.unitId) { s.session.unitId = el.dataset.unit; Store.save(); ui.step = 1; }
      if (location.hash === '#/viec-can-lam') render(); else go('#/viec-can-lam');
    }
    if (a === 'switch') ui.orgOpen = false;
    if (a === 'enter') { s.session.unitId = el.dataset.unit; s.session.userId = s.session.userId || S.users[0].id; Store.save(); ui.step = 1; go('#/viec-can-lam'); }
    if (a === 'switch') go('#/chon-don-vi');
    if (a === 'reset') { if (confirm('Xóa toàn bộ dữ liệu demo và làm lại từ đầu?')) { Store.reset(); go('#/chon-don-vi'); render(); } }
    if (a === 'fill-demo') fillDemo();
    if (a === 'open-cell') { ui.modal = { type: 'cell', kpi: el.dataset.kpi, unit: el.dataset.unit }; render(); }
    if (a === 'open-keep') { ui.modal = { type: 'keep', kpi: el.dataset.kpi }; render(); }
    if (a === 'close') { ui.modal = null; render(); }
    if (a === 'save-modal') {
      const m = ui.modal, t = document.getElementById('m-target').value, c = document.getElementById('m-contrib').value;
      if (m.type === 'keep') Object.assign(s.keep[m.kpi], { target: t, contrib: c });
      else { Object.assign(s.cells[m.kpi][m.unit], { target: t, contrib: c }); afterEdit(m.unit); }
      ui.modal = null; commit();
    }
    if (a === 'save-alloc') { commit('Ban TCNS lưu dữ liệu phân bổ'); toast('Đã lưu dữ liệu phân bổ'); }
    if (a === 'publish') {
      s.batch.status = 'cho_phan_hoi';
      Store.receivers().forEach(u => { if (S.autoUnits.includes(u.id)) { const r = s.responses[u.id]; r.plan = autoPlan(u.id); r.status = 'chap_thuan'; } });
      commit('Ban TCNS công bố batch; các đơn vị nhận thông báo. (Trường Y - Dược và Ban TCNS được giả lập chấp thuận.)'); toast('Đã công bố batch');
    }
    if (a === 'activate') { s.batch.status = 'kich_hoat'; makePhieu(); commit('Ban TCNS kích hoạt đợt giao; hệ thống sinh phiếu đơn vị và phiếu cá nhân'); toast('Đã kích hoạt đợt giao'); }
    if (a === 'verdict') {
      const c = s.complaints[+el.dataset.i]; c.verdict = el.dataset.v; const r = s.responses[c.unit];
      r.status = 'chua'; r.note = c.verdict === 'giu' ? 'Khiếu nại bị giữ nguyên: tiếp tục với phân bổ hiện tại và gửi lại.' : 'Khiếu nại được chấp nhận: Ban TCNS đã sửa phân bổ, cần xác nhận lại.';
      commit('Ban TCNS phán quyết khiếu nại của ' + Store.unit(c.unit).name + ': ' + (c.verdict === 'giu' ? 'giữ nguyên' : 'chấp nhận'));
    }
    if (a === 'step') { ui.step = +el.dataset.n; render(); }
    if (a === 'm-add') { s.responses[s.session.unitId].plan[el.dataset.m].push({ name: '', weight: 0 }); commit(); }
    if (a === 'm-del') { s.responses[s.session.unitId].plan[el.dataset.m].splice(+el.dataset.i, 1); commit(); }
    if (a === 'respond') {
      const v = el.dataset.v, reason = (document.getElementById('reason') || {}).value || '', r = s.responses[s.session.unitId], name = Store.unit(s.session.unitId).name;
      if (v !== 'chap_thuan' && !reason.trim()) { toast('Cần ghi lý do khi khiếu nại hoặc từ chối'); return; }
      r.status = v; r.reason = reason; r.note = ''; r.approved = null;
      if (v === 'khieu_nai') s.complaints.push({ unit: s.session.unitId, reason, verdict: null, at: new Date().toLocaleString('vi-VN') });
      commit(name + ': ' + RESP[v] + (reason ? ' – ' + reason : '')); toast('Đã gửi phản hồi');
    }
    if (a === 'approve') {
      const r = s.responses[el.dataset.unit];
      if (el.dataset.v === '1') { r.approved = true; commit('Lãnh đạo Đại học duyệt phương án ' + Store.unit(el.dataset.unit).name); }
      else { r.approved = false; r.status = 'chua'; r.note = 'Phương án bị Đại học trả lại, cần lập lại.'; commit('Lãnh đạo Đại học trả lại phương án ' + Store.unit(el.dataset.unit).name); }
    }
    if (a === 'ph-add') { s.phieu[s.session.userId].rows.splice(-2, 0, { part: 'A', code: 'MTCV', name: '', target: '', weight: 0 }); commit(); }
    if (a === 'ph-del') { s.phieu[s.session.userId].rows.splice(+el.dataset.i, 1); commit(); }
    if (a === 'ph-send') { s.phieu[s.session.userId].status = 'cho_duyet'; commit(Store.user(s.session.userId).name + ' đồng ý và gửi phiếu KPI'); }
    if (a === 'ph-review') {
      const p = s.phieu[el.dataset.u];
      if (el.dataset.v === '1') { p.status = 'duyet'; commit('Quản lý trực tiếp duyệt phiếu của ' + Store.user(el.dataset.u).name); }
      else { const why = document.getElementById('ph-reason').value.trim(); if (!why) { toast('Cần ghi lý do trả lại'); return; } p.status = 'tra_lai'; p.reason = why; commit('Quản lý trực tiếp trả lại phiếu của ' + Store.user(el.dataset.u).name); }
    }
    if (a === 'ph-sign') { s.phieu[s.session.userId].status = 'da_ky'; commit(Store.user(s.session.userId).name + ' ký xác nhận phiếu KPI'); toast('Đã ký xác nhận'); }
  });

  document.addEventListener('change', e => {
    const el = e.target, a = el.dataset && el.dataset.action; if (!a) return;
    const s = st(), plan = s.responses[s.session.unitId] && s.responses[s.session.unitId].plan;
    if (a === 'pick-user') { s.session.userId = el.value; s.session.unitId = null; Store.save(); render(); }
    if (a === 'khoi') { ui.khoi = el.value === 'Tất cả' ? 'all' : el.value; render(); }
    if (a === 'cls') { s.cells[el.dataset.kpi][el.dataset.unit].cls = el.value || null; afterEdit(el.dataset.unit); commit(); }
    if (a === 'plan-chon') { plan.items[+el.dataset.i].chon = el.value; if (el.value !== 'giao') plan.items[+el.dataset.i].quydoi = ''; commit(); }
    if (a === 'plan-qd') { plan.items[+el.dataset.i].quydoi = el.value; commit(); }
    if (a === 'm-name') { plan[el.dataset.m][+el.dataset.i].name = el.value; commit(); }
    if (a === 'm-w') { plan[el.dataset.m][+el.dataset.i].weight = el.value; commit(); }
    if (a === 'bm') { plan.items[+el.dataset.i].bm[el.dataset.f] = el.value; commit(); }
    if (a === 'ph') { s.phieu[s.session.userId].rows[+el.dataset.i][el.dataset.f] = el.value; commit(); }
  });

  /* Sửa phân bổ sau khi đã công bố: đơn vị liên quan phải xác nhận lại. */
  function afterEdit(unitId) {
    const s = st();
    if (s.batch.status === 'cho_phan_hoi' && s.responses[unitId].status === 'chap_thuan') {
      const r = s.responses[unitId]; r.status = 'chua'; r.approved = null; r.plan = null; r.note = 'Cấp trên đã sửa phân bổ sau khi bạn gửi, cần xác nhận lại.';
      Store.log('Phân bổ của ' + Store.unit(unitId).name + ' thay đổi; đơn vị cần xác nhận lại');
    }
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && ui.orgOpen) { ui.orgOpen = false; render(); const t = document.querySelector('.org-trigger'); if (t) t.focus(); }
  });

  window.addEventListener('hashchange', () => { ui.modal = null; ui.orgOpen = false; render(); });
  render();
})();
