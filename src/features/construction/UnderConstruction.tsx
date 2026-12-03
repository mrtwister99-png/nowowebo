import React from 'react';
import { LoyoHeaderCard } from '../../layout/LoyoHeaderCard';
import { MatrixBackground } from '../effects/MatrixBackground';
import { useFaviconCubeAnimation } from '../effects/useFaviconCubeAnimation';

/**
 * Hlavní stránka, dokud je web v rekonstrukci.
 * Zůstává jen MENU (sekce jdou procházet, ale nikam nevedou) a funkční "Ke stažení".
 * Celý rozpracovaný web běží na adrese /beta (viz src/main.tsx).
 */
export const UnderConstruction: React.FC = () => {
  useFaviconCubeAnimation(true, 900);

  return (
    <div className="min-h-screen bg-loyo-bg text-loyo-text flex flex-col font-sans selection:bg-loyo-blue selection:text-white relative">
      <MatrixBackground />

      <LoyoHeaderCard
        activeSection="uvod"
        currentPage="home"
        onOpenQuestionnaire={() => {}}
        onNavigateToPage={() => {}}
        construction
      >
        <main className="min-h-screen flex items-center justify-center px-4 sm:px-6">
          <div className="relative z-30 max-w-4xl w-full bg-loyo-surface/90 backdrop-blur-[2px] border border-loyo-line rounded-3xl p-8 sm:p-12 md:p-16 shadow-brutal-6 text-center">
            <div className="inline-flex items-center gap-2 mb-6">
              <span className="w-2.5 h-2.5 rounded-full bg-loyo-red anim-dot-blink" />
              <span className="font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.35em] text-loyo-red">
                Rekonstrukce
              </span>
            </div>
            <h1 className="font-heading font-bold uppercase tracking-wider leading-[1.05] text-5xl sm:text-7xl md:text-8xl text-loyo-text wrap-break-word">
              Na stránce
              <br />
              se <span className="text-loyo-blue">pracuje</span>
            </h1>
            <p className="mt-6 text-sm sm:text-base text-loyo-muted font-medium">
              Brzy tu bude nový web. Klávesnici FAZT! si můžete stáhnout v MENU → Ke stažení.
            </p>
          </div>
        </main>
      </LoyoHeaderCard>
    </div>
  );
};
