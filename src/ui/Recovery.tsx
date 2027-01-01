import { Component, type ReactNode } from 'react'

/** Shown instead of a blank page when a screen crashes. Stored data is not touched. */
export class Recovery extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    if (!this.state.failed) return this.props.children
    return (
      <main>
        <h1>Something broke</h1>
        <p>Your workouts and food are safe on this device. Open the app again to continue.</p>
        <button className="primary" onClick={() => { window.location.hash = ''; window.location.reload() }}>Open GymBro again</button>
      </main>
    )
  }
}
