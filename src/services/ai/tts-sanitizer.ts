import { HARDWARE_LIMITS, truncateTtsText } from '../../core/hardware-limits'

const MARKDOWN_PATTERNS = [
  /\*\*(.*?)\*\*/g,
  /\*(.*?)\*/g,
  /__(.*?)__/g,
  /_(.*?)_/g,
  /`{1,3}(.*?)`{1,3}/g,
  /#{1,6}\s+/g,
  />\s+/g,
  /~{2}(.*?)~{2}/g,
]

const EMOJI_PATTERN = /[\p{Extended_Pictographic}\uFE0F\u200D]/gu

const cleanMarkdownSyntax = (input: string): string => {
  let res = input
  for (const pattern of MARKDOWN_PATTERNS) {
    res = res.replace(pattern, '$1')
  }
  return res.replace(EMOJI_PATTERN, '')
}

// Làm sạch ký tự Markdown, biểu tượng cảm xúc và chuẩn hóa khoảng trắng cho đầu vào đọc TTS
export const sanitizeForTts = (
  text: string,
  maxWords: number = HARDWARE_LIMITS.TTS_MAX_WORDS
): string => {
  const cleaned = cleanMarkdownSyntax(text)
  const normalizedSpaces = cleaned.replace(/\s+/g, ' ').trim()
  return truncateTtsText(normalizedSpaces, maxWords)
}
