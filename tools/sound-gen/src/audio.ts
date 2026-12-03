import fs from 'node:fs'

/**
 * Finds where speech starts in an audio file, so the mouth can be lined up
 * with what is heard. Azure's viseme offsets follow the synthesis timeline,
 * but some voices put extra silence before the speech in the audio (Ava's
 * speech starts about 120 ms after her first viseme). The package step
 * measures that gap for every entry.
 */

export type Pcm = { samples: Float32Array; sampleRate: number }

/**
 * An MP3 decoder outputs this many samples of its own delay first. Browsers
 * (Safari's and Chrome's decoders) drop them; mpg123 keeps them. Dropping
 * them here makes the measured onset match audio.currentTime in a browser
 * (checked against macOS afconvert: 22 ms earlier at 24 kHz).
 */
export const MP3_DECODER_DELAY_SAMPLES = 529

export async function decodeAudio(file: string): Promise<Pcm> {
  const bytes = new Uint8Array(fs.readFileSync(file))
  if (file.endsWith('.wav')) return decodeWav(bytes)
  const { MPEGDecoder } = await import('mpg123-decoder')
  const decoder = new MPEGDecoder()
  await decoder.ready
  try {
    const { channelData, sampleRate } = decoder.decode(bytes)
    const samples = channelData[0]
    if (!samples) throw new Error(`no audio decoded from ${file}`)
    return { samples: samples.subarray(MP3_DECODER_DELAY_SAMPLES), sampleRate }
  } finally {
    decoder.free()
  }
}

/** Reads 8-bit or 16-bit PCM WAV (the test fixtures), first channel only. */
export function decodeWav(bytes: Uint8Array): Pcm {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tag = (at: number) => String.fromCharCode(...bytes.subarray(at, at + 4))
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a WAV file')
  let at = 12
  let channels = 1
  let sampleRate = 0
  let bits = 16
  while (at + 8 <= bytes.length) {
    const id = tag(at)
    const size = view.getUint32(at + 4, true)
    const body = at + 8
    if (id === 'fmt ') {
      channels = view.getUint16(body + 2, true)
      sampleRate = view.getUint32(body + 4, true)
      bits = view.getUint16(body + 14, true)
    } else if (id === 'data') {
      const width = bits / 8
      const frames = Math.floor(size / (width * channels))
      const samples = new Float32Array(frames)
      for (let i = 0; i < frames; i++) {
        const p = body + i * width * channels
        samples[i] =
          bits === 8
            ? (view.getUint8(p) - 128) / 128
            : view.getInt16(p, true) / 32768
      }
      return { samples, sampleRate }
    }
    at = body + size + (size % 2)
  }
  throw new Error('WAV file has no data chunk')
}

/** Frame length for the loudness envelope. */
const FRAME_MS = 5
/** Speech starts at the first frame within this many dB of the loudest frame. */
const ONSET_DB = -30
/** Below this RMS a frame is silence, however quiet the whole file is. */
const MIN_RMS = 0.003

/** The time of the first audible frame, in milliseconds; null for silence. */
export function speechOnsetMs({ samples, sampleRate }: Pcm): number | null {
  const frame = Math.max(1, Math.round((sampleRate * FRAME_MS) / 1000))
  const rms: number[] = []
  for (let start = 0; start + frame <= samples.length; start += frame) {
    let sum = 0
    for (let i = start; i < start + frame; i++) sum += (samples[i] ?? 0) ** 2
    rms.push(Math.sqrt(sum / frame))
  }
  const peak = Math.max(0, ...rms)
  const threshold = Math.max(MIN_RMS, peak * 10 ** (ONSET_DB / 20))
  if (peak < MIN_RMS) return null
  const index = rms.findIndex(r => r >= threshold)
  return index < 0 ? null : index * FRAME_MS
}
