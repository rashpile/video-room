export interface SubtitleCue {
  startTime: number
  endTime: number
  text: string
}

function parseTimestamp(timestamp: string): number {
  // Handle both HH:MM:SS.mmm and MM:SS.mmm formats
  const parts = timestamp.trim().split(':')
  let hours = 0
  let minutes = 0
  let seconds = 0

  if (parts.length === 3) {
    hours = parseInt(parts[0], 10)
    minutes = parseInt(parts[1], 10)
    seconds = parseFloat(parts[2])
  } else if (parts.length === 2) {
    minutes = parseInt(parts[0], 10)
    seconds = parseFloat(parts[1])
  }

  // Return 0 for malformed timestamps to avoid NaN propagation
  if (isNaN(hours) || isNaN(minutes) || isNaN(seconds)) {
    return 0
  }

  return hours * 3600 + minutes * 60 + seconds
}

export function parseVTT(vttContent: string): SubtitleCue[] {
  const cues: SubtitleCue[] = []
  const lines = vttContent.split(/\r?\n/)

  let i = 0

  // Skip WEBVTT header and any metadata until first blank line or cue
  while (i < lines.length) {
    const line = lines[i].trim()
    if (line === '' || line.includes('-->')) {
      break
    }
    i++
  }

  while (i < lines.length) {
    const line = lines[i].trim()

    // Skip empty lines
    if (line === '') {
      i++
      continue
    }

    // Check for timestamp line (contains -->)
    if (line.includes('-->')) {
      const [startStr, endStr] = line.split('-->')
      const startTime = parseTimestamp(startStr)
      const endTime = parseTimestamp(endStr.trim().split(' ')[0]) // Remove position/alignment settings

      // Collect text lines until empty line or next timestamp
      const textLines: string[] = []
      i++
      while (i < lines.length) {
        const textLine = lines[i]
        if (textLine.trim() === '' || textLine.includes('-->')) {
          break
        }
        textLines.push(textLine.trim())
        i++
      }

      if (textLines.length > 0) {
        // Remove VTT formatting tags like <c>, </c>, <b>, </b>, etc.
        const text = textLines
          .join('\n')
          .replace(/<[^>]+>/g, '')
          .trim()

        if (text) {
          cues.push({ startTime, endTime, text })
        }
      }
    } else {
      // Skip cue identifiers or other non-timestamp lines
      i++
    }
  }

  return cues
}
