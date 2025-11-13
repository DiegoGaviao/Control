import { useRef, useCallback } from 'react';

/**
 * Hook para prevenir múltiplos cliques em mobile
 * Evita travamentos causados por double tap ou cliques rápidos
 */
export function usePreventDoubleClick(delay = 1000) {
  const lastClickRef = useRef<number>(0);

  const handleClick = useCallback((callback: () => void) => {
    const now = Date.now();
    
    if (now - lastClickRef.current < delay) {
      console.log('⚠️ Clique ignorado - muito rápido');
      return;
    }

    lastClickRef.current = now;
    callback();
  }, [delay]);

  return handleClick;
}
