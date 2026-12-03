'use client'

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  activeLetters,
  type LoadedEntry,
  mouthTimeMs,
  namespaceSvg,
  svgTimeSec,
} from '@/lib/sounds'

/**
 * Plays one entry at a time through a single audio element. The audio
 * element is the only clock: on every animation frame the mouth and the
 * letter highlights are set from audio.currentTime (less the entry's sync
 * offset). Nothing runs on its own timer, so nothing can drift.
 */

type Listener = (entry: LoadedEntry, mouthMs: number | null) => void

export type Speaker = {
  /** Resolves false when the browser blocks the sound (no tap yet). */
  play: (entry: LoadedEntry) => Promise<boolean>
  stop: () => void
  playing: LoadedEntry | null
  /** Called each frame while an entry plays, then once with null. */
  subscribe: (listener: Listener) => () => void
}

export function useSpeaker(): Speaker {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const frameRef = useRef(0)
  const currentRef = useRef<LoadedEntry | null>(null)
  const listeners = useRef(new Set<Listener>())
  const [playing, setPlaying] = useState<LoadedEntry | null>(null)

  const emit = useCallback((entry: LoadedEntry, ms: number | null) => {
    for (const listener of listeners.current) listener(entry, ms)
  }, [])

  const finish = useCallback(() => {
    cancelAnimationFrame(frameRef.current)
    const entry = currentRef.current
    currentRef.current = null
    setPlaying(null)
    if (entry) emit(entry, null)
  }, [emit])

  const stop = useCallback(() => {
    const audio = audioRef.current
    if (audio && !audio.paused) audio.pause()
    finish()
  }, [finish])

  const play = useCallback(
    async (entry: LoadedEntry) => {
      stop()
      // Made on the first tap, so iPad Safari lets later plays start too.
      const audio = (audioRef.current ??= new Audio())
      audio.preload = 'auto'
      currentRef.current = entry
      setPlaying(entry)
      const tick = () => {
        if (currentRef.current !== entry) return
        emit(entry, mouthTimeMs(audio.currentTime, entry.syncOffsetMs))
        frameRef.current = requestAnimationFrame(tick)
      }
      const done = () => {
        if (currentRef.current === entry) finish()
      }
      audio.onended = done
      audio.onerror = done
      if (!audio.src.endsWith(entry.audioUrl)) audio.src = entry.audioUrl
      audio.currentTime = 0
      try {
        await audio.play()
        if (currentRef.current !== entry) return true
        cancelAnimationFrame(frameRef.current)
        frameRef.current = requestAnimationFrame(tick)
        return true
      } catch {
        if (currentRef.current === entry) finish()
        return false
      }
    },
    [emit, finish, stop],
  )

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current)
      audioRef.current?.pause()
    },
    [],
  )

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener)
    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  return useMemo(
    () => ({ play, stop, playing, subscribe }),
    [play, stop, playing, subscribe],
  )
}

/**
 * Azure's animated mouth. While its entry (or another entry with a mouth)
 * plays, it follows the audio clock. At rest it holds the pose at `restMs`:
 * the still picture of how the mouth makes the sound.
 */
export function Mouth({
  entry,
  restMs,
  speaker,
  className = '',
}: {
  entry: LoadedEntry | null
  restMs: number
  speaker: Speaker
  className?: string
}) {
  const shown = speaker.playing?.svg ? speaker.playing : entry
  const html = useMemo(
    () => (shown?.svg ? namespaceSvg(shown.svg) : null),
    [shown],
  )
  const box = useRef<HTMLDivElement>(null)

  const seek = useCallback((target: LoadedEntry, ms: number) => {
    const svg = box.current?.querySelector('svg')
    if (!svg || target.svgTimeOffsetSec === null) return
    // The SVG's own clock never runs: it is only ever set from the audio.
    svg.pauseAnimations()
    svg.setCurrentTime(svgTimeSec(ms, target.svgTimeOffsetSec))
  }, [])

  // Right after new markup goes in, before it is painted.
  useLayoutEffect(() => {
    if (!shown) return
    seek(shown, speaker.playing === shown ? 0 : restMs)
  }, [html, shown, restMs, seek, speaker.playing])

  useEffect(
    () =>
      speaker.subscribe((playingEntry, ms) => {
        if (ms !== null) seek(playingEntry, ms)
        else if (entry) seek(entry, restMs)
      }),
    [speaker, seek, entry, restMs],
  )

  if (!html)
    return (
      <div
        className={`flex items-center justify-center rounded-3xl bg-gray-100 text-base text-muted ${className}`}
        data-test="mouth"
      >
        No mouth picture
      </div>
    )
  return (
    <div
      ref={box}
      className={`overflow-hidden rounded-3xl bg-white ${className}`}
      data-test="mouth"
      data-playing={speaker.playing ? 'true' : 'false'}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

/**
 * A word or letter as one span per letter. The letter that has the lesson's
 * sound is colored; each letter lights up while it is spoken.
 */
export function SpokenText({
  entry,
  text,
  target,
  speaker,
  className = '',
  style,
  sameLetter = false,
}: {
  entry: LoadedEntry | null
  text: string
  /** The index of the colored letter, or -1 for none. */
  target: number
  speaker: Speaker
  className?: string
  style?: React.CSSProperties
  /** Every character is the same letter (such as "Mm"): all light up together. */
  sameLetter?: boolean
}) {
  const [active, setActive] = useState<number[]>([])
  useEffect(
    () =>
      speaker.subscribe((playingEntry, ms) => {
        const next =
          ms === null || playingEntry !== entry
            ? []
            : activeLetters(playingEntry.letters, ms).flatMap(i =>
                sameLetter ? [...text].map((_, k) => k) : [i],
              )
        setActive(prev =>
          prev.length === next.length && prev.every((v, i) => v === next[i])
            ? prev
            : next,
        )
      }),
    [speaker, entry, sameLetter, text],
  )
  return (
    <span
      className={`card-font-andika glyph ${className}`}
      style={style}
      data-test="spoken-text"
    >
      {[...text].map((char, i) => (
        <span
          key={i}
          className={`inline-block rounded-2xl px-[0.04em] transition-colors duration-75 ${
            i === target
              ? 'text-brand-600 underline decoration-[0.06em] underline-offset-[0.12em]'
              : ''
          } ${active.includes(i) ? 'bg-amber-200' : ''}`}
          data-active={active.includes(i) ? 'true' : 'false'}
          data-target={i === target ? 'true' : undefined}
        >
          {char}
        </span>
      ))}
    </span>
  )
}
