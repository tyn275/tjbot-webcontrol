# TJBot Web Control

Ứng dụng web điều khiển robot **TJBot (Raspberry Pi 4)** phục vụ giáo dục STEM, tương tác đa phương thức và trải nghiệm trí tuệ nhân tạo ngay trên trình duyệt.

- **Trải nghiệm trực tiếp (Live Demo):** https://tyn275.github.io/tjbot-webcontrol/
- **Ngôn ngữ giao diện:** Tiếng Việt / Tiếng Anh.

## GIỚI THIỆU

- **Mục tiêu & tính năng:** Xây dựng giao diện điều khiển từ xa cho robot TJBot chạy hoàn toàn trên trình duyệt (Static SPA, không cần cài đặt phần mềm), chia thành hai không gian theo mức độ từ cơ bản đến nâng cao:
  - **Phòng tập (Gym) — Thao tác phần cứng cơ bản:** Điều khiển độc lập Đèn LED đầu (Palette/Hex, RGB, nhấp nháy, cầu vồng), Cánh tay servo (`-90°` đến `90°`, khóa cơ, vẫy tay), Âm thanh (phát file, Text-to-Speech), Micro (ghi âm, Speech-to-Text) và Camera thị giác (xem luồng trực tiếp HLS, kiểm tra trạng thái `cam=on/off`).
  - **Hành động (Actions) — Hoạt động phối hợp thông minh:** Kết hợp **Trợ lý AI Google Gemini (BYOK)**, **Nhận diện cử chỉ tay thời gian thực (MediaPipe)** chạy trực tiếp trên trình duyệt (5 cử chỉ: chào hỏi AI, kích hoạt mic, chụp khung hình hỏi AI Vision, ăn mừng, về trạng thái nghỉ) và phản hồi bằng giọng nói qua loa robot. Hệ thống áp dụng nguyên tắc **không bịa đặt tri thức** để đảm bảo an toàn nội dung.
- **Trải nghiệm nhanh không cần phần cứng TJBot:** Người xem có thể mở trực tiếp link Live Demo để khám phá giao diện hai trang Phòng tập / Hành động, chuyển đổi ngôn ngữ Việt/Anh, thao tác thử trên các thẻ điều khiển để xem chuỗi lệnh MQTT sinh ra, hoặc nhập Gemini API Key cá nhân tại tab Hành động để trò chuyện văn bản với Trợ lý AI _(riêng micro, đọc loa TTS, camera và nhận diện cử chỉ cần kết nối với robot TJBot)_.
- **Ảnh chụp minh họa:**

![Giao diện tổng quan TJBot Web Control](docs/images/overview.jpg)

---

## MÔI TRƯỜNG HOẠT ĐỘNG

Hệ thống sử dụng kiến trúc **Zero-Backend Static SPA** triển khai trên GitHub Pages, tận dụng trực tiếp các dịch vụ chuyên dụng (Mosquitto, MediaMTX, Gemini API) và xử lý thị giác ngay trên trình duyệt (MediaPipe) để tối ưu chi phí vận hành bằng 0, giảm độ trễ và dễ triển khai cho lớp học STEM.

- **Các thành phần hệ thống:**
  - **Máy trạm / Trình duyệt người dùng (Frontend SPA):** React 19, TypeScript Strict, Vite 6, Sass (BEM), Bootstrap 5, i18next, `mqtt.js`, `hls.js`, `@mediapipe/tasks-vision` (WASM/WebGL).
  - **Thiết bị IoT (Robot TJBot):** Raspberry Pi 4 chạy `tjbot_client.py` điều khiển phần cứng (LED, servo cánh tay, loa, micro, camera).
  - **MQTT Broker:** Mosquitto hỗ trợ WebSocket bảo mật (`wss://mqtt.toolhub.app:8084/mqtt`) làm kênh truyền lệnh và trạng thái hai chiều.
  - **Media Server:** MediaMTX tiếp nhận luồng RTSP đẩy lên từ Raspberry Pi 4 và chuyển đổi sang HTTPS HLS (`https://mediamtx.toolhub.app`) cho trình duyệt.
  - **Dịch vụ AI:** Google Gemini API (mô hình BYOK, khóa API do người dùng cung cấp và lưu tạm trong `sessionStorage` với TTL 60 phút).
  - **Triển khai & CI/CD:** GitHub Pages + GitHub Actions (`npm run check`: Prettier, ESLint `--max-warnings=0`, TypeScript, Vite build).
