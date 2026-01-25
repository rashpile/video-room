import type { SubtitleCue } from '@/lib/vtt-parser'

interface SubtitleOverlayProps {
  primary: SubtitleCue | null
  secondary: SubtitleCue | null
}

export function SubtitleOverlay({ primary, secondary }: SubtitleOverlayProps) {
  if (!primary && !secondary) {
    return null
  }

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between py-4">
      {secondary && (
        <div className="flex justify-center px-4">
          <div
            className="bg-black/70 px-4 py-2 rounded text-white text-sm text-center max-w-[80%]"
            style={{
              textShadow: '1px 1px 2px rgba(0,0,0,0.8), -1px -1px 2px rgba(0,0,0,0.8)',
            }}
          >
            {secondary.text.split('\n').map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </div>
        </div>
      )}
      {primary && (
        <div className="flex justify-center px-4 mt-auto">
          <div
            className="bg-black/70 px-4 py-2 rounded text-white text-lg text-center max-w-[80%]"
            style={{
              textShadow: '1px 1px 2px rgba(0,0,0,0.8), -1px -1px 2px rgba(0,0,0,0.8)',
            }}
          >
            {primary.text.split('\n').map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
