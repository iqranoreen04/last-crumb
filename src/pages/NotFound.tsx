import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="container-page grid min-h-[60vh] place-items-center text-center">
      <div>
        <div className="text-7xl">🥖</div>
        <h1 className="mt-6 text-5xl font-semibold">All crumbs, no page.</h1>
        <p className="mt-3 text-muted">The page you’re looking for has been eaten.</p>
        <Link to="/" className="btn btn-primary mt-8">Back home</Link>
      </div>
    </div>
  )
}
