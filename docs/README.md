# SmartPitch · Bộ sơ đồ UML và ERD

**[Mở bản PDF tổng hợp](SmartPitch-UML.pdf)** · [Xem sơ đồ tổng quan](svg/01-usecase-tong-quan.svg) · [Đối chiếu API](#api)

Bộ tài liệu mô tả phiên bản SmartPitch trong dự án. Chọn **PNG** để chèn vào Word, **SVG** để phóng to hoặc **PUML** để sửa nội dung bằng PlantUML. Mỗi tệp nguồn độc lập, dùng UTF-8 và không cần tải thư viện định dạng bên ngoài.

| STT | Sơ đồ | Nội dung | Tệp |
|---|---|---|---|
| 01 | Use Case · Tổng quan hệ thống | Bốn tác nhân và các mục tiêu chính của từng nhóm. | [PNG](png/01-usecase-tong-quan.png) · [SVG](svg/01-usecase-tong-quan.svg) · [PUML](01-usecase-tong-quan.puml) |
| 02 | Use Case · Quản trị viên | Từ đặt sân tại quầy đến thu tiền, rà soát giao dịch và xuất báo cáo. | [PNG](png/02-usecase-admin.png) · [SVG](svg/02-usecase-admin.svg) · [PUML](02-usecase-admin.puml) |
| 03 | Use Case · Khách hàng | Đặt sân trực tuyến, xem chi tiết đơn, thanh toán và hủy đơn. | [PNG](png/03-usecase-customer.png) · [SVG](svg/03-usecase-customer.svg) · [PUML](03-usecase-customer.puml) |
| 04 | Class · Các lớp nghiệp vụ | Sáu thực thể JPA, kiểu dữ liệu và bội số của từng quan hệ. | [PNG](png/04-class-diagram.png) · [SVG](svg/04-class-diagram.svg) · [PUML](04-class-diagram.puml) |
| 05 | ERD · Cơ sở dữ liệu MySQL | Cột, khóa, trường cho phép NULL và ràng buộc của sáu bảng. | [PNG](png/05-erd.png) · [SVG](svg/05-erd.svg) · [PUML](05-erd.puml) |
| 06 | Sequence · Đăng nhập | Xác thực bằng email hoặc điện thoại, cấp JWT và khôi phục phiên. | [PNG](png/06-sequence-dang-nhap.png) · [SVG](svg/06-sequence-dang-nhap.svg) · [PUML](06-sequence-dang-nhap.puml) |
| 07 | Sequence · Đặt sân | Xem lịch, báo giá, khóa sân liên kết, kiểm tra trùng và giữ chỗ. | [PNG](png/07-sequence-dat-san.png) · [SVG](svg/07-sequence-dat-san.svg) · [PUML](07-sequence-dat-san.puml) |
| 08 | Sequence · Thanh toán | Tạo ảnh VietQR, nhận webhook mô phỏng và ghi nhận thu tiền tại quầy. | [PNG](png/08-sequence-thanh-toan.png) · [SVG](svg/08-sequence-thanh-toan.svg) · [PUML](08-sequence-thanh-toan.puml) |
| 09 | Activity · Quy trình đặt sân | Các nhánh thành công, hủy, hết hạn giữ chỗ và nhận cọc muộn. | [PNG](png/09-activity-dat-san.png) · [SVG](svg/09-activity-dat-san.svg) · [PUML](09-activity-dat-san.puml) |
| 10 | Deployment · Triển khai cục bộ | Trình duyệt, Vite, Spring Boot, MySQL trong Docker và dịch vụ ảnh VietQR. | [PNG](png/10-deployment-diagram.png) · [SVG](svg/10-deployment-diagram.svg) · [PUML](10-deployment-diagram.puml) |
| 11 | Use Case · Khách chưa đăng nhập | Tra cứu công khai, tính thử chi phí, đăng ký và đăng nhập. | [PNG](png/11-usecase-khach-truy-cap.png) · [SVG](svg/11-usecase-khach-truy-cap.svg) · [PUML](11-usecase-khach-truy-cap.puml) |
| 12 | Use Case · Thanh toán và đối soát | Vai trò của khách, quản trị viên và nguồn thông báo giao dịch giả lập. | [PNG](png/12-usecase-thanh-toan.png) · [SVG](svg/12-usecase-thanh-toan.svg) · [PUML](12-usecase-thanh-toan.puml) |
| 13 | Use Case · Quản lý sân và khung giá | Trạng thái sân, quan hệ cha con và quy tắc kiểm tra bảng giá. | [PNG](png/13-usecase-san-va-gia.png) · [SVG](svg/13-usecase-san-va-gia.svg) · [PUML](13-usecase-san-va-gia.puml) |
| 14 | State · Vòng đời đơn đặt sân | Sáu trạng thái của đơn và các điều kiện chuyển trạng thái thông thường. | [PNG](png/14-trang-thai-don.png) · [SVG](svg/14-trang-thai-don.svg) · [PUML](14-trang-thai-don.puml) |

## Cách đọc

- **01** trình bày mục tiêu chính. Đọc tiếp **11 → 03 → 02** để phân biệt khách truy cập, khách hàng và quản trị viên. **12** và **13** tách riêng hai nhóm nghiệp vụ nhiều thao tác. Nguồn webhook mô phỏng là tác nhân ngoài ứng dụng. Tác vụ định kỳ chạy bên trong backend.
- Trong sơ đồ Use Case, mũi tên `<<include>>` trỏ tới hành vi bắt buộc được dùng lại. Mũi tên `<<extend>>` trỏ từ chức năng tùy điều kiện tới chức năng cơ sở. Liên kết với tác nhân không biểu diễn thứ tự thời gian.
- **04** thể hiện mô hình lớp thực thể. **05** thể hiện sáu bảng MySQL cùng các ràng buộc. `user_id` có thể rỗng theo DDL, còn luồng tạo đơn tại quầy hiện gắn tài khoản quản trị đang đăng nhập. Dịch vụ định giá đọc `pricing_rules` và lưu chi tiết vào `bookings.price_breakdown_json`.
- **06–08** minh họa các trao đổi chính, có lược bớt lớp trung gian và lỗi hạ tầng. **09** và **14** mô tả luồng nghiệp vụ thường dùng. API quản trị có thể gán trực tiếp trạng thái và webhook khoản cuối có thể ghi nhận hoàn thành ngoài thứ tự này.
- **10** thể hiện cấu hình phát triển cục bộ. Chỉ mô tả tên cấu hình, không đưa thông tin xác thực hay dữ liệu khách hàng vào hình.

<a id="api"></a>
## Đối chiếu 31 thao tác API

Đã đối chiếu phương thức và đường dẫn trong OpenAPI với bảy controller. Bảng lược bỏ `/api/v1`. Có 8 thao tác công khai gồm webhook mô phỏng, 8 thao tác cần đăng nhập và 15 thao tác dành riêng cho ADMIN.

| API | Quyền truy cập | Nghiệp vụ | Hình |
|---|---|---|---|
| `POST /auth/register` | Công khai | Đăng ký tài khoản khách | [11](svg/11-usecase-khach-truy-cap.svg) |
| `POST /auth/login` | Công khai | Đăng nhập và cấp JWT | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg), [06](svg/06-sequence-dang-nhap.svg), [11](svg/11-usecase-khach-truy-cap.svg) |
| `GET /auth/me` | Đăng nhập | Khôi phục phiên và xem hồ sơ | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg), [06](svg/06-sequence-dang-nhap.svg) |
| `GET /users/me` | Đăng nhập | Xem hồ sơ qua đường dẫn tương đương | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg) |
| `GET /users` | ADMIN | Xem danh sách người dùng | [02](svg/02-usecase-admin.svg) |
| `GET /users/{id}` | ADMIN | Xem chi tiết tài khoản | [02](svg/02-usecase-admin.svg) |
| `GET /pitches` | Công khai | Duyệt danh sách sân | [01](svg/01-usecase-tong-quan.svg), [03](svg/03-usecase-customer.svg), [11](svg/11-usecase-khach-truy-cap.svg) |
| `GET /pitches/{id}` | Công khai | Xem chi tiết và liên kết sân | [11](svg/11-usecase-khach-truy-cap.svg), [13](svg/13-usecase-san-va-gia.svg) |
| `POST /pitches` | ADMIN | Tạo sân | [13](svg/13-usecase-san-va-gia.svg) |
| `PUT /pitches/{id}` | ADMIN | Sửa thông tin sân | [13](svg/13-usecase-san-va-gia.svg) |
| `PATCH /pitches/{id}/status` | ADMIN | Bảo trì hoặc mở lại sân | [13](svg/13-usecase-san-va-gia.svg) |
| `POST /pitches/{parentId}/children` | ADMIN | Gắn sân con | [13](svg/13-usecase-san-va-gia.svg) |
| `DELETE /pitches/{parentId}/children/{childId}` | ADMIN | Gỡ liên kết sân con | [13](svg/13-usecase-san-va-gia.svg) |
| `GET /pricing-rules` | Công khai | Tra cứu bảng giá | [11](svg/11-usecase-khach-truy-cap.svg), [13](svg/13-usecase-san-va-gia.svg) |
| `POST /pricing-rules` | ADMIN | Tạo khung giá | [13](svg/13-usecase-san-va-gia.svg) |
| `PUT /pricing-rules/{id}` | ADMIN | Sửa khung giá | [13](svg/13-usecase-san-va-gia.svg) |
| `DELETE /pricing-rules/{id}` | ADMIN | Xóa khung giá | [13](svg/13-usecase-san-va-gia.svg) |
| `POST /pricing-rules/calculate` | Công khai | Tính giá và tiền cọc dự kiến | [03](svg/03-usecase-customer.svg), [07](svg/07-sequence-dat-san.svg), [11](svg/11-usecase-khach-truy-cap.svg) |
| `GET /bookings/availability` | Công khai | Xem lịch trống và giờ khóa chéo | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg), [07](svg/07-sequence-dat-san.svg), [11](svg/11-usecase-khach-truy-cap.svg) |
| `POST /bookings` | Đăng nhập | Tạo đơn trực tuyến hoặc tại quầy | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg), [07](svg/07-sequence-dat-san.svg), [09](svg/09-activity-dat-san.svg) |
| `GET /bookings/my` | Đăng nhập | Xem đơn của tài khoản hiện tại | [03](svg/03-usecase-customer.svg) |
| `GET /bookings/{code}` | Chủ đơn hoặc ADMIN | Xem chi tiết đơn theo mã | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg), [08](svg/08-sequence-thanh-toan.svg) |
| `GET /bookings` | ADMIN | Lọc và tra cứu toàn bộ đơn | [02](svg/02-usecase-admin.svg) |
| `PATCH /bookings/{id}/cancel` | Chủ đơn hoặc ADMIN | Hủy đơn theo ID | [02](svg/02-usecase-admin.svg), [03](svg/03-usecase-customer.svg), [09](svg/09-activity-dat-san.svg), [14](svg/14-trang-thai-don.svg) |
| `PATCH /bookings/{id}/status` | ADMIN | Cập nhật trạng thái, gồm bắt đầu trận | [02](svg/02-usecase-admin.svg), [14](svg/14-trang-thai-don.svg) |
| `GET /payments/vietqr/{bookingCode}` | Đăng nhập | Lấy mã VietQR cho khoản cọc hoặc khoản cuối | [03](svg/03-usecase-customer.svg), [08](svg/08-sequence-thanh-toan.svg), [12](svg/12-usecase-thanh-toan.svg) |
| `GET /payments/booking/{bookingId}` | Đăng nhập | Xem giao dịch của một đơn | [03](svg/03-usecase-customer.svg), [08](svg/08-sequence-thanh-toan.svg), [12](svg/12-usecase-thanh-toan.svg) |
| `POST /payments/webhook` | Webhook công khai | Nhận thông báo chuyển khoản mô phỏng | [01](svg/01-usecase-tong-quan.svg), [08](svg/08-sequence-thanh-toan.svg), [12](svg/12-usecase-thanh-toan.svg) |
| `POST /payments/manual` | ADMIN | Xác nhận khoản đã thu tại quầy | [02](svg/02-usecase-admin.svg), [08](svg/08-sequence-thanh-toan.svg), [12](svg/12-usecase-thanh-toan.svg) |
| `GET /payments/late-reviews` | ADMIN | Rà soát giao dịch đến trễ | [02](svg/02-usecase-admin.svg), [12](svg/12-usecase-thanh-toan.svg) |
| `GET /reports/revenue` | ADMIN | Xem doanh thu theo ngày và phương thức | [02](svg/02-usecase-admin.svg) |

