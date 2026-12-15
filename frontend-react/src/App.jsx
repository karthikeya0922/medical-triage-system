import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import Navigation from './components/Navigation'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import PatientIntake from './components/PatientIntake'
import VoicePatientIntake from './components/VoicePatientIntake'
import QueueMonitor from './components/QueueMonitor'
import DemoScenarios from './components/DemoScenarios'
import UserManagement from './components/UserManagement'

// Layout for every logged-in page
const AppLayout = () => (
  <ProtectedRoute>
    <div className="min-h-screen lg:flex">
      <Navigation />
      <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  </ProtectedRoute>
)

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/intake" element={<PatientIntake />} />
            <Route path="/voice-intake" element={<VoicePatientIntake />} />
            <Route path="/queue" element={<QueueMonitor />} />
            <Route path="/demo" element={<DemoScenarios />} />
            <Route
              path="/users"
              element={
                <ProtectedRoute roles={['admin']}>
                  <UserManagement />
                </ProtectedRoute>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  )
}

export default App
