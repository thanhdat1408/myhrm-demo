# MyHRM Demo

Bản trình diễn của MyHRM, phần mềm quản lý nhân sự: hồ sơ, lương, định biên, ngân sách dự án, báo cáo. Bản này chạy offline trên Windows.
Dữ liệu trong bản demo là dữ liệu minh hoạ: tên người, số tiền và ảnh thẻ đều không phải của người thật.

## Cài và chạy
1. Tải file ở mục **Releases**:
   1. `MyHRM-Demo-Chay-ngay.exe`: mở là chạy, không cần cài.
   2. `MyHRM-Demo-Cai-dat.msi`: cài vào máy.
2. Tuỳ chọn: tin cậy chứng thư tự ký để Windows không cảnh báo "Unknown publisher". Đặt `MyHRM-Demo-Chung-thu.cer` và `MyHRM-Demo-Tin-cay.cmd` chung một thư mục, chuột phải vào file `.cmd` rồi chọn Run as administrator.

## Trong kho này
1. `app/src-tauri`: vỏ ứng dụng desktop (Tauri, Rust).
2. `web`: giao diện web đã build sẵn mà vỏ ứng dụng mở. Dữ liệu demo trong `web/data.js` đã mã hoá.

Bản demo này được rút gọn từ bản mình đang dùng thực tế: chạy ngay, không cần cài SQL Server, Python hay Node.js. Mình chia sẻ để anh em dễ hình dung cấu trúc của một phần mềm quản lý nhân sự (HRM) cho ngành Xây dựng mà mình đang phát triển.

© Phạm Thành Đạt. Bảo lưu mọi quyền.