- **Nền tảng hệ điều hành vận hành:**
  - **Phía người dùng:** Windows, macOS, Linux, Android, iOS thông qua trình duyệt hiện đại (Chrome, Edge, Safari, Firefox) có hỗ trợ `wss://`, WebGL/WASM và MSE/HLS.
  - **Phía robot:** Raspberry Pi OS (Linux ARM).
- **Sơ đồ tổng quan kết nối hệ thống:**

```mermaid
flowchart LR
    Browser["Trinh duyet (React SPA + MediaPipe)"]
    MQTT["Mosquitto Broker (WSS :8084)"]
    Media["MediaMTX (RTSP -> HTTPS HLS)"]
    Gemini["Google Gemini API (HTTPS)"]
    Pi["Raspberry Pi 4 (TJBot)"]

    Browser <-->|"commands / status (wss://)"| MQTT
    MQTT <-->|"MQTT"| Pi
    Pi -->|"Day luong RTSP"| Media
    Media -->|"Keo luong HLS (.m3u8)"| Browser
    Browser <-->|"Chat / Vision (BYOK)"| Gemini
```

---

## HƯỚNG DẪN CÀI ĐẶT VÀ CHẠY THỬ

### Yêu cầu môi trường phát triển

- **Node.js:** `>= 24.0.0` (ghim tại [`.nvmrc`](.nvmrc))
- **npm:** `>= 11.0.0`

### Các bước cài đặt và khởi chạy

```bash
# 1. Clone mã nguồn
git clone https://github.com/tyn275/tjbot-webcontrol.git
cd tjbot-webcontrol

# 2. Cài đặt dependencies
npm ci

# 3. Tạo file cấu hình biến môi trường
cp .env.example .env
# Điền MQTT_PASSWORD (và RTSP_BASE_URL nếu dùng server MediaMTX riêng) vào .env

# 4. Khởi chạy môi trường phát triển
npm run dev
# Mở trình duyệt tại http://localhost:5173
```

### Tình huống tự kiểm chứng nhanh (Self Test)

1. **Kết nối robot:** Nhập `botId` (mặc định `tjbot1`) trên thanh điều hướng và bấm **Kết nối**. Khi kết nối thành công, đèn trạng thái chuyển xanh và `LogMonitor` tự động gửi lệnh `info` rồi hiển thị thông tin mạng phản hồi từ Raspberry Pi.
2. **Kiểm tra điều khiển cơ bản:** Vào tab **Phòng tập**, chọn một màu bất kỳ trên thẻ **Đèn LED** và bật đèn. `LogMonitor` hiển thị lệnh `Head("on", "#rrggbb")` và đèn LED trên robot đổi màu tương ứng.
3. **Kiểm tra Camera:** Bấm **Kiểm tra** để đồng bộ `cam=on/off`, hoặc bấm **Bật Camera vật lý** — giao diện gửi `SetStreamingServer`, hẹn giờ gửi `Camera("on", resolution)` và tự mở trình phát HLS sau thời gian khởi động.
4. **Kiểm tra Trợ lý AI:** Vào tab **Hành động**, nhập Gemini API Key trong cài đặt khóa và gửi một câu hỏi ngắn — khung chat nhận phản hồi từ Gemini; nếu đang kết nối MQTT với robot (và bật **Đọc kết quả**), robot tự động đọc câu trả lời qua loa.

### Các lệnh Scripts phát triển

| Script                 | Ý nghĩa thực thi                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`          | Khởi chạy Vite Dev Server (`http://localhost:5173`)                                 |
| `npm run build`        | Biên dịch TypeScript và đóng gói production vào `dist/`                             |
| `npm run preview`      | Xem trước bản đóng gói production tại local                                         |
| `npm run typecheck`    | Kiểm tra kiểu dữ liệu toàn diện (`tsc -b --noEmit`)                                 |
| `npm run lint`         | Quét quy tắc mã nguồn bằng ESLint (`--max-warnings=0`)                              |
| `npm run format:check` | Kiểm tra định dạng Prettier toàn dự án                                              |
| `npm run format`       | Tự động chuẩn hóa định dạng Prettier                                                |
| `npm run check`        | Cổng chất lượng duy nhất: chạy tuần tự `format:check`, `lint`, `typecheck`, `build` |

---

## NGUYÊN LÝ CƠ BẢN

### TÍCH HỢP HỆ THỐNG

