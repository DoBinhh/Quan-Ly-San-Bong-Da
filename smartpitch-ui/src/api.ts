import { useState, useEffect } from 'react'
export const base = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1').replace(
  /\/$/,
  '',
)
export const token = () => sessionStorage.getItem('smartpitch.token')
export class Offline extends Error {}
export function errorText(err: unknown) {
  return err instanceof Error ? err.message : 'Không thể thực hiện yêu cầu.'
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const jwt = token()
  let res: Response
  try {
    res = await fetch(base + path, {
      method,
      headers: {
        Accept: 'application/json',
        ...(jwt ? { Authorization: 'Bearer ' + jwt } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(method === 'GET' ? 9000 : 20000),
    })
  } catch {
    throw new Offline(
      method === 'GET'
        ? 'Không kết nối được máy chủ.'
        : 'Mất kết nối. Hãy kiểm tra lại dữ liệu trước khi thử lại.',
    )
  }
  const data = await res.json().catch(() => null)
  if (res.status === 401 && jwt && token() === jwt && !path.startsWith('/auth/login')) {
    sessionStorage.removeItem('smartpitch.token')
    window.dispatchEvent(new Event('session-expired'))
  }
  if (!res.ok || !data?.success)
    throw new Error(
      res.status >= 500
        ? 'Máy chủ gặp lỗi. Vui lòng thử lại sau.'
        : Object.values(data?.validationErrors || {}).join(' · ') ||
            data?.message ||
            'Phản hồi không hợp lệ.',
    )
  return data.data
}
// Bỏ qua kết quả cũ khi đổi bộ lọc, chọn giờ khác hoặc đóng hộp thoại.
export function useData<T>(key: string, load: () => Promise<T>) {
  const [version, reload] = useState(0)
  const id = key + '#' + version
  const [state, set] = useState<{ id: string; value?: T; error?: string }>({ id: '' })
  useEffect(() => {
    if (!key) return
    let active = true
    load().then(
      (value) => {
        if (active) set({ id, value })
      },
      (e) => {
        if (active) set({ id, error: errorText(e) })
      },
    )
    return () => {
      active = false
    }
  }, [id])
  return {
    data: state.id === id ? state.value : undefined,
    error: state.id === id ? state.error : undefined,
    refresh: () => reload((v) => v + 1),
  }
}
