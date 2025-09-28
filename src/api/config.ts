// Centralized API base configuration
// Uses Vite env variable if provided (e.g., VITE_API_BASE),
// falls back to the local Elixir server running on http://localhost:4000/api
// so the frontend will work out of the box.

// Prefer relative /api during development to use Vite proxy and avoid CORS
const DEV_API = '/api'
export const API_BASE = (import.meta as any).env?.VITE_API_BASE || DEV_API

// Helper to build URLs safely
export const apiUrl = (path: string) => {
  const base = API_BASE.replace(/\/$/, '')
  // Special-case empty path so apiUrl('') returns the base without adding a slash
  if (!path) return base
  const p = path.startsWith('/') ? path : `/${path}`
  return `${base}${p}`
}
