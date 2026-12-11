# BẢN THIẾT KẾ TỔNG THỂ — Badminton: Rivals (GAME CẦU LÔNG 3D WEB MOBILE, MÀN HÌNH DỌC)

## 1. TỔNG QUAN & ĐỊNH HƯỚNG HÌNH ẢNH
- **Nền tảng:** Web 3D chạy mượt trên trình duyệt điện thoại (Three.js / WebGL), khóa **màn hình dọc (Portrait 9:16)**.
- **Phong cách đồ họa:** 3D stylized mịn không viền (kiểu Nintendo Switch Sports / Sportsmates), KHÔNG tả thực, KHÔNG nét mực truyện tranh comic.
- **Nhân vật:** Tỷ lệ lùn gọn (~3 đầu), **khuôn mặt phẳng mịn đơn giản** (không đánh khối mũi/má tả thực kiểu Pixar), giữ nguyên nét mặt cơ bản khi thi đấu hoặc khi bị đóng băng.
- **Sân & Camera:** Bám sát `02_arena_and_vfx/arena_indoor_3d_empty.png` và `gameplay_master_mockup_3d.png`.
  - Nhà thi đấu trong nhà trần cao thoáng, thảm xanh lá tiêu chuẩn viền sàn sáng.
  - Camera đối xứng chính giữa sau vạch cuối sân, đặt cao (~55° nhìn chếch xuống) và đủ xa để thấy rõ sân rộng rãi (mỗi nhân vật chiếm khoảng 1/6 chiều ngang sân, chạy 4 góc thoải mái) và chừa khoảng trống dưới đáy màn hình đặt cụm điều khiển mà không che vạch sân.

---

## 2. TỪ ĐIỂN THUẬT NGỮ UI TIẾNG VIỆT (KHÓA CỨNG)
- **Màn hình chính:** `Đấu Online`, `Đấu Bot`, `Tập luyện`, `Nâng cấp`, `Skills`, `Tủ đồ`, icon **bánh răng** (Cài đặt).
- **Trong trận & Điều hướng:** `Tạm dừng`, `Chơi lại`, `Về sảnh`, `Giao cầu`.
- **Chế độ Online:** `Đấu thường`, nút màu đỏ `Không sử dụng skill`, `Tạo phòng`, `Vào phòng`, `Ghép trận` (bị làm tối + gắn **icon ổ khóa SVG** dùng chung với icon ổ khóa của các skill chưa mở).
- **Thông báo ngắn trên sân:** `Đập`, `Nhảy đập`, `Phông cầu`, `Bỏ nhỏ`, `Tạt ngang`, `Cứu cầu`, `Ra ngoài`, `Chạm lưới`, `Đổi giao`, `Điểm set`, `Điểm trận`.
- **Đơn vị tiền tệ:** `Xu` (tuyệt đối không dùng "Xu sân" hay từ dài dòng).
- **Tên nhân vật:** Không đặt tên sẵn cho 6 ngoại hình (`01_characters/`). Người chơi tự nhập tên hiển thị khi lần đầu mở game.

---

## 3. LUẬT CÔNG BẰNG, CHỈ SỐ & TIẾN TRÌNH MỞ KHÓA
- **Không buff nhân vật:** 6 ngoại hình trong `01_characters/` có chỉ số gốc hoàn toàn giống nhau.
- **4 Chỉ số cày nâng cấp bằng `Xu`:**
  1. **Lực tay:** Tăng tốc độ quả cầu khi đập và độ sâu khi phông cầu.
  2. **Tốc độ:** Tăng vận tốc chạy nước rút và độ nhạy của bước chỉnh chân.
  3. **Thể lực:** Tăng độ dài thanh Stamina dưới chân và tốc độ hồi phục.
  4. **Cổ tay:** Mở rộng vùng sáng vòng chân trụ (điểm ngọt), giúp bỏ nhỏ sát lưới và bẻ góc gắt hơn.
