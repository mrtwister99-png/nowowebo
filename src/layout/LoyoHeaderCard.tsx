import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { Menu, Settings, ArrowRight, Download, ChevronDown } from 'lucide-react';
import { ServiceId } from '../types';
import { scrollToElement, scrollToTop, useMenuMount } from '../lib/motion';
import { MENU_SECTIONS, DOWNLOADS } from '../data/routes';

// Minihra se stahuje samostatně (odděleně od hlavního balíčku), až když je potřeba
const MiniFallingCubesInGap = lazy(() =>
  import('../features/minigame/MiniFallingCubesInGap').then((m) => ({
    default: m.MiniFallingCubesInGap,
  })),
);

// ---------- Mem nad kartou: vykoukne zpoza loga a Developera ----------
// Obrázky jsou ve složce public/img (všechny mají stejné plátno, takže se jen překrývají).
type MemeFrame = 'right' | 'left' | 'in' | 'out' | 'sad';
const MEME_FRAMES: Record<MemeFrame, string> = {
  right: '/img/meme_face.png', // kouká doprava
  left: '/img/mem_oci_doleva.png', // kouká doleva
  in: '/img/mem_oci_in.png', // oči k nosu
  out: '/img/mem_oci_ven.png', // oči od sebe
  sad: '/img/mem_nos_drzka_up.png', // nakyslý obličej (schovává se dolů)
};
const MEME_SIZE = 96; // výška obličeje v px
const MEME_UP_Y = -64; // nahoře: hlava a oči jsou nad horním okrajem karty (0 = horní okraj karty)
const MEME_DOWN_Y = 12; // dole: celý je schovaný za kartou (skrz průhlednou kartu je slabě vidět)
const MEME_Z = 100; // vrstva: 100 = úplně nahoře (nad kartami, vidět celý). Pro schování za kartami dej 20 (karty mají 30)
const MEME_WINDOW_MS = 60000; // jeden výstup za minutu, ve zvoleném okně 60 s se začátek náhodně posune

const randBetween = (min: number, max: number) => min + Math.random() * (max - min);

const MemeFace: React.FC = () => {
  const [frame, setFrame] = useState<MemeFrame>('right');
  const [up, setUp] = useState(false);
  const [x, setX] = useState(12); // vodorovná poloha ve % šířky karet
  const [moveMs, setMoveMs] = useState(0); // délka posunu do strany (0 = skok bez animace)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // omezený pohyb: mem zůstane schovaný
    let cancelled = false;
    let timer = 0;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = window.setTimeout(resolve, ms);
      });

    // Koukání doleva a doprava po dobu ms (občas na chvíli šilhá dovnitř nebo ven)
    const lookAround = async (ms: number, first: MemeFrame) => {
      const end = performance.now() + ms;
      let current = first;
      while (!cancelled && performance.now() < end) {
        setFrame(current);
        const goofy = current === 'in' || current === 'out';
        await wait(goofy ? randBetween(500, 900) : randBetween(900, 2200));
        current =
          Math.random() < 0.15
            ? Math.random() < 0.5
              ? 'in'
              : 'out'
            : current === 'left'
              ? 'right'
              : 'left';
      }
    };

    const run = async () => {
      let firstRun = true; // poprvé vyjede hned po načtení stránky (ať je to vidět), dál náhodně v minutě
      while (!cancelled) {
        // Naplánování jednoho výstupu: délky částí se losují
        const look1 = randBetween(10000, 15000); // kouká po vyjetí (10 až 15 s)
        const walk = randBetween(1800, 2600); // cesta doprava
        const look2 = randBetween(4000, 8000); // kouká na druhém místě
        const walkBack = randBetween(1800, 2600); // cesta zpátky doleva
        const look3 = randBetween(2500, 4500); // kouká naposled
        const total = 900 + look1 + walk + look2 + walkBack + look3 + 1400;

        // Začátek je náhodně kdekoli v rámci minuty, ale tak, aby výstup stihl skončit
        const windowStart = performance.now();
        await wait(firstRun ? 1500 : randBetween(0, Math.max(0, MEME_WINDOW_MS - total)));
        firstRun = false;
        if (cancelled) return;

        const startX = randBetween(8, 16);
        const farX = randBetween(48, 70);
        const backX = randBetween(18, 34);

        // 1) vyjede nahoru zpoza karet (koukne doprava a pak doleva)
        setMoveMs(0);
        setX(startX);
        setFrame('right');
        await wait(60);
        setUp(true);
        await wait(900);
        await lookAround(look1, 'right');
        if (cancelled) return;

        // 2) rozejde se doprava, zastaví a kouká
        setMoveMs(walk);
        setX(farX);
        setFrame('right');
        await wait(walk);
        await lookAround(look2, 'right');
        if (cancelled) return;

        // 3) jde zpátky doleva a kouká
        setMoveMs(walkBack);
        setX(backX);
        setFrame('left');
        await wait(walkBack);
        await lookAround(look3, 'left');
        if (cancelled) return;

        // 4) nakvašeně se schová dolů za kartu
        setFrame('sad');
        await wait(500);
        setUp(false);
        await wait(900);

        // zbytek minuty klid
        await wait(Math.max(0, MEME_WINDOW_MS - (performance.now() - windowStart)));
      }
    };
    void run();

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 select-none"
      style={{
        left: `${x}%`,
        zIndex: MEME_Z,
        width: MEME_SIZE,
        height: MEME_SIZE,
        transform: `translate(-50%, ${up ? MEME_UP_Y : MEME_DOWN_Y}px)`,
        // nahoru vyskočí s malým překmitem, dolů zajede plynule
        transition: `left ${moveMs}ms ease-in-out, transform ${up ? '0.9s cubic-bezier(0.3, 1.4, 0.5, 1)' : '0.9s ease-in'}`,
      }}
    >
      {(Object.keys(MEME_FRAMES) as MemeFrame[]).map((key) => (
        <img
          key={key}
          src={MEME_FRAMES[key]}
          alt=""
          draggable={false}
          onError={(e) => (e.currentTarget.style.display = 'none')}
          className="absolute inset-0 h-full w-full object-contain"
          style={{ opacity: frame === key ? 1 : 0 }}
        />
      ))}
    </div>
  );
};

