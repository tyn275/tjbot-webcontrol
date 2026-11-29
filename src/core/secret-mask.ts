const RTSP_CREDENTIALS_REGEX = /(rtsp:\/\/)[^@/\s"]+@/gi

// Che thông tin đăng nhập trong đường dẫn RTSP trước khi hiển thị lên nhật ký
export const maskSecrets = (text: string): string => {
  return text.replace(RTSP_CREDENTIALS_REGEX, '$1***@')
}
