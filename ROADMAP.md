# TIẾN ĐỘ PHÁT TRIỂN DỰ ÁN (PROJECT ROADMAP & TASK TRACKER)

> **QUY TẮC SỬ DỤNG**:
>
> 1. File này là bảng theo dõi tiến độ chính thức của dự án `tjbot-webcontrol`.
> 2. Dự án phát triển theo hướng **Trực quan hóa (Visual-First)**: Dựng trước bộ khung giao diện hoàn chỉnh và lưới phòng tập với 5 thẻ giữ chỗ (Placeholder Cards), sau đó hoàn thiện từng khối tính năng để đắp trực tiếp vào màn hình.
> 3. Mỗi khi hoàn thành một task và vượt qua quality gate (`npm run check`), checkbox tương ứng sẽ được đánh dấu `[x]`.
> 4. Mỗi task được thực hiện trên một nhánh riêng, mở Pull Request để GitHub Copilot review trước khi Squash Merge vào nhánh `main`.

---

## GIAI ĐOẠN 0: KHỞI TẠO NỀN TẢNG & CƠ CHẾ KIỂM SOÁT (HOÀN THÀNH)

- [x] **T0.1: Khởi tạo dự án & Công cụ chất lượng**
  - [x] Khởi tạo Vite React 19 + TypeScript Strict (`tsconfig.json`, `tsconfig.base.json`).
  - [x] Cửa kiểm soát `npm run check` (format:check, lint, typecheck, build).
  - [x] Khóa phiên bản Node.js LTS (`.nvmrc`).
  - [x] Chặn bảo mật triệt để (`.gitignore` chặn `.env`, `node_modules`, `dist`, `*.tsbuildinfo`).
- [x] **T0.2: Thiết lập Hợp đồng & Ràng buộc (Project Rules)**
  - [x] Tạo `AGENTS.md` ở thư mục gốc gồm 12 điều khoản bất di bất dịch.
  - [x] Gắn liên kết hợp đồng từ tất cả các file tài liệu (`README.md`, `docs/*`).
  - [x] Cấu hình ESLint AST cấm inline style (`style={{...}}`) và chặn import chéo giữa các feature.
- [x] **T0.3: Luồng CI/CD & Triển khai Máy chủ Lab**
  - [x] Cấu hình quy chuẩn triển khai lên máy chủ riêng trong `docs/deployment.md`.
  - [x] Cấu hình `.github/workflows/ci.yml` quét quality gate và commitlint cho PR / push.
  - [x] Mẫu PR `.github/pull_request_template.md` hỗ trợ Copilot review.
  - [x] Giải quyết truyền biến môi trường an toàn qua `define: { __APP_ENV__ }` trong `vite.config.ts`.
  - [x] Tạo `src/core/env.ts` làm cổng đọc duy nhất các biến môi trường có kiểu (`RTSP_BASE_URL` hỗ trợ fallback từ `HLS_BASE_URL`).
  - [x] Tạo `public/favicon.svg` tránh lỗi 404 favicon.

---

## GIAI ĐOẠN 1: BỘ KHUNG GIAO DIỆN & TRANG PHÒNG TẬP GIỮ CHỖ (VISUAL SHELL & SKELETON)

_Mục tiêu giai đoạn: Ngay sau khi xong giai đoạn này, chạy `npm run dev` sẽ nhìn thấy 100% hình hài giao diện Dashboard trực quan trên trình duyệt (thanh điều khiển, menu sườn, khung log, và lưới 2 cột chứa 5 khối phần cứng)._

- [x] **T1.1: Cấu hình i18n & Khung SCSS Layout**
  - [x] `src/i18n/i18n.ts` & `src/i18n/common.i18n.ts`: Cấu hình `i18next` và từ điển từ ngữ chung (Kết nối, Ngắt, Đang tải...).
  - [x] `src/styles/abstracts/` (`_variables.scss`, `_feature-colors.scss`) & SCSS co-located theo module (`src/layout/{navbar,sidebar,log-monitor}/*.scss`).
