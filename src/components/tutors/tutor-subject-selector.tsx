import { useMemo } from "react"
import { useQuery } from "@tanstack/react-query"

import { Checkbox } from "@/components/ui/checkbox"
import { FieldDescription, FieldError, FieldLabel } from "@/components/ui/field"
import { getErrorMessage } from "@/lib/http"
import { educationLevelsQuery, subjectsQuery } from "@/lib/master-data"
import type { TutorSubject, TutorSubjectInput } from "@/lib/tutors"

type LevelOption = {
  id: string
  code: string
  name: string
  sortOrder: number
}

type SubjectOption = {
  id: string
  name: string
  isActive: boolean
}

export function TutorSubjectSelector({
  value,
  selectedDetails,
  onChange,
  disabled = false,
}: {
  value: TutorSubjectInput[]
  selectedDetails?: TutorSubject[]
  onChange: (next: TutorSubjectInput[]) => void
  disabled?: boolean
}) {
  const levelsQuery = useQuery(educationLevelsQuery())
  const subjectsQueryResult = useQuery(
    subjectsQuery({
      page: 1,
      limit: 100,
      sortBy: "name",
      sortOrder: "asc",
    })
  )

  const selectedKeys = useMemo(
    () => new Set(value.map((pair) => `${pair.subjectId}:${pair.levelId}`)),
    [value]
  )

  const levels = useMemo<LevelOption[]>(() => {
    const map = new Map<string, LevelOption>()
    const activeById = new Map<string, boolean>()

    for (const level of levelsQuery.data ?? []) {
      map.set(level.id, {
        id: level.id,
        code: level.code,
        name: level.name,
        sortOrder: level.sortOrder,
      })
      activeById.set(level.id, level.isActive)
    }

    for (const detail of selectedDetails ?? []) {
      if (!map.has(detail.levelId)) {
        map.set(detail.levelId, {
          id: detail.levelId,
          code: detail.levelCode,
          name: detail.levelName,
          sortOrder: Number.MAX_SAFE_INTEGER,
        })
      }
    }

    for (const pair of value) {
      if (!map.has(pair.levelId)) {
        map.set(pair.levelId, {
          id: pair.levelId,
          code: "?",
          name: "Jenjang tidak dikenal",
          sortOrder: Number.MAX_SAFE_INTEGER,
        })
      }
    }

    return [...map.values()]
      .filter((level) => {
        const isActive = activeById.get(level.id) ?? true
        const isSelected =
          value.some((pair) => pair.levelId === level.id) ||
          (selectedDetails ?? []).some(
            (detail) => detail.levelId === level.id
          )
        return isActive || isSelected
      })
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
      )
  }, [levelsQuery.data, selectedDetails, value])

  const subjectOptionsByLevel = useMemo(() => {
    const map = new Map<string, SubjectOption[]>()
    const allSubjects = subjectsQueryResult.data?.data ?? []

    for (const level of levels) {
      const options = new Map<string, SubjectOption>()

      for (const subject of allSubjects) {
        if (!subject.levels.some((item) => item.id === level.id)) {
          continue
        }
        const isSelected = selectedKeys.has(`${subject.id}:${level.id}`)
        if (subject.isActive || isSelected) {
          options.set(subject.id, {
            id: subject.id,
            name: subject.name,
            isActive: subject.isActive,
          })
        }
      }

      for (const detail of selectedDetails ?? []) {
        if (detail.levelId !== level.id) {
          continue
        }
        if (!options.has(detail.subjectId)) {
          options.set(detail.subjectId, {
            id: detail.subjectId,
            name: detail.subjectName,
            isActive: false,
          })
        }
      }

      map.set(
        level.id,
        [...options.values()].sort((a, b) => a.name.localeCompare(b.name))
      )
    }

    return map
  }, [levels, subjectsQueryResult.data, selectedDetails, selectedKeys])

  function togglePair(levelId: string, subjectId: string, checked: boolean) {
    const key = `${subjectId}:${levelId}`
    if (checked) {
      if (!selectedKeys.has(key)) {
        onChange([...value, { subjectId, levelId }])
      }
      return
    }
    onChange(
      value.filter(
        (pair) => !(pair.subjectId === subjectId && pair.levelId === levelId)
      )
    )
  }

  const isLoading = levelsQuery.isLoading || subjectsQueryResult.isLoading
  const loadError = levelsQuery.isError
    ? levelsQuery.error
    : subjectsQueryResult.isError
      ? subjectsQueryResult.error
      : null

  if (isLoading) {
    return <FieldDescription>Memuat jenjang dan mata pelajaran...</FieldDescription>
  }

  if (loadError) {
    return <FieldError>{getErrorMessage(loadError)}</FieldError>
  }

  if (levels.length === 0) {
    return (
      <FieldDescription>
        Belum ada jenjang aktif yang tersedia.
      </FieldDescription>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {levels.map((level) => {
        const options = subjectOptionsByLevel.get(level.id) ?? []
        const selectedCount = options.filter((option) =>
          selectedKeys.has(`${option.id}:${level.id}`)
        ).length

        return (
          <div key={level.id} className="rounded-md border p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-sm font-medium">
                {level.name}{" "}
                <span className="font-normal text-muted-foreground">
                  ({level.code})
                </span>
              </h3>
              <span className="text-xs text-muted-foreground">
                {selectedCount} dipilih
              </span>
            </div>
            {options.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                Belum ada mata pelajaran yang tersedia untuk jenjang ini.
              </p>
            ) : (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {options.map((option) => {
                  const id = `tutor-subject-${level.id}-${option.id}`
                  return (
                    <div key={option.id} className="flex items-start gap-2">
                      <Checkbox
                        id={id}
                        checked={selectedKeys.has(
                          `${option.id}:${level.id}`
                        )}
                        disabled={disabled}
                        onCheckedChange={(checked) =>
                          togglePair(level.id, option.id, checked === true)
                        }
                      />
                      <FieldLabel
                        htmlFor={id}
                        className="font-normal leading-tight"
                      >
                        {option.name}
                        {!option.isActive ? (
                          <span className="ml-1.5 text-xs text-muted-foreground">
                            (nonaktif)
                          </span>
                        ) : null}
                      </FieldLabel>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
