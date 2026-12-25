import { TooltipProvider } from '@/components/ui/Tooltip'
import { AppRoutes } from '@/routes/AppRoutes'

/** Root component — data providers live in `main.tsx`, routing lives in `routes/`. */
function App() {
  return (
    <TooltipProvider>
      <AppRoutes />
    </TooltipProvider>
  )
}

export default App
