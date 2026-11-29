import { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

interface WelcomeSplashProps {
  onComplete: () => void;
}

export function WelcomeSplash({ onComplete }: WelcomeSplashProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    // Check for reduced motion preference
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = prefersReducedMotion ? 400 : 1750;

    const fadeTimer = setTimeout(() => {
      setFadingOut(true);
    }, duration - 350);

    const completeTimer = setTimeout(() => {
      onComplete();
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  return (
    <div
      role="region"
      aria-label="Welcome to EventHub PH"
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[var(--eh-bg)] transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center justify-center p-6 animate-welcome-logo select-none">
        <BrandLogo size="lg" />
      </div>
    </div>
  );
}
