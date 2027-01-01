import { ChartLine, Dumbbell, House, UserRound, Utensils } from 'lucide-react'
import { useEffect, type ComponentType } from 'react'
import { AppDataProvider, useLoadAppData, type AppData } from './data/useAppData'
import { Food } from './screens/Food'
import { Onboarding } from './screens/Onboarding'
import { Progress } from './screens/Progress'
import { RestTimer } from './screens/RestTimer'
import { Today } from './screens/Today'
import { Train } from './screens/Train'
import { WorkoutScreen } from './screens/Workout'
import { You } from './screens/You'
import { useRoute } from './ui/hooks'
import { notify, Toaster } from './ui/kit'

interface Tab {
  path: string
  label: string
  icon: ComponentType<{ size?: number }>
  screen: ComponentType
}

const TABS: Tab[] = [
  { path: '', label: 'Today', icon: House, screen: Today },
  { path: 'train', label: 'Train', icon: Dumbbell, screen: Train },
  { path: 'food', label: 'Food', icon: Utensils, screen: Food },
  { path: 'progress', label: 'Progress', icon: ChartLine, screen: Progress },
  { path: 'you', label: 'You', icon: UserRound, screen: You },
]

export function App() {
  const data = useLoadAppData()
  useEffect(() => {
    const failed = () => notify('That did not save. Please try again.')
    window.addEventListener('unhandledrejection', failed)
    return () => window.removeEventListener('unhandledrejection', failed)
  }, [])
  return (
    <>
      {data === null && <Onboarding />}
      {data && <AppDataProvider value={data}><Shell data={data} /></AppDataProvider>}
      <Toaster />
    </>
  )
}

function Shell({ data }: { data: AppData }) {
  const [path = '', id] = useRoute()
  // Braces matter: Chrome returns a promise from scrollTo, and React would call it as a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path, id])

  if (path === 'workout') {
    const workout = data.inProgress?.id === id ? data.inProgress : data.finished.find((w) => w.id === id)
    if (workout) return <><WorkoutScreen key={workout.id} workout={workout} /><RestTimer /></>
  }
  const tab = TABS.find((t) => t.path === path) ?? TABS[0]!
  return (
    <>
      <main><tab.screen /></main>
      <RestTimer />
      <nav className="tabs" aria-label="Main">
        {TABS.map(({ path: to, label, icon: Icon }) => (
          <a key={to} href={`#/${to}`} aria-current={to === tab.path ? 'page' : undefined}><Icon size={22} />{label}</a>
        ))}
      </nav>
    </>
  )
}
