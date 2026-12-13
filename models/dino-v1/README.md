# Đảo Khủng Long: bộ cảnh quan Blender

Bộ mới chỉ dùng trong Đảo Khủng Long. Các đường đua khác, thú cưỡi, hệ vật phẩm, va chạm và thời điểm cảnh báo không thay đổi. Trò chơi giữ các điểm gắn và điểm xoay của T‑Rex để đầu, hàm, chân và đuôi vẫn dùng chuyển động cũ. Cảnh T‑Rex ở màn mở đầu là bản dàn cảnh riêng, không kích hoạt cuộc rượt đuổi.

- `rex.py`: T‑Rex gồm năm phần gắn chuyển động độc lập.
- `prehistoric.py`: cây tầng cao, cây tuế và vòm xương hóa thạch.
- `geology.py`: núi lửa, đá bazan và vách nền hai bên đường.
- `props.py`: đá núi lửa, cột dung nham, mảnh nóng, cụm tro, biển cua, rương vật phẩm và cổng xuất phát.
- Lớp mặt đường, quầng cảnh báo và nền dung nham ở ngoài đường đua vẫn được vẽ động từ quỹ đạo cũ, không dùng lưới Blender để tính va chạm.

Các tệp `.glb.gz` dùng màu đỉnh và không tải ảnh ngoài. Mỗi gói chỉ tải cho bản đồ này; nếu một gói không tải được thì giữ mô hình cũ của nhóm đó. Dùng Blender 4.3 trở lên để tái xuất.

`node --test *.test.mjs` kiểm tra nạp bộ art, độ thoáng qua cổng/vòm, khung T‑Rex mở đầu, hành vi rượt đuổi và nhóm dự phòng. `npm run build` đóng gói để chơi web.

```sh
blender -b -t 4 -P models/dino-v1/rex.py -- /tmp/dino-rex --render
blender -b -t 4 -P models/dino-v1/prehistoric.py -- /tmp/dino-flora --render
blender -b -t 4 -P models/dino-v1/geology.py -- /tmp/dino-geology --render
blender -b -t 4 -P models/dino-v1/props.py -- --out /tmp/dino-props --render
```

Bỏ `--render` nếu chỉ cần `.blend` và gói game. Mở file T‑Rex rồi kéo timeline từ khung 1 đến 49 để xem mẫu animation bước chân và há hàm. Chép các gói `dino-*.glb.gz` vào thư mục này, sau đó chạy build.
