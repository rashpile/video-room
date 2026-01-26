import { useState, useCallback, useRef, useEffect } from 'react'
import { parseVTT, type SubtitleCue } from '@/lib/vtt-parser'

export type SubtitleLanguage = 'en' | 'ru' | 'ro' | 'uk' | 'de'

export interface SubtitleState {
  cues: SubtitleCue[]
  loading: boolean
  error: string | null
}

interface UseSubtitlesReturn {
  selectedLanguages: SubtitleLanguage[]
  toggleLanguage: (lang: SubtitleLanguage) => void
  languageStates: Record<SubtitleLanguage, SubtitleState>
  getCurrentCues: (currentTime: number) => { primary: SubtitleCue | null; secondary: SubtitleCue | null }
}

const MAX_LANGUAGES = 2

async function fetchSubtitles(videoId: string, lang: SubtitleLanguage): Promise<SubtitleCue[]> {
  const response = await fetch(`/api/subtitles?videoId=${encodeURIComponent(videoId)}&lang=${lang}`)

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Subtitles not available')
    }
    throw new Error('Failed to fetch subtitles')
  }

  const vttContent = await response.text()
  return parseVTT(vttContent)
}

export function useSubtitles(videoId: string | null): UseSubtitlesReturn {
  const [selectedLanguages, setSelectedLanguages] = useState<SubtitleLanguage[]>([])
  const [languageStates, setLanguageStates] = useState<Record<SubtitleLanguage, SubtitleState>>({
    en: { cues: [], loading: false, error: null },
    ru: { cues: [], loading: false, error: null },
    ro: { cues: [], loading: false, error: null },
    uk: { cues: [], loading: false, error: null },
    de: { cues: [], loading: false, error: null },
  })

  const fetchedRef = useRef<Set<string>>(new Set())
  const currentVideoIdRef = useRef<string | null>(null)

  // Clear subtitles when video changes
  useEffect(() => {
    if (videoId !== currentVideoIdRef.current) {
      currentVideoIdRef.current = videoId
      fetchedRef.current.clear()
      setSelectedLanguages([])
      setLanguageStates({
        en: { cues: [], loading: false, error: null },
        ru: { cues: [], loading: false, error: null },
        ro: { cues: [], loading: false, error: null },
        uk: { cues: [], loading: false, error: null },
        de: { cues: [], loading: false, error: null },
      })
    }
  }, [videoId])

  const toggleLanguage = useCallback(
    (lang: SubtitleLanguage) => {
      setSelectedLanguages((prev) => {
        if (prev.includes(lang)) {
          // Deselect language
          return prev.filter((l) => l !== lang)
        } else if (prev.length < MAX_LANGUAGES) {
          // Select language if under limit
          return [...prev, lang]
        }
        return prev
      })

      // Fetch subtitles if not already fetched and video is loaded
      if (videoId && !fetchedRef.current.has(`${videoId}-${lang}`)) {
        const fetchVideoId = videoId
        fetchedRef.current.add(`${fetchVideoId}-${lang}`)

        setLanguageStates((prev) => ({
          ...prev,
          [lang]: { ...prev[lang], loading: true, error: null },
        }))

        fetchSubtitles(fetchVideoId, lang)
          .then((cues) => {
            // Only update state if video hasn't changed during fetch
            if (currentVideoIdRef.current === fetchVideoId) {
              setLanguageStates((prev) => ({
                ...prev,
                [lang]: { cues, loading: false, error: null },
              }))
            }
          })
          .catch((err) => {
            // Only update state if video hasn't changed during fetch
            if (currentVideoIdRef.current === fetchVideoId) {
              // Remove from fetchedRef to allow retry on next toggle
              fetchedRef.current.delete(`${fetchVideoId}-${lang}`)
              setLanguageStates((prev) => ({
                ...prev,
                [lang]: { cues: [], loading: false, error: err.message },
              }))
            }
          })
      }
    },
    [videoId]
  )

  const getCurrentCues = useCallback(
    (currentTime: number): { primary: SubtitleCue | null; secondary: SubtitleCue | null } => {
      const findActiveCue = (cues: SubtitleCue[]): SubtitleCue | null => {
        return cues.find((cue) => currentTime >= cue.startTime && currentTime <= cue.endTime) || null
      }

      const primaryLang = selectedLanguages[0]
      const secondaryLang = selectedLanguages[1]

      const primary = primaryLang ? findActiveCue(languageStates[primaryLang].cues) : null
      const secondary = secondaryLang ? findActiveCue(languageStates[secondaryLang].cues) : null

      return { primary, secondary }
    },
    [selectedLanguages, languageStates]
  )

  return {
    selectedLanguages,
    toggleLanguage,
    languageStates,
    getCurrentCues,
  }
}
