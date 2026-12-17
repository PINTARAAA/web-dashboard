const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
})

export function formatRupiah(value: number | string): string {
  const amount = typeof value === "number" ? value : Number(value || 0)
  return rupiahFormatter.format(Number.isFinite(amount) ? amount : 0)
}

export function formatRupiahNumber(value: number | string): string {
  const amount = typeof value === "number" ? value : Number(value || 0)
  return numberFormatter.format(Number.isFinite(amount) ? amount : 0)
}

export function normalizeRupiahDigits(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (!digits) {
    return ""
  }
  return digits.replace(/^0+(?=\d)/, "")
}
