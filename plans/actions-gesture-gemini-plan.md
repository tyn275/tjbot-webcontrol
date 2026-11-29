# Kế hoạch Kỹ thuật Trang Hành động: Trợ lý AI AskMe & Thị giác Cử chỉ

> **Trạng thái**: Bản thiết kế kỹ thuật chi tiết (Chuẩn bị triển khai Giai đoạn 7 trong [ROADMAP.md](../ROADMAP.md))
> **Phạm vi**: Trang **Hành động (`actions`)** — Hợp nhất Trợ lý AI Chatbot (`AskMe`), Nhận diện cử chỉ tay trên trình duyệt (`Gesture`) và Giao tiếp phần cứng Robot TJBot (`MQTT`).
> **Ghi chú phạm vi**: Tab **Cấu hình (`wifi`)** không triển khai phân hệ riêng trong lộ trình này, luôn giữ nguyên màn hình giữ chỗ "Đang thực hiện" (`GymPlaceholderCard`).
> **Quy chuẩn áp dụng**: Tuân thủ [AGENTS.md](../AGENTS.md) và [docs/conventions.md](../docs/conventions.md).

---

## 1. Hiện trạng Hạ tầng & Độ trễ Thực tế

1. **Camera Live Stream (Giai đoạn 6 đã xong)**: Raspberry Pi chạy `rpicam-vid` + `ffmpeg` đẩy luồng RTSP lên MediaMTX và phát HLS (`.m3u8`) về trình duyệt qua `hls.js`. Phía Pi chỉ chạy **1 tiến trình `rpicam-vid` duy nhất** tại một thời điểm.
2. **Độ trễ thực tế đã đo kiểm**: Bấm giờ trực tiếp giữa camera robot ngoài thực tế và hình ảnh hiển thị trên web qua HLS cho độ trễ **khoảng 3 giây (~3s)**. Thông số này quyết định ngưỡng `Cooldown` chống kích hoạt lặp.
3. **Nền tảng tái sử dụng sẵn có trong repo**:
   - Giao tiếp MQTT: `buildCommand` (`src/services/mqtt/command.ts`), `dispatchRobotCommand` (`src/services/mqtt/mqtt-client.ts`), `startMqttStatusWatcher` (`src/services/mqtt/status-watcher.ts`).
   - Giới hạn phần cứng & lưu key: `HARDWARE_LIMITS` / `truncateTtsText` (`src/core/hardware-limits.ts`), `ai-key.storage.ts` (`sessionStorage`, key `tjbot_ai_session_key`), `useAiKey` (`src/hooks/useAiKey.ts`), `env` (`src/core/env.ts`).
4. **Kế thừa từ AskMe cũ (`F:/webcontrol`)**: Giữ nguyên trải nghiệm nhập API key, công tắc đọc loa TTS, nghe Mic S2T, khung chat và nút ngắt; đồng thời thay thế hoàn toàn các kỹ thuật cũ lỗi thời (`localStorage`, key trên URL query, `innerHTML` dễ XSS, tự ghép chuỗi lệnh thiếu nháy, CSS thô, file ~300 dòng thiếu cleanup).

---

## 2. Phân công Xử lý (Client vs Robot) & Công nghệ Sử dụng

### 2.1. Nhận diện cử chỉ chạy ở đâu? (Ranh giới Trình duyệt — Robot — Cloud)

| Thành phần                 | Chạy ở đâu?                 | Trách nhiệm cụ thể                                                                                                                                    | Lý do chọn kiến trúc này                                                                                                              |
| :------------------------- | :-------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **Nhận diện cử chỉ (CV)**  | **100% Client Trình duyệt** | Giải mã frame video (`Webcam` hoặc luồng HLS từ `<video>`), chạy suy luận phát hiện bàn tay + 21 khớp xương, lọc `Hold-to-Trigger` và `Cooldown`.     | Robot Raspberry Pi 4 không phải cài thêm thư viện CV hay sửa code Python, tránh quá tải CPU khi Pi đang encode H.264 stream liên tục. |
| **Phần cứng & Cảm biến**   | **Robot (Raspberry Pi 4)**  | Đẩy luồng camera thô qua RTSP, nhận/gửi bản tin MQTT, điều khiển LED/Servo (`Head`, `Arm`, `Wavehand`, `Rainbow`), đọc loa (`TextToSpeak`) & thu Mic. | Pi chỉ làm đúng tác vụ I/O thời gian thực và chấp hành lệnh gọn nhẹ qua MQTT.                                                         |
| **Chatbot & Vision (LLM)** | **Google Gemini Cloud API** | Trình duyệt gọi thẳng `/v1beta` bằng key người dùng nhập (`sessionStorage`) cho hội thoại ngắn và nhận diện **1 ảnh tĩnh JPEG** (`Pointing_Up`).      | Không stream video lên cloud AI -> chi phí API gần như bằng 0 khi chờ cử chỉ, chỉ tốn quota khi kích hoạt trả lời hoặc chụp 1 ảnh.    |

