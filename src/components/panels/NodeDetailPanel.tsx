import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronUp, ChevronDown, Trash2, Tag, Network } from 'lucide-react'
import { useUIStore } from '../../lib/store/uiStore'
import { useGraphStore } from '../../lib/store/graphStore'
import { getLevelEvents } from '../../lib/db/database'
import type { NodeType, LevelEvent } from '../../types'

const NODE_CONFIG: Record<NodeType, { color: string; icon: string; label: string }> = {
  trait: { color: '#f59e0b', icon: '⚡', label: '特性' },
  skill: { color: '#6366f1', icon: '⚔️', label: 'スキル' },
  learning: { color: '#10b981', icon: '📚', label: '学習' },
  goal: { color: '#8b5cf6', icon: '🎯', label: '目標' },
  challenge: { color: '#f43f5e', icon: '🔥', label: '課題' },
}

function LevelDots({ level, color }: { level: number; color: string }) {
  return (
    <div style={{ display: 'flex', gap: '5px' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{
            display: 'inline-block',
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            backgroundColor: i <= level ? color : 'rgba(255,255,255,0.15)',
            transition: 'background-color 0.2s',
          }}
        />
      ))}
    </div>
  )
}

type LevelEventRow = LevelEvent & { id: string }

export function NodeDetailPanel() {
  const { selectedNodeId, setSelectedNode } = useUIStore()
  const { nodes, getConnectedNodes, getEdgesForNode, updateNode, removeNode, levelUp } =
    useGraphStore()

  const node = selectedNodeId ? nodes.get(selectedNodeId) : null

  const [showNoteInput, setShowNoteInput] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [levelEvents, setLevelEvents] = useState<LevelEventRow[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setShowNoteInput(false)
    setNoteText('')
    if (node) {
      getLevelEvents(node.id).then((events) => {
        const sorted = [...events].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        )
        setLevelEvents(sorted.slice(0, 5))
      })
    } else {
      setLevelEvents([])
    }
  }, [node?.id])

  useEffect(() => {
    if (showNoteInput && inputRef.current) {
      inputRef.current.focus()
    }
  }, [showNoteInput])

  const handleLevelUpClick = () => {
    if (!node || node.level >= 5) return
    setShowNoteInput(true)
  }

  const handleLevelUpConfirm = async () => {
    if (!node) return
    const note = noteText.trim() || 'レベルアップ'
    await levelUp(node.id, note)
    setShowNoteInput(false)
    setNoteText('')
    // Refresh history
    const events = await getLevelEvents(node.id)
    const sorted = [...events].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    setLevelEvents(sorted.slice(0, 5))
  }

  const handleLevelUpSkip = async () => {
    if (!node) return
    await levelUp(node.id, 'レベルアップ')
    setShowNoteInput(false)
    setNoteText('')
    // Refresh history
    const events = await getLevelEvents(node.id)
    const sorted = [...events].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    setLevelEvents(sorted.slice(0, 5))
  }

  const handleNoteKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleLevelUpConfirm()
    } else if (e.key === 'Escape') {
      setShowNoteInput(false)
      setNoteText('')
    }
  }

  const handleLevelChange = async (delta: number) => {
    if (!node) return
    const next = Math.max(0, Math.min(5, node.level + delta))
    if (next !== node.level) {
      if (delta > 0) {
        handleLevelUpClick()
      } else {
        await updateNode(node.id, { level: next })
      }
    }
  }

  const handleDelete = async () => {
    if (!node) return
    if (window.confirm(`「${node.name}」を削除しますか？`)) {
      await removeNode(node.id)
      setSelectedNode(null)
    }
  }

  const formatDate = (isoString: string): string => {
    const d = new Date(isoString)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  const cfg = node ? NODE_CONFIG[node.type] : null
  const connectedNodes = node ? getConnectedNodes(node.id) : []
  const edges = node ? getEdgesForNode(node.id) : []

  return (
    <AnimatePresence>
      {node && cfg && (
        <motion.div
          key={node.id}
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          style={{
            position: 'fixed',
            top: 0,
            right: 0,
            width: '320px',
            height: '100vh',
            background: 'rgba(13,13,26,0.92)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            borderLeft: '1px solid rgba(255,255,255,0.1)',
            padding: '20px',
            overflowY: 'auto',
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  marginBottom: '4px',
                }}
              >
                <span style={{ fontSize: '16px' }}>{cfg.icon}</span>
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: cfg.color,
                  }}
                >
                  {cfg.label}
                </span>
              </div>
              <h2
                style={{
                  margin: 0,
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#f1f5f9',
                  lineHeight: 1.3,
                }}
              >
                {node.name}
              </h2>
            </div>
            <button
              onClick={() => setSelectedNode(null)}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '6px',
                color: '#94a3b8',
                cursor: 'pointer',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <X size={14} />
            </button>
          </div>

          {/* Divider */}
          <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)' }} />

          {/* Description */}
          {node.description && (
            <p
              style={{
                margin: 0,
                fontSize: '13px',
                color: '#94a3b8',
                lineHeight: 1.6,
              }}
            >
              {node.description}
            </p>
          )}

          {/* Level */}
          <div
            style={{
              background: 'rgba(255,255,255,0.04)',
              borderRadius: '10px',
              padding: '12px 14px',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#64748b',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '10px',
              }}
            >
              習熟度レベル
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <LevelDots level={node.level} color={cfg.color} />
              <span style={{ fontSize: '20px', fontWeight: 700, color: cfg.color }}>
                {node.level}
              </span>
              <div style={{ display: 'flex', gap: '4px', marginLeft: 'auto' }}>
                <button
                  onClick={() => handleLevelChange(-1)}
                  disabled={node.level <= 0}
                  style={{
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '6px',
                    color: node.level <= 0 ? '#334155' : '#94a3b8',
                    cursor: node.level <= 0 ? 'not-allowed' : 'pointer',
                    padding: '5px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <ChevronDown size={14} />
                </button>
                <button
                  onClick={() => handleLevelChange(1)}
                  disabled={node.level >= 5}
                  style={{
                    background: node.level < 5 ? `${cfg.color}22` : 'rgba(255,255,255,0.06)',
                    border: `1px solid ${node.level < 5 ? cfg.color + '60' : 'rgba(255,255,255,0.1)'}`,
                    borderRadius: '6px',
                    color: node.level < 5 ? cfg.color : '#334155',
                    cursor: node.level >= 5 ? 'not-allowed' : 'pointer',
                    padding: '5px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <ChevronUp size={14} />
                </button>
              </div>
            </div>

            {/* Note input area */}
            {showNoteInput && (
              <div
                style={{
                  marginTop: '12px',
                  borderTop: '1px solid rgba(255,255,255,0.08)',
                  paddingTop: '12px',
                }}
              >
                <div
                  style={{
                    fontSize: '11px',
                    color: '#94a3b8',
                    marginBottom: '8px',
                  }}
                >
                  今回の学びは？（任意）
                </div>
                <input
                  ref={inputRef}
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={handleNoteKeyDown}
                  placeholder="学んだことを一言メモ..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '6px',
                    color: '#e2e8f0',
                    fontSize: '12px',
                    padding: '8px 10px',
                    outline: 'none',
                    marginBottom: '8px',
                  }}
                />
                <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                  <button
                    onClick={handleLevelUpSkip}
                    style={{
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '6px',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      padding: '6px 12px',
                      fontSize: '11px',
                      fontWeight: 500,
                    }}
                  >
                    スキップ
                  </button>
                  <button
                    onClick={handleLevelUpConfirm}
                    style={{
                      background: `${cfg.color}22`,
                      border: `1px solid ${cfg.color}60`,
                      borderRadius: '6px',
                      color: cfg.color,
                      cursor: 'pointer',
                      padding: '6px 12px',
                      fontSize: '11px',
                      fontWeight: 600,
                    }}
                  >
                    記録する
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Tags */}
          {node.tags.length > 0 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  marginBottom: '8px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                <Tag size={11} />
                タグ
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {node.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      background: `${cfg.color}18`,
                      border: `1px solid ${cfg.color}40`,
                      borderRadius: '12px',
                      color: cfg.color,
                      fontSize: '11px',
                      fontWeight: 500,
                      padding: '3px 10px',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Connected nodes */}
          {connectedNodes.length > 0 && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                  marginBottom: '8px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#64748b',
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                <Network size={11} />
                接続ノード ({connectedNodes.length})
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {connectedNodes.map((cn) => {
                  const cnCfg = NODE_CONFIG[cn.type]
                  const edge = edges.find((e) => e.source === cn.id || e.target === cn.id)
                  return (
                    <div
                      key={cn.id}
                      onClick={() => setSelectedNode(cn.id)}
                      style={{
                        background: 'rgba(255,255,255,0.04)',
                        border: `1px solid ${cnCfg.color}30`,
                        borderRadius: '8px',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        transition: 'background 0.15s',
                      }}
                    >
                      <span style={{ fontSize: '14px' }}>{cnCfg.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#e2e8f0',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {cn.name}
                        </div>
                        {edge && (
                          <div
                            style={{ fontSize: '10px', color: cnCfg.color, marginTop: '1px' }}
                          >
                            {edge.type}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Learning History */}
          <div>
            <div
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#64748b',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                marginBottom: '8px',
              }}
            >
              学習履歴
            </div>
            <div
              style={{
                height: '1px',
                background: 'rgba(255,255,255,0.08)',
                marginBottom: '10px',
              }}
            />
            {levelEvents.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: '12px',
                  color: '#475569',
                }}
              >
                まだ記録がありません
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {levelEvents.map((ev) => (
                  <div key={ev.id}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        marginBottom: '2px',
                      }}
                    >
                      <span style={{ fontSize: '12px' }}>📈</span>
                      <span
                        style={{
                          fontSize: '12px',
                          fontWeight: 600,
                          color: '#e2e8f0',
                        }}
                      >
                        Lv{ev.fromLevel}→{ev.toLevel}
                      </span>
                      <span
                        style={{
                          fontSize: '10px',
                          color: '#475569',
                          marginLeft: 'auto',
                        }}
                      >
                        {formatDate(ev.createdAt)}
                      </span>
                    </div>
                    {ev.note && ev.note !== 'レベルアップ' && (
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#94a3b8',
                          paddingLeft: '18px',
                        }}
                      >
                        「{ev.note}」
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Delete */}
          <div style={{ marginTop: 'auto', paddingTop: '12px' }}>
            <button
              onClick={handleDelete}
              style={{
                width: '100%',
                background: 'rgba(244,63,94,0.1)',
                border: '1px solid rgba(244,63,94,0.3)',
                borderRadius: '8px',
                color: '#f43f5e',
                cursor: 'pointer',
                padding: '10px',
                fontSize: '13px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                transition: 'background 0.15s',
              }}
            >
              <Trash2 size={14} />
              削除
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
