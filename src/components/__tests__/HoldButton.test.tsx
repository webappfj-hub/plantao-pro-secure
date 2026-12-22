import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HoldButton } from '@/components/ui/hold-button';

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

const setup = () => { const onHold = vi.fn(); render(<HoldButton action="Excluir aviso" onHold={onHold}>x</HoldButton>); return { onHold, b: screen.getByRole('button') }; };

it('não exclui com um clique rápido', () => {
  const { onHold, b } = setup();
  fireEvent.pointerDown(b, { button: 0 }); act(() => { vi.advanceTimersByTime(200); }); fireEvent.pointerUp(b); fireEvent.click(b, { detail: 1 });
  act(() => { vi.advanceTimersByTime(2000); });
  expect(onHold).not.toHaveBeenCalled();
});
it('exclui uma única vez ao segurar', () => {
  const { onHold, b } = setup();
  fireEvent.pointerDown(b, { button: 0 }); act(() => { vi.advanceTimersByTime(950); }); fireEvent.pointerUp(b); fireEvent.click(b, { detail: 1 });
  expect(onHold).toHaveBeenCalledTimes(1);
});
it('funciona segurando Enter e cancela ao soltar antes', () => {
  const { onHold, b } = setup();
  fireEvent.keyDown(b, { key: 'Enter' }); act(() => { vi.advanceTimersByTime(300); }); fireEvent.keyUp(b, { key: 'Enter' }); act(() => { vi.advanceTimersByTime(2000); });
  expect(onHold).not.toHaveBeenCalled();
  fireEvent.keyDown(b, { key: 'Enter' }); act(() => { vi.advanceTimersByTime(950); });
  expect(onHold).toHaveBeenCalledTimes(1);
});
it('leitor de tela recebe a confirmação comum', () => {
  const { onHold, b } = setup();
  const ask = vi.spyOn(window, 'confirm').mockReturnValue(true);
  fireEvent.click(b, { detail: 0 });
  expect(ask).toHaveBeenCalled(); expect(onHold).toHaveBeenCalledTimes(1);
});