### 2.2. Framework & Công nghệ Chi tiết cho Từng Lớp

- **Nhận diện cử chỉ trên Trình duyệt (`@mediapipe/tasks-vision`)**:
  - **Framework**: Bộ thư viện **`@mediapipe/tasks-vision`** (Google MediaPipe Tasks Vision for Web), sử dụng cặp API **`FilesetResolver`** + **`GestureRecognizer`**.
  - **Engine thực thi client-side**: Chạy bằng **WebAssembly (`.wasm`)** kết hợp tăng tốc **WebGL2 (`delegate: 'GPU'`)** ngay trong tab trình duyệt (tự động lùi về `CPU` nếu thiết bị không hỗ trợ WebGL2), tốc độ suy luận ~15–30ms/frame.
  - **Model sử dụng**: Dùng model dựng sẵn **`gesture_recognizer.task`** của Google (tích hợp sẵn bộ dò bàn tay + 21 tọa độ khớp xương + phân loại cử chỉ chuẩn như `Open_Palm`, `Victory`, `Pointing_Up`, `Thumb_Up`, `Closed_Fist`, không cần tự huấn luyện model).
  - **Đóng gói & Tải tài nguyên offline**: File `.wasm` và `gesture_recognizer.task` đặt trực tiếp trong `public/mediapipe/`, nạp bằng `${env.basePath}mediapipe/...` để chạy ổn định trên GitHub Pages mà không phụ thuộc CDN ngoài; thư viện JS được nạp lười qua dynamic `import('@mediapipe/tasks-vision')` và tách thành chunk `mediapipe` riêng trong `vite.config.ts`.
  - **Vòng lặp xử lý khung hình**: Dùng `requestAnimationFrame` kiểm tra `video.readyState >= 2` và **chỉ gọi `recognizer.recognizeForVideo(video, performance.now())` khi `video.currentTime` thực sự thay đổi** (tránh chạy suy luận trùng trên cùng 1 khung hình khi luồng HLS Robot bị đứng/trễ), rồi vẽ 21 điểm khớp xương lên thẻ `<canvas>` phủ trên `<video>`.
- **Video Đầu vào**: `navigator.mediaDevices.getUserMedia` (cho Webcam máy tính/điện thoại) và `hls.js` (cho Camera Robot HLS, dùng chung hook tách khỏi `features/camera/`).
- **AI Hội thoại & Ảnh tĩnh**: Google Gemini REST API (`/v1beta` — ưu tiên các biến thể Gemini Flash tốc độ phản hồi ~300–800ms), giữ key trong `sessionStorage` (`tjbot_ai_session_key`).
- **Giao diện & Giao tiếp**: React 19 + TypeScript Strict + Bootstrap 5 + SCSS BEM (`_variables.scss`, `_feature-colors.scss`, `:root` CSS custom properties cho màu vẽ `<canvas>`), `i18next` (`vi`/`en`), `mqtt` v5 (WSS) qua `buildCommand()`.

### 2.3. Luồng Dữ liệu Tổng thể