- [x] **T1.2: Thanh điều hướng trên cùng & Thanh kết nối (Navbar & ConnectionBar)**
  - [x] `src/layout/navbar/ConnectionBar.tsx`: Giao diện chọn `botId`, chấm đèn trạng thái, nút Kết nối / Ngắt.
  - [x] `src/layout/navbar/Navbar.tsx`: Tiêu đề trung tâm điều khiển, nút thu gọn / mở rộng menu sườn.
- [x] **T1.3: Menu sườn & Khung giám sát log (Sidebar & LogMonitor)**
  - [x] `src/layout/sidebar/Sidebar.tsx`: Menu sườn 4 tab (Giới thiệu, Phòng tập, Hành động, Cấu hình).
  - [x] `src/layout/log-monitor/LogMonitor.tsx`: Khung đen hiển thị log dưới đáy màn hình, tự động cuộn dòng mới.
- [x] **T1.4: Lưới Phòng tập giữ chỗ (GymPage Skeleton)**
  - [x] `src/pages/gym/GymPage.tsx` & `GymPlaceholderCard.tsx`: Lưới 2 cột Bootstrap chứa sẵn 5 thẻ giữ chỗ (Placeholder Cards) cho Đèn LED, Cánh tay, Âm thanh, Micro, và Camera y hệt giao diện cũ.
  - [x] `src/components/`: Bộ khung dùng chung (`FeatureCard.tsx`, `FeatureCardHeader.tsx`, `CommandLogBar.tsx`, `FeatureDiskSim.tsx`).
- [x] **T1.5: Trang giới thiệu & Điều hướng tab (IntroPage & Router)**
  - [x] `src/features/intro/IntroPage.tsx`: Nhúng iframe Toolhub.
  - [x] `src/App.tsx`: Lắp ráp layout và xử lý chuyển đổi giữa các tab.

---

## GIAI ĐOẠN 2: HẠ TẦNG KẾT NỐI MQTT & DỊCH VỤ CỐT LÕI (CORE & SERVICES)

_Mục tiêu giai đoạn: Xây dựng bộ não truyền nhận dữ liệu ngầm cho Frontend (`src/`) và đấu nối trực tiếp vào Thanh kết nối và Khung log._

- [x] **T2.1: Giới hạn phần cứng & Bộ nhớ cục bộ**
  - [x] `src/core/hardware-limits.ts`: Các hằng số vật lý (góc -90..90 độ, throttle 60ms, TTS tối đa 200 từ).
  - [x] `src/services/storage/storage.ts`: Wrapper `localStorage` an toàn có `try/catch` và giá trị mặc định.
  - [x] `src/services/storage/ai-key.storage.ts`: Quản lý lưu khóa AI an toàn trong `sessionStorage`.
- [x] **T2.2: Định nghĩa Cổng phát lệnh duy nhất & Kết nối WSS trực tiếp**
  - [x] `src/services/mqtt/command.ts`: Hàm duy nhất `buildCommand(name, ...args)` bọc nháy kép chuỗi qua `JSON.stringify`, giữ nguyên số.
  - [x] `src/services/mqtt/mqtt-client.ts`: Quản lý kết nối WSS trực tiếp tới Mosquitto Broker và phát lệnh qua `publishRobotCommand`.
- [x] **T2.3: Giải mã trạng thái & Nhật ký hệ thống**
  - [x] `src/services/logger/log.service.ts`: Quản lý danh sách log tối đa 100 dòng, render text thuần túy chống XSS.
  - [x] `src/services/mqtt/status-watcher.ts` & `status-formatter.ts`: Bộ lắng nghe gói trạng thái có timeout và chuẩn hóa IP/âm thoại.
- [x] **T2.4: Đấu nối Hook và Giao diện**
  - [x] `src/hooks/useMqttConnection.ts` & `src/hooks/useLogStream.ts`: Hooks quản lý trạng thái kết nối và dòng log realtime.
  - [x] Đấu nối `useMqttConnection` và `useLogStream` vào `ConnectionBar.tsx` và `LogMonitor.tsx` (bấm Kết nối / Ngắt chạy thật trên giao diện).

---

