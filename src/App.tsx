import React, { useState, useEffect } from 'react'
import { SkillTreeCanvas } from './components/graph/SkillTreeCanvas'
import { NodeDetailPanel } from './components/panels/NodeDetailPanel'
import { AddNodePanel } from './components/panels/AddNodePanel'
import { TraitRadarPanel } from './components/panels/TraitRadarPanel'
import { RecommendPanel } from './components/panels/RecommendPanel'
import { ReflectionPanel } from './components/panels/ReflectionPanel'
import { SharePanel } from './components/panels/SharePanel'
import { OnboardingModal } from './components/onboarding/OnboardingModal'
import { useUIStore } from './lib/store/uiStore'
import { useGraphStore } from './lib/store/graphStore'
import { TRAIT_TYPES } from './lib/traitTypes'
import { organizeSkillTree } from './lib/llm/organizer'
import { isLLMEnabled } from './lib/llm/client'
import { COMMON_SKILLS } from './data/commonSkills'

const NODE_TYPES_INFO = [
  { label: '目標', color: '#a78bfa', icon: '◎' },
  { label: '特性', color: '#fbbf24', icon: '◇' },
  { label: 'スキル', color: '#818cf8', icon: '▣' },
  { label: '学習', color: '#34d399', icon: '◈' },
  { label: '課題', color: '#fb7185', icon: '△' },
]

function TopBar({
  onRegenerate,
  onOrganize,
  isOrganizerRunning,
}: {
  onRegenerate: () => void
  onOrganize: () => void
  isOrganizerRunning: boolean
}) {
  const {
    toggleAddNodePanel,
    isAddNodePanelOpen,
    toggleTraitRadarPanel,
    isTraitRadarPanelOpen,
    toggleRecommendPanel,
    isRecommendPanelOpen,
    toggleSharePanel,
    isSharePanelOpen,
    toggleReflectionPanel,
    isReflectionPanelOpen,
  } = useUIStore()
  const getUserPrimaryType = useGraphStore((s) => s.getUserPrimaryType)
  const primaryType = getUserPrimaryType()
  const primaryColor = primaryType ? TRAIT_TYPES[primaryType].color : '#6366f1'

  const btnBase: React.CSSProperties = {
    borderRadius: '8px',
    cursor: 'pointer',
    padding: '7px 14px',
    fontSize: '13px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    transition: 'all 0.15s',
  }

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '54px',
        background: 'rgba(8,8,18,0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        boxShadow: '0 1px 0 rgba(255,255,255,0.03)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: '16px',
        zIndex: 50,
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontWeight: 800,
          fontSize: '16px',
          color: '#f1f5f9',
          letterSpacing: '-0.02em',
        }}
      >
        <span style={{ fontSize: '20px' }}>🌐</span>
        Skill Tree
      </div>

      {/* Node type legend */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          marginLeft: '16px',
          flexShrink: 0,
        }}
      >
        {NODE_TYPES_INFO.map((t) => (
          <div
            key={t.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '11px',
              color: t.color,
              fontWeight: 600,
            }}
          >
            <span style={{ fontSize: '12px' }}>{t.icon}</span>
            {t.label}
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      {/* Share button */}
      <button
        onClick={toggleSharePanel}
        style={{
          ...btnBase,
          background: isSharePanelOpen
            ? 'rgba(56,189,248,0.2)'
            : 'rgba(56,189,248,0.12)',
          border: `1px solid ${isSharePanelOpen ? 'rgba(56,189,248,0.5)' : 'rgba(56,189,248,0.3)'}`,
          color: '#38bdf8',
          boxShadow: isSharePanelOpen ? '0 0 10px rgba(56,189,248,0.3)' : 'none',
        }}
      >
        <span style={{ fontSize: '13px' }}>↗</span>
        共有
      </button>

      {/* Recommend button */}
      <button
        onClick={toggleRecommendPanel}
        style={{
          ...btnBase,
          background: isRecommendPanelOpen
            ? 'rgba(167,139,250,0.2)'
            : 'rgba(167,139,250,0.12)',
          border: `1px solid ${isRecommendPanelOpen ? 'rgba(167,139,250,0.5)' : 'rgba(167,139,250,0.3)'}`,
          color: '#a78bfa',
          boxShadow: isRecommendPanelOpen ? '0 0 10px rgba(167,139,250,0.3)' : 'none',
        }}
      >
        <span style={{ fontSize: '13px' }}>◎</span>
        レコメンド
      </button>

      {/* Trait radar button */}
      <button
        onClick={toggleTraitRadarPanel}
        style={{
          ...btnBase,
          background: isTraitRadarPanelOpen ? `${primaryColor}30` : 'rgba(255,255,255,0.06)',
          border: `1px solid ${isTraitRadarPanelOpen ? primaryColor : 'rgba(255,255,255,0.12)'}`,
          color: isTraitRadarPanelOpen ? primaryColor : '#64748b',
          boxShadow: isTraitRadarPanelOpen ? `0 0 10px ${primaryColor}40` : 'none',
        }}
      >
        {primaryType && (
          <span
            style={{
              display: 'inline-block',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: primaryColor,
              boxShadow: `0 0 5px ${primaryColor}`,
            }}
          />
        )}
        <span style={{ fontSize: '13px' }}>◈</span>
        特性レーダー
      </button>

      {/* Regenerate button */}
      <button
        onClick={onRegenerate}
        style={{
          ...btnBase,
          background: 'rgba(16,185,129,0.12)',
          border: '1px solid rgba(16,185,129,0.3)',
          color: '#34d399',
        }}
      >
        <span style={{ fontSize: '13px' }}>✦</span>
        AI生成
      </button>

      {/* Organize button */}
      <button
        onClick={onOrganize}
        disabled={isOrganizerRunning}
        style={{
          ...btnBase,
          background: 'rgba(251,191,153,0.12)',
          border: '1px solid rgba(251,191,153,0.3)',
          color: '#fdba74',
          cursor: isOrganizerRunning ? 'not-allowed' : 'pointer',
          opacity: isOrganizerRunning ? 0.7 : 1,
        }}
      >
        <span style={{ fontSize: '13px' }}>◈</span>
        {isOrganizerRunning ? '整理中...' : '整理'}
      </button>

      {/* Reflection button */}
      <button
        onClick={toggleReflectionPanel}
        style={{
          ...btnBase,
          background: isReflectionPanelOpen
            ? 'rgba(52,211,153,0.2)'
            : 'rgba(52,211,153,0.12)',
          border: `1px solid ${isReflectionPanelOpen ? 'rgba(52,211,153,0.5)' : 'rgba(52,211,153,0.3)'}`,
          color: '#34d399',
          boxShadow: isReflectionPanelOpen ? '0 0 10px rgba(52,211,153,0.3)' : 'none',
        }}
      >
        <span style={{ fontSize: '13px' }}>◎</span>
        振り返り
      </button>
      {/* Add node button */}
      <button
        onClick={toggleAddNodePanel}
        style={{
          ...btnBase,
          background: isAddNodePanelOpen ? 'rgba(255,255,255,0.08)' : 'rgba(99,102,241,0.2)',
          border: `1px solid ${isAddNodePanelOpen ? 'rgba(255,255,255,0.15)' : 'rgba(99,102,241,0.5)'}`,
          color: isAddNodePanelOpen ? '#94a3b8' : '#818cf8',
          padding: '7px 16px',
        }}
      >
        <span style={{ fontSize: '14px' }}>+</span>
        ノード追加
      </button>
    </div>
  )
}

