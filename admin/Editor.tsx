import { useEffect, useId, useRef, useState } from 'react'
import { upload as uploadToBlob } from '@vercel/blob/client'
import { contentSchema, validationMessages, type SiteContent, type Screenshot, type ProjectDocument } from '../shared/content'
import { Site } from '../src/ProfileSite'
import { ProjectDetail } from '../src/ProjectDetail'
import { UsesPage } from '../src/UsesPage'
import technologyIcons from '../content/technology-icons.json' with { type: 'json' }

type FieldDefinition = { key: string; label: string; kind?: 'long' | 'list' | 'number' | 'status' | 'color' | 'email' | 'url' | 'category' | 'platform' | 'icon' | 'technologyIcon' | 'boolean' | 'linkType' | 'socialAction' | 'mockupKind' }
type Review = { reviewToken: string; changes: { path: string; before: string; after: string }[]; images: string[] }
type SaveResult = { number: number; url: string; message: string; phase: string }
type UploadKind = 'profilePhoto' | 'projectImage' | 'projectScreenshot' | 'projectLogo' | 'projectMockup'
type Upload = { kind: UploadKind; projectId?: string; screenshotId?: string; data: string; preview: string }
type Tab = 'profile' | 'projects' | 'ways' | 'openSource' | 'activities' | 'now' | 'writing' | 'interests' | 'skills' | 'about' | 'events' | 'uses' | 'homepageUses'
const tabs: { key: Tab; label: string }[] = [
  { key: 'profile', label: '소개·연락처' }, { key: 'projects', label: '프로젝트' }, { key: 'ways', label: '해 온 일' },
  { key: 'openSource', label: '오픈소스' }, { key: 'activities', label: '활동' }, { key: 'skills', label: '기술' },
  { key: 'now', label: '현재 활동' }, { key: 'about', label: '소개 상세' }, { key: 'events', label: '행사' }, { key: 'uses', label: '전체 기술 (Uses)' }, { key: 'homepageUses', label: '홈페이지 대표 기술' }, { key: 'writing', label: '글' }, { key: 'interests', label: '관심사' },
]
const COLOR_OPTIONS = [
  { value: '#e3b183', label: '주황' }, { value: '#9cc3e6', label: '파랑' }, { value: '#c0b0e3', label: '보라' }, { value: '#dce2f0', label: '명함 라벤더' },
]
const profileFields: FieldDefinition[] = [
  { key: 'name', label: '이름' }, { key: 'englishName', label: '영문 이름' }, { key: 'role', label: '정체성·역할 (한국어)' }, { key: 'roleEn', label: '정체성·역할 (영어)' },
  { key: 'leadershipRole', label: '직책 (학생회장 등, 비우면 숨김)' }, { key: 'leadershipRoleEn', label: '직책 (영어)' },
  { key: 'tagline', label: '첫 소개 문장' }, { key: 'introduction', label: '첫 소개 둘째 문장', kind: 'long' },
  { key: 'taglineEn', label: '첫 소개 문장 (영어)' }, { key: 'introductionEn', label: '첫 소개 둘째 문장 (영어)', kind: 'long' },
  { key: 'school', label: '학교명 (첫 화면)' }, { key: 'schoolShort', label: '학교 (짧게, 연락 카드)' },
  { key: 'schoolEn', label: '학교명 (영어)' },
  { key: 'department', label: '학과 (첫 화면, 재학 상태는 자동 표시)' }, { key: 'departmentEn', label: '학과 (영어)' },
  { key: 'interestSummary', label: '관심 분야 요약 (한국어)' }, { key: 'interestSummaryEn', label: '관심 분야 요약 (영어)' },
  { key: 'email', label: '공개 이메일 (비우면 숨김)', kind: 'email' }, { key: 'github', label: 'GitHub URL', kind: 'url' },
  { key: 'linkedin', label: 'LinkedIn URL (비우면 숨김)', kind: 'url' },
  { key: 'website', label: '사이트 URL (https://exijn.com 형태)', kind: 'url' }, { key: 'domain', label: '표시할 도메인' }, { key: 'contactText', label: '연락 문구' }, { key: 'contactTextEn', label: '연락 문구 (영어)' },
]
const projectFields: FieldDefinition[] = [
  { key: 'id', label: '고유 ID' }, { key: 'name', label: '프로젝트명' }, { key: 'nameEn', label: '프로젝트명 (영어, 한국어와 다르게 표기할 때만)' }, { key: 'headline', label: '한 줄 설명' },
  { key: 'headlineEn', label: '한 줄 설명 (영어)' }, { key: 'category', label: '구분', kind: 'category' },
  { key: 'slug', label: '상세 경로 (slug)' }, { key: 'detailEnabled', label: '상세 페이지 사용', kind: 'boolean' },
  { key: 'team', label: '팀 규모 (예: 약 8명)' }, { key: 'role', label: '내 역할' },
  { key: 'roleEn', label: '내 역할 (영어)' }, { key: 'period', label: '확인된 참여 기간' },
  { key: 'status', label: '현재 상태 (직접 확인했을 때만 입력, 비우면 공개 화면에 표시 안 됨)' }, { key: 'color', label: '표시 색', kind: 'color' },
  { key: 'statusEn', label: '현재 상태 (영어)' }, { key: 'serviceUrl', label: '확인된 공개 서비스 URL', kind: 'url' },
  { key: 'technologies', label: '기술 (한 줄에 하나)', kind: 'list' },
  { key: 'work', label: '맡은 일 (한 줄에 하나)', kind: 'list' }, { key: 'note', label: '강조 문장 (선택)', kind: 'long' },
  { key: 'github', label: 'GitHub 저장소 URL', kind: 'url' },
  { key: 'logo', label: '로고 경로 (기본: /images/projects/{slug}-logo.png)' }, { key: 'logoAlt', label: '로고 설명' }, { key: 'logoAltEn', label: '로고 설명 (영어)' },
  { key: 'mockup', label: '목업 경로 (기본: /images/projects/{slug}-mockup.png)' }, { key: 'mockupKind', label: '목업 공개 상태', kind: 'mockupKind' }, { key: 'mockupAlt', label: '목업 설명' }, { key: 'mockupAltEn', label: '목업 설명 (영어)' }, { key: 'mockupCaption', label: '목업 캡션' }, { key: 'mockupCaptionEn', label: '목업 캡션 (영어)' },
  { key: 'overview', label: '서비스 소개', kind: 'long' }, { key: 'overviewEn', label: '서비스 소개 (영어)', kind: 'long' },
  { key: 'background', label: '개발 배경', kind: 'long' }, { key: 'backgroundEn', label: '개발 배경 (영어)', kind: 'long' },
  { key: 'targetAudience', label: '이용 대상' }, { key: 'targetAudienceEn', label: '이용 대상 (영어)' }, { key: 'organization', label: '개발 조직' }, { key: 'organizationEn', label: '개발 조직 (영어)' },
  { key: 'developmentStart', label: '개발·기획 시작' }, { key: 'developmentStartEn', label: '개발·기획 시작 (영어)' }, { key: 'releasePeriod', label: '출시 기간' }, { key: 'releasePeriodEn', label: '출시 기간 (영어)' },
  { key: 'teamComposition', label: '팀 구성' }, { key: 'teamCompositionEn', label: '팀 구성 (영어)' }, { key: 'operationNote', label: '개발·운영 설명', kind: 'long' }, { key: 'operationNoteEn', label: '개발·운영 설명 (영어)', kind: 'long' },
  { key: 'versionNote', label: '버전별 공개 상태', kind: 'long' }, { key: 'versionNoteEn', label: '버전별 공개 상태 (영어)', kind: 'long' }, { key: 'future', label: '앞으로의 방향', kind: 'long' }, { key: 'futureEn', label: '앞으로의 방향 (영어)', kind: 'long' },
  { key: 'platforms', label: '지원 플랫폼 (web/android/ios 등, 한 줄에 하나)', kind: 'list' },
  { key: 'teamSize', label: '팀 인원' }, { key: 'teamSizeEn', label: '팀 인원 (영어)' }, { key: 'demoVideoUrl', label: '공개 시연 영상 URL', kind: 'url' },
  { key: 'image', label: '이미지 경로 (업로드 시 자동 지정)' }, { key: 'imageAlt', label: '이미지 설명 (alt)' },
]
const screenshotFields: FieldDefinition[] = [
  { key: 'alt', label: '화면 설명 (alt)' }, { key: 'caption', label: '캡션 (선택)' },
]
const documentFields: FieldDefinition[] = [
  { key: 'label', label: '문서 이름' }, { key: 'url', label: '문서 URL (https://)', kind: 'url' },
]
const wayFields: FieldDefinition[] = [
  { key: 'id', label: '고유 ID' }, { key: 'title', label: '제목' }, { key: 'sub', label: '관련 프로젝트' }, { key: 'text', label: '설명', kind: 'long' },
]
const contributionFields: FieldDefinition[] = [
  { key: 'id', label: '고유 ID' }, { key: 'name', label: '프로젝트명' }, { key: 'repo', label: '저장소 (owner/name)' },
  { key: 'number', label: 'PR 번호', kind: 'number' }, { key: 'description', label: '바꾼 내용', kind: 'long' },
  { key: 'descriptionEn', label: '바꾼 내용 (영어)', kind: 'long' },
  { key: 'status', label: 'PR 상태', kind: 'status' }, { key: 'url', label: 'PR URL', kind: 'url' },
]
const linkFields: FieldDefinition[] = [
  { key: 'id', label: '고유 ID' }, { key: 'platform', label: '플랫폼', kind: 'platform' }, { key: 'label', label: '라벨 (한국어)' },
  { key: 'labelEn', label: '라벨 (영어)' }, { key: 'description', label: '설명 (한국어)' }, { key: 'descriptionEn', label: '설명 (영어)' },
  { key: 'username', label: '사용자명 (선택)' }, { key: 'action', label: '동작', kind: 'socialAction' }, { key: 'icon', label: '아이콘', kind: 'icon' },
  { key: 'url', label: '공개 URL', kind: 'url' },
]
const projectLinkFields: FieldDefinition[] = [{ key: 'id', label: 'ID' }, { key: 'type', label: '링크 종류', kind: 'linkType' }, { key: 'label', label: '표시 이름' }, { key: 'labelEn', label: '표시 이름 (영어)' }, { key: 'url', label: 'URL', kind: 'url' }]
const uploadKey = (target: { kind: UploadKind; projectId?: string; screenshotId?: string }) => `${target.kind}:${target.projectId ?? ''}:${target.screenshotId ?? ''}`

