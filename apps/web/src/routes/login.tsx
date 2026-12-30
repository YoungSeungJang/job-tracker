import { createFileRoute, Navigate } from '@tanstack/react-router'
import { useSession } from '@/data/session'
import { LoginPage } from '@/views/LoginPage'

export const Route = createFileRoute('/login')({
  component: LoginRoute,
})

function LoginRoute() {
  const session = useSession()
  return session ? <Navigate to="/workspace" replace /> : <LoginPage />
}
