# Sakura Sky Cup

Game đua 3D một người chơi với 5 đối thủ máy, 3 vòng. Chơi bằng trình duyệt hỗ trợ WebGL 2. Trên điện thoại nên xoay ngang.

## Chọn đường đua

Chạm một trong bốn đường đua trên màn hình xuất phát. Bạn cũng có thể đổi đường đua trong menu tạm dừng hoặc trở về trang chủ sau lễ trao giải. Đổi đường đua sẽ bắt đầu một cuộc đua mới trên thú cưỡi hiện tại. Mỗi đường có kỷ lục riêng. Để vào thẳng một đường đua, thêm mã tương ứng vào cuối địa chỉ trang web.

| Đường đua | Độ dài mỗi vòng | Mã |
| --- | --- | --- |
| Nhật Bản | 1.600 m | `?map=japan` |
| Ai Cập | 2.000 m | `?map=egypt` |
| Vịnh Hải Tặc | 1.840 m | `?map=pirate` |
| Đảo Khủng Long | 2.120 m | `?map=dino` |

## Tải và lưu mô hình

- Bản web tải một gói mô hình nén khoảng 3,10 MB cho cả bốn đường đua. Thanh chờ hiển thị số MB khi đang tải và phần trăm của toàn bộ quá trình, gồm cả giải nén, chuẩn bị thú cưỡi và dựng khung hình đầu.
- Game lưu gói trong IndexedDB. Khi mở lại bằng cùng trình duyệt, hồ sơ và địa chỉ gốc, game đọc bản đã lưu nếu còn hợp lệ. Xóa dữ liệu trang, mở bằng trình duyệt khác, dùng chế độ riêng tư hoặc cập nhật gói mô hình có thể khiến game tải lại. Nếu trình duyệt không cho lưu, bạn vẫn chơi được.
- Bốn map dùng chung bộ dựng hình, tay đua và thú cưỡi. Khi bạn ở trang chủ, game lần lượt chuẩn bị ngầm các đường đua còn lại. Chọn map tại trang chủ hoặc menu tạm dừng sẽ đổi cảnh trong cùng trang. Đổi từ menu tạm dừng sẽ kết thúc lượt đang chơi.
- Bản HTML ngoại tuyến chứa sẵn gói mô hình, phông chữ và mã trò chơi. Bộ nhớ mô hình của bản web không thay thế cho bản ngoại tuyến.

## Trình diễn và xem lại

- **Xuất phát** hoặc Enter mở phần giới thiệu 12,2 giây. Ba góc máy giới thiệu cảnh quan, sau đó sáu tay đua chào khán giả. Dùng **Bỏ qua** để tới đèn đếm ngược. Muốn vào đua nhanh, giữ W hoặc ↑ ngay từ trang chủ.
- Khi đèn chuyển xanh, tiếp tục giữ GAS, W hoặc ↑. Mỗi đường đua có nhạc riêng, tăng nhịp ở vòng cuối. Bật âm thanh bằng biểu tượng loa.
- Khi có đối thủ ở sát bạn trong 13 m cuối, trò chơi chuyển sang quay chậm. Thời gian chính thức tính theo mô phỏng, có nội suy thời điểm vượt vạch. Các đối thủ chưa về đích tiếp tục chạy trong mô phỏng để xác định thứ hạng.
- Sau cảnh cán đích, game phát một pha nổi bật rồi chuyển đến lễ trao giải. Có thể bỏ qua để xem kết quả ngay. Bục vinh danh hiển thị ba tay đua dẫn đầu, kể cả khi bạn về ngoài ba hạng đầu. Bấm **Xếp hạng** hoặc T để xem thời gian của cả sáu người và số giây chênh lệch so với người thắng.
- Tại lễ trao giải, nhấn **Xem lại** hoặc Space để phát tối đa bốn pha nổi bật và cảnh về đích. Các sự kiện được chọn theo diễn biến thật. Replay chỉ lưu trong bộ nhớ đến khi bắt đầu lại, về trang chủ hoặc tải lại game.
- Trong replay, Space dừng hoặc phát, ← và → chuyển đoạn, C đổi giữa ba góc máy, Esc về lễ trao giải. Kéo thanh thời gian để dừng ở một khung hình. Chạm vào tốc độ để chuyển giữa 1×, 0,5×, 0,25× và 1,5×. Bấm **Đua lại** để vào thẳng màn đếm ngược.

