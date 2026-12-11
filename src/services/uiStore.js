import { create } from 'zustand'

// Phone layout: whether the sidebar drawer is open.
const useUiStore = create((set) => ({
    navOpen: false,
    openNav: () => set({ navOpen: true }),
    closeNav: () => set({ navOpen: false }),
    toggleNav: () => set(s => ({ navOpen: !s.navOpen })),
}))

export default useUiStore
