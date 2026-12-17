export type IconName = 'arrow' | 'shield' | 'chart' | 'wallet' | 'users' | 'menu' | 'close'

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>, shield: <><path d="M12 3 5 6v5c0 4.9 3 8.8 7 10 4-1.2 7-5.1 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>, chart: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="m7 15 4-4 3 2 5-6" /></>, wallet: <><path d="M4 7a3 3 0 0 1 3-3h10v16H7a3 3 0 0 1-3-3V7Z" /><path d="M17 8h3v8h-3a2 2 0 0 1 0-4h3" /></>, users: <><path d="M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 20v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>, menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>, close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