- **Mở khóa dần:** Mới vào chỉ có ngoại hình cơ bản và 1 skill khởi đầu (`Tên lửa gió`), cày `Xu` mở dần các ngoại hình và skill khác (skill chưa mở hiện icon ổ khóa SVG).
- **Chế độ `Dev Mode` (Tách module riêng dễ xóa):**
  - Đặt 1 công tắc `Dev Mode` duy nhất bên trong menu icon **bánh răng** (Cài đặt).
  - Khi bật: mở khóa toàn bộ 6 ngoại hình, toàn bộ 9 Skills, max 4 chỉ số và full `Xu` để nhà phát triển tự do test cùng bạn bè.
  - **Bắt buộc:** Toàn bộ logic `Dev Mode` viết tách thành 1 file/module độc lập (ví dụ `devMode.js`) để sau khi test xong chỉ cần xóa 1 file là sạch sẽ, không dính vào lõi game.

---

## 4. CƠ CHẾ ĐIỀU KHIỂN & ĐỘNG CƠ VẬT LÝ 3D
- **Mỗi người chơi mang tối đa 1 Skill vào trận** (màn hình dọc cực thoáng: Joystick trái + Joystick phải + Nút Nhảy + 1 Nút Skill).
- **Joystick Trái (Thả nổi — Di chuyển):**
  - Xuất phát từ đứng yên: có đoạn **warm-up ngắn (~0.15s)** ở tốc độ đi bộ vừa → hỗ trợ nhấp–kéo–thả chỉnh chân trụ cực chuẩn, sau đó mới tăng tốc chạy nước rút.
  - Đã có đà chạy: **đổi hướng tức thì KHÔNG bị warm-up lại** (quan trọng để xử lý phản xạ `Đầu xạ Chú pháp`).
  - Thả tay có độ ghìm chân dừng gọn.
- **Joystick Phải (Ngắn, nhạy, thả tay là vung vợt — Release-to-Swing):**
  - Chạm nhẹ / lệch rất nhỏ trong vùng chết → bỏ nhỏ / đỡ gọn.
  - Kéo lên → `Phông cầu` (kéo càng xa tâm cầu càng sâu cuối sân).
  - Kéo xuống → `Đập` / `Tạt ngang` (kéo sát viền = hết lực).
- **Nút Nhảy:** Chạm = nhảy vừa; **nhấn giữ = nhảy cao hơn** (kết hợp đập gắt hoặc `Cầu lửa`).
- **Phạt đánh hụt (Whiff):** Đánh vào không khí bị khựng cooldown nhẹ **~0.3s** (chống spam đánh).
- **Vòng chân trụ (Landing Preview):** Vòng tròn điểm rơi co dần dưới mặt sân; đứng đúng tâm vòng sáng mới ra cú đánh chuẩn lực. Bị ẩn khi đối thủ tung `Cầu lửa` hoặc `Ảo ảnh`.
- **Thanh Thể lực (Stamina):** Nằm gọn dưới chân nhân vật, dùng chung cho chạy nước rút, nhảy đập và đa số Skills (trừ `Vô hạn thể lực` dùng cooldown và `Void Badminton` dùng thanh tích riêng).
- **Kiến trúc Vật lý Cầu Lông 3D (Tránh xung đột Skill):**
  - Quỹ đạo quả cầu tính bằng 3 tham số tách biệt trên từng cú đánh: `(v0, drag, gravity)` với lực cản không khí tỷ lệ bình phương vận tốc (`drag * v²`) tạo đúng nhịp vút nhanh rồi rơi cắm của cầu lông.
  - Tách hoàn toàn `visualAnimation` (động tác nhân vật diễn) khỏi `actualShot` (vật lý cầu thật) và gắn 2 cờ `hidePreview`, `unblockableByNormalHit` để các skill ghi đè mượt mà không phá vỡ lõi vật lý.
- **Quy tắc Slow-Motion nghệ thuật (chống spam):** Chỉ kích hoạt đúng 3 chỗ:
  1. 0.2–0.25s ngay đỉnh nhảy đập của `Cầu lửa` / `Ảo ảnh`, trả tốc độ 100% ngay khi cầu rời vợt.
  2. Khi kích hoạt `Đầu xạ Chú pháp`.
  3. Khoảnh khắc quả cầu chạm đất kết thúc `Điểm trận`.

---

## 5. DANH SÁCH 9 SKILLS & LUẬT CHỐNG XUNG ĐỘT

