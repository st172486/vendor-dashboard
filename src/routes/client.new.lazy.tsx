import { createLazyFileRoute } from '@tanstack/react-router'

export const Route = createLazyFileRoute('/client/new')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/client/new"!</div>
}
