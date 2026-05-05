import { useEffect, useCallback, useState } from 'react'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  type NodeChange,
  type OnNodesChange,
  type Connection,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { nodeTypes } from './nodeTypes'
import { edgeTypes } from './edgeTypes'
import { useGraphStore } from '../../lib/store/graphStore'
import { useUIStore } from '../../lib/store/uiStore'
import type { GraphNode, NodeType, EdgeType } from '../../types'

const NODE_TYPE_COLORS: Record<NodeType, string> = {
  trait: '#f59e0b',
  skill: '#6366f1',
  learning: '#10b981',
  goal: '#8b5cf6',
  challenge: '#f43f5e',
}

const EDGE_TYPES: { type: EdgeType; label: string; description: string; color: string }[] = [
  { type: 'leverages',      label: '活かす',  description: '特性がスキルを後押しする',     color: '#f59e0b' },
  { type: 'strengthens',    label: '強化する', description: 'スキルが別のスキルを強める',   color: '#6366f1' },
  { type: 'prerequisite',   label: '前提',     description: '習得に必要な先行スキル',       color: '#94a3b8' },
  { type: 'contributes_to', label: '貢献',     description: '目標に向けて貢献する',         color: '#8b5cf6' },
  { type: 'addresses',      label: '対処',     description: 'スキルが課題を解決する',       color: '#f43f5e' },
  { type: 'derives_from',   label: '派生',     description: '学習から生まれたスキル',       color: '#10b981' },
]

interface PendingConnection {
  source: string
  target: string
}

function EdgeTypeDialog({
  onSelect,
  onCancel,
}: {
  pending: PendingConnection
  onSelect: (type: EdgeType) => void
  onCancel: () => void
}) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.6)',
        backdropFilter: 'blur(4px)',
      }}
      onClick={onCancel}
    >
      <div
        style={{
          background: 'rgba(13,13,26,0.98)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: '16px',
          padding: '20px',
          width: '320px',
          boxShadow: '0 0 40px rgba(0,0,0,0.6)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#f1f5f9', marginBottom: '12px' }}>
          接続の種類を選択
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {EDGE_TYPES.map((et) => (
            <button
              key={et.type}
              onClick={() => onSelect(et.type)}
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: `1px solid rgba(255,255,255,0.1)`,
                borderRadius: '10px',
                color: '#e2e8f0',
                cursor: 'pointer',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                textAlign: 'left',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.background = `${et.color}18`
                ;(e.currentTarget as HTMLButtonElement).style.borderColor = `${et.color}60`
              }}
              onMouseLeave={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.background = 'rgba(255,255,255,0.04)'
                ;(e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,255,255,0.1)'
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: et.color,
                  flexShrink: 0,
                  boxShadow: `0 0 6px ${et.color}`,
                }}
              />
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600 }}>{et.label}</div>
                <div style={{ fontSize: '11px', color: '#64748b', marginTop: '1px' }}>{et.description}</div>
              </div>
            </button>
          ))}
        </div>
        <button
          onClick={onCancel}
          style={{
            marginTop: '12px',
            width: '100%',
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '8px',
            color: '#475569',
            cursor: 'pointer',
            padding: '8px',
            fontSize: '12px',
          }}
        >
          キャンセル
        </button>
      </div>
    </div>
  )
}

function EmptyStateHint() {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        gap: '8px',
      }}
    >
      <div style={{ fontSize: '48px', opacity: 0.15 }}>🌐</div>
      <div style={{ fontSize: '15px', fontWeight: 600, color: 'rgba(255,255,255,0.2)' }}>
        スキルツリーが空です
      </div>
      <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.1)', textAlign: 'center', lineHeight: 1.6 }}>
        「+ ノード追加」からあなたの特性・スキル・学習を追加しましょう<br />
        ノード同士をドラッグで接続できます
      </div>
    </div>
  )
}

function toReactFlowNodes(graphNodes: GraphNode[]): Node[] {
  return graphNodes.map((n) => ({
    id: n.id,
    type: 'skillTreeNode',
    position: n.position,
    data: { node: n },
    selected: false,
  }))
}

function SkillTreeCanvasInner() {
  const { nodes: graphNodesMap, edges: graphEdgesMap, loadFromDB, updateNode, addEdge } = useGraphStore()
  const { setSelectedNode } = useUIStore()
  const [pendingConnection, setPendingConnection] = useState<PendingConnection | null>(null)

  const graphNodes = Array.from(graphNodesMap.values())
  const graphEdges = Array.from(graphEdgesMap.values())

  const initialNodes: Node[] = toReactFlowNodes(graphNodes)
  const initialEdges: Edge[] = graphEdges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    type: 'animatedEdge',
    data: { edge: e },
  }))

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges] = useEdgesState(initialEdges)

  useEffect(() => {
    loadFromDB().catch(console.error)
  }, [loadFromDB])

  useEffect(() => {
    setNodes(toReactFlowNodes(Array.from(graphNodesMap.values())))
  }, [graphNodesMap, setNodes])

  useEffect(() => {
    setEdges(
      Array.from(graphEdgesMap.values()).map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        type: 'animatedEdge',
        data: { edge: e },
      })),
    )
  }, [graphEdgesMap, setEdges])

  const handleNodesChange: OnNodesChange = useCallback(
    (changes: NodeChange[]) => {
      onNodesChange(changes)
      for (const change of changes) {
        if (change.type === 'position' && change.dragging === false && change.position) {
          updateNode(change.id, { position: change.position }).catch(console.error)
        }
      }
    },
    [onNodesChange, updateNode],
  )

  const handleConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target) return
    setPendingConnection({ source: connection.source, target: connection.target })
  }, [])

  const handleEdgeTypeSelect = useCallback(
    async (edgeType: EdgeType) => {
      if (!pendingConnection) return
      await addEdge({
        source: pendingConnection.source,
        target: pendingConnection.target,
        type: edgeType,
        weight: 1,
      })
      setPendingConnection(null)
    },
    [pendingConnection, addEdge],
  )

  const isEmpty = graphNodes.length === 0

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {isEmpty && <EmptyStateHint />}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onConnect={handleConnect}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodeClick={(_evt, node) => setSelectedNode(node.id)}
        onPaneClick={() => setSelectedNode(null)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
        style={{ background: '#0d0d1a' }}
        connectionLineStyle={{ stroke: 'rgba(255,255,255,0.3)', strokeWidth: 2 }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={24}
          size={1}
          color="rgba(255,255,255,0.08)"
        />
        <Controls
          position="bottom-left"
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
          }}
        />
        <MiniMap
          position="bottom-right"
          nodeColor={(node) => {
            const graphNode = (node.data as { node: GraphNode }).node
            return graphNode ? NODE_TYPE_COLORS[graphNode.type] : '#6366f1'
          }}
          style={{
            background: 'rgba(13,13,26,0.8)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '8px',
          }}
          maskColor="rgba(0,0,0,0.5)"
        />
      </ReactFlow>
      {pendingConnection && (
        <EdgeTypeDialog
          pending={pendingConnection}
          onSelect={handleEdgeTypeSelect}
          onCancel={() => setPendingConnection(null)}
        />
      )}
    </div>
  )
}

export function SkillTreeCanvas() {
  return (
    <ReactFlowProvider>
      <SkillTreeCanvasInner />
    </ReactFlowProvider>
  )
}
