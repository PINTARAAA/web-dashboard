import { useEffect, useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { Skeleton } from "@/components/ui/skeleton"
import { getErrorMessage } from "@/lib/http"
import { sessionPhotoQuery } from "@/lib/sessions"

export function SessionPhoto({ sessionId }: { sessionId: string }) {
  const query = useQuery(sessionPhotoQuery(sessionId))
  const url = useMemo(
    () => (query.data ? URL.createObjectURL(query.data) : null),
    [query.data]
  )

  useEffect(() => {
    return () => {
      if (url) {
        URL.revokeObjectURL(url)
      }
    }
  }, [url])

  if (query.isLoading) {
    return <Skeleton className="h-48 w-full" />
  }

  if (query.isError || !url) {
    return (
      <p className="rounded-md border px-4 py-6 text-center text-sm text-muted-foreground">
        {query.isError
          ? getErrorMessage(query.error)
          : "Foto dokumentasi tidak tersedia."}
      </p>
    )
  }

  return (
    <img
      src={url}
      alt="Foto dokumentasi sesi les"
      className="max-h-80 w-full rounded-md border object-contain"
    />
  )
}
