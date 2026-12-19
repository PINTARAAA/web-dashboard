import { SectionHeading } from "@/components/landing/section-heading"

export function AboutSection() {
  return (
    <section id="tentang-kami" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <img
          src="/assets/images/logo.png"
          alt="Logo LBB Jelajah Ilmu"
          className="size-20 rounded-2xl bg-white object-contain p-1.5 ring-1 ring-foreground/10"
        />

        <SectionHeading
          className="mt-6"
          align="center"
          eyebrow="Tentang Kami"
          title="Belajar bukan sekadar mengejar nilai, tetapi membangun rasa ingin tahu."
        />

        <div className="mt-6 space-y-4 text-base leading-relaxed text-muted-foreground text-pretty sm:text-lg">
          <p>
            LBB Jelajah Ilmu lahir dari keyakinan bahwa setiap anak memiliki
            cara memahami dunia yang unik. Ketika penjelasan terasa relevan dan
            ruang bertanya terbuka, nilai akademik akan mengikuti secara lebih
            alami.
          </p>
          <p>
            Alih-alih menambah beban hafalan, mentor kami membantu siswa
            memetakan konsep dasar, menyusun strategi latihan, dan menumbuhkan
            kemandirian berpikir.
          </p>
        </div>
      </div>
    </section>
  )
}
