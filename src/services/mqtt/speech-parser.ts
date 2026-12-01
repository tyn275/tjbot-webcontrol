// Bóc tách kết quả văn bản Speech-to-Text từ chuỗi phản hồi MQTT của robot
export const parseSpeechResult = (raw: string): string | null => {
  const trimmed = raw.trim()
  if (!trimmed) return null
  const match = /^s2t=(.*)$/i.exec(trimmed)
  return match && match[1] !== undefined ? match[1].trim() : null
}
