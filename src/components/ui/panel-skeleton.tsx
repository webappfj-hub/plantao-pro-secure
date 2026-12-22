import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { PlantaoMark } from '@/components/brand/PlantaoMark';

interface PanelSkeletonProps {
  rows?: number;
  showHeader?: boolean;
  showStats?: boolean;
  className?: string;
}

/** Espera limpa: o escudo e um fio de progresso. Só aparece se demorar um instante. */
export function PanelSkeleton({ className }: PanelSkeletonProps) {
  return (
    <div role="status" aria-label="Carregando" className={cn('flex min-h-[50vh] w-full flex-col items-center justify-center gap-4 opacity-0 [animation:pp-espera_.2s_.25s_forwards]', className)}>
      <PlantaoMark size={52} />
      <span className="block h-[3px] w-32 overflow-hidden rounded bg-muted">
        <span className="block h-full w-1/3 rounded [animation:pp-fio_1s_ease-in-out_infinite]" style={{ background: 'var(--ac)' }} />
      </span>
      <style>{'@keyframes pp-espera{to{opacity:1}}@keyframes pp-fio{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}'}</style>
    </div>
  );
}

export function InlinePanelSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2 p-4 opacity-80">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className="h-3" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}
