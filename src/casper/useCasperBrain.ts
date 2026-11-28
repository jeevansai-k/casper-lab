import type { GestureName } from '@bible-strong/avatar-core'
import type { AvatarHandle } from '@bible-strong/avatar-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type Point = readonly [number, number]

export type Bubble = { id: number; kind: 'speech' | 'zzz'; text: string }

export type SayOptions = {
  /** State while the text is being typed. Default `streaming` (a talking bob). */
  state?: string
  /** Face held while the bubble shows. Default: the state's own face. */
  face?: string
  /** State once the text is typed. Default `idle`. */
  after?: string
  /** Show the three-dot thinking spinner first. Default: only for long texts. */
  think?: boolean
  /** How long the bubble stays once typed, in ms. Default: from the text length. */
  holdMs?: number
}

export type BrainOptions = {
  /** Said shortly after the page loads. */
  greeting?: string
  greetingFace?: string
  /** Said when the visitor comes back to the tab. */
  welcomeBack?: string
  /** Ten times shorter idle timers, to check the sleep chain quickly. */
  fast?: boolean
}

export type CasperApi = {
  say: (text: string, options?: SayOptions) => void
  hush: () => void
  /** Play a state for a while, then go back to idle. `Infinity` keeps it. */
  react: (state: string, ms?: number, face?: string | null) => void
  poke: (gesture: GestureName, turns?: number) => void
  lookAt: (point: Point | null) => void
  lookAtElement: (element: Element | null) => void
  /** Hold a state from outside (the Lab's panels). `null` gives control back to the brain. */
  holdState: (state: string | null) => void
  /** Hold a face from outside. `null` lets states and speech decide. */
  holdFace: (face: string | null) => void
}

export type CasperView = {
  state: string
  face: string | undefined
  lookAt: Point | null
  bubble: Bubble | null
  /** What the engine last said it plays. */
  reported: string | null
  heldState: string | null
  heldFace: string | null
}

export type CasperBindings = {
  avatarRef: React.RefObject<AvatarHandle | null>
  anchorRef: React.RefObject<HTMLElement | null>
  onStateChange: (state: string | null) => void
  typed: (id: number) => void
  tap: () => void
  hover: (on: boolean) => void
  dragStart: () => void
  dragEnd: () => void
}