function App() {
  const { nodes, loadFromDB, updateNodeMetadata } = useGraphStore()
  const { isOrganizerRunning, setOrganizerRunning } = useUIStore()
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [dbLoaded, setDbLoaded] = useState(false)

  useEffect(() => {
    loadFromDB().then(() => setDbLoaded(true))
  }, [loadFromDB])

  useEffect(() => {
    if (dbLoaded && nodes.size === 0) {
      setShowOnboarding(true)
    }
  }, [dbLoaded, nodes.size])

  const handleOrganize = async () => {
    if (!isLLMEnabled()) return
    setOrganizerRunning(true)
    try {
      const nodeArray = Array.from(nodes.values())
      const results = await organizeSkillTree(nodeArray, COMMON_SKILLS)
      for (const r of results) {
        updateNodeMetadata(r.nodeId, {
          isCommon: r.suggestedIsCommon,
          commonSkillId: r.suggestedCommonSkillId ?? undefined,
        })
      }
    } finally {
      setOrganizerRunning(false)
    }
  }

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: '#0d0d1a',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <TopBar
        onRegenerate={() => setShowOnboarding(true)}
        onOrganize={handleOrganize}
        isOrganizerRunning={isOrganizerRunning}
      />

      {/* Canvas fills viewport minus top bar */}
      <div
        style={{
          position: 'absolute',
          top: '54px',
          left: 0,
          right: 0,
          bottom: 0,
        }}
      >
        <SkillTreeCanvas />
      </div>

      {/* Panels */}
      <NodeDetailPanel />
      <AddNodePanel />
      <TraitRadarPanel />
      <RecommendPanel />
      <ReflectionPanel />
      <SharePanel />

      {showOnboarding && (
        <OnboardingModal onComplete={() => setShowOnboarding(false)} />
      )}
    </div>
  )
}

export default App