## GIAI ĐOẠN 3: TÍNH NĂNG ĐÈN LED ĐẦU (FEATURE: LED) (HOÀN THÀNH)

_Mục tiêu giai đoạn: Hoàn thiện và đắp trực tiếp vào ô Card LED của trang GymPage._

- [x] **T3.1: Lệnh MQTT & Đa ngôn ngữ Đèn LED**
  - [x] `src/features/led/led.types.ts` & `led.commands.ts`: Kiểu hằng số và hàm xây dựng lệnh `Head`, `HeadBlink`, `Rainbow` qua `buildCommand`.
  - [x] `src/features/led/led.i18n.ts`: Từ điển song ngữ (vi, en) cho toàn bộ phân hệ LED.
  - [x] `src/features/led/hooks/`: Bộ 4 custom hooks chuyên biệt (`useLedHex.ts`, `useLedRgb.ts`, `useLedRainbow.ts`, `useLedActions.ts`).
- [x] **T3.2: Khối chọn màu HEX (LED 1) & RGB (LED 2)**
  - [x] `src/features/led/components/ColorPickerHex.tsx`: Ô nhập mã HEX, mở bảng màu palette, bóng đèn mô phỏng LED 1.
  - [x] `src/features/led/components/RgbInputGroup.tsx`: 3 ô nhập R, G, B (0..255) kèm badge màu, bóng đèn mô phỏng LED 2.
  - [x] `src/features/led/components/LedSectionLayout.tsx`: Khung dùng chung chuẩn hóa cho LED 1 và LED 2.
- [x] **T3.3: Khối chớp sáng & Dải màu Rainbow (LED 3 EFFECT)**
  - [x] `src/features/led/components/BlinkControl.tsx`: Cài đặt số lần và tốc độ chớp.
  - [x] `src/features/led/components/WandSim.tsx`: Cây đũa phép mô phỏng phát sáng hiệu ứng LED 3.
  - [x] `src/features/led/components/RainbowButtons.tsx`: 3 nút viền Ombre chữ màu độc lập (Phương án 2), nút 7 Sắc và Nhịp thở.
  - [x] `src/features/led/components/RainbowStopButton.tsx`: Nút Tắt hiệu ứng xám than căng đều w-100.
  - [x] `src/features/led/components/LedRainbowSection.tsx`: Lắp ráp khối LED 3 EFFECT hoàn chỉnh.
- [x] **T3.4: Lắp ráp Card Đèn LED hoàn chỉnh**
  - [x] `src/features/led/LedHexCard.tsx` & `src/features/led/led.scss`: Card giao diện điều khiển đèn LED hoàn chỉnh.
  - [x] Thay thế thẻ giữ chỗ LED trong `GymPage.tsx` bằng `LedHexCard`.

---

## GIAI ĐOẠN 4: TÍNH NĂNG CÁNH TAY ROBOT (FEATURE: ARM) (HOÀN THÀNH)

_Mục tiêu giai đoạn: Hoàn thiện và đắp trực tiếp vào ô Card Cánh tay của trang GymPage._

- [x] **T4.1: Lệnh MQTT & Đa ngôn ngữ**
  - [x] `src/features/arm/arm.types.ts` & `arm.commands.ts`: Kiểu hằng số và các lệnh `Arm`, `Muscle`, `Wavehand`.
  - [x] `src/features/arm/arm.i18n.ts`: Từ điển song ngữ cánh tay.
  - [x] `src/features/arm/hooks/`: Bộ hook `useArmMuscle.ts`, `useArmAngle.ts`, `useArmWave.ts`.
- [x] **T4.2: Đĩa xoay góc Canvas**
  - [x] `src/features/arm/components/AngleDial.tsx`: Canvas vẽ đĩa tròn tương tác kéo/click chuột đổi góc (-90..90 độ).
  - [x] `src/features/arm/components/angle-dial.canvas.ts`: Bóc tách thuật toán vẽ và tọa độ chuột.
