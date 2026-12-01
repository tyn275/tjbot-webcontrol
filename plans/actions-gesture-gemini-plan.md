# Kế hoạch Kỹ thuật Trang Hành động: Trợ lý AI AskMe & Thị giác Cử chỉ

> **Trạng thái**: Bản thiết kế kỹ thuật đã chốt thông số (Chuẩn bị triển khai Giai đoạn 7 trong [ROADMAP.md](../ROADMAP.md))
> **Phạm vi**: Trang **Hành động (`actions`)** — Hợp nhất Trợ lý AI Chatbot (`AskMe`), Nhận diện cử chỉ tay qua **100% Camera của Robot TJBot** (`Gesture`) và Giao tiếp phần cứng (`MQTT`).
> **Ghi chú phạm vi**: Tab **Cấu hình (`wifi`)** không triển khai phân hệ riêng trong lộ trình này, luôn giữ nguyên màn hình giữ chỗ "Đang thực hiện" (`GymPlaceholderCard`).
> **Quy chuẩn áp dụng**: Tuân thủ [AGENTS.md](../AGENTS.md) và [docs/conventions.md](../docs/conventions.md).

---

## 1. Hiện trạng Hạ tầng & Thông số Thực tế đã Chốt

1. **Camera Live Stream của TJBot (Giai đoạn 6 đã xong)**: Raspberry Pi chạy `rpicam-vid` + `ffmpeg` đẩy RTSP lên MediaMTX và phát HLS (`.m3u8`) về trình duyệt qua `hls.js`. Phía Pi chỉ chạy **1 tiến trình `rpicam-vid` duy nhất** tại một thời điểm.
2. **Định hướng nguồn hình ảnh**: **Chỉ sử dụng duy nhất Camera trên Robot TJBot (không dùng webcam máy tính/laptop)** để giữ đúng bản chất robot tự quan sát và tương tác cùng học sinh STEM.
3. **Độ trễ thực tế đã đo kiểm**: Độ trễ hiển thị HLS trên web so với camera robot thật là **khoảng 3 giây (~3s)**. Trên web áp dụng cơ chế giữ tư thế **`Hold-to-Trigger = 3s` kèm đồng hồ đếm ngược trực quan (`3 → 2 → 1`)** ngay khi MediaPipe bắt được tay (tổng thời gian giữ tay ngoài thực tế ~6s) và **`Cooldown >= 4s`**.
4. **Nền tảng tái sử dụng sẵn có trong repo**:
   - Giao tiếp MQTT: `buildCommand` (`src/services/mqtt/command.ts`), `dispatchRobotCommand` (`src/services/mqtt/mqtt-client.ts`), `startMqttStatusWatcher` (`src/services/mqtt/status-watcher.ts`).
   - Giới hạn & lưu key: `HARDWARE_LIMITS` / `truncateTtsText` (`src/core/hardware-limits.ts`), `ai-key.storage.ts` (`sessionStorage`, key `tjbot_ai_session_key`), `useAiKey` (`src/hooks/useAiKey.ts`), `env` (`src/core/env.ts`).
5. **Kế thừa AskMe cũ (`F:/webcontrol`)**: Giữ trải nghiệm nhập API key, công tắc đọc loa TTS, nghe Mic S2T, khung chat và nút ngắt; loại bỏ `localStorage`, key trên URL query, `innerHTML`, tự ghép chuỗi lệnh thiếu nháy, CSS thô và code thiếu dọn dẹp tài nguyên.

---

## 2. Phân công Xử lý (Client vs Robot) & Công nghệ Sử dụng

### 2.1. Nhận diện cử chỉ chạy ở đâu? (Ranh giới Trình duyệt — Robot — Cloud)

