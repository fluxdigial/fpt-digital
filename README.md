# FPT School Hà Tĩnh - Quản lý Digital
Cloudflare Workers (TypeScript) + D1. Giao diện HTML/JS thuần, Tailwind build sẵn.

## Chạy trên máy (cần Node.js bản LTS)
    npm install
    cp .dev.vars.example .dev.vars   # rồi đổi mật khẩu (chỉ dùng ký tự không dấu)
    npm run db:local
    npm run dev                      # http://localhost:8787

Tài khoản: admin (Quản lý), writer (Người viết bài), staff (Nhân viên).

## Đưa lên Cloudflare
    npx wrangler login
    npx wrangler d1 create fpt-digital     # chép database_id vào wrangler.jsonc
    npm run db:remote
    npm run deploy
    npx wrangler secret put ADMIN_PASSWORD
    npx wrangler secret put WRITER_PASSWORD
    npx wrangler secret put STAFF_PASSWORD

## Chuyển dữ liệu từ file HTML cũ
Mở file cũ, bấm "Xuất JSON", đăng nhập admin ở bản mới rồi bấm "Nhập JSON".

## Giới hạn hiện tại
- Mỗi vai trò dùng chung một tài khoản; tên người thao tác vẫn là tên mẫu theo vai trò.
- Không tự cập nhật theo thời gian thực: tải lại trang để thấy thay đổi của người khác.
- Dữ liệu lưu dạng JSON theo từng bản ghi trong bảng `records`.
- "Khôi phục mẫu" ghi đè dữ liệu chung của mọi người.

## Cấu trúc
    src/index.ts        định tuyến
    src/config/         bảng phân quyền (permissions.ts)
    src/auth, lib/      phiên đăng nhập, tiện ích
    src/routes/         auth, profile, state
    src/services/       kiểm tra quyền khi ghi dữ liệu
    public/js/          core, data, features, layout, main.js
    migrations/         0003 thêm bảng user_profiles

## Phân quyền
| Chức năng | Quản lý | Người viết bài | Nhân viên |
|---|---|---|---|
| Thêm bài viết, sửa deadline, sắp xếp | ✓ | ✓ | |
| Sửa bài viết | ✓ | ✓ | ✓ |
| Xóa bài viết | ✓ | | |
| Thêm/sửa quảng cáo | ✓ | | ✓ |
| Duyệt, xóa quảng cáo | ✓ | | |
| Nhận xét | ✓ | ✓ | ✓ |
| Nhập dữ liệu, khôi phục mẫu | ✓ | | |
