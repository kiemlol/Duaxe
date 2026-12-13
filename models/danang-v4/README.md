# Đà Nẵng V4 — Cây đường phố và thuyền ngoài khơi Mỹ Khê

- **Cây:** hai dáng dừa (cao và nghiêng), bàng nhiều lớp cành ngang, phượng vĩ tán rộng với hoa đỏ cam. Cây được xoay và thay đổi tỉ lệ khi trồng, chia nhóm để ẩn theo góc nhìn.
- **Biển:** tàu cá cabin, ghe lưới và thúng chai tre. Đội thuyền nằm ngoài mép bờ Mỹ Khê, nhấp nhô nhẹ theo mặt nước. Chúng không thay cho thúng chướng ngại trên đường đua. Góc mở màn thứ ba nhìn ra ngoài khơi.
- V4 chỉ thêm hai gói mô hình cho riêng Đà Nẵng. Khi lỗi tải từng gói, giữ cầu V3 và thay phần chưa tải được bằng cảnh trước đó. Bản HTML offline chứa cả sáu gói.

## Tích hợp

Hai script Python dựng model trong Blender. File chạy trong game dùng hệ Y hướng lên, gốc cây tại mặt đất, gốc tàu tại mực nước, mũi tàu theo +Z. Giữ tên các root khi xuất lại (xem `danang-coast-v4.js`). Màu đã tích hợp trong thuộc tính đỉnh; các gói không cần tải ảnh ngoài.

`node --test *.test.mjs` kiểm tra xuất GLB, gói nén, khoảng trống an toàn của cây, thuyền không trồi lên bãi, góc máy Mỹ Khê và luật đua. `npm run build` tạo bản Site; `npm run offline` tạo một HTML tự chứa.

Tham chiếu bối cảnh: [Biển Mỹ Khê và thuyền thúng (Du lịch Đà Nẵng)](https://danangfantasticity.com/en/bien-vi/bien-my-khe) và [nghề cá Thọ Quang (Cổng thông tin thành phố Đà Nẵng)](https://danang.gov.vn/vi/web/dng/w/dan-chai-tho-quang-sat-son-voi-bien-i). Các mô hình được tạo riêng cho trò chơi, không kèm ảnh gốc hay dùng ảnh gốc làm vật liệu.

```sh
blender -b -t 4 -P models/danang-v4/trees.py -- --out /tmp/duaxe-trees --render
blender -b -t 4 -P models/danang-v4/boats.py -- /tmp/duaxe-boats --render
```

Bỏ `--render` nếu chỉ cần `.blend` và `.glb.gz`. Chép hai gói `.glb.gz` trở lại thư mục này, rồi chạy kiểm thử và build.