- [x] **T4.3: Khóa cơ bắp & Kịch bản vẫy tay**
  - [x] `src/features/arm/components/MuscleToggle.tsx`: Công tắc Cơ bắp (`Muscle("on")`) và Nghỉ ngơi (`Muscle("off")`).
  - [x] `src/features/arm/components/WavehandControl.tsx`: Cấu hình số lần, tốc độ vẫy tay và nút dừng.
  - [x] `src/features/arm/components/WaveSim.tsx`: Hoạt ảnh CSS đĩa tròn bàn tay vẫy.
- [x] **T4.4: Lắp ráp Panel Cánh tay hoàn chỉnh**
  - [x] `src/features/arm/ArmPanel.tsx` & `src/features/arm/arm.scss`: Card giao diện hoàn chỉnh.
  - [x] Thay thế thẻ giữ chỗ Cánh tay trong `GymPage.tsx` bằng `ArmPanel`.

---

## GIAI ĐOẠN 5: HỆ THỐNG ÂM THANH & THU ÂM (FEATURES: AUDIO & MIC)

_Mục tiêu giai đoạn: Hoàn thiện và đắp trực tiếp vào 2 ô Card Âm thanh và Micro của trang GymPage._

- [x] **T5.1: Phân hệ Âm thanh & Text-to-Speech (Audio)**
  - [x] `src/features/audio/audio.commands.ts`: Các lệnh `Play`, `TextToSpeak`, `Silent`.
  - [x] `src/features/audio/audio.i18n.ts`: Từ điển song ngữ âm thanh.
  - [x] `src/features/audio/hooks/`: Bộ hook `useAudioFile.ts` và `useAudioTts.ts` kèm cơ chế lai ngắt hoạt ảnh thông minh.
  - [x] `src/features/audio/components/SoundPickerSection.tsx`: Chọn file có sẵn (`hello.mp3`, `bye.mp3`...) và nút Suỵt.
  - [x] `src/features/audio/components/TtsSection.tsx`: Textarea nhập văn bản, chọn ngôn ngữ và giọng đọc.
  - [x] `src/features/audio/AudioPanel.tsx` & `src/features/audio/audio.scss`: Card giao diện hoàn chỉnh.
  - [x] Thay thế thẻ giữ chỗ Âm thanh trong `GymPage.tsx` bằng `AudioPanel`.
- [x] **T5.2: Phân hệ Thu âm & Nhận diện giọng nói (Mic)**
  - [x] `src/features/mic/mic.commands.ts`: Các lệnh `Record`, `Listen`.
  - [x] `src/features/mic/mic.i18n.ts`: Từ điển song ngữ micro.
  - [x] `src/features/mic/hooks/`: Bộ hook `useMicRecord.ts` và `useMicListen.ts` lắng nghe gói trạng thái `s2t=...` từ robot.
  - [x] `src/features/mic/components/MicRecordSection.tsx`: Khối Nghe và nói nhại (`Record`).
  - [x] `src/features/mic/components/MicListenSection.tsx`: Khối Nghe hiểu AI (`Listen`) và khung hiển thị kết quả.
  - [x] `src/features/mic/MicPanel.tsx` & `src/features/mic/mic.scss`: Card giao diện hoàn chỉnh.
  - [x] Thay thế thẻ giữ chỗ Micro trong `GymPage.tsx` bằng `MicPanel`.

---

## GIAI ĐOẠN 6: THỊ GIÁC & CAMERA LIVE STREAM (FEATURE: CAMERA) (HOÀN THÀNH)

_Mục tiêu giai đoạn: Hoàn thiện và đắp trực tiếp vào ô Card Camera của trang GymPage._

- [x] **T6.1: Vòng đời luồng HLS & Điều phối MQTT an toàn**
  - [x] `src/features/camera/camera.types.ts`, `camera.utils.ts` & `camera.commands.ts`: Hằng số cấu hình, parser trạng thái `cam=...` và các lệnh `Camera`, `SetStreamingServer`, `SetVideoStream`, `CheckCamera`.
  - [x] `src/features/camera/camera.i18n.ts`: Từ điển song ngữ camera.
  - [x] `src/features/camera/hooks/hls-config.ts` & `useHlsPlayer.ts`: Cấu hình retry manifest HTTP 404 và giải phóng triệt để (`hls.destroy()`) khi dừng hoặc unmount.
  - [x] `src/features/camera/hooks/useCameraConfig.ts`, `camera-actions.ts` & `useCamera.ts`: Quản lý URL HLS/RTSP đồng bộ `botId`, độ trễ warmup, kiểm tra trạng thái qua `CheckCamera()` và dọn dẹp timer.
