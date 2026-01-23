import { useState, useEffect, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { searchYouTube, getYouTubeStatus, YouTubeSearchResult } from '@/lib/api'

interface YouTubeSearchProps {
  onSelectVideo: (videoId: string) => void
  disabled?: boolean
}

export function YouTubeSearch({ onSelectVideo, disabled }: YouTubeSearchProps) {
  const [searchEnabled, setSearchEnabled] = useState<boolean | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<YouTubeSearchResult[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getYouTubeStatus()
      .then((status) => setSearchEnabled(status.enabled))
      .catch(() => setSearchEnabled(false))
  }, [])

  const handleSearch = useCallback(async () => {
    if (!query.trim()) return

    setIsSearching(true)
    setError(null)

    try {
      const response = await searchYouTube(query.trim())
      setResults(response.results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
      setResults([])
    } finally {
      setIsSearching(false)
    }
  }, [query])

  const handleSelect = useCallback(
    (videoId: string) => {
      onSelectVideo(videoId)
      setResults([])
      setQuery('')
    },
    [onSelectVideo]
  )

  // Don't render anything if search is not enabled
  if (searchEnabled === null) {
    return null // Still loading status
  }

  if (!searchEnabled) {
    return null // Feature disabled, hide completely
  }

  return (
    <Card>
      <CardHeader className="py-3">
        <CardTitle className="text-lg">Search YouTube</CardTitle>
      </CardHeader>
      <CardContent className="py-2 space-y-3">
        <div className="flex gap-2">
          <Input
            placeholder="Search for videos..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            disabled={disabled || isSearching}
            className="flex-1"
          />
          <Button
            onClick={handleSearch}
            disabled={disabled || isSearching || !query.trim()}
            size="sm"
          >
            {isSearching ? 'Searching...' : 'Search'}
          </Button>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        {results.length > 0 && (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {results.map((result) => (
              <button
                key={result.videoId}
                onClick={() => handleSelect(result.videoId)}
                disabled={disabled}
                className="w-full flex items-start gap-3 p-2 rounded-md hover:bg-muted/50 transition-colors text-left disabled:opacity-50"
              >
                <img
                  src={result.thumbnail}
                  alt=""
                  className="w-24 h-auto rounded flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium line-clamp-2">{result.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{result.channelTitle}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
