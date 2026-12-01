export type CommandArg = string | number | boolean

// Đóng gói từng tham số phù hợp cú pháp ast.literal_eval của Python trên robot
const formatArg = (arg: CommandArg): string => {
  if (typeof arg === 'string') return JSON.stringify(arg)
  if (typeof arg === 'boolean') return arg ? 'True' : 'False'
  if (!Number.isFinite(arg)) throw new RangeError('Tham số số của lệnh robot phải hữu hạn')
  return String(arg)
}

// Cổng duy nhất tạo chuỗi lệnh điều khiển robot
export const buildCommand = (name: string, ...args: readonly CommandArg[]): string => {
  if (name === 'info') {
    if (args.length) throw new RangeError('Lệnh info không nhận tham số')
    return name
  }
  return `${name}(${args.map(formatArg).join(', ')})`
}