```text
[Nguồn Video: Webcam (0ms) hoặc Camera Robot HLS (~3s)]
        │
        ▼ (Chỉ chạy ở Client Trình duyệt: requestAnimationFrame + WebAssembly/WebGL)
[@mediapipe/tasks-vision (GestureRecognizer + gesture_recognizer.task)]
        │
        ├──► Vẽ 21 khớp xương lên <canvas> overlay
        └──► Hold-to-Trigger + Cooldown (>= 4s với HLS để thoát đuôi video trễ ~3s)
                  │
                  ├──► Cử chỉ trực tiếp (Thumb_Up, Closed_Fist)
                  │         └──► MQTT buildCommand -> Pi thực thi phần cứng
                  │
                  └──► Cử chỉ kích hoạt AI (Open_Palm, Victory, Pointing_Up)
                            ├──► Listen S2T (s2t=...) hoặc Chụp 1 ảnh JPEG (<canvas>)
                            ├──► Gemini Flash API (header x-goog-api-key từ sessionStorage)
                            └──► Lọc Markdown + truncateTtsText -> TextToSpeak -> Loa Pi
```

---

## 3. Thiết kế Chi tiết Từng Phân hệ

### 3.1. Nguồn Video, Đồng bộ `rpicam-vid` & Bù Độ Trễ ~3s

| Tiêu chí               | Nguồn 1: Webcam Máy tính / Điện thoại            | Nguồn 2: Camera Robot (HLS từ Pi)                                                                      |
| :--------------------- | :----------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| **Cách thu video**     | `navigator.mediaDevices.getUserMedia`            | Thẻ `<video>` gắn `hls.js` (hook & config dùng chung ở `src/hooks/` & `src/services/media/`).          |
| **Độ trễ thực tế**     | ~0ms (phản hồi tức thì)                          | **~3 giây** (đã bấm giờ thực tế giữa camera Pi và giao diện web HLS).                                  |
| **Rủi ro CORS Canvas** | Không có (cùng nguồn local)                      | Yêu cầu server HLS bật `Access-Control-Allow-Origin: *` + `crossOrigin="anonymous"` để đọc pixel/chụp. |
| **Chống nhiễu & Lặp**  | `Hold-to-Trigger` **~0.6s**, `Cooldown` **2.5s** | `Hold-to-Trigger` **~1.2s**, **`Cooldown >= 4s`** (bắt buộc lớn hơn mốc trễ 3s).                       |

- **Tại sao phải đặt `Cooldown >= 4s` cho Camera Robot**: Khi người dùng giơ tay kích hoạt lệnh xong rồi hạ tay xuống, luồng HLS vẫn phát tiếp ~3 giây khung hình giơ tay còn nằm trong buffer. Đặt `Cooldown >= 4s` đảm bảo trôi qua hết phần khung hình trễ đó rồi mới nhận lượt cử chỉ mới, chống kích hoạt đúp.
- **Tránh xung đột phần cứng `rpicam-vid` với tab Phòng tập (`GymPage`)**:
  - `AppViewport.tsx` giữ `GymPage` luôn mount ngầm (`d-none`), còn `ActionsPage` mount/unmount khi chuyển tab.
  - Khi bật nguồn **Camera Robot**, `GesturePanel` gửi `CheckCamera()` trước để đọc `cam=on|off`: nếu đã `cam=on` thì gắn thẳng stream HLS và đánh dấu _dùng chung_ (unmount chỉ gọi `hls.destroy()`, **không** gửi `Camera("off")` làm tắt camera bên Phòng tập); nếu `cam=off` thì gửi `SetStreamingServer` + `Camera("on", "320x240")` (tối ưu độ trễ nhận diện) và tự dọn dẹp khi rời tab.

### 3.2. Dịch vụ AI Đa phương thức (`src/services/ai/`)

