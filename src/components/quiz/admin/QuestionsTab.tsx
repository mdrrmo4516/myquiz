'use client'

import { useState } from 'react'
import {
  FileQuestion, Plus, Pencil, Trash2, Search, Filter, Info,
  Type, Image as ImageIcon, Mic, Check, Lightbulb,
} from 'lucide-react'
import { GlassCard, Badge, PremiumButton } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { sound } from '@/lib/sound'
import { OPTION_LETTERS, POINT_PRESETS } from '@/lib/types'
import type { Category, Question, QuestionType } from '@/lib/types'
import { SectionHeader, ModalShell, FieldLabel, PremiumInput, PremiumTextarea, PremiumSelect } from './shared'

/* ============================================================
   QUESTIONS TAB
   ============================================================ */
export function QuestionsTab({ notify }: { notify: (m: string, t?: any) => void }) {
  const { state } = useQuizState()
  const [filter, setFilter] = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [diffFilter, setDiffFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [editing, setEditing] = useState<Question | null>(null)
  const [creating, setCreating] = useState(false)

  const filtered = state.questions.filter(q => {
    if (catFilter && q.categoryId !== catFilter) return false
    if (diffFilter && q.difficulty !== diffFilter) return false
    if (typeFilter && q.questionType !== typeFilter) return false
    if (filter && !q.text.toLowerCase().includes(filter.toLowerCase())) return false
    return true
  })

  const save = async (data: any, id?: string) => {
    try {
      const url = id ? `/api/questions/${id}` : '/api/questions'
      const method = id ? 'PUT' : 'POST'
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!r.ok) throw new Error()
      notify(id ? 'Question updated' : 'Question created', 'success')
      setEditing(null); setCreating(false)
      window.location.reload()
    } catch { notify('Failed to save question', 'error') }
  }

  const del = async (id: string) => {
    if (!confirm('Delete this question?')) return
    try {
      await fetch(`/api/questions/${id}`, { method: 'DELETE' })
      notify('Question deleted', 'info')
      window.location.reload()
    } catch { notify('Failed to delete', 'error') }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <SectionHeader
        title="Questions"
        subtitle="Create, edit and assign questions to categories."
        action={<PremiumButton variant="primary" icon={Plus} onClick={() => setCreating(true)}>New Question</PremiumButton>}
      />

      {/* Filter row */}
      <GlassCard className="p-4 animate-fade-in">
        <div className="flex gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[220px] group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 transition-colors group-focus-within:text-blue-400" />
            <input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search questions..."
              className="w-full pl-10 pr-3 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
            />
          </div>
          {/* Category filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="pl-10 pr-8 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all appearance-none cursor-pointer min-w-[160px]"
            >
              <option value="">All categories</option>
              {state.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          {/* Difficulty filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            <select
              value={diffFilter}
              onChange={(e) => setDiffFilter(e.target.value)}
              className="pl-10 pr-8 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all appearance-none cursor-pointer min-w-[150px]"
            >
              <option value="">All difficulties</option>
              <option value="easy">Easy (25-50pts)</option>
              <option value="average">Average (75-100pts)</option>
              <option value="difficult">Difficult (150pts)</option>
            </select>
          </div>
          {/* Type filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="pl-10 pr-8 py-2.5 rounded-xl qb-bg-card border qb-border-default text-sm text-white focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all appearance-none cursor-pointer min-w-[130px]"
            >
              <option value="">All types</option>
              <option value="text">Text (MC)</option>
              <option value="image">Image ID</option>
              <option value="oral">Oral</option>
            </select>
          </div>
          <Badge variant="blue" size="sm">{filtered.length} shown</Badge>
        </div>
      </GlassCard>

      {/* Question list */}
      <div className="space-y-2.5">
        {filtered.map((q, i) => (
          <GlassCard
            key={q.id}
            hover
            className="p-4 animate-fade-in"
            style={{ animationDelay: `${Math.min(i * 30, 400)}ms` }}
          >
            <div className="flex items-start gap-3">
              <div
                className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider flex-shrink-0"
                style={{
                  background: `${q.categoryColor}15`,
                  color: q.categoryColor,
                  border: `1px solid ${q.categoryColor}40`,
                }}
              >
                {q.categoryName}
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white mb-2 leading-snug">{q.text}</div>
                <div className="flex flex-wrap gap-2 items-center">
                  {q.difficulty && (
                    <Badge variant={q.difficulty === 'easy' ? 'emerald' : q.difficulty === 'average' ? 'amber' : 'red'} size="xs">
                      {q.difficulty}
                    </Badge>
                  )}
                  {q.questionType === 'image' && <Badge variant="cyan" size="xs">IMG</Badge>}
                  {q.questionType === 'oral' && <Badge variant="purple" size="xs">ORAL</Badge>}
                  <Badge variant="emerald" size="xs">
                    <span className="opacity-70">Correct:</span>
                    <span className="font-bold ml-1">{q.questionType === 'oral' ? '—' : OPTION_LETTERS[q.correctAnswer]}</span>
                  </Badge>
                  <Badge variant="amber" size="xs">{q.points} pts</Badge>
                  {q.used && (
                    <Badge variant="cyan" size="xs" dot>used</Badge>
                  )}
                </div>
              </div>

              <div className="flex gap-1 flex-shrink-0">
                <button
                  onClick={() => { sound.click(); setEditing(q) }}
                  className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => del(q.id)}
                  className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-red-300 hover:bg-red-500/10 transition-all"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </GlassCard>
        ))}
        {filtered.length === 0 && (
          <GlassCard className="text-center py-16 animate-fade-in">
            <FileQuestion className="w-10 h-10 mx-auto mb-3 text-slate-600" />
            <div className="text-slate-400 text-sm">No questions match.</div>
          </GlassCard>
        )}
      </div>

      {(editing || creating) && (
        <QuestionModal
          initial={editing}
          categories={state.categories}
          onClose={() => { setEditing(null); setCreating(false) }}
          onSave={save}
        />
      )}
    </div>
  )
}

