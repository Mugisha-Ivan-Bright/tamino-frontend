import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useStore } from '../../store'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const authStage = useStore((s) => s.authStage)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (authStage !== 'authenticated') {
      navigate('/auth', { state: { from: location.pathname }, replace: true })
    }
  }, [authStage, navigate, location.pathname])

  if (authStage !== 'authenticated') return null

  return <>{children}</>
}
