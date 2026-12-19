export type LandingNavItem = {
  label: string
  href: string
}

export type ServiceIconKey = "tk" | "sd" | "smp" | "sma" | "snbt" | "default"

export type ServiceMeta = {
  title: string
  stage: string
  description: string
  icon: ServiceIconKey
}

export type ServiceContent = ServiceMeta & {
  levelCode: string
}

export type FallbackService = {
  levelCode: string
  levelName: string
  description?: string | null
  thumbnailUrl?: string | null
  pricePerSession: number
  sessionDurationMinutes: number
}

export type AboutValue = {
  icon: "target" | "clock" | "users" | "calendar"
  title: string
  description: string
}

export type FaqItem = {
  question: string
  answer: string
}

export const BRAND = {
  shortName: "Jelajah Ilmu",
  legalName: "LBB Jelajah Ilmu",
  motto: "Teman Terbaik untuk Anak Menjelajah Ilmu",
} as const

export const FALLBACK_CONTACT = {
  address:
    "Jl. Durinan Gg. 2, Kelurahan Bancaran, Kecamatan Bangkalan, Kabupaten Bangkalan, Jawa Timur.",
  instagramLabel: "Instagram",
  instagramUrl: "https://www.instagram.com/lbbjelajahilmu/",
  whatsappLabel: "WhatsApp",
  whatsappUrl: "https://wa.me/6285104045417",
} as const

export const NAV_ITEMS: LandingNavItem[] = [
  { label: "Tentang Kami", href: "#tentang-kami" },
  { label: "Layanan", href: "#layanan" },
  { label: "Tutor", href: "#tutor" },
  { label: "FAQ", href: "#faq" },
]

export const SERVICE_META: Record<string, ServiceMeta> = {
  TK: {
    title: "Les Privat TK",
    stage: "Fondasi usia dini",
    description:
      "Menumbuhkan rasa ingin tahu dan kesiapan belajar melalui pendampingan yang hangat dan menyenangkan.",
    icon: "tk",
  },
  SD: {
    title: "Les Privat SD",
    stage: "Fondasi akademik",
    description:
      "Memperkuat kemampuan membaca, menulis, berhitung, dan kebiasaan belajar yang konsisten.",
    icon: "sd",
  },
  SMP: {
    title: "Les Privat SMP",
    stage: "Pemantapan konsep",
    description:
      "Membantu anak memahami konsep kunci dan membangun strategi belajar untuk jenjang berikutnya.",
    icon: "smp",
  },
  SMA: {
    title: "Les Privat SMA",
    stage: "Persiapan ujian",
    description:
      "Memperdalam materi lintas peminatan dengan pendampingan intensif untuk menghadapi ujian.",
    icon: "sma",
  },
  SNBT: {
    title: "Intensif SNBT",
    stage: "Persiapan PTN",
    description:
      "Strategi dan latihan intensif untuk menghadapi Seleksi Nasional Berdasarkan Tes (SNBT).",
    icon: "snbt",
  },
}

export const FALLBACK_SERVICES: FallbackService[] = [
  {
    levelCode: "TK",
    levelName: "Taman Kanak-kanak",
    pricePerSession: 35000,
    sessionDurationMinutes: 90,
  },
  {
    levelCode: "SD",
    levelName: "Sekolah Dasar",
    pricePerSession: 35000,
    sessionDurationMinutes: 90,
  },
  {
    levelCode: "SMP",
    levelName: "Sekolah Menengah Pertama",
    pricePerSession: 40000,
    sessionDurationMinutes: 90,
  },
  {
    levelCode: "SMA",
    levelName: "Sekolah Menengah Atas",
    pricePerSession: 50000,
    sessionDurationMinutes: 90,
  },
  {
    levelCode: "SNBT",
    levelName: "Intensif SNBT",
    pricePerSession: 60000,
    sessionDurationMinutes: 90,
  },
]

export function resolveServiceMeta(
  levelCode: string,
  levelName: string,
  sessionDurationMinutes: number
): ServiceMeta {
  const meta = SERVICE_META[levelCode.toUpperCase()]
  if (meta) {
    return meta
  }
  return {
    title: levelName,
    stage: "Program belajar",
    description: `Pendampingan belajar ${levelName} dengan durasi ${sessionDurationMinutes} menit per sesi.`,
    icon: "default",
  }
}

export const ABOUT_VALUES: AboutValue[] = [
  {
    icon: "target",
    title: "Tutor yang Tepat",
    description:
      "Pencocokan tutor mempertimbangkan jenjang, mata pelajaran, ketersediaan waktu, dan lokasi siswa.",
  },
  {
    icon: "clock",
    title: "Sesi yang Terarah",
    description:
      "Setiap sesi dirancang sesuai kebutuhan anak dengan materi dan dokumentasi kegiatan yang tercatat.",
  },
  {
    icon: "users",
    title: "Wali Murid Tetap Terlibat",
    description:
      "Verifikasi kehadiran, jadwal, dan tagihan dapat dipantau dalam satu akun yang sama.",
  },
  {
    icon: "calendar",
    title: "Fleksibel dan Transparan",
    description:
      "Ajukan perubahan jadwal atau cuti melalui aplikasi, dengan tarif yang jelas untuk setiap jenjang.",
  },
]

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Bagaimana cara mendaftar les?",
    answer:
      "Buat akun Wali Murid, lengkapi data anak, lalu pilih jadwal dan mata pelajaran yang diinginkan. Setelah pendaftaran dikirim, Admin akan memverifikasi data dan mencocokkan tutor yang sesuai.",
  },
  {
    question: "Jenjang dan program apa saja yang tersedia?",
    answer:
      "Kami melayani les privat untuk jenjang TK, SD, SMP, SMA, serta program Intensif SNBT dengan kurikulum yang dipersonalisasi.",
  },
  {
    question: "Berapa biaya les?",
    answer:
      "Biaya ditentukan berdasarkan jenjang dan tarif yang berlaku di sistem. Kisaran biaya untuk setiap jenjang dapat dilihat pada bagian Layanan Kami.",
  },
  {
    question: "Bagaimana tutor dipilihkan?",
    answer:
      "Tutor dicocokkan berdasarkan jenjang, mata pelajaran, ketersediaan waktu, dan jarak dari rumah siswa. Admin akan mengirimkan tawaran jadwal kepada tutor, dan jadwal menjadi aktif setelah tutor menerima tawaran tersebut.",
  },
  {
    question: "Apakah les dilakukan di rumah?",
    answer:
      "Ya. Les privat dilakukan di rumah siswa sehingga anak belajar di lingkungan yang nyaman. Tutor datang ke rumah sesuai jadwal yang telah disepakati.",
  },
  {
    question: "Bagaimana cara pembayaran?",
    answer:
      "Tagihan diterbitkan setiap bulan berdasarkan sesi yang telah terverifikasi. Pembayaran dapat dilakukan secara tunai melalui Admin atau online melalui payment gateway yang tersedia di aplikasi.",
  },
  {
    question: "Bagaimana jika jadwal berubah atau ingin cuti?",
    answer:
      "Perubahan jadwal, cuti, dan berhenti les dapat diajukan melalui aplikasi. Permohonan akan diproses sesuai kesepakatan bersama tutor atau Admin.",
  },
]