- **Phần cứng & vai trò:**
  - **Máy trạm / Thiết bị người dùng:** Chạy trình duyệt web hiển thị UI, phát video HLS và chạy mô hình nhận diện cử chỉ MediaPipe ngay trên CPU/GPU cục bộ.
  - **Raspberry Pi 4 (TJBot):** Tiếp nhận lệnh điều khiển qua MQTT, vận hành LED, servo cánh tay, loa, micro, camera và đẩy luồng RTSP lên MediaMTX.
  - **Máy chủ hạ tầng (Mosquitto & MediaMTX):** Chuyển tiếp bản tin MQTT thời gian thực và chuyển đổi luồng RTSP sang HTTPS HLS.
- **Phần mềm & vị trí triển khai:**
  - **Frontend SPA (`src/`):** Tổ chức theo kiến trúc Feature Module cô lập (`features/led`, `arm`, `audio`, `mic`, `camera`, `askme`, `gesture`, `intro`), gọi lệnh qua tầng dịch vụ (`services/mqtt`, `ai`, `media`, `storage`, `audio`, `logger`) và triển khai tĩnh trên GitHub Pages.
  - **Firmware robot (`tjbot_client.py`):** Chạy trên Raspberry Pi 4, lắng nghe `<botId>/commands` và gửi phản hồi về `<botId>/status`.

```mermaid
sequenceDiagram
    autonumber
    actor EndUser as Nguoi dung
    participant Web as Web Control (React SPA)
    participant MQTT as Mosquitto Broker (WSS)
    participant Pi as Raspberry Pi 4 (TJBot)
    participant Media as MediaMTX (RTSP/HLS)
    participant AI as Google Gemini API

    EndUser->>Web: Ket noi botId va bat Camera
    Web->>MQTT: Connect WSS
    MQTT-->>Web: Ket noi thanh cong (connect)
    Web->>MQTT: Subscribe <botId>/status & Publish "info"
    Web->>MQTT: Publish SetStreamingServer(rtsp) & Camera("on", res)
    MQTT->>Pi: Chuyen tiep lenh dieu khien
    Pi->>Media: Day luong video RTSP
    Web->>Media: Tai playlist HLS (.m3u8)
    Media-->>Web: Phat luong video len giao dien

    EndUser->>Web: Gui cau hoi (Chat / Mic / Cu chi)
    Web->>AI: POST generateContent (API Key tu sessionStorage)
    AI-->>Web: Tra ve cau tra loi van ban
    Web->>MQTT: Publish TextToSpeak(answer)
    MQTT->>Pi: Phat am thanh qua loa robot
```

### CÁC THUẬT TOÁN CƠ BẢN

1. **Điều phối Camera & chống xung đột luồng HLS:**
   - Tại **Phòng tập** (`camera-actions.ts`), khi bấm Bật, hệ thống kiểm tra URL RTSP/HLS, gửi `SetStreamingServer`, hẹn giờ `START_DELAY_MS` (`150 ms`) để gửi `Camera("on", resolution)` và `PLAYER_WARMUP_MS` (`2000 ms`) để mở trình phát `hls.js`; khi bấm Kiểm tra sẽ chờ phản hồi `cam=on/off` với timeout `6000 ms`.
   - Tại **Hành động** (`gesture-camera-runtime.ts`), hệ thống kiểm tra trạng thái camera trước khi bật để không tắt nhầm camera đã được bật từ Phòng tập, chuyển trạng thái `starting -> live` khi nhận khung hình thật (`onVideoPlaying`) và tự chuyển `error` nếu quá hạn `12000 ms` (`STREAM_READY_TIMEOUT_MS`).
2. **Nhận diện cử chỉ tay 3 pha (`idle → holding → cooldown`):**
   - Lọc theo ngưỡng tin cậy (`MIN_SCORE`), yêu cầu giữ cử chỉ liên tục đủ `HOLD_MS` (có dung sai gián đoạn `GRACE_MS`), kích hoạt xong sẽ vào `cooldown` để tránh bắn lặp. Cử chỉ `Pointing_Up` chụp trực tiếp khung hình JPEG từ thẻ `<video>` (`captureVideoFrame`) rồi gửi sang Gemini Vision.
3. **Khám phá & dự phòng model Gemini Flash:**
   - Tự động gọi `/v1beta/models`, lọc ưu tiên họ Flash (`2.5-flash`, `2.0-flash`, `flash-lite`), lưu tạm vào `sessionStorage` (`tjbot_flash_models_cache`). Khi gọi `generateContent`, lỗi `AbortError` và HTTP `401`/`403` dừng ngay; model `2.5` gặp HTTP `400` sẽ thử lại 1 lần bỏ `thinkingConfig` (`thinkingBudget: 0`), sau đó failover tuần tự sang model dự phòng.

