# Kế hoạch Phát triển Trang Hành động: Nhận diện Cử chỉ & Giao tiếp Gemini Flash

> **Trạng thái**: Bản thảo đề xuất thiết kế (Chưa triển khai mã nguồn)
> **Phạm vi**: Trang Hành động (`actions`) - Kết hợp Thị giác Cử chỉ (MediaPipe), Lệnh phần cứng Robot TJBot (MQTT) và Trợ lý AI (Gemini Flash).
> **Nguyên tắc ràng buộc**: Tuân thủ 100% 12 điều khoản trong [AGENTS.md](../../AGENTS.md).

---

## 1. Bối cảnh & Hiện trạng Hệ thống

Qua rà soát mã nguồn Web Control cũ, phần cứng Raspberry Pi (`cam_feature.py`, `cam_streaming.sh`) và kiến trúc hiện tại:

1. **Web Control cũ (`askme`)**: Đã có ý tưởng kết hợp ô nhập Gemini API Key, công tắc đọc loa (TTS), công tắc nghe (S2T) và công tắc bật Camera (`Camera("on", "320x240")`), nhưng phần Camera mới dừng ở mức hiện thẻ `<video>`, chưa gắn `Hls.js` và chưa liên kết dữ liệu hình ảnh với AI hay cử chỉ.
2. **Phần cứng Camera trên Raspberry Pi**: Sử dụng `rpicam-vid` đẩy qua `ffmpeg` lên RTSP server (MediaMTX) rồi phát lại về trình duyệt dưới dạng **HLS (`.m3u8`)**. Luồng này có **độ trễ tự nhiên từ 2 đến 6 giây** và hiện chỉ chạy duy nhất 1 tiến trình `rpicam-vid` trên Pi.
3. **Mô hình AI**: Sử dụng **Gemini Flash** (ưu tiên tốc độ phản hồi nhanh ~300-800ms, tối ưu `thinkingBudget: 0` và `maxOutputTokens` thấp), phù hợp cho các câu trả lời ngắn gọn (1-2 câu đọc ra loa) và nhận dạng vật thể đơn lẻ từ ảnh tĩnh, không dùng để xử lý luồng video liên tục hay bài toán suy luận phức tạp.

---

## 2. Kiến trúc Tổng thể (Hướng B: Edge Gesture + Gemini Flash)

Phân chia đúng vai trò cho từng tầng để đảm bảo tốc độ mượt mà, tiết kiệm API quota và không gây quá tải cho Raspberry Pi:

```text
[Luồng Video] ---> [MediaPipe Gesture trên Trình duyệt] (0 chi phí API, <30ms/frame)
                        |
                        +---> Cử chỉ điều khiển trực tiếp (Dừng, Khen, Bật đèn...)
                        |         +---> Gửi lệnh MQTT xuống Pi (Head, Arm, Rainbow, Silent)
                        |
                        +---> Cử chỉ kích hoạt AI (Chào hỏi, Hỏi đáp Mic, Nhận dạng đồ vật)
                                  +---> Gọi Mic Robot (Listen S2T) hoặc chụp 1 ảnh tĩnh
                                  +---> Gọi Gemini Flash (prompt ngắn)
                                  +---> Phát câu trả lời ra loa Robot (TextToSpeak)
```

---

## 3. Chiến lược Nguồn Camera & Xử lý Độ trễ

Trang Hành động hỗ trợ người dùng gạt chọn giữa **2 nguồn đầu vào video** cho bộ nhận diện cử chỉ:

| Tiêu chí               | Nguồn 1: Webcam Máy tính / Điện thoại                     | Nguồn 2: Camera Robot (HLS từ Pi)                                                                          |
| :--------------------- | :-------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| **Đặc điểm**           | Dùng `navigator.mediaDevices.getUserMedia`.               | Dùng thẻ `<video>` phát luồng HLS qua `hls.js`.                                                            |
| **Độ trễ**             | Gần như 0ms (phản hồi tức thì).                           | 2 - 6 giây do quy trình đóng gói RTSP -> HLS.                                                              |
| **Rủi ro kỹ thuật**    | Không có rủi ro CORS; cần xin quyền Camera trình duyệt.   | Yêu cầu server HLS bật CORS (`Access-Control-Allow-Origin: *`) để trình duyệt đọc được pixel từ `<video>`. |
| **Cơ chế chống nhiễu** | Giữ cử chỉ ~0.6 giây để kích hoạt, kèm Cooldown 2-3 giây. | Giữ cử chỉ ~1.5 giây (`Hold-to-Trigger`) + Cooldown 4 giây để tránh khung hình trễ lặp lại lệnh.           |

