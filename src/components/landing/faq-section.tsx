import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { SectionHeading } from "@/components/landing/section-heading"
import { FAQ_ITEMS } from "@/lib/landing-content"

export function FaqSection() {
  return (
    <section
      id="faq"
      className="scroll-mt-20 border-y border-border bg-muted/30 py-20 md:py-28"
    >
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          align="center"
          eyebrow="FAQ"
          title="Pertanyaan yang Sering Diajukan"
          description="Belum menemukan jawaban yang Anda cari? Tim kami siap membantu melalui WhatsApp."
        />

        <div className="mt-10 rounded-2xl bg-card px-5 ring-1 ring-foreground/10 sm:px-6">
          <Accordion defaultValue={["faq-0"]}>
            {FAQ_ITEMS.map((item, index) => (
              <AccordionItem key={item.question} value={`faq-${index}`}>
                <AccordionHeader>
                  <AccordionTrigger>{item.question}</AccordionTrigger>
                </AccordionHeader>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  )
}