- [x] **T6.2: Màn hình video & Cấu hình luồng**
  - [x] `src/features/camera/components/VideoPlayerBox.tsx` & `CameraLensOverlay.tsx`: Thẻ video HTML5 kèm lens mắt robot và badge trạng thái (`OFFLINE` / `LIVE STREAM` / `PLAYING VOD/LIVE`).
  - [x] `src/features/camera/components/ResolutionSelect.tsx` & `CameraStatusBar.tsx`: Chọn độ phân giải (`320x240`, `640x480`, `1280x720`) và thanh kiểm tra trạng thái cân đối 50-50.
  - [x] `src/features/camera/components/StreamConfigSection.tsx` & `StreamUrlField.tsx`: Cấu hình địa chỉ RTSP đẩy đi và HLS kéo về đồng bộ theo `botId`, khóa toàn bộ cấu hình khi đang phát trực tiếp.
  - [x] `src/features/camera/components/CameraPowerButtons.tsx` & `CameraControlBody.tsx`: Cụm nút bật/tắt phần cứng và bố cục Video-First.
- [x] **T6.3: Lắp ráp Panel Camera hoàn chỉnh**
  - [x] `src/features/camera/CameraPanel.tsx`, `camera.scss` & `camera-lens.scss`: Card giao diện hoàn chỉnh dùng SCSS BEM.
  - [x] Bổ sung `CameraPanel` vào lưới phòng tập trong `src/pages/gym/GymPage.tsx`.

---

## GIAI ĐOẠN 7: TRANG HÀNH ĐỘNG — TRỢ LÝ AI & THỊ GIÁC CỬ CHỈ (ACTIONS, ASKME & GESTURE)

_Mục tiêu giai đoạn: Hoàn thiện toàn bộ Tab Hành động (kết hợp Chatbot AI AskMe dùng Gemini Flash, nhận diện 5 cử chỉ tay bằng MediaPipe trên trình duyệt và chụp ảnh đa phương thức). Riêng Tab "Cấu hình" (`wifi`) không triển khai phân hệ riêng trong lộ trình này và luôn giữ nguyên trạng thái giữ chỗ "Đang thực hiện" trên giao diện._

- [ ] **T7.0: Hạ tầng dùng chung & Tài nguyên MediaPipe Offline**
  - [ ] Tái cấu trúc chia sẻ logic không import chéo: trích xuất `useHlsPlayer`, `hls-config` và `buildDefaultHlsUrl` (từ `features/camera/`) cùng `parseSpeechResult` (từ `features/mic/`) về `src/services/` & `src/hooks/`.
  - [ ] Cài đặt `@mediapipe/tasks-vision`, đặt tệp `.wasm` và `gesture_recognizer.task` vào `public/mediapipe/` (nạp qua `env.basePath`) và tách chunk `mediapipe` trong `vite.config.ts`.
- [ ] **T7.1: Dịch vụ Tích hợp AI Đa phương thức & Tri thức TJBot (`src/services/ai/`)**
  - [ ] `ai.types.ts`, `tjbot-knowledge.ts`, `gemini-models.ts`, `gemini-provider.ts` & `tts-sanitizer.ts`: Khóa cứng họ model Gemini Flash (chặn `pro`/`embedding`), đọc API Key từ `sessionStorage` truyền qua header `x-goog-api-key`, nhúng `systemInstruction` định danh TJBot + hồ sơ tri thức dự án (`Context Injection`) + luật chống bịa, hỗ trợ hội thoại nhiều lượt & ảnh tĩnh (`inlineData`), fallback `thinkingBudget: 0`, lọc TTS và `AbortSignal`.