function Field({ field, value, change }: { field: FieldDefinition; value: unknown; change: (value: unknown) => void }) {
  const id = useId()
  const list = field.kind === 'list'
  const displayed = Array.isArray(value) ? value.join('\n') : String(value ?? '')
  return <label className={'editor-field ' + (field.kind === 'long' || list ? 'wide' : '')} htmlFor={id}><span>{field.label}</span>
    {field.kind === 'boolean' ? <input id={id} type="checkbox" checked={Boolean(value)} onChange={(event) => change(event.target.checked)} />
      : field.kind === 'technologyIcon' ? <select id={id} value={displayed || 'semantic:code'} onChange={(event) => change(event.target.value)}>{Object.keys(technologyIcons).sort().map((item) => <option key={item} value={item}>{item}</option>)}</select>
      : field.kind === 'linkType' ? <select id={id} value={displayed || 'other'} onChange={(event) => change(event.target.value)}>{['website','app-store','google-play','organization','github-server','github-web','github-app','github-agent','github-bot','github-infra','github-devops','github-contracts','github-other','documentation','historical','demo','other'].map((item) => <option key={item} value={item}>{item}</option>)}</select>
      : field.kind === 'mockupKind' ? <select id={id} value={displayed || 'placeholder'} onChange={(event) => change(event.target.value)}><option value="placeholder">준비 중 / 자리표시자</option><option value="real">공개 가능한 실제 이미지</option></select>
      : field.kind === 'socialAction' ? <select id={id} value={displayed || 'link'} onChange={(event) => change(event.target.value)}><option value="link">링크</option><option value="copy">사용자명 복사</option></select>
      : field.kind === 'status' ? <select id={id} value={displayed} onChange={(event) => change(event.target.value)}><option value="merged">병합됨</option><option value="open">검토 중</option><option value="closed">종료됨</option><option value="reverted">되돌려짐 (공개 제외)</option></select>
      : field.kind === 'color' ? <select id={id} value={displayed} onChange={(event) => change(event.target.value)}>{COLOR_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label} ({option.value})</option>)}</select>
        : field.kind === 'category' ? <select id={id} value={displayed || 'main'} onChange={(event) => change(event.target.value)}><option value="main">대표 서비스</option><option value="side">작은 프로젝트</option></select>
          : field.kind === 'platform' ? <select id={id} value={displayed || 'other'} onChange={(event) => change(event.target.value)}>{['github', 'linkedin', 'tistory', 'instagram', 'discord', 'email', 'other'].map((platform) => <option key={platform} value={platform}>{platform}</option>)}</select>
          : field.kind === 'icon' ? <select id={id} value={displayed || 'link'} onChange={(event) => change(event.target.value)}>{['github','linkedin','instagram','discord','mail','link','write'].map((icon) => <option key={icon} value={icon}>{icon}</option>)}</select>
        : field.kind === 'long' || list ? <textarea id={id} rows={list ? 4 : 3} value={displayed} onChange={(event) => change(list ? event.target.value.split('\n') : event.target.value)} />
          : <input id={id} type={field.kind === 'number' ? 'number' : field.kind === 'email' ? 'email' : field.kind === 'url' ? 'url' : 'text'}
              inputMode={field.kind === 'email' ? 'email' : field.kind === 'url' ? 'url' : undefined}
              autoComplete={field.kind === 'email' ? 'email' : field.kind === 'url' ? 'url' : undefined}
              value={displayed} onChange={(event) => change(field.kind === 'number' ? Number(event.target.value) : event.target.value)} />}
  </label>
}

