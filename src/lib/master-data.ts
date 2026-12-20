import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type Grade = {
  id: string
  levelId: string
  name: string
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type EducationLevel = {
  id: string
  code: string
  name: string
  description: string | null
  thumbnailUrl: string | null
  sortOrder: number
  isActive: boolean
  createdAt: string
  updatedAt: string
  grades?: Grade[]
  activeTariff?: EducationLevelTariff | null
}

export type EducationLevelTariff = {
  id: string
  levelId: string
  pricePerSession: number
  tutorFee: number
  institutionFee: number
  sessionDurationMinutes: number
  effectiveFrom: string
  createdAt: string
}

export type EducationLevelTariffListResponse = {
  data: EducationLevelTariff[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type SubjectLevel = {
  id: string
  code: string
  name: string
}

export type Subject = {
  id: string
  code: string
  name: string
  isActive: boolean
  levelIds: string[]
  levels: SubjectLevel[]
  createdAt: string
  updatedAt: string
}

export type SubjectListResponse = {
  data: Subject[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type SubjectSortKey =
  "code" | "name" | "isActive" | "createdAt" | "updatedAt"

export type SubjectsListParams = {
  page?: number
  limit?: number
  search?: string
  sortBy?: SubjectSortKey
  sortOrder?: "asc" | "desc"
  levelId?: string
  isActive?: boolean
}

export type CreateEducationLevelInput = {
  code: string
  name: string
  description?: string | null
  sortOrder?: number
  isActive?: boolean
}

export type UpdateEducationLevelInput = {
  name?: string
  description?: string | null
  sortOrder?: number
  isActive?: boolean
}

export type CreateGradeInput = {
  name: string
  sortOrder?: number
}

export type UpdateGradeInput = {
  name?: string
  sortOrder?: number
  isActive?: boolean
}

export type CreateTariffInput = {
  pricePerSession: number
  tutorFee: number
  sessionDurationMinutes?: number
  effectiveFrom: string
}

export type UpdateTariffInput = {
  pricePerSession?: number
  tutorFee?: number
  sessionDurationMinutes?: number
}

export type CreateSubjectInput = {
  code: string
  name: string
  levelIds: string[]
  isActive?: boolean
}

export type UpdateSubjectInput = {
  name?: string
  levelIds?: string[]
  isActive?: boolean
}

function toQuery(
  params: Record<string, string | number | boolean | undefined>
) {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

export function listEducationLevels(
  params: {
    isActive?: boolean
    includeGrades?: boolean
    includeActiveTariff?: boolean
  } = {}
) {
  return apiFetch<EducationLevel[]>(
    `/education-levels${toQuery({
      isActive: params.isActive,
      includeGrades: params.includeGrades,
      includeActiveTariff: params.includeActiveTariff,
    })}`
  )
}

export function createEducationLevel(input: CreateEducationLevelInput) {
  return apiFetch<EducationLevel>("/education-levels", {
    method: "POST",
    body: input,
  })
}

export function updateEducationLevel(
  id: string,
  input: UpdateEducationLevelInput
) {
  return apiFetch<EducationLevel>(`/education-levels/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function uploadEducationLevelThumbnail(id: string, thumbnail: File) {
  const formData = new FormData()
  formData.set("thumbnail", thumbnail)
  return apiFetch<EducationLevel>(`/education-levels/${id}/thumbnail`, {
    method: "POST",
    body: formData,
  })
}

export function deleteEducationLevelThumbnail(id: string) {
  return apiFetch<EducationLevel>(`/education-levels/${id}/thumbnail`, {
    method: "DELETE",
  })
}

export function reorderEducationLevels(ids: string[]) {
  return apiFetch<EducationLevel[]>("/education-levels/reorder", {
    method: "PATCH",
    body: { ids },
  })
}

export function listGrades(levelId: string) {
  return apiFetch<Grade[]>(`/education-levels/${levelId}/grades`)
}

export function createGrade(levelId: string, input: CreateGradeInput) {
  return apiFetch<Grade>(`/education-levels/${levelId}/grades`, {
    method: "POST",
    body: input,
  })
}

export function reorderGrades(levelId: string, ids: string[]) {
  return apiFetch<Grade[]>(`/education-levels/${levelId}/grades/reorder`, {
    method: "PATCH",
    body: { ids },
  })
}

export function updateGrade(id: string, input: UpdateGradeInput) {
  return apiFetch<Grade>(`/grades/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function listTariffs(
  levelId: string,
  params: { page?: number; limit?: number } = {}
) {
  return apiFetch<EducationLevelTariffListResponse>(
    `/education-levels/${levelId}/tariffs${toQuery({
      page: params.page,
      limit: params.limit,
    })}`
  )
}

export function createTariff(levelId: string, input: CreateTariffInput) {
  return apiFetch<EducationLevelTariff>(
    `/education-levels/${levelId}/tariffs`,
    {
      method: "POST",
      body: input,
    }
  )
}

export function updateTariff(id: string, input: UpdateTariffInput) {
  return apiFetch<EducationLevelTariff>(`/education-level-tariffs/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function listSubjects(params: SubjectsListParams = {}) {
  return apiFetch<SubjectListResponse>(
    `/subjects${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
      levelId: params.levelId,
      isActive: params.isActive,
    })}`
  )
}

export function getSubject(id: string) {
  return apiFetch<Subject>(`/subjects/${id}`)
}

export function createSubject(input: CreateSubjectInput) {
  return apiFetch<Subject>("/subjects", {
    method: "POST",
    body: input,
  })
}

export function updateSubject(id: string, input: UpdateSubjectInput) {
  return apiFetch<Subject>(`/subjects/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function educationLevelsQuery(
  includeGrades = false,
  includeActiveTariff = false
) {
  return queryOptions({
    queryKey: ["education-levels", { includeGrades, includeActiveTariff }],
    queryFn: offlineAwareQueryFn(() =>
      listEducationLevels({ includeGrades, includeActiveTariff })
    ),
  })
}

export function gradesQuery(levelId: string) {
  return queryOptions({
    queryKey: ["education-levels", levelId, "grades"],
    queryFn: offlineAwareQueryFn(() => listGrades(levelId)),
  })
}

export function tariffsQuery(levelId: string) {
  return queryOptions({
    queryKey: ["education-levels", levelId, "tariffs"],
    queryFn: offlineAwareQueryFn(() =>
      listTariffs(levelId, { page: 1, limit: 100 })
    ),
  })
}

export function subjectsQuery(params: SubjectsListParams) {
  return queryOptions({
    queryKey: ["subjects", params],
    queryFn: offlineAwareQueryFn(() => listSubjects(params)),
  })
}