**Lưu ý đồng bộ phần cứng Camera trên Pi**: Trước khi kích hoạt Camera Robot ở trang Hành động, cần kiểm tra trạng thái hiện tại qua lệnh `CheckCamera()` (nếu đang bật sẵn từ trang Phòng tập thì gắn thẳng luồng HLS vào trình phát, tránh gửi trùng lệnh bật/tắt tiến trình `rpicam-vid`).

---

## 4. Kịch bản 5 Cử chỉ Cốt lõi (MediaPipe -> MQTT & Gemini Flash)

Sử dụng bộ nhận diện tay dựng sẵn của `@mediapipe/tasks-vision` (`GestureRecognizer`), ánh xạ 5 cử chỉ trực quan và an toàn nhất:

1. **Xòe bàn tay (`Open_Palm`) - Chào hỏi thông minh**
   - **Phản xạ phần cứng**: Gửi `Head("on", "green")` và `Wavehand("fast", 2)`.
   - **Tương tác Gemini Flash**: Gửi prompt ngắn kèm thời gian trong ngày (sáng/chiều/tối) yêu cầu chào lại tự nhiên trong tối đa 15 từ, sau đó gửi `TextToSpeak` phát ra loa robot.

2. **Giơ 2 ngón chữ V (`Victory`) - Kích hoạt Hỏi đáp Giọng nói**
   - **Phản xạ phần cứng**: Gửi `Head("on", "blue")` báo hiệu trạng thái lắng nghe và gửi `Listen("on", 6, "vi-VN")`.
   - **Tương tác Gemini Flash**: Khi nhận được kết quả `s2t=...` từ kênh `status`, gửi câu hỏi lên Gemini Flash, nhận câu trả lời 1-2 câu ngắn, lọc bỏ ký tự Markdown và đọc qua `TextToSpeak`.

3. **Giơ 1 ngón trỏ (`Pointing_Up`) - Nhận diện Đồ vật qua Ảnh tĩnh**
   - **Cơ chế**: Hiển thị đếm ngược 1-2 giây -> Bật `Head("on", "yellow")` -> Chụp duy nhất **1 khung hình tĩnh** qua `<canvas>`.
   - **Tương tác Gemini Flash**: Gửi ảnh kèm prompt cố định: _"Nhìn vật thể chính ở giữa ảnh và trả lời trong tối đa 15 từ xem đó là gì bằng tiếng Việt."_ -> Đọc kết quả ra loa bằng `TextToSpeak`.

4. **Ngón cái hướng lên (`Thumb_Up`) - Phản hồi Vui vẻ**
   - **Phản xạ phần cứng**: Gửi `Rainbow("7color")`, `Wavehand("fast", 3)` và phát âm thanh `Play("hello.mp3")` (không tốn lượt gọi API).

5. **Nắm bàn tay (`Closed_Fist`) - Dừng Khẩn cấp**
   - **Phản xạ phần cứng**: Gửi đồng loạt `Silent()`, `Head("off", "black")` và `Wavehand("off", 1)` để ngắt ngay lập tức mọi âm thanh, đèn và chuyển động tay.

---

## 5. Bố cục Giao diện Trang Hành động (2 Cột)

Áp dụng lưới 2 cột Bootstrap tương đồng với bố cục `GymPage`:

- **Cột trái - Thị giác & Nhận diện Cử chỉ**
  - Thanh điều khiển: Nút Bật/Tắt nhận diện, công tắc chọn nguồn (`Webcam` / `Camera Robot`), công tắc bật/tắt tự động phát lệnh sang Robot.
  - Khung Video trực tiếp kết hợp lớp `<canvas>` phủ lên trên để vẽ 21 điểm khớp xương bàn tay theo thời gian thực.
  - Thanh trạng thái nhận diện: Hiển thị tên cử chỉ đang bắt được, vòng/thanh tiến trình giữ tay (`Hold-to-Trigger`) và bộ đếm thời gian nghỉ (`Cooldown`).