### Normal Skill
1. **Tên lửa gió** *(Skill khởi đầu)*: Bật lên → cú đánh tiếp theo tự chỉnh lực, độ cao và tăng trọng lực ở nửa sau quỹ đạo (kèm vệt gió 3D), cầu rơi cắm sớm hơn một nhịp; đối thủ phải canh timing sát tâm vòng chân trụ mới đỡ gọn.
2. **Robot**: Hiệu lực ~8–10 giây. Model nhân vật đổi sang tông **trắng/xám**, giao quyền điều khiển cho **AI mức trung bình** tự chạy và đánh trả an toàn (ít đập, thiên về giữ cầu không thua; gặp đối thủ yếu vẫn tự thắng được). Bấm lại nút skill để tắt sớm nếu muốn tự điều khiển lại.

### Rare Skill
3. **Flash**: Khi cầu rơi tới độ cao vừa tầm mà mình chạy không kịp, bấm đúng lúc → dịch chuyển tức thời tới vị trí cầu và tự trả 1 cú đánh gọn, hơi nhanh hơn thường, recovery cực nhanh (~0.3s). Bấm sai thời điểm (cầu quá cao hoặc đã chạm đất) không kích hoạt dịch chuyển.
4. **Vợt khổng lồ**: Hiệu lực ~6–8 giây. Cán vợt giữ nguyên kích thước, **phần mặt vợt phình to ra** (hơi lớn hơn thân người) → tăng mạnh vùng hitbox đón cầu, cực khó đánh hụt.
5. **Vô hạn thể lực**: **Không tốn Thể lực**, hồi theo thời gian (hiệu lực ~7–8s, cooldown ~20–25s). Khi bật sẽ bỏ hoàn toàn giới hạn Stamina (chạy không mệt, nhảy đập thoải mái), tăng tốc chạy và lực đánh (giữ nguyên độ cao nhảy để không lệch nhịp).

### Master Skill *(Ẩn vòng preview điểm rơi bên sân địch)*
6. **Cầu lửa**: Tốn nhiều Thể lực (~65–70%). Vợt bốc lửa 3D (~0.5s báo hiệu) → cú đánh tiếp theo (nhất là kết hợp giữ Nhảy bật cao rồi kéo xuống đập) bắn ra quả cầu lửa 3D tốc độ cực nhanh, ẩn preview. Đối thủ đỡ bằng cú đánh thường sẽ bị bật vợt không thủ nổi (chỉ có thể cứu bằng `Flash` đúng nhịp).
7. **Ảo ảnh**: Hiệu lực trong một khoảng thời gian ngắn, ẩn preview và **diễn sai Animation hoàn toàn**:
   - Kéo xuống đập (hoặc nhảy đập): diễn animation nhảy đập mạnh (kèm slow-motion nhẹ 0.25s) nhưng cầu thực tế rơi nhẹ hẫng sát mép lưới (bỏ nhỏ chết).
   - Kéo lên phông cầu: diễn animation bỏ nhỏ/hất nhẹ nhưng cầu thực tế phóng nhanh theo quỹ đạo thấp rồi cắm sâu cuối vạch.
8. **Đầu xạ Chú pháp**: Kích hoạt bất kỳ lúc nào **trừ khi đối thủ đang nhảy** (lúc đối thủ trên không, nút skill tự tối). Khi bật: game **slow-motion**, hiện chuỗi bóng 3D xanh sáng viền xanh biển chỉ 1 hướng bắt buộc. Cả hai người có cửa sổ phản xạ gắt (~0.5s) để bẻ joystick theo đúng hướng đó. Ai không kịp → bị **ép phẳng 2D (`scale.z = 0.02`) đóng băng trong tấm kính xanh mỏng** ~1.5–2 giây (bám sát `02_arena_and_vfx/vfx_frozen_2d_glass_pane.png`, giữ nguyên mặt mặc định). Người còn lại đánh cầu sang sân kia ăn điểm.

### Legendary Skill *(Cấp cao nhất)*
9. **Void Badminton**: Không dùng Thể lực thường mà **tích thanh riêng rất chậm** qua các pha đập mạnh và ăn điểm. Khi đủ thanh và bật lên: toàn bộ nhà thi đấu biến mất vào khoảng không tối (cắt thẳng không cần animation nền), có **animation thảm sân xanh thu ngắn lại thành hình vuông**, trọng lực tăng nặng làm nhịp cầu siêu nhanh. Người bật skill **phóng to cả cơ thể lẫn vợt thành dạng Boss** (~1.45x) với tầm đánh và tốc độ áp đảo trong ~8–10 giây.