function QuestionModal({ initial, categories, onClose, onSave }: {
  initial: Question | null
  categories: Category[]
  onClose: () => void
  onSave: (data: any, id?: string) => void
}) {
  const [categoryId, setCategoryId] = useState(initial?.categoryId || categories[0]?.id || '')
  const [text, setText] = useState(initial?.text || '')
  const [tagalog, setTagalog] = useState(initial?.tagalog || '')
  const [questionType, setQuestionType] = useState<QuestionType>(initial?.questionType || 'text')
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl || '')
  const [answerText, setAnswerText] = useState(initial?.answerText || '')
  const [explanation, setExplanation] = useState(initial?.explanation || '')
  const [options, setOptions] = useState<string[]>(initial ? initial.options.map(o => o.text) : ['', '', '', ''])
  const [correctAnswer, setCorrectAnswer] = useState(initial?.correctAnswer ?? 0)
  const [points, setPoints] = useState(initial?.points ?? 25)
  const [difficulty, setDifficulty] = useState<'easy' | 'average' | 'difficult' | ''>(initial?.difficulty || '')

  // Auto-set points when difficulty or question type changes.
  // Points matrix: easy=25/image=50, average=75/image=100, difficult=150, oral=200
  const handleTypeChange = (type: QuestionType) => {
    setQuestionType(type)
    if (type === 'oral') {
      setPoints(200)
      setDifficulty('')
    } else {
      // Re-derive points from the current difficulty
      if (difficulty === 'easy') setPoints(type === 'image' ? 50 : 25)
      else if (difficulty === 'average') setPoints(type === 'image' ? 100 : 75)
      else if (difficulty === 'difficult') setPoints(150)
      else setPoints(type === 'image' ? 50 : 25) // default to easy
    }
  }

  const handleDifficultyChange = (d: 'easy' | 'average' | 'difficult') => {
    setDifficulty(d)
    // Auto-set points based on difficulty + question type
    if (questionType === 'oral') {
      setPoints(200)
    } else if (questionType === 'image') {
      setPoints(d === 'easy' ? 50 : d === 'average' ? 100 : 150)
    } else {
      setPoints(d === 'easy' ? 25 : d === 'average' ? 75 : 150)
    }
  }

  const typeOptions: { type: QuestionType; label: string; icon: any; hint: string }[] = [
    { type: 'text', label: 'Text (MC)', icon: Type, hint: 'Standard multiple choice' },
    { type: 'image', label: 'Image ID', icon: ImageIcon, hint: 'Image identification with MC' },
    { type: 'oral', label: 'Oral', icon: Mic, hint: 'No MC — final round answer' },
  ]

  const isOral = questionType === 'oral'
  const isImage = questionType === 'image'

  return (
    <ModalShell
      title={initial ? 'Edit Question' : 'New Question'}
      icon={FileQuestion}
      onClose={onClose}
      onSave={() => onSave({
        categoryId, text, tagalog, questionType, imageUrl, answerText, explanation,
        options, correctAnswer, points, difficulty: difficulty || undefined,
      }, initial?.id)}
      saveLabel={initial ? 'Save Changes' : 'Create Question'}
      wide
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FieldLabel>Category</FieldLabel>
          <PremiumSelect value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </PremiumSelect>
        </div>
        <div>
          <FieldLabel>Difficulty</FieldLabel>
          <PremiumSelect
            value={difficulty}
            onChange={(e) => handleDifficultyChange(e.target.value as 'easy' | 'average' | 'difficult')}
            disabled={isOral}
          >
            <option value="">— Select —</option>
            <option value="easy">Easy (Round 1)</option>
            <option value="average">Average (Round 2)</option>
            <option value="difficult">Difficult (Round 3)</option>
          </PremiumSelect>
        </div>
      </div>

      {/* Points (auto-set from difficulty + type, but still editable) */}
      <div>
        <FieldLabel>Points (auto-set from difficulty)</FieldLabel>
        <PremiumSelect value={points} onChange={(e) => setPoints(parseInt(e.target.value))}>
          {POINT_PRESETS.map(p => <option key={p} value={p}>{p} pts</option>)}
        </PremiumSelect>
      </div>

      {/* Question type selector — segmented control */}
      <div>
        <FieldLabel>Question Type</FieldLabel>
        <div className="grid grid-cols-3 gap-2 animate-fade-in">
          {typeOptions.map(({ type, label, icon: Icon, hint }) => {
            const isActive = questionType === type
            return (
              <button
                key={type}
                type="button"
                onClick={() => { sound.click(); handleTypeChange(type) }}
                title={hint}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 ${isActive
                  ? 'qb-grad-blue text-white shadow-lg shadow-blue-500/25'
                  : 'qb-bg-elevated text-qb-fg-soft border qb-border-default hover:border-blue-400/40 hover:text-white'
                }`}
                style={isActive ? { border: '1px solid transparent' } : undefined}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <FieldLabel>Question</FieldLabel>
      <PremiumTextarea value={text} onChange={(e) => setText(e.target.value)} rows={3} placeholder="Type the question text…" />

      <FieldLabel>Tagalog (optional)</FieldLabel>
      <PremiumTextarea value={tagalog} onChange={(e) => setTagalog(e.target.value)} rows={2} placeholder="Optional Tagalog translation shown below the English question on the Audience Display" />

      {/* Image URL — only for image identification questions */}
      {isImage && (
        <div className="animate-fade-in">
          <FieldLabel>Image URL</FieldLabel>
          <PremiumInput
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://example.com/image.jpg"
          />
          {imageUrl && (
            <div className="mt-2 rounded-lg overflow-hidden qb-bg-card border qb-border-default p-2 flex items-center justify-center">
              <img
                src={imageUrl}
                alt="Preview"
                className="max-h-32 object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Oral question — answer text instead of MC options */}
      {isOral ? (
        <div className="animate-fade-in">
          <FieldLabel>Correct Answer (for moderator reference)</FieldLabel>
          <PremiumTextarea
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            rows={3}
            placeholder="The correct answer text for oral questions..."
          />
          <div className="text-xs text-slate-500 flex items-center gap-1.5 mt-1.5">
            <Info className="w-3 h-3" />
            Oral questions skip the multiple-choice grid — the moderator judges the spoken answer.
          </div>
        </div>
      ) : (
        <>
          <FieldLabel>Options · tap letter to mark correct</FieldLabel>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 animate-fade-in">
            {options.map((opt, i) => {
              const isCorrect = correctAnswer === i
              return (
                <div key={i} className="flex gap-2">
                  <button
                    onClick={() => setCorrectAnswer(i)}
                    type="button"
                    className="w-10 h-10 rounded-lg font-display font-bold text-sm flex-shrink-0 flex items-center justify-center transition-all"
                    style={{
                      background: isCorrect ? 'rgba(16, 185, 129, 0.15)' : 'rgba(255, 255, 255, 0.04)',
                      border: `1px solid ${isCorrect ? 'rgba(16, 185, 129, 0.6)' : 'var(--qb-border)'}`,
                      color: isCorrect ? 'var(--qb-green)' : 'var(--qb-muted)',
                      boxShadow: isCorrect ? '0 0 14px rgba(16, 185, 129, 0.3)' : 'none',
                    }}
                  >
                    {isCorrect ? <Check className="w-4 h-4" /> : OPTION_LETTERS[i]}
                  </button>
                  <input
                    value={opt}
                    onChange={(e) => setOptions(opts => opts.map((o, idx) => idx === i ? e.target.value : o))}
                    placeholder={`Option ${OPTION_LETTERS[i]}`}
                    className="flex-1 px-3 py-2 rounded-xl qb-bg-card border qb-border-default text-sm text-white placeholder:text-slate-500 focus:border-blue-400/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
                  />
                </div>
              )
            })}
          </div>
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Info className="w-3 h-3" />
            The highlighted letter marks the correct answer.
          </div>
        </>
      )}

      {/* Explanation — shown for all question types */}
      <div className="animate-fade-in">
        <FieldLabel>
          <span className="inline-flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" />
            Explanation (optional)
          </span>
        </FieldLabel>
        <PremiumTextarea
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          rows={2}
          placeholder="Short explanation shown after the answer is revealed, to reinforce DRRM concepts."
        />
      </div>
    </ModalShell>
  )
}
