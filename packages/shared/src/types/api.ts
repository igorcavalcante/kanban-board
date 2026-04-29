export interface ApiResponse<T> {
  data: T
}

export interface ApiError {
  error: string
  message: string
  details?: Record<string, string[]>
}