## Điều khiển

- Giữ W hoặc ↑ để xuất phát và tăng tốc. Phanh bằng S hoặc ↓.
- A/D hoặc ←/→ để lái. Giữ Shift khi rẽ để drift. Nhấn Q hoặc Shift khi bay để nhào lộn.
- Space kích hoạt Hanabi khi đủ năng lượng. Lái qua các tấm mũi tên để tăng tốc và hồi năng lượng.
- Nhặt hộp quà. Nhấn **F** hoặc chạm vào biểu tượng ở góc dưới bên phải để dùng vật phẩm. Xem các biểu tượng và cách dùng tại **Tạm dừng → Vật phẩm**.
- Esc hoặc P tạm dừng. R đua lại.
- Cảm ứng dùng GAS, trái/phải, DRIFT, ✦ và chạm ô quà. Thả GAS để giảm tốc.

## Kỹ thuật đua

- **Xuất phát hoàn hảo**. Nhấn ga trong 0,38 giây cuối của đếm ngược (vạch xanh) và giữ tới đèn GO. Trò chơi cũng chấp nhận nhấn ga trong 0,12 giây ngay sau GO. Nếu dùng W để vào nhanh, nhả W và canh nhấn lại. Giữ ga suốt từ đầu chỉ cho xuất phát thường.
- **Drift ba cấp**. Khi chạy trên 61 km/h, giữ Shift hoặc DRIFT rồi đánh lái. Có thể nhả nút hướng hoặc đánh lái ngược để bám cua. Trên điện thoại, vuốt từ GAS sang DRIFT, sau đó vuốt về GAS để tăng tốc mà không cần nhấc ngón. Giữ quá lâu làm đầy thanh nhiệt và mất lực.
- **Bám đuôi**. Giữ ga chạy gần thẳng hàng phía sau đối thủ đang di chuyển, cách 2–25 m. Dải gió xanh và thanh báo xuất hiện khi đang hút gió. Bám cùng một người khoảng 0,61 giây để có 1,05 giây tăng tốc. Sau đó cần chờ 2,8 giây để tích lại.
- **Nhào lộn**. Từ 14 m trước mép dốc tới khoảng 62% quãng bay, nhấn Q hoặc Shift, hoặc chạm FLIP ở vị trí nút DRIFT. Giữ hướng trái/phải để chọn chiều xoay. Khi không giữ hướng, kiểu lộn tùy thú cưỡi. Mỗi cú nhảy chỉ tính một lần. Tiếp đất thành công được tăng tốc 1,35 giây và hồi 25 điểm phần trăm năng lượng Hanabi.
- **Camera và mặt đường**. Góc nhìn mở dần theo tốc độ và rung nhẹ khi va chạm. Chế độ giảm chuyển động của hệ điều hành tắt rung và giảm mức thay đổi góc nhìn. Chín thú cưỡi có dấu chân hoặc vệt sóng theo nhịp riêng. Nước bắn trên đường ướt và khi đáp qua sông Nile. Replay giữ lại các vệt trượt, chuyển động trên không và hiệu ứng tăng tốc.

| Lửa drift | Thời gian tăng tốc khi nhả | Tốc độ mục tiêu khi dùng riêng |
| --- | --- | --- |
| Xanh dương | 0,69 giây | 209 km/h |
| Tím | 1,17 giây | 230 km/h |
| Vàng | 1,81 giây | 256 km/h |

## Năm vật phẩm

Mỗi tay đua giữ được một món. Khi đã có món dùng được, hộp quà tiếp theo nạp 22% năng lượng Hanabi. Nếu không còn ai trong tầm lốc, không còn đối thủ để đổi chỗ, đang về cuối với trứng hoặc đã quá sát đích để mở cổng, nhặt hộp mới sẽ đổi món. Đối thủ máy cũng nhặt quà và dùng được cả năm món.

