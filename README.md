# SkinAdvisorShop (Sandwich Beauty)

Website bán mỹ phẩm chăm sóc da, có tư vấn sản phẩm theo kết quả phân tích ảnh da (phát hiện mụn bằng mô hình YOLO).

## Nhóm tác giả

| Họ tên | MSSV | Email | Điện thoại |
|---|---|---|---|
| (điền họ tên) | (điền MSSV) | (điền email) | (điền số điện thoại) |
| (điền họ tên) | (điền MSSV) | (điền email) | (điền số điện thoại) |

Giảng viên hướng dẫn: (điền tên giảng viên)

## Cấu trúc thư mục

```
SkinAdvisorShop/
├── README.md            Hướng dẫn và thông tin liên lạc nhóm tác giả
├── src/                 Tập tin nguồn và dữ liệu thử nghiệm
│   ├── backend/         API Node.js + Express + MongoDB (Mongoose)
│   ├── frontend/        Giao diện React + Vite
│   ├── ml/              Notebook huấn luyện YOLO, kết quả huấn luyện (training-report)
│   ├── anh/             Ảnh gốc sản phẩm dùng để nạp dữ liệu
│   ├── assets/          Tập tin giao diện dùng chung
│   ├── docs/            Hướng dẫn cấu hình (Cloudinary, Google OAuth), ghi chú thiết kế
│   ├── scripts/, models/, utils/   Script hỗ trợ demo bảo vệ, rà soát giá
│   └── release/         Bản đóng gói (không đưa lên Git)
├── progress-report/     Báo cáo tiến độ
├── thesis/              Tài liệu văn bản của Đồ án
│   ├── doc/             Tài liệu dạng .DOC (báo cáo, ERD, use case, wireframe)
│   ├── pdf/             Tài liệu dạng .PDF
│   ├── html/            Tài liệu dạng web
│   ├── abs/             Slide (.PPT), video demo (.AVI, .MP4)
│   └── refs/            Tài liệu tham khảo
└── soft/                Danh sách phần mềm sử dụng
```

## Cài đặt và chạy

Yêu cầu: Node.js 24.x và một cụm MongoDB Atlas (hoặc MongoDB cài trên máy).

### 1. Backend

```bash
cd src/backend
npm install
cp .env.example .env     # rồi điền MONGO_URI, JWT_SECRET, Cloudinary, Google OAuth...
npm run dev              # chạy tại http://localhost:5000
```

Nếu dùng MongoDB Atlas: vào **Network Access** và thêm IP của máy (hoặc `0.0.0.0/0` khi phát triển), nếu không backend sẽ báo lỗi kết nối.

### 2. Frontend

```bash
cd src/frontend
npm install
cp .env.example .env     # VITE_API_URL=http://localhost:5000/api
npm run dev              # mở địa chỉ Vite in ra, thường là http://localhost:5173
```

### 3. Tài liệu cấu hình thêm

- Cloudinary (ảnh sản phẩm): [src/docs/cloudinary-setup.md](src/docs/cloudinary-setup.md)
- Đăng nhập Google: [src/docs/google-oauth-setup.md](src/docs/google-oauth-setup.md)
- Mô hình phát hiện mụn: [src/ml/README.md](src/ml/README.md)
