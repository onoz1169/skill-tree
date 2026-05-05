import { create } from 'zustand'
import type { NodeType } from '../../types'

interface UIState {
  selectedNodeId: string | null
  isAddNodePanelOpen: boolean
  isTraitRadarPanelOpen: boolean
  isRecommendPanelOpen: boolean
  isReflectionPanelOpen: boolean
  isSharePanelOpen: boolean
  searchQuery: string
  filterType: NodeType | 'all'
  isOrganizerRunning: boolean
}

interface UIActions {
  setSelectedNode: (id: string | null) => void
  toggleAddNodePanel: () => void
  toggleTraitRadarPanel: () => void
  toggleRecommendPanel: () => void
  toggleReflectionPanel: () => void
  toggleSharePanel: () => void
  setSearchQuery: (query: string) => void
  setFilterType: (type: NodeType | 'all') => void
  setOrganizerRunning: (v: boolean) => void
}

type UIStore = UIState & UIActions

export const useUIStore = create<UIStore>((set) => ({
  selectedNodeId: null,
  isAddNodePanelOpen: false,
  isTraitRadarPanelOpen: false,
  isRecommendPanelOpen: false,
  isReflectionPanelOpen: false,
  isSharePanelOpen: false,
  searchQuery: '',
  filterType: 'all',
  isOrganizerRunning: false,

  setSelectedNode: (id) => set({ selectedNodeId: id }),
  toggleAddNodePanel: () =>
    set((state) => ({ isAddNodePanelOpen: !state.isAddNodePanelOpen })),
  toggleTraitRadarPanel: () =>
    set((state) => ({ isTraitRadarPanelOpen: !state.isTraitRadarPanelOpen })),
  toggleRecommendPanel: () =>
    set((state) => ({ isRecommendPanelOpen: !state.isRecommendPanelOpen })),
  toggleReflectionPanel: () =>
    set((state) => ({ isReflectionPanelOpen: !state.isReflectionPanelOpen })),
  toggleSharePanel: () =>
    set((state) => ({ isSharePanelOpen: !state.isSharePanelOpen })),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setFilterType: (type) => set({ filterType: type }),
  setOrganizerRunning: (v) => set({ isOrganizerRunning: v }),
}))