- **Lốc xoáy** hút đối thủ trong bán kính 24 m rồi hất lên không. Nếu chưa có ai trong tầm, bạn giữ lại món này.
- **Trứng trơn** thả ba trứng xòe ra sau xe, tồn tại tối đa 10 giây. Đối thủ cán trúng mất tốc, trượt và xoay hai vòng trong 1,45 giây. Khi thả trứng hoặc gọi lốc, nhìn ô nhỏ phía trên để thấy đối thủ.
- **Bom mực** bắn vào tối đa ba đối thủ gần nhất. Vết mực che một phần màn hình trong 3,6 giây. Đối thủ máy bị giảm tốc và lái chệch hướng.
- **Cổng dịch chuyển** mở cổng xanh ngay trước đường chạy. Lái qua tâm trong 6 giây để bay ra từ cổng tím cách khoảng 70 m. Khoảng cách tự điều chỉnh để tránh vực, cầu của Anubis và vạch đích. Đi lệch sẽ bỏ lỡ cổng.
- **Hoán đổi** đổi chỗ với tay đua xếp ngay trước bạn, cả khoảng cách lẫn vị trí ngang trên đường. Khi bạn dẫn đầu hoặc đối thủ đang ngã, món này được giữ lại.

## Xem và chọn thú cưỡi

Chọn nút mang tên thú cưỡi trên trang chủ. Trong cuộc đua, nhấn Esc hoặc chạm nút tạm dừng rồi chọn **XEM THÚ CƯỠI**. Có thể mở trực tiếp bằng cách thêm `#mounts` vào cuối địa chỉ game. Vuốt hoặc kéo chuột để xoay và đổi góc nhìn. Hai nút mũi tên đổi thú cưỡi. Nút **HIỆN KỴ SĨ** bật người cưỡi. Nút **TẠM DỪNG** giữ nguyên tư thế để xem chi tiết. Trên bàn phím, dùng ←/→, Space và Esc. Cuộc đua giữ nguyên vị trí khi đang xem.

Chọn **CHỌN CƯỠI** để trở lại đường đua trên thú mới. Nếu con đó đang được một đối thủ cưỡi, hai tay đua đổi thú cho nhau. Lựa chọn được giữ khi đua lại hoặc đổi đường đua.

- Bò cạp có tám chân bước so le, hai càng kẹp độc lập và đuôi uốn bảy đốt.
- Bạch tuộc máy lơ lửng, tám xúc tu cuộn theo sóng, hai ăng-ten lắc và rô-to quay.
- Bò đốm hồng chạy nhún theo nhịp phi, ve vẩy tai, vung đuôi và lắc chuông cổ.
- Cá sấu chạy thấp, chân trước và chân sau đối diện cùng bước. Đuôi uốn theo chuỗi chín khớp, hàm dưới chuyển động riêng.
- Cá koi uốn mình, quẫy đuôi và vỗ hai vây ngực.
- Cáo ba đuôi và tanuki chạy theo nhịp phi. Mỗi đuôi có chuỗi khớp riêng.
- Bọ cánh cứng di chuyển sáu chân theo hai nhóm luân phiên.
- Hạc đỉnh đỏ vỗ cánh với đầu cánh chuyển động trễ theo nhịp vai.

Tốc độ hoạt ảnh thay đổi theo tốc độ đua. Trong chế độ xem cận cảnh, thú cưỡi chạy ở nhịp chậm hơn để dễ quan sát.

## Vịnh Hải Tặc

- Qua các cổng đầu lâu, canh bóng mỏ neo trên mặt cầu để đoán nó đang vung về bên nào. Thùng gỗ lăn ngang buộc bạn chọn lúc đổi làn. Va vào một trong hai sẽ bị choáng 1,36 giây.
- Kraken có thể trồi lên tại các mốc 312, 944 và 1.536 m khi đoàn đua tới gần. Hướng tấn công thay đổi theo từng lần. Lái sang làn ngoài cùng không bị tô đỏ. Hai làn còn lại gãy trong 3,45 giây và cả tay đua tới sau cũng có thể rơi.
- Nếu rơi xuống biển, bạn trở lại cách tâm đoạn cầu 19 m về phía trước sau 1,34 giây. Đối thủ máy cũng chịu tác động. Tại mốc 594 m, nhấn Q khi rời dốc để nhào lộn qua eo biển.

