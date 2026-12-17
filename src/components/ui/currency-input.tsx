import * as React from "react"

import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { formatRupiahNumber, normalizeRupiahDigits } from "@/lib/currency"

type CurrencyInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "value" | "onChange"
> & {
  value?: string
  onValueChange?: (value: string) => void
}

function CurrencyInput({
  value = "",
  onValueChange,
  id,
  disabled,
  readOnly,
  className,
  ...props
}: CurrencyInputProps) {
  const raw = String(value)
  const isNegative = raw.trim().startsWith("-")
  const digits = normalizeRupiahDigits(raw)
  const displayValue = digits
    ? `${isNegative ? "-" : ""}${formatRupiahNumber(digits)}`
    : ""

  return (
    <InputGroup className={className} data-disabled={Boolean(disabled)}>
      <InputGroupAddon>{isNegative ? "-Rp" : "Rp"}</InputGroupAddon>
      <InputGroupInput
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={displayValue}
        disabled={disabled}
        readOnly={readOnly}
        onChange={(event) => {
          if (readOnly) {
            return
          }
          onValueChange?.(normalizeRupiahDigits(event.target.value))
        }}
        {...props}
      />
    </InputGroup>
  )
}

export { CurrencyInput }
