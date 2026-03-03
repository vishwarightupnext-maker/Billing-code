import { useEffect, useState, useRef } from 'react'

const useWebSocket = (serverUrl) => {
  const [scannedData, setScannedData] = useState(null)
  const wsRef = useRef(null)

  useEffect(() => {
    if (!serverUrl) return

    const ws = new WebSocket(serverUrl)
    wsRef.current = ws

    ws.onopen = () => console.log('✅ WebSocket connected:', serverUrl)

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        if (data.event === 'reset_scanned_product') {
          setScannedData(null)
          return
        }
        if (data.event === 'scanned_product') {
          setScannedData({
            ...data.product,
            timestamp: Date.now()
          })
        }
      } catch (err) {
        console.error('❌ Error parsing WebSocket message:', err)
      }
    }

    ws.onerror = (err) => console.error('❌ WebSocket Error:', err)

    ws.onclose = () => console.log('❌ WebSocket disconnected')

    return () => ws.close()
  }, [serverUrl])

  return scannedData
}

export default useWebSocket