| Thành phần                 | Chạy ở đâu?                 | Trách nhiệm cụ thể                                                                                                                                     | Lý do chọn kiến trúc này                                                                                                              |
| :------------------------- | :-------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------ |
| **Nhận diện cử chỉ (CV)**  | **100% Client Trình duyệt** | Kéo luồng HLS từ Camera TJBot về `<video>`, chạy suy luận phát hiện bàn tay + 21 khớp xương, chạy đồng hồ đếm `3s`, lọc rung HLS và `Cooldown >= 4s`.  | Robot Raspberry Pi 4 không phải cài thêm thư viện CV hay sửa code Python, tránh quá tải CPU khi Pi đang encode H.264 stream liên tục. |
| **Phần cứng & Cảm biến**   | **Robot (Raspberry Pi 4)**  | Đẩy luồng camera thô qua RTSP, nhận/gửi bản tin MQTT, điều khiển LED/Servo (`Head`, `Arm`, `Wavehand`, `Rainbow`), đọc loa (`TextToSpeak`) & thu Mic.  | Pi chỉ làm đúng tác vụ I/O thời gian thực và chấp hành lệnh gọn nhẹ qua MQTT.                                                         |
| **Chatbot & Vision (LLM)** | **Google Gemini Cloud API** | Trình duyệt gọi thẳng `/v1beta` bằng key người dùng nhập (`sessionStorage`), khóa cứng các model Flash, kèm tri thức dự án và **1 ảnh JPEG** khi chụp. | Không stream video lên cloud AI -> chi phí API = 0 khi chờ tay, phản hồi 0.3–0.8s phù hợp giao tiếp giọng nói STEM.                   |

### 2.2. Framework & Công nghệ Chi tiết cho Từng Lớp

- **Nhận diện cử chỉ trên Trình duyệt (`@mediapipe/tasks-vision`)**:
  - **Framework**: **`@mediapipe/tasks-vision`** (Google MediaPipe Tasks Vision for Web), sử dụng **`FilesetResolver`** + **`GestureRecognizer`**.
  - **Engine thực thi client-side**: **WebAssembly (`.wasm`)** kết hợp tăng tốc **WebGL2 (`delegate: 'GPU'`)** ngay trong tab trình duyệt (tự lùi về `CPU` nếu thiết bị không hỗ trợ WebGL2), tốc độ suy luận ~15–30ms/frame.
  - **Model dựng sẵn**: **`gesture_recognizer.task`** của Google (tích hợp dò bàn tay + 21 khớp xương + phân loại cử chỉ chuẩn `Open_Palm`, `Victory`, `Pointing_Up`, `Thumb_Up`, `Closed_Fist`).
  - **Tài nguyên offline**: Đặt `.wasm` và `gesture_recognizer.task` trong `public/mediapipe/`, nạp qua `${env.basePath}mediapipe/...` cho GitHub Pages; thư viện JS nạp lười qua dynamic `import('@mediapipe/tasks-vision')` và tách thành chunk `mediapipe` riêng trong `vite.config.ts`.
  - **Vòng lặp xử lý khung hình HLS**: Dùng `requestAnimationFrame` kiểm tra `video.readyState >= 2` và **chỉ gọi `recognizer.recognizeForVideo(video, performance.now())` khi `video.currentTime` thực sự thay đổi** (tránh suy luận trùng trên cùng 1 khung hình khi HLS khựng), rồi vẽ 21 khớp xương lên `<canvas>` phủ trên `<video>`.
- **Video Đầu vào Robot**: Thẻ `<video crossOrigin="anonymous">` gắn `hls.js` (dùng chung hook & `buildDefaultHlsUrl` tách khỏi `features/camera/`).
- **AI Hội thoại & Ảnh tĩnh**: Google Gemini REST API (`/v1beta` — khóa cứng họ Gemini Flash), giữ API Key trong `sessionStorage` (`tjbot_ai_session_key`).
- **Giao diện & Giao tiếp**: React 19 + TypeScript Strict + Bootstrap 5 + SCSS BEM (`_variables.scss`, `_feature-colors.scss`, `:root` CSS vars cho `<canvas>`), `i18next` (`vi`/`en`), `mqtt` v5 (WSS) qua `buildCommand()`.

