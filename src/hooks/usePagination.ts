import * as React from "react"

export function usePagination<T>(items: T[], pageSize = 10) {
  const [requested, setPage] = React.useState(1)
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  // clamp, so deleting the last item of the last page doesn't show an empty page
  const page = Math.min(requested, pageCount)

  return {
    page,
    pageCount,
    pageSize,
    total: items.length,
    setPage,
    pageItems: items.slice((page - 1) * pageSize, page * pageSize),
  }
}
