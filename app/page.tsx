'use client'

import { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'

import {
  HiOutlineDocumentText,
  HiOutlinePhotograph,
  HiOutlineMail,
  HiOutlineSearch,
  HiOutlineDownload,
  HiOutlineRefresh,
  HiOutlineChevronDown,
  HiOutlineChevronRight,
  HiOutlineClock,
  HiOutlineTag,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlineClipboardCopy,
} from 'react-icons/hi'

import {
  FiLayout,
  FiImage,
  FiSend,
  FiX,
  FiCheck,
  FiStar,
  FiTrendingUp,
  FiTarget,
  FiEye,
  FiBookOpen,
  FiHash,
} from 'react-icons/fi'

// ─── Agent IDs ───
const CONTENT_ORCHESTRATOR_ID = '69935a7296cbde6a643c09da'
const VISUAL_ASSET_AGENT_ID = '69935a72d86eaae2873ad319'

// ─── Types ───
interface KeywordItem {
  keyword: string
  relevance: string
}

interface KeySection {
  heading: string
  content: string
}

interface HeadingStructure {
  tag: string
  suggestion: string
}

interface Improvement {
  area: string
  recommendation: string
  priority: string
}

interface KeywordAnalysis {
  primary_keywords: KeywordItem[]
  secondary_keywords: KeywordItem[]
  keyword_density: string
}

interface ContentResponse {
  title: string
  content_type: string
  content_body: string
  meta_description: string
  key_sections: KeySection[]
  call_to_action: string
  word_count: number
  seo_score: number
  readability_grade: string
  keyword_analysis: KeywordAnalysis
  heading_structure: HeadingStructure[]
  improvements: Improvement[]
}

interface VisualResponse {
  graphic_type: string
  description: string
  style_applied: string
  dimensions: string
  usage_suggestions: string
}

interface GeneratedImage {
  file_url: string
  visual_info: VisualResponse
}

interface ProjectHistory {
  id: string
  title: string
  content_type: string
  created_at: string
  seo_score: number
  readability_grade: string
  content: ContentResponse
  images: GeneratedImage[]
}

// ─── Safe JSON Parse ───
function safeParseResult(result: any): any {
  if (!result) return {}
  if (typeof result === 'object' && !Array.isArray(result)) return result
  if (typeof result === 'string') {
    const parsed = parseLLMJson(result)
    if (parsed && typeof parsed === 'object') return parsed
  }
  return {}
}

// ─── Markdown Renderer ───
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-foreground">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-foreground">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-foreground">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm text-foreground/80">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm text-foreground/80">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm text-foreground/80 leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── Sample Data ───
const SAMPLE_CONTENT: ContentResponse = {
  title: '10 Ways AI is Transforming Healthcare in 2025',
  content_type: 'Blog Post',
  content_body:
    '## Introduction\n\nArtificial intelligence is reshaping the healthcare landscape at an unprecedented pace. From predictive diagnostics to personalized treatment plans, AI-driven solutions are improving patient outcomes and streamlining clinical workflows.\n\n## 1. Predictive Diagnostics\n\nMachine learning algorithms now analyze medical imaging with **greater accuracy** than many human radiologists, detecting early signs of cancer, cardiovascular disease, and neurological conditions.\n\n## 2. Personalized Medicine\n\nAI analyzes genomic data alongside patient histories to recommend **tailored treatment protocols**, reducing trial-and-error prescribing and improving recovery rates.\n\n## 3. Virtual Health Assistants\n\nChatbots and virtual assistants powered by natural language processing help patients with appointment scheduling, symptom triage, and medication reminders.\n\n## 4. Drug Discovery\n\nAI dramatically **accelerates drug discovery** by predicting molecular interactions and identifying promising compounds in a fraction of the traditional timeline.\n\n## 5. Remote Patient Monitoring\n\nWearable devices combined with AI analytics enable continuous patient monitoring, alerting healthcare providers to anomalies before they become critical.\n\n## Call to Action\n\nReady to embrace the future of healthcare? **Contact our team** to learn how AI solutions can transform your practice today.',
  meta_description:
    'Discover 10 groundbreaking ways AI is transforming healthcare in 2025, from predictive diagnostics and personalized medicine to drug discovery and remote monitoring.',
  key_sections: [
    { heading: 'Predictive Diagnostics', content: 'ML algorithms analyzing medical imaging with superior accuracy for early disease detection.' },
    { heading: 'Personalized Medicine', content: 'Genomic data analysis for tailored treatment protocols and improved recovery rates.' },
    { heading: 'Virtual Health Assistants', content: 'NLP-powered chatbots for patient scheduling, triage, and medication management.' },
    { heading: 'Drug Discovery', content: 'Accelerated compound identification through molecular interaction prediction.' },
    { heading: 'Remote Patient Monitoring', content: 'Wearable-AI integration for continuous health monitoring and early alerts.' },
  ],
  call_to_action: 'Contact our team to learn how AI solutions can transform your practice today.',
  word_count: 1247,
  seo_score: 87,
  readability_grade: 'B+',
  keyword_analysis: {
    primary_keywords: [
      { keyword: 'AI healthcare', relevance: 'High' },
      { keyword: 'artificial intelligence medicine', relevance: 'High' },
      { keyword: 'healthcare technology 2025', relevance: 'Medium' },
    ],
    secondary_keywords: [
      { keyword: 'predictive diagnostics', relevance: 'Medium' },
      { keyword: 'personalized medicine AI', relevance: 'Medium' },
      { keyword: 'drug discovery AI', relevance: 'Low' },
    ],
    keyword_density: '2.4%',
  },
  heading_structure: [
    { tag: 'H1', suggestion: '10 Ways AI is Transforming Healthcare in 2025' },
    { tag: 'H2', suggestion: 'Predictive Diagnostics' },
    { tag: 'H2', suggestion: 'Personalized Medicine' },
    { tag: 'H2', suggestion: 'Virtual Health Assistants' },
  ],
  improvements: [
    { area: 'Internal Linking', recommendation: 'Add 3-5 internal links to related healthcare and AI content pages.', priority: 'High' },
    { area: 'Image Alt Text', recommendation: 'Include descriptive alt text for all images with primary keywords.', priority: 'Medium' },
    { area: 'Meta Description', recommendation: 'Consider shortening to under 155 characters for optimal SERP display.', priority: 'Low' },
    { area: 'Schema Markup', recommendation: 'Add Article schema and FAQ schema for enhanced rich snippets.', priority: 'Medium' },
  ],
}

const SAMPLE_IMAGES: GeneratedImage[] = [
  {
    file_url: 'https://placehold.co/1200x630/F97316/FFFFFF?text=AI+Healthcare+Hero',
    visual_info: {
      graphic_type: 'Hero Image',
      description: 'A vibrant hero banner featuring futuristic healthcare imagery with AI elements',
      style_applied: 'Modern gradient with clean typography',
      dimensions: '1200x630',
      usage_suggestions: 'Use as the main blog post hero image or OpenGraph social share image',
    },
  },
]

// ─── Sidebar Nav Item ───
function NavItem({
  icon,
  label,
  active,
  onClick,
  collapsed,
  badge,
}: {
  icon: React.ReactNode
  label: string
  active: boolean
  onClick: () => void
  collapsed: boolean
  badge?: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-200',
        collapsed ? 'px-3 py-3 justify-center' : 'px-4 py-3',
        active
          ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20'
          : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
      )}
    >
      {icon}
      {!collapsed && <span className="flex-1 text-left">{label}</span>}
      {!collapsed && badge !== undefined && badge > 0 && (
        <span className={cn('text-xs px-2 py-0.5 rounded-full font-semibold', active ? 'bg-white/20 text-primary-foreground' : 'bg-muted text-muted-foreground')}>
          {badge}
        </span>
      )}
    </button>
  )
}

