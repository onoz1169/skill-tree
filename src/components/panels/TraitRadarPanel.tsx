import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useUIStore } from '../../lib/store/uiStore'
import { useGraphStore } from '../../lib/store/graphStore'
import { useSettingsStore, VALID_MBTI_TYPES, type MBTIType } from '../../lib/store/settingsStore'
import {
  TRAIT_TYPE_IDS,
  TRAIT_TYPES,
  MBTI_16_TYPES,
  deriveMBTIType,
  type TraitTypeId,
} from '../../lib/traitTypes'

const ANGLES: Record<TraitTypeId, number> = {
  intuition:    90,
  extraversion: 0,
  thinking:     -90,
  judging:      180,
}

const CX = 110
const CY = 110
const MAX_RADIUS = 85
const GRID_LEVELS = 4

function polarToCartesian(angleDeg: number, radius: number) {
  const rad = (angleDeg * Math.PI) / 180
  return { x: CX + radius * Math.cos(rad), y: CY - radius * Math.sin(rad) }
}

function RadarGrid() {
  return (
    <>
      {[1, 2, 3, 4].map((level) => {
        const r = (MAX_RADIUS * level) / GRID_LEVELS
        const points = TRAIT_TYPE_IDS.map((tid) => {
          const pt = polarToCartesian(ANGLES[tid], r)
          return `${pt.x},${pt.y}`
        }).join(' ')
        return <polygon key={level} points={points} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={1} />
      })}
      {TRAIT_TYPE_IDS.map((tid) => {
        const outer = polarToCartesian(ANGLES[tid], MAX_RADIUS)
        return <line key={tid} x1={CX} y1={CY} x2={outer.x} y2={outer.y} stroke="rgba(255,255,255,0.07)" strokeWidth={1} />
      })}
    </>
  )
}

interface RadarChartProps {
  scores: Record<TraitTypeId, number>
  primaryType: TraitTypeId | null
}

function RadarChart({ scores, primaryType }: RadarChartProps) {
  const maxScore = Math.max(...Object.values(scores), 1)
  const polygonPoints = TRAIT_TYPE_IDS.map((tid) => {
    const r = MAX_RADIUS * (scores[tid] / maxScore)
    const pt = polarToCartesian(ANGLES[tid], r)
    return `${pt.x},${pt.y}`
  }).join(' ')
  const primaryColor = primaryType ? TRAIT_TYPES[primaryType].color : '#6366f1'

  return (
    <svg width={CX * 2} height={CY * 2} style={{ display: 'block', margin: '0 auto' }}>
      <RadarGrid />
      <polygon points={polygonPoints} fill={`${primaryColor}20`} stroke={primaryColor} strokeWidth={1.5} />
      {TRAIT_TYPE_IDS.map((tid) => {
        const r = MAX_RADIUS * (scores[tid] / maxScore)
        const pt = polarToCartesian(ANGLES[tid], r)
        const tc = TRAIT_TYPES[tid]
        const isPrimary = tid === primaryType
        const labelPt = polarToCartesian(ANGLES[tid], MAX_RADIUS + 18)
        const oppPt = polarToCartesian(ANGLES[tid] + 180, MAX_RADIUS + 18)
        return (
          <g key={tid}>
            <text x={labelPt.x} y={labelPt.y} textAnchor="middle" dominantBaseline="middle"
              fontSize={isPrimary ? '9' : '8'} fontWeight={isPrimary ? 700 : 600}
              fill={isPrimary ? tc.color : 'rgba(148,163,184,0.85)'}
            >{tc.highPole}</text>
            <text x={oppPt.x} y={oppPt.y} textAnchor="middle" dominantBaseline="middle"
              fontSize="7" fill="rgba(100,116,139,0.45)"
            >{tc.lowPole}</text>
            <circle cx={pt.x} cy={pt.y} r={isPrimary ? 5 : 3} fill={tc.color}
              style={isPrimary ? { filter: `drop-shadow(0 0 4px ${tc.color})` } : {}}
            />
          </g>
        )
      })}
    </svg>
  )
}

