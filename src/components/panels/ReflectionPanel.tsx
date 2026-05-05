import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useUIStore } from '../../lib/store/uiStore'
import { getAllNodes, db } from '../../lib/db/database'
import { generateDeepReflection, type DeepReflection } from '../../lib/llm/reflection'

// ── 定数 ─────────────────────────────────────────────────────────

const ACCENT = '#34d399'

// ── サブコンポーネント ──────────────────────────────────────────

function GrowthScoreBar({ score }: { score: number }) {
  const pct = (score / 10) * 100

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
        }}
      >
        <span style={{ fontSize: '10px', fontWeight: 700, color: '#475569', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
          成長スコア
        </span>
        <span
          style={{
            fontSize: '15px',
            fontWeight: 800,
            color: ACCENT,
            letterSpacing: '-0.01em',
          }}
        >
          {score}
          <span style={{ fontSize: '11px', color: '#475569', fontWeight: 600 }}>/10</span>
        </span>
      </div>
      <div
        style={{
          height: '8px',
          borderRadius: '4px',
          background: 'rgba(255,255,255,0.06)',
          overflow: 'hidden',
        }}
      >
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{
            height: '100%',
            borderRadius: '4px',
            background: `linear-gradient(90deg, #10b981, ${ACCENT})`,
            boxShadow: `0 0 8px rgba(52,211,153,0.5)`,
          }}
        />
      </div>
    </div>
  )
}

function SectionLabel({ label }: { label: string }) {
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

function BulletText({ text }: { text: string }) {
  const lines = text.split('\n').filter((l) => l.trim().length > 0)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
      {lines.map((line, i) => (
        <div
          key={i}
          style={{
            fontSize: '12px',
            color: '#94a3b8',
            lineHeight: 1.6,
          }}
        >
          {line}
        </div>
      ))}
    </div>
  )
}

// ── メインパネル ──────────────────────────────────────────────

export function ReflectionPanel() {
  const { isReflectionPanelOpen, toggleReflectionPanel } = useUIStore()

  const [timeframe, setTimeframe] = useState<'1week' | '1month'>('1week')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<DeepReflection | null>(null)
  const [errorMsg, setErrorMsg] = useState('')

  const handleGenerate = async () => {
    setStatus('loading')
    setErrorMsg('')
    try {
      const nodes = await getAllNodes()
      const allEvents = await db.levelEvents.toArray()

      const cutoff = new Date()
      cutoff.setDate(cutoff.getDate() - (timeframe === '1week' ? 7 : 30))
      const recentEvents = allEvents.filter((e) => new Date(e.createdAt) > cutoff)

      const reflection = await generateDeepReflection(nodes, recentEvents, timeframe)
      setResult(reflection)
      setStatus('done')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '不明なエラー')
      setStatus('error')
    }
  }

  return (
    <AnimatePresence>
      {isReflectionPanelOpen && (
        <motion.div
          key="reflection-panel"
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          style={{
            position: 'fixed',
            top: '56px',
            right: 0,
            width: '300px',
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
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
              <span style={{ fontSize: '15px', color: ACCENT }}>◎</span>
              振り返り
            </h2>
            <button
              type="button"
              onClick={toggleReflectionPanel}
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

          {/* 期間セレクター */}
          <div style={{ display: 'flex', gap: '8px' }}>
            {(['1week', '1month'] as const).map((tf) => {
              const label = tf === '1week' ? '今週' : '今月'
              const active = timeframe === tf
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => {
                    setTimeframe(tf)
                    setStatus('idle')
                    setResult(null)
                  }}
                  style={{
                    flex: 1,
                    padding: '7px 0',
                    borderRadius: '8px',
                    border: active
                      ? `1px solid ${ACCENT}60`
                      : '1px solid rgba(255,255,255,0.1)',
                    background: active
                      ? `rgba(52,211,153,0.12)`
                      : 'rgba(255,255,255,0.04)',
                    color: active ? ACCENT : '#475569',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {/* 生成ボタン */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={status === 'loading'}
            style={{
              padding: '10px 16px',
              borderRadius: '10px',
              background: status === 'loading'
                ? 'rgba(52,211,153,0.06)'
                : 'rgba(52,211,153,0.15)',
              border: `1px solid ${status === 'loading' ? 'rgba(52,211,153,0.2)' : 'rgba(52,211,153,0.4)'}`,
              color: status === 'loading' ? '#475569' : ACCENT,
              fontSize: '13px',
              fontWeight: 700,
              cursor: status === 'loading' ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '7px',
              transition: 'all 0.15s',
              boxShadow: status === 'loading' ? 'none' : `0 0 12px rgba(52,211,153,0.2)`,
            }}
          >
            <span style={{ fontSize: '14px' }}>◎</span>
            {status === 'loading' ? '生成中...' : '振り返りを生成する'}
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

          {/* 初期状態 */}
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
              期間を選択して振り返りを生成します。
              レベルアップの記録をもとに成長スコアや次のアクションを提案します。
            </div>
          )}

          {/* 結果 */}
          {status === 'done' && result && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* 成長スコア */}
              <GrowthScoreBar score={result.growthScore} />

              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

              {/* 励ましメッセージ */}
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: 'rgba(52,211,153,0.06)',
                  border: '1px solid rgba(52,211,153,0.15)',
                  fontSize: '12px',
                  color: '#a7f3d0',
                  lineHeight: 1.7,
                  fontStyle: 'italic',
                }}
              >
                {result.encouragement}
              </div>

              {/* 達成したこと */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <SectionLabel label="達成したこと" />
                <BulletText text={result.achievements} />
              </div>

              {/* 次のアクション */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <SectionLabel label="次のアクション" />
                <BulletText text={result.nextActions} />
              </div>

              {/* 気づき */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <SectionLabel label="気づき" />
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.07)',
                    fontSize: '12px',
                    color: '#64748b',
                    lineHeight: 1.6,
                    fontStyle: 'italic',
                  }}
                >
                  {result.insight}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