### 2.3. Luồng Dữ liệu Tổng thể

```text
[Camera Robot TJBot (Pi rpicam-vid -> MediaMTX HLS, độ trễ ~3s)]
        │
        ▼ (Chỉ chạy ở Client Trình duyệt: <video crossOrigin="anonymous"> + WASM/WebGL)
[@mediapipe/tasks-vision (GestureRecognizer + gesture_recognizer.task)]
        │
        ├──► Vẽ 21 khớp xương lên <canvas> + Đồng hồ đếm ngược 3s trên web (Grace ~350ms)
        └──► Cooldown >= 4s sau khi nổ lệnh (thoát hết 3s khung hình cũ còn trong buffer HLS)
                  │
                  ├──► Cử chỉ trực tiếp (Thumb_Up, Closed_Fist)
                  │         └──► MQTT buildCommand -> Pi thực thi phần cứng
                  │
                  └──► Cử chỉ kích hoạt AI (Open_Palm, Victory, Pointing_Up)
                            ├──► Listen S2T (s2t=...) hoặc Chụp 1 ảnh JPEG (<canvas>)
                            ├──► Gemini Flash API (x-goog-api-key + systemInstruction + tri thức TJBot)
                            └──► Lọc Markdown + truncateTtsText -> TextToSpeak -> Loa Pi
```

---

## 3. Thiết kế Chi tiết Từng Phân hệ

### 3.1. Camera Robot HLS (~3s), Đồng hồ đếm 3s & Đồng bộ `rpicam-vid`

- **Thông số bù trễ cho Camera TJBot**:
  - **Độ trễ truyền HLS**: ~3 giây.
  - **Thời gian giữ trên web (`Hold-to-Trigger`)**: **`3.0 giây`** (hiển thị đồng hồ đếm ngược `3 → 2 → 1` kèm thanh/vòng tiến trình ngay trên khung video khi MediaPipe phát hiện tay). Tổng thời gian học sinh giơ tay ngoài thực tế ~`6s` — rõ ràng, dễ căn, đồng thời chụp `Pointing_Up` rất nét ở giây thứ 0.
  - **Chống rớt khung hình (Grace period)**: Khoảng **`350ms`** không reset bộ đếm về 0 ngay nếu luồng HLS bị nén nhòe làm MediaPipe mất tay thoáng qua 1–2 frame.
  - **Thời gian nghỉ (`Cooldown`)**: **`>= 4.0 giây`** sau khi kích hoạt lệnh thành công để trôi qua hoàn toàn ~3 giây khung hình giơ tay cũ còn nằm trong buffer HLS, chống kích hoạt đúp.
  - **Độ phân giải gợi ý**: Mặc định `320x240` (nhẹ, ít nghẽn) hoặc cho phép chọn `640x480` nếu mạng tốt để tay ở xa 1–1.5m rõ hơn.
- **Yêu cầu CORS để đọc pixel / chụp ảnh**: `<video>` bắt buộc gắn `crossOrigin="anonymous"`; phía server HLS (`hlsBaseUrl`) cần trả `Access-Control-Allow-Origin: *`. Nếu bị trình duyệt chặn đọc pixel (`SecurityError`), bắt ngoại lệ và báo rõ trạng thái thiếu CORS trên UI (không sập trang).
- **Tránh xung đột phần cứng `rpicam-vid` với tab Phòng tập (`GymPage`)**:
  - Trước khi bật thị giác ở tab Hành động, gửi `CheckCamera()` để đọc `cam=on|off`:
  - Nếu `cam=on`: Gắn thẳng URL từ `buildDefaultHlsUrl(botId)` (`${env.hlsBaseUrl}/hls/${botId}/index.m3u8`), **không** gửi lại `SetStreamingServer`/`Camera("on")`, đánh dấu _dùng chung_ (khi unmount chỉ `hls.destroy()`, không gửi `Camera("off")` làm tắt mất camera bên Phòng tập).
  - Nếu `cam=off`: Gửi `SetStreamingServer` + `Camera("on", resolution)` và tự tắt dọn dẹp khi rời tab.

