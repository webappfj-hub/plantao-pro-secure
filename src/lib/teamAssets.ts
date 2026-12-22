// Team image assets — pôsteres oficiais reais (fornecidos pelo usuário),
// substituindo os assets quebrados do CDN do Lovable.
//
// Convertidos de PNG (~460-510KB cada, causando o "flash de cor sólida
// antes da foto carregar" ao clicar nos cards de equipe) para WebP
// (~37-52KB, mesma qualidade visual, ~12x menor).
import alfaPoster from '@/assets/midias/team-alfa.webp';
import bravoPoster from '@/assets/midias/team-bravo.webp';
import charliePoster from '@/assets/midias/team-charlie.webp';
import deltaPoster from '@/assets/midias/team-delta.webp';
const alfaPosterWebp = alfaPoster;
const bravoPosterWebp = bravoPoster;
const charliePosterWebp = charliePoster;
const deltaPosterWebp = deltaPoster;
// Emblemas — arquivos locais reais (não dependem do CDN do Lovable).
import alfaEmblem from '@/assets/teams/alfa-shield-v2.webp';
import bravoEmblem from '@/assets/teams/bravo-helmet-v2.webp';
import charlieEmblem from '@/assets/teams/charlie-optics-v2.webp';
import deltaEmblem from '@/assets/teams/delta-radio-v2.webp';
import panelsBg from '@/assets/midias/hero-agentes-viatura.webp';
import homeBackgroundAsset from '@/assets/home-background.png.asset.json';
const homeBackground = homeBackgroundAsset.url;
import homeBackgroundWebp from '@/assets/home-background.webp';
import loginBackgroundWebp from '@/assets/login-background.webp';
const loginBackground = loginBackgroundWebp;

export const teamPosters: Record<string, string> = {
  ALFA: alfaPoster,
  BRAVO: bravoPoster,
  CHARLIE: charliePoster,
  DELTA: deltaPoster,
};

export const teamPostersWebp: Record<string, string> = {
  ALFA: alfaPosterWebp,
  BRAVO: bravoPosterWebp,
  CHARLIE: charliePosterWebp,
  DELTA: deltaPosterWebp,
};

export const teamEmblems: Record<string, string> = {
  ALFA: alfaEmblem,
  BRAVO: bravoEmblem,
  CHARLIE: charlieEmblem,
  DELTA: deltaEmblem,
};

export const getTeamEmblem = (team: string | null): string | null => {
  if (!team) return null;
  return teamEmblems[team.toUpperCase()] || null;
};

export const teamColors: Record<string, {
  primary: string;      // Acento principal (títulos, brasão glow, borda foco)
  secondary: string;    // Tom profundo (gradientes, hover pressionado)
  glow: string;         // Sombra difusa
  onPrimary: string;    // Texto sobre cor primária (contraste AA)
  ring: string;         // Cor do anel de foco
  hover: string;        // Fundo de hover mais claro
}> = {
  // Mesmas cores das artes oficiais (lib/teamColors.ts).
  ALFA: {
    primary: '#5b97f5',
    secondary: '#1c3f7d',
    glow: 'rgba(91, 151, 245, 0.35)',
    onPrimary: '#071329',
    ring: '#9cc0fa',
    hover: '#3f7fe6',
  },
  BRAVO: {
    primary: '#3dbb80',
    secondary: '#14583a',
    glow: 'rgba(61, 187, 128, 0.35)',
    onPrimary: '#03160d',
    ring: '#86d8b1',
    hover: '#2ba36b',
  },
  CHARLIE: {
    primary: '#ee6a6e',
    secondary: '#7a1f23',
    glow: 'rgba(238, 106, 110, 0.35)',
    onPrimary: '#1f0506',
    ring: '#f5a3a5',
    hover: '#dc4f54',
  },
  DELTA: {
    primary: '#e8b448',
    secondary: '#6d4c0e',
    glow: 'rgba(232, 180, 72, 0.35)',
    onPrimary: '#1a1204',
    ring: '#f2d18c',
    hover: '#d39d2c',
  },
};

export const getTeamPoster = (team: string | null): string | null => {
  if (!team) return null;
  return teamPosters[team.toUpperCase()] || null;
};

export const getTeamPosterWebp = (team: string | null): string | null => {
  if (!team) return null;
  return teamPostersWebp[team.toUpperCase()] || null;
};

export const getTeamColors = (team: string | null) => {
  if (!team) return teamColors.ALFA;
  return teamColors[team.toUpperCase()] || teamColors.ALFA;
};

export { panelsBg, homeBackground, homeBackgroundWebp, loginBackground, loginBackgroundWebp };
