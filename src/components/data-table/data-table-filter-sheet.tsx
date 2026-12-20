import { useState } from "react"
import { SlidersHorizontalIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { DatePicker } from "@/components/ui/date-picker"
import { MonthPicker } from "@/components/ui/month-picker"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import type {
  DataTableFilterConfig,
  DataTableFilterValues,
} from "@/components/data-table/types"

const ALL_VALUE = "__all__"

export function DataTableFilterSheet({
  configs,
  values,
  onApply,
}: {
  configs: DataTableFilterConfig[]
  values: DataTableFilterValues
  onApply: (values: DataTableFilterValues) => void
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DataTableFilterValues>(values)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const activeCount = configs.filter((config) =>
    config.type === "date-range"
      ? Boolean(values[config.fromId] || values[config.toId])
      : Boolean(values[config.id])
  ).length

  function applyFilters() {
    const nextErrors: Record<string, string> = {}

    for (const config of configs) {
      if (config.type !== "date-range") {
        continue
      }
      const from = draft[config.fromId]
      const to = draft[config.toId]
      if (from && to && from > to) {
        nextErrors[config.id] =
          "Tanggal mulai tidak boleh setelah tanggal akhir."
      }
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      return
    }

    onApply(
      Object.fromEntries(
        Object.entries(draft).filter(([, value]) => value !== "")
      )
    )
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="sm:w-auto sm:gap-1.5 sm:px-2.5"
            aria-label={
              activeCount > 0 ? `Filter, ${activeCount} aktif` : "Filter"
            }
          >
            <SlidersHorizontalIcon data-icon="inline-start" />
            <span className="hidden sm:inline">Filter</span>
            {activeCount > 0 ? (
              <Badge variant="secondary" className="hidden sm:inline-flex">
                {activeCount}
              </Badge>
            ) : null}
          </Button>
        }
        onClick={() => {
          setDraft(values)
          setErrors({})
        }}
      />
      <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Filter</SheetTitle>
          <SheetDescription>
            Pilih kriteria untuk menyaring data yang ditampilkan.
          </SheetDescription>
        </SheetHeader>
        <div className="grid flex-1 auto-rows-min gap-6 overflow-y-auto px-4">
          <FieldGroup>
            {configs.map((config) => {
              if (config.type === "date-range") {
                return (
                  <Field key={config.id}>
                    <FieldLabel>{config.label}</FieldLabel>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor={`filter-${config.fromId}`}
                          className="text-xs text-muted-foreground"
                        >
                          {config.fromLabel ?? "Dari tanggal"}
                        </label>
                        <DatePicker
                          id={`filter-${config.fromId}`}
                          value={draft[config.fromId] ?? ""}
                          clearable
                          onChange={(value) => {
                            setErrors({})
                            setDraft((previous) => ({
                              ...previous,
                              [config.fromId]: value,
                            }))
                          }}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor={`filter-${config.toId}`}
                          className="text-xs text-muted-foreground"
                        >
                          {config.toLabel ?? "Sampai tanggal"}
                        </label>
                        <DatePicker
                          id={`filter-${config.toId}`}
                          value={draft[config.toId] ?? ""}
                          clearable
                          onChange={(value) => {
                            setErrors({})
                            setDraft((previous) => ({
                              ...previous,
                              [config.toId]: value,
                            }))
                          }}
                        />
                      </div>
                    </div>
                    {errors[config.id] ? (
                      <FieldError>{errors[config.id]}</FieldError>
                    ) : null}
                  </Field>
                )
              }

              if (config.type === "month") {
                return (
                  <Field key={config.id}>
                    <FieldLabel htmlFor={`filter-${config.id}`}>
                      {config.label}
                    </FieldLabel>
                    <MonthPicker
                      id={`filter-${config.id}`}
                      value={draft[config.id] ?? ""}
                      clearable
                      onChange={(value) => {
                        setErrors({})
                        setDraft((previous) => ({
                          ...previous,
                          [config.id]: value,
                        }))
                      }}
                    />
                  </Field>
                )
              }

              const allLabel =
                config.allLabel ?? `Semua ${config.label.toLowerCase()}`
              const items = {
                [ALL_VALUE]: allLabel,
                ...Object.fromEntries(
                  config.options.map((option) => [option.value, option.label])
                ),
              }
              const value = draft[config.id] || ALL_VALUE

              return (
                <Field key={config.id}>
                  <FieldLabel htmlFor={`filter-${config.id}`}>
                    {config.label}
                  </FieldLabel>
                  <Select
                    items={items}
                    value={value}
                    onValueChange={(nextValue) => {
                      setDraft((previous) => ({
                        ...previous,
                        [config.id]:
                          nextValue === ALL_VALUE ? "" : String(nextValue),
                      }))
                    }}
                  >
                    <SelectTrigger
                      id={`filter-${config.id}`}
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value={ALL_VALUE}>{allLabel}</SelectItem>
                        {config.options.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              )
            })}
          </FieldGroup>
        </div>
        <SheetFooter>
          <Button onClick={applyFilters}>Terapkan</Button>
          <Button
            variant="outline"
            onClick={() => {
              setDraft({})
              setErrors({})
              onApply({})
              setOpen(false)
            }}
          >
            Reset
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
