# Nhận xét sau chỉnh sửa TJBot Web Control

**Ngày rà soát:** 01/12/2026. **Kết luận:** Chưa đủ điều kiện nghiệm thu toàn bộ. Cổng kiểm tra tự động đã đạt. Hai điểm cần sửa trước khi nghiệm thu là vòng đời Mic ở Phòng tập và thời điểm hiển thị LIVE của camera cử chỉ.

Phạm vi gồm 203 tệp TypeScript, TSX và SCSS trong `src`, cấu hình build, lint, TypeScript và các tài liệu hợp đồng. Kết quả bên dưới dựa trên mã nguồn và kiểm tra tự động. Các ca trên TJBot thật vẫn đang chờ thực hiện.

## Phát hiện và phương án khắc phục

### issue (blocking): Mic ở Phòng tập có thể tiếp tục thu sau khi rời trang

Khi chuyển trang, `useMicListen` hủy bộ nghe MQTT và `useMicRecord` hủy bộ hẹn giờ. Nếu robot đang thu và kết nối vẫn còn, cả hai đường dọn dẹp đều thiếu bước gửi lệnh tắt tương ứng. Pi có thể tiếp tục thu đến hết thời lượng đã đặt. Phát hiện này thuộc luồng Phòng tập. [Mic nhận giọng nói](../src/features/mic/hooks/useMicListen.ts) · [Mic ghi âm](../src/features/mic/hooks/useMicRecord.ts)

**Đề xuất:** Theo dõi tác vụ đang hoạt động và robot đã khởi chạy nó. Khi rời trang hoặc đổi robot, dọn tài nguyên cục bộ và gửi đúng một lệnh tắt nếu phiên MQTT cũ còn dùng được. Kiểm thử cả trường hợp tác vụ đã kết thúc để tránh gửi thừa.

### issue (blocking): Camera cử chỉ báo LIVE trước khi có hình

Khi Pi trả `cam=off`, giao diện đặt trạng thái LIVE ngay, trong khi lệnh bật camera được hẹn sau 150 ms và trình phát HLS được hẹn khởi động sau 2 giây. Nhánh `cam=on` cũng đặt LIVE trước khi xác nhận video phát được. [Vòng đời camera](../src/features/gesture/hooks/useGestureCamera.ts) · [Huy hiệu LIVE](../src/features/gesture/components/GestureViewport.tsx)

**Đề xuất:** Hiển thị “Đang mở camera” cho đến khi video phát được khung hình. Chuyển sang trạng thái lỗi khi HLS lỗi hoặc hết hạn. Ca kiểm chứng là cho MQTT trả `cam=on` nhưng HLS không cung cấp hình. Trong suốt ca này huy hiệu phải tránh báo LIVE.

### issue (non-blocking): Kết quả giọng nói đến muộn có thể vào nhầm lượt

AskMe thu 6 giây và chờ thêm 4 giây. Bộ nghe đối chiếu topic robot và tiền tố `s2t=`. Nếu lượt A hết hạn, người dùng bắt đầu lượt B rồi kết quả A mới đến, B có thể lấy câu của A gửi cho Gemini. Đây là rủi ro suy ra từ mã. Một dòng log nhận được văn bản chưa đủ để kết luận sự cố trước đây có cùng nguyên nhân. [Mic AskMe](../src/features/askme/hooks/useAskMeVoice.ts) · [Bộ nghe MQTT](../src/services/mqtt/status-watcher.ts)

**Đề xuất:** Dựng ca mô phỏng theo thứ tự A hết hạn → mở B → trả kết quả A. Đo độ trễ trên Pi thật trước khi điều chỉnh hạn chờ. Nếu firmware hỗ trợ, gắn cùng mã lượt vào lệnh nghe và phản hồi để đối chiếu chính xác.

## Đối chiếu 12 điều khoản AGENTS.md

