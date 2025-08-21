import { createLazyFileRoute } from '@tanstack/react-router'

export const Route = createLazyFileRoute('/client/$id')({
  component: RouteComponent,
})

function RouteComponent() {
  return <div>Hello "/client/$id"!</div>
}
