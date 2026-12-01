import { useEffect, useState } from 'react'
import type { LightHealthSummary } from '../tally/LightHealth'
import { socket, socketEventEmitter } from './useSocket'

// each light's health, by name (tally/LightHealth.ts): why it went away, its Wi-Fi signal, its memory.
// undefined until the hub answered; a hub from before 0.9.37 never does.
function useLightHealth(): Map<string, LightHealthSummary> | undefined {
  const [health, setHealth] = useState<Map<string, LightHealthSummary> | undefined>(undefined)
  useEffect(() => {
    const onState = (lights: LightHealthSummary[]) => setHealth(new Map(lights.map(l => [l.light, l])))
    socket.on('health.state', onState)
    // asked again after a reconnect: a hub that restarted starts over
    const ask = () => socket.emit('health.get')
    ask()
    socketEventEmitter.on("connected", ask)
    return () => {
      socketEventEmitter.off("connected", ask)
      socket.off('health.state', onState)
    }
  }, [])
  return health
}

export default useLightHealth
