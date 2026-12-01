// Xác định buổi trong ngày theo giờ địa phương để tạo lời chào tự nhiên
const resolveDayPeriod = (hour: number): string => {
  if (hour >= 5 && hour < 11) return 'buổi sáng'
  if (hour >= 11 && hour < 13) return 'buổi trưa'
  if (hour >= 13 && hour < 18) return 'buổi chiều'
  return 'buổi tối'
}

// Tạo prompt chào hỏi theo giờ trong ngày, giữ độ dài ngắn gọn để đọc loa
export const buildGreetingPrompt = (hour: number): string => {
  const period = resolveDayPeriod(hour)
  return `Người dùng vừa vẫy tay chào bạn vào ${period}. Hãy chào lại thật thân thiện bằng 1 câu ngắn tối đa 15 từ.`
}

// Tạo prompt nhận diện vật thể kèm đặc điểm màu sắc và hình dáng phục vụ câu hỏi nối tiếp
export const buildVisionPrompt = (): string => {
  return [
    'Hãy cho biết vật chính trước camera là gì.',
    'Trả lời trong 1 đến 2 câu ngắn, nêu tên vật kèm 1 đến 2 đặc điểm nổi bật dễ thấy (màu sắc, hình dáng) để người dùng có thể hỏi nối tiếp.',
  ].join(' ')
}