- **Cột phải - Bảng Liên kết Hành động & Hội thoại Gemini**
  - Khung nhập **Gemini API Key** (lưu bảo mật trong `sessionStorage` qua `ai-key.storage.ts`) và các công tắc điều khiển: _Tự động đọc loa (TTS)_, _Cho phép cử chỉ điều khiển Robot_.
  - Bảng **"Quy tắc Cử chỉ -> Robot"** hiển thị trực quan 5 ánh xạ cử chỉ kèm nút bật/tắt riêng cho từng cử chỉ.
  - Khung chat hội thoại Gemini (hiển thị câu hỏi nhập tay hoặc từ Mic S2T, ảnh snapshot đính kèm nếu có, câu trả lời và log lệnh MQTT đã gửi).

---

## 6. Ràng buộc Kiến trúc & Lộ trình Triển khai Đề xuất

### 6.1. Tuân thủ Hợp đồng Phát triển (`AGENTS.md`)

- **Phân tầng & Cô lập module (Điều khoản 5)**: Tổ chức màn hình trang Hành động tại `src/pages/actions/` (hoặc tách dịch vụ AI tại `src/services/ai/`, bộ nhận diện cử chỉ tại `src/features/gesture/`, bộ hội thoại tại `src/features/askme/`). Không import chéo trực tiếp giữa các thư mục `src/features/*`.
- **Cổng phát lệnh (Điều khoản 2)**: Mọi lệnh Robot đều đi qua `buildCommand()` trong `src/services/mqtt/command.ts`.
- **Giới hạn kích thước (Điều khoản 3)**: Chia nhỏ từng custom hook (`useWebcamStream`, `useGestureRecognizer`, `useGestureOrchestrator`, `useGeminiChat`) để đảm bảo mọi file <= 150 dòng, hàm `.ts` <= 20 dòng, component/hook `.tsx` <= 40 dòng.
- **Dọn dẹp tài nguyên triệt để (Điều khoản 8)**: Bắt buộc giải phóng `requestAnimationFrame`, gọi `track.stop()` cho Webcam, gọi `close()` cho MediaPipe `GestureRecognizer`, `hls.destroy()` cho HLS player và `AbortController.abort()` cho request Gemini khi unmount hoặc đổi tab.
- **Tài nguyên offline/deploy**: Đặt tệp `.wasm` và model `gesture_recognizer.task` vào `public/mediapipe/` (dùng kèm `env.basePath`) để hoạt động ổn định trên GitHub Pages và tránh phụ thuộc CDN bên ngoài.

### 6.2. Lộ trình Thực hiện Theo Giai đoạn

1. **Bước 1 — Hoàn thiện nền tảng Camera (`Giai đoạn 6` trong ROADMAP.md)**:
   - Xây dựng `CameraPanel` phát luồng HLS thật từ Raspberry Pi.
   - Kiểm tra thực tế header **CORS** trên server HLS (`hlsBaseUrl`) để xác định khả năng đọc pixel trực tiếp từ Camera Robot.
2. **Bước 2 — Xây dựng Dịch vụ AI & Hội thoại Gemini (`Giai đoạn 7`)**:
   - Tạo `src/services/ai/gemini-provider.ts` hỗ trợ cả text và ảnh tĩnh (`inlineData`), kèm bộ lọc làm sạch văn bản trước khi đưa vào `TextToSpeak`.
   - Dựng khung giao diện 2 cột trang Hành động và tích hợp luồng chat + Mic S2T + đọc loa TTS.
3. **Bước 3 — Tích hợp Nhận diện Cử chỉ & Bộ điều phối Hành động**:
   - Tích hợp `@mediapipe/tasks-vision` (chế độ Webcam và/hoặc Camera Robot tùy kết quả test CORS).
   - Hoàn thiện lớp vẽ khung khớp xương bàn tay, cơ chế `Hold-to-Trigger` / `Cooldown`, và kết nối 5 cử chỉ với lệnh MQTT + Gemini Flash.
4. **Bước 4 — Kiểm thử & Nghiệm thu**:
   - Chạy `npm run check` (`format:check`, `lint`, `typecheck`, `build`) đạt 100%.
   - Kiểm thử thực tế trên Robot TJBot với từng cử chỉ và xác minh giải phóng hoàn toàn Webcam/HLS khi chuyển tab.