function Collection<T extends { id: string; published: boolean }>({ title, items, fields, change, make, extra }: {
  title: string; items: T[]; fields: FieldDefinition[]; change: (items: T[]) => void; make: () => T; extra?: (item: T, index: number) => React.ReactNode
}) {
  const move = (index: number, step: number) => { const next = [...items]; [next[index], next[index + step]] = [next[index + step], next[index]]; change(next) }
  return <div>{items.map((item, index) => <fieldset className="editor-item" key={index}><legend>{title} {index + 1}</legend>
    <div className="item-actions"><label className="checkbox-label"><input type="checkbox" checked={item.published} onChange={(event) => change(items.map((current, i) => i === index ? { ...current, published: event.target.checked } : current))} />공개</label>
      <button type="button" disabled={index === 0} aria-label={`${title} ${index + 1} 위로`} onClick={() => move(index, -1)}>↑</button><button type="button" disabled={index === items.length - 1} aria-label={`${title} ${index + 1} 아래로`} onClick={() => move(index, 1)}>↓</button>
      <button type="button" className="danger" onClick={() => { if (window.confirm(`${title} ${index + 1}을 초안에서 삭제할까요? 저장 PR이 병합되기 전에는 공개 사이트가 바뀌지 않습니다.`)) change(items.filter((_, i) => i !== index)) }}>삭제</button></div>
    <div className="field-grid">{fields.map((field) => <Field key={field.key} field={field} value={(item as Record<string, unknown>)[field.key]} change={(value) => change(items.map((current, i) => i === index ? { ...current, [field.key]: value } : current))} />)}</div>{extra?.(item, index)}
  </fieldset>)}<button type="button" onClick={() => change([...items, make()])}>+ {title} 추가</button></div>
}

