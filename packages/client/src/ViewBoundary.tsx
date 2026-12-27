import { Component, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  fallback: (retry: () => void) => ReactNode
}

export class ViewBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  private retry = () => this.setState({ failed: false })

  override render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children
  }
}
