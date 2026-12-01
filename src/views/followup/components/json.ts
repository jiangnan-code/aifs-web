/**
 * 安全解析后端 JSON 文本：16 位以上的整数（雪花 ID）转为字符串，避免 JS 数字精度丢失后把 ID 写坏。
 */
export const parseJsonSafe = <T = any>(text: string | undefined | null, fallback: T): T => {
  if (!text) return fallback;
  try {
    return JSON.parse(text.replace(/([[,:]\s*)(-?\d{16,})(?=\s*[,\]}])/g, '$1"$2"'));
  } catch {
    return fallback;
  }
};
