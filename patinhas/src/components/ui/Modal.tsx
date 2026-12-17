import { ReactNode, useEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

const tamanhos = {
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  size?: keyof typeof tamanhos
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }: ModalProps) {
  const caixaRef = useRef<HTMLDivElement>(null)
  const fecharRef = useRef(onClose)
  fecharRef.current = onClose // sempre a versão mais recente, sem reabrir o efeito

  useEffect(() => {
    if (!open) return
    const anterior = document.activeElement as HTMLElement | null
    caixaRef.current?.focus() // leitores de tela anunciam o diálogo; Tab fica dentro dele

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        fecharRef.current()
        return
      }
      if (e.key !== 'Tab' || !caixaRef.current) return
      const focaveis = caixaRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focaveis.length === 0) return
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === caixaRef.current)) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primeiro.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      anterior?.focus?.() // devolve o foco para o botão que abriu
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-ink/50" onClick={onClose} aria-hidden="true" />
      <div
        ref={caixaRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn('relative flex focus:outline-none max-h-[90vh] w-full flex-col rounded-3xl bg-sand-card shadow-soft', tamanhos[size])}
      >
        <h3 className="px-6 pt-6">{title}</h3>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4 text-ink">{children}</div>
        <div className="flex justify-end gap-3 border-t border-sand-line px-6 py-4">
          {footer ?? (
            <Button variant="secondary" onClick={onClose}>
              Fechar
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
