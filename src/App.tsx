import content from 'virtual:site-content'
import { Site } from './ProfileSite'
import { ProjectDetail } from './ProjectDetail'

export default function App() {
  const match = location.pathname.match(/^\/(?:en\/)?projects\/([a-z0-9-]+)\/?$/)
  if (match) return <ProjectDetail content={content} slug={match[1]} />
  return <Site content={content} />
}