## Đảo Khủng Long

- T-Rex bắt đầu truy đuổi khi đoàn đua qua mốc 265 hoặc 1.280 m. Quan sát gương bên phải, giữ tăng tốc để thoát hoặc chờ khi vùng đỏ hiện ra rồi đổi làn trong 0,89 giây trước cú vồ. Một cú vồ có thể làm choáng nhiều tay đua trong cùng làn.
- Sáu mạch dung nham và bốn điểm đá núi lửa rơi hoạt động theo chu kỳ. Vòng cảnh báo nhấp nháy trước khi phun hoặc rơi 1,22 giây. Né ra ngoài vòng tới khi mặt đường nguội. Va chạm gây choáng 1,36 giây.
- Canh tấm tăng tốc ở giữa đường tại mốc 812 m để lao qua hồ dung nham. Đoạn bay bắt đầu ở mốc 830 m và kết thúc ở mốc 878 m.

## Ai Cập · Thung lũng Anubis

Mỗi vòng gồm 3 điểm xác ướp, 2 cầu đá Anubis và 2 tảng đá lăn. Các chấm vàng nhỏ trên bản đồ đánh dấu nơi các nhân vật khổng lồ có thể xuất hiện. Chấm đỏ báo khu vực đang hoạt động.

- Xác ướp ở mốc 300, 1.086 và 1.754 m. Đi theo mũi tên để tránh vùng đỏ. Xác ướp tóm tay đua đầu tiên đi vào tầm với, nhấc lên rồi ném ra khỏi cầu.
- Anubis ở mốc 644 và 1.400 m. Đoạn cầu dài 20 m mất hai trong ba làn sau cú đập. Đi sát làn còn nguyên. Người đang ở trên phần bị đập và người tới sau đều có thể rơi. Cầu tự khôi phục sau 3,45 giây.
- Sau cú ném, tay đua trở lại cách tâm vùng bắt 13 m về phía trước. Nếu rơi qua cầu, họ trở lại cách mép cuối 9 m. Cả người chơi lẫn đối thủ máy đều tuân theo cơ chế này.
- Vị trí dọc đường của các sự kiện là cố định. Phía xuất hiện, khoảng cách kích hoạt, nhịp ra đòn và thời gian chờ ngẫu nhiên. Chỉ kích hoạt khi có tay đua đến gần. Camera tự lùi khi đến vùng nguy hiểm rồi bám theo người chơi nếu bị ném hoặc rơi. Khung hình nhỏ bên phải cho xem sự kiện ở xa trong lúc bạn tiếp tục lái.
- Né hai tảng đá lăn ở mốc 446 và 1.570 m. Đá gây choáng 1,36 giây. Đoạn bay tự động trên sông Nile bắt đầu ở mốc 736 m và kết thúc ở mốc 784 m.

## Nhật Bản · Chướng ngại vật và đường bay

- Hai chuông ở mốc 338 m và 1.346 m mỗi vòng lắc theo thời gian đua. Nhìn bóng chuông trên cầu và tránh sang phía đối diện. Đâm trúng khiến tay đua mất lái và giảm tốc trong 2,6 giây.
- Hai quạt cạnh cầu tạo gió đẩy ngang. Lái ngược chiều gió để giữ làn.
- Đi qua dốc sau tấm tăng tốc ở mốc 472 m. Từ 494 m đến 542 m, thú cưỡi tự bay qua vực giữa hai thác và dưới cầu vồng. Dùng phím trái, phải để ngắm điểm đáp. Thú cưỡi duy trì tốc độ tối thiểu khi bay nên không rơi xuống vực.

## Ba mẫu mới trong Blender

Mở `models/Sakura-Trio.blend` trong Blender 4.3 và nhấn Space để phát hoạt ảnh. Nhấn Shift + Alt + Z nếu cần bật lại lớp phủ trong khung 3D hoặc chọn Show Overlays. Trong Outliner, chọn đối tượng kết thúc bằng `_Rig`, vào Pose Mode và mở Dope Sheet để sửa chuyển động. Mỗi clip dài một giây ở 24 fps, có thêm khóa ở khung 25 trùng tư thế đầu.

