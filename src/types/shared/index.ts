export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  meta?: {
    total: number
    page: number
    limit: number
    totalPages: number
    hasNextPage: false
    hasPrevPage: false
  }
}

export type SummaryTrendDirection = "up" | "down" | "unchanged"

export interface SummaryComparison {
  current: number
  previous: number
  change: number
  changePercentage: number | null
  trend: SummaryTrendDirection
}

export interface SummaryApiResponse<T> {
  success: boolean
  message: string
  summary: T
}

export type ApiError = {
  status: number
  data: {
    status: "fail"
    message: string
  }
}
