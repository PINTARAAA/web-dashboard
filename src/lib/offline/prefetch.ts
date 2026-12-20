import type { QueryClient } from "@tanstack/react-query"

import { dashboardSummaryQuery } from "@/lib/dashboard"
import { educationLevelsQuery, subjectsQuery } from "@/lib/master-data"
import { schedulesQuery } from "@/lib/schedules"

export async function prefetchWarmCache(queryClient: QueryClient) {
  const tasks = [
    queryClient.prefetchQuery(dashboardSummaryQuery),
    queryClient.prefetchQuery(educationLevelsQuery(true, true)),
    queryClient.prefetchQuery(educationLevelsQuery(true)),
    queryClient.prefetchQuery(educationLevelsQuery(false)),
    queryClient.prefetchQuery(subjectsQuery({ page: 1, limit: 20 })),
    queryClient.prefetchQuery(schedulesQuery({ page: 1, limit: 100 })),
  ]
  await Promise.allSettled(tasks)
}
