'use client'

import { useEffect } from 'react'

export default function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050505]/90 p-4" onClick={onClose} role="presentation">
      <div className="card w-full max-w-md p-6" onClick={e => e.stopPropagation()}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="label-caps">{title}</h3>
          <button type="button" onClick={onClose} className="cursor-pointer border-0 bg-transparent text-xl text-[#C8C8C8]">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}