| Tệp | Tên hoạt ảnh | Số xương |
| --- | --- | --- |
| Scorpion.glb | Scorpion_Scuttle | 28 |
| MechaOctopus.glb | MechaOctopus_Pulse | 52 |
| BlossomCalf.glb | BlossomCalf_Canter | 21 |

Ba GLB độc lập đã đặt chiều cao so với mặt đất. Trong `public/race.glb`, mỗi bộ xương có gốc ở giữa thân để game tự điều chỉnh độ cao theo địa hình.

## Chạy và chỉnh sửa

Mở Sakura-Sky-Cup.html trong trình duyệt để chơi ngoại tuyến. Có thể phục vụ thư mục dist qua HTTP sau khi build.

Dùng Node.js 22.12 trở lên và npm. Chạy `npm ci`, sau đó `npm run dev`. Lệnh `npm run build` tạo bản web. Lệnh `npm run offline` gọi thêm Python 3 để đóng gói thành một file HTML.

- main.js quản lý cuộc đua, AI, điều khiển, giao diện và hiệu ứng.
- `courses.js` lưu thông số bốn đường đua. `islands.js` dựng cảnh biển và rừng núi lửa. `wildlife.js` điều khiển xúc tu Kraken, T-Rex, bẫy, cảnh báo và né tránh. `guardians.js` quản lý cầu gãy, cứu hộ và camera.
- `models/Islands.blend` chứa các phần của T-Rex, đầu Kraken, cây cối, tàu, bẫy và địa hình. Three.js tạo xúc tu và hoạt ảnh theo thời điểm va chạm. Lệnh `blender -b -P models/islands.py` tạo lại thư viện này cùng `public/islands.glb` và ghi đè các thay đổi thủ công.
- `egypt.js` dựng đường lát đá, đền, cảnh quan và mặt cầu chia theo từng phiến đá. `desert.js` vẽ bầu trời sa mạc 360°. `guardians.js` điều khiển thời điểm xuất hiện, cánh tay, va chạm, đá rơi, hồi sinh và góc quay phụ.
- `models/Egypt.blend` chứa các phần mô hình của hai nhân vật và thư viện kiến trúc. Hoạt ảnh của hai nhân vật chạy theo vị trí tay đua bằng Three.js. `blender -b -P models/egypt.py` tạo lại tệp Blender và `public/egypt.glb`, ghi đè thay đổi thủ công. Giữ `models/build.py` cùng thư mục để dùng chung các hàm dựng hình.
- Các lệnh dev và build tự chạy `pack.mjs` để tính màu và đường viền từ ba tệp Blender GLB, đóng gói thành `packed/cup.bin` và tạo mã kiểm tra SHA-256 trong `packed/info.json`. Nếu đang chạy máy chủ dev khi thay mô hình, chạy lại `node pack.mjs`.
- `library.js` xử lý thanh tiến trình, lưu và đọc IndexedDB, kiểm tra gói trước khi dùng. `world.js` tạo và giữ cảnh riêng cho mỗi đường đua, dùng chung mô hình và hoạt ảnh. Trên màn hình nhỏ, ảnh nền trời dùng chiều rộng 2.560 px thay vì 4.096 px để giảm bộ nhớ đồ họa.
- gallery.js dùng lại các model và hoạt ảnh trong cuộc đua để xem cận cảnh.
- `handling.js` điều khiển kỹ thuật lái, `driveHud.js` và `handling.css` hiển thị trạng thái, `tracks.js` tạo dấu chân và hạt hiệu ứng theo nhịp chuyển động của từng thú. Chạy `node --test *.test.mjs` để kiểm tra các cơ chế đua và vật phẩm.
- `powers.js` xử lý vật phẩm, `powerFX.js` dựng hiệu ứng 3D và góc nhìn phụ, `arsenal.js` và `powers.css` hiển thị biểu tượng và hướng dẫn. Chạy `node --test powers.test.mjs` để kiểm tra năm vật phẩm sau khi cài các gói phụ thuộc.
- `opening.js` điều khiển máy quay và hoạt ảnh trước giờ đua. `replay.js` ghi các khoảnh khắc, nội suy vị trí, tư thế, chuyển động của thú, bẫy và vật phẩm. `film.js` điều khiển cảnh cán đích, phát lại và bảng thành tích. `awards.js` dựng sân khấu 3D và pháo hoa. `podium.js` điều chỉnh hướng nhìn, độ cao và hoạt ảnh ăn mừng của chín thú cưỡi trên bục.
- `models/Sakura.blend` có cúp ChampionsCup và các phần Helmet, Left, Right của sáu tay đua. Điểm xoay vai và cổ được gắn trong `world.js`.
- audio.js tổng hợp âm thanh bằng Web Audio.
- models/Sakura.blend là thư viện model được sắp sẵn để xem trong Blender 4.3. Màu nằm trong thuộc tính Color của lưới. Giữ nguyên tên mesh và gốc tọa độ cục bộ khi chỉnh sửa, xuất GLB với vertex colors và không áp dụng vị trí dàn cảnh vào lưới.
- Mở `models/Sakura.blend` và nhấn Space để xem chu kỳ 24 khung hình ở 24 fps. Trong Outliner, chọn đối tượng có tên kết thúc bằng `_Rig` để sửa tư thế và hoạt ảnh trong Pose Mode. Khung 25 lặp lại khung 1 để nội suy qua điểm nối.
- `models/glb/` chứa chín tệp GLB độc lập, mỗi tệp gồm một thú cưỡi có bộ xương và một hoạt ảnh. Khi xem GLB bằng công cụ khác, bật hiển thị màu đỉnh (COLOR_0). Viền mực trong game được vẽ bằng Three.js.
- `models/mounts.py` tạo thân, xương, trọng số biến dạng và hoạt ảnh của sáu con ban đầu. Ba thú cưỡi mới nằm trong `models/extra_mounts.py`. `models/build.py` gọi tệp này khi dựng toàn bộ thư viện. Giữ nguyên tên xương, tên đối tượng và tiền tố hoạt ảnh khi chỉnh sửa để world.js tìm đúng dữ liệu.
- `blender -b -P models/build.py` tạo lại models/Sakura.blend, models/Sakura-Trio.blend, các tệp trong models/glb và public/race.glb từ mã Python. Lệnh này ghi đè thay đổi thủ công trong các tệp đầu ra. Sau đó chạy `npm run offline` để cập nhật bản web và HTML.
- sky.js vẽ một bầu trời 360° duy nhất lúc khởi động. Núi, mây và mặt trời giữ nguyên phương khi máy quay xoay theo đường đua. Các giấy phép thư viện và phông chữ nằm trong licenses.

