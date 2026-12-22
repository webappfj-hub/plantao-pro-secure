import { AgentQuickServicesMenu } from '@/components/AgentQuickServicesMenu';
import { RadioPlayerWidget } from '@/components/RadioPlayerWidget';
import { ColorModeToggle } from '@/components/ColorModeToggle';
import { FullscreenButton } from '@/components/FullscreenButton';
import { cn } from '@/lib/utils';

/** Controles do cabeçalho: menu, rádio, tema e tela cheia. */
export function OperatorHeaderControls({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-1.5', className)}>
      <RadioPlayerWidget variant="header" />
      <ColorModeToggle variant="header" />
      <FullscreenButton className="hidden sm:inline-flex" />
      <AgentQuickServicesMenu variant="header" />
    </div>
  );
}
