import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useUIStore } from '../../lib/store/uiStore'
import { useGraphStore } from '../../lib/store/graphStore'
import { useSettingsStore } from '../../lib/store/settingsStore'
import { generateShareText, type ShareFormat, type ShareResult } from '../../lib/llm/sharer'

// ── フォーマット定義 ──────────────────────────────────────────

const FORMAT_CONFIG: Record<
  ShareFormat,
  { label: string; color: string; description: string }
> = {
  linkedin: {
    label: 'LinkedIn',
    color: '#0077b5',
    description: '概要欄向け（300〜500字）',
  },
  twitter: {
    label: 'X/Twitter',
    color: '#1da1f2',
    description: '投稿向け（140字以内）',
  },
  bio: {
    label: 'プロフ文',
    color: '#8b5cf6',
    description: 'ポートフォリオ向け（150〜250字）',
  },
  resume_bullet: {
    label: '職務経歴',
    color: '#10b981',
    description: 'スキル箇条書き（5〜8項目）',
  },
}

const FORMAT_ORDER: ShareFormat[] = ['linkedin', 'twitter', 'bio', 'resume_bullet']

// ── メインパネル ─────────────────────────────────────────────

export function SharePanel() {
  const { isSharePanelOpen, toggleSharePanel } = useUIStore()
  const { nodes: nodesMap } = useGraphStore()
  const { manualMBTIType } = useSettingsStore()

  const [selectedFormat, setSelectedFormat] = useState<ShareFormat>('linkedin')
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [result, setResult] = useState<ShareResult | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [copied, setCopied] = useState(false)

  const nodeCount = nodesMap.size

  const handleGenerate = async () => {
    setStatus('loading')
    setResult(null)
    setErrorMsg('')
    try {
      const nodes = Array.from(nodesMap.values())
      const res = await generateShareText(
        nodes,
        manualMBTIType ?? null,
        selectedFormat,
      )
      setResult(res)
      setStatus('done')
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : '不明なエラー')
      setStatus('error')
    }
  }

  const handleCopy = async () => {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard API not available
    }
  }

  const handleRegenerate = () => {
    handleGenerate()
  }

  return (
    <AnimatePresence>
      {isSharePanelOpen && (
        <motion.div
          key="share-panel"
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          style={{
            position: 'fixed',
            top: '56px',
            right: 0,
            width: '320px',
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
              <span style={{ fontSize: '15px' }}>↗</span>
              共有・エクスポート
            </h2>
            <button
              type="button"
              onClick={toggleSharePanel}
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
              {/* フォーマット選択 */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#475569',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                  }}
                >
                  フォーマット選択
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {FORMAT_ORDER.map((fmt) => {
                    const cfg = FORMAT_CONFIG[fmt]
                    const isSelected = selectedFormat === fmt
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setSelectedFormat(fmt)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          border: `1px solid ${isSelected ? cfg.color : `${cfg.color}40`}`,
                          background: isSelected
                            ? `${cfg.color}22`
                            : 'rgba(255,255,255,0.03)',
                          color: isSelected ? cfg.color : '#64748b',
                          transition: 'all 0.15s',
                          boxShadow: isSelected ? `0 0 8px ${cfg.color}30` : 'none',
                        }}
                      >
                        {cfg.label}
                      </button>
                    )
                  })}
                </div>
                <div
                  style={{
                    fontSize: '11px',
                    color: '#475569',
                  }}
                >
                  {FORMAT_CONFIG[selectedFormat].description}
                </div>
              </div>

              {/* 生成ボタン */}
              <button
                type="button"
                onClick={handleGenerate}
                disabled={status === 'loading'}
                style={{
                  padding: '10px 16px',
                  borderRadius: '10px',
                  background:
                    status === 'loading'
                      ? 'rgba(56,189,248,0.06)'
                      : 'rgba(56,189,248,0.15)',
                  border: '1px solid rgba(56,189,248,0.35)',
                  color: status === 'loading' ? '#64748b' : '#38bdf8',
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
                      : '0 0 12px rgba(56,189,248,0.2)',
                }}
              >
                <span style={{ fontSize: '14px' }}>✦</span>
                {status === 'loading' ? '生成中...' : 'テキストを生成する'}
              </button>

              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)' }} />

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

              {/* 生成結果 */}
              {status === 'done' && result && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div
                    style={{
                      fontSize: '10px',
                      fontWeight: 700,
                      color: '#475569',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                    }}
                  >
                    生成結果
                  </div>

                  <div
                    style={{
                      padding: '12px',
                      borderRadius: '10px',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                      fontSize: '12px',
                      color: '#cbd5e1',
                      lineHeight: 1.8,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      minHeight: '80px',
                    }}
                  >
                    {result.text}
                  </div>

                  <div
                    style={{
                      fontSize: '10px',
                      color: '#475569',
                      textAlign: 'right',
                    }}
                  >
                    文字数: {result.charCount}字
                  </div>

                  {/* アクションボタン */}
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={handleCopy}
                      style={{
                        flex: 1,
                        padding: '9px 12px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: copied
                          ? '1px solid rgba(16,185,129,0.4)'
                          : '1px solid rgba(255,255,255,0.15)',
                        background: copied
                          ? 'rgba(16,185,129,0.12)'
                          : 'rgba(255,255,255,0.06)',
                        color: copied ? '#10b981' : '#94a3b8',
                        transition: 'all 0.15s',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                      }}
                    >
                      <span>{copied ? '✓' : '📋'}</span>
                      {copied ? 'コピーしました！' : 'クリップボードにコピー'}
                    </button>

                    <button
                      type="button"
                      onClick={handleRegenerate}
                      disabled={status === 'loading'}
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.04)',
                        color: '#64748b',
                        transition: 'all 0.15s',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ← 再生成
                    </button>
                  </div>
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
                  フォーマットを選んで「テキストを生成する」を押してください。
                  <br />
                  SNSやポートフォリオ向けの文章をAIが作成します。
                </div>
              )}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