### 3.2. Dịch vụ AI Gemini Flash, Khóa Model & Nhúng Tri thức TJBot (`src/services/ai/`)

- **Khóa cứng Model Flash cho BYOK**:
  - Người dùng chỉ nhập **API Key** (không chọn model trên UI). Mã nguồn `gemini-models.ts` tự khám phá `/v1beta/models` và lọc cứng: **chỉ chấp nhận các model có `"flash"` hỗ trợ `generateContent`**, chặn hoàn toàn `pro`, `ultra`, `embedding`, `exp`, `aqa`.
  - Thứ tự ưu tiên: `gemini-2.5-flash` (kèm `thinkingConfig: { thinkingBudget: 0 }`) $\rightarrow$ `gemini-2.0-flash` $\rightarrow$ `*-flash-lite` (tự động retry bỏ `thinkingConfig` nếu gặp HTTP 400; lọc bỏ Chain-of-Thought nếu có).
  - Key đọc từ `sessionStorage` qua `useAiKey()` (nâng lên `ActionsPage`), gửi qua header `x-goog-api-key` (không gắn `?key=` lên URL) và gắn `AbortController`.
- **Nhân cách TJBot & Nhúng Tri thức Dự án (`tjbot-knowledge.ts` + `systemInstruction`)**:
  - **Định danh nhân vật**: Quy định trong `systemInstruction` luôn xưng là **TJBot** (robot giáo dục STEM), không tự xưng là Gemini hay mô hình của Google.
  - **Hồ sơ Tri thức Chuẩn (`Context Injection`)**: Đóng gói sẵn tài liệu chuẩn xác về đơn vị sáng lập (Trường CNTT&TT), giảng viên phụ trách (ví dụ giảng viên Nguyễn Đức Tiến...) và thông tin STEM của TJBot vào tệp `src/services/ai/tjbot-knowledge.ts` để kẹp cùng `systemInstruction`. Kèm **luật chống bịa (Anti-hallucination)**: thông tin nào không có trong hồ sơ tri thức thì trả lời trung thực là TJBot chưa được cập nhật, không tự suy đoán.
  - **Hội thoại nhiều lượt & Đa phương thức**: Giữ **4–6 lượt tin nhắn gần nhất** trong mảng `contents` để học sinh hỏi nối tiếp tự nhiên; hỗ trợ đính kèm 1 ảnh JPEG base64 (`inlineData`) cho `Pointing_Up`; trước khi gọi `TextToSpeak` chỉ cần xóa Markdown (``[*_#`~]``), gộp xuống dòng thành khoảng trắng và cắt theo `truncateTtsText(..., HARDWARE_LIMITS.TTS_MAX_WORDS)` (không đổi `"` thành `'` vì `buildCommand` đã dùng `JSON.stringify`).

### 3.3. Kịch bản 5 Cử chỉ Cốt lõi & Lệnh MQTT Chuẩn Hóa (`buildCommand`)

Các tham số đối chiếu đúng chữ ký `src/features/*/*.commands.ts`:

1. **Xòe bàn tay (`Open_Palm`) — Chào hỏi thông minh**: `Head("on", "green")` + `Wavehand("fast", 2)` -> hỏi Gemini Flash chào theo buổi trong <= 15 từ -> `TextToSpeak(text, "vi", "vi-VN-Standard-A", "Google")`.
2. **Giơ 2 ngón chữ V (`Victory`) — Hỏi đáp Giọng nói**: `Head("on", "blue")` + `Listen("on", 6, "vi-VN")` -> đợi `s2t=...` qua `startMqttStatusWatcher` (dùng parser chung `parseSpeechResult`) -> hỏi Gemini Flash -> `TextToSpeak(...)`.
3. **Giơ 1 ngón trỏ (`Pointing_Up`) — Nhận diện Đồ vật qua Ảnh**: Giữ tay + vật cố định trước camera theo đồng hồ `3s` -> `Head("on", "yellow")` -> chụp 1 khung hình JPEG qua `<canvas>` ngay khi đếm xong `0` -> gửi `inlineData` lên Gemini Flash Vision -> `TextToSpeak(...)`.
4. **Ngón cái hướng lên (`Thumb_Up`) — Phản hồi Vui vẻ (0 API)**: `Rainbow("7Color")` + `Wavehand("fast", 3)` + `Play("hello.mp3")`.
5. **Nắm bàn tay (`Closed_Fist`) — Ngừng hoạt động / Đưa robot về nghỉ**: `Silent()` + `Head("off", "black")` + `Wavehand("off")`.

### 3.4. Ràng buộc Kiến trúc & Dọn dẹp Tài nguyên

- **Cô lập feature**: Không import chéo giữa `features/*`; tách `useHlsPlayer`, `hls-config`, `buildDefaultHlsUrl` ra `src/hooks/` & `src/services/media/`, và `parseSpeechResult` ra `src/services/mqtt/`.
- **Quy chuẩn code**: File `<= 150` dòng, hàm `.ts <= 20` dòng, component `.tsx <= 40` dòng, tối đa 3 tham số, `0` `any`, Named Export 100%, render JSX thuần chống XSS, SCSS BEM + `vi`/`en` i18n, cập nhật thêm scope `gesture` và `actions` vào `commitlint.config.js` & `docs/git-workflow.md`.
- **Cleanup khi tắt tính năng hoặc unmount**: Hủy `requestAnimationFrame`, gọi `GestureRecognizer.close()`, `hls.destroy()`, `AbortController.abort()`, hủy MQTT `statusWatcher`, gửi `Listen("off")` nếu đang thu âm, `Silent()` nếu đang phát và chỉ gửi `Camera("off")` nếu chính trang Hành động đã bật camera. Mọi thao tác thu hồi tài nguyên phải dọn state cục bộ trước bất kể MQTT có đang kết nối hay không.

---

## 4. Bố cục Giao diện Trang Hành động (`src/pages/actions/`)

Áp dụng lưới 2 cột Bootstrap (`row g-4`) tương đồng `GymPage`:

- **Cột trái — Thị giác Cử chỉ qua Camera TJBot (`GesturePanel`)**:
  - Thanh điều khiển: Nút Bật/Tắt nhận diện Camera Robot, chọn độ phân giải nhận diện (`320x240` / `640x480`), công tắc an toàn _Cho phép cử chỉ gửi lệnh Robot_.
  - `GestureViewport`: `<video crossOrigin="anonymous">` phát HLS Camera TJBot + `<canvas>` overlay vẽ 21 khớp xương + lớp phủ đồng hồ đếm ngược **`3 → 2 → 1`** (`GestureCountdownOverlay`).
  - Thanh trạng thái: Tên cử chỉ đang nhận, thanh đếm `3s` / `Cooldown >= 4s`, nhắc nhở độ trễ ~3s của Camera Robot và ảnh snapshot gần nhất khi dùng `Pointing_Up`.
- **Cột phải — Key, AskMe Chatbot & Quy tắc Cử chỉ**:
  - `KeySettings`: Nhập Gemini API Key (`password`), Lưu vào `sessionStorage`, Xóa key nhanh.
  - `AskMePanel`: Công tắc _Tự động đọc loa (TTS)_, bong bóng chat (hỏi tay / Mic S2T / cử chỉ + ảnh chụp), ô nhập + gửi + Mic S2T + nút Dừng để hủy lượt Gemini đang chờ, dừng Mic, tắt nhận diện cử chỉ và gửi lệnh ngắt loa, dừng vẫy tay, tắt đèn. Các câu trả lời đã hiển thị được giữ trong lịch sử.
  - `GestureRuleList`: Danh sách 5 quy tắc cử chỉ kèm công tắc bật/tắt riêng từng cử chỉ.

---

## 5. Lộ trình Thực hiện Theo Pha (Đồng bộ 1-1 với `ROADMAP.md`)

Mỗi pha hoàn thành phải vượt qua `npm run check` (`format:check`, `lint`, `typecheck`, `build`).

- **Pha T7.0 — Hạ tầng dùng chung, Assets MediaPipe & Commit Scopes**:
  - Bổ sung scope `gesture`, `actions` vào `commitlint.config.js` và `docs/git-workflow.md`.
  - Tách `hls-config.ts`, `buildDefaultHlsUrl` & `useHlsPlayer.ts` sang `src/services/media/` & `src/hooks/useHlsPlayer.ts`; tách `parseSpeechResult` sang `src/services/mqtt/speech-parser.ts`.
  - Cài `@mediapipe/tasks-vision`, đặt `.wasm` + `gesture_recognizer.task` vào `public/mediapipe/`, tách chunk `mediapipe` trong `vite.config.ts`.
- **Pha T7.1 — Dịch vụ AI Gemini Flash & Tri thức TJBot (`src/services/ai/`)**: `ai.types.ts`, `tjbot-knowledge.ts`, `gemini-models.ts`, `gemini-provider.ts`, `tts-sanitizer.ts`.
- **Pha T7.2 — Phân hệ Chatbot AskMe (`src/features/askme/`)**: `askme.types.ts`, `askme.commands.ts`, `askme.i18n.ts`, `useAskMeChat.ts`, `useAskMeVoice.ts`, `KeySettings.tsx`, `ChatList.tsx`, `ChatInput.tsx`, `AskMePanel.tsx`, `askme.scss`.
- **Pha T7.3 — Phân hệ Thị giác Cử chỉ (`src/features/gesture/`)**: `gesture.types.ts`, `gesture.commands.ts`, `gesture.i18n.ts`, `hand-canvas.ts`, `frame-capture.ts`, `useRobotCameraStream.ts`, `useGestureRecognizer.ts`, `useGestureTrigger.ts`, `GestureViewport.tsx`, `GestureCountdownOverlay.tsx`, `GestureRuleList.tsx`, `GesturePanel.tsx`, `gesture.scss`.
- **Pha T7.4 — Lắp ráp Trang Hành động & Nghiệm thu**: `src/pages/actions/ActionsPage.tsx`, `actions.scss`, nối vào `src/layout/AppViewport.tsx` (giữ nguyên placeholder `wifi`), kiểm thử cleanup & lệnh thật trên robot.

---

## 6. Điểm Cần Xác nhận Trước khi Bắt đầu `T7.0`

1. **Nội dung hồ sơ tri thức chuẩn (`tjbot-knowledge.ts`)**: Ở pha `T7.1`, bạn sẽ cung cấp đoạn thông tin chuẩn về Trường CNTT&TT, giảng viên hướng dẫn (ví dụ thầy Nguyễn Đức Tiến) và thông điệp STEM để nhúng vào prompt chứ?
2. **Kiểm tra CORS trên `mediamtx.toolhub.app`**: Khi thử nghiệm `T7.3` với `<video crossOrigin="anonymous">`, nếu browser báo chặn đọc pixel từ HLS, bạn có quyền thêm `hlsAllowOrigin: *` ở MediaMTX/Nginx chứ?
3. **Nhịp gộp Pull Request**: Chia làm 2 PR gọn — Đợt 1 (`T7.0`–`T7.2`: Hạ tầng + Gemini Flash/Tri thức TJBot + AskMe) -> merge PR -> Đợt 2 (`T7.3`–`T7.4`: MediaPipe Gesture Camera TJBot + ActionsPage).
