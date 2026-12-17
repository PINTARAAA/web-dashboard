import { useState } from "react"
import { SlidersHorizontalIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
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
  const activeCount = Object.values(values).filter(Boolean).length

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
        onClick={() => setDraft(values)}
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
          <Button
            onClick={() => {
              onApply(
                Object.fromEntries(
                  Object.entries(draft).filter(([, value]) => value !== "")
                )
              )
              setOpen(false)
            }}
          >
            Terapkan
          </Button>
          <Button
            variant="outline"
            onClick={() => {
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
