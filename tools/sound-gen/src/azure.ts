import { billedChars, type Job, OUTPUT_FORMAT } from './catalog.ts'
import type { RawEvents, Viseme } from './cache.ts'
import { type Credentials, redact } from './credentials.ts'

/**
 * The only module that talks to Azure. One SSML request per job returns the
 * MP3 audio, the viseme ids with their audio offsets, and the 2D SVG mouth
 * animation (the redlips_front viseme type), which arrives on the last
 * viseme event.
 */

type Synthesized = { events: RawEvents; audio: Uint8Array }

export class AzureError extends Error {
  readonly retryable: boolean
  constructor(message: string, retryable: boolean) {
    super(message)
    this.retryable = retryable
  }
}

export async function synthesize(
  job: Job,
  credentials: Credentials,
): Promise<Synthesized> {
  const sdk = (await import('microsoft-cognitiveservices-speech-sdk')).default
  const config = sdk.SpeechConfig.fromSubscription(
    credentials.key,
    credentials.region,
  )
  config.speechSynthesisOutputFormat =
    sdk.SpeechSynthesisOutputFormat[OUTPUT_FORMAT]
  // A null audio config keeps the audio in memory instead of playing it.
  const synth = new sdk.SpeechSynthesizer(config, null as unknown as undefined)
  const visemes: Viseme[] = []
  const svgParts: string[] = []
  synth.visemeReceived = (_sender, e) => {
    visemes.push({ id: e.visemeId, offsetMs: e.audioOffset / 10000 })
    if (e.animation) svgParts.push(e.animation)
  }
  try {
    const result = await new Promise<
      import('microsoft-cognitiveservices-speech-sdk').SpeechSynthesisResult
    >((resolve, reject) => synth.speakSsmlAsync(job.ssml, resolve, reject))
    if (result.reason !== sdk.ResultReason.SynthesizingAudioCompleted) {
      const details = sdk.CancellationDetails.fromResult(result)
      const text = redact(details.errorDetails ?? 'no details', credentials)
      const retryable = /429|throttl|too many|timeout|1006|1011|5\d\d/i.test(
        text,
      )
      throw new AzureError(text, retryable)
    }
    return {
      audio: new Uint8Array(result.audioData),
      events: {
        hash: job.hash,
        key: job.key,
        voice: job.voice.id,
        azureVoice: job.voice.azure,
        ssml: job.ssml,
        billedChars: billedChars(job.ssmlInner),
        audioDurationMs: result.audioDuration / 10000,
        visemes,
        svg: svgParts.join('') || null,
        generatedAt: new Date().toISOString(),
      },
    }
  } catch (error) {
    if (error instanceof AzureError) throw error
    const text = redact(String((error as Error)?.message ?? error), credentials)
    throw new AzureError(text, true)
  } finally {
    synth.close()
  }
}
