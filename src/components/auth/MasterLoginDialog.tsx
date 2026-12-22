import { useEffect, type ReactNode } from 'react';
import { AuthDialog } from './AuthDialog';

interface MasterLoginDialogProps { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }

/** Entrada da administração. Carrega a página /master enquanto a pessoa digita. */
export function MasterLoginDialog({ open, onOpenChange, children }: MasterLoginDialogProps) {
  useEffect(() => { if (open) import('@/pages/Master').catch(() => {}); }, [open]);
  return (
    <AuthDialog open={open} onOpenChange={onOpenChange} variant="master" title="Administração" subtitle="Acesso exclusivo do administrador do sistema.">
      {children}
    </AuthDialog>
  );
}
