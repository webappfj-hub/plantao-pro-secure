import { describe, expect, it } from 'vitest';
import { getDutyTeam } from './dutyTeam';
import { UNITS, setUnit, unitFromName } from './unitTheme';

describe('tema por unidade', () => {
  it('reconhece a unidade pelo nome do cadastro', () => {
    for (const u of UNITS) expect(unitFromName(u.name)?.slug).toBe(u.slug);
    expect(unitFromName('Centro Socioeducativo Santa Juliana - Acre')?.slug).toBe('juliana');
    expect(unitFromName('Outra')).toBeUndefined();
  });
  it('cada unidade tem cor e ícone próprios', () => {
    expect(new Set(UNITS.map((u) => u.hue)).size).toBe(UNITS.length);
    expect(new Set(UNITS.map((u) => u.icon)).size).toBe(UNITS.length);
  });
  it('troca e guarda a escolha', () => {
    setUnit('jurua');
    expect(document.documentElement.dataset.unit).toBe('jurua');
    expect(document.documentElement.style.getPropertyValue('--uh')).toBe('232');
    expect(localStorage.getItem('plantaopro_unit_v1')).toBe('jurua');
  });
});

describe('escala por unidade', () => {
  it('Feijó e as demais estão em equipes diferentes', () => {
    const now = new Date('2026-12-25T00:00:00Z'); // 19h de 24/12 no Acre
    const amanha = new Date('2026-12-25T12:00:00Z'); // 07h de 25/12, troca de equipe
    expect(getDutyTeam(now, 'feijo').team).toBe('ALFA');
    expect(getDutyTeam(amanha, 'feijo').team).toBe('BRAVO');
    for (const u of UNITS.filter((k) => k.slug !== 'feijo')) {
      expect(getDutyTeam(now, u.slug).team, u.name).toBe('DELTA');
      expect(getDutyTeam(amanha, u.slug).team, u.name).toBe('ALFA');
    }
  });
});
