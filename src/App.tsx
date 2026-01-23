import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'

function App() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Watch Together</CardTitle>
          <CardDescription>
            Create a room to watch YouTube videos with friends
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full">Create Room</Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default App
