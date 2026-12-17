import { ReactNode } from 'react'
import { Button, Modal } from '@/components/ui'

/** Confirmação antes de uma ação séria (excluir, suspender, promover…). */
export function ConfirmarModal({
  aberto,
  titulo,
  children,
  textoConfirmar,
  perigo = false,
  ocupado = false,
  onConfirmar,
  onCancelar,
}: {
  aberto: boolean
  titulo: string
  children: ReactNode
  textoConfirmar: string
  perigo?: boolean
  ocupado?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}) {
  return (
    <Modal
      open={aberto}
      onClose={() => (ocupado ? undefined : onCancelar())}
      title={titulo}
      footer={
        <>
          <Button variant="secondary" onClick={onCancelar} disabled={ocupado}>
            Voltar
          </Button>
          <Button variant={perigo ? 'danger' : 'primary'} onClick={onConfirmar} disabled={ocupado}>
            {ocupado ? 'Aguarde…' : textoConfirmar}
          </Button>
        </>
      }
    >
      <div className="text-sm text-ink-soft">{children}</div>
    </Modal>
  )
}