| Điều khoản                           | Kết quả                                       | Căn cứ và giới hạn                                                                                                                                                                                                                  |
| ------------------------------------ | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Biến môi trường                   | Đạt trong mã đã rà                            | Frontend đọc qua `core/env.ts`. Vite kiểm tra 5 biến bắt buộc và suy ra RTSP từ HLS khi cần. Gemini Key dùng `sessionStorage`.                                                                                                      |
| 2. Cổng phát lệnh                    | Đạt trong mã đã rà                            | Lệnh điều khiển đi qua `buildCommand`, kể cả `info` và nhóm lệnh nghỉ. Chuỗi tham số được xử lý bằng `JSON.stringify`.                                                                                                              |
| 3. Kích thước và độ phức tạp         | Đạt trong mã ứng dụng                         | Quét kích thước tệp và chạy ESLint không phát hiện vượt ngưỡng áp dụng cho mã ứng dụng.                                                                                                                                             |
| 4. Kiểu dữ liệu                      | Đạt qua kiểm tra tĩnh                         | Đủ bốn cờ TypeScript theo hợp đồng. ESLint không báo kiểu `any` tường minh. Phản hồi Gemini có hàm kiểm tra cấu trúc.                                                                                                               |
| 5. Cô lập tính năng                  | Đạt trong mã đã rà                            | Không phát hiện import chéo giữa các tính năng. ESLint đạt các kiểm tra cấm component gọi MQTT trực tiếp.                                                                                                                           |
| 6. SCSS và BEM                       | Đạt với quy định JSX, còn điểm cần thống nhất | Mô phỏng LED dùng `style.setProperty` cho màu do người dùng chọn. Cách này tạo thuộc tính style trong DOM. Điều 6 nêu cụ thể cú pháp `style={{...}}` trong JSX. [Mô phỏng LED](../src/features/led/components/LedSectionLayout.tsx) |
| 7. Đa ngôn ngữ                       | Đạt qua kiểm tra tĩnh                         | Chín bộ từ điển có tập khóa Việt–Anh khớp nhau. Văn bản trực tiếp trong JSX chỉ thấy dấu trình bày.                                                                                                                                 |
| 8. Dọn tài nguyên                    | **Chưa đạt đầy đủ**                           | Hai luồng Mic của Phòng tập còn thiếu bước kết thúc tác vụ trên Pi khi rời trang và phiên MQTT vẫn hoạt động.                                                                                                                       |
| 9. Cổng chất lượng                   | **Đạt**                                       | `npm run check` đạt Prettier, ESLint (0 lỗi, 0 cảnh báo), TypeScript và Vite production build.                                                                                                                                      |
| 10. Chú thích và thông điệp          | Chưa phát hiện vi phạm rõ trong mã đã rà      | Phạm vi đánh giá là mã hiện tại. Lịch sử commit chưa được xác minh toàn bộ.                                                                                                                                                         |
| 11. Xuất nhập module                 | Đạt trong mã đã rà                            | Không phát hiện default export nội bộ. Import mặc định logo SVG thuộc ngoại lệ tài nguyên tĩnh.                                                                                                                                     |
| 12. Quét hợp đồng và duyệt phương án | Đạt cho lần rà soát                           | Đã đọc hợp đồng trước khi đánh giá. Các phương án khắc phục trong bản nhận xét đang chờ duyệt.                                                                                                                                      |

## Nghiệm thu trên robot thật

| Ca thử                         | Tiêu chí đạt                                                                                                                                                                                      |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mic 6 giây và độ trễ nhận dạng | Ghi thời điểm gửi lệnh, nhận `s2t` và hiện cảnh báo cho ca câu ngắn, câu dài, im lặng và hai lượt liên tiếp. Mỗi câu vào đúng một lượt. Log LED xen giữa không làm mất kết quả đến trong hạn.     |
| Dừng và chuyển trang           | Thử khi đang nghe, ghi âm, đọc TTS, phát `hello.mp3` và vẫy tay. Đối chiếu lệnh gửi với hoạt động thực tế của Mic, loa, tay và đèn. Log publish chỉ xác nhận phía trình duyệt đã gửi lệnh.        |
| Camera và quyền tắt camera     | Thử khi Phòng tập đã bật camera và khi trang Hành động tự bật nó. Tắt cử chỉ chỉ tắt camera trong trường hợp thứ hai. Kiểm tra hình thật, ảnh chụp cho Gemini, HLS lỗi và mất mạng lúc mở camera. |
| Năm cử chỉ                     | Giữ từng cử chỉ đủ 3 giây, giữ tiếp qua thời gian nghỉ rồi đổi cử chỉ. Đối chiếu số lần kích hoạt và hiệu ứng vật lý. Thử `Thumb_Up` rồi `Closed_Fist` khi tay và loa còn hoạt động.              |
| Mất mạng và đổi robot          | Ngắt mạng khi đang nghe hoặc mở camera, kết nối lại rồi đổi robot. Trạng thái cũ được dọn, phản hồi cũ không lọt sang phiên mới và lệnh tắt không gửi nhầm robot.                                 |

**Thứ tự đề xuất:** Khắc phục hai mục blocking, bổ sung ca mô phỏng phản hồi giọng nói trễ, sau đó nghiệm thu phần cứng theo [ROADMAP](../ROADMAP.md).