export function Editor() {
  const [content, setContent] = useState<SiteContent | null>(null)
  const [baseSha, setBaseSha] = useState('')
  const [branch, setBranch] = useState('')
  const [csrf, setCsrf] = useState('')
  const [blobEnabled, setBlobEnabled] = useState(false)
  const [tab, setTab] = useState<Tab>('profile')
  const [uploads, setUploads] = useState<Upload[]>([])
  const [review, setReview] = useState<Review | null>(null)
  const [result, setResult] = useState<SaveResult | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(false)
  const [previewMobile, setPreviewMobile] = useState(false)
  const [previewLanguage, setPreviewLanguage] = useState<'ko' | 'en'>('ko')
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('light')
  const [previewProjectId, setPreviewProjectId] = useState('')
  const [dirty, setDirty] = useState(false)
  const [imageNotice, setImageNotice] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfProgress, setPdfProgress] = useState(0)
  const [pdfFile, setPdfFile] = useState<{ name: string; size: number } | null>(null)
  const reviewRef = useRef<HTMLElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  async function request<T>(path: string, payload?: unknown): Promise<T> {
    const response = await fetch('/api/manage/' + path, { method: payload === undefined ? 'GET' : 'POST', credentials: 'same-origin', headers: payload === undefined ? {} : { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf }, body: payload === undefined ? undefined : JSON.stringify(payload) })
    const value = await response.json()
    if (!response.ok) throw new Error(response.status === 404 ? '세션이 만료되었거나 접근 권한이 없습니다. 초안을 내보낸 후 다시 로그인하세요.' : value.error || '요청에 실패했습니다.')
    return value as T
  }
  async function load() {
    setBusy(true); setErrors([])
    try {
      const value = await request<{ content: unknown; baseSha: string; branch: string; csrf: string; blobEnabled: boolean }>('content')
      setContent(contentSchema.parse(value.content)); setBaseSha(value.baseSha); setBranch(value.branch); setCsrf(value.csrf)
      setBlobEnabled(value.blobEnabled); setUploads([]); setReview(null); setResult(null); setDirty(false); setPdfFile(null)
    } catch (error) { setErrors([error instanceof Error ? error.message : '불러오지 못했습니다.']) } finally { setBusy(false) }
  }
  useEffect(() => { void load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault() }
    window.addEventListener('beforeunload', guard)
    return () => window.removeEventListener('beforeunload', guard)
  }, [dirty])
  useEffect(() => { if (errors.length) errorRef.current?.focus() }, [errors])
  const update = (next: SiteContent) => { setContent(next); setDirty(true); setReview(null); setResult(null); setErrors([]) }
  const updateProject = (index: number, next: SiteContent['projects'][number]) => { if (content) update({ ...content, projects: content.projects.map((item, i) => i === index ? next : item) }) }
  const payload = () => ({
    baseSha, content,
    uploads: uploads.filter((item) => {
      if (!content) return false
      if (item.kind === 'profilePhoto') return true
      const project = content.projects.find((p) => p.id === item.projectId)
      if (!project) return false
      return item.kind === 'projectImage' || item.kind === 'projectLogo' || item.kind === 'projectMockup' || project.screenshots.some((shot) => shot.id === item.screenshotId)
    }).map(({ kind, projectId, screenshotId, data }) => ({ kind, projectId, screenshotId, data })),
  })
  async function reviewChanges() {
    const messages = validationMessages(content)
    if (messages.length) { setErrors(messages); return }
    setBusy(true); setErrors([])
    try { setReview(await request<Review>('review', payload())); requestAnimationFrame(() => reviewRef.current?.focus()) }
    catch (error) { setErrors([error instanceof Error ? error.message : '검토 요청 실패']) } finally { setBusy(false) }
  }
  async function save() {
    if (!review || busy) return
    setBusy(true); setErrors([])
    try { setResult(await request<SaveResult>('save', { ...payload(), reviewToken: review.reviewToken })); setReview(null); setDirty(false) }
    catch (error) { setReview(null); setErrors([error instanceof Error ? error.message : '저장 실패']) } finally { setBusy(false) }
  }
  async function uploadImage(target: { kind: UploadKind; projectId?: string; screenshotId?: string }, checkRatio: number | null, file?: File) {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/avif'].includes(file.type) || file.size > 2 * 1024 * 1024) { setErrors(['정적 PNG·JPEG·WebP·AVIF 2 MB 이하 이미지를 선택하세요.']); return }
    const reader = new FileReader()
    reader.onload = () => {
      const previewUrl = String(reader.result)
      if (checkRatio) {
        const probe = new Image()
        probe.onload = () => {
          const ratio = probe.naturalWidth / probe.naturalHeight
          setImageNotice(Math.abs(ratio - checkRatio) > 0.03 ? '설정한 비율이 아닌 이미지라 공개 화면의 틀 안에서 여백이 생깁니다. 자르지 않고 그대로 표시됩니다.' : '')
        }
        probe.src = previewUrl
      }
      setUploads((current) => [...current.filter((item) => uploadKey(item) !== uploadKey(target)), { ...target, data: previewUrl.split(',')[1], preview: previewUrl }])
      setDirty(true); setReview(null); setResult(null)
    }
    reader.onerror = () => setErrors(['이미지를 읽지 못했습니다.'])
    reader.readAsDataURL(file)
  }
  async function uploadPortfolio(file?: File) {
    if (!file || !content) return
    if (file.type !== 'application/pdf' || file.size > 20 * 1024 * 1024) { setErrors(['PDF 파일(최대 20 MB)만 선택할 수 있습니다.']); return }
    setPdfBusy(true); setPdfProgress(0); setErrors([]); setPdfFile({ name: file.name, size: file.size })
    try {
      const result = await uploadToBlob('portfolio/portfolio.pdf', file, {
        access: 'public', handleUploadUrl: '/api/manage/blob-upload', headers: { 'X-CSRF-Token': csrf },
        onUploadProgress: ({ percentage }) => setPdfProgress(percentage),
      })
      update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, label: content.profile.portfolio.label || file.name.replace(/\.pdf$/i, ''), url: result.url, updatedAt: new Date().toISOString().slice(0, 10), fileSize: `${(file.size / 1024 / 1024).toFixed(1)}MB`, pageCount: undefined } } })
    } catch (error) { setErrors([error instanceof Error ? error.message : 'PDF 업로드에 실패했습니다.']) } finally { setPdfBusy(false) }
  }
  function exportDraft() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload(), null, 2)], { type: 'application/json' }))
    const link = document.createElement('a'); link.href = url; link.download = 'content-draft.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const newId = () => 'item-' + crypto.randomUUID().slice(0, 8)
  const button = (label: string, action: () => void, disabled = false) => <button type="button" onClick={action} disabled={busy || disabled}>{label}</button>
  const previewContent: SiteContent | null = content && {
    ...content,
    profile: { ...content.profile, photo: { ...content.profile.photo, image: uploads.find((item) => item.kind === 'profilePhoto')?.preview || content.profile.photo.image } },
    projects: content.projects.map((project) => ({
      ...project,
      image: uploads.find((item) => item.kind === 'projectImage' && item.projectId === project.id)?.preview || project.image,
      logo: uploads.find((item) => item.kind === 'projectLogo' && item.projectId === project.id)?.preview || project.logo,
      mockup: uploads.find((item) => item.kind === 'projectMockup' && item.projectId === project.id)?.preview || project.mockup,
      screenshots: project.screenshots.map((shot) => ({ ...shot, image: uploads.find((item) => item.kind === 'projectScreenshot' && item.projectId === project.id && item.screenshotId === shot.id)?.preview || shot.image })),
    })),
  }

  return <div className="editor-shell"><header className="editor-header"><div><p className="editor-kicker">개인 콘텐츠 편집</p><h1>콘텐츠 관리</h1><p>기본 브랜치 {branch || '불러오는 중'} · {baseSha.slice(0, 8)}</p></div>{button('로그아웃', () => { if (!dirty || window.confirm('저장하지 않은 초안이 있습니다. 로그아웃할까요?')) void request('logout', {}).then(() => { window.location.href = '/manage' }).catch((error: Error) => setErrors([error.message])) })}</header>
    <div className="editor-notice">변경 내용은 검토 후 GitHub PR로 저장됩니다. PR 병합 전에는 공개 사이트가 바뀌지 않습니다. 비공개 설정은 사이트 노출을 제어하며 Git 저장소의 비밀 보관 기능은 아닙니다. 오픈소스 기여는 작성 계정과 병합 여부를 직접 확인한 뒤에만 공개하세요. 포트폴리오 PDF는 업로드 즉시 추측하기 어려운 공개 URL에 올라가며, 실제 공개 반영은 지금처럼 PR 병합 후입니다.</div>
    {errors.length > 0 && <div className="editor-errors" role="alert" ref={errorRef} tabIndex={-1}><h2>확인해 주세요</h2><ul>{errors.map((message, i) => <li key={i}>{message}</li>)}</ul><a href="/manage">인증 다시 시작</a></div>}
    {busy && <p role="status">처리 중입니다…</p>}
    {!content || !previewContent ? button('다시 불러오기', () => void load()) : <>
      <div className="editor-toolbar">{button(preview ? '편집으로 돌아가기' : '변경 미리보기', () => setPreview(!preview))}{button('최신 내용 다시 불러오기', () => { if (!dirty || window.confirm('로컬 초안을 덮어쓸까요? 필요하면 먼저 초안을 내보내세요.')) void load() })}{button('초안 내보내기', exportDraft)}<span>{dirty ? '저장하지 않은 변경 있음' : '변경 없음'}</span></div>
      {preview ? <section className="editor-preview" aria-label="공개 화면 미리보기">
        <div className="editor-preview-tools"><span>미리보기 폭·언어·테마</span>{button('데스크톱', () => setPreviewMobile(false), false)}{button('390px', () => setPreviewMobile(true), false)}{button('한국어', () => setPreviewLanguage('ko'))}{button('English', () => setPreviewLanguage('en'))}{button('라이트', () => setPreviewTheme('light'))}{button('다크', () => setPreviewTheme('dark'))}<label>화면 <select value={previewProjectId} onChange={(event) => setPreviewProjectId(event.target.value)}><option value="">홈페이지</option><option value="__uses__">전체 기술 (Uses) 페이지</option>{content.projects.filter((item) => item.detailEnabled && item.slug).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label></div>
        <div className={'editor-preview-frame' + (previewMobile ? ' mobile' : '')}>
          {previewProjectId === '__uses__' ? <UsesPage preview content={previewContent} previewLanguage={previewLanguage} previewTheme={previewTheme} /> : previewProjectId && previewContent.projects.find((item) => item.id === previewProjectId)?.slug ? <ProjectDetail preview content={previewContent} slug={previewContent.projects.find((item) => item.id === previewProjectId)?.slug || ''} previewLanguage={previewLanguage} previewTheme={previewTheme} /> : <Site preview content={previewContent} previewLanguage={previewLanguage} previewTheme={previewTheme} />}
        </div>
      </section> : <>
        <nav className="editor-tabs" aria-label="편집 항목">{tabs.map((item) => <button type="button" key={item.key} aria-pressed={tab === item.key} onClick={() => setTab(item.key)}>{item.label}</button>)}</nav>
        <form onSubmit={(event) => { event.preventDefault(); void reviewChanges() }}>
          <h2 className="editor-section-title">{tabs.find((item) => item.key === tab)?.label}</h2>
          <fieldset disabled={busy} className="editor-form">
            <legend className="sr-only">콘텐츠 필드</legend>
            {tab === 'profile' && <>
              <div className="field-grid">{profileFields.map((field) => <Field key={field.key} field={field} value={content.profile[field.key as keyof SiteContent['profile']]} change={(value) => update({ ...content, profile: { ...content.profile, [field.key]: value } })} />)}</div>
              <h3>공개 링크</h3>
              <p>공개 프로필만 등록하세요. 표시 순서는 아래 항목 순서와 같습니다.</p>
              <Collection title="링크" items={content.profile.links ?? []} fields={linkFields} change={(links) => update({ ...content, profile: { ...content.profile, links } })} make={() => ({ id: newId(), published: false, platform: 'other' as const, label: '', labelEn: '', description: '', descriptionEn: '', url: '', icon: 'link' as const })} />
              <div className="upload-field">
                <h3>증명사진</h3>
                {content.profile.photo.image ? <p>현재 사진: {content.profile.photo.image}</p> : <p>사진이 없습니다. 공개 화면에서는 사진 영역이 표시되지 않습니다.</p>}
                <label>사진 업로드<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(event) => void uploadImage({ kind: 'profilePhoto' }, null, event.target.files?.[0])} /></label>
                <Field field={{ key: 'alt', label: '사진 설명 (alt)' }} value={content.profile.photo.alt} change={(value) => update({ ...content, profile: { ...content.profile, photo: { ...content.profile.photo, alt: String(value) } } })} />
                <Field field={{ key: 'altEn', label: '사진 설명 (영어 alt)' }} value={content.profile.photo.altEn ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, photo: { ...content.profile.photo, altEn: String(value) } } })} />
                <p>3:4 세로 사진을 권장합니다. 최대 2 MB. 서버에서 최대 600×800 안에서 비율을 유지해 메타데이터 없는 WebP로 변환합니다. 화면의 3:4 틀에 맞게 중앙이 표시됩니다.</p>
                {uploads.find((item) => item.kind === 'profilePhoto') && <>
                  <p>새 사진 선택됨 · PR 저장 시 반영</p>
                  {button('선택한 사진 취소', () => setUploads(uploads.filter((item) => item.kind !== 'profilePhoto')))}
                </>}
                {content.profile.photo.image && button('사진 빼기', () => update({ ...content, profile: { ...content.profile, photo: { image: '', alt: '' } } }))}
              </div>
              <div className="upload-field">
                <h3>포트폴리오 PDF</h3>
                <p>기본 경로: /portfolio/portfolio.pdf. 공개 폴더의 파일은 준비 중에도 주소를 알면 직접 열 수 있습니다. 실제 비공개 문서를 여기에 두지 마세요.</p>
                <label>공개 상태<select value={content.profile.portfolio.status ?? (content.profile.portfolio.url ? 'published' : 'preparing')} onChange={(event) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, status: event.target.value as 'preparing' | 'published' | 'hidden' } } })}><option value="preparing">준비 중</option><option value="published">공개</option><option value="hidden">숨김</option></select></label>
                <Field field={{ key: 'title', label: '제목 (한국어)' }} value={content.profile.portfolio.title ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, title: String(value) } } })} />
                <Field field={{ key: 'titleEn', label: '제목 (영어)' }} value={content.profile.portfolio.titleEn ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, titleEn: String(value) } } })} />
                <Field field={{ key: 'description', label: '설명 (한국어)' }} value={content.profile.portfolio.description ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, description: String(value) } } })} />
                <Field field={{ key: 'descriptionEn', label: '설명 (영어)' }} value={content.profile.portfolio.descriptionEn ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, descriptionEn: String(value) } } })} />
                <Field field={{ key: 'updatedAt', label: '최근 수정 날짜 (YYYY-MM-DD)' }} value={content.profile.portfolio.updatedAt} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, updatedAt: String(value) } } })} />
                <Field field={{ key: 'fileSize', label: '파일 크기 (예: 11.3MB, 비우면 숨김)' }} value={content.profile.portfolio.fileSize ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, fileSize: String(value) } } })} />
                <Field field={{ key: 'pageCount', label: '쪽수 (선택, 비우면 숨김)', kind: 'number' }} value={content.profile.portfolio.pageCount ?? ''} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, pageCount: value === '' ? undefined : Number(value) } } })} />
                {!blobEnabled ? <p>스토리지 미설정 — 서버에 BLOB_READ_WRITE_TOKEN이 설정되지 않아 PDF 업로드를 사용할 수 없습니다. 나머지 편집 기능은 정상 동작합니다.</p> : <>
                  <label>PDF 업로드<input type="file" accept="application/pdf" disabled={pdfBusy} onChange={(event) => void uploadPortfolio(event.target.files?.[0])} /></label>
                  <p>최대 20 MB. 업로드는 서버를 거치지 않고 Blob 저장소로 바로 전송됩니다.</p>
                  {pdfFile && <p>{pdfFile.name} · {(pdfFile.size / 1024 / 1024).toFixed(1)} MB{pdfBusy ? ` · 업로드 중… ${pdfProgress.toFixed(0)}%` : ' · 업로드 완료'}</p>}
                </>}
                {content.profile.portfolio.url && <>
                  <Field field={{ key: 'label', label: 'PDF 버튼 라벨' }} value={content.profile.portfolio.label} change={(value) => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, label: String(value) } } })} />
                  <p>등록일 {content.profile.portfolio.updatedAt || '—'} · <a href={content.profile.portfolio.url} target="_blank" rel="noopener noreferrer">현재 파일 보기 (새 탭)</a></p>
                  {button('업로드 덮어쓰기 해제 · 기본 경로 사용', () => update({ ...content, profile: { ...content.profile, portfolio: { ...content.profile.portfolio, url: '', fileSize: '11.3MB', pageCount: 11 } } }))}
                  <p>예전에 올린 PDF 파일은 자동으로 지워지지 않습니다.</p>
                </>}
              </div>
            </>}
            {tab === 'projects' && <Collection title="프로젝트" items={content.projects} fields={projectFields} change={(projects) => update({ ...content, projects })} make={() => ({ id: newId(), published: false, name: '', headline: '', headlineEn: '', category: 'main' as const, team: '', role: '', roleEn: '', period: '', status: '', statusEn: '', serviceUrl: '', color: '#dce2f0', technologies: [], work: [], note: '', image: '', imageAlt: '', github: '', screenshots: [], documents: [] })} extra={(project, projectIndex) => <>
              <div className="upload-field"><h3>상세 페이지 이미지</h3><p>기본 파일 경로는 고정입니다. 별도 업로드 시 관리 경로로 대체할 수 있습니다.</p>
                {(project.logo || project.slug) && <img src={uploads.find((item) => item.kind === 'projectLogo' && item.projectId === project.id)?.preview || project.logo || `/images/projects/${project.slug}-logo.png`} alt="로고 미리보기" width="96" height="96" />}
                <label>1:1 로고 업로드<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(event) => void uploadImage({ kind: 'projectLogo', projectId: project.id }, 1, event.target.files?.[0])} /></label>
                {(project.mockup || project.slug) && <img src={uploads.find((item) => item.kind === 'projectMockup' && item.projectId === project.id)?.preview || project.mockup || `/images/projects/${project.slug}-mockup.png`} alt="목업 미리보기" width="320" height="180" />}
                <label>16:9 목업 업로드<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(event) => void uploadImage({ kind: 'projectMockup', projectId: project.id }, 16 / 9, event.target.files?.[0])} /></label>
                {project.slug && button('기본 파일 경로로 재설정', () => { setUploads((items) => items.filter((item) => item.projectId !== project.id || !['projectLogo','projectMockup'].includes(item.kind))); updateProject(projectIndex, { ...project, logo: `/images/projects/${project.slug}-logo.png`, mockup: `/images/projects/${project.slug}-mockup.png` }) })}
              </div>
              <h3>이용 규모와 프로젝트 사실</h3>
              <Collection title="이용 지표" items={project.usageMetrics ?? []} fields={[{key:'id',label:'ID'},{key:'label',label:'지표 이름'},{key:'labelEn',label:'지표 이름 (영어)'},{key:'value',label:'값과 단위'},{key:'valueEn',label:'값과 단위 (영어)'}]} change={(usageMetrics) => updateProject(projectIndex, { ...project, usageMetrics })} make={() => ({ id: newId(), published: false, label: '', labelEn: '', value: '', valueEn: '' })} />
              <Collection title="기타 사실" items={project.facts ?? []} fields={[{key:'id',label:'ID'},{key:'label',label:'항목'},{key:'labelEn',label:'항목 (영어)'},{key:'value',label:'내용'},{key:'valueEn',label:'내용 (영어)'}]} change={(facts) => updateProject(projectIndex, { ...project, facts })} make={() => ({ id: newId(), published: false, label: '', labelEn: '', value: '', valueEn: '' })} />
              <h3>서비스 특징과 기술</h3>
              <Collection title="특징" items={project.highlights ?? []} fields={[{key:'id',label:'ID'},{key:'text',label:'특징'},{key:'textEn',label:'특징 (영어)'}]} change={(highlights) => updateProject(projectIndex, { ...project, highlights })} make={() => ({ id: newId(), published: false, text: '', textEn: '' })} />
              <Collection title="기술 그룹" items={project.technologyGroups ?? []} fields={[{key:'id',label:'ID'},{key:'name',label:'그룹명'},{key:'nameEn',label:'그룹명 (영어)'},{key:'items',label:'기술 (한 줄에 하나)',kind:'list'},{key:'note',label:'범위 설명',kind:'long'},{key:'noteEn',label:'범위 설명 (영어)',kind:'long'}]} change={(technologyGroups) => updateProject(projectIndex, { ...project, technologyGroups })} make={() => ({ id: newId(), published: false, name: '', nameEn: '', items: [], note: '', noteEn: '' })} />
              <h3>서비스 링크</h3><Collection title="링크" items={project.links ?? []} fields={projectLinkFields} change={(links) => updateProject(projectIndex, { ...project, links })} make={() => ({ id: newId(), published: false, type: 'other' as const, label: '', labelEn: '', url: '' })} />
              <h3>주요 기능</h3><Collection title="기능" items={project.features ?? []} fields={[{key:'id',label:'ID'},{key:'title',label:'기능명'},{key:'titleEn',label:'기능명 (영어)'},{key:'description',label:'설명',kind:'long'},{key:'descriptionEn',label:'설명 (영어)',kind:'long'},{key:'icon',label:'아이콘 이름'},{key:'image',label:'선택 이미지 경로'},{key:'imageAlt',label:'이미지 설명'},{key:'imageAltEn',label:'이미지 설명 (영어)'},{key:'status',label:'기능 상태'},{key:'statusEn',label:'기능 상태 (영어)'}]} change={(features) => updateProject(projectIndex, { ...project, features })} make={() => ({ id: newId(), published: false, title: '', titleEn: '', description: '', descriptionEn: '', icon: '', image: '', imageAlt: '', imageAltEn: '', status: '', statusEn: '' })} />
              <h3>추가 미디어</h3><Collection title="미디어" items={project.media ?? []} fields={[{key:'id',label:'ID'},{key:'image',label:'이미지 경로'},{key:'alt',label:'대체 텍스트'},{key:'altEn',label:'대체 텍스트 (영어)'},{key:'caption',label:'캡션'},{key:'captionEn',label:'캡션 (영어)'}]} change={(media) => updateProject(projectIndex, { ...project, media })} make={() => ({ id: newId(), published: false, image: '', alt: '', altEn: '', caption: '', captionEn: '' })} />
              <div className="upload-field">
                {project.image ? <p>현재 이미지: {project.image}</p> : <p>이미지가 없습니다. 공개 화면에서는 이미지 영역 없이 표시됩니다.</p>}
                <label>프로젝트 16:9 이미지 업로드<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(event) => void uploadImage({ kind: 'projectImage', projectId: project.id }, 16 / 9, event.target.files?.[0])} /></label>
                <p>최대 2 MB, 전체 요청 4 MB. 서버에서 최대 1600×900 안에서 비율을 유지해 WebP로 변환합니다(자르지 않음). 위의 이미지 설명(alt)도 입력하세요.</p>
                {uploads.find((item) => item.kind === 'projectImage' && item.projectId === project.id) && <><p>새 이미지 선택됨 · PR 저장 시 반영{imageNotice && ` · ${imageNotice}`}</p>{button('선택한 이미지 취소', () => { setUploads(uploads.filter((item) => !(item.kind === 'projectImage' && item.projectId === project.id))); setImageNotice(''); setReview(null) })}</>}
              </div>
              <div className="upload-field">
                <h3>화면 캡처 (최대 4장)</h3>
                <p>앱 세로 화면, 웹 가로 화면 모두 그대로 올릴 수 있습니다. 서버가 긴 변 1600px 안에서 비율을 유지해 WebP로 변환합니다(자르지 않음).</p>
                <Collection<Screenshot> title="캡처" items={project.screenshots} fields={screenshotFields}
                  change={(screenshots) => update({ ...content, projects: content.projects.map((p, i) => i === projectIndex ? { ...p, screenshots } : p) })}
                  make={() => ({ id: newId(), published: true, image: '', alt: '', caption: '' })}
                  extra={(shot) => <div className="upload-field">
                    {shot.image ? <p>현재 이미지: {shot.image}</p> : <p>이미지가 없습니다.</p>}
                    <label>캡처 이미지 선택<input type="file" accept="image/png,image/jpeg,image/webp,image/avif" onChange={(event) => void uploadImage({ kind: 'projectScreenshot', projectId: project.id, screenshotId: shot.id }, null, event.target.files?.[0])} /></label>
                    {uploads.find((item) => item.kind === 'projectScreenshot' && item.projectId === project.id && item.screenshotId === shot.id) && <p>새 이미지 선택됨 · PR 저장 시 반영</p>}
                  </div>} />
                {project.screenshots.length >= 4 && <p>캡처는 최대 4장까지 추가할 수 있습니다.</p>}
              </div>
              <div className="upload-field">
                <h3>관련 문서</h3>
                <p>Notion 게시 페이지 등 https 링크만 추가할 수 있습니다.</p>
                <Collection<ProjectDocument> title="문서" items={project.documents} fields={documentFields}
                  change={(documents) => update({ ...content, projects: content.projects.map((p, i) => i === projectIndex ? { ...p, documents } : p) })}
                  make={() => ({ id: newId(), published: true, label: '', url: '' })} />
              </div>
            </>} />}
            {tab === 'ways' && <Collection title="항목" items={content.ways} fields={wayFields} change={(ways) => update({ ...content, ways })} make={() => ({ id: newId(), published: false, title: '', sub: '', text: '' })} />}
            {tab === 'openSource' && <div className="field-grid"><Field field={{ key: 'verifiedCount', label: '확인된 병합 PR 수', kind: 'number' }} value={content.openSource.verifiedCount ?? 0} change={(value) => update({ ...content, openSource: { ...content.openSource, verifiedCount: Number(value) } })} /><label className="editor-field"><span>표시 하한</span><select value={content.openSource.displayThreshold ?? '5+'} onChange={(event) => update({ ...content, openSource: { ...content.openSource, displayThreshold: event.target.value as '5+' | '10+' | '20+' | '30+' | '50+' } })}>{['5+','10+','20+','30+','50+'].map((value) => <option key={value} value={value}>{value}</option>)}</select></label><Field field={{ key: 'representativeIds', label: '대표 PR ID (한 줄에 하나)', kind: 'list' }} value={content.openSource.representativeIds ?? []} change={(value) => update({ ...content, openSource: { ...content.openSource, representativeIds: value as string[] } })} /></div>}
            {tab === 'openSource' && <><div className="field-grid"><Field field={{ key: 'checkedAt', label: '공개 기록 확인일 (YYYY-MM-DD)' }} value={content.openSource.checkedAt} change={(value) => update({ ...content, openSource: { ...content.openSource, checkedAt: String(value) } })} /></div><h3>직접 만든 공개 도구</h3><Collection title="공개 도구" items={content.openSource.owned ?? []} fields={[{ key: 'id', label: '고유 ID' }, { key: 'name', label: '이름' }, { key: 'description', label: '설명 (한국어)', kind: 'long' }, { key: 'descriptionEn', label: '설명 (영어)', kind: 'long' }, { key: 'url', label: '저장소 URL', kind: 'url' }]} change={(owned) => update({ ...content, openSource: { ...content.openSource, owned } })} make={() => ({ id: newId(), published: false, name: '', description: '', descriptionEn: '', url: '', links: [] })} extra={(item, index) => <Collection title="배포 링크" items={item.links ?? []} fields={projectLinkFields} change={(links) => update({ ...content, openSource: { ...content.openSource, owned: (content.openSource.owned ?? []).map((current, i) => i === index ? { ...current, links } : current) } })} make={() => ({ id: newId(), published: false, type: 'other' as const, label: '', labelEn: '', url: '' })} />} /><h3>외부 기여</h3><Collection title="기여" items={content.openSource.contributions} fields={contributionFields} change={(contributions) => update({ ...content, openSource: { ...content.openSource, contributions } })} make={() => ({ id: newId(), published: false, name: '', repo: '', number: 1, description: '', descriptionEn: '', status: 'open' as const, url: '' })} /></>}
            {tab === 'activities' && <Collection title="활동" items={content.activities} fields={[{ key: 'id', label: '고유 ID' }, { key: 'period', label: '기간' }, { key: 'title', label: '활동명' }, { key: 'titleEn', label: '활동명 (영어)' }, { key: 'description', label: '설명', kind: 'long' }, { key: 'descriptionEn', label: '설명 (영어)', kind: 'long' }]} change={(activities) => update({ ...content, activities })} make={() => ({ id: newId(), published: false, period: '', title: '', titleEn: '', description: '', descriptionEn: '' })} />}
            {tab === 'now' && <><div className="field-grid"><Field field={{ key: 'nowUpdatedAt', label: '마지막 확인일 (YYYY-MM-DD, 선택)' }} value={content.nowUpdatedAt ?? ''} change={(value) => update({ ...content, nowUpdatedAt: String(value) })} /></div><Collection title="현재 활동" items={content.now ?? []} fields={[{ key: 'id', label: '고유 ID' }, { key: 'title', label: '제목' }, { key: 'titleEn', label: '제목 (영어)' }, { key: 'description', label: '설명', kind: 'long' }, { key: 'descriptionEn', label: '설명 (영어)', kind: 'long' }]} change={(now) => update({ ...content, now })} make={() => ({ id: newId(), published: false, title: '', titleEn: '', description: '', descriptionEn: '' })} /></>}
            {tab === 'about' && content.about && <><div className="field-grid">{(['heading','headingEn','introduction','introductionEn'] as const).map((key) => <Field key={key} field={{key,label:key,kind:key.startsWith('introduction')?'long':undefined}} value={content.about?.[key]} change={(value) => update({...content,about:{...content.about!,[key]:String(value)}})} />)}</div><h3>정체성</h3><Collection title="요소" items={content.about.identity} fields={[{key:'id',label:'ID'},{key:'title',label:'제목'},{key:'titleEn',label:'제목 (영어)'},{key:'description',label:'설명'},{key:'descriptionEn',label:'설명 (영어)'},{key:'icon',label:'아이콘'}]} change={(identity) => update({...content,about:{...content.about!,identity}})} make={() => ({id:newId(),published:false,title:'',titleEn:'',description:'',descriptionEn:'',icon:''})} /><h3>리더십</h3><Collection title="리더십" items={content.about.leadership} fields={[{key:'id',label:'ID'},{key:'title',label:'제목'},{key:'titleEn',label:'제목 (영어)'},{key:'description',label:'설명'},{key:'descriptionEn',label:'설명 (영어)'}]} change={(leadership) => update({...content,about:{...content.about!,leadership}})} make={() => ({id:newId(),published:false,title:'',titleEn:'',description:'',descriptionEn:''})} /></>}
            {tab === 'events' && <Collection title="행사" items={content.events ?? []} fields={[{key:'id',label:'ID'},{key:'year',label:'연도',kind:'number'},{key:'title',label:'행사명'},{key:'titleEn',label:'행사명 (영어)'},{key:'role',label:'참여 형태'},{key:'roleEn',label:'참여 형태 (영어)'},{key:'venue',label:'장소'},{key:'venueEn',label:'장소 (영어)'},{key:'project',label:'연결된 프로젝트 ID (선택, projects 탭의 고유 ID)'},{key:'description',label:'설명'},{key:'descriptionEn',label:'설명 (영어)'},{key:'image',label:'이미지 경로'},{key:'imageAlt',label:'이미지 설명'},{key:'imageAltEn',label:'이미지 설명 (영어)'},{key:'url',label:'외부 링크 URL (프로젝트 ID가 없거나 내부 상세 대신 외부로 보낼 때)',kind:'url'}]} change={(events) => update({...content,events})} make={() => ({id:newId(),published:false,year:new Date().getFullYear(),title:'',titleEn:'',role:'',roleEn:'',venue:'',venueEn:'',project:'',description:'',descriptionEn:'',image:'',imageAlt:'',imageAltEn:'',url:''})} />}
            {tab === 'uses' && <Collection title="도구 분류" items={content.uses ?? []} fields={[{key:'id',label:'ID'},{key:'name',label:'분류명'},{key:'nameEn',label:'분류명 (영어)'}]} change={(uses) => update({...content,uses})} make={() => ({id:newId(),published:false,name:'',nameEn:'',items:[]})} extra={(group, groupIndex) => <Collection title="기술" items={group.items.map((item,index) => typeof item === 'string' ? {id:`legacy-${index}`,published:true,name:item,icon:'semantic:code',featured:index<5} : item)} fields={[{key:'id',label:'ID'},{key:'name',label:'기술명'},{key:'icon',label:'등록된 로고·의미 아이콘',kind:'technologyIcon'},{key:'featured',label:'처음 표시하는 대표 기술 (분류당 최대 5개)',kind:'boolean'}]} change={(items) => update({...content,uses:(content.uses ?? []).map((current,index) => index === groupIndex ? {...current,items} : current)})} make={() => ({id:newId(),published:false,name:'',icon:'semantic:code',featured:false})} /> } />}
            {tab === 'homepageUses' && <><p>홈페이지에 바로 보여줄 대표 기술 분류입니다. 각 항목의 기술 ID는 &apos;전체 기술 (Uses)&apos; 탭에 등록된 기술의 ID와 정확히 일치해야 합니다 (전체 목록과 별도로 로고·이름을 다시 입력하지 않습니다). 승인된 선택은 6개 분류·25개 기술입니다.</p><Collection title="홈페이지 분류" items={content.homepageUses ?? []} fields={[{key:'id',label:'ID'},{key:'name',label:'분류명'},{key:'nameEn',label:'분류명 (영어)'},{key:'itemIds',label:'기술 ID (한 줄에 하나, 전체 기술 탭의 ID와 일치해야 함)',kind:'list'}]} change={(homepageUses) => update({...content,homepageUses})} make={() => ({id:newId(),published:false,name:'',nameEn:'',itemIds:[]})} /></>}
            {tab === 'writing' && <Collection title="글" items={content.writing ?? []} fields={[{ key: 'id', label: '고유 ID' }, { key: 'title', label: '제목' }, { key: 'titleEn', label: '제목 (영어)' }, { key: 'description', label: '설명' }, { key: 'descriptionEn', label: '설명 (영어)' }, { key: 'publishedAt', label: '발행일 (YYYY-MM-DD)' }, { key: 'url', label: '원문 URL', kind: 'url' }]} change={(writing) => update({ ...content, writing })} make={() => ({ id: newId(), published: false, title: '', titleEn: '', description: '', descriptionEn: '', publishedAt: '2026-01-01', url: '' })} />}
            {tab === 'interests' && <Collection title="관심사" items={content.interests ?? []} fields={[{ key: 'id', label: '고유 ID' }, { key: 'title', label: '제목' }, { key: 'titleEn', label: '제목 (영어)' }, { key: 'description', label: '설명' }, { key: 'descriptionEn', label: '설명 (영어)' }, {key:'icon',label:'아이콘'}]} change={(interests) => update({ ...content, interests })} make={() => ({ id: newId(), published: false, title: '', titleEn: '', description: '', descriptionEn: '', icon:'' })} />}
            {tab === 'skills' && <Collection title="기술 분류" items={content.skills} fields={[{ key: 'id', label: '고유 ID' }, { key: 'name', label: '분류명' }, { key: 'items', label: '기술 (한 줄에 하나)', kind: 'list' }]} change={(skills) => update({ ...content, skills })} make={() => ({ id: newId(), published: false, name: '', items: [] })} />}
          </fieldset><div className="editor-save"><button className="primary" type="submit" disabled={busy || !dirty}>변경 내용 검토</button><p>저장 전 입력 검증과 최신 SHA 확인을 수행합니다.</p></div>
        </form>
      </>}
      {review && <section className="review-panel" ref={reviewRef} tabIndex={-1} aria-labelledby="review-title"><h2 id="review-title">저장 전 변경 확인</h2><p>{review.changes.length}개 항목 · 이미지 {review.images.length}개</p>{review.changes.map((change) => <details key={change.path}><summary>{change.path}</summary><div className="diff-columns"><div><h3>변경 전</h3><pre>{change.before}</pre></div><div><h3>변경 후</h3><pre>{change.after}</pre></div></div></details>)}<button className="primary" type="button" disabled={busy} onClick={() => void save()}>확인하고 PR 만들기</button>{button('검토 취소', () => setReview(null))}</section>}
      {result && <section className="save-result" aria-label="저장 결과" role="status"><h2>GitHub 저장 상태</h2><p>{result.message}</p><a className="link underlined" href={result.url} target="_blank" rel="noopener noreferrer">PR #{result.number} 보기 (새 탭)</a>{button('배포 상태 확인', () => { void request<{ phase: string; message: string }>('status?pr=' + result.number).then((status) => setResult({ ...result, ...status })).catch((error: Error) => setErrors([error.message])) })}</section>}
    </>}
  </div>
}
