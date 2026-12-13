# Sakura Sky Cup — Cẩm nang thiết kế Duaxe

Đọc file này trước khi thiết kế, sửa hoặc build tiếp Duaxe. Mốc đối chiếu: **V11**, commit `e33def9` trên nhánh phát triển `codex/main-lobby`. Đây là mốc để so sánh hình ảnh và hành vi, không phải phiên bản bắt buộc phải checkout. Khi làm tiếp, đọc bản mới nhất của nhánh và ưu tiên yêu cầu mới nhất.

## Game hướng tới điều gì?

Game đua thú cưỡi 3D phong cách anime arcade, chơi bằng trình duyệt. Trải nghiệm phải liền mạch: **Sảnh → Đua thường → Chọn đường đua → Xuất phát → Kết quả → Về sảnh/Đua lại**. V11 có năm đường đua, ba vòng mỗi trận, năm đối thủ máy, chín thú cưỡi và bốn skin. Hồ sơ, kỷ lục, trang bị và cài đặt lưu theo trình duyệt; chưa có tài khoản, đồng bộ cloud, PvP hay rank online.

## Phong cách đã chốt

- **Sảnh:** Tham khảo Liên Quân ở cách tổ chức chức năng, giữ bản sắc riêng của Sakura Sky Cup: tranh anime, nét sáng vàng, cánh hoa/gió chuyển động nhẹ, nút **Đua thường** là điểm nhìn chính. Giao diện phải đọc được trên điện thoại. Chỉ mở trình xem 3D ở mục **Thú cưỡi**, không đưa lại lên màn sảnh.
- **Ảnh và bộ sưu tập:** Ảnh map nổi bật dùng cùng tranh minh họa với bộ chọn map, không lấy ảnh chụp trực tiếp trong game. Thẻ nhỏ của thú cưỡi là chân dung vẽ riêng; trình xem lớn mới hiển thị thú/skin thật. **Túi đồ** giải thích vật phẩm, không lặp nút **Thú cưỡi** và **Skin** đã có ở dock.
- **Phong cảnh:** Đỉnh Phú Sĩ là chuẩn về bố cục, tầng mây, ánh sáng và chiều sâu, không phải mẫu để sao chép màu sắc. Phân biệt **hậu cảnh** (trời, mây, núi xa, chân trời) với **tiền cảnh** (cây, cầu, nhà, thuyền, chướng ngại vật sát đường). Khi yêu cầu chỉ sửa hậu cảnh, giữ nguyên tiền cảnh, vị trí vật thể, đường, camera và luật đua.
- **Model 3D:** Ưu tiên Blender, dáng nhận ra được khi đang đua, chi tiết rõ khi nhìn gần. Địa danh thật phải bám hình khối dễ nhận biết; ưu tiên đầu, thân, đuôi và nhịp vòm của Cầu Rồng, kết cấu dây văng của Cầu Sông Hàn. Không đổi va chạm, vùng cảnh báo hay thời điểm chướng ngại chỉ để thay hình.

## Bản sắc từng map

| Map | Mốc hình ảnh và giới hạn |
| --- | --- |
| **Đỉnh Phú Sĩ** · `japan` | Tranh núi, mặt trời và các dải mây là chuẩn thẩm mỹ chung. Giữ làm đối chiếu khi sửa map khác. |
| **Vịnh Hải Tặc** · `pirate` | Biển ngọc, mây sáng, vách đá đầu lâu, vòm đá và thác xa. Kraken Blender là quái vật của map, khác thú cưỡi Bạch tuộc máy; giữ hành vi né đòn hiện có. |
| **Đảo Khủng Long** · `dino` | Hoàng hôn đỏ cam, núi lửa xa, vòm đá và bóng sinh vật tiền sử. Giữ T-Rex và chi tiết cận cảnh; giữ tối ưu cảnh xa để hạn chế khựng hình. |
| **Đà Nẵng · Sông Hàn** · `danang` | Ráng chiều trên Hải Vân, Sơn Trà, Ngũ Hành Sơn và đường chân trời thành phố. Cầu Rồng, Cầu Sông Hàn, cây ven tuyến và thuyền Mỹ Khê là các lớp riêng; giữ nguyên khi chỉ sửa nền xa. |
| **Thung lũng Anubis** · `egypt` | Sa mạc và kiến trúc Ai Cập. Không thuộc phạm vi làm lại hậu cảnh V11. |

## Tiếp tục phát triển

1. Xác định đúng phần cần sửa, kiểm tra bản hiện tại và chốt phần giữ nguyên trước khi thay. Ưu tiên hoàn thiện trải nghiệm trong sảnh và vòng lặp đua/kết quả; **Cúp nhiều chặng** hoặc mục tiêu/thưởng mỹ phẩm là hướng có thể cân nhắc, chưa phải tính năng cam kết.
2. Tra mã nguồn theo chức năng: `lobby.js` và `lobby-*.js` cho sảnh; `career.js` cho tiến trình; `courses.js` cho danh sách map; `sky.js` và `landscape-*.js` cho hậu cảnh; `world.js` và các module từng map cho cảnh đua. Hậu cảnh ba map V11 được vẽ một lần trên mỗi map, không thêm model hoặc xử lý theo từng khung hình. Giữ cách đó trừ khi có lý do và đã đo.
3. Mỗi lần chỉnh kiểm tra `node --test *.test.mjs` và `npm run build`. Với thay đổi hình ảnh, kiểm tra ít nhất góc đua từ sau lưng, góc nhìn ngược và mở màn; với iPhone, thử bản thật trên thiết bị hỗ trợ WebGL 2 trước khi kết luận về độ mượt. V11 đạt 60 bài test tự động; chưa đo FPS trên iPhone. Ảnh tranh nền hay mô phỏng không thay cho lượt đua thật.
4. Push lên `codex/main-lobby` hoặc nhánh thử riêng theo yêu cầu, **không push thẳng vào `main`**. Giữ bản chơi thử riêng tư; không đổi quyền truy cập khi chưa được yêu cầu. Tham số `?map=<mã>` chỉ chọn map; người chơi vẫn bấm **Xuất phát**.
5. Khi có quyết định thiết kế mới đã chốt, cập nhật mục tương ứng trong file này và ghi commit/bản để đối chiếu. Không lưu thông tin tài khoản, khoá truy cập hoặc nội dung trao đổi riêng vào repo.