export function TraitRadarPanel() {
  const { isTraitRadarPanelOpen, toggleTraitRadarPanel } = useUIStore()
  const getTypeScores = useGraphStore((s) => s.getTypeScores)
  const getUserPrimaryType = useGraphStore((s) => s.getUserPrimaryType)
  const { manualMBTIType, setManualMBTIType } = useSettingsStore()

  const [mbtiInput, setMbtiInput] = useState('')
  const [inputError, setInputError] = useState('')

  const scores = getTypeScores()
  const primaryType = getUserPrimaryType()
  const hasData = Object.values(scores).some((v) => v > 0)

  // 手動設定優先、なければ推定値
  const computedMBTI = deriveMBTIType(scores)
  const displayMBTI = manualMBTIType ?? (hasData ? computedMBTI : null)
  const mbtiInfo = displayMBTI ? MBTI_16_TYPES[displayMBTI] : null

  const handleMBTISubmit = () => {
    const upper = mbtiInput.trim().toUpperCase() as MBTIType
    if (VALID_MBTI_TYPES.includes(upper)) {
      setManualMBTIType(upper)
      setMbtiInput('')
      setInputError('')
    } else {
      setInputError('有効なMBTIタイプを入力してください（例: INTJ）')
    }
  }

  return (
    <AnimatePresence>
      {isTraitRadarPanelOpen && (
        <motion.div
          key="trait-radar-panel"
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
            zIndex: 100,
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
            overflowY: 'auto',
            maxHeight: 'calc(100vh - 56px)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '15px' }}>◈</span>
              MBTIプロファイル
            </h2>
            <button type="button" onClick={toggleTraitRadarPanel}
              style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', color: '#64748b', cursor: 'pointer', padding: '5px', display: 'flex', alignItems: 'center' }}
            >
              <X size={13} />
            </button>
          </div>

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

          {/* MBTI タイプ表示 */}
          {displayMBTI ? (
            <div style={{
              padding: '12px',
              borderRadius: '12px',
              background: `linear-gradient(135deg, ${mbtiInfo?.color ?? '#6366f1'}18, ${mbtiInfo?.color ?? '#6366f1'}06)`,
              border: `1px solid ${mbtiInfo?.color ?? '#6366f1'}35`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2px' }}>
                <div style={{ fontSize: '9px', color: '#475569', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {manualMBTIType ? '手動設定' : '推定タイプ'}
                </div>
                {manualMBTIType && (
                  <button
                    onClick={() => setManualMBTIType(null)}
                    style={{ fontSize: '9px', color: '#475569', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    リセット
                  </button>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                <span style={{ fontSize: '24px', fontWeight: 800, color: mbtiInfo?.color ?? '#6366f1', letterSpacing: '0.08em', lineHeight: 1 }}>
                  {displayMBTI}
                </span>
                <span style={{ fontSize: '13px', fontWeight: 600, color: '#94a3b8' }}>
                  {mbtiInfo?.ja}
                </span>
              </div>
              {mbtiInfo && (
                <div style={{ fontSize: '10px', color: '#64748b', marginTop: '5px', lineHeight: 1.55 }}>
                  {mbtiInfo.description}
                </div>
              )}
            </div>
          ) : (
            <div style={{ padding: '10px 12px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', fontSize: '11px', color: '#475569', textAlign: 'center' }}>
              特性ノードを追加するか、MBTIタイプを直接入力してください
            </div>
          )}

          {/* MBTI 手動入力 */}
          <div>
            <div style={{ fontSize: '10px', color: '#475569', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '6px' }}>
              MBTIを直接入力
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                value={mbtiInput}
                onChange={(e) => { setMbtiInput(e.target.value.toUpperCase()); setInputError('') }}
                onKeyDown={(e) => e.key === 'Enter' && handleMBTISubmit()}
                placeholder="例: INTJ"
                maxLength={4}
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  background: 'rgba(255,255,255,0.05)',
                  border: `1px solid ${inputError ? 'rgba(244,63,94,0.4)' : 'rgba(255,255,255,0.1)'}`,
                  borderRadius: '8px',
                  color: '#f1f5f9',
                  fontSize: '13px',
                  fontWeight: 700,
                  letterSpacing: '0.1em',
                  outline: 'none',
                }}
              />
              <button
                onClick={handleMBTISubmit}
                style={{
                  padding: '7px 12px',
                  background: 'rgba(99,102,241,0.2)',
                  border: '1px solid rgba(99,102,241,0.4)',
                  borderRadius: '8px',
                  color: '#818cf8',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                設定
              </button>
            </div>
            {inputError && <div style={{ fontSize: '10px', color: '#f43f5e', marginTop: '4px' }}>{inputError}</div>}
          </div>

          {/* レーダーチャート */}
          {hasData ? (
            <RadarChart scores={scores} primaryType={primaryType} />
          ) : (
            <svg width={CX * 2} height={CY * 2} style={{ display: 'block', margin: '0 auto' }}>
              {[1, 2, 3, 4].map((level) => {
                const r = (MAX_RADIUS * level) / GRID_LEVELS
                const points = TRAIT_TYPE_IDS.map((tid) => {
                  const pt = polarToCartesian(ANGLES[tid], r)
                  return `${pt.x},${pt.y}`
                }).join(' ')
                return <polygon key={level} points={points} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
              })}
              {TRAIT_TYPE_IDS.map((tid) => {
                const outer = polarToCartesian(ANGLES[tid], MAX_RADIUS)
                const tc = TRAIT_TYPES[tid]
                const labelPt = polarToCartesian(ANGLES[tid], MAX_RADIUS + 18)
                const oppPt = polarToCartesian(ANGLES[tid] + 180, MAX_RADIUS + 18)
                return (
                  <g key={tid}>
                    <line x1={CX} y1={CY} x2={outer.x} y2={outer.y} stroke="rgba(255,255,255,0.05)" strokeWidth={1} />
                    <text x={labelPt.x} y={labelPt.y} textAnchor="middle" dominantBaseline="middle" fontSize="8" fill="rgba(100,116,139,0.5)">{tc.highPole}</text>
                    <text x={oppPt.x} y={oppPt.y} textAnchor="middle" dominantBaseline="middle" fontSize="7" fill="rgba(100,116,139,0.3)">{tc.lowPole}</text>
                  </g>
                )
              })}
              <text x={CX} y={CY} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="rgba(100,116,139,0.4)">データなし</text>
            </svg>
          )}

          {/* 4次元スコアリスト */}
          {hasData && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {TRAIT_TYPE_IDS.map((tid) => {
                const tc = TRAIT_TYPES[tid]
                const score = scores[tid]
                const maxScore = Math.max(...Object.values(scores), 1)
                const pct = (score / maxScore) * 100
                const isPrimary = tid === primaryType
                const pole = score > 0 ? tc.highPole : tc.lowPole
                return (
                  <div key={tid}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '3px' }}>
                      <span style={{ fontSize: '10px', color: isPrimary ? tc.color : '#475569', fontWeight: isPrimary ? 700 : 400 }}>{tc.axis}</span>
                      <span style={{ fontSize: '10px', color: isPrimary ? tc.color : '#475569', fontWeight: 700 }}>{pole}</span>
                    </div>
                    <div style={{ height: '3px', borderRadius: '2px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                      <div style={{ width: `${pct}%`, height: '100%', borderRadius: '2px', background: tc.color, transition: 'width 0.4s ease' }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div style={{ height: '1px', background: 'rgba(255,255,255,0.05)' }} />

          {/* 16タイプグリッド */}
          <div>
            <div style={{ fontSize: '9px', color: '#334155', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '8px' }}>
              16タイプ
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
              {Object.values(MBTI_16_TYPES).map((t) => {
                const isActive = t.name === displayMBTI
                return (
                  <button
                    key={t.name}
                    title={`${t.ja}: ${t.description}`}
                    onClick={() => setManualMBTIType(t.name as MBTIType)}
                    style={{
                      padding: '5px 4px',
                      borderRadius: '6px',
                      background: isActive ? `${t.color}20` : 'rgba(255,255,255,0.02)',
                      border: `1px solid ${isActive ? t.color : 'rgba(255,255,255,0.05)'}`,
                      fontSize: '9px',
                      fontWeight: isActive ? 700 : 400,
                      color: isActive ? t.color : '#334155',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      boxShadow: isActive ? `0 0 8px ${t.color}30` : 'none',
                    }}
                  >
                    {t.name}
                  </button>
                )
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
