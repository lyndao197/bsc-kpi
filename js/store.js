/* Trạng thái prototype, lưu trong localStorage của trình duyệt. */
(function () {
  const KEY = 'bsc-kpi-prototype-v1';
  const S = window.SEED;

  function fresh() {
    const cells = {}, keep = {};
    S.kpis.forEach(k => {
      cells[k.id] = {};
      receivers().forEach(u => { cells[k.id][u.id] = { cls: null, target: '', contrib: '' }; });
      keep[k.id] = { target: '', contrib: '' };
    });
    const responses = {};
    receivers().forEach(u => { responses[u.id] = { status: 'chua', reason: '', plan: null, approved: null, note: '' }; });
    return {
      session: { userId: null, unitId: null, role: null },
      batch: { status: 'soan' },
      cells, keep, responses,
      complaints: [],
      phieu: {},
      log: [{ at: now(), text: 'Ban TCNS tạo kỳ ' + S.period.name + ' từ mẫu BSC cấp Đại học' }]
    };
  }

  function receivers() { return S.units.filter(u => u.parent === 'DH'); }
  function now() { return new Date().toLocaleString('vi-VN'); }

  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { state = fresh(); }

  window.Store = {
    get: () => state,
    save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* bỏ qua */ } },
    reset() { state = fresh(); this.save(); },
    log(text) { state.log.unshift({ at: now(), text }); },
    receivers,
    unit: id => S.units.find(u => u.id === id),
    kpi: id => S.kpis.find(k => k.id === id),
    user: id => S.users.find(u => u.id === id)
  };
})();

/* Quy tắc kiểm tra (theo mục 5 của SRS). */
window.Rules = {
  num(v) { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; },

  /* Kiểm tra một dòng KPI ở ma trận phân bổ. Trả về { ok, msg, sum, contrib }. */
  checkKpi(k) {
    const st = Store.get(), N = Rules.num;
    const row = st.cells[k.id], keep = st.keep[k.id];
    const given = Object.values(row).filter(c => c.cls === 'giao');
    let contrib = (N(keep.contrib) || 0);
    given.forEach(c => { contrib += (N(c.contrib) || 0); });
    contrib = Math.round(contrib * 10) / 10;
    if (!given.length && !N(keep.contrib)) return { ok: false, msg: 'Chưa giao cho đơn vị nào và chưa giữ lại', sum: '–', contrib };
    const msgs = [];
    if (contrib !== 100) msgs.push('Tổng đóng góp ' + contrib + '% ≠ 100%');
    let sum = '–';
    if (k.type === 'cong_don') {
      let s = N(keep.target) || 0;
      given.forEach(c => { s += (N(c.target) || 0); });
      s = Math.round(s * 100) / 100;
      sum = '∑ ' + s;
      if (s < k.target) msgs.push('Tổng giao ' + s + ' < chỉ tiêu cha ' + k.target);
    } else if (k.type === 'ty_le') {
      const vals = given.map(c => N(c.target)).filter(v => v !== null);
      sum = vals.length ? 'TB ' + Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10 : '–';
      if (given.some(c => N(c.target) === null)) msgs.push('Có ô Đã giao chưa nhập chỉ tiêu');
      else if (k.dir === 'up' && given.some(c => N(c.target) < k.target)) msgs.push('Có đơn vị nhận thấp hơn chỉ tiêu cha');
      else if (k.dir === 'down' && given.some(c => N(c.target) > k.target)) msgs.push('Có đơn vị nhận vượt chỉ tiêu cha');
    } else {
      sum = 'Định tính';
      if (given.some(c => String(c.target).trim() !== String(k.target))) msgs.push('Nội dung phải chép nguyên từ cấp cha');
    }
    return { ok: !msgs.length, msg: msgs.length ? msgs.join('; ') : 'Hợp lệ', sum, contrib };
  },

  unclassified() {
    const st = Store.get(); let n = 0;
    Object.values(st.cells).forEach(r => Object.values(r).forEach(c => { if (!c.cls) n++; }));
    return n;
  },

  kpiErrors() { return SEED.kpis.filter(k => !Rules.checkKpi(k).ok).length; },

  /* Kiểm tra phương án đơn vị. */
  checkPlan(plan) {
    const P = SEED.period, N = Rules.num;
    const m1 = plan.items.filter(i => i.chon === 'giao').reduce((a, i) => a + (N(i.quydoi) || 0), 0);
    const m2 = plan.muc2.reduce((a, i) => a + (N(i.weight) || 0), 0);
    const m3 = plan.muc3.reduce((a, i) => a + (N(i.weight) || 0), 0);
    const total = Math.round((m1 + m2 + m3) * 10) / 10;
    const conds = [
      { ok: total === 100, text: 'Tổng trọng số Mục I + II + III = 100% (hiện ' + total + '%)' },
      { ok: m1 >= P.minMuc1, text: 'Mục I ≥ ' + P.minMuc1 + '% (hiện ' + Math.round(m1 * 10) / 10 + '%)' },
      { ok: plan.muc2.every(i => (N(i.weight) || 0) <= P.maxMuc2Each), text: 'Mỗi KPI Mục II ≤ ' + P.maxMuc2Each + '%' },
      { ok: m3 <= P.maxMuc3Total, text: 'Tổng Mục III ≤ ' + P.maxMuc3Total + '% (hiện ' + m3 + '%)' }
    ];
    return { m1, m2, m3, total, conds, ok: conds.every(c => c.ok) };
  },

  readiness() {
    const st = Store.get(), us = Store.receivers();
    return [
      { ok: st.batch.status !== 'soan', text: 'Đã công bố batch' },
      { ok: us.every(u => st.responses[u.id].status === 'chap_thuan'), text: 'Mọi đơn vị đã chấp thuận (' + us.filter(u => st.responses[u.id].status === 'chap_thuan').length + '/' + us.length + ')' },
      { ok: !st.complaints.some(c => !c.verdict), text: 'Không còn khiếu nại mở' },
      { ok: us.every(u => st.responses[u.id].approved === true), text: 'Phương án đã được Đại học duyệt (' + us.filter(u => st.responses[u.id].approved === true).length + '/' + us.length + ')' }
    ];
  },

  /* Kiểm tra phiếu cá nhân. */
  checkPhieu(p) {
    const N = Rules.num, rule = SEED.personalRules[p.loai];
    const a = p.rows.filter(r => r.part === 'A').reduce((s, r) => s + (N(r.weight) || 0), 0);
    const b = p.rows.filter(r => r.part === 'B').reduce((s, r) => s + (N(r.weight) || 0), 0);
    const c = p.rows.filter(r => r.part === 'C').reduce((s, r) => s + (N(r.weight) || 0), 0);
    const conds = [
      { ok: a + b + c === 100, text: 'Tổng A + B + C = 100% (hiện ' + (a + b + c) + '%)' },
      { ok: c === rule.c, text: 'C Tuân thủ = ' + rule.c + '% (hiện ' + c + '%)' },
      { ok: b <= rule.bMax, text: 'B Phối hợp ≤ ' + rule.bMax + '% (hiện ' + b + '%)' },
      { ok: p.rows.length <= 20, text: 'Tối đa 20 dòng (hiện ' + p.rows.length + ')' }
    ];
    return { conds, ok: conds.every(x => x.ok) };
  }
};
