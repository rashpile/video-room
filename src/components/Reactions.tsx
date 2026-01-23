import { useState, useEffect, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { REACTION_EMOJIS, type ReactionEmoji } from '../../shared/ws-types'

export { REACTION_EMOJIS, type ReactionEmoji }

interface ReactionFeedItem {
  id: string
  clientId: string
  displayName: string
  emoji: string
  timestamp: number
}

// Hook to manage reaction feed with auto-removal
export function useReactionFeed(displayDuration = 3000) {
  const [reactions, setReactions] = useState<ReactionFeedItem[]>([])
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  // Cleanup timers on unmount
  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => clearTimeout(timer))
      timers.clear()
    }
  }, [])

  const addReaction = useCallback(
    (clientId: string, displayName: string, emoji: string) => {
      const item: ReactionFeedItem = {
        id: `${clientId}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        clientId,
        displayName,
        emoji,
        timestamp: Date.now(),
      }
      setReactions((prev) => [...prev, item])

      // Auto-remove after display duration with cleanup tracking
      const timer = setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== item.id))
        timersRef.current.delete(item.id)
      }, displayDuration)
      timersRef.current.set(item.id, timer)
    },
    [displayDuration]
  )

  return { reactions, addReaction }
}

// Emoji picker buttons
export function ReactionPicker({
  onSelect,
  disabled = false,
}: {
  onSelect: (emoji: string) => void
  disabled?: boolean
}) {
  return (
    <div className="flex flex-wrap gap-1">
      {REACTION_EMOJIS.map((emoji) => (
        <Button
          key={emoji}
          variant="ghost"
          size="sm"
          className="text-lg px-2 py-1 h-auto hover:bg-muted"
          onClick={() => onSelect(emoji)}
          disabled={disabled}
        >
          {emoji}
        </Button>
      ))}
    </div>
  )
}

// Floating reaction overlay
export function ReactionOverlay({
  reactions,
}: {
  reactions: ReactionFeedItem[]
}) {
  return (
    <div className="fixed bottom-24 right-4 flex flex-col-reverse gap-2 pointer-events-none z-50">
      {reactions.slice(-5).map((reaction) => (
        <ReactionBubble key={reaction.id} reaction={reaction} />
      ))}
    </div>
  )
}

// Individual reaction bubble with animation
function ReactionBubble({ reaction }: { reaction: ReactionFeedItem }) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Trigger animation after mount
    const timer = setTimeout(() => setIsVisible(true), 10)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div
      className={`
        flex items-center gap-2 px-3 py-2 rounded-full
        bg-background/90 border border-border shadow-lg
        transition-all duration-300 ease-out
        ${isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'}
      `}
    >
      <span className="text-xl">{reaction.emoji}</span>
      <span className="text-sm text-muted-foreground truncate max-w-[120px]">
        {reaction.displayName}
      </span>
    </div>
  )
}