- **Bảo mật & Đồng bộ Key**: Key lưu ở `sessionStorage` qua `ai-key.storage.ts`; nâng `useAiKey()` lên tầng trang `ActionsPage` để cột trái (Gesture Vision) và cột phải (AskMe) đồng bộ ngay khi người dùng lưu/xóa key; gửi qua header `x-goog-api-key` (không gắn query URL).
- **Chọn Model & Hủy Request**: Tự khám phá `/v1beta/models` lọc các model reasoning nặng/embedding, ưu tiên Gemini Flash (cache danh sách model công khai qua `storage.ts`, tách biệt hoàn toàn với API Key); gửi `thinkingConfig: { thinkingBudget: 0 }` kèm retry HTTP 400 nếu model không hỗ trợ; lọc Chain-of-Thought; giới hạn `maxOutputTokens` ngắn; gắn `AbortController` cho mọi request.
- **Đa phương thức & Làm sạch TTS (`tts-sanitizer.ts`)**: Hỗ trợ đính kèm ảnh JPEG base64 (`inlineData`) cho `Pointing_Up`; trước khi gọi `TextToSpeak` phải xóa Markdown (``[*_#`~]``), gộp xuống dòng thành khoảng trắng, đổi `"` thành `'` và cắt theo `truncateTtsText(..., HARDWARE_LIMITS.TTS_MAX_WORDS)`.

### 3.3. Kịch bản 5 Cử chỉ Cốt lõi & Lệnh MQTT Chuẩn Hóa (`buildCommand`)

Các tham số dưới đây đã đối chiếu khớp với từng `*.commands.ts` hiện có trong dự án:

1. **Xòe bàn tay (`Open_Palm`) — Chào hỏi thông minh**: `Head("on", "green")` + `Wavehand("fast", 2)` -> hỏi Gemini Flash chào theo buổi trong <= 15 từ -> `TextToSpeak(text, "vi", "vi-VN-Standard-A", "Google")`.
2. **Giơ 2 ngón chữ V (`Victory`) — Hỏi đáp Giọng nói**: `Head("on", "blue")` + `Listen("on", 6, "vi-VN")` -> đợi `s2t=...` qua `startMqttStatusWatcher` (dùng parser chung `parseSpeechResult`) -> hỏi Gemini Flash -> `TextToSpeak(...)`.
3. **Giơ 1 ngón trỏ (`Pointing_Up`) — Nhận diện Đồ vật qua Ảnh**: Đếm ngược 1–2s + `Head("on", "yellow")` -> chụp 1 khung hình JPEG qua `<canvas>` (bắt lỗi `SecurityError` nếu nguồn HLS thiếu CORS) -> gửi `inlineData` lên Gemini Vision -> `TextToSpeak(...)`.
4. **Ngón cái hướng lên (`Thumb_Up`) — Phản hồi Vui vẻ (0 API)**: `Rainbow("7Color")` + `Wavehand("fast", 3)` + `Play("hello.mp3")`.
5. **Nắm bàn tay (`Closed_Fist`) — Dừng Khẩn cấp**: `Silent()` + `Head("off", "black")` + `Wavehand("off")`.

### 3.4. Ràng buộc Kiến trúc & Dọn dẹp Tài nguyên khi Triển khai

- **Cô lập feature**: Không import chéo giữa `features/*`; tách `useHlsPlayer`/`hls-config` ra `src/hooks/` & `src/services/media/` và `parseSpeechResult` ra `src/services/mqtt/`.
- **Kích thước & Kiểu dữ liệu**: File `<= 150` dòng, hàm `.ts <= 20` dòng, component `.tsx <= 40` dòng, tối đa 3 tham số, `0` `any`, Named Export 100%, render JSX thuần chống XSS, SCSS BEM + `vi`/`en` i18n, cập nhật thêm scope `gesture` và `actions` vào `commitlint.config.js` & `docs/git-workflow.md`.
- **Cleanup khi dừng hoặc unmount**: Giải phóng `track.stop()` (Webcam), `cancelAnimationFrame`, `GestureRecognizer.close()` (MediaPipe WASM), `hls.destroy()`, `AbortController.abort()`, hủy MQTT `statusWatcher`, gửi `Listen("off")` nếu đang thu âm, `Silent()` nếu đang phát và tắt `Camera("off")` nếu chính trang Hành động đã bật camera.

---

## 4. Bố cục Giao diện Trang Hành động (`src/pages/actions/`)

Áp dụng lưới 2 cột Bootstrap (`row g-4`) tương đồng `GymPage`:

- **Cột trái — Thị giác & Nhận diện Cử chỉ (`GesturePanel`)**:
  - Thanh điều khiển: Bật/Tắt nhận diện, chọn nguồn (`Webcam` / `Camera Robot`), công tắc an toàn _Cho phép cử chỉ gửi lệnh Robot_.
  - `GestureViewport`: `<video>` + `<canvas>` overlay vẽ 21 khớp xương bàn tay.
  - Thanh trạng thái: Tên cử chỉ, tiến trình `Hold-to-Trigger`, bộ đếm `Cooldown` (kèm ghi chú độ trễ ~3s khi dùng Camera Robot) và xem trước snapshot gần nhất.
- **Cột phải — Key, AskMe Chatbot & Quy tắc Cử chỉ**:
  - `KeySettings`: Nhập Gemini API Key (`password`), Lưu vào `sessionStorage`, Xóa key nhanh.
  - `AskMePanel`: Công tắc _Tự động đọc loa (TTS)_, bong bóng chat (hỏi tay / Mic S2T / cử chỉ + ảnh chụp), ô nhập + gửi + Mic S2T + nút Dừng (`Silent` / Abort).
  - `GestureRuleList`: Danh sách 5 quy tắc cử chỉ kèm công tắc bật/tắt riêng từng cử chỉ.

---

## 5. Lộ trình Thực hiện Theo Pha (Đồng bộ 1-1 với `ROADMAP.md`)

Mỗi pha hoàn thành phải vượt qua `npm run check` (`format:check`, `lint`, `typecheck`, `build`).

- **Pha T7.0 — Hạ tầng dùng chung, Assets MediaPipe & Commit Scopes**:
  - Bổ sung scope `gesture`, `actions` vào `commitlint.config.js` và `docs/git-workflow.md`.
  - Tách `hls-config.ts` & `useHlsPlayer.ts` sang `src/services/media/` & `src/hooks/useHlsPlayer.ts`; tách `parseSpeechResult` sang `src/services/mqtt/speech-parser.ts`.
  - Cài `@mediapipe/tasks-vision`, đặt `.wasm` + `gesture_recognizer.task` vào `public/mediapipe/`, cấu hình `manualChunks` tách `mediapipe` trong `vite.config.ts`.
- **Pha T7.1 — Dịch vụ AI Gemini Đa phương thức (`src/services/ai/`)**: `ai.types.ts`, `gemini-models.ts`, `gemini-provider.ts`, `tts-sanitizer.ts`.
- **Pha T7.2 — Phân hệ Chatbot AskMe (`src/features/askme/`)**: `askme.types.ts`, `askme.commands.ts`, `askme.i18n.ts`, `useAskMeChat.ts`, `useAskMeVoice.ts`, `KeySettings.tsx`, `ChatList.tsx`, `ChatInput.tsx`, `AskMePanel.tsx`, `askme.scss`.
- **Pha T7.3 — Phân hệ Thị giác Cử chỉ (`src/features/gesture/`)**: `gesture.types.ts`, `gesture.commands.ts`, `gesture.i18n.ts`, `hand-canvas.ts`, `frame-capture.ts`, `useWebcamStream.ts`, `useGestureRecognizer.ts`, `useGestureTrigger.ts`, `GestureViewport.tsx`, `GestureSourceSwitch.tsx`, `GestureRuleList.tsx`, `GesturePanel.tsx`, `gesture.scss`.
- **Pha T7.4 — Lắp ráp Trang Hành động & Nghiệm thu**: `src/pages/actions/ActionsPage.tsx`, `actions.scss`, nối vào `src/layout/AppViewport.tsx` (giữ nguyên placeholder `wifi`), kiểm thử cleanup & lệnh thật trên robot.

---

## 6. Các Điểm Cần Thống nhất Trước khi Triển khai

1. **CORS khi chụp ảnh từ Camera Robot HLS**: Nếu MediaMTX tại `hlsBaseUrl` chưa trả header `Access-Control-Allow-Origin: *`, trình duyệt sẽ chặn `canvas` đọc pixel (`SecurityError`). Lúc đó ta cần bật `hlsAllowOrigin: *` ở MediaMTX, hoặc UI tự khóa nguồn `Camera Robot` cho Gesture và gợi ý dùng `Webcam`.
2. **Lưu MediaPipe offline ở `public/mediapipe/`**: Đảm bảo chạy độc lập trên GitHub Pages (chỉ tải về trình duyệt khi người dùng bật nhận diện cử chỉ).
3. **Nhịp gộp Pull Request**: Khuyến nghị chia 2 đợt gọn — Đợt 1 (`T7.0`–`T7.2`: Hạ tầng + Gemini AI + AskMe) -> merge PR -> Đợt 2 (`T7.3`–`T7.4`: MediaPipe Gesture + ActionsPage).
