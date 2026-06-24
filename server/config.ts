import { readFileSync } from 'fs'
import path from 'path'
import { parse } from 'yaml'

export interface AppConfig {
  admins: string[]
}

interface LoadedConfig {
  /** Normalized (lowercased, trimmed) admin emails for O(1) lookup */
  adminEmails: Set<string>
}

let loaded: LoadedConfig = { adminEmails: new Set() }

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * Loads application configuration from a YAML file.
 * Path resolves from CONFIG_PATH (default ./config.yaml).
 * A missing or invalid file is non-fatal: the app runs with no admins.
 */
export function loadConfig(): void {
  const configPath = path.resolve(process.env.CONFIG_PATH || './config.yaml')

  let raw: string
  try {
    raw = readFileSync(configPath, 'utf8')
  } catch {
    console.warn(`Config file not found at ${configPath} — starting with no admins`)
    loaded = { adminEmails: new Set() }
    return
  }

  try {
    const parsed = parse(raw) as Partial<AppConfig> | null
    const admins = Array.isArray(parsed?.admins) ? parsed!.admins : []
    const adminEmails = new Set(
      admins
        .filter((a): a is string => typeof a === 'string')
        .map(normalizeEmail)
        .filter(Boolean)
    )
    loaded = { adminEmails }
    console.log(`Config loaded from ${configPath} — ${adminEmails.size} admin(s)`)
  } catch (err) {
    console.error(`Failed to parse config at ${configPath}:`, err instanceof Error ? err.message : err)
    loaded = { adminEmails: new Set() }
  }
}

/** Returns true if the given email is configured as an admin. */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false
  return loaded.adminEmails.has(normalizeEmail(email))
}