interface LoyoHeaderCardProps {
  activeSection: string;
  currentPage: string;
  onOpenQuestionnaire: (serviceId?: ServiceId) => void;
  onNavigateToPage: (page: string) => void;
  /**
   * Režim "web v rekonstrukci": zůstane jen tlačítko MENU (sekce jdou procházet, ale nikam nevedou,
   * funguje jen "Ke stažení") a místo obsahu úvodu se vykreslí children.
   */
  construction?: boolean;
  children?: React.ReactNode;
}

export const LoyoHeaderCard: React.FC<LoyoHeaderCardProps> = ({
  onOpenQuestionnaire,
  onNavigateToPage,
  construction = false,
  children,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [downloadsOpen, setDownloadsOpen] = useState(false);

  // Menu: myší se otevírá najetím a po odjetí se zavře, dotyk a klávesnice fungují klikem
  const menuMounted = useMenuMount(isMenuOpen); // panel zůstane v DOM do konce animace zavření
  const menuCloseTimer = useRef<number | null>(null);
  const menuPointerType = useRef('mouse');

  const openMenuHover = (e: React.PointerEvent) => {
    menuPointerType.current = e.pointerType;
    if (e.pointerType !== 'mouse') return;
    if (menuCloseTimer.current !== null) {
      window.clearTimeout(menuCloseTimer.current);
      menuCloseTimer.current = null;
    }
    setIsMenuOpen(true);
  };

  const closeMenuHover = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    menuCloseTimer.current = window.setTimeout(() => setIsMenuOpen(false), 250); // čas na přejetí z tlačítka do panelu
  };

  // Ozubené kolečko u DOTAZNÍKU: jednou za 15 s se samo otočí o 90°, po najetí myší se rozjede a zase zastaví
  const [gearTurns, setGearTurns] = useState(0); // počet čtvrtotáček (90°) z klidového otáčení
  const [gearSpinning, setGearSpinning] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setGearTurns((t) => t + 1);
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  const [animatingCube, setAnimatingCube] = useState<{ [key: string]: boolean }>({
    L: false,
    o1: false,
    Y: false,
    o2: false,
  });

  const triggerCubeAnim = (key: 'L' | 'o1' | 'Y' | 'o2') => {
    setAnimatingCube((prev) => ({ ...prev, [key]: true }));
    setTimeout(() => {
      setAnimatingCube((prev) => ({ ...prev, [key]: false }));
    }, 900);
  };

  useEffect(() => {
    const letters: Array<'L' | 'o1' | 'Y' | 'o2'> = ['L', 'o1', 'Y', 'o2'];
    let step = 0;
    const periodicInterval = setInterval(() => {
      if (document.hidden) return; // skrytá záložka: kostky se nehýbou (stejně jako favicon)
      const targetLetter = letters[step % letters.length];
      triggerCubeAnim(targetLetter);
      step++;
    }, 2600);
    return () => clearInterval(periodicInterval);
  }, []);

  // položky menu jsou sdílené s Navbarem (src/data/routes.ts), tady jen ty, které patří do hlavičky
  const menuItems = MENU_SECTIONS.filter((s) => s.inHeader);

  return (
    <div className="relative w-full select-none bg-transparent">
      {/* FIXED HEADER */}
      <header className="fixed top-0 left-0 right-0 z-70 pointer-events-none">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-3 sm:pt-4 pb-2 flex items-center justify-end gap-3 pointer-events-auto">
          {/* RIGHT BUTTONS */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-end">
            {/* MENU: po najetí myší vyjede pod tlačítkem seznam sekcí, dotyk a klávesnice fungují klikem */}
            <div
              className="relative"
              onPointerEnter={openMenuHover}
              onPointerLeave={closeMenuHover}
            >
              <button
                onClick={(e) => {
                  // myš: menu řídí najetí, klik řešíme jen pro dotyk a klávesnici (detail 0)
                  if (e.detail !== 0 && menuPointerType.current === 'mouse') return;
                  setIsMenuOpen(!isMenuOpen);
                }}
                id="header-menu-button"
                aria-expanded={isMenuOpen}
                className={`h-10 sm:h-11 px-4 sm:px-5 rounded-xl sm:rounded-2xl border border-loyo-line shadow-brutal-3 flex items-center gap-2 cursor-pointer transition-all font-sans font-bold text-xs sm:text-sm tracking-wider uppercase select-none ${
                  isMenuOpen
                    ? 'bg-loyo-surface text-loyo-text -translate-y-0.5 shadow-brutal-4'
                    : 'bg-loyo-panel hover:bg-loyo-hover text-loyo-text hover:-translate-y-0.5 hover:shadow-brutal-4'
                } active:translate-x-0.5 active:translate-y-0.5 active:shadow-brutal-1`}
              >
                <Menu
                  className={`w-4 h-4 transition-transform duration-300 ${isMenuOpen ? 'rotate-90' : ''}`}
                />
                <span>MENU</span>
              </button>

              {(isMenuOpen || menuMounted) && (
                <>
                  {/* neviditelná vrstva: klik nebo dotyk mimo menu ho zavře */}
                  <div className="fixed inset-0 -z-10" onClick={() => setIsMenuOpen(false)} />

                  {/* pt-3 = mezera pod tlačítkem, je součástí najetí (menu se nezavře při přejezdu myší) */}
                  {/* na mobilu je panel přes šířku obrazovky, na větších displejích pod tlačítkem vpravo */}
                  <div className="absolute right-0 top-full pt-3 w-88 z-10 max-sm:fixed max-sm:inset-x-4 max-sm:top-18 max-sm:w-auto">
                    <div
                      className={`bg-loyo-surface border border-loyo-line rounded-2xl shadow-brutal-6 overflow-hidden p-3 flex flex-col gap-2.5 ${
                        isMenuOpen
                          ? 'menu-enter'
                          : 'menu-exit'
                      }`}
                    >
                      {menuItems.map((item, i) => (
                        <button
                          key={item.id}
                          /* stagger: při otevření shora dolů, při zavření obráceně; 'backwards' = před startem skryté, po doběhu nechá hover efekty volné */
                          style={{
                            animation: isMenuOpen
                              ? `menuItemIn 0.25s ease-out ${80 + i * 50}ms backwards`
                              : `menuItemOut 0.15s ease-in ${(menuItems.length - 1 - i) * 30}ms forwards`,
                          }}
                          aria-disabled={construction || undefined}
                          title={construction ? 'Na stránce se pracuje' : undefined}
                          onClick={() => {
                            if (construction) return; // v rekonstrukci: položka nikam nevede
                            setIsMenuOpen(false);
                            if (item.page !== 'home') {
                              onNavigateToPage(item.page);
                            } else {
                              if (item.id === 'uvod') scrollToTop();
                              else scrollToElement(item.id); // s odsazením o výšku fixní hlavičky
                            }
                          }}
                          className="w-full p-3 bg-loyo-surface hover:bg-loyo-hover border border-loyo-line rounded-xl shadow-brutal-3 hover:-translate-y-0.5 hover:shadow-brutal-4 active:translate-x-0.5 active:translate-y-0.5 active:shadow-brutal-1 flex items-center justify-between gap-3 text-left transition-all cursor-pointer group"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className="w-2.5 h-2.5 rounded-[3px] shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <div>
                              <div className="text-[10px] font-mono font-bold text-loyo-subtle">
                                SEKCE {item.num}
                              </div>
                              <div className="font-heading font-bold text-[13px] leading-tight text-loyo-text group-hover:text-loyo-blue transition-colors">
                                {item.title}
                              </div>
                            </div>
                          </div>
                          {construction ? (
                            <span className="text-[10px] font-mono font-bold text-loyo-faint uppercase shrink-0">
                              Již brzy
                            </span>
                          ) : (
                            <ArrowRight className="w-4 h-4 text-loyo-muted group-hover:text-loyo-text group-hover:translate-x-1 transition-all shrink-0" />
                          )}
                        </button>
                      ))}

                      {/* Ke stažení: poslední položka (červená), rozbalí seznam souborů */}
                      <button
                        style={{
                          animation: isMenuOpen
                            ? `menuItemIn 0.25s ease-out ${80 + menuItems.length * 50}ms backwards`
                            : 'menuItemOut 0.15s ease-in forwards',
                        }}
                        onClick={() => setDownloadsOpen(!downloadsOpen)}
                        aria-expanded={downloadsOpen}
                        className="w-full p-3 bg-loyo-surface hover:bg-loyo-hover border border-loyo-red/60 hover:border-loyo-red rounded-xl shadow-brutal-3 hover:-translate-y-0.5 hover:shadow-brutal-4 active:translate-x-0.5 active:translate-y-0.5 active:shadow-brutal-1 flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <Download className="w-4 h-4 text-loyo-red shrink-0" />
                          <div className="font-heading font-bold text-[13px] leading-tight text-loyo-red">
                            Ke stažení
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-loyo-red transition-transform shrink-0 ${downloadsOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                      {downloadsOpen &&
                        DOWNLOADS.map((d) =>
                          d.href ? (
                            <a
                              key={d.id}
                              href={d.href}
                              download
                              className="w-full px-3 py-2.5 bg-loyo-panel hover:bg-loyo-hover border border-loyo-line border-l-2 border-l-loyo-red rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-colors"
                            >
                              <span className="font-heading font-bold text-[13px] leading-tight text-loyo-text">
                                {d.label}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-loyo-red uppercase flex items-center gap-1 shrink-0">
                                <Download className="w-3.5 h-3.5" />
                                {d.note}
                              </span>
                            </a>
                          ) : (
                            <div
                              key={d.id}
                              className="w-full px-3 py-2.5 bg-loyo-panel border border-loyo-line border-l-2 border-l-loyo-red rounded-xl flex items-center justify-between gap-3"
                            >
                              <span className="font-heading font-bold text-[13px] leading-tight text-loyo-text">
                                {d.label}
                              </span>
                              <span className="text-[10px] font-mono font-bold text-loyo-faint uppercase">
                                Již brzy
                              </span>
                            </div>
                          ),
                        )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {!construction && (
            <button
              onClick={() => onOpenQuestionnaire()}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setGearSpinning(true); // rozjede se jen při najetí myší
              }}
              id="header-dotaznik-button"
              className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl sm:rounded-2xl bg-loyo-blue hover:bg-loyo-blue-hover text-loyo-text border border-loyo-line shadow-brutal-3 hover:-translate-y-0.5 hover:shadow-brutal-4 active:translate-x-0.5 active:translate-y-0.5 active:shadow-brutal-1 flex items-center gap-2 cursor-pointer transition-all font-sans font-bold text-xs sm:text-sm tracking-wider uppercase select-none"
            >
              {/* vnější prvek: klidové otočení o 90° každých 15 s; vnitřní: rozjezd po najetí (hotovo = zpět do klidu) */}
              <span
                className="inline-flex transition-transform duration-700 ease-in-out motion-reduce:transition-none"
                style={{ transform: `rotate(${gearTurns * 90}deg)` }}
                aria-hidden="true"
              >
                <Settings
                  className={`w-4 h-4 text-loyo-text ${gearSpinning ? 'anim-gear-spin' : ''}`}
                  onAnimationEnd={() => setGearSpinning(false)}
                />
              </span>
              <span>DOTAZNÍK</span>
            </button>
            )}
          </div>
        </div>
      </header>

      {/* OBSAH ÚVODU (v rekonstrukci místo něj children) */}
      {construction ? children : (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-18 pb-8 bg-transparent">
        <div className="relative flex flex-col sm:flex-row items-stretch">
          {/* mem (vrstva se nastavuje konstantou MEME_Z) */}
          <MemeFace />
          <div className="shrink-0 w-full sm:w-auto flex flex-col items-center sm:items-stretch justify-between relative z-30">
            <div
              id="card-loyo-cubes"
              className="w-full sm:w-auto bg-loyo-surface/90 backdrop-blur-[2px] border border-loyo-line rounded-3xl sm:rounded-tr-none p-3.5 sm:p-4 md:p-5 shadow-brutal-6 sm:shadow-brutal-6 relative z-10 flex justify-center"
            >
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 select-none">
                <div
                  onMouseEnter={() => triggerCubeAnim('L')}
                  onClick={() => triggerCubeAnim('L')}
                  className={`w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-30 lg:h-30 bg-loyo-panel border border-loyo-line rounded-2xl shadow-brutal-3 flex items-center justify-center font-heading font-bold text-4xl sm:text-5xl md:text-6xl text-loyo-text relative overflow-hidden group hover:-translate-y-1 hover:shadow-brutal-5 transition-all cursor-pointer ${
                    animatingCube.L ? 'anim-cube-L' : ''
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-2 sm:h-2.5 bg-loyo-blue" />
                  <span
                    className={`tracking-tight transition-transform duration-300 ${animatingCube.L ? 'scale-115 text-loyo-blue' : ''}`}
                  >
                    L
                  </span>
                </div>

                <div
                  onMouseEnter={() => triggerCubeAnim('o1')}
                  onClick={() => triggerCubeAnim('o1')}
                  className={`w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-30 lg:h-30 bg-loyo-panel border border-loyo-line rounded-2xl shadow-brutal-3 flex items-center justify-center font-heading font-bold text-4xl sm:text-5xl md:text-6xl text-loyo-text relative overflow-hidden group hover:-translate-y-1 hover:shadow-brutal-5 transition-all cursor-pointer ${
                    animatingCube.o1 ? 'anim-cube-o1' : ''
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-2 sm:h-2.5 bg-loyo-hover" />
                  <span
                    className={`tracking-tight lowercase transition-transform duration-300 ${animatingCube.o1 ? 'scale-120 text-white' : ''}`}
                  >
                    o
                  </span>
                </div>

                <div
                  onMouseEnter={() => triggerCubeAnim('Y')}
                  onClick={() => triggerCubeAnim('Y')}
                  className={`w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-30 lg:h-30 bg-loyo-panel border border-loyo-line rounded-2xl shadow-brutal-3 flex items-center justify-center font-heading font-bold text-4xl sm:text-5xl md:text-6xl text-loyo-text relative overflow-hidden group hover:-translate-y-1 hover:shadow-brutal-5 transition-all cursor-pointer ${
                    animatingCube.Y ? 'anim-cube-Y' : ''
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-2 sm:h-2.5 bg-loyo-muted" />
                  <span
                    className={`tracking-tight transition-transform duration-300 ${animatingCube.Y ? 'scale-115 text-white' : ''}`}
                  >
                    Y
                  </span>
                </div>

                <div
                  onMouseEnter={() => triggerCubeAnim('o2')}
                  onClick={() => triggerCubeAnim('o2')}
                  className={`w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-30 lg:h-30 bg-loyo-panel border border-loyo-line rounded-2xl shadow-brutal-3 flex items-center justify-center font-heading font-bold text-4xl sm:text-5xl md:text-6xl text-loyo-text relative overflow-hidden group hover:-translate-y-1 hover:shadow-brutal-5 transition-all cursor-pointer ${
                    animatingCube.o2 ? 'anim-cube-o2' : ''
                  }`}
                >
                  <div className="absolute top-0 left-0 right-0 h-2 sm:h-2.5 bg-loyo-hover" />
                  <span
                    className={`tracking-tight lowercase transition-transform duration-300 ${animatingCube.o2 ? 'scale-120 text-white' : ''}`}
                  >
                    o
                  </span>
                </div>
              </div>
            </div>

            <div className="w-full flex-1 flex items-stretch justify-center pt-1 relative z-40 overflow-visible">
              {/* Záložní prvek má stejnou výšku jako hra, aby se stránka při načtení neposunula */}
              <Suspense
                fallback={<div className="w-full min-h-42" aria-hidden="true" />}
              >
                <MiniFallingCubesInGap />
              </Suspense>
            </div>
          </div>

          <div className="flex-1 w-full flex flex-col min-w-0 mt-0 sm:-ml-0.5 sm:mt-0 justify-start relative z-30">
            <div
              id="card-premium-developer"
              className="bg-loyo-surface/90 backdrop-blur-[2px] border border-loyo-line sm:border-l-0 rounded-2xl sm:rounded-l-none sm:rounded-r-3xl p-4 sm:p-5 md:p-6 shadow-brutal-6 relative z-20"
            >
              {/* 2px pás přes pravý okraj karty s logem: čára mezi logem a Developerem zmizí, je to jedna oblast */}
              <span
                aria-hidden="true"
                className="hidden sm:block absolute inset-y-0 left-0 w-0.5 bg-loyo-surface pointer-events-none"
              />

              <div className="inline-flex items-center gap-2 mb-1.5">
                <span className="font-sans text-xs sm:text-sm font-semibold uppercase tracking-[0.35em] text-loyo-gold">
                  PREMIUM
                </span>
                <span className="h-px w-10 sm:w-16 bg-loyo-gold/70" />
              </div>

              <h1 className="font-heading font-bold text-3xl sm:text-4xl md:text-5xl lg:text-6xl tracking-wider text-loyo-text leading-tight uppercase wrap-break-word">
                DEVELOPER
              </h1>
            </div>

            <div
              id="card-uvod"
              className="bg-loyo-surface/90 backdrop-blur-[2px] border border-loyo-line rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 md:p-5 shadow-brutal-4 mt-4 sm:mt-5 mb-2.5 sm:mb-3 sm:ml-3 text-center relative z-10"
            >
              {/* Nápis ÚVOD jako obrázek. Všechny 3 obrázky mají stejné plátno (stejnou velikost), proto se jen
                  překryjí: uvod.png = nápis (roztažený do šířky), kolecko-down.png = kolečko napořád,
                  kolecko-up.png = kolečko, které bliká. Velikost se mění výškou (h-14 / sm:h-16);
                  roztažení nápisu je scale-x-150 (1.5x), pr-9 / sm:pr-10 dělá místo pro roztažený konec.
                  Soubory jsou ve složce public/img; když některý chybí, jen se nezobrazí (bez rozbité ikonky). */}
              <div className="flex justify-center mb-2">
                <div
                  className="relative inline-block h-14 sm:h-16 pr-9 sm:pr-10 select-none"
                  role="img"
                  aria-label="Úvod"
                >
                  <img
                    src="/img/uvod.png"
                    alt=""
                    draggable={false}
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                    className="block h-full w-auto origin-[20%_50%] scale-x-150"
                    /* tmavý spodek nápisu je na tmavé kartě málo vidět: jemný světlý obrys */
                    style={{ filter: 'drop-shadow(0 0 0.6px rgba(240,240,240,0.9)) drop-shadow(0 0 0.6px rgba(240,240,240,0.6))' }}
                  />
                  <img
                    src="/img/kolecko-down.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                    className="absolute left-0 top-0 h-full w-auto"
                  />
                  <img
                    src="/img/kolecko-up.png"
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                    className="absolute left-0 top-0 h-full w-auto anim-dot-blink"
                  />
                </div>
              </div>

              {/* Úvodní věta (claim) */}
              <p className="font-heading font-bold text-base sm:text-lg md:text-xl text-loyo-text leading-snug max-w-2xl mx-auto">
                Stavím bezpečné automatizace, které vám vrací{' '}
                <span className="text-loyo-blue italic">čas</span>.
              </p>

              {/* Hlavní odstavec */}
              <p className="text-sm sm:text-base text-loyo-muted font-medium leading-relaxed max-w-2xl mx-auto mt-2">
                Všechno, co lze, převádím do čistého kódu. AI používám jen tam, kde je opravdu
                nutná. Žádné vysoké účty za model, 100% kontrola nad workflow.
              </p>

              {/* Závěrečná věta */}
              <p className="text-sm sm:text-base text-loyo-text font-bold leading-relaxed max-w-2xl mx-auto mt-3">
                Backend je moje specialita a koníček – je to na výsledku poznat.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-0">
          <div
            id="card-hlavni-info"
            className="bg-loyo-surface/90 backdrop-blur-[2px] border border-loyo-line rounded-3xl p-5 sm:p-7 shadow-brutal-6"
          >
            <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-loyo-line">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-loyo-panel border border-loyo-line text-loyo-text text-xs font-mono font-semibold uppercase tracking-wider rounded-md">
                <span>HLAVNÍ INFO</span>
              </div>
              <span className="text-[11px] font-mono text-loyo-faint font-medium hidden sm:inline">
                LoYo Visual Identity & Core Architecture
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="border-l-3 border-loyo-blue pl-3.5">
                <div className="font-heading font-bold text-sm text-loyo-text uppercase tracking-wide flex items-start gap-1.5">
                  <span className="w-1.5 h-1.5 mt-1.25 shrink-0 rounded-full bg-loyo-blue" />
                  MAXimální bezpečnost
                </div>
                <div className="text-xs text-loyo-muted mt-1.5 leading-relaxed">
                  Každý pohyb v systému je zaevidovaný v logu. Vždy je dohledatelné, kdo, kdy a co udělal.
                </div>
              </div>

              <div className="border-l-3 border-loyo-line pl-3.5">
                <div className="font-heading font-bold text-sm text-loyo-text uppercase tracking-wide flex items-start gap-1.5">
                  <span className="w-1.5 h-1.5 mt-1.25 shrink-0 rounded-full bg-loyo-muted" />
                  Ušetřím X hodin týdně
                </div>
                <div className="text-xs text-loyo-muted mt-1.5 leading-relaxed">
                  Dlouhodobý nárůst času pro vás samotné: méně ruční práce a víc prostoru na to, co vás posouvá.
                </div>
              </div>

              <div className="border-l-3 border-loyo-line-strong pl-3.5">
                <div className="font-heading font-bold text-sm text-loyo-text uppercase tracking-wide flex items-start gap-1.5">
                  <span className="w-1.5 h-1.5 mt-1.25 shrink-0 rounded-full bg-loyo-muted" />
                  Důkladná analýza firmy a procesů
                </div>
                <div className="text-xs text-loyo-muted mt-1.5 leading-relaxed">
                  Kompletní audit celé firmy zevnitř: prozkoumám procesy, nástroje i data, než cokoli postavím.
                </div>
              </div>

              <div className="border-l-3 border-loyo-line pl-3.5">
                <div className="font-heading font-bold text-sm text-loyo-text uppercase tracking-wide flex items-start gap-1.5">
                  <span className="w-1.5 h-1.5 mt-1.25 shrink-0 rounded-full bg-loyo-muted" />
                  Individuální přístup
                </div>
                <div className="text-xs text-loyo-muted mt-1.5 leading-relaxed">
                  Jakékoli možnosti stacku: web, OS, aplikace, NFC. Vždy a všude vše správně propojené a monitorované.
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
};
