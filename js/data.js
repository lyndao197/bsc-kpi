/* Dữ liệu mẫu cho prototype. Số liệu chỉ để minh họa luồng, không phải số chính thức. */
window.SEED = {
  period: { id: 'K2026', name: 'Năm học 2026–2027', minMuc1: 80, maxMuc2Each: 10, maxMuc3Total: 5 },

  units: [
    { id: 'DH', name: 'Đại học Phenikaa', type: 'Đại học', level: 0, khoi: null, parent: null },
    { id: 'TKT', name: 'Trường Kỹ thuật Phenikaa', type: 'Trường thuộc', level: 1, khoi: 'Học thuật', parent: 'DH' },
    { id: 'TYD', name: 'Trường Y - Dược Phenikaa', type: 'Trường thuộc', level: 1, khoi: 'Học thuật', parent: 'DH' },
    { id: 'TCKT', name: 'Ban Tài chính kế toán', type: 'Hội đồng/Ban', level: 1, khoi: 'Vận hành', parent: 'DH' },
    { id: 'TCNS', name: 'Ban Tổ chức nhân sự', type: 'Hội đồng/Ban', level: 1, khoi: 'Vận hành', parent: 'DH' }
  ],

  roleNames: {
    tcns: 'Ban TCNS – quản trị BSC',
    ld_dh: 'Lãnh đạo Đại học',
    ld_dv: 'Lãnh đạo đơn vị',
    ql: 'Quản lý trực tiếp',
    cn: 'Cá nhân'
  },

  users: [
    { id: 'u1', name: 'Nguyễn Thu Hà', title: 'Chuyên viên Ban TCNS', roles: [{ unit: 'DH', role: 'tcns' }, { unit: 'TCNS', role: 'cn' }] },
    { id: 'u2', name: 'Trần Minh Đức', title: 'Phó Giám đốc Đại học', roles: [{ unit: 'DH', role: 'ld_dh' }] },
    { id: 'u3', name: 'Lê Văn Hùng', title: 'Hiệu trưởng Trường Kỹ thuật', roles: [{ unit: 'TKT', role: 'ld_dv' }, { unit: 'TKT', role: 'ql' }] },
    { id: 'u4', name: 'Phạm Thị Lan', title: 'Trưởng Ban Tài chính kế toán', roles: [{ unit: 'TCKT', role: 'ld_dv' }, { unit: 'TCKT', role: 'ql' }] },
    { id: 'u5', name: 'Đỗ Quang Minh', title: 'Giảng viên Trường Kỹ thuật', roles: [{ unit: 'TKT', role: 'cn' }] }
  ],

  /* Người được giả lập trả lời thay cho các đơn vị chưa có tài khoản demo. */
  autoUnits: ['TYD', 'TCNS'],

  perspectives: [
    { id: 'TC', name: 'Tài chính' },
    { id: 'KH', name: 'Khách hàng' },
    { id: 'QT', name: 'Quy trình nội bộ' },
    { id: 'HH', name: 'Học hỏi và phát triển' }
  ],

  objectives: [
    { id: 'O1', p: 'TC', name: 'Tăng tỷ trọng nguồn thu từ đổi mới sáng tạo, chuyển giao công nghệ, NCKH' },
    { id: 'O2', p: 'KH', name: 'Xuất sắc trong đào tạo' },
    { id: 'O3', p: 'KH', name: 'Xuất sắc trong nghiên cứu khoa học' },
    { id: 'O4', p: 'QT', name: 'Đột phá trong thể chế của Đại học' },
    { id: 'O5', p: 'HH', name: 'Phát triển đội ngũ kế cận' }
  ],

  /* type: cong_don | ty_le | dinh_tinh ; dir: up | down | done */
  kpis: [
    { id: 'TC02', o: 'O1', name: 'Tỷ trọng nguồn thu NCKH trên tổng nguồn thu', type: 'cong_don', dir: 'up', unit: '%', target: 2.15, weight: 20 },
    { id: 'KH01', o: 'O2', name: 'Mức độ hài lòng của đơn vị sử dụng lao động', type: 'ty_le', dir: 'up', unit: '%', target: 90, weight: 15 },
    { id: 'KH03', o: 'O2', name: 'Tỷ lệ hài lòng của người học', type: 'ty_le', dir: 'up', unit: '%', target: 92, weight: 15 },
    { id: 'KH04', o: 'O3', name: 'Bài báo trên tạp chí quốc tế WoS, Scopus', type: 'cong_don', dir: 'up', unit: 'Bài', target: 560, weight: 20 },
    { id: 'QT01', o: 'O4', name: 'Hệ thống quy chế, chính sách, quy định quản trị', type: 'dinh_tinh', dir: 'done', unit: '', target: 'A: 100%; B: 85%', weight: 15 },
    { id: 'HH01', o: 'O5', name: 'Tỷ lệ vị trí chủ chốt có nhân sự kế cận', type: 'ty_le', dir: 'up', unit: '%', target: 80, weight: 15 }
  ],

  /* Mẫu phiếu cá nhân theo phân loại. */
  personalRules: {
    quan_ly: { label: 'Cán bộ quản lý', c: 10, bMax: 20 },
    chuyen_vien: { label: 'Chuyên viên / Nhân viên / Giảng viên', c: 20, bMax: 10 }
  }
};
