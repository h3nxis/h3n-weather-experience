import { useEffect, useRef, useState } from 'react'

const FOCAL_POINT = 0.42

const clamp = (v, min, max) =>
  Math.min(Math.max(v, min), max)

function getStageTargets(rail, items) {
  const count = items.length

  if (!count) return []

  const height = rail.clientHeight

  const maxScroll = Math.max(
    rail.scrollHeight - rail.clientHeight,
    0
  )

  const focal = height * FOCAL_POINT

  if (count === 1) {
    return [0]
  }

  /*
   * Minimum distance between adjacent stage targets.
   * Keeps stage 4 and stage 5 from collapsing onto the
   * same scroll point.
   */
  const minGap = Math.min(
    Math.max(height * 0.12, 90),
    maxScroll / (count - 1)
  )

  /*
   * Natural target: the scroll position where the
   * card's center sits on the focal line.
   */
  const targets = items.map((el) => {
    const center =
      el.offsetTop + el.offsetHeight / 2

    return clamp(
      center - focal,
      0,
      maxScroll
    )
  })

  /*
   * First card owns the top of the rail.
   */
  targets[0] = 0

  /*
   * The last card activates exactly at maxScroll —
   * no artificial spacer is built for it.
   */
  targets[count - 1] = maxScroll

  /*
   * Backward pass: pull earlier targets up if they
   * collide with the next one.
   */
  for (let i = count - 2; i >= 0; i--) {
    targets[i] = Math.min(
      targets[i],
      targets[i + 1] - minGap
    )
  }

  /*
   * Forward pass to guarantee ordering.
   */
  targets[0] = 0

  for (let i = 1; i < count; i++) {
    targets[i] = Math.max(
      targets[i],
      targets[i - 1] + minGap
    )
  }

  /*
   * The last card always ends at real scroll end.
   */
  targets[count - 1] = maxScroll

  return targets.map((target) =>
    clamp(target, 0, maxScroll)
  )
}

export function useScrollStage(count) {
  const railRef = useRef(null)
  const itemRefs = useRef([])

  const [activeIndex, setActiveIndex] =
    useState(0)

  const [progress, setProgress] =
    useState(0)

  useEffect(() => {
    const rail = railRef.current
    if (!rail) return

    let raf = null
    let lastActive = -1

    const measure = () => {
      raf = null

      const items =
        itemRefs.current.filter(Boolean)

      if (!items.length) return

      const maxScroll = Math.max(
        rail.scrollHeight -
          rail.clientHeight,
        1
      )

      const scrollTop = rail.scrollTop

      const targets =
        getStageTargets(rail, items)

      /*
       * Nearest target wins. The transformed visual
       * geometry of a card plays no role anymore.
       */
      let nextActive = 0
      let bestDistance = Infinity

      targets.forEach((target, index) => {
        const distance =
          Math.abs(scrollTop - target)

        if (distance < bestDistance) {
          bestDistance = distance
          nextActive = index
        }
      })

      /*
       * Each card's animation strength derives from
       * the distance between scrollTop and its own
       * target.
       */
      items.forEach((el, index) => {
        const target = targets[index]

        const prevTarget =
          index > 0
            ? targets[index - 1]
            : target

        const nextTarget =
          index < targets.length - 1
            ? targets[index + 1]
            : target

        const range = Math.max(
          100,
          target - prevTarget,
          nextTarget - target
        )

        const distance =
          Math.abs(scrollTop - target)

        const activation = clamp(
          1 - distance / range,
          0,
          1
        )

        el.style.setProperty(
          '--act',
          activation.toFixed(3)
        )

        el.classList.toggle(
          'is-active',
          index === nextActive
        )
      })

      if (nextActive !== lastActive) {
        lastActive = nextActive
        setActiveIndex(nextActive)
      }

      setProgress(
        clamp(
          scrollTop / maxScroll,
          0,
          1
        )
      )
    }

    const schedule = () => {
      if (raf !== null) return

      raf =
        requestAnimationFrame(measure)
    }

    rail.addEventListener(
      'scroll',
      schedule,
      { passive: true }
    )

    window.addEventListener(
      'resize',
      schedule,
      { passive: true }
    )

    const mutationObserver =
      new MutationObserver(schedule)

    mutationObserver.observe(rail, {
      childList: true,
      subtree: true,
    })

    let resizeObserver = null

    if ('ResizeObserver' in window) {
      resizeObserver =
        new ResizeObserver(schedule)

      resizeObserver.observe(rail)

      itemRefs.current.forEach((el) => {
        if (el) resizeObserver.observe(el)
      })
    }

    document.fonts?.ready?.then(schedule)

    schedule()

    return () => {
      if (raf !== null) {
        cancelAnimationFrame(raf)
      }

      mutationObserver.disconnect()
      resizeObserver?.disconnect()

      rail.removeEventListener(
        'scroll',
        schedule
      )

      window.removeEventListener(
        'resize',
        schedule
      )
    }
  }, [count])

  const scrollToStage = (index) => {
    const rail = railRef.current

    if (!rail) return

    const items =
      itemRefs.current.filter(Boolean)

    const targets =
      getStageTargets(rail, items)

    const target = targets[index]

    if (target == null) return

    rail.scrollTo({
      top: target,
      behavior: 'smooth',
    })
  }

  const setItemRef = (index) => (el) => {
    itemRefs.current[index] = el
  }

  return {
    railRef,
    activeIndex,
    progress,
    scrollToStage,
    setItemRef,
  }
}