```mermaid
flowchart TD
    A["Bat camera o tab Hanh dong"] --> B{"Da ket noi MQTT?"}
    B -- "Khong" --> Z["Trang thai offline"]
    B -- "Co" --> C["Gui CheckCamera() kiem tra cam=on/off"]
    C -- "cam=on (khong so huu)" --> D["Mo luong HLS truc tiep (starting)"]
    C -- "cam=off / unknown" --> E["Danh dau so huu + gui SetStreamingServer & Camera(on)"]
    E --> D
    D --> F{"Co khung hinh video trong 12s?"}
    F -- "Co (onVideoPlaying)" --> G["Chuyen live -> chay MediaPipe 3 pha"]
    F -- "Loi HLS / Qua 12s" --> H["teardownCamera -> trang thai error"]
    G --> I["Tat camera / roi tab -> teardownCamera"]
    I --> J{"Co so huu camera?"}
    J -- "Co" --> K["Gui Camera(off) ve robot"]
    J -- "Khong" --> L["Chi dung player cuc bo"]
```

### THIẾT KẾ CƠ SỞ DỮ LIỆU

Hệ thống được thiết kế theo mô hình **Static SPA không có cơ sở dữ liệu server (No-RDBMS)**; thay vào đó, dữ liệu và cấu hình được tổ chức chặt chẽ thành 3 lớp phía trình duyệt và kiểm định kiểu tĩnh:

```mermaid
erDiagram
    BUILD_ENV ||--o{ RUNTIME_SESSION : "cap cau hinh mac dinh"
    SESSION_STORAGE ||--o{ AI_REQUEST : "cap API key va danh sach model"
    RUNTIME_SESSION ||--o{ CHAT_MESSAGE : "quan ly lich su hoi thoai"

    BUILD_ENV {
        string MQTT_HOST
        number MQTT_PORT
        string MQTT_PATH
        string HLS_BASE_URL
        string RTSP_BASE_URL
        string DEFAULT_BOT_ID
    }
    SESSION_STORAGE {
        string tjbot_ai_session_key "apiKey + expiresAt (TTL 60 phut)"
        string tjbot_flash_models_cache "string[] danh sach model Flash"
    }
    RUNTIME_SESSION {
        string botId
        boolean isMqttConnected
        string cameraBadgeMode
        string cameraStatusState
    }
    CHAT_MESSAGE {
        number id
        string role
        string source
        string text
        boolean inContext
    }
```

- **Giải thích các thực thể dữ liệu chính:**
  - `BUILD_ENV` (`__APP_ENV__` qua `src/core/env.ts`): Thông số kết nối hạ tầng được nạp và kiểm định bắt buộc ngay lúc build trong `vite.config.ts`.
  - `SESSION_STORAGE`: Lưu tạm `tjbot_ai_session_key` (`apiKey` + `expiresAt`, tự hủy sau **60 phút** hoặc khi đóng tab) và `tjbot_flash_models_cache` (danh sách model Flash khả dụng trong phiên).
  - `RUNTIME_SESSION` & `CHAT_MESSAGE`: Trạng thái kết nối MQTT, trạng thái Camera/Gesture và lịch sử hội thoại giới hạn ngữ cảnh (tối đa 50 tin nhắn hiển thị, 12 tin nhắn ngữ cảnh gửi AI) trong RAM trình duyệt.
- **Cấu trúc file cấu hình `.env`** (xem mẫu tại [`.env.example`](.env.example)):

| Trường trong `.env` | Bắt buộc | Mô tả                                                               |
| ------------------- | -------- | ------------------------------------------------------------------- |
| `MQTT_HOST`         | Có       | Tên miền Mosquitto Broker (vd: `mqtt.toolhub.app`)                  |
| `MQTT_PORT`         | Có       | Cổng WebSocket bảo mật (vd: `8084`)                                 |
| `MQTT_PATH`         | Có       | Đường dẫn WebSocket bắt đầu bằng `/` (vd: `/mqtt`)                  |
| `MQTT_PASSWORD`     | Tùy chọn | Mật khẩu xác thực MQTT theo tài khoản `botId`                       |
| `HLS_BASE_URL`      | Có       | URL gốc HTTPS HLS của MediaMTX (`https://...`)                      |
| `RTSP_BASE_URL`     | Tùy chọn | URL gốc RTSP đẩy luồng từ Pi (bỏ trống tự suy `rtsp://<host>:8554`) |
| `DEFAULT_BOT_ID`    | Có       | Mã robot mặc định khi khởi tạo (vd: `tjbot1`)                       |
| `BASE_PATH`         | Tùy chọn | Đường dẫn gốc khi deploy GitHub Pages (mặc định `/`)                |

