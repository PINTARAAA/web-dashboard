import { queryOptions } from "@tanstack/react-query"

import { apiFetch } from "@/lib/http"
import { offlineAwareQueryFn } from "@/lib/offline/offline-query"

export type StudentGender = "MALE" | "FEMALE"
export type StudentRegistrationStatus = "PENDING" | "VERIFIED" | "REJECTED"
export type StudentRegistrationWorkflowStatus =
  "PENDING_VERIFICATION" | "TUTOR_OFFERING" | "COMPLETED" | "REJECTED"

export type StudentLatestRegistration = {
  id: string
  status: StudentRegistrationStatus
  submittedAt: string
}

export type StudentSummary = {
  id: string
  parentId: string
  parentName: string
  parentAvatarUrl?: string | null
  name: string
  avatarUrl?: string | null
  gender: StudentGender
  birthDate: string
  schoolName: string
  gradeId: string
  gradeName: string
  levelId: string
  levelCode: string
  levelName: string
  address: string
  latitude: number
  longitude: number
  identityNotes: string | null
  registrationCount: number
  latestRegistration: StudentLatestRegistration | null
  createdAt: string
  updatedAt: string
}

export type StudentRegistrationHistoryItem = {
  id: string
  status: StudentRegistrationStatus
  workflowStatus: StudentRegistrationWorkflowStatus
  sessionsPerWeek: number
  submittedAt: string
  reviewedAt: string | null
  createdAt: string
  updatedAt: string
}

export type StudentDetail = {
  id: string
  parentId: string
  name: string
  avatarUrl?: string | null
  gender: StudentGender
  birthDate: string
  schoolName: string
  gradeId: string
  gradeName: string
  levelId: string
  levelCode: string
  levelName: string
  address: string
  latitude: number
  longitude: number
  identityNotes: string | null
  createdAt: string
  updatedAt: string
  parent: {
    id: string
    name: string
    avatarUrl?: string | null
    email: string | null
    phone: string | null
  }
  registrations: StudentRegistrationHistoryItem[]
}

export type StudentSortKey = "name" | "createdAt" | "updatedAt"

export type StudentsListParams = {
  page?: number
  limit?: number
  search?: string
  gradeId?: string
  parentId?: string
  sortBy?: StudentSortKey
  sortOrder?: "asc" | "desc"
}

export type StudentsListResponse = {
  data: StudentSummary[]
  total: number
  page: number
  limit: number
  totalPages: number
}

export type CreateStudentInput = {
  name: string
  gender: StudentGender
  birthDate: string
  schoolName: string
  gradeId: string
  address: string
  latitude: number
  longitude: number
  identityNotes?: string | null
}

export type UpdateStudentInput = Partial<CreateStudentInput>

export type CreateStudentPayload = CreateStudentInput & {
  parentId?: string
}

export type LevelChangeImpact = {
  currentGradeId: string
  currentLevelId: string
  newGradeId: string
  newLevelId: string
  levelChanged: boolean
  activeScheduleCount: number
  pendingOfferCount: number
  pendingRequestCount: number
}

function toQuery(params: Record<string, string | number | undefined>) {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ""
}

export function listStudents(params: StudentsListParams = {}) {
  return apiFetch<StudentsListResponse>(
    `/students${toQuery({
      page: params.page,
      limit: params.limit,
      search: params.search,
      gradeId: params.gradeId,
      parentId: params.parentId,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    })}`
  )
}

export function getStudent(id: string) {
  return apiFetch<StudentDetail>(`/students/${id}`)
}

export function createStudent(input: CreateStudentPayload) {
  return apiFetch<StudentDetail>("/students", {
    method: "POST",
    body: input,
  })
}

export function updateStudent(id: string, input: UpdateStudentInput) {
  return apiFetch<StudentDetail>(`/students/${id}`, {
    method: "PATCH",
    body: input,
  })
}

export function uploadStudentAvatar(id: string, photo: File) {
  const formData = new FormData()
  formData.set("photo", photo)
  return apiFetch<StudentDetail>(`/students/${id}/avatar`, {
    method: "POST",
    body: formData,
  })
}

export function deleteStudentAvatar(id: string) {
  return apiFetch<StudentDetail>(`/students/${id}/avatar`, {
    method: "DELETE",
  })
}

export function getLevelChangeImpact(studentId: string, gradeId: string) {
  return apiFetch<LevelChangeImpact>(
    `/students/${studentId}/level-change-impact${toQuery({ gradeId })}`
  )
}

export function studentsQuery(params: StudentsListParams = {}) {
  return queryOptions({
    queryKey: ["students", params],
    queryFn: offlineAwareQueryFn(() => listStudents(params)),
  })
}

export function studentQuery(id: string) {
  return queryOptions({
    queryKey: ["students", id],
    queryFn: offlineAwareQueryFn(() => getStudent(id)),
  })
}

export function levelChangeImpactQuery(studentId: string, gradeId: string) {
  return queryOptions({
    queryKey: ["students", studentId, "level-change-impact", gradeId],
    queryFn: offlineAwareQueryFn(() =>
      getLevelChangeImpact(studentId, gradeId)
    ),
  })
}
