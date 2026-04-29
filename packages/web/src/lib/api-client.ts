import type { ApiResponse, ApiError } from '@board/shared'

const BASE_URL = '/api'

class ApiClientError extends Error {
  public status: number
  public body: ApiError

  constructor(status: number, body: ApiError) {
    super(body.message)
    this.name = 'ApiClientError'
    this.status = status
    this.body = body
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  if (!response.ok) {
    const body = await response.json() as ApiError
    throw new ApiClientError(response.status, body)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const json = await response.json() as ApiResponse<T>
  return json.data
}

export const apiClient = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}

export { ApiClientError }
