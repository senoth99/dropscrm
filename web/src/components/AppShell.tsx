'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { logoutAction } from '@/app/actions'

export default function AppShell({
  title,
  tabs,
  actions,
  children,
}: {
  title: React.ReactNode
  tabs?: { label: string; href: string; active: boolean }[]
  actions?: React.ReactNode
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const isHome = pathname === '/'
  const dropMatch = pathname.match(/^\/drops\/([^/]+)/)
  const dropId = dropMatch?.[1]
  const isItem = pathname.includes('/items/')

  const tabClass = (active: boolean) =>
    `flex h-14 items-center px-5 text-[11px] tracking-widest border-b-2 -mb-px ${
      active ? 'border-[#14C97A] text-white font-semibold' : 'border-transparent text-[#C8C8C8]'
    }`

  return (
    <div className="flex min-h-screen flex-col bg-[#050505]">
      <header className="shrink-0 border-b border-[#3D5248]">
        <div className="grid min-h-14 grid-cols-[1fr_auto_1fr] items-center px-4">
          <nav className="flex justify-self-start">
            {tabs?.length ? tabs.map(t => (
              <Link key={t.href} href={t.href} className={tabClass(t.active)}>{t.label}</Link>
            )) : (
              <>
                <Link href="/" className={tabClass(isHome && !dropId)}>ДРОПЫ</Link>
                {dropId && !isItem && <Link href={`/drops/${dropId}`} className={tabClass(true)}>ДРОП</Link>}
                {isItem && <span className={tabClass(true)}>ПОЗИЦИЯ</span>}
              </>
            )}
          </nav>
          <button type="button" onClick={() => router.push('/')} className="justify-self-center border-0 bg-transparent p-1 cursor-pointer">
            <img src="/optimize.gif" alt="CASHER" className="h-10 object-contain" />
          </button>
          <div className="flex justify-self-end">
            <form action={logoutAction}>
              <button type="submit" title="Выход" className="cursor-pointer border-0 bg-transparent p-1 text-[#C8C8C8]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="flex flex-wrap items-start justify-between gap-4 px-6 pt-6">
        <h1 className="text-3xl font-bold uppercase tracking-wide text-white">{title}</h1>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <main className="flex-1 overflow-auto p-6">{children}</main>
    </div>
  )
}