**Phần xử lý trên giao diện.** Đăng xuất xóa JWT trong tab hiện tại. Giao diện sử dụng `/auth/me` để tải hồ sơ. CSV, biểu đồ, lọc người dùng và phần trăm thời gian bận được tính từ các phản hồi hiện có. Thời gian bận gồm khóa chéo từ sân liên kết và không đếm hai lần khi các khoảng trùng nhau.

**Giới hạn thanh toán.** Mã VietQR cung cấp thông tin chuyển khoản. Giao diện không tự gửi webhook để xác nhận đã thu tiền. Mục giao dịch trễ chỉ hỗ trợ rà soát. Chưa có API hoàn tiền. Kiểm tra quyền chủ đơn được thực hiện khi xem và hủy đơn, nhưng chưa có kiểm tra tương đương cho lấy mã QR và lịch sử thanh toán.

## Mã nguồn đối chiếu

[Controller](../smartpitch-backend/src/main/java/com/smartpitch/backend/controller/) · [Dịch vụ](../smartpitch-backend/src/main/java/com/smartpitch/backend/service/impl/) · [Phân quyền](../smartpitch-backend/src/main/java/com/smartpitch/backend/config/SecurityConfig.java) · [Thực thể JPA](../smartpitch-backend/src/main/java/com/smartpitch/backend/entity/) · [Tác vụ hết hạn](../smartpitch-backend/src/main/java/com/smartpitch/backend/scheduler/) · [DDL MySQL](../smartpitch-backend/docker/mysql/init.sql) · [Giao diện](../smartpitch-ui/src/)

## Xuất lại ảnh

Trong thư mục `docs`, đặt biến `$jar` trỏ tới PlantUML trên máy rồi chạy PowerShell. Bộ ảnh hiện tại dùng PlantUML 1.2025.4 với JDK 21.

```powershell
java -jar $jar -charset UTF-8 -nometadata -tsvg -o svg "*.puml"
java -jar $jar -charset UTF-8 -nometadata -Sdpi=190 -tpng -o png "*.puml"
```
