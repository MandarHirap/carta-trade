import { useEffect, useState } from 'react';

export function useSimulatedPrice(symbol: string, basePrice: number): number {
  const [price, setPrice] = useState(basePrice);

  useEffect(() => {
    setPrice(basePrice);
  }, [basePrice, symbol]);

  useEffect(() => {
    if (!Number.isFinite(basePrice) || basePrice <= 0) return;

    const handle = window.setInterval(() => {
      setPrice(current => {
        const drift = (Math.random() - 0.5) * 0.003;
        const next = current * (1 + drift);
        const min = basePrice * 0.97;
        const max = basePrice * 1.03;
        return Math.max(min, Math.min(max, next));
      });
    }, 2200);

    return () => window.clearInterval(handle);
  }, [basePrice, symbol]);

  return price;
}