Đường đua và cơ chế được phát triển dựa trên các cảnh nhìn thấy trong video tham khảo. Các đoạn ngoài khung hình, cách tính điểm tăng tốc, hiệu ứng vật phẩm và AI là thiết kế riêng.


## Bản thử Đà Nẵng · Sông Hàn V2

Nhánh thử nghiệm bổ sung đường đua arcade 1.800 m, ba vòng, với cổng xuất phát Đà Nẵng, Cầu Rồng, phố ven sông, đường biển Mỹ Khê và khúc cua lấy cảm hứng từ Sơn Trà. Đây là một đường đua hư cấu, không phải bản đồ giao thông. Bốn đường đua trước vẫn có thể chọn từ màn hình chính. Bản HTML offline đã phát hành ở thư mục gốc không ghi đè; để tạo bản offline mới dùng lệnh dưới đây.

- V2 thiết kế lại mặt đường theo phân khu, dựng lại Cầu Rồng và bờ sông, mở rộng cảnh phố và bờ biển. Giữ nguyên quỹ đạo 1.800 m, các vị trí vật phẩm, luật va chạm và sự kiện của bản thử đầu.
- Chạy thử: `npm ci`, `npm run dev`, mở `/?map=danang`.
- Kiểm tra: `node --test *.test.mjs`; tạo bản static: `npm run build`.
- Xuất bản offline mới (tùy chọn): `npm run offline`.
- Trong cuộc đua: nhìn vạch cảnh báo ở Cầu Rồng, né rào và thúng chai, giữ lái qua gió ven biển, đón làn tăng tốc ở lễ hội pháo hoa Sông Hàn.

