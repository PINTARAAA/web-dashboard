import { useRef, useState } from "react"
import { Popover } from "@base-ui/react/popover"
import { CheckIcon, PlusIcon, SearchIcon, XIcon } from "lucide-react"

type ScheduleSubject = {
  id: string
  name: string
}

export function SubjectPickerPopover({
  subjects,
  selectedIds,
  disabled,
  slotIndex,
  onChange,
}: {
  subjects: ScheduleSubject[]
  selectedIds: string[]
  disabled: boolean
  slotIndex: number
  onChange: (subjectIds: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const searchRef = useRef<HTMLInputElement>(null)

  const normalizedQuery = query.trim().toLowerCase()
  const filteredSubjects = normalizedQuery
    ? subjects.filter((subject) =>
        subject.name.toLowerCase().includes(normalizedQuery)
      )
    : subjects

  function toggleSubject(subjectId: string) {
    onChange(
      selectedIds.includes(subjectId)
        ? selectedIds.filter((id) => id !== subjectId)
        : [...selectedIds, subjectId]
    )
  }

  return (
    <Popover.Root
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen)
        if (nextOpen) {
          setQuery("")
        }
      }}
    >
      <Popover.Trigger
        type="button"
        disabled={disabled}
        className="inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-border px-2.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:border-foreground/30 hover:bg-background hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-popup-open:border-foreground/30 data-popup-open:bg-background data-popup-open:text-foreground [&_svg]:pointer-events-none [&_svg]:size-3.5 [&_svg]:shrink-0"
      >
        <PlusIcon />
        Tambah
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          side="bottom"
          align="start"
          sideOffset={6}
          className="z-50"
        >
          <Popover.Popup
            initialFocus={searchRef}
            aria-label={`Pilih mata pelajaran slot ${slotIndex + 1}`}
            className="w-[360px] max-w-[calc(100vw-24px)] overflow-hidden rounded-lg border bg-popover text-sm text-popover-foreground shadow-xl outline-none sm:w-[460px] data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"
          >
            <div className="flex items-center gap-2 border-b px-3 py-2.5">
              <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                placeholder="Cari mata pelajaran..."
                autoComplete="off"
                className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
                onChange={(event) => setQuery(event.target.value)}
              />
              {query ? (
                <button
                  type="button"
                  className="rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Hapus pencarian"
                  onClick={() => {
                    setQuery("")
                    searchRef.current?.focus()
                  }}
                >
                  <XIcon className="size-3.5" />
                </button>
              ) : null}
            </div>

            <div className="grid max-h-[270px] grid-cols-1 gap-0.5 overflow-y-auto p-2 sm:grid-cols-2 [&::-webkit-scrollbar]:w-[5px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border">
              {filteredSubjects.length === 0 ? (
                <div className="col-span-full py-6 text-center text-[13px] text-muted-foreground">
                  Tidak ada mata pelajaran yang cocok.
                </div>
              ) : (
                filteredSubjects.map((subject) => {
                  const selected = selectedIds.includes(subject.id)
                  return (
                    <button
                      key={subject.id}
                      type="button"
                      className={
                        selected
                          ? "flex w-full items-center justify-between gap-2 rounded-md bg-primary/10 px-2.5 py-2 text-left text-[13px] font-medium text-primary transition-colors"
                          : "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-foreground transition-colors hover:bg-muted"
                      }
                      aria-pressed={selected}
                      onClick={() => toggleSubject(subject.id)}
                    >
                      <span className="truncate">{subject.name}</span>
                      {selected ? (
                        <CheckIcon className="size-3.5 shrink-0" />
                      ) : null}
                    </button>
                  )
                })
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