### CÁC PAYLOAD

- **Gói lệnh gửi xuống Robot (`<botId>/commands`):** Chuỗi cú pháp Python `TenLenh(thamSo...)` sinh duy nhất từ `buildCommand()` để Pi giải mã bằng `ast.literal_eval` (chi tiết đầy đủ xem tại [docs/mqtt-commands.md](docs/mqtt-commands.md)):
  ```text
  Head("on", "#ff5500")
  Arm(45)
  Camera("on", "640x480")
  SetStreamingServer("rtsp://user:pass@mediamtx.toolhub.app:8554/tjbot1")
  TextToSpeak("Xin chào!", "vi", "vi-VN-Standard-A", "Google")
  CheckCamera()
  info
  ```
- **Gói tin phản hồi từ Robot (`<botId>/status`):** Chuỗi văn bản thời gian thực (bỏ qua gói `retain` cũ):
  - `cam=on` / `cam=off` — đồng bộ trạng thái camera vật lý.
  - `s2t=<văn bản>` — văn bản nhận diện giọng nói gửi sang luồng hỏi AI.
  - Thông báo chứa `đã đọc xong` / `đã tắt âm thanh` — kết thúc trạng thái phát loa TTS.
- **Gói JSON gửi tới Google Gemini API (`buildGeminiPayload` trong `src/services/ai/gemini-request.ts`; trường `thinkingConfig` chỉ được đính kèm khi model thuộc họ `2.5` ở lần thử đầu):**
  ```json
  {
    "systemInstruction": { "parts": [{ "text": "..." }] },
    "contents": [
      {
        "role": "user",
        "parts": [
          { "inlineData": { "mimeType": "image/jpeg", "data": "<base64>" } },
          { "text": "Mô tả vật trước mặt robot" }
        ]
      }
    ],
    "generationConfig": {
      "maxOutputTokens": 1024,
      "thinkingConfig": { "thinkingBudget": 0 }
    }
  }
  ```

### ĐẶC TẢ HÀM

```ts
/**
 * Cổng duy nhất tạo chuỗi lệnh MQTT tương thích ast.literal_eval trên Raspberry Pi.
 * Nguồn: src/services/mqtt/command.ts
 * @param name Tên lệnh robot (vd: "Head", "Arm", "Camera", "info")
 * @param args Danh sách tham số kiểu string | number | boolean
 * @returns Chuỗi lệnh đã escape an toàn
 */
export const buildCommand = (name: string, ...args: readonly CommandArg[]): string

/**
 * Thiết lập phiên MQTT WSS, tự động đăng ký <botId>/status và gửi lệnh info khi kết nối thành công.
 * Nguồn: src/services/mqtt/mqtt-client.ts
 * @param botId Mã robot dùng làm username và tiền tố topic
 * @returns Promise<boolean> trả true khi nhận sự kiện connect, false nếu lỗi/đóng kết nối
 */
export const connectMqtt = async (botId: string): Promise<boolean>

/**
 * Gửi lệnh điều khiển tới <botId>/commands khi kết nối sẵn sàng và ghi nhật ký LogMonitor.
 * Nguồn: src/services/mqtt/mqtt-client.ts
 * @param botId Mã robot đích
 * @param command Chuỗi lệnh sinh từ buildCommand()
 * @param isConnected Trạng thái kết nối hiện tại
 * @returns true nếu gửi thành công, false nếu chưa kết nối hoặc sai botId
 */
export const dispatchRobotCommand = (botId: string, command: string, isConnected?: boolean): boolean

/**
 * Gửi cấu hình RTSP, đặt chế độ LIVE và lên lịch gửi Camera("on", resolution) cùng khởi chạy HLS player.
 * Nguồn: src/features/camera/hooks/camera-actions.ts
 * @param ctx Ngữ cảnh điều khiển Camera (botId, config, display, timers, player)
 */
export const runStartCamera = (ctx: ActionContext): void

/**
 * Hủy bộ hẹn giờ, gửi lệnh Camera("off"), dừng trình phát cục bộ và đưa trạng thái về OFFLINE/OFF.
 * Nguồn: src/features/camera/hooks/camera-actions.ts
 * @param ctx Ngữ cảnh điều khiển Camera
 */
export const runStopCamera = (ctx: ActionContext): void

/**
 * Cập nhật máy trạng thái nhận diện cử chỉ tay 3 pha (idle -> holding -> cooldown).
 * Nguồn: src/features/gesture/gesture.trigger.ts
 * @param state Trạng thái hiện tại của bộ kích hoạt
 * @param observation Cử chỉ nhận diện và điểm tin cậy từ MediaPipe
 * @param now Dấu thời gian hiện tại (ms)
 * @returns Trạng thái mới và tên cử chỉ kích hoạt (nếu đạt ngưỡng giữ)
 */
export const advanceTrigger = (
  state: TriggerState,
  observation: TriggerObservation,
  now: number
): TriggerAdvanceResult

/**
 * Gọi Gemini Flash API có khám phá model tự động, failover và hỗ trợ hủy lượt qua AbortSignal.
 * Nguồn: src/services/ai/gemini-provider.ts
 * @param apiKey Khóa Gemini API từ sessionStorage
 * @param request Nội dung hội thoại / ảnh gửi lên mô hình
 * @param signal Tín hiệu hủy yêu cầu khi người dùng dừng lượt
 * @returns Văn bản phản hồi, tên model sử dụng và độ trễ (ms)
 */
export const generateContent = async (
  apiKey: string,
  request: AiRequest,
  signal?: AbortSignal
): Promise<AiResponse>
```

