# Cáo Nhỏ Đêm Noel

**[Chơi ngay trên GitHub Pages](https://noteprovn.github.io/Noel/)**

Giúp Cáo Nhỏ thoát khỏi quái cầu tuyết trong đêm Giáng sinh. Chạy qua làng trên núi, nhảy qua băng và gốc cây, trượt dưới những cành thông trĩu tuyết. Đường chạy được tạo liên tục và tốc độ tăng theo quãng đường.

![Cáo Nhỏ chạy trong đêm tuyết](art/night.webp)

## Cách chơi

| Thao tác | Máy tính | Điện thoại |
| --- | --- | --- |
| Nhảy | ↑, W, phím cách hoặc chuột trái | Chạm hoặc vuốt lên |
| Trượt | ↓, S hoặc chuột phải | Vuốt xuống hoặc chạm nút ↓ |
| Tạm dừng / tiếp tục | P hoặc nút tạm dừng | Nút tạm dừng / Tiếp tục |

- Đi theo đường sao để canh lúc nhảy. Khi thấy mũi tên hướng xuống, trượt qua dưới cành thông.
- Mỗi va chạm làm mất một tim. Cứ 15 sao hồi một tim đã mất, tối đa 3 tim. Khi hết tim, quái cầu tuyết bắt kịp bạn.
- Kỷ lục tính bằng mét. Kỷ lục và tùy chọn âm thanh được lưu trên trình duyệt của bạn.
- Trình duyệt có hỗ trợ Service Worker có thể chơi ngoại tuyến sau khi tải và lưu xong tài nguyên lần đầu.

## Chạy trên máy

Dùng Python 3 trong thư mục gốc của kho mã.

```sh
python3 -m http.server 3010 --bind 127.0.0.1
```

Mở `http://127.0.0.1:3010/`. Trò chơi dùng mô-đun JavaScript, Canvas 2D và Web Audio. Không cần cài gói hoặc biên dịch. Khi chỉnh sửa, có thể bật **Bypass for network** trong phần Service Workers của DevTools để tránh dùng bản lưu cũ.

Chạy kiểm thử cơ chế chơi bằng Node.js 22.12 trở lên.

```sh
node --test tests/runner.test.mjs
```

## Phát hành

GitHub Pages phục vụ thư mục gốc của nhánh `main`. Khi thay đổi nội dung, tăng phiên bản bộ nhớ đệm trong `sw.js` và cập nhật danh sách tệp nếu cần. Đóng các thẻ trò chơi cũ để trình duyệt kích hoạt phiên bản mới.

## Tài nguyên

Hình nền và nhân vật được tạo cho trò chơi này. Logo dùng nét chữ [Coiny](fonts/OFL-Coiny.txt), giao diện dùng [Baloo 2](fonts/OFL-Baloo2.txt). Cả hai phông đều có giấy phép SIL Open Font License 1.1. Nhạc và hiệu ứng được tổng hợp trực tiếp bằng Web Audio.
