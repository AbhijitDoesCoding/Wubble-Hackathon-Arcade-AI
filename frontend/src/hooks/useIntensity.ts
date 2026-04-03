import { useCallback } from 'react';
import { useMusic } from '../context/MusicContext';

export const useIntensity = () => {
  const { setIntensity } = useMusic();

  const calculateIntensity = useCallback((danger: number, speed: number, chaos: number) => {
    const val = (danger * 0.5) + (speed * 0.3) + (chaos * 0.2);
    setIntensity(Math.min(100, Math.max(0, val)));
  }, [setIntensity]);

  return { calculateIntensity };
};
