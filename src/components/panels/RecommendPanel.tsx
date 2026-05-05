import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useUIStore } from '../../lib/store/uiStore'
import { useGraphStore } from '../../lib/store/graphStore'
import { useSettingsStore } from '../../lib/store/settingsStore'
import {
  getRecommendations,
  type Recommendation,
  type RecommendationType,
  type EffortLevel,
} from '../../lib/llm/recommender'

// ── バッジ定義 ───────────────────────────────────────────────

const TYPE_CONFIG: Record<RecommendationType, { label: string; color: string }> = {
  natural_growth:     { label: '現状延長',     color: '#34d399' },
  blind_spot:         { label: '盲点補強',     color: '#fbbf24' },
  leverage_point:     { label: 'レバレッジ',   color: '#a78bfa' },
  combinatorial_leap: { label: '✦ 新しい未来', color: '#fbbf24' },
}

const EFFORT_BADGE: Record<EffortLevel, { color: string; label: string }> = {
  low:    { color: '#10b981', label: '習得しやすい' },
  medium: { color: '#3b82f6', label: '標準的な努力' },
  high:   { color: '#f43f5e', label: '要努力' },
}

// ── レコメンドカード ──────────────────────────────────────────

function RecommendCard({ rec }: { rec: Recommendation }) {
  const typeConfig = TYPE_CONFIG[rec.type]
  const effortBadge = EFFORT_BADGE[rec.effortLevel]
  const isCombinatorialLeap = rec.type === 'combinatorial_leap'

  return (
    <div
      style={{
        borderRadius: '12px',
        background: isCombinatorialLeap
          ? 'linear-gradient(135deg, rgba(251,191,36,0.1), rgba(245,158,11,0.04))'
          : 'rgba(255,255,255,0.03)',
        border: isCombinatorialLeap
          ? '1.5px solid rgba(251,191,36,0.35)'
          : '1px solid rgba(255,255,255,0.08)',
        boxShadow: isCombinatorialLeap
          ? '0 0 16px rgba(251,191,36,0.15)'
          : 'none',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      {/* バッジ行 */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 700,
            color: isCombinatorialLeap ? '#fbbf24' : typeConfig.color,
            background: isCombinatorialLeap
              ? 'rgba(251,191,36,0.12)'
              : `${typeConfig.color}18`,
            border: isCombinatorialLeap
              ? '1px solid rgba(251,191,36,0.3)'
              : `1px solid ${typeConfig.color}35`,
            borderRadius: '6px',
            padding: '2px 8px',
            letterSpacing: '0.04em',
          }}
        >
          {typeConfig.label}
        </span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 700,
            color: effortBadge.color,
            background: `${effortBadge.color}18`,
            border: `1px solid ${effortBadge.color}35`,
            borderRadius: '6px',
            padding: '2px 8px',
            letterSpacing: '0.04em',
          }}
        >
          {effortBadge.label}
        </span>
      </div>

      {/* スキル名 */}
      <div
        style={{
          fontSize: '15px',
          fontWeight: 800,
          color: '#f1f5f9',
          lineHeight: 1.3,
          letterSpacing: '-0.01em',
        }}
      >
        {rec.skillName}
      </div>

      {/* 理由 */}
      <div style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.6 }}>
        {rec.reasoning}
      </div>

      {/* futureVision（combinatorial_leap のみ） */}
      {rec.futureVision && (
        <div
          style={{
            marginTop: '8px',
            padding: '8px 10px',
            background: 'rgba(251,191,36,0.06)',
            border: '1px solid rgba(251,191,36,0.15)',
            borderRadius: '6px',
            fontSize: '11px',
            color: '#fbbf24',
            lineHeight: 1.6,
            fontStyle: 'italic',
          }}
        >
          {rec.futureVision}
        </div>
      )}

      {/* MBTI関連性 */}
      {rec.mbtiRelevance && (
        <div
          style={{
            fontSize: '10px',
            color: '#64748b',
            lineHeight: 1.5,
            fontStyle: 'italic',
          }}
        >
          {rec.mbtiRelevance}
        </div>
      )}

      {/* 区切り線 */}
      {rec.actionSteps.length > 0 && (
        <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />
      )}

      {/* アクション */}
      {rec.actionSteps.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div
            style={{
              fontSize: '9px',
              fontWeight: 700,
              color: '#475569',
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              marginBottom: '2px',
            }}
          >
            アクション
          </div>
          {rec.actionSteps.map((action, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '6px',
                fontSize: '11px',
                color: '#64748b',
                lineHeight: 1.5,
              }}
            >
              <span style={{ color: '#334155', flexShrink: 0, marginTop: '1px' }}>•</span>
              {action}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── セクションヘッダー ────────────────────────────────────────

function SectionHeaderNormal({ label }: { label: string }) {
  return (
    <div
      style={{
        fontSize: '10px',
        fontWeight: 700,
        color: '#475569',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        paddingBottom: '6px',
      }}
    >
      {label}
    </div>
  )
}

function SectionHeaderFuture() {
  return (
    <div
      style={{
        borderBottom: '1px solid rgba(251,191,36,0.2)',
        paddingBottom: '6px',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
      }}
    >
      <span
        style={{
          fontSize: '11px',
          fontWeight: 700,
          color: '#fbbf24',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
        }}
      >
        ✦ 新しい未来
      </span>
      <span
        style={{
          fontSize: '10px',
          color: '#64748b',
        }}
      >
        あなただけの掛け合わせ
      </span>
    </div>
  )
}

// ── メインパネル ─────────────────────────────────────────────

export function RecommendPanel() {
  const { isRecommendPanelOpen, toggleRecommendPanel } = useUIStore()
  const { nodes: nodesMap, edges: edgesMap } = useGraphStore()
  const { manualMBTIType } = useSettingsStore()

  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [errorMsg, setErrorMsg] = useState('')

  const nodeCount = nodesMap.size

  const handleAnalyze = async () => {
    setStatus('loading')
    try {
      const nodes = Array.from(nodesMap.values())
      const edges = Array.from(edgesMap.values())
      const result = await getRecommendations({
        nodes,
        edges,
        mbtiType: manualMBTIType ?? null,
      })
      setRecommendations(result)
      setStatus('done')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '不明なエラー')
      setStatus('error')
    }
  }

  const normalRecs = recommendations.filter((r) => r.type !== 'combinatorial_leap')
  const leapRecs = recommendations.filter((r) => r.type === 'combinatorial_leap')

  return (
    <AnimatePresence>
      {isRecommendPanelOpen && (
        <motion.div
          key="recommend-panel"
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          style={{
            position: 'fixed',
            top: '56px',
            right: 0,
            width: '280px',
            background: 'rgba(10,10,22,0.95)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            borderLeft: '1px solid rgba(255,255,255,0.08)',
            padding: '16px',
            zIndex: 101,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            overflowY: 'auto',
            maxHeight: 'calc(100vh - 56px)',
          }}
        >
          {/* ヘッダー */}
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
                fontSize: '13px',
                fontWeight: 700,
                color: '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <span style={{ fontSize: '15px' }}>◎</span>
              成長レコメンド
            </h2>
            <button
              type="button"
              onClick={toggleRecommendPanel}
              style={{
                background: 'rgba(255,255,255,0.06)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '6px',
                color: '#64748b',
                cursor: 'pointer',
                padding: '5px',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <X size={13} />
            </button>
          </div>

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

          {/* MBTIバッジ */}
          {manualMBTIType && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '7px 12px',
                borderRadius: '8px',
                background: 'rgba(167,139,250,0.1)',
                border: '1px solid rgba(167,139,250,0.25)',
              }}
            >
              <span style={{ fontSize: '10px', color: '#64748b', fontWeight: 600 }}>
                あなたのタイプ:
              </span>
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 800,
                  color: '#a78bfa',
                  letterSpacing: '0.08em',
                }}
              >
                {manualMBTIType}
              </span>
            </div>
          )}

          {/* ノードが0件 */}
          {nodeCount === 0 ? (
            <div
              style={{
                padding: '16px',
                borderRadius: '10px',
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.07)',
                fontSize: '12px',
                color: '#475569',
                textAlign: 'center',
                lineHeight: 1.6,
              }}
            >
              スキルツリーを先に生成してください
            </div>
          ) : (
            <>
              {/* 分析ボタン */}
              <button
                onClick={handleAnalyze}
                disabled={status === 'loading'}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  background:
                    status === 'loading'
                      ? 'rgba(167,139,250,0.06)'
                      : 'rgba(167,139,250,0.15)',
                  border: '1px solid rgba(167,139,250,0.35)',
                  color: status === 'loading' ? '#64748b' : '#a78bfa',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: status === 'loading' ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  transition: 'all 0.15s',
                  boxShadow:
                    status === 'loading'
                      ? 'none'
                      : '0 0 12px rgba(167,139,250,0.2)',
                }}
              >
                <span style={{ fontSize: '14px' }}>✦</span>
                {status === 'loading' ? '分析中...' : '成長方向を分析する'}
              </button>

              {/* エラー */}
              {status === 'error' && (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(244,63,94,0.08)',
                    border: '1px solid rgba(244,63,94,0.25)',
                    fontSize: '11px',
                    color: '#f43f5e',
                    lineHeight: 1.5,
                  }}
                >
                  {errorMsg}
                </div>
              )}

              {/* レコメンドカード一覧（2セクション） */}
              {status === 'done' && recommendations.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* 現状の延長線上セクション */}
                  {normalRecs.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <SectionHeaderNormal label="現状の延長線上" />
                      {normalRecs.map((rec, i) => (
                        <RecommendCard key={i} rec={rec} />
                      ))}
                    </div>
                  )}

                  {/* 新しい未来セクション */}
                  {leapRecs.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <SectionHeaderFuture />
                      {leapRecs.map((rec, i) => (
                        <RecommendCard key={i} rec={rec} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 初期状態の説明 */}
              {status === 'idle' && (
                <div
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    fontSize: '11px',
                    color: '#334155',
                    lineHeight: 1.7,
                    textAlign: 'center',
                  }}
                >
                  AIがあなたのスキルツリーとMBTIタイプを分析し、
                  次に伸ばすべきスキルをレコメンドします
                </div>
              )}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
