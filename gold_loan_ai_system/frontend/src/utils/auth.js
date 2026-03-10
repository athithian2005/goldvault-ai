export function decodeJwtPayload(token) {
  if (!token) return null
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export function getCurrentRole() {
  const token = localStorage.getItem('access_token')
  const payload = decodeJwtPayload(token)
  const role = payload?.role
  if (role === 'ADMIN' || role === 'STAFF' || role === 'AUDITOR') return role
  return null
}

export function clearAdminSession() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('admin_name')
}