- [ ] **T7.2: Phân hệ Trợ lý AI Chatbot (`src/features/askme/`)**
  - [ ] `askme.types.ts`, `askme.commands.ts` & `askme.i18n.ts`: Xây dựng lệnh `TextToSpeak`, `Listen`, `Silent` qua `buildCommand` và từ điển song ngữ `vi`/`en`.
  - [ ] `hooks/useAskMeChat.ts` & `useAskMeVoice.ts`: Điều phối hội thoại AI (giữ ngữ cảnh 4–6 lượt gần nhất), tự động đọc loa (TTS) và nghe giọng nói qua robot (S2T `s2t=...`), hủy request/watcher khi unmount.
  - [ ] `components/` (`KeySettings.tsx`, `ChatList.tsx`, `ChatInput.tsx`), `AskMePanel.tsx` & `askme.scss`: Giao diện nhập Gemini API Key (`sessionStorage`), các công tắc điều khiển và bong bóng chat SCSS BEM.
- [ ] **T7.3: Phân hệ Thị giác Cử chỉ Biên (`src/features/gesture/`)**
  - [ ] `gesture.types.ts`, `gesture.commands.ts` & `gesture.i18n.ts`: Định nghĩa 5 cử chỉ cốt lõi (`Open_Palm`, `Victory`, `Pointing_Up`, `Thumb_Up`, `Closed_Fist`), từ điển `vi`/`en` và các lệnh MQTT (`CheckCamera`, `Camera`, `SetStreamingServer`, điều khiển phần cứng) qua `buildCommand`.
  - [ ] `utils/hand-canvas.ts` & `frame-capture.ts`: Vẽ 21 khớp xương bàn tay bằng CSS variables và chụp khung hình JPEG gửi Gemini Vision (kèm `crossOrigin="anonymous"` và bắt lỗi CORS nếu luồng HLS chặn pixel).
  - [ ] `hooks/useRobotCameraStream.ts`, `useGestureRecognizer.ts` & `useGestureTrigger.ts`: Sử dụng 100% luồng HLS Camera TJBot (độ trễ đo thực tế ~3s) qua `CheckCamera()`, cấu hình **`Hold-to-Trigger` `3s` kèm đồng hồ đếm ngược trên web** (`~350ms` grace period chống rớt nhịp HLS) và **`Cooldown >= 4s`** chống khung hình trễ kích hoạt lặp, dọn dẹp triệt để tài nguyên khi unmount.
  - [ ] `components/` (`GestureViewport.tsx`, `GestureCountdownOverlay.tsx`, `GestureRuleList.tsx`), `GesturePanel.tsx` & `gesture.scss`: Màn hình video Camera Robot + canvas overlay + đồng hồ đếm ngược `3 → 2 → 1` và bảng bật/tắt 5 quy tắc cử chỉ.
- [ ] **T7.4: Lắp ráp Trang Hành động (`src/pages/actions/`) & Tích hợp App**
  - [ ] `ActionsPage.tsx` & `actions.scss`: Bố cục 2 cột (Thị giác Cử chỉ bên trái + AskMe/Quy tắc bên phải), dùng `useAiKey()` ở tầng trang để đồng bộ API Key `sessionStorage` cho cả AskMe và Gesture Vision.
  - [ ] Cập nhật `src/layout/AppViewport.tsx` thay thế thẻ giữ chỗ `actions` bằng `ActionsPage`, giữ nguyên `GymPlaceholderCard` ở tab `wifi` ("Cấu hình").

---

## GIAI ĐOẠN 8: ĐỒNG BỘ, KIỂM TRA TOÀN DIỆN & NGHIỆM THU

- [ ] **T8.1: Kiểm tra toàn bộ Quality Gate**
  - [ ] `npm run check` chạy xanh 100% (format, lint, typecheck, build).
  - [ ] Không còn `any`, không còn inline style, không có lỗi ranh giới dòng hay module.
- [ ] **T8.2: Chạy thử nghiệm kết nối MQTT với Robot thực tế / Test Broker**
  - [ ] Gửi thành công ít nhất 1 lệnh của mỗi phân hệ xuống topic commands.
  - [ ] Nhận, chuẩn hóa chuỗi và hiển thị trực tiếp phản hồi từ topic status.
