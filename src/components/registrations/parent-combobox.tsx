import { useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Loader2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox"
import { FieldError } from "@/components/ui/field"
import type { PublicUser } from "@/lib/api"
import { getErrorMessage } from "@/lib/http"
import { usersQuery } from "@/lib/users"

const MIN_SEARCH_LENGTH = 2
const SEARCH_DEBOUNCE_MS = 300
const SEARCH_RESULT_LIMIT = 20

function formatParentLabel(parent: PublicUser) {
  const contact = parent.email ?? parent.phone
  return contact ? `${parent.name} (${contact})` : parent.name
}

function formatParentContact(parent: PublicUser) {
  return [parent.email, parent.phone].filter(Boolean).join(" · ")
}

export function ParentCombobox({
  id,
  value,
  onValueChange,
  onSearchInput,
  disabled = false,
  invalid = false,
}: {
  id?: string
  value: PublicUser | null
  onValueChange: (parent: PublicUser | null) => void
  onSearchInput?: () => void
  disabled?: boolean
  invalid?: boolean
}) {
  const [inputValue, setInputValue] = useState(() =>
    value ? formatParentLabel(value) : ""
  )
  const [debouncedValue, setDebouncedValue] = useState("")

  const trimmedInput = inputValue.trim()
  const selectedLabel = value ? formatParentLabel(value) : ""
  const showingSelected = Boolean(value) && inputValue === selectedLabel

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedValue(trimmedInput),
      SEARCH_DEBOUNCE_MS
    )
    return () => window.clearTimeout(timeout)
  }, [trimmedInput])

  const debouncing = trimmedInput !== debouncedValue
  const searchTerm =
    !showingSelected && debouncedValue.length >= MIN_SEARCH_LENGTH
      ? debouncedValue
      : ""

  const parentsQuery = useQuery({
    ...usersQuery({
      page: 1,
      limit: SEARCH_RESULT_LIMIT,
      search: searchTerm || undefined,
      role: "PARENT",
      status: "ACTIVE",
      sortBy: "name",
      sortOrder: "asc",
    }),
    enabled: !disabled && searchTerm.length > 0,
  })

  const hasEnoughCharacters = trimmedInput.length >= MIN_SEARCH_LENGTH
  const showHint = !showingSelected && !hasEnoughCharacters
  const showLoading =
    !showingSelected &&
    hasEnoughCharacters &&
    (debouncing || (searchTerm.length > 0 && parentsQuery.isFetching))
  const showError =
    !showingSelected &&
    hasEnoughCharacters &&
    !debouncing &&
    searchTerm.length > 0 &&
    parentsQuery.isError &&
    !parentsQuery.isFetching

  const results: PublicUser[] =
    showingSelected && value
      ? [value]
      : searchTerm.length > 0 && !debouncing
        ? (parentsQuery.data?.data ?? [])
        : []

  let emptyMessage = "Tidak ada wali murid aktif yang cocok."
  if (showHint) {
    emptyMessage = "Ketik minimal 2 karakter untuk mencari wali murid."
  } else if (showLoading) {
    emptyMessage = "Mencari wali murid..."
  } else if (showError) {
    emptyMessage = "Gagal memuat data wali murid."
  }

  return (
    <div className="flex flex-col gap-2">
      <Combobox
        items={results}
        filter={null}
        value={value}
        onValueChange={(nextValue) => onValueChange(nextValue ?? null)}
        inputValue={inputValue}
        onInputValueChange={(nextInputValue, details) => {
          setInputValue(nextInputValue)
          if (
            details.reason === "input-change" ||
            details.reason === "input-clear"
          ) {
            if (value) {
              onValueChange(null)
            }
            onSearchInput?.()
          }
        }}
        itemToStringLabel={formatParentLabel}
        itemToStringValue={(parent) => parent.id}
        isItemEqualToValue={(item, selected) => item.id === selected.id}
        disabled={disabled}
      >
        <ComboboxInput
          id={id}
          className="w-full"
          placeholder="Cari nama, email, atau nomor HP wali murid"
          showClear
          disabled={disabled}
          aria-invalid={invalid}
          autoComplete="off"
        />
        <ComboboxContent>
          <ComboboxEmpty>
            <span className="flex flex-col items-center gap-1 px-3">
              {showLoading ? (
                <span className="flex items-center gap-1.5">
                  <Loader2Icon className="size-3.5 animate-spin" />
                  {emptyMessage}
                </span>
              ) : (
                <span>{emptyMessage}</span>
              )}
              {showError ? (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0"
                  onClick={() => void parentsQuery.refetch()}
                >
                  Coba lagi
                </Button>
              ) : null}
            </span>
          </ComboboxEmpty>
          <ComboboxList>
            {results.map((parent) => {
              const contact = formatParentContact(parent)
              return (
                <ComboboxItem
                  key={parent.id}
                  value={parent}
                  className="items-start py-2"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{parent.name}</span>
                    {contact ? (
                      <span className="truncate text-xs text-muted-foreground">
                        {contact}
                      </span>
                    ) : null}
                  </span>
                </ComboboxItem>
              )
            })}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {showError ? (
        <FieldError>{getErrorMessage(parentsQuery.error)}</FieldError>
      ) : null}
    </div>
  )
}
