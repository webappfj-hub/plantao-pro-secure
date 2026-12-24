import { tocar, type Timbre } from '@/lib/som';
import { useState, useCallback, useEffect } from 'react';

type SoundType = 
  | 'theme-change' 
  | 'notification' 
  | 'click' 
  | 'success' 
  | 'error' 
  | 'shift-start' 
  | 'shift-end' 
  | 'hover' 
  | 'card-select' 
  | 'button-press' 
  | 'nav-click'
  | 'tactical-click'
  | 'tactical-hover'
  | 'tactical-confirm'
  | 'status-change'
  | 'radio-static'
  | 'access-denied';

type ThemeType = 'tactical' | 'cyber' | 'crimson' | 'arctic' | 'sovereign' | 'nexus' | 'ember' | 'system';

const TIMBRE: Record<SoundType, Timbre> = {
  'theme-change': 'tema', notification: 'aviso', click: 'clique', success: 'sucesso', error: 'erro', 'shift-start': 'inicio', 'shift-end': 'fim', hover: 'passar', 'card-select': 'escolher', 'button-press': 'clique', 'nav-click': 'clique',
  'tactical-click': 'clique', 'tactical-hover': 'passar', 'tactical-confirm': 'escolher', 'status-change': 'estado', 'radio-static': 'squelch', 'access-denied': 'negado',
};
/** Cada tema toca o mesmo timbre num tom próprio. */
const TOM: Record<ThemeType, number> = { tactical: 1, system: 1, cyber: 0.891, crimson: 0.944, arctic: 1.189, sovereign: 0.794, nexus: 1.059, ember: 0.841 };

export function useSoundEffects() {
  const [isSoundEnabled, setIsSoundEnabled] = useState(() => {
    const saved = localStorage.getItem('plantaopro-sound-enabled');
    return saved !== 'false';
  });

  useEffect(() => {
    localStorage.setItem('plantaopro-sound-enabled', String(isSoundEnabled));
  }, [isSoundEnabled]);

  // Get current theme from localStorage
  const getCurrentTheme = useCallback((): ThemeType => {
    const saved = localStorage.getItem('plantaopro-theme');
    return (saved as ThemeType) || 'tactical';
  }, []);

  const playSound = useCallback((type: SoundType, themeOverride?: ThemeType) => {
    if (isSoundEnabled) tocar(TIMBRE[type], { tom: TOM[themeOverride || getCurrentTheme()] ?? 1 });
  }, [isSoundEnabled, getCurrentTheme]);

  const toggleSound = useCallback(() => {
    setIsSoundEnabled(prev => !prev);
  }, []);

  return {
    isSoundEnabled,
    toggleSound,
    playSound,
  };
}
