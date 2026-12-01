import axios from 'axios'

export const API_ORIGIN = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || ''
export const API_BASE_URL = API_ORIGIN ? `${API_ORIGIN}/api` : '/api'

export const resolveAssetUrl = (url) => {
  if (!url) return ''
  if (/^(https?:|data:|blob:)/i.test(url)) return url
  if (!API_ORIGIN) return url.startsWith('/') ? url : `/${url}`
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
})

api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem('adminToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const requestUrl = error.config?.url || ''
    if (status === 401 && !requestUrl.includes('/admin/login')) {
      sessionStorage.removeItem('adminToken')
      window.dispatchEvent(new CustomEvent('admin:unauthorized'))
    }
    const message = error.response?.data?.message || error.message || 'Something went wrong'
    const err = new Error(message)
    err.status = status
    err.data = error.response?.data
    return Promise.reject(err)
  }
)

export default api