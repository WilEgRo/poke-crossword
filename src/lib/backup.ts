/**
 * backup.ts — Exportación e importación del progreso completo de PokéGrama
 * en un archivo .json para transferir la partida entre dispositivos sin base de datos.
 */

export const BACKUP_FORMAT = 'pokegrama-backup'
export const BACKUP_VERSION = 1

export const BACKUP_STORAGE_KEYS = [
  'poke-crossword:pokedex:v1',
  'poke-crossword:buddy:v1',
  'poke-crossword:badges:v2',
  'poke-crossword:bag:v1',
  'poke-crossword:streak:v1',
  'poke-crossword:gym-streak:v1',
  'poke-crossword:history:v1',
  'poke-crossword:save:v17',
] as const

export interface ProgressBackupFile {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: string
  data: Record<string, string>
}

export function buildProgressBackup(): ProgressBackupFile {
  const data: Record<string, string> = {}
  for (const key of BACKUP_STORAGE_KEYS) {
    try {
      const val = localStorage.getItem(key)
      if (val !== null) data[key] = val
    } catch {
      // Sin almacenamiento.
    }
  }
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  }
}

/** Dispara la descarga de un archivo .json con todo el progreso del entrenador. */
export function downloadProgressBackup(): string {
  const payload = buildProgressBackup()
  const dateStamp = new Date().toISOString().slice(0, 10)
  const filename = `pokegrama-progreso-${dateStamp}.json`
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return filename
}

/** Valida e importa un archivo de respaldo .json hacia localStorage. */
export function importProgressBackupText(rawText: string): { ok: true; keysRestored: number } | { ok: false; error: string } {
  let parsed: unknown
  try {
    parsed = JSON.parse(rawText)
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Formato de respaldo inválido.' }
  }

  const obj = parsed as Partial<ProgressBackupFile>
  if (obj.format !== BACKUP_FORMAT || !obj.data || typeof obj.data !== 'object') {
    return { ok: false, error: 'Este archivo no corresponde a un respaldo de PokéGrama.' }
  }

  const allowed = new Set<string>(BACKUP_STORAGE_KEYS)
  let restored = 0
  try {
    for (const key of BACKUP_STORAGE_KEYS) {
      const val = obj.data[key]
      if (typeof val === 'string' && allowed.has(key)) {
        localStorage.setItem(key, val)
        restored++
      } else {
        localStorage.removeItem(key)
      }
    }
  } catch {
    return { ok: false, error: 'No se pudo guardar en el almacenamiento local del navegador.' }
  }

  return { ok: true, keysRestored: restored }
}