### PHÁT SINH

- **Lỗi 1: Xung đột sở hữu Camera giữa Phòng tập và Hành động & treo trạng thái khi luồng HLS không lên hình**
  - **Chi tiết:** Khi bật nhận diện cử chỉ ở tab Hành động lúc camera vật lý đã được bật sẵn từ Phòng tập, việc tắt camera cử chỉ có thể gửi lệnh `Camera("off")` làm tắt mất luồng đang dùng; ngoài ra nếu luồng HLS lỗi mạng thì trạng thái `starting` bị treo.
  - **Nguyên nhân:** Thiếu cờ theo dõi quyền sở hữu camera và bộ giới hạn thời gian chờ khung hình đầu tiên.
  - **Giải pháp:** Tại `src/features/gesture/hooks/gesture-camera-runtime.ts`, kiểm tra trạng thái qua `CheckCamera()` trước khi quyết định có bật camera mới (`ownsRef`) hay dùng lại luồng hiện có, chỉ tắt camera robot khi tự sở hữu, và áp dụng timeout `STREAM_READY_TIMEOUT_MS` (`12000 ms`) kèm `onVideoPlaying` / `onPlaybackError`.
- **Lỗi 2: Micro trên robot không dừng khi chuyển tab, đổi `botId` hoặc unmount giao diện**
  - **Chi tiết:** Nếu người dùng đang ghi âm/nghe ở Phòng tập rồi chuyển trang hoặc đổi sang robot khác, robot cũ vẫn tiếp tục chạy tác vụ mic trong khi UI đã mất trạng thái.
  - **Nguyên nhân:** Thiếu bộ theo dõi `activeBotId` độc lập với `botId` đang chọn hiện tại để gửi lệnh tắt đúng địa chỉ robot cũ.
  - **Giải pháp:** Tách máy trạng thái vòng đời tại `src/features/mic/hooks/mic-lifecycle.ts` (`decideStopOnEffect`, `decideStopOnUnmount`), đảm bảo gửi đúng 1 lệnh tắt tới `botId` cũ đang thu (và chỉ dọn cục bộ nếu đã mất kết nối MQTT).
- **Lỗi 3: Model Gemini 2.5 Flash trả `HTTP 400` khi cấu hình `thinkingConfig` không tương thích hoặc model tạm lỗi**
  - **Chi tiết:** Một số model thuộc nhánh Gemini Flash không hỗ trợ tham số `thinkingConfig: { thinkingBudget: 0 }` hoặc bị giới hạn tạm thời, dẫn đến thất bại ngay lượt gọi đầu.
  - **Nguyên nhân:** Gửi cố định một cấu hình và một tên model duy nhất.
  - **Giải pháp:** Tại `src/services/ai/gemini-provider.ts` và `gemini-models.ts`, tự động khám phá danh sách model Flash ưu tiên lưu vào `sessionStorage`, tự động thử lại 1 lần bỏ `thinkingConfig` nếu model `2.5` trả HTTP `400`, và failover tuần tự sang các model dự phòng (trừ lỗi dừng ngay `AbortError`, `401`, `403`).
