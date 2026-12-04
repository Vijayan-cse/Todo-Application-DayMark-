const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/tasks'

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `Request failed (${response.status})`)
  }

  if (response.status === 204) return null
  return response.json()
}

export const taskApi = {
  getAll: (sortBy = 'my-order') => request(`${API_BASE}?sortBy=${encodeURIComponent(sortBy)}`),
  create: (data) => request(API_BASE, { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`${API_BASE}/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  toggle: (id) => request(`${API_BASE}/${id}/complete`, { method: 'PATCH' }),
  toggleStar: (id) => request(`${API_BASE}/${id}/star`, { method: 'PATCH' }),
  toggleMyDay: (id) => request(`${API_BASE}/${id}/my-day`, { method: 'PATCH' }),
  remove: (id) => request(`${API_BASE}/${id}`, { method: 'DELETE' })
}
