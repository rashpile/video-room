import { useEffect, useState, useRef } from 'react'
import { cn } from '@/lib/utils'
import { AlertTriangle, X } from 'lucide-react'

interface ToastProps {
  message: string
  type?: 'info' | 'warning' | 'error'
  duration?: number
  onClose: () => void
}

export function Toast({ message, type = 'info', duration = 5000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(() => onCloseRef.current(), 300) // Allow exit animation
    }, duration)

    return () => clearTimeout(timer)
  }, [duration])

  return (
    <div
      className={cn(
        'fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] max-w-md px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 transition-all duration-300',
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2',
        type === 'warning' && 'bg-amber-500/90 text-amber-50',
        type === 'error' && 'bg-destructive/90 text-destructive-foreground',
        type === 'info' && 'bg-primary/90 text-primary-foreground'
      )}
    >
      {type === 'warning' && <AlertTriangle className="h-5 w-5 flex-shrink-0" />}
      <span className="text-sm">{message}</span>
      <button
        onClick={() => {
          setIsVisible(false)
          setTimeout(onClose, 300)
        }}
        className="ml-2 p-1 rounded hover:bg-white/20 transition-colors"
        aria-label="Close"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}
