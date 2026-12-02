import content from 'virtual:site-content'
import { Site } from './ProfileSite'
import { ProjectDetail } from './ProjectDetail'
import { UsesPage } from './UsesPage'

export default function App() {
  const match = location.pathname.match(/^\/(?:en\/)?projects\/([a-z0-9-]+)\/?$/)
  if (match) return <ProjectDetail content={content} slug={match[1]} />
  if (/^\/(?:en\/)?uses\/?$/.test(location.pathname)) return <UsesPage content={content} />
  return <Site content={content} />
}
