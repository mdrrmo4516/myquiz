'use client'

import { useState } from 'react'
import { Layers, Plus, Pencil, Trash2 } from 'lucide-react'
import { GlassCard, Badge, PremiumButton } from '../shared'
import { useQuizState } from '@/lib/use-quiz-state'
import { sound } from '@/lib/sound'
import { CONTESTANT_COLORS } from '@/lib/types'
import type { Category } from '@/lib/types'
import { SectionHeader, ModalShell, FieldLabel, PremiumInput, PremiumTextarea } from './shared'

/* ============================================================
   CATEGORIES TAB
   ============================================================ */
export function CategoriesTab({ notify }: { notify: (m: string, t?: any) => void }) {
  const { state } = useQuizState()
  const [editing, setEditing] = useState<Category | null>(null)
  const [creating, setCreating] = useState(false)

  const save = async (data: { name: string; color: string; description?: string }, id?: string) => {
    try {
      const url = id ? `/api/categories/${id}` : '/api/categories'
      const method = id ? 'PUT' : 'POST'
      const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      if (!r.ok) throw new Error()
      notify(id ? 'Category updated' : 'Category created', 'success')
      setEditing(null); setCreating(false)
      // Refresh page-level state by reloading (simple, reliable)
      window.location.reload()
    } catch { notify('Failed to save category', 'error') }
  }

  const del = async (id: string) => {
    if (!confirm('Delete this category and all its questions?')) return
    try {
      await fetch(`/api/categories/${id}`, { method: 'DELETE' })
      notify('Category deleted', 'info')
      window.location.reload()
    } catch { notify('Failed to delete', 'error') }
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <SectionHeader
        title="Categories"
        subtitle="Organise questions into thematic categories."
        action={<PremiumButton variant="primary" icon={Plus} onClick={() => setCreating(true)}>New Category</PremiumButton>}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.categories.map((c, i) => {
          const count = state.questions.filter(q => q.categoryId === c.id).length
          return (
            <GlassCard
              key={c.id}
              hover
              className="p-5 animate-fade-in"
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center"
                  style={{
                    background: `${c.color}15`,
                    border: `1px solid ${c.color}40`,
                    boxShadow: `0 0 20px ${c.color}20`,
                  }}
                >
                  <Layers className="w-5 h-5" style={{ color: c.color }} />
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => { sound.click(); setEditing(c) }}
                    className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-blue-300 hover:bg-blue-500/10 transition-all"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => del(c.id)}
                    className="qb-ripple p-2 rounded-lg text-slate-500 hover:text-red-300 hover:bg-red-500/10 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h3 className="font-display font-bold text-base mb-1.5" style={{ color: c.color }}>{c.name}</h3>
              <div className="flex items-center gap-2">
                <Badge variant="slate" size="xs">{count} question{count !== 1 ? 's' : ''}</Badge>
              </div>
              {c.description && (
                <p className="text-xs text-slate-400 mt-3 line-clamp-2 leading-relaxed">{c.description}</p>
              )}
            </GlassCard>
          )
        })}
        {state.categories.length === 0 && (
          <GlassCard className="col-span-full text-center py-16 animate-fade-in">
            <Layers className="w-10 h-10 mx-auto mb-3 text-slate-600" />
            <div className="text-slate-400 text-sm">No categories yet. Create one to get started.</div>
          </GlassCard>
        )}
      </div>

      {(editing || creating) && (
        <CategoryModal
          initial={editing}
          onClose={() => { setEditing(null); setCreating(false) }}
          onSave={save}
        />
      )}
    </div>
  )
}

function CategoryModal({ initial, onClose, onSave }: {
  initial: Category | null
  onClose: () => void
  onSave: (data: { name: string; color: string; description?: string }, id?: string) => void
}) {
  const [name, setName] = useState(initial?.name || '')
  const [color, setColor] = useState(initial?.color || '#FFD700')
  const [description, setDescription] = useState(initial?.description || '')

  return (
    <ModalShell
      title={initial ? 'Edit Category' : 'New Category'}
      icon={Layers}
      onClose={onClose}
      onSave={() => onSave({ name, color, description }, initial?.id)}
      saveLabel={initial ? 'Save Changes' : 'Create Category'}
    >
      <FieldLabel>Name</FieldLabel>
      <PremiumInput value={name} onChange={(e) => setName(e.target.value)} autoFocus placeholder="e.g. Science, History, Sports…" />

      <FieldLabel>Color</FieldLabel>
      <div className="flex gap-2 flex-wrap">
        {CONTESTANT_COLORS.concat(['#FFD700', '#00E5FF', '#00FF88', '#FF6B35', '#BD93F9']).map(c => (
          <button
            key={c}
            onClick={() => setColor(c)}
            type="button"
            className="w-8 h-8 rounded-lg transition-transform hover:scale-110"
            style={{
              background: c,
              border: color === c ? '2px solid #fff' : '2px solid transparent',
              boxShadow: color === c ? `0 0 16px ${c}80` : 'none',
            }}
          />
        ))}
      </div>

      <FieldLabel>Description (optional)</FieldLabel>
      <PremiumTextarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} placeholder="Brief description of this category…" />
    </ModalShell>
  )
}