// ─── SEO Score Ring ───
function SeoScoreRing({ score }: { score: number }) {
  const safeScore = typeof score === 'number' ? score : 0
  const color = safeScore >= 80 ? 'text-green-500' : safeScore >= 60 ? 'text-yellow-500' : 'text-red-500'
  const bgColor = safeScore >= 80 ? 'bg-green-500/10' : safeScore >= 60 ? 'bg-yellow-500/10' : 'bg-red-500/10'
  const circumference = 2 * Math.PI * 36
  const offset = circumference - (safeScore / 100) * circumference

  return (
    <div className={cn('relative flex items-center justify-center w-24 h-24 rounded-full', bgColor)}>
      <svg className="absolute w-20 h-20 -rotate-90" viewBox="0 0 80 80">
        <circle cx="40" cy="40" r="36" fill="none" stroke="currentColor" strokeWidth="5" className="text-muted/50" />
        <circle
          cx="40"
          cy="40"
          r="36"
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className={color}
        />
      </svg>
      <div className="text-center z-10">
        <span className={cn('text-2xl font-bold', color)}>{safeScore}</span>
        <span className="block text-[10px] text-muted-foreground font-medium">/ 100</span>
      </div>
    </div>
  )
}

// ─── Priority Badge ───
function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority ?? '').toLowerCase()
  const variant = p === 'high' ? 'destructive' : p === 'medium' ? 'secondary' : 'outline'
  return (
    <Badge variant={variant as any} className="text-xs capitalize">
      {priority ?? 'N/A'}
    </Badge>
  )
}

// ─── Keyword Chip ───
function KeywordChip({ keyword, onRemove }: { keyword: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
      <FiHash className="w-3 h-3" />
      {keyword}
      <button onClick={onRemove} className="ml-0.5 hover:text-destructive transition-colors">
        <FiX className="w-3 h-3" />
      </button>
    </span>
  )
}

// ─── Loading Skeleton ───
function ContentSkeleton() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <Skeleton className="h-4 w-full" />
      <div className="h-4" />
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <div className="h-4" />
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  )
}

