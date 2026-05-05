import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus } from 'lucide-react'
import { useUIStore } from '../../lib/store/uiStore'
import { useGraphStore } from '../../lib/store/graphStore'
import type { NodeType } from '../../types'
import { TRAIT_TYPE_IDS, TRAIT_TYPES, type TraitTypeId } from '../../lib/traitTypes'
import { COMMON_SKILLS, groupByCategory, type CommonSkill } from '../../data/commonSkills'

const NODE_TYPES: { type: NodeType; color: string; icon: string; label: string }[] = [
  { type: 'trait', color: '#f59e0b', icon: '⚡', label: '特性' },
  { type: 'skill', color: '#6366f1', icon: '⚔️', label: 'スキル' },
  { type: 'learning', color: '#10b981', icon: '📚', label: '学習' },
  { type: 'goal', color: '#8b5cf6', icon: '🎯', label: '目標' },
  { type: 'challenge', color: '#f43f5e', icon: '🔥', label: '課題' },
]

interface FormState {
  type: NodeType
  name: string
  description: string
  tagsInput: string
  level: number
  intensity: number
  traitType: TraitTypeId | null
  isCommon: boolean | null
  commonSkillId: string | null
}

const GROUPED_SKILLS = groupByCategory()

export function AddNodePanel() {
  const { isAddNodePanelOpen, toggleAddNodePanel } = useUIStore()
  const { addNode } = useGraphStore()

  const [form, setForm] = useState<FormState>({
    type: 'skill',
    name: '',
    description: '',
    tagsInput: '',
    level: 1,
    intensity: 3,
    traitType: null,
    isCommon: null,
    commonSkillId: null,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showCommonPicker, setShowCommonPicker] = useState(false)
  const [skillSearch, setSkillSearch] = useState('')

  const selectedConfig = NODE_TYPES.find((t) => t.type === form.type)!

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return
    setIsSubmitting(true)
    try {
      const tags = form.tagsInput
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)

      const metadata: Record<string, unknown> = {}
      if (form.traitType) metadata.traitType = form.traitType
      if (form.isCommon !== null) metadata.isCommon = form.isCommon
      if (form.commonSkillId) metadata.commonSkillId = form.commonSkillId

      await addNode({
        type: form.type,
        name: form.name.trim(),
        description: form.description.trim(),
        tags,
        level: form.level,
        intensity: form.intensity,
        position: {
          x: 100 + Math.random() * 400,
          y: 100 + Math.random() * 300,
        },
        metadata,
      })

      setForm({ type: 'skill', name: '', description: '', tagsInput: '', level: 1, intensity: 3, traitType: null, isCommon: null, commonSkillId: null })
      setShowCommonPicker(false)
      setSkillSearch('')
      toggleAddNodePanel()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AnimatePresence>
      {isAddNodePanelOpen && (
        <motion.div
          key="add-node-panel"
          initial={{ x: '-100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '-100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '320px',
            height: '100vh',
            background: 'rgba(13,13,26,0.92)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderRight: '1px solid rgba(255,255,255,0.1)',
            padding: '20px',
            overflowY: 'auto',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: '16px',
                fontWeight: 700,
                color: '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
              }}
            >
              <Plus size={16} color={selectedConfig.color} />
              ノードを追加
            </h2>
            <button
              type="button"
              onClick={toggleAddNodePanel}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '6px',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <X size={14} />
            </button>
          </div>

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)' }} />

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Type selector */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: '8px',
                }}
              >
                タイプ
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {NODE_TYPES.map((t) => (
                  <button
                    key={t.type}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, type: t.type }))}
                    style={{
                      background:
                        form.type === t.type ? `${t.color}22` : 'rgba(255,255,255,0.04)',
                      border: `1.5px solid ${form.type === t.type ? t.color : 'rgba(255,255,255,0.1)'}`,
                      borderRadius: '8px',
                      color: form.type === t.type ? t.color : '#64748b',
                      cursor: 'pointer',
                      padding: '6px 10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      transition: 'all 0.15s',
                    }}
                  >
                    <span>{t.icon}</span>
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                名前 *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="例: TypeScript"
                required
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.05)',
                  border: `1px solid ${form.name ? selectedConfig.color + '60' : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '13px',
                  padding: '9px 12px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.15s',
                }}
              />
            </div>

            {/* Common skill picker (skill/learning only) */}
            {(form.type === 'skill' || form.type === 'learning') && (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 600, color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                    スキル種別
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowCommonPicker(!showCommonPicker)}
                    style={{
                      fontSize: '10px',
                      color: '#6366f1',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    {showCommonPicker ? '▲ 閉じる' : '◆ 一般スキルから選ぶ'}
                  </button>
                </div>

                {/* 種別バッジ選択 */}
                <div style={{ display: 'flex', gap: '6px', marginBottom: showCommonPicker ? '10px' : '0' }}>
                  {[
                    { value: null, label: '未分類' },
                    { value: false, label: '✦ 独自スキル' },
                    { value: true, label: '◆ 一般スキル' },
                  ].map((opt) => (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, isCommon: opt.value, commonSkillId: opt.value ? f.commonSkillId : null }))}
                      style={{
                        flex: 1,
                        padding: '5px 4px',
                        borderRadius: '6px',
                        border: `1px solid ${form.isCommon === opt.value ? (opt.value === false ? 'rgba(251,191,36,0.5)' : opt.value === true ? 'rgba(100,116,139,0.4)' : 'rgba(255,255,255,0.2)') : 'rgba(255,255,255,0.08)'}`,
                        background: form.isCommon === opt.value ? (opt.value === false ? 'rgba(251,191,36,0.08)' : 'rgba(255,255,255,0.06)') : 'transparent',
                        color: form.isCommon === opt.value ? (opt.value === false ? '#fbbf24' : '#94a3b8') : '#475569',
                        fontSize: '10px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* 一般スキル検索ピッカー */}
                {showCommonPicker && (
                  <div style={{ border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', overflow: 'hidden' }}>
                    <input
                      type="text"
                      placeholder="スキルを検索..."
                      value={skillSearch}
                      onChange={(e) => setSkillSearch(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        background: 'rgba(255,255,255,0.04)',
                        border: 'none',
                        borderBottom: '1px solid rgba(255,255,255,0.08)',
                        color: '#e2e8f0',
                        fontSize: '12px',
                        outline: 'none',
                        boxSizing: 'border-box',
                      }}
                    />
                    <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
                      {Object.entries(GROUPED_SKILLS).map(([category, skills]) => {
                        const filtered = skillSearch
                          ? skills.filter((s) => s.name.toLowerCase().includes(skillSearch.toLowerCase()))
                          : skills
                        if (!filtered.length) return null
                        return (
                          <div key={category}>
                            <div style={{ padding: '4px 10px', fontSize: '9px', color: '#475569', fontWeight: 700, background: 'rgba(0,0,0,0.2)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                              {category}
                            </div>
                            {filtered.map((skill: CommonSkill) => (
                              <button
                                key={skill.id}
                                type="button"
                                onClick={() => {
                                  setForm((f) => ({
                                    ...f,
                                    name: skill.name,
                                    description: skill.description,
                                    tagsInput: skill.tags.join(', '),
                                    isCommon: true,
                                    commonSkillId: skill.id,
                                  }))
                                  setShowCommonPicker(false)
                                  setSkillSearch('')
                                }}
                                style={{
                                  width: '100%',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  padding: '6px 10px',
                                  background: form.commonSkillId === skill.id ? 'rgba(99,102,241,0.15)' : 'transparent',
                                  border: 'none',
                                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                                  color: '#e2e8f0',
                                  cursor: 'pointer',
                                  textAlign: 'left',
                                  fontSize: '12px',
                                }}
                              >
                                <span style={{ flex: 1 }}>{skill.name}</span>
                                <span style={{ fontSize: '10px', color: '#475569' }}>{skill.description}</span>
                              </button>
                            ))}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Description */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                説明
              </label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="このノードの詳細説明..."
                rows={3}
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '13px',
                  padding: '9px 12px',
                  outline: 'none',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit',
                  lineHeight: 1.5,
                }}
              />
            </div>

            {/* Tags */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: '6px',
                }}
              >
                タグ（カンマ区切り）
              </label>
              <input
                type="text"
                value={form.tagsInput}
                onChange={(e) => setForm((f) => ({ ...f, tagsInput: e.target.value }))}
                placeholder="例: frontend, typescript, react"
                style={{
                  width: '100%',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '13px',
                  padding: '9px 12px',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* Level */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: '8px',
                }}
              >
                初期レベル: {form.level}
              </label>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[0, 1, 2, 3, 4, 5].map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, level: lv }))}
                    style={{
                      flex: 1,
                      height: '32px',
                      borderRadius: '6px',
                      background:
                        lv <= form.level ? `${selectedConfig.color}30` : 'rgba(255,255,255,0.04)',
                      border: `1.5px solid ${lv <= form.level ? selectedConfig.color : 'rgba(255,255,255,0.1)'}`,
                      color: lv <= form.level ? selectedConfig.color : '#475569',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: 700,
                      transition: 'all 0.1s',
                    }}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            {/* Intensity (trait only) */}
            {form.type === 'trait' && (
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '11px',
                    fontWeight: 600,
                    color: '#64748b',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    marginBottom: '8px',
                  }}
                >
                  強度: {form.intensity}
                </label>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={form.intensity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, intensity: Number(e.target.value) }))
                  }
                  style={{ width: '100%', accentColor: selectedConfig.color }}
                />
              </div>
            )}

            {/* Trait type selector (all node types) */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  marginBottom: '4px',
                }}
              >
                {form.type === 'trait' ? '特性カテゴリ' : 'スキル相性タイプ'}
              </label>
              <div style={{ fontSize: '10px', color: '#475569', marginBottom: '8px' }}>
                {form.type === 'trait'
                  ? 'あなたのこの特性はどのタイプに近いですか？'
                  : '六角形上の距離が遠いほど習得が難しくなります'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {/* 未選択ボタン */}
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, traitType: null }))}
                  style={{
                    background: form.traitType === null ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.04)',
                    border: `1.5px solid ${form.traitType === null ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.1)'}`,
                    borderRadius: '8px',
                    color: form.traitType === null ? '#e2e8f0' : '#64748b',
                    cursor: 'pointer',
                    padding: '5px 8px',
                    fontSize: '11px',
                    fontWeight: 600,
                    transition: 'all 0.15s',
                  }}
                >
                  なし
                </button>
                {TRAIT_TYPE_IDS.map((tid) => {
                  const tc = TRAIT_TYPES[tid]
                  const isSelected = form.traitType === tid
                  return (
                    <button
                      key={tid}
                      type="button"
                      title={tc.ja}
                      onClick={() => setForm((f) => ({ ...f, traitType: tid }))}
                      style={{
                        background: isSelected ? `${tc.color}30` : 'rgba(255,255,255,0.04)',
                        border: `1.5px solid ${isSelected ? tc.color : 'rgba(255,255,255,0.1)'}`,
                        borderRadius: '8px',
                        color: isSelected ? tc.color : '#64748b',
                        cursor: 'pointer',
                        padding: '5px 8px',
                        fontSize: '11px',
                        fontWeight: 600,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'all 0.15s',
                        boxShadow: isSelected ? `0 0 8px ${tc.color}60` : 'none',
                      }}
                    >
                      <span
                        style={{
                          display: 'inline-block',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: tc.color,
                          flexShrink: 0,
                        }}
                      />
                      {tc.ja}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={!form.name.trim() || isSubmitting}
              style={{
                marginTop: '4px',
                background:
                  form.name.trim() ? `${selectedConfig.color}` : 'rgba(255,255,255,0.05)',
                border: 'none',
                borderRadius: '10px',
                color: form.name.trim() ? '#0d0d1a' : '#334155',
                cursor: form.name.trim() ? 'pointer' : 'not-allowed',
                padding: '12px',
                fontSize: '14px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '7px',
                transition: 'all 0.15s',
                boxShadow: form.name.trim()
                  ? `0 0 16px ${selectedConfig.color}60`
                  : 'none',
              }}
            >
              {isSubmitting ? '追加中...' : (
                <>
                  <Plus size={16} />
                  ノードを追加
                </>
              )}
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
