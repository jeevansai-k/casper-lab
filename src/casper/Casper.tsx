import { createAvatar } from '@bible-strong/avatar-react'
import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import casperCharacter from './casper.avatar.json'
import { useCasperInternals } from './context'
import { casperLibrary } from './faces'
import { SpeechBubble, type BubblePlacement } from './SpeechBubble'

/** The bare avatar: Cloudee's shape in #4ab5b5. Use it for thumbnails; use <Casper /> on pages. */
export const CasperAvatar = createAvatar(casperCharacter)

type Offset = { x: number; y: number }

type CasperProps = {
  /** `floating`: fixed in the corner and draggable (the portfolio). `docked`: sits in its parent. */
  mode?: 'floating' | 'docked'
  size?: number
  followPointer?: boolean
  muted?: boolean
}

const EDGE = 8

export function Casper({ mode = 'floating', size, followPointer = true, muted = false }: CasperProps) {
  const { view, bindings, api } = useCasperInternals()
  const floating = mode === 'floating'
  const pixels = size ?? (floating ? 112 : 260)

  const wrapper = useRef<HTMLDivElement>(null)
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const [placement, setPlacement] = useState<BubblePlacement>({ x: 'end', y: 'above' })
  const drag = useRef<{ id: number; x: number; y: number; from: Offset; box: DOMRect; moved: boolean } | null>(
    null
  )
  const swallowClick = useRef(false)

  const place = useCallback(() => {
    const box = wrapper.current?.getBoundingClientRect()
    if (!box) return
    if (!floating) return setPlacement({ x: 'center', y: 'above' })
    const middle = box.left + box.width / 2
    setPlacement({
      x: middle < window.innerWidth / 2 ? 'start' : 'end',
      y: box.top < 200 ? 'below' : 'above',
    })
  }, [floating])

  // Keep the floating Casper on screen when the window changes size.
  useEffect(() => {
    if (!floating) {
      setOffset({ x: 0, y: 0 })
      place()
      return
    }
    const fit = () => {
      const box = wrapper.current?.getBoundingClientRect()
      if (!box) return
      setOffset(current => {
        const homeLeft = box.left - current.x
        const homeTop = box.top - current.y
        return {
          x: Math.min(0, Math.max(EDGE - homeLeft, current.x)),
          y: Math.min(0, Math.max(EDGE - homeTop, current.y)),
        }
      })
      place()
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [floating, place])

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (!floating || event.button !== 0) return
    const box = wrapper.current?.getBoundingClientRect()
    if (!box) return
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, from: offset, box, moved: false }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // A pointer the browser no longer tracks: the drag still works while it stays on Casper.
    }
  }

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const dx = event.clientX - current.x
    const dy = event.clientY - current.y
    if (!current.moved) {
      if (Math.hypot(dx, dy) < 6) return
      current.moved = true
      bindings.dragStart()
    }
    const { box, from } = current
    const minX = EDGE - box.left
    const maxX = window.innerWidth - EDGE - box.right
    const minY = EDGE - box.top
    const maxY = window.innerHeight - EDGE - box.bottom
    setOffset({
      x: from.x + Math.min(maxX, Math.max(minX, dx)),
      y: from.y + Math.min(maxY, Math.max(minY, dy)),
    })
  }

  const onPointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    drag.current = null
    if (current.moved) {
      swallowClick.current = true
      bindings.dragEnd()
      requestAnimationFrame(place)
    }
  }

  const setAnchor = (element: HTMLButtonElement | null) => {
    bindings.anchorRef.current = element
  }

  const speech = view.bubble?.kind === 'speech' ? view.bubble.text : ''

  return (
    <div
      ref={wrapper}
      className={`casper casper--${mode}`}
      style={floating ? { transform: `translate(${offset.x}px, ${offset.y}px)` } : undefined}
    >
      <SpeechBubble
        bubble={view.bubble}
        placement={placement}
        onTyped={bindings.typed}
        onDismiss={api.hush}
      />
      <button
        ref={setAnchor}
        type="button"
        className="casper__body"
        aria-label="Casper, your guide. Press to play."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={() => bindings.hover(true)}
        onPointerLeave={() => bindings.hover(false)}
        onFocus={() => bindings.hover(true)}
        onBlur={() => bindings.hover(false)}
        onClick={() => {
          if (swallowClick.current) {
            swallowClick.current = false
            return
          }
          bindings.tap()
        }}
      >
        <CasperAvatar
          ref={bindings.avatarRef}
          library={casperLibrary}
          state={view.state}
          face={view.face}
          lookAt={view.lookAt}
          followPointer={followPointer}
          muted={muted}
          size={pixels}
          ariaLabel="Casper"
          onStateChange={bindings.onStateChange}
        />
      </button>
      <span className="casper__shadow" aria-hidden="true" />
      <span className="sr-only" aria-live="polite">
        {speech}
      </span>
    </div>
  )
}
