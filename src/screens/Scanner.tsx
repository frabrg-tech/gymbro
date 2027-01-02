import { useEffect, useRef, useState } from 'react'

type Problem = 'blocked' | 'no-camera' | 'failed'

const PROBLEM: Record<Problem, string> = {
  blocked: 'GymBro may not use the camera. Allow the camera for this app or website in your phone’s settings, then try again. You can also type the number under the barcode.',
  'no-camera': 'No camera was found. You can type the number under the barcode instead.',
  failed: 'The scanner could not start. Check your connection and try again, or type the number under the barcode.',
}

const LONG_SIDE = 1280
const PAUSE_MS = 80

function problemOf(error: unknown): Problem {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'blocked'
  return name === 'NotFoundError' || name === 'OverconstrainedError' ? 'no-camera' : 'failed'
}

/** Shows the camera until it reads the same barcode twice in a row. The picture never leaves the phone. */
export function Scanner({ onCode, onBack }: { onCode: (code: string) => void; onBack: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const report = useRef(onCode)
  report.current = onCode
  const [problem, setProblem] = useState<Problem | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [visible, setVisible] = useState(document.visibilityState === 'visible')

  useEffect(() => {
    const check = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', check)
    return () => document.removeEventListener('visibilitychange', check)
  }, [])

  // Starts again after a visit to another app, because phones take the camera away then.
  useEffect(() => {
    const view = video.current
    if (!visible || !view) return
    let stopped = false
    let stream: MediaStream | null = null
    const stop = () => {
      stopped = true
      stream?.getTracks().forEach((t) => t.stop())
    }

    const run = async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setProblem('no-camera')
      const reader = import('../data/barcode').then(async (m) => { await m.prepareReader(); return m.readBarcode })
      // Handled below. This only keeps an early failure from being reported as unhandled.
      reader.catch(() => {})
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } })
      if (stopped) return stop()
      view.srcObject = stream
      await view.play()
      const read = await reader
      const canvas = document.createElement('canvas')
      const pen = canvas.getContext('2d', { willReadFrequently: true })!
      let last: string | null = null
      while (!stopped) {
        if (view.videoWidth > 0) {
          const size = Math.min(1, LONG_SIDE / Math.max(view.videoWidth, view.videoHeight))
          canvas.width = Math.round(view.videoWidth * size)
          canvas.height = Math.round(view.videoHeight * size)
          pen.drawImage(view, 0, 0, canvas.width, canvas.height)
          const code = await read(pen.getImageData(0, 0, canvas.width, canvas.height))
          if (stopped) return
          if (code && code === last) {
            stop()
            navigator.vibrate?.(60)
            return report.current(code)
          }
          last = code ?? last
        }
        await new Promise((r) => setTimeout(r, PAUSE_MS))
      }
    }
    run().catch((error: unknown) => {
      if (stopped) return
      stop()
      setProblem(problemOf(error))
    })
    return stop
  }, [attempt, visible])

  return (
    <div className="scanner">
      {problem ? (
        <p className="error" role="alert">{PROBLEM[problem]}</p>
      ) : (
        <>
          <div className="viewfinder"><video ref={video} playsInline muted aria-label="Camera" /><i aria-hidden="true" /></div>
          <p className="muted">Hold the barcode inside the frame, about 15 cm away. If it looks blurred, move back a little.</p>
        </>
      )}
      <div className="actions">
        <button type="button" onClick={onBack}>{problem ? 'Type the number' : 'Type the number instead'}</button>
        {problem && <button type="button" className="primary" onClick={() => { setProblem(null); setAttempt((n) => n + 1) }}>Try again</button>}
      </div>
    </div>
  )
}
