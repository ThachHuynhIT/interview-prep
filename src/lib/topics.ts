/** All question topics. The id is also the file name in `content/<id>.json`. */
export const TOPICS = [
  { id: 'javascript', label: 'JavaScript core' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'html', label: 'HTML' },
  { id: 'web-apis', label: 'Web APIs' },
  { id: 'react', label: 'React' },
  { id: 'nextjs', label: 'Next.js' },
  { id: 'state-management', label: 'Quản lý state' },
  { id: 'css', label: 'CSS & layout' },
  { id: 'browser-network', label: 'Trình duyệt & mạng' },
  { id: 'performance', label: 'Hiệu năng web' },
  { id: 'testing', label: 'Testing' },
  { id: 'accessibility', label: 'Accessibility' },
  { id: 'security', label: 'Bảo mật frontend' },
  { id: 'realtime', label: 'Real-time' },
  { id: 'tooling', label: 'Tooling, build & Git' },
  { id: 'system-design', label: 'Frontend system design' },
  { id: 'threejs', label: 'Three.js / WebGL' },
  { id: 'behavioral', label: 'Behavioral' },
] as const

export type TopicId = (typeof TOPICS)[number]['id']

export const TOPIC_IDS: readonly TopicId[] = TOPICS.map((t) => t.id)

export function topicLabel(id: string): string {
  return TOPICS.find((t) => t.id === id)?.label ?? id
}

export const LEVELS = ['junior', 'mid', 'senior'] as const
export type Level = (typeof LEVELS)[number]
