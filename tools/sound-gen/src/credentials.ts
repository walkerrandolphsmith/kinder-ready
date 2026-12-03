import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/**
 * The Azure Speech key and region. They come from the environment
 * (AZURE_SPEECH_KEY and AZURE_SPEECH_REGION, as set on Vercel). When the
 * environment does not set them, a local key file is read instead:
 * ~/.config/kinder-ready/azure-speech.env, or the file KR_SPEECH_ENV names.
 *
 * The key is never printed, logged or written to disk by this tool. Only
 * the source of the credentials (never their value) is described.
 */
export type Credentials = { key: string; region: string; source: string }

export function defaultKeyFile(env: NodeJS.ProcessEnv = process.env): string {
  return (
    env.KR_SPEECH_ENV ??
    path.join(os.homedir(), '.config', 'kinder-ready', 'azure-speech.env')
  )
}

export function parseEnvFile(text: string): Record<string, string> {
  const values: Record<string, string> = {}
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(
      /^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/,
    )
    if (match?.[1])
      values[match[1]] = (match[2] ?? '').replace(/^(['"])(.*)\1$/, '$2')
  }
  return values
}

/** Null when no credentials are set anywhere. */
export function readCredentials(
  env: NodeJS.ProcessEnv = process.env,
): Credentials | null {
  const key = env.AZURE_SPEECH_KEY?.trim()
  const region = env.AZURE_SPEECH_REGION?.trim()
  if (key && region) return { key, region, source: 'environment' }

  const file = defaultKeyFile(env)
  let text: string
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch {
    return null
  }
  const values = parseEnvFile(text)
  if (!values.AZURE_SPEECH_KEY || !values.AZURE_SPEECH_REGION)
    throw new Error(
      `${file} does not set both AZURE_SPEECH_KEY and AZURE_SPEECH_REGION`,
    )
  return {
    key: values.AZURE_SPEECH_KEY,
    region: values.AZURE_SPEECH_REGION,
    source: file,
  }
}

/** Removes the key from a message before it is shown, in case Azure echoes it. */
export function redact(
  message: string,
  credentials: Credentials | null,
): string {
  if (!credentials || credentials.key.length < 4) return message
  return message.split(credentials.key).join('[key]')
}
