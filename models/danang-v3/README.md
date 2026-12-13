# Đà Nẵng V3 — bộ model Blender

Bản đua giữ quỹ đạo và luật đua của V2. Công trình lấy hình dáng từ địa danh thật, có điều chỉnh kích thước và vị trí theo sân đua, không phải bản dựng khảo sát.

- **Cầu Rồng:** đầu rồng bằng các tấm thép cắt và xếp lớp, má có lỗ, sống mũi cuộn, miệng và bờm tách riêng. Ba vòm thép vàng có nhịp giữa dài và cao hơn; thân lặn dưới mặt cầu ở các trụ, rồi kết bằng đuôi. Mô hình cầu có hai phần xe chạy ở hai phía dải giữa. Phần xe chạy đối diện chỉ để tái hiện kiến trúc, không phải đường đua thứ hai.
- **Cầu Sông Hàn:** hai nhịp dây văng gặp nhau ở tháp giữa; mô hình có bệ quay và dây neo, nhân vật chạy qua cầu cố định. Đây không phải hiệu ứng quay cầu trong cuộc đua.
- **Cảnh quan:** hai kiểu nhà phố, khách sạn biển, nhà thờ hồng, hai kiểu dừa, hoa giấy, chòi cứu hộ và cụm nghỉ bãi tắm. Triền Sơn Trà và cồn cát Mỹ Khê là các lưới địa hình dựng trong Blender.

## Nguồn và chạy lại

Các mẫu tham chiếu công khai, không kèm ảnh nguồn trong repo:
- [Cầu Rồng — Cổng thông tin du lịch Đà Nẵng](https://danangfantasticity.com/en/places-to-visit/dragon-bridge)
- [Cầu quay Sông Hàn — Cổng thông tin du lịch Đà Nẵng](https://danangfantasticity.com/en/the-han-river-bridge-rotation)
- [Mỹ Khê](https://danangfantasticity.com/en/bien-my-khe), [Sơn Trà](https://danangfantasticity.com/en/heritage-landscape/the-son-tra-peninsula) và [Nhà thờ Chính tòa](https://danangfantasticity.com/en/danang-cathedral).

Dùng Blender 4.3 trở lên. `blender -b -P dragon.py`, `blender -b -P han_bridge.py`, `blender -b -P scenery.py` tạo nguồn chỉnh sửa và GLB; `blender -b -P terrain.py -- <thư-mục-đầu-ra>` xuất bộ địa hình và sàn Cầu Rồng. Nén GLB không mất dữ liệu bằng `gzip -n -9 -c` và dùng các tên `danang-dragon.glb.gz`, `danang-han.glb.gz`, `danang-scenery.glb.gz`, `danang-terrain.glb.gz`. Game chỉ tải bốn gói này khi chuẩn bị map Đà Nẵng.

`node --test *.test.mjs` kiểm tra GLB, điểm phun của rồng, khoảng trống chạy dưới tháp cầu Sông Hàn và các luật đua đã có. Máy dựng có thể kiểm tra ảnh render và dựng thử cảnh trên dữ liệu hình học; không thay cho FPS trên iPhone.