- **Lỗi 4: Gói tin `retain` cũ từ MQTT Broker làm sai lệch nhật ký và trạng thái thời gian thực**
  - **Chi tiết:** Khi vừa kết nối lại `<botId>/status`, Broker gửi lại tin nhắn `retain` cũ từ phiên trước khiến UI hiểu nhầm là phản hồi mới của robot.
  - **Nguyên nhân:** Chưa lọc cờ `packet.retain` trong bộ lắng nghe `message`.
  - **Giải pháp:** Tại `src/services/mqtt/mqtt-client.ts`, bỏ qua toàn bộ gói có `packet.retain === true` và áp dụng `normalizeStatusMessage` trước khi hiển thị lên `LogMonitor`.

---

## KẾT QUẢ

Bảng tổng hợp các video mô phỏng vận hành thực tế của hệ thống trên robot TJBot:

| Phân hệ / Chức năng                 | Không gian | Video mô phỏng                                                                                      |
| ----------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| **Đèn trí tuệ (LED)**               | Phòng tập  | [Video demo](https://drive.google.com/file/d/1epr3x_ii6QRxVBUw1kBKJEZW4Hmrlx2J/view?usp=drive_link) |
| **Cánh tay robot (Arm)**            | Phòng tập  | [Video demo](https://drive.google.com/file/d/1Nf9tU1xTk19B7WIM2e5t0XKbPr5KxbXr/view?usp=drive_link) |
| **Hệ thống âm thanh (Audio / TTS)** | Phòng tập  | [Video demo](https://drive.google.com/file/d/1eAnFW9wE-LYE6bhqYr5-s6-BVh9Qqc1k/view?usp=drive_link) |
| **Hệ thống thu âm (Mic / STT)**     | Phòng tập  | [Video demo](https://drive.google.com/file/d/19LBqO3NM8eZrZsy4NUpDICxy8vCTZg__/view?usp=drive_link) |
| **Hệ thống thị giác (Camera HLS)**  | Phòng tập  | [Video demo](https://drive.google.com/file/d/1naKb89c2jpH6F0zTl_tdOoo4l3Ljydx9/view?usp=drive_link) |
| **Trợ lý AI (Gemini + Cử chỉ)**     | Hành động  | [Video demo](https://drive.google.com/file/d/1PHgHi88ApfkROU0hIYI4nKVJ87ukYIaS/view?usp=drive_link) |

---

## LƯU Ý BẢO MẬT, GIỚI HẠN THIẾT KẾ VÀ HƯỚNG PHÁT TRIỂN

Các điểm dưới đây **không phải là lỗi (issue)** mà là những **lựa chọn và đánh đổi kiến trúc có chủ đích** trong phạm vi hiện tại, được cảnh báo rõ để người tiếp nhận và phát triển mã nguồn nắm vững trước khi mở rộng lên môi trường thực tế:

1. **Cảnh báo bảo mật trên kiến trúc Web tĩnh (Static SPA):**
   - **Thực trạng:** Vì ứng dụng là web tĩnh chạy hoàn toàn trên trình duyệt (deploy trên GitHub Pages, không có backend trung gian), các biến trong `.env` (bao gồm `MQTT_PASSWORD`) được đóng gói vào client bundle qua `__APP_ENV__` và có thể đọc được từ trình duyệt. Tương tự, đường dẫn RTSP đẩy luồng của MediaMTX (`RTSP_BASE_URL`) có thể hiển thị trên giao diện cấu hình kèm mật khẩu publish.
   - **Biện pháp giảm thiểu hiện có:** Nhật ký `LogMonitor` tự động che thông tin nhạy cảm (`maskSecrets`), file `.env` bị chặn commit qua `.gitignore`, và khóa **Google Gemini API Key** dùng mô hình BYOK do người dùng tự nhập, chỉ lưu trong `sessionStorage` với **TTL 60 phút** và tự hủy khi hết hạn hoặc đóng tab.
   - **Phạm vi chấp nhận & hướng nâng cấp:** Thiết kế này phù hợp cho phòng lab, lớp học STEM và demo với tài khoản MQTT/MediaMTX cấp quyền hạn chế. Khi đưa lên Production hoặc triển khai diện rộng, cần bổ sung lớp **Backend / API Proxy** để cấp token ngắn hạn (JWT) cho MQTT và MediaMTX, ẩn hoàn toàn mật khẩu khỏi trình duyệt và phân quyền chi tiết theo từng robot.

2. **Giới hạn tri thức thời gian thực & nguyên tắc chống bịa đặt của Trợ lý AI (Gemini):**
   - **Thực trạng:** Hiện tại hệ thống chưa tích hợp nguồn tri thức động hoặc tìm kiếm trực tuyến, đồng thời chủ động ép mô hình **không được bịa đặt thông tin** khi không được cung cấp dữ liệu. Do đó, với các câu hỏi thời gian thực như _"Hôm nay là ngày bao nhiêu?"_, mô hình sẽ trả lời rằng chưa được cung cấp thông tin này.
   - **Lý do thiết kế:** Với đối tượng học sinh và trẻ em học tập STEM, độ chính xác và an toàn nội dung (anti-hallucination) được đặt cao hơn việc trả lời phỏng đoán để làm mượt trải nghiệm.
   - **Hướng nâng cấp:** Có thể bổ sung ngữ cảnh an toàn có sẵn từ trình duyệt (ngày/giờ hiện tại, ngôn ngữ) vào `systemInstruction` để cải thiện UX cho các câu hỏi thời gian, và về dài hạn kết hợp cơ sở tri thức giáo dục đã kiểm duyệt (RAG) hoặc công cụ tìm kiếm có kiểm soát qua backend.

3. **Kiến trúc không có Backend / Web API / Database:**
   - **Lý do lựa chọn:** Dự án không xây dựng máy chủ Web API hay CSDL riêng vì các tác vụ nặng đã được đảm nhiệm bởi hạ tầng chuyên dụng (Mosquitto xử lý pub/sub thời gian thực, MediaMTX chuyển đổi RTSP → HLS, Gemini API xử lý LLM/Vision và MediaPipe chạy nhận diện cử chỉ trực tiếp trên trình duyệt). Nhờ đó chi phí vận hành bằng 0, độ trễ thấp và dễ triển khai qua GitHub Pages.
   - **Khi nào cần bổ sung Backend & Database:** Khi mở rộng thêm các bài toán cần quản trị tập trung như tài khoản người dùng, lưu lịch sử message lâu dài, quản lý đội robot quy mô lớn hoặc cấp phát quyền truy cập động.

---

## CẤU TRÚC THƯ MỤC VÀ TÀI LIỆU KỸ THUẬT

```text
tjbot-webcontrol/
├── AGENTS.md                # Bản hợp đồng phát triển tối cao (12 điều khoản)
├── ROADMAP.md               # Lộ trình phát triển và bảng tiến độ 8 giai đoạn
├── .github/workflows/       # CI (ci.yml) và Deploy GitHub Pages (deploy.yml)
├── docs/                    # Tài liệu kỹ thuật chuyên sâu
│   ├── conventions.md       # Quy ước lập trình, cấu trúc Feature Module, BEM, i18n
│   ├── mqtt-commands.md     # Đặc tả hợp đồng lệnh MQTT và gói tin trạng thái
│   ├── deployment.md        # Hướng dẫn deploy GitHub Pages và Nginx
│   └── git-workflow.md      # Quy trình Git & Conventional Commits
├── public/                  # Tài nguyên tĩnh công khai (favicon, model MediaPipe...)
└── src/                     # Mã nguồn Frontend (React 19 + TypeScript + Vite + Sass)
    ├── core/                # Cấu hình môi trường (env.ts), chuẩn hóa botId, che bí mật, giới hạn phần cứng
    ├── services/            # Hạ tầng lõi: mqtt/, ai/, media/, audio/, storage/, logger/
    ├── features/            # Các module tính năng độc lập: led, arm, audio, mic, camera, askme, gesture, intro
    ├── pages/               # Hai không gian chính: gym/ và actions/
    ├── components/          # Shared UI components
    ├── layout/              # Navbar, Sidebar, LogMonitor
    ├── hooks/               # Custom hooks dùng chung (MQTT, HLS, AI Key, LogStream)
    ├── i18n/                # Cấu hình và từ điển song ngữ vi/en
    └── styles/              # Hệ thống Sass BEM và biến màu tập trung
```

- [Hợp đồng Phát triển & Nguyên tắc cốt lõi (12 điều khoản)](AGENTS.md)
- [Lộ trình phát triển & Bảng tiến độ](ROADMAP.md)
- [Đặc tả Hợp đồng MQTT](docs/mqtt-commands.md)
- [Quy ước Lập trình & Cấu trúc Feature Module](docs/conventions.md)
- [Hướng dẫn Triển khai (GitHub Pages & Nginx)](docs/deployment.md)
- [Quy trình Git & Conventional Commits](docs/git-workflow.md)
