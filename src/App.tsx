import { AuthGuard } from './components/layout/auth-guard'

function App() {
  return (
    <AuthGuard>
      {/* Authenticated app shell goes here (Task 5) */}
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <p className="text-gray-400 text-sm">Authenticated. App shell coming in Task 5.</p>
      </div>
    </AuthGuard>
  )
}

export default App
