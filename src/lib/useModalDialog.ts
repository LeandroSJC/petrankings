'use client';

import { useEffect, useRef } from 'react';

/**
 * Sincroniza estado React `isOpen` com um elemento nativo `<dialog>` aberto via `showModal()`.
 * Inclui fallback de light-dismiss (clique fora do retângulo do dialog) apenas em navegadores
 * que ainda não implementam `closedby="any"` (ex.: Safari), exigindo pointerdown + pointerup
 * fora do dialog para não fechar ao arrastar seleção de texto.
 */
export function useModalDialog(isOpen: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback progressivo para navegadores sem suporte nativo a `closedby="any"`
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || typeof HTMLDialogElement === 'undefined') return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = dialog.open && isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && dialog.open && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  // Garante sincronização se o componente desmontar com o dialog aberto
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  return {
    dialogRef,
    dialogProps: {
      onClose,
      ...({ closedby: 'any' } as Record<string, string>),
    },
  };
}
