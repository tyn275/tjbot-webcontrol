const BOT_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

// Kiểm tra mã robot hợp lệ nhằm loại bỏ khoảng trắng và ký tự wildcard MQTT
export const isValidBotId = (botId: string): boolean => {
  return BOT_ID_PATTERN.test(botId.trim())
}