Cảm hứng thắng cảnh: [Cầu Rồng](https://danangfantasticity.com/en/places-to-visit/dragon-bridge), [Mỹ Khê](https://danangfantasticity.com/en/bien-my-khe), [Sơn Trà](https://danangfantasticity.com/en/heritage-landscape/the-son-tra-peninsula).

### V3: mô hình Blender

Bộ Cầu Rồng, cầu Sông Hàn, nhà phố, cảnh bãi biển và địa hình mới được dựng bằng Blender. Xem [nguồn mô hình và cách xuất lại](models/danang-v3/README.md). Đường đua và các chướng ngại/sự kiện giữ nguyên.

### V4: cây và tàu thuyền Mỹ Khê

Vẽ lại hàng dừa ven biển, bổ sung bàng nhiều tầng tán và phượng vĩ. Đội tàu cá, ghe lưới và thúng chai ngoài Mỹ Khê là cảnh nền chuyển động, không tính va chạm trong cuộc đua. Hai cây cầu V3, quỹ đạo đua và các sự kiện giữ nguyên. Xem [nguồn Blender và cách xuất lại](models/danang-v4/README.md).

## Đảo Khủng Long: bộ mẫu Blender mới

T‑Rex, thảm thực vật tiền sử, hóa thạch, núi lửa và đạo cụ đua đều có mẫu mới. Bố cục, đường chạy và luật đua cũ giữ nguyên. Xem [nguồn và cách tích hợp](models/dino-v1/README.md).

## Sảnh chính Sakura Sky Cup (Bản sảnh V9)

- Mở game vào sảnh arcade với tranh nền và hoạt ảnh 2D. Chọn **Đua thường**, chọn một trong 5 đường đua rồi bấm **Xuất phát**. Liên kết `?map=dino` chọn sẵn Đảo Khủng Long mà không tự xuất phát.
- **Thú cưỡi** là nơi duy nhất trong sảnh hiển thị mô hình 3D có thể xoay; `#mounts` mở thẳng mục này. Game chỉ nạp dữ liệu mô hình khi mở Thú cưỡi hoặc bắt đầu đua. Nếu trình duyệt không hỗ trợ WebGL 2, phòng Thú cưỡi dùng ảnh mẫu và vẫn cho chọn trang bị; cuộc đua 3D cần WebGL 2.
- **Skin** dùng bảng màu 2D để thử màu; chọn **Trang bị** để lưu và áp dụng khi đua. **Túi đồ** là nơi tra vật phẩm dùng trong trận. **Hồ sơ** giữ kỷ lục riêng của từng map. Cài đặt, trang bị và kỷ lục lưu trên từng trình duyệt, không cần tài khoản. Link cũ kèm `mount` chỉ áp dụng trong phiên, không tự ghi đè thú cưỡi đã lưu.

### Tiến trình tay đua V9

- Hoàn thành đủ ba vòng để ghi thành tích, nhận XP và cập nhật huy chương tốt nhất của đường đua. Không thưởng khi bỏ cuộc hoặc xem lại. Mỗi lần về đích nhận 40 XP; hạng 1/2/3 cộng thêm 40/25/15 XP; lần hoàn thành V9 đầu tiên trên mỗi đường đua cộng 20 XP. Mỗi cấp cần 120 XP.
- Vào **Hồ sơ** để xem nhiệm vụ, lịch sử gần đây và kỷ lục từng đường đua. Các danh hiệu mở bằng thành tích chỉ thay đổi hồ sơ, không tăng chỉ số, không khóa bộ skin và thú cưỡi V8. Kỷ lục cũ vẫn giữ nguyên; nhiệm vụ chỉ tính những lượt hoàn thành mới.
- Phòng **Túi đồ** mô tả cách dùng từng vật phẩm trong trận; không có cửa hàng, giao dịch hoặc xếp hạng trực tuyến.
