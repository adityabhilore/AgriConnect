import { Component } from 'react'
import { Button, Sheet } from './ui'

/** When one page breaks, it says so in its place. The menu and the other pages keep working. */
export default class PageError extends Component {
  state = { broken: false }

  static getDerivedStateFromError() {
    return { broken: true }
  }

  render() {
    if (!this.state.broken) return this.props.children
    return (
      <Sheet role="alert" className="space-y-4 p-5 sm:p-6">
        <h1>This page could not open</h1>
        <p className="max-w-prose">If the program was just updated, stop the backend, start it again, and then load this page again. Your data is safe.</p>
        <Button onClick={() => window.location.reload()}>Load again</Button>
      </Sheet>
    )
  }
}
