import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'
import type { GraphNode, GraphEdge, NodeType } from '../../types'
import {
  computeUserPrimaryType,
  computeTypeScores,
  type TraitTypeId,
} from '../traitTypes'
import {
  getAllNodes,
  getAllEdges,
  upsertNode,
  deleteNode as dbDeleteNode,
  upsertEdge,
  deleteEdge as dbDeleteEdge,
  addLevelEvent,
} from '../db/database'

interface GraphState {
  nodes: Map<string, GraphNode>
  edges: Map<string, GraphEdge>
}

interface GraphActions {
  loadFromDB: () => Promise<void>
  addNode: (node: Omit<GraphNode, 'id' | 'createdAt' | 'updatedAt'>) => Promise<GraphNode>
  updateNode: (id: string, updates: Partial<GraphNode>) => Promise<void>
  updateNodeMetadata: (id: string, metadata: Record<string, unknown>) => Promise<void>
  removeNode: (id: string) => Promise<void>
  addEdge: (edge: Omit<GraphEdge, 'id' | 'createdAt'>) => Promise<GraphEdge>
  removeEdge: (id: string) => Promise<void>
  levelUp: (nodeId: string, note: string) => Promise<void>
  getNodesByType: (type: NodeType) => GraphNode[]
  getConnectedNodes: (nodeId: string) => GraphNode[]
  getEdgesForNode: (nodeId: string) => GraphEdge[]
  // 特性タイプシステム
  getUserPrimaryType: () => TraitTypeId | null
  getTypeScores: () => Record<TraitTypeId, number>
}

type GraphStore = GraphState & GraphActions

export const useGraphStore = create<GraphStore>((set, get) => ({
  nodes: new Map(),
  edges: new Map(),

  loadFromDB: async () => {
    const [nodes, edges] = await Promise.all([getAllNodes(), getAllEdges()])
    const nodesMap = new Map(nodes.map((n) => [n.id, n]))
    const edgesMap = new Map(edges.map((e) => [e.id, e]))
    set({ nodes: nodesMap, edges: edgesMap })
  },

  addNode: async (nodeData) => {
    const now = new Date().toISOString()
    const node: GraphNode = {
      ...nodeData,
      id: uuidv4(),
      createdAt: now,
      updatedAt: now,
    }
    await upsertNode(node)
    set((state) => {
      const nodes = new Map(state.nodes)
      nodes.set(node.id, node)
      return { nodes }
    })
    return node
  },

  updateNode: async (id, updates) => {
    const existing = get().nodes.get(id)
    if (!existing) return
    const updated: GraphNode = {
      ...existing,
      ...updates,
      id,
      updatedAt: new Date().toISOString(),
    }
    await upsertNode(updated)
    set((state) => {
      const nodes = new Map(state.nodes)
      nodes.set(id, updated)
      return { nodes }
    })
  },

  updateNodeMetadata: async (id, metadata) => {
    const existing = get().nodes.get(id)
    if (!existing) return
    await get().updateNode(id, { metadata: { ...existing.metadata, ...metadata } })
  },

  removeNode: async (id) => {
    await dbDeleteNode(id)
    set((state) => {
      const nodes = new Map(state.nodes)
      nodes.delete(id)
      const edges = new Map(state.edges)
      for (const [eid, edge] of edges) {
        if (edge.source === id || edge.target === id) {
          edges.delete(eid)
        }
      }
      return { nodes, edges }
    })
  },

  addEdge: async (edgeData) => {
    const edge: GraphEdge = {
      ...edgeData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    }
    await upsertEdge(edge)
    set((state) => {
      const edges = new Map(state.edges)
      edges.set(edge.id, edge)
      return { edges }
    })
    return edge
  },

  removeEdge: async (id) => {
    await dbDeleteEdge(id)
    set((state) => {
      const edges = new Map(state.edges)
      edges.delete(id)
      return { edges }
    })
  },

  levelUp: async (nodeId, note) => {
    const node = get().nodes.get(nodeId)
    if (!node) return
    const fromLevel = node.level
    const toLevel = Math.min(fromLevel + 1, 5)
    await get().updateNode(nodeId, { level: toLevel })
    await addLevelEvent({
      nodeId,
      fromLevel,
      toLevel,
      note,
      createdAt: new Date().toISOString(),
    })
  },

  getNodesByType: (type) => {
    return Array.from(get().nodes.values()).filter((n) => n.type === type)
  },

  getConnectedNodes: (nodeId) => {
    const { nodes, edges } = get()
    const connectedIds = new Set<string>()
    for (const edge of edges.values()) {
      if (edge.source === nodeId) connectedIds.add(edge.target)
      else if (edge.target === nodeId) connectedIds.add(edge.source)
    }
    return Array.from(connectedIds)
      .map((id) => nodes.get(id))
      .filter((n): n is GraphNode => n !== undefined)
  },

  getEdgesForNode: (nodeId) => {
    return Array.from(get().edges.values()).filter(
      (e) => e.source === nodeId || e.target === nodeId,
    )
  },

  getUserPrimaryType: () => {
    const traitNodes = Array.from(get().nodes.values()).filter((n) => n.type === 'trait')
    return computeUserPrimaryType(traitNodes)
  },

  getTypeScores: () => {
    const traitNodes = Array.from(get().nodes.values()).filter((n) => n.type === 'trait')
    return computeTypeScores(traitNodes)
  },
}))
