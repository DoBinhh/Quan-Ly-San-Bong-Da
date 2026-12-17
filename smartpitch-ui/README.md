# SmartPitch UI

Giao diện tiếng Việt cho [SmartPitch backend](../smartpitch-backend). Ứng dụng dùng React, TypeScript và Vite, chạy độc lập với Spring Boot.

## Chạy tại máy

Dùng Node.js 24 và npm. Từ thư mục `smartpitch-ui`, chạy các lệnh sau.

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in ra, mặc định là [localhost:5173](http://localhost:5173). Trên PowerShell có thể dùng `npm.cmd` nếu chính sách máy chặn `npm.ps1`.

Máy chủ mặc định là `http://localhost:8080/api/v1`. Nếu cần đổi, sao chép `.env.example` thành `.env.local`, chỉnh `VITE_API_URL` và chạy lại Vite. Các biến `VITE_*` có thể được người dùng trình duyệt đọc. Chỉ đặt URL công khai trong cấu hình này.

- **Khi chạy dev và chưa kết nối API**, trang hiển thị nhãn dữ liệu mẫu. Danh sách sân và đơn giá dựa trên `docker/mysql/init.sql`. Lịch bận được mô phỏng. Có thể xem sân, chọn giờ và tính giá. Nút tạo đơn bị vô hiệu hóa. Sau khi bật backend, chọn **Kết nối lại**.
- **Khi có API**, đăng ký tài khoản khách hoặc đăng nhập bằng email hay số điện thoại. Ứng dụng lưu JWT trong `sessionStorage` của tab. Quyền quản trị lấy từ thông tin tài khoản do backend trả về. Mọi thao tác quản trị cần tài khoản `ADMIN` do backend cấp.
- **Bản production** yêu cầu API hoạt động. Khi triển khai ở tên miền khác, đặt `VITE_API_URL` trước bước build.

## Đặt sân và thanh toán

Chọn ngày, sân và giờ. Mỗi ô tương ứng 30 phút. Để đặt nhiều ô liền nhau, chọn ô đầu và ô cuối. Nếu khoảng giữa có giờ bận, lựa chọn mới bắt đầu tại ô vừa bấm. Giao diện dùng giờ Việt Nam và lịch hoạt động 05:00–23:00 theo cấu hình hiện tại.

Máy chủ tính lại giá khi tạo đơn. Mở chi tiết đơn để xem QR và đếm ngược thời gian cọc. Ứng dụng kiểm tra trạng thái mỗi 5 giây khi chờ thanh toán và ngừng khi đóng hộp thoại. Giao diện không gọi webhook. Trước khi sử dụng tiền thật, cần xác minh cấu hình tài khoản ngân hàng, nguồn thông báo giao dịch, số tiền phải thu và quyền truy cập từng đơn tại backend.

## Khu quản trị

Mở [localhost:5173/admin](http://localhost:5173/admin) để đăng nhập quản trị. Đường dẫn cũ `/#admin` chuyển hướng đến `/admin`. Khi đăng nhập ở trang khách bằng tài khoản có quyền `ADMIN`, ứng dụng tự mở khu quản trị. Đăng xuất sẽ xóa phiên của tab. Khi triển khai, cấu hình máy chủ web trả về `index.html` cho `/admin` và `/admin/`.

- **Tổng quan** hiển thị số liệu trong khoảng ngày đã chọn. Đơn mới nhất và tình trạng sân hiện tại luôn cập nhật độc lập với bộ lọc báo cáo. Tỷ lệ giờ bận gồm thời gian sân bị khóa do quan hệ sân cha và con. Các khoảng trùng nhau chỉ tính một lần.
- **Lịch điều hành** hiển thị các ô 30 phút theo ngày. Bấm vào tên khách để mở đơn. Chọn ô trống hoặc **Đặt sân tại quầy** để nhập tên và điện thoại khách. API hiện ghi nhận tài khoản quản trị đang đăng nhập là người tạo đơn. Thông tin liên hệ không liên kết đơn với tài khoản riêng của khách.
- **Đơn đặt sân** hỗ trợ lọc và mở chi tiết. **Thu tiền** chỉ hiển thị các đơn đang chờ cọc hoặc cần thu phần còn lại. Xác minh tiền thực nhận trước khi bấm xác nhận. **Giao dịch trễ** cho phép mở đơn cần rà soát. API hiện chưa hỗ trợ hoàn tiền trực tiếp.
- **Sân bóng**, **Bảng giá** và **Người dùng** cho phép quản lý sân, giá và tra cứu tài khoản. Tìm người dùng theo tên, email hoặc số điện thoại.
- **Báo cáo** hỗ trợ chọn khoảng ngày và xuất CSV theo ngày thu tiền. Biểu đồ gộp các ngày liên tiếp nếu khoảng được chọn dài hơn 31 ngày. Tệp xuất giữ từng ngày có giao dịch thành công.

## Kiểm thử và đóng gói

| Lệnh | Chức năng |
|---|---|
| `npm test` | Kiểm tra khoảng bận, chọn giờ, múi giờ và bộ lọc |
| `npm run test:ui` | Chạy Chrome headless và Vite trên cổng 5192 với API giả lập, không tạo giao dịch thật |
| `npm run build` | Kiểm tra kiểu TypeScript và xuất thư mục `dist` |
| `npm run preview` | Xem bản build với API thật |
| `npm run format` | Định dạng mã bằng Prettier |

Kiểm thử trình duyệt dùng Chrome cài trên máy. Có thể chọn Edge bằng biến môi trường `BROWSER_CHANNEL=msedge`.
