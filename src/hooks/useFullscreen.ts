import { useState, useCallback, useEffect, RefObject } from 'react'

interface UseFullscreenOptions {
  onEnter?: () => void
  onExit?: () => void
  onError?: (error: Error) => void
}

interface UseFullscreenReturn {
  isFullscreen: boolean
  isSupported: boolean
  isIOS: boolean
  toggleFullscreen: () => Promise<void>
  enterFullscreen: () => Promise<void>
  exitFullscreen: () => Promise<void>
}

function detectIOS(): boolean {
  if (typeof navigator === 'undefined') return false

  const userAgent = navigator.userAgent.toLowerCase()

  // Check for iOS devices (iPhone, iPad, iPod)
  const isIOSDevice = /iphone|ipad|ipod/.test(userAgent)

  // Check for iPadOS (reports as Mac but has touch support)
  const isIPadOS =
    userAgent.includes('mac') &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1

  return isIOSDevice || isIPadOS
}

function getFullscreenElement(): Element | null {
  return (
    document.fullscreenElement ||
    (document as { webkitFullscreenElement?: Element }).webkitFullscreenElement ||
    null
  )
}

async function requestFullscreen(element: Element): Promise<void> {
  if (element.requestFullscreen) {
    await element.requestFullscreen()
  } else if ('webkitRequestFullscreen' in element && typeof element.webkitRequestFullscreen === 'function') {
    await (element.webkitRequestFullscreen as () => Promise<void>)()
  } else {
    throw new Error('Fullscreen API not supported')
  }
}

async function exitFullscreenApi(): Promise<void> {
  if (document.exitFullscreen) {
    await document.exitFullscreen()
  } else if ('webkitExitFullscreen' in document && typeof document.webkitExitFullscreen === 'function') {
    await (document.webkitExitFullscreen as () => Promise<void>)()
  }
}

function isFullscreenSupported(): boolean {
  return !!(
    document.fullscreenEnabled ||
    (document as { webkitFullscreenEnabled?: boolean }).webkitFullscreenEnabled
  )
}

export function useFullscreen(
  elementRef: RefObject<Element | null>,
  options: UseFullscreenOptions = {}
): UseFullscreenReturn {
  const { onEnter, onExit, onError } = options

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isIOS] = useState(detectIOS)
  const [isSupported] = useState(isFullscreenSupported)

  const handleFullscreenChange = useCallback(() => {
    const fullscreenElement = getFullscreenElement()
    const isNowFullscreen = fullscreenElement === elementRef.current

    setIsFullscreen(isNowFullscreen)

    if (isNowFullscreen) {
      onEnter?.()
    } else {
      onExit?.()
    }
  }, [elementRef, onEnter, onExit])

  const handleFullscreenError = useCallback(() => {
    const error = new Error('Failed to enter fullscreen mode')
    onError?.(error)
  }, [onError])

  useEffect(() => {
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange)
    document.addEventListener('fullscreenerror', handleFullscreenError)
    document.addEventListener('webkitfullscreenerror', handleFullscreenError)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange)
      document.removeEventListener('fullscreenerror', handleFullscreenError)
      document.removeEventListener('webkitfullscreenerror', handleFullscreenError)
    }
  }, [handleFullscreenChange, handleFullscreenError])

  const enterFullscreen = useCallback(async () => {
    const element = elementRef.current
    if (!element) {
      onError?.(new Error('No element to fullscreen'))
      return
    }

    if (!isSupported) {
      onError?.(new Error('Fullscreen not supported'))
      return
    }

    try {
      await requestFullscreen(element)
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error('Failed to enter fullscreen'))
    }
  }, [elementRef, isSupported, onError])

  const exitFullscreen = useCallback(async () => {
    if (!getFullscreenElement()) return

    try {
      await exitFullscreenApi()
    } catch (err) {
      onError?.(err instanceof Error ? err : new Error('Failed to exit fullscreen'))
    }
  }, [onError])

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreen) {
      await exitFullscreen()
    } else {
      await enterFullscreen()
    }
  }, [isFullscreen, enterFullscreen, exitFullscreen])

  return {
    isFullscreen,
    isSupported,
    isIOS,
    toggleFullscreen,
    enterFullscreen,
    exitFullscreen,
  }
}