// ─── Main Page ───
export default function Page() {
  // Navigation
  const [activeView, setActiveView] = useState<'workspace' | 'history'>('workspace')
  const [contentType, setContentType] = useState('blog')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false)

  // Brief form state
  const [topic, setTopic] = useState('')
  const [audience, setAudience] = useState('')
  const [tone, setTone] = useState('')
  const [keyMessages, setKeyMessages] = useState('')
  const [keywords, setKeywords] = useState<string[]>([])
  const [keywordInput, setKeywordInput] = useState('')

  // Content generation state
  const [contentLoading, setContentLoading] = useState(false)
  const [contentError, setContentError] = useState<string | null>(null)
  const [generatedContent, setGeneratedContent] = useState<ContentResponse | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Visual asset state
  const [showVisualStudio, setShowVisualStudio] = useState(false)
  const [graphicType, setGraphicType] = useState('hero')
  const [styleNotes, setStyleNotes] = useState('')
  const [imageLoading, setImageLoading] = useState(false)
  const [imageError, setImageError] = useState<string | null>(null)
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([])

  // SEO panel toggle
  const [seoExpanded, setSeoExpanded] = useState(true)
  const [improvementsOpen, setImprovementsOpen] = useState(true)

  // Copy feedback
  const [copied, setCopied] = useState(false)

  // Project history
  const [projectHistory, setProjectHistory] = useState<ProjectHistory[]>([])

  // Load history from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('mcc_project_history')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) setProjectHistory(parsed)
      }
    } catch {
      // ignore
    }
  }, [])

  // Save history to localStorage
  const saveHistory = useCallback((history: ProjectHistory[]) => {
    setProjectHistory(history)
    try {
      localStorage.setItem('mcc_project_history', JSON.stringify(history))
    } catch {
      // ignore
    }
  }, [])

  // Current display data (sample or real)
  const displayContent = showSampleData && !generatedContent ? SAMPLE_CONTENT : generatedContent
  const displayImages = showSampleData && generatedImages.length === 0 ? SAMPLE_IMAGES : generatedImages

  // Keyword input handler
  const handleKeywordKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && keywordInput.trim()) {
      e.preventDefault()
      if (!keywords.includes(keywordInput.trim())) {
        setKeywords(prev => [...prev, keywordInput.trim()])
      }
      setKeywordInput('')
    }
  }

  const removeKeyword = (kw: string) => {
    setKeywords(prev => prev.filter(k => k !== kw))
  }

  // Content type label map
  const contentTypeLabels: Record<string, string> = {
    blog: 'Blog Post',
    social: 'Social Media Post',
    email: 'Email Campaign',
  }

  // Generate Content
  const handleGenerateContent = async () => {
    if (!topic.trim()) {
      setContentError('Please enter a topic to generate content.')
      return
    }

    setContentLoading(true)
    setContentError(null)
    setActiveAgentId(CONTENT_ORCHESTRATOR_ID)

    const message = `Content Type: ${contentTypeLabels[contentType] ?? contentType}
Topic: ${topic}
Target Audience: ${audience || 'General Consumers'}
Tone: ${tone || 'Professional'}
Key Messages: ${keyMessages || 'None specified'}
Keywords: ${keywords.length > 0 ? keywords.join(', ') : 'None specified'}

Please create a comprehensive ${contentTypeLabels[contentType] ?? contentType} with full SEO optimization. Include title, content_body with markdown formatting, meta_description, key_sections, call_to_action, word_count, seo_score (0-100), readability_grade, keyword_analysis with primary and secondary keywords, heading_structure, and improvements.`

    try {
      const result = await callAIAgent(message, CONTENT_ORCHESTRATOR_ID)

      if (result.success) {
        let parsed = safeParseResult(result?.response?.result)
        if (parsed?.result && typeof parsed.result === 'object') {
          parsed = parsed.result
        }
        setGeneratedContent(parsed as ContentResponse)
        setContentError(null)
      } else {
        setContentError(result?.error ?? result?.response?.message ?? 'Failed to generate content. Please try again.')
      }
    } catch {
      setContentError('Network error. Please check your connection and try again.')
    } finally {
      setContentLoading(false)
      setActiveAgentId(null)
    }
  }

  // Generate Visual Assets
  const handleGenerateGraphics = async () => {
    const content = displayContent
    if (!content) return

    setShowVisualStudio(true)
    setImageLoading(true)
    setImageError(null)
    setActiveAgentId(VISUAL_ASSET_AGENT_ID)

    const graphicTypeLabels: Record<string, string> = {
      hero: 'Hero Image',
      social: 'Social Card',
      banner: 'Email Banner',
    }

    const message = `Create a ${graphicTypeLabels[graphicType] ?? graphicType} for this content:
Title: ${content?.title ?? topic}
Topic: ${topic || content?.title || 'Marketing Content'}
Style: ${styleNotes || 'Modern, clean, professional with warm sunset tones'}
Content Type: ${content?.content_type ?? contentTypeLabels[contentType] ?? contentType}
Description: ${content?.meta_description ?? ''}

Generate a visually appealing marketing graphic.`

    try {
      const result = await callAIAgent(message, VISUAL_ASSET_AGENT_ID)

      if (result.success) {
        const files = Array.isArray(result?.module_outputs?.artifact_files)
          ? result.module_outputs!.artifact_files
          : []

        let visualInfo = safeParseResult(result?.response?.result) as VisualResponse

        const newImages: GeneratedImage[] = files.map(f => ({
          file_url: f?.file_url ?? '',
          visual_info: visualInfo,
        }))

        if (newImages.length === 0 && visualInfo?.description) {
          newImages.push({
            file_url: '',
            visual_info: visualInfo,
          })
        }

        setGeneratedImages(prev => [...prev, ...newImages])
        setImageError(null)
      } else {
        setImageError(result?.error ?? 'Failed to generate graphics. Please try again.')
      }
    } catch {
      setImageError('Network error. Please try again.')
    } finally {
      setImageLoading(false)
      setActiveAgentId(null)
    }
  }

  // Save Project
  const handleSaveProject = () => {
    const content = displayContent
    if (!content) return

    const project: ProjectHistory = {
      id: `proj_${Date.now()}`,
      title: content?.title ?? 'Untitled Project',
      content_type: content?.content_type ?? contentTypeLabels[contentType] ?? 'Blog Post',
      created_at: new Date().toISOString(),
      seo_score: content?.seo_score ?? 0,
      readability_grade: content?.readability_grade ?? 'N/A',
      content: content,
      images: displayImages,
    }

    const newHistory = [project, ...projectHistory].slice(0, 50)
    saveHistory(newHistory)
  }

  // Load Project
  const handleLoadProject = (project: ProjectHistory) => {
    setGeneratedContent(project.content)
    setGeneratedImages(project.images ?? [])
    setShowVisualStudio((project.images?.length ?? 0) > 0)
    setActiveView('workspace')
  }

  // Delete Project
  const handleDeleteProject = (id: string) => {
    const newHistory = projectHistory.filter(p => p.id !== id)
    saveHistory(newHistory)
  }

  // Copy to clipboard
  const handleCopyContent = async () => {
    const content = displayContent
    if (!content?.content_body) return
    try {
      await navigator.clipboard.writeText(content.content_body)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
    }
  }

  // Fill sample inputs
  useEffect(() => {
    if (showSampleData && !generatedContent && !topic) {
      setTopic('10 Ways AI is Transforming Healthcare in 2025')
      setAudience('Healthcare Executives')
      setTone('Professional')
      setKeyMessages('AI is revolutionizing diagnostics, treatment planning, and patient care delivery. Early adoption leads to competitive advantages.')
      setKeywords(['AI healthcare', 'medical AI', 'healthcare technology'])
    }
  }, [showSampleData, generatedContent, topic])

  return (
    <TooltipProvider>
      <div className="flex h-screen bg-background font-sans tracking-tight overflow-hidden" style={{ background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)' }}>
        {/* ── Sidebar ── */}
        <aside className={cn('flex flex-col border-r border-border bg-card/75 backdrop-blur-md transition-all duration-300 shrink-0', sidebarCollapsed ? 'w-16' : 'w-64')}>
          {/* Sidebar Header */}
          <div className="flex items-center gap-3 px-4 py-5 border-b border-border">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/25 shrink-0">
                  <FiLayout className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-sm font-bold text-foreground truncate">Command Center</h1>
                  <p className="text-[10px] text-muted-foreground font-medium">Marketing Suite</p>
                </div>
              </div>
            )}
            {sidebarCollapsed && (
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md shadow-primary/25 mx-auto shrink-0">
                <FiLayout className="w-5 h-5 text-primary-foreground" />
              </div>
            )}
          </div>

          {/* Toggle Collapse */}
          <button onClick={() => setSidebarCollapsed(prev => !prev)} className="mx-3 mt-3 p-1.5 rounded-lg hover:bg-secondary transition-colors text-muted-foreground flex items-center justify-center">
            {sidebarCollapsed ? <HiOutlineChevronRight className="w-4 h-4" /> : <HiOutlineChevronDown className="w-4 h-4" />}
          </button>

          {/* Nav Items */}
          <ScrollArea className="flex-1 px-3 py-3">
            <div className="space-y-1">
              {!sidebarCollapsed && <p className="px-4 py-2 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Content</p>}
              <NavItem
                icon={<HiOutlineDocumentText className="w-5 h-5 shrink-0" />}
                label="Blog Posts"
                active={activeView === 'workspace' && contentType === 'blog'}
                onClick={() => { setActiveView('workspace'); setContentType('blog') }}
                collapsed={sidebarCollapsed}
              />
              <NavItem
                icon={<FiSend className="w-5 h-5 shrink-0" />}
                label="Social Media"
                active={activeView === 'workspace' && contentType === 'social'}
                onClick={() => { setActiveView('workspace'); setContentType('social') }}
                collapsed={sidebarCollapsed}
              />
              <NavItem
                icon={<HiOutlineMail className="w-5 h-5 shrink-0" />}
                label="Email Campaigns"
                active={activeView === 'workspace' && contentType === 'email'}
                onClick={() => { setActiveView('workspace'); setContentType('email') }}
                collapsed={sidebarCollapsed}
              />

              <Separator className="my-4" />
              {!sidebarCollapsed && <p className="px-4 py-2 text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">Projects</p>}
              <NavItem
                icon={<HiOutlineClock className="w-5 h-5 shrink-0" />}
                label="Project History"
                active={activeView === 'history'}
                onClick={() => setActiveView('history')}
                collapsed={sidebarCollapsed}
                badge={projectHistory.length}
              />
            </div>
          </ScrollArea>

          {/* Agent Status Footer */}
          {!sidebarCollapsed && (
            <div className="border-t border-border p-3 space-y-2">
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold px-1">Agents</p>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs">
                  <span className={cn('w-2 h-2 rounded-full shrink-0', activeAgentId === CONTENT_ORCHESTRATOR_ID ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/30')} />
                  <span className="text-muted-foreground truncate">Content Orchestrator</span>
                </div>
                <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs">
                  <span className={cn('w-2 h-2 rounded-full shrink-0', activeAgentId === VISUAL_ASSET_AGENT_ID ? 'bg-green-400 animate-pulse' : 'bg-muted-foreground/30')} />
                  <span className="text-muted-foreground truncate">Visual Asset Agent</span>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* ── Main Area ── */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top Bar */}
          <header className="flex items-center justify-between px-6 py-4 border-b border-border bg-card/50 backdrop-blur-md shrink-0">
            <div>
              <h2 className="text-lg font-bold text-foreground">
                {activeView === 'history' ? 'Project History' : 'Marketing Workspace'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeView === 'history'
                  ? `${projectHistory.length} saved project${projectHistory.length !== 1 ? 's' : ''}`
                  : `Creating ${contentTypeLabels[contentType] ?? contentType} content`}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground font-medium cursor-pointer">
                  Sample Data
                </Label>
                <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
              </div>
              {activeView === 'workspace' && displayContent && (
                <Button variant="outline" size="sm" onClick={handleSaveProject} className="text-xs gap-1.5">
                  <FiCheck className="w-3.5 h-3.5" />
                  Save Project
                </Button>
              )}
            </div>
          </header>

          {/* Content Area */}
          <ScrollArea className="flex-1">
            {activeView === 'history' ? (
              /* ── Project History View ── */
              <div className="p-6">
                {projectHistory.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                      <HiOutlineClock className="w-8 h-8 text-muted-foreground/50" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">No Projects Yet</h3>
                    <p className="text-sm text-muted-foreground max-w-sm">
                      Generate content in the workspace and save projects here for easy access later.
                    </p>
                    <Button className="mt-6" onClick={() => setActiveView('workspace')}>
                      <HiOutlinePencil className="w-4 h-4 mr-2" />
                      Start Creating
                    </Button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {projectHistory.map(project => (
                      <Card key={project.id} className="bg-card/75 backdrop-blur-md border-white/[0.18] shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer group" onClick={() => handleLoadProject(project)}>
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <Badge variant="secondary" className="text-[10px] mb-2">
                              {project.content_type}
                            </Badge>
                            <button
                              onClick={e => { e.stopPropagation(); handleDeleteProject(project.id) }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                            >
                              <HiOutlineTrash className="w-4 h-4" />
                            </button>
                          </div>
                          <CardTitle className="text-sm leading-snug line-clamp-2">{project.title}</CardTitle>
                          <CardDescription className="text-xs">
                            {new Date(project.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1">
                              <FiTrendingUp className={cn('w-3.5 h-3.5', (project.seo_score ?? 0) >= 80 ? 'text-green-500' : (project.seo_score ?? 0) >= 60 ? 'text-yellow-500' : 'text-red-500')} />
                              <span className="text-xs font-semibold">{project.seo_score ?? 0}</span>
                            </div>
                            <Badge variant="outline" className="text-[10px]">
                              {project.readability_grade ?? 'N/A'}
                            </Badge>
                            {(project.images?.length ?? 0) > 0 && (
                              <Badge variant="outline" className="text-[10px] gap-1">
                                <FiImage className="w-3 h-3" />
                                {project.images.length}
                              </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* ── Workspace View ── */
              <div className="p-6 space-y-6">
                {/* Content Type Tabs */}
                <Tabs value={contentType} onValueChange={setContentType}>
                  <TabsList className="bg-card/75 backdrop-blur-md border border-white/[0.18] shadow-sm">
                    <TabsTrigger value="blog" className="gap-1.5 text-xs">
                      <HiOutlineDocumentText className="w-4 h-4" />
                      Blog Post
                    </TabsTrigger>
                    <TabsTrigger value="social" className="gap-1.5 text-xs">
                      <FiSend className="w-4 h-4" />
                      Social Media
                    </TabsTrigger>
                    <TabsTrigger value="email" className="gap-1.5 text-xs">
                      <HiOutlineMail className="w-4 h-4" />
                      Email Campaign
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                  {/* ── Brief Form (Left) ── */}
                  <div className="lg:col-span-2 space-y-4">
                    <Card className="bg-card/75 backdrop-blur-md border-white/[0.18] shadow-md">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <HiOutlinePencil className="w-4 h-4 text-primary" />
                          Content Brief
                        </CardTitle>
                        <CardDescription className="text-xs">Define your content requirements</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Topic */}
                        <div className="space-y-1.5">
                          <Label htmlFor="topic" className="text-xs font-medium">
                            Topic *
                          </Label>
                          <Input
                            id="topic"
                            placeholder="e.g., AI in Healthcare, Marketing Trends 2025"
                            value={topic}
                            onChange={e => setTopic(e.target.value)}
                            className="bg-background/50"
                          />
                        </div>

                        {/* Audience */}
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Target Audience</Label>
                          <Select value={audience} onValueChange={setAudience}>
                            <SelectTrigger className="bg-background/50">
                              <SelectValue placeholder="Select audience" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Healthcare Executives">Healthcare Executives</SelectItem>
                              <SelectItem value="Tech Professionals">Tech Professionals</SelectItem>
                              <SelectItem value="Small Business Owners">Small Business Owners</SelectItem>
                              <SelectItem value="General Consumers">General Consumers</SelectItem>
                              <SelectItem value="Marketing Professionals">Marketing Professionals</SelectItem>
                              <SelectItem value="Students & Educators">Students &amp; Educators</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Tone */}
                        <div className="space-y-1.5">
                          <Label className="text-xs font-medium">Tone</Label>
                          <Select value={tone} onValueChange={setTone}>
                            <SelectTrigger className="bg-background/50">
                              <SelectValue placeholder="Select tone" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Professional">Professional</SelectItem>
                              <SelectItem value="Casual">Casual</SelectItem>
                              <SelectItem value="Inspirational">Inspirational</SelectItem>
                              <SelectItem value="Educational">Educational</SelectItem>
                              <SelectItem value="Persuasive">Persuasive</SelectItem>
                              <SelectItem value="Conversational">Conversational</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Key Messages */}
                        <div className="space-y-1.5">
                          <Label htmlFor="key-messages" className="text-xs font-medium">
                            Key Messages
                          </Label>
                          <Textarea
                            id="key-messages"
                            placeholder="Main points you want to convey..."
                            value={keyMessages}
                            onChange={e => setKeyMessages(e.target.value)}
                            rows={3}
                            className="bg-background/50 resize-none"
                          />
                        </div>

                        {/* Keywords */}
                        <div className="space-y-1.5">
                          <Label htmlFor="keywords" className="text-xs font-medium">
                            Keywords
                          </Label>
                          <Input
                            id="keywords"
                            placeholder="Type a keyword and press Enter"
                            value={keywordInput}
                            onChange={e => setKeywordInput(e.target.value)}
                            onKeyDown={handleKeywordKeyDown}
                            className="bg-background/50"
                          />
                          {keywords.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {keywords.map(kw => (
                                <KeywordChip key={kw} keyword={kw} onRemove={() => removeKeyword(kw)} />
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Error Display */}
                        {contentError && (
                          <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-xs text-destructive font-medium">
                            {contentError}
                          </div>
                        )}

                        {/* Generate Button */}
                        <Button
                          onClick={handleGenerateContent}
                          disabled={contentLoading || !topic.trim()}
                          className="w-full gap-2 shadow-md shadow-primary/20"
                        >
                          {contentLoading ? (
                            <>
                              <HiOutlineRefresh className="w-4 h-4 animate-spin" />
                              Generating Content...
                            </>
                          ) : (
                            <>
                              <FiStar className="w-4 h-4" />
                              Generate Content
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>

                    {/* SEO Score Card */}
                    {displayContent && (
                      <Card className="bg-card/75 backdrop-blur-md border-white/[0.18] shadow-md">
                        <Collapsible open={seoExpanded} onOpenChange={setSeoExpanded}>
                          <CollapsibleTrigger asChild>
                            <CardHeader className="pb-3 cursor-pointer hover:bg-secondary/30 rounded-t-xl transition-colors">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <FiTrendingUp className="w-4 h-4 text-primary" />
                                  SEO Analysis
                                </CardTitle>
                                <HiOutlineChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', seoExpanded && 'rotate-180')} />
                              </div>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent className="space-y-4">
                              {/* Score Ring + Stats */}
                              <div className="flex items-center gap-6">
                                <SeoScoreRing score={displayContent?.seo_score ?? 0} />
                                <div className="space-y-2.5 flex-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Readability</span>
                                    <Badge variant="secondary" className="text-xs font-semibold">
                                      {displayContent?.readability_grade ?? 'N/A'}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Keyword Density</span>
                                    <Badge variant="secondary" className="text-xs font-semibold">
                                      {displayContent?.keyword_analysis?.keyword_density ?? 'N/A'}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span className="text-xs text-muted-foreground">Word Count</span>
                                    <Badge variant="secondary" className="text-xs font-semibold">
                                      {displayContent?.word_count ?? 0}
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              <Separator />

                              {/* Meta Description */}
                              <div>
                                <p className="text-xs font-semibold text-foreground mb-1.5 flex items-center gap-1.5">
                                  <HiOutlineSearch className="w-3.5 h-3.5 text-primary" />
                                  Meta Description
                                </p>
                                <p className="text-xs text-muted-foreground leading-relaxed bg-background/50 rounded-lg p-3 border border-border/50">
                                  {displayContent?.meta_description ?? 'No meta description generated.'}
                                </p>
                              </div>

                              {/* Primary Keywords */}
                              <div>
                                <p className="text-xs font-semibold text-foreground mb-2">Primary Keywords</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(displayContent?.keyword_analysis?.primary_keywords) &&
                                    displayContent.keyword_analysis.primary_keywords.map((kw, i) => (
                                      <Tooltip key={i}>
                                        <TooltipTrigger>
                                          <Badge variant="default" className="text-[10px] cursor-help">
                                            {kw?.keyword ?? 'N/A'}
                                          </Badge>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p className="text-xs">Relevance: {kw?.relevance ?? 'N/A'}</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    ))}
                                </div>
                              </div>

                              {/* Secondary Keywords */}
                              <div>
                                <p className="text-xs font-semibold text-foreground mb-2">Secondary Keywords</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {Array.isArray(displayContent?.keyword_analysis?.secondary_keywords) &&
                                    displayContent.keyword_analysis.secondary_keywords.map((kw, i) => (
                                      <Tooltip key={i}>
                                        <TooltipTrigger>
                                          <Badge variant="outline" className="text-[10px] cursor-help">
                                            {kw?.keyword ?? 'N/A'}
                                          </Badge>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                          <p className="text-xs">Relevance: {kw?.relevance ?? 'N/A'}</p>
                                        </TooltipContent>
                                      </Tooltip>
                                    ))}
                                </div>
                              </div>

                              <Separator />

                              {/* Heading Structure */}
                              <div>
                                <p className="text-xs font-semibold text-foreground mb-2">Heading Structure</p>
                                <div className="space-y-1">
                                  {Array.isArray(displayContent?.heading_structure) &&
                                    displayContent.heading_structure.map((h, i) => (
                                      <div key={i} className="flex items-center gap-2 text-xs">
                                        <Badge variant="outline" className="text-[10px] font-mono w-8 justify-center shrink-0">
                                          {h?.tag ?? ''}
                                        </Badge>
                                        <span className="text-muted-foreground truncate">{h?.suggestion ?? ''}</span>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            </CardContent>
                          </CollapsibleContent>
                        </Collapsible>
                      </Card>
                    )}
                  </div>

                  {/* ── Content Editor Panel (Right) ── */}
                  <div className="lg:col-span-3 space-y-4">
                    {/* Content Output */}
                    <Card className="bg-card/75 backdrop-blur-md border-white/[0.18] shadow-md">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base flex items-center gap-2">
                            <FiBookOpen className="w-4 h-4 text-primary" />
                            <span className="truncate">{displayContent ? (displayContent?.title ?? 'Generated Content') : 'Content Preview'}</span>
                          </CardTitle>
                          {displayContent && (
                            <div className="flex items-center gap-2 shrink-0">
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button variant="ghost" size="sm" onClick={handleCopyContent} className="h-8 w-8 p-0">
                                    {copied ? <FiCheck className="w-4 h-4 text-green-500" /> : <HiOutlineClipboardCopy className="w-4 h-4" />}
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>{copied ? 'Copied!' : 'Copy content'}</TooltipContent>
                              </Tooltip>
                              <Badge variant="secondary" className="text-[10px]">
                                {displayContent?.content_type ?? contentTypeLabels[contentType]}
                              </Badge>
                            </div>
                          )}
                        </div>
                        {displayContent?.meta_description && (
                          <CardDescription className="text-xs mt-1 leading-relaxed">
                            {displayContent.meta_description}
                          </CardDescription>
                        )}
                      </CardHeader>
                      <CardContent>
                        {contentLoading ? (
                          <ContentSkeleton />
                        ) : displayContent ? (
                          <div className="space-y-6">
                            {/* Main Content Body */}
                            <div className="max-w-none">
                              {renderMarkdown(displayContent?.content_body ?? '')}
                            </div>

                            {/* Key Sections */}
                            {Array.isArray(displayContent?.key_sections) && displayContent.key_sections.length > 0 && (
                              <>
                                <Separator />
                                <div>
                                  <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                                    <HiOutlineTag className="w-4 h-4 text-primary" />
                                    Key Sections
                                  </h3>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {displayContent.key_sections.map((section, i) => (
                                      <div key={i} className="rounded-xl bg-background/50 border border-border/50 p-3 space-y-1">
                                        <p className="text-xs font-semibold text-foreground">{section?.heading ?? ''}</p>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{section?.content ?? ''}</p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </>
                            )}

                            {/* Call to Action */}
                            {displayContent?.call_to_action && (
                              <>
                                <Separator />
                                <div className="rounded-xl bg-primary/5 border border-primary/20 p-4">
                                  <p className="text-xs font-semibold text-primary mb-1 flex items-center gap-1.5">
                                    <FiTarget className="w-3.5 h-3.5" />
                                    Call to Action
                                  </p>
                                  <p className="text-sm text-foreground leading-relaxed">
                                    {displayContent.call_to_action}
                                  </p>
                                </div>
                              </>
                            )}

                            {/* Generate Graphics CTA */}
                            {!showVisualStudio && (
                              <div className="pt-2">
                                <Button
                                  variant="outline"
                                  onClick={() => setShowVisualStudio(true)}
                                  className="w-full gap-2 border-primary/30 text-primary hover:bg-primary/5"
                                >
                                  <FiImage className="w-4 h-4" />
                                  Generate Graphics
                                </Button>
                              </div>
                            )}
                          </div>
                        ) : (
                          /* Empty State */
                          <div className="flex flex-col items-center justify-center py-16 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                              <HiOutlineDocumentText className="w-8 h-8 text-primary/50" />
                            </div>
                            <h3 className="text-base font-semibold text-foreground mb-2">
                              Ready to Create
                            </h3>
                            <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                              Fill out the content brief on the left and click &quot;Generate Content&quot; to create SEO-optimized {contentTypeLabels[contentType]?.toLowerCase() ?? 'content'} powered by AI.
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Improvements / Suggestions */}
                    {displayContent && Array.isArray(displayContent?.improvements) && displayContent.improvements.length > 0 && (
                      <Card className="bg-card/75 backdrop-blur-md border-white/[0.18] shadow-md">
                        <Collapsible open={improvementsOpen} onOpenChange={setImprovementsOpen}>
                          <CollapsibleTrigger asChild>
                            <CardHeader className="pb-3 cursor-pointer hover:bg-secondary/30 rounded-t-xl transition-colors">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <FiEye className="w-4 h-4 text-primary" />
                                  Improvement Suggestions
                                  <Badge variant="secondary" className="text-[10px] ml-1">
                                    {displayContent.improvements.length}
                                  </Badge>
                                </CardTitle>
                                <HiOutlineChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', improvementsOpen && 'rotate-180')} />
                              </div>
                            </CardHeader>
                          </CollapsibleTrigger>
                          <CollapsibleContent>
                            <CardContent className="space-y-3 pt-0">
                              {displayContent.improvements.map((imp, i) => (
                                <div key={i} className="rounded-xl bg-background/50 border border-border/50 p-3 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <p className="text-xs font-semibold text-foreground">{imp?.area ?? 'General'}</p>
                                    <PriorityBadge priority={imp?.priority ?? ''} />
                                  </div>
                                  <p className="text-xs text-muted-foreground leading-relaxed">
                                    {imp?.recommendation ?? ''}
                                  </p>
                                </div>
                              ))}
                            </CardContent>
                          </CollapsibleContent>
                        </Collapsible>
                      </Card>
                    )}

                    {/* ── Visual Asset Studio ── */}
                    {showVisualStudio && (
                      <Card className="bg-card/75 backdrop-blur-md border-white/[0.18] shadow-md">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-base flex items-center gap-2">
                              <HiOutlinePhotograph className="w-4 h-4 text-primary" />
                              Visual Asset Studio
                            </CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => setShowVisualStudio(false)} className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground">
                              <FiX className="w-4 h-4" />
                            </Button>
                          </div>
                          <CardDescription className="text-xs">Generate marketing visuals for your content</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {/* Graphic Type Selector */}
                          <Tabs value={graphicType} onValueChange={setGraphicType}>
                            <TabsList className="w-full bg-background/50">
                              <TabsTrigger value="hero" className="flex-1 gap-1.5 text-xs">
                                <FiImage className="w-3.5 h-3.5" />
                                Hero Image
                              </TabsTrigger>
                              <TabsTrigger value="social" className="flex-1 gap-1.5 text-xs">
                                <FiSend className="w-3.5 h-3.5" />
                                Social Card
                              </TabsTrigger>
                              <TabsTrigger value="banner" className="flex-1 gap-1.5 text-xs">
                                <HiOutlineMail className="w-3.5 h-3.5" />
                                Email Banner
                              </TabsTrigger>
                            </TabsList>
                          </Tabs>

                          {/* Style Input */}
                          <div className="space-y-1.5">
                            <Label className="text-xs font-medium">Style Notes (optional)</Label>
                            <Textarea
                              placeholder="e.g., Modern, clean, use warm sunset tones, include abstract technology elements..."
                              value={styleNotes}
                              onChange={e => setStyleNotes(e.target.value)}
                              rows={2}
                              className="bg-background/50 resize-none"
                            />
                          </div>

                          {/* Error Display */}
                          {imageError && (
                            <div className="rounded-xl bg-destructive/10 border border-destructive/20 px-4 py-3 text-xs text-destructive font-medium">
                              {imageError}
                            </div>
                          )}

                          {/* Generate Button */}
                          <Button
                            onClick={handleGenerateGraphics}
                            disabled={imageLoading}
                            variant="outline"
                            className="w-full gap-2 border-primary/30 text-primary hover:bg-primary/5"
                          >
                            {imageLoading ? (
                              <>
                                <HiOutlineRefresh className="w-4 h-4 animate-spin" />
                                Generating Graphics...
                              </>
                            ) : (
                              <>
                                <FiImage className="w-4 h-4" />
                                Generate {graphicType === 'hero' ? 'Hero Image' : graphicType === 'social' ? 'Social Card' : 'Email Banner'}
                              </>
                            )}
                          </Button>

                          {/* Image Loading Skeleton */}
                          {imageLoading && (
                            <div className="rounded-xl border border-border/50 overflow-hidden">
                              <Skeleton className="w-full h-48" />
                              <div className="p-3 space-y-2">
                                <Skeleton className="h-4 w-1/2" />
                                <Skeleton className="h-3 w-full" />
                                <Skeleton className="h-3 w-3/4" />
                              </div>
                            </div>
                          )}

                          {/* Generated Images */}
                          {displayImages.length > 0 && (
                            <div className="space-y-4">
                              {displayImages.map((img, i) => (
                                <div key={i} className="rounded-xl border border-border/50 overflow-hidden bg-background/50">
                                  {img.file_url ? (
                                    <div className="relative group">
                                      <img
                                        src={img.file_url}
                                        alt={img.visual_info?.description ?? 'Generated graphic'}
                                        className="w-full h-auto object-cover"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement
                                          target.style.display = 'none'
                                        }}
                                      />
                                      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-200 flex items-center justify-center">
                                        <a
                                          href={img.file_url}
                                          download
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                          <Button size="sm" className="gap-1.5 shadow-lg">
                                            <HiOutlineDownload className="w-4 h-4" />
                                            Download
                                          </Button>
                                        </a>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="w-full h-48 flex items-center justify-center bg-muted/30">
                                      <div className="text-center">
                                        <FiImage className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                                        <p className="text-xs text-muted-foreground">Image processing in progress</p>
                                      </div>
                                    </div>
                                  )}
                                  {/* Image Info */}
                                  <div className="p-3 space-y-2">
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                        {img.visual_info?.graphic_type && (
                                          <Badge variant="default" className="text-[10px]">
                                            {img.visual_info.graphic_type}
                                          </Badge>
                                        )}
                                        {img.visual_info?.dimensions && (
                                          <Badge variant="outline" className="text-[10px]">
                                            {img.visual_info.dimensions}
                                          </Badge>
                                        )}
                                      </div>
                                      {img.file_url && (
                                        <a href={img.file_url} download target="_blank" rel="noopener noreferrer">
                                          <Button variant="ghost" size="sm" className="h-7 px-2 text-xs gap-1">
                                            <HiOutlineDownload className="w-3.5 h-3.5" />
                                            Download
                                          </Button>
                                        </a>
                                      )}
                                    </div>
                                    {img.visual_info?.description && (
                                      <p className="text-xs text-muted-foreground leading-relaxed">
                                        {img.visual_info.description}
                                      </p>
                                    )}
                                    {img.visual_info?.style_applied && (
                                      <p className="text-[10px] text-muted-foreground">
                                        <span className="font-semibold">Style:</span> {img.visual_info.style_applied}
                                      </p>
                                    )}
                                    {img.visual_info?.usage_suggestions && (
                                      <p className="text-[10px] text-muted-foreground">
                                        <span className="font-semibold">Usage:</span> {img.visual_info.usage_suggestions}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>
        </main>
      </div>
    </TooltipProvider>
  )
}