### Luật ưu tiên chống lỗi
- Không cho phép bật đè `Void Badminton` thứ hai khi lãnh địa đầu tiên đang hoạt động.
- Trong chế độ `Không sử dụng skill`, ẩn toàn bộ UI Skill và thanh tích `Void Badminton`.

---

## 6. BA CHẾ ĐỘ CHƠI & GỢI Ý HẠ TẦNG ONLINE
- **Đấu Online:** Chọn `Đấu thường` hoặc nút đỏ `Không sử dụng skill` → Chọn `Tạo phòng` / `Vào phòng` (nhập mã phòng) hoặc thấy nút `Ghép trận` (bị làm tối + icon ổ khóa SVG).
  - **Yêu cầu hạ tầng:** Không cần thuê server riêng phức tạp, độ trễ thấp để chơi mượt giữa 2 điện thoại qua mã phòng. Claude tự đánh giá và chọn phương án tốt nhất trong các lựa chọn miễn phí/nhẹ như **WebRTC DataChannel (qua PeerJS hoặc Firebase/Cloudflare làm signaling)** hoặc **Cloudflare Workers + Durable Objects** hoặc **Firebase Realtime Database**, đảm bảo đồng bộ mượt các pha slow-motion (`Đầu xạ Chú pháp`, `Cầu lửa`, `Ảo ảnh`) và không đóng băng oan do ping.
- **Đấu Bot:** Đấu bình thường như người thật. Có bảng cài đặt trước trận: bật/tắt `Không sử dụng skill`, chỉnh độ khó Bot (`Dễ`, `Trung bình`, `Khó`, `Cao thủ`), chọn điểm thắng (`11` hoặc `21`).
- **Tập luyện:** Vô hạn cầu (tự cấp cầu lại ngay không cần nhặt). Có bảng chỉnh nhanh ngay trong sân: Bot `Đứng yên` / `Di chuyển đỡ cầu` / `Bắn cầu bổng tập đập`, bật/tắt hồi Thể lực & hồi chiêu tức thì.

---

## 7. HƯỚNG DẪN CHỐNG FLOP MẶT & BÁM ĐÚNG THƯỚC ĐO 3D (BẮT BUỘC)
- **Không tự vẽ khuôn mặt bằng hình khối 3D thô:** Thư mục `04_face_textures_ready_to_use/` đã có sẵn 4 ảnh texture PNG nền trong suốt 512×512 (`face_normal.png`, `face_focused.png`, `face_happy.png`, `face_tense.png`) kèm bảng biểu cảm tham khảo `02_arena_and_vfx/ref_face_expressions_2x2.png`.
  - Dùng trực tiếp các PNG nền trong suốt này làm **Decal / Curved Plane Texture** dán sát lên mặt trước khối cầu đầu (`THREE.TextureLoader`, `transparent: true`, `depthWrite: false`, `polygonOffset: true`) để khuôn mặt luôn đẹp sắc nét trên mọi màu da.
  - Tự động đổi biểu cảm theo tình huống: `face_normal.png` (mặc định & khi bị đóng băng `Đầu xạ Chú pháp`), `face_focused.png` (lúc nhảy đập / bật skill công), `face_happy.png` (lúc ăn điểm / thắng trận), `face_tense.png` (lúc Thể lực thấp < 25% hoặc đang rướn cứu cầu khó).
- **Bám chính xác thông số thước đo trong `05_measured_blueprints/`:**
  - `blueprint_01_character_ruler.png`: Tổng chiều cao nhân vật `1.15m` (tỷ lệ 3.0 đầu), bán kính đầu `~0.21m`, đường mắt ở `2.35H`, vai ở `1.77H`, gấu áo ở `1.20H`.
  - `blueprint_02_court_camera_ruler.png`: Sân `13.4m × 6.1m`, lưới cao `1.55m`, Camera `FOV 42°–45°`, vị trí `(0, 11.5, +12.0)`, góc nhìn chếch `-55°`, đặt toàn bộ cụm Joystick + Nhảy + Skill ở vùng an toàn phía dưới vạch cuối sân.
- **Vợt & Quả cầu 3D:** Bám đúng kiểu dáng gọn sạch trong `02_arena_and_vfx/ref_racket_and_shuttlecock_3d.png`.
