import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion, type Bubble } from './useCasperBrain'

export type BubblePlacement = { x: 'start' | 'center' | 'end'; y: 'above' | 'below' }

type Props = {
  bubble: Bubble | null
  placement: BubblePlacement
  onTyped: (id: number) => void
  onDismiss: () => void
}

const delayAfter = (character: string) =>
  /[.!?…]/.test(character) ? 240 : /[,;:—]/.test(character) ? 120 : 22

/** Casper's speech: typed out letter by letter. Click to finish typing, click again to close. */
export function SpeechBubble({ bubble, placement, onTyped, onDismiss }: Props) {
  const [count, setCount] = useState(0)
  const timer = useRef(0)
  const id = bubble?.kind === 'speech' ? bubble.id : null
  const text = bubble?.kind === 'speech' ? bubble.text : ''

  useEffect(() => {
    if (id === null) return
    if (prefersReducedMotion()) {
      setCount(text.length)
      onTyped(id)
      return
    }
    let shown = 0
    setCount(0)
    const step = () => {
      shown += 1
      setCount(shown)
      if (shown >= text.length) onTyped(id)
      else timer.current = window.setTimeout(step, delayAfter(text[shown - 1]))
    }
    timer.current = window.setTimeout(step, 140)
    return () => window.clearTimeout(timer.current)
  }, [id, text, onTyped])

  if (!bubble) return null
  const classes = `bubble bubble--${placement.y} bubble--${placement.x}`

  if (bubble.kind === 'zzz') {
    return (
      <div className={`${classes} bubble--zzz`} aria-hidden="true">
        <span>z</span>
        <span>z</span>
        <span>z</span>
      </div>
    )
  }

  const typing = count < text.length
  const onClick = () => {
    if (!typing) return onDismiss()
    window.clearTimeout(timer.current)
    setCount(text.length)
    onTyped(bubble.id)
  }

  return (
    <div key={bubble.id} className={classes} onClick={onClick}>
      <p className="bubble__text" aria-hidden="true">
        {text.slice(0, count)}
        <span className="bubble__ghost">{text.slice(count)}</span>
      </p>
      <button
        type="button"
        className="bubble__close"
        aria-label="Close message"
        onClick={event => {
          event.stopPropagation()
          onDismiss()
        }}
      >
        ×
      </button>
    </div>
  )
}
