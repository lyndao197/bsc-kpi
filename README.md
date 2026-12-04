# BSC-KPI Phenikaa – Prototype luồng To-Be

Prototype mô phỏng luồng giao KPI trên hệ thống BSC-KPI của Đại học Phenikaa, dùng để demo và trao đổi nghiệp vụ. Chỉ gồm HTML, CSS, JavaScript thuần: không cần cài thư viện, không có backend, dữ liệu lưu trong `localStorage` của trình duyệt.

Số liệu trong `js/data.js` là dữ liệu mẫu để minh họa, không phải số chính thức.

## Chạy trên VS Code

1. Mở thư mục này trong VS Code (`File > Open Folder`).
2. Cài extension **Live Server** (VS Code sẽ gợi ý vì đã khai báo trong `.vscode/extensions.json`).
3. Chuột phải `index.html` > **Open with Live Server**.

Cách khác: mở thẳng `index.html` bằng trình duyệt, hoặc chạy `npm start` nếu máy có Node.js (dùng `npx serve`).

## Đi hết luồng demo

Mỗi bước, vào màn **Chọn đơn vị làm việc** (bấm tên đơn vị ở đầu sidebar → *Quản lý tổ chức*), chọn người ở ô *Giả lập đăng nhập*, rồi chọn đơn vị.

| Bước | Người | Đơn vị | Thao tác |
| --- | --- | --- | --- |
| 1 | Nguyễn Thu Hà (Ban TCNS) | Đại học Phenikaa | Phân bổ KPI → Điền dữ liệu mẫu (hoặc tự phân loại từng ô, Xem chi tiết để nhập chỉ tiêu, đóng góp) → Công bố batch |
| 2 | Lê Văn Hùng | Trường Kỹ thuật | Lập phương án: Phân bổ (Mục I, II, III) → Hoàn thiện biểu mẫu → Rà soát & gửi → Chấp thuận, hoặc thử Khiếu nại |
| 3 | Phạm Thị Lan | Ban Tài chính kế toán | Như bước 2 |
| 4 | Nguyễn Thu Hà | Đại học Phenikaa | Nếu có khiếu nại: Khiếu nại phân bổ → phán quyết; đơn vị gửi lại |
| 5 | Trần Minh Đức (Lãnh đạo ĐH) | Đại học Phenikaa | Duyệt phương án từng đơn vị |
| 6 | Nguyễn Thu Hà | Đại học Phenikaa | Phân bổ KPI → Kích hoạt đợt giao (sinh phiếu đơn vị, phiếu cá nhân) |
| 7 | Đỗ Quang Minh (giảng viên) | Trường Kỹ thuật | Phiếu KPI của tôi → chỉnh → Đồng ý và gửi duyệt |
| 8 | Lê Văn Hùng | Trường Kỹ thuật | Duyệt phiếu cá nhân → Duyệt hoặc Trả lại |
| 9 | Đỗ Quang Minh | Trường Kỹ thuật | Ký xác nhận |

Trường Y - Dược và Ban Tổ chức nhân sự được giả lập tự chấp thuận khi công bố batch, để không phải đóng vai đủ 4 đơn vị.

Nút **Đặt lại dữ liệu demo** ở màn chọn đơn vị xóa mọi thao tác và làm lại từ đầu.

## Quy tắc đang mô phỏng

- Phân bổ: mọi ô phải được phân loại Đã giao / Chỉ tham khảo; tổng đóng góp của các đơn vị + phần giữ lại = 100%; Cộng dồn: tổng giao ≥ chỉ tiêu cha; Tỷ lệ chiều tăng: mỗi đơn vị ≥ chỉ tiêu cha; Định tính: chép nguyên chỉ tiêu cha.
- Công bố batch chỉ khi 0 ô chưa phân loại và 0 KPI lỗi.
- Sửa phân bổ sau khi đơn vị đã chấp thuận → đơn vị đó phải xác nhận lại.
- Phương án đơn vị: tổng Mục I + II + III = 100%; Mục I ≥ 80%; mỗi KPI Mục II ≤ 10%; tổng Mục III ≤ 5%; khiếu nại, từ chối bắt buộc ghi lý do.
- Kích hoạt khi: đã công bố, mọi đơn vị chấp thuận, không còn khiếu nại mở, mọi phương án đã được Đại học duyệt.
- Phiếu cá nhân: A + B + C = 100%; C Tuân thủ đúng mức cố định; B Phối hợp không vượt mức tối đa; tối đa 20 dòng.

## Chưa mô phỏng

- Vòng phân bổ tiếp xuống Khoa, Bộ môn, vị trí (lặp lại cùng màn Phân bổ KPI) – cần xác nhận với đội dự án.
- Cấu hình nền, thư viện KPI, mẫu BSC, tạo kỳ.
- Đánh giá kết quả theo kỳ và báo cáo.
- Phiếu cá nhân của cán bộ Ban TCNS chưa có người duyệt trong dữ liệu mẫu.

## Cấu trúc

```
index.html          trang chính
css/styles.css      giao diện
js/data.js          dữ liệu mẫu: đơn vị, người dùng, vai trò, KPI, quy định
js/store.js         trạng thái (localStorage) và các quy tắc kiểm tra
js/app.js           các màn hình, điều hướng, sự kiện
```
