import { useEffect } from 'react';
import { refreshPresence, useLiveOnline } from '@/hooks/useVisitorPresence';
import { useUnit } from '@/lib/unitTheme';

/** Mantém este aparelho na contagem ao vivo em qualquer página e informa a troca de unidade. */
export function PresenceSync() {
  const { slug } = useUnit();
  useLiveOnline();
  useEffect(() => { refreshPresence(); }, [slug]);
  return null;
}
