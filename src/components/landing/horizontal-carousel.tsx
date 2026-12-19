import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { cn } from "cn"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PauseIcon,
  PlayIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"

export function HorizontalCarousel<T>({
  items,
  getKey,
  renderItem,
  ariaLabel,
  itemClassName,
  className,
  centerWhenFits = false,
  autoplay = false,
  loop = false,
  autoplayInterval = 4500,
}: {
  items: T[]
  getKey: (item: T, index: number) => string
  renderItem: (item: T, index: number) => ReactNode
  ariaLabel: string
  itemClassName?: string
  className?: string
  centerWhenFits?: boolean
  autoplay?: boolean
  loop?: boolean
  autoplayInterval?: number
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)
  const [isPointerInside, setIsPointerInside] = useState(false)
  const [isFocusWithin, setIsFocusWithin] = useState(false)
  const [isTouching, setIsTouching] = useState(false)
  const [isDocumentHidden, setIsDocumentHidden] = useState(false)
  const [isManuallyPaused, setIsManuallyPaused] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const [autoplayKey, setAutoplayKey] = useState(0)

  const updateControls = useCallback(() => {
    const scroller = scrollerRef.current
    if (!scroller) {
      return
    }
    const maxScrollLeft = scroller.scrollWidth - scroller.clientWidth
    setCanScrollLeft(scroller.scrollLeft > 1)
    setCanScrollRight(maxScrollLeft - scroller.scrollLeft > 1)
  }, [])

  useEffect(() => {
    const scroller = scrollerRef.current
    if (!scroller) {
      return undefined
    }

    const frame = window.requestAnimationFrame(updateControls)
    const observer = new ResizeObserver(updateControls)
    observer.observe(scroller)
    for (const child of Array.from(scroller.children)) {
      observer.observe(child)
    }
    window.addEventListener("resize", updateControls)

    return () => {
      window.cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", updateControls)
    }
  }, [items.length, updateControls])

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const updatePreference = () => setPrefersReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener("change", updatePreference)

    return () => mediaQuery.removeEventListener("change", updatePreference)
  }, [])

  useEffect(() => {
    const updateVisibility = () => setIsDocumentHidden(document.hidden)

    updateVisibility()
    document.addEventListener("visibilitychange", updateVisibility)

    return () => document.removeEventListener("visibilitychange", updateVisibility)
  }, [])

  const scrollByCard = useCallback(
    (direction: -1 | 1, fromAutoplay = false) => {
      const scroller = scrollerRef.current
      if (!scroller) {
        return
      }

      if (!fromAutoplay) {
        setAutoplayKey((key) => key + 1)
      }

      const firstItem = scroller.querySelector<HTMLElement>(
        "[data-carousel-item]"
      )
      const styles = window.getComputedStyle(scroller)
      const gap = Number.parseFloat(styles.columnGap) || 0
      const amount = firstItem
        ? firstItem.offsetWidth + gap
        : scroller.clientWidth * 0.85
      const maxScrollLeft = scroller.scrollWidth - scroller.clientWidth
      const behavior = prefersReducedMotion ? "auto" : "smooth"

      if (loop && direction === 1 && maxScrollLeft - scroller.scrollLeft <= 1) {
        scroller.scrollTo({ left: 0, behavior })
        return
      }

      if (loop && direction === -1 && scroller.scrollLeft <= 1) {
        scroller.scrollTo({ left: maxScrollLeft, behavior })
        return
      }

      scroller.scrollBy({
        left: direction * amount,
        behavior,
      })
    },
    [loop, prefersReducedMotion]
  )

  const hasOverflow = canScrollLeft || canScrollRight
  const shouldAutoplay =
    autoplay &&
    hasOverflow &&
    items.length > 1 &&
    !isManuallyPaused &&
    !isPointerInside &&
    !isFocusWithin &&
    !isTouching &&
    !isDocumentHidden &&
    !prefersReducedMotion

  useEffect(() => {
    if (!shouldAutoplay) {
      return undefined
    }

    const interval = window.setInterval(() => {
      scrollByCard(1, true)
    }, autoplayInterval)

    return () => window.clearInterval(interval)
  }, [autoplayInterval, autoplayKey, scrollByCard, shouldAutoplay])

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={className}
      onPointerEnter={() => setIsPointerInside(true)}
      onPointerLeave={() => setIsPointerInside(false)}
    >
      <div
        ref={scrollerRef}
        tabIndex={hasOverflow ? 0 : -1}
        onScroll={updateControls}
        onFocusCapture={() => setIsFocusWithin(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsFocusWithin(false)
          }
        }}
        onPointerDown={() => setIsTouching(true)}
        onPointerUp={() => setIsTouching(false)}
        onPointerCancel={() => setIsTouching(false)}
        className={cn(
          "-mx-1 flex snap-x snap-mandatory [scrollbar-width:none] gap-4 overflow-x-auto overscroll-x-contain scroll-px-1 px-1 pt-1 pb-3 [-ms-overflow-style:none] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none [&::-webkit-scrollbar]:hidden",
          centerWhenFits && !hasOverflow ? "justify-center" : "justify-start"
        )}
      >
        {items.map((item, index) => (
          <div
            key={getKey(item, index)}
            data-carousel-item
            className={cn("shrink-0 snap-start", itemClassName)}
          >
            {renderItem(item, index)}
          </div>
        ))}
      </div>
      {hasOverflow ? (
        <div className="mt-5 flex items-center justify-end gap-2">
          {autoplay && !prefersReducedMotion ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={
                isManuallyPaused
                  ? "Lanjutkan geser otomatis"
                  : "Jeda geser otomatis"
              }
              aria-pressed={isManuallyPaused}
              onClick={() => setIsManuallyPaused((paused) => !paused)}
            >
              {isManuallyPaused ? <PlayIcon /> : <PauseIcon />}
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Geser ke kiri"
            onClick={() => scrollByCard(-1)}
            disabled={!loop && !canScrollLeft}
          >
            <ArrowLeftIcon />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Geser ke kanan"
            onClick={() => scrollByCard(1)}
            disabled={!loop && !canScrollRight}
          >
            <ArrowRightIcon />
          </Button>
        </div>
      ) : null}
    </div>
  )
}
