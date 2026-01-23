import { useState, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'

// Fixed emoji set for reactions
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '🎉'] as const
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number]

interface ReactionFeedItem {
  id: string
  clientId: string
  displayName: string
  emoji: string
  timestamp: number
}

interface ReactionsProps {
  onSendReaction: (emoji: string) => void
  onReaction: (item: ReactionFeedItem) => void
}

// Hook to manage reaction feed with auto-removal
export function useReactionFeed(displayDuration = 3000) {
  const [reactions, setReactions] = useState<ReactionFeedItem[]>([])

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

      // Auto-remove after display duration
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== item.id))
      }, displayDuration)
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

// Combined reactions component (picker + feed)
export function Reactions({ onSendReaction, onReaction: _ }: ReactionsProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Send a reaction</p>
      <ReactionPicker onSelect={onSendReaction} />
    </div>
  )
}