const SLEEPY = new Set(['bored', 'drowsy', 'sleeping'])
const TAP_GESTURES: GestureName[] = ['bounce', 'nod', 'spin']
const IDLE_STEPS_MS = { bored: 25_000, drowsy: 25_000, sleeping: 30_000 }
const LOOK_LIMIT = 0.55

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export function useCasperBrain(options: BrainOptions = {}) {
  const { greeting, greetingFace = 'wink', welcomeBack = 'Oh! Welcome back.', fast = false } = options
  const scale = fast ? 0.1 : 1

  const [autoState, setAutoStateValue] = useState('waking')
  const [autoFace, setAutoFace] = useState<string | null>(null)
  const [heldState, setHeldStateValue] = useState<string | null>(null)
  const [heldFace, setHeldFace] = useState<string | null>(null)
  const [bubble, setBubble] = useState<Bubble | null>(null)
  const [look, setLook] = useState<Point | null>(null)
  const [reported, setReported] = useState<string | null>(null)

  const avatarRef = useRef<AvatarHandle | null>(null)
  const anchorRef = useRef<HTMLElement | null>(null)
  const stateRef = useRef('waking')
  const heldRef = useRef<string | null>(null)
  const timers = useRef(new Map<string, number>())
  const speaking = useRef<{ id: number; text: string; options: SayOptions } | null>(null)
  const bubbleId = useRef(0)
  const clicks = useRef<number[]>([])
  const gestureTurn = useRef(0)
  const hovering = useRef(false)
  const lastActivity = useRef(0)

  const setAuto = useCallback((state: string) => {
    stateRef.current = state
    setAutoStateValue(state)
  }, [])

  const later = useCallback((name: string, ms: number, run: () => void) => {
    const map = timers.current
    window.clearTimeout(map.get(name))
    map.set(
      name,
      window.setTimeout(() => {
        map.delete(name)
        run()
      }, ms)
    )
  }, [])

  const clear = useCallback((...names: string[]) => {
    for (const name of names) {
      window.clearTimeout(timers.current.get(name))
      timers.current.delete(name)
    }
  }, [])

  const machine = useMemo(() => {
    const poke = (gesture: GestureName, turns?: number) => avatarRef.current?.poke(gesture, turns)

    /** Where Casper rests: curious while the pointer is on it, idle otherwise. */
    const settle = () => {
      setAuto(hovering.current ? 'curious' : 'idle')
      setAutoFace(null)
    }

    const react = (state: string, ms = 2000, face: string | null = null) => {
      clear('reaction')
      setAuto(state)
      setAutoFace(face)
      if (Number.isFinite(ms)) later('reaction', ms, settle)
    }

    const say = (text: string, sayOptions: SayOptions = {}) => {
      clear('speechStart', 'speechHide', 'reaction')
      const id = ++bubbleId.current
      speaking.current = { id, text, options: sayOptions }
      const begin = () => {
        if (speaking.current?.id !== id) return
        setAuto(sayOptions.state ?? 'streaming')
        setAutoFace(sayOptions.face ?? null)
        setBubble({ id, kind: 'speech', text })
      }
      const think = (sayOptions.think ?? text.length > 90) && !prefersReducedMotion()
      if (think) {
        setBubble(null)
        setAutoFace(null)
        setAuto('thinking')
        later('speechStart', 900, begin)
      } else begin()
    }

    const typed = (id: number) => {
      const current = speaking.current
      if (!current || current.id !== id) return
      const after = current.options.after ?? 'idle'
      setAuto(after === 'idle' && hovering.current ? 'curious' : after)
      const words = current.text.trim().split(/\s+/).length
      const hold = current.options.holdMs ?? clamp(2200 + words * 280, 2800, 12_000)
      later('speechHide', hold, () => {
        if (speaking.current?.id !== id) return
        speaking.current = null
        setBubble(null)
        settle()
      })
    }

    const hush = () => {
      clear('speechStart', 'speechHide')
      if (speaking.current) {
        speaking.current = null
        if (['streaming', 'thinking'].includes(stateRef.current)) settle()
        else setAutoFace(null)
      }
      setBubble(null)
    }

    const canDoze = () =>
      !speaking.current &&
      !hovering.current &&
      (stateRef.current === 'idle' || SLEEPY.has(stateRef.current))

    // Bored → drowsy → asleep. If Casper is busy (talking, reacting, hovered) when a step comes,
    // the idle clock starts over, so it only dozes off after a real quiet spell.
    const armIdle = () => {
      clear('bored', 'drowsy', 'sleeping')
      later('bored', IDLE_STEPS_MS.bored * scale, () => {
        if (!canDoze()) return armIdle()
        setAuto('bored')
        later('drowsy', IDLE_STEPS_MS.drowsy * scale, () => {
          if (!canDoze()) return armIdle()
          setAuto('drowsy')
          later('sleeping', IDLE_STEPS_MS.sleeping * scale, () => {
            if (!canDoze()) return armIdle()
            setAuto('sleeping')
            setAutoFace(null)
            setBubble({ id: ++bubbleId.current, kind: 'zzz', text: 'z z z' })
          })
        })
      })
    }

    /** The visitor did something: wake up if dozing, and restart the idle clock. */
    const activity = () => {
      if (SLEEPY.has(stateRef.current)) {
        const wasAsleep = stateRef.current === 'sleeping'
        setBubble(current => (current?.kind === 'zzz' ? null : current))
        if (wasAsleep) setAuto('waking')
        else settle()
      }
      const now = performance.now()
      if (now - lastActivity.current < 800) return
      lastActivity.current = now
      armIdle()
    }

    const lookAtElement = (element: Element | null) => {
      const anchor = anchorRef.current
      if (!element || !anchor) {
        setLook(null)
        return
      }
      const from = anchor.getBoundingClientRect()
      const to = element.getBoundingClientRect()
      const dx = to.left + to.width / 2 - (from.left + from.width / 2)
      const dy = to.top + to.height / 2 - (from.top + from.height / 2)
      // Turn toward it, but not so far that the face leaves the visitor.
      setLook([
        clamp(dx / window.innerWidth, -LOOK_LIMIT, LOOK_LIMIT),
        clamp(-dy / window.innerHeight, -LOOK_LIMIT, LOOK_LIMIT),
      ])
    }

    const tap = () => {
      activity()
      const now = performance.now()
      const recent = clicks.current.filter(time => now - time < 3000)
      recent.push(now)
      clicks.current = recent
      const count = recent.length
      const nextGesture = () => TAP_GESTURES[gestureTurn.current++ % TAP_GESTURES.length]

      if (count >= 9) {
        clicks.current = []
        poke('spin', 2)
        say('Whoa… I’m seeing stars. Maybe try scrolling instead?', {
          state: 'confused',
          face: 'dizzy',
          after: 'confused',
          think: false,
        })
        return
      }
      if (count === 5) {
        poke('bounce')
        say('Hey! That tickles.', { state: 'angry', after: 'laughing', think: false })
        return
      }
      if (count > 5) {
        poke(nextGesture())
        return
      }
      if (count >= 2 && now - recent[count - 2] < 320) {
        poke('spin')
        react('celebrate', 2600, 'star')
        return
      }
      poke(nextGesture())
      if (!speaking.current) react('happy', 1500)
    }

    const hover = (on: boolean) => {
      hovering.current = on
      if (on) {
        activity()
        if (stateRef.current === 'idle' && !speaking.current) react('curious', Infinity)
      } else if (stateRef.current === 'curious') {
        clear('reaction')
        settle()
      }
    }

    const dragStart = () => {
      activity()
      clear('reaction')
      setAuto('dragging')
      setAutoFace(null)
    }

    const dragEnd = () => {
      poke('bounce')
      react('happy', 1600)
    }

    const holdState = (state: string | null) => {
      heldRef.current = state
      setHeldStateValue(state)
    }

    const onStateChange = (state: string | null) => {
      if (!state) return
      setReported(state)
      if (heldRef.current !== null) {
        if (heldRef.current !== state) holdState(state)
      } else if (stateRef.current !== state) setAuto(state)
    }

    return {
      api: {
        say,
        hush,
        react,
        poke,
        lookAt: (point: Point | null) => setLook(point),
        lookAtElement,
        holdState,
        holdFace: (face: string | null) => setHeldFace(face),
      } satisfies CasperApi,
      activity,
      armIdle,
      typed,
      tap,
      hover,
      dragStart,
      dragEnd,
      onStateChange,
    }
  }, [clear, later, scale, setAuto])

  // Greeting, idle clock, and everything the page does that Casper notices.
  useEffect(() => {
    const { api, activity, armIdle } = machine
    const timerMap = timers.current
    armIdle()
    if (greeting) later('greet', 1500, () => api.say(greeting, { face: greetingFace, think: false }))

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') api.hush()
      activity()
    }

    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = performance.now()
        return
      }
      const away = hiddenAt ? performance.now() - hiddenAt : 0
      hiddenAt = 0
      activity()
      if (away > 4000 * scale) api.say(welcomeBack, { state: 'waking', face: greetingFace, think: false })
    }

    let lastY = window.scrollY
    let lastT = performance.now()
    let lastExcited = 0
    const onScroll = () => {
      activity()
      const now = performance.now()
      const speed = Math.abs(window.scrollY - lastY) / Math.max(1, now - lastT)
      lastY = window.scrollY
      lastT = now
      if (speed > 3 && now - lastExcited > 10_000 && stateRef.current === 'idle' && !speaking.current) {
        lastExcited = now
        api.react('excited', 1400)
      }
    }

    // The guide: any element with data-casper="…" is explained when hovered or focused.
    let guided: HTMLElement | null = null
    const lastSaid = new WeakMap<Element, number>()
    const guideFrom = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return null
      if (anchorRef.current?.contains(target)) return guided
      return target.closest<HTMLElement>('[data-casper]')
    }
    const onGuide = (event: Event) => {
      const element = guideFrom(event.target)
      if (element === guided) return
      guided = element
      clear('guideEnter')
      if (!element) {
        later('guideLeave', 700, () => api.lookAt(null))
        return
      }
      clear('guideLeave')
      later('guideEnter', 260, () => {
        api.lookAtElement(element)
        const text = element.dataset.casper
        const now = performance.now()
        if (!text || now - (lastSaid.get(element) ?? -Infinity) < 6000) return
        lastSaid.set(element, now)
        api.say(text, {
          state: element.dataset.casperState,
          face: element.dataset.casperFace,
          after: element.dataset.casperAfter,
        })
      })
    }

    window.addEventListener('pointermove', activity, { passive: true })
    window.addEventListener('pointerdown', activity, { passive: true })
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    document.addEventListener('pointerover', onGuide)
    document.addEventListener('focusin', onGuide)
    return () => {
      window.removeEventListener('pointermove', activity)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', onVisibility)
      document.removeEventListener('pointerover', onGuide)
      document.removeEventListener('focusin', onGuide)
      timerMap.forEach(id => window.clearTimeout(id))
      timerMap.clear()
    }
  }, [machine, greeting, greetingFace, welcomeBack, later, clear, scale])

  const view: CasperView = {
    state: heldState ?? autoState,
    face: heldFace ?? autoFace ?? undefined,
    lookAt: look,
    bubble,
    reported,
    heldState,
    heldFace,
  }

  const bindings: CasperBindings = {
    avatarRef,
    anchorRef,
    onStateChange: machine.onStateChange,
    typed: machine.typed,
    tap: machine.tap,
    hover: machine.hover,
    dragStart: machine.dragStart,
    dragEnd: machine.dragEnd,
  }

  return { api: machine.api, view, bindings }
}
