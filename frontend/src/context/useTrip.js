import { useContext } from 'react'
import { TripContext } from './trip-context'

export function useTrip() {
  const context = useContext(TripContext)
  if (!context) throw new Error('useTrip doit être utilisé dans <TripProvider>.')
  return context
}
