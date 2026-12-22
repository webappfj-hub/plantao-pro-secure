import type { CSSProperties, ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { TEAM_PHOTO } from '@/components/landing/TeamCall';
import { TEAM_NAME, rotationFrom } from '@/components/landing/schedule';
import { getServerDate } from '@/hooks/useServerTime';
import { getDutyTeam } from '@/lib/dutyTeam';
import { TEAM_COLORS, type TeamKey } from '@/lib/teamColors';
import equipe from '@/assets/home/equipe.webp';
import unidade from '@/assets/midias/hero-agentes-viatura.webp';

type AuthDialogVariant = 'agent' | 'master' | 'admin' | 'register' | 'check';

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: AuthDialogVariant;
  title: string;
  subtitle?: string;
  children: ReactNode;
  /** Com equipe, a janela mostra a foto e a situação dela na escala. */
  team?: string | null;
}

function turnLabel(team: TeamKey) {
  const i = rotationFrom(getDutyTeam(getServerDate()).team).indexOf(team);
  return i === 0 ? 'De plantão agora' : i === 1 ? 'Assume às 07:00' : `Assume em ${i} dias`;
}

/** Janela única de entrada e cadastro: foto de um lado, formulário do outro. */
export function AuthDialog({ open, onOpenChange, variant, title, subtitle, children, team }: AuthDialogProps) {
  const key = String(team ?? '').toUpperCase() as TeamKey;
  const known = key in TEAM_COLORS;
  const admin = variant === 'master' || variant === 'admin';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Formulário com dados digitados: um clique fora não descarta. Fecha pelo X ou Esc.
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        className="fd-auth"
        data-variant={variant}
        style={known ? ({ '--t': TEAM_COLORS[key].hex } as CSSProperties) : undefined}
      >
        <div className="fd-auth-side" aria-hidden>
          <img src={known ? TEAM_PHOTO[key] : admin ? unidade : equipe} alt="" data-team={known} />
          <div>
            <b>{known ? TEAM_NAME[key] : 'PlantãoPro'}</b>
            <span>{known ? turnLabel(key) : admin ? 'Área da administração' : 'Plantão organizado, unidade segura'}</span>
          </div>
        </div>
        <div className="fd-auth-body">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{subtitle || title}</DialogDescription>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
