import { useState, useRef, useEffect, useCallback } from 'react'
import { Subtitles, Loader2, XCircle, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { SubtitleLanguage, SubtitleState } from '@/hooks/useSubtitles'

interface SubtitleMenuProps {
  selectedLanguages: SubtitleLanguage[]
  languageStates: Record<SubtitleLanguage, SubtitleState>
  onToggleLanguage: (lang: SubtitleLanguage) => void
}

const LANGUAGES: { code: SubtitleLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'de', label: 'German' },
  { code: 'ro', label: 'Romanian' },
  { code: 'ru', label: 'Russian' },
  { code: 'uk', label: 'Ukrainian' },
]

const MAX_LANGUAGES = 2

export function SubtitleMenu({
  selectedLanguages,
  languageStates,
  onToggleLanguage,
}: SubtitleMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleToggle = useCallback(() => {
    setIsOpen((prev) => !prev)
  }, [])

  const handleClose = useCallback(() => {
    setIsOpen(false)
  }, [])

  // Close on click outside
  useEffect(() => {
    if (!isOpen) return

    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        handleClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen, handleClose])

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        handleClose()
        buttonRef.current?.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, handleClose])

  const hasActiveSubtitles = selectedLanguages.length > 0

  return (
    <div className="relative inline-block">
      <Button
        ref={buttonRef}
        variant={hasActiveSubtitles ? 'default' : 'outline'}
        size="sm"
        onClick={handleToggle}
        aria-expanded={isOpen}
        aria-haspopup="true"
        aria-label="Subtitle settings"
        className="gap-1.5"
      >
        <Subtitles className="h-4 w-4" />
        <span>CC</span>
      </Button>

      {isOpen && (
        <div
          ref={menuRef}
          className="absolute bottom-full mb-2 left-0 z-50 min-w-[180px] rounded-md border bg-popover p-2 text-popover-foreground shadow-md"
          role="menu"
          aria-orientation="vertical"
        >
          <div className="text-xs font-medium text-muted-foreground px-2 py-1 mb-1">
            Subtitles (max 2)
          </div>
          {LANGUAGES.map(({ code, label }) => {
            const state = languageStates[code]
            const isSelected = selectedLanguages.includes(code)
            const isDisabled =
              !isSelected &&
              selectedLanguages.length >= MAX_LANGUAGES

            return (
              <button
                key={code}
                onClick={() => {
                  if (!isDisabled && !state.loading) {
                    onToggleLanguage(code)
                  }
                }}
                disabled={isDisabled || state.loading}
                className={cn(
                  'flex items-center justify-between w-full px-2 py-1.5 text-sm rounded-sm transition-colors',
                  'hover:bg-accent hover:text-accent-foreground',
                  'focus:bg-accent focus:text-accent-foreground focus:outline-none',
                  isDisabled && 'opacity-50 cursor-not-allowed hover:bg-transparent',
                  state.loading && 'cursor-wait'
                )}
                role="menuitemcheckbox"
                aria-checked={isSelected}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      'flex h-4 w-4 items-center justify-center rounded border',
                      isSelected
                        ? 'bg-primary border-primary text-primary-foreground'
                        : 'border-input'
                    )}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                  <span>{label}</span>
                </span>

                <span className="flex items-center gap-1">
                  {state.loading && (
                    <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                  )}
                  {state.error && !state.loading && (
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <XCircle className="h-3 w-3 text-destructive" />
                      <span className="sr-only">unavailable</span>
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
