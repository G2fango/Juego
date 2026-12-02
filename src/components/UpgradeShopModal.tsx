import { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Compass,
  Feather,
  Flame,
  Gem,
  Heart,
  HeartPulse,
  Laugh,
  Magnet,
  Orbit,
  ScrollText,
  Shield,
  ShieldAlert,
  Snowflake,
  Sparkles,
  Sun,
  Sword,
  Tent,
  Wind,
  Zap,
} from 'lucide-react';
import { UpgradeKey, UpgradeLevels } from '../game/types';
import { UPGRADE_CATALOG, UpgradeCategory, getUpgradeCost } from '../game/upgrades';

interface UpgradeShopModalProps {
  essence: number;
  upgrades: UpgradeLevels;
  onBuy: (key: UpgradeKey) => void;
  onClose: () => void;
  closeLabel?: string;
}

interface CampEncounter {
  keeper: string;
  campTitle: string;
  greeting: string;
  tip: string;
}

const CAMP_ENCOUNTERS: readonly CampEncounter[] = [
  {
    keeper: 'Forjador Bardo',
    campTitle: 'Caravana de la Fragua Astral',
    greeting: '“¡Bienvenido al campamento, viajero! Las brasas rúnicas arden listas para templar tu acero.”',
    tip: 'Consejo de ruta: Golpe Meteoro (E) destruye proyectiles enemigos en plena lluvia de rayos.',
  },
  {
    keeper: 'Cronista Lyra',
    campTitle: 'Puesto del Sendero Dorado',
    greeting: '“Cada gema de Esencia guarda un recuerdo vencido. Elige bien antes de volver al abismo.”',
    tip: 'Consejo de ruta: Esquivar justo a través de un ataque recarga flechas y Poder para la Segunda Fase.',
  },
  {
    keeper: 'Mercader Kael',
    campTitle: 'Bazar de los Tres Eclipses',
    greeting: '“Afuera rugen tormentas y minijefes de cuatro fases; aquí dentro solo manda la preparación.”',
    tip: 'Consejo de ruta: Subir Corazón de Calma al Nv. 2 te otorga una Vida Extra adicional al renacer.',
  },
  {
    keeper: 'Alquimista Sora',
    campTitle: 'Tienda de la Hoguera Serena',
    greeting: '“Ada y tu hoja brillan más fuerte cuando fortaleces su vínculo en este santuario portátil.”',
    tip: 'Consejo de ruta: En Fase II contra El Vacío, usa Humor (K) para liberar a Ada de las sombras.',
  },
  {
    keeper: 'Ada, Guardiana de Luz',
    campTitle: 'Refugio de Luz Nómada',
    greeting: '“Descansa un instante junto al mapa, G2fango. ¡Equipa nuevas reliquias y sigamos adelante!”',
    tip: 'Consejo de ruta: Espada Solar y Arco Fénix brillan contra minijefes veloces y oleadas aéreas.',
  },
];

function BowMiniIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 4c6 2.5 9 6 9 8s-3 5.5-9 8" />
      <line x1="5" y1="4" x2="5" y2="20" />
      <line x1="3" y1="12" x2="20" y2="12" />
      <polyline points="16 8 20 12 16 16" />
    </svg>
  );
}

function renderUpgradeIcon(key: UpgradeKey, color: string) {
  const style = { color };
  switch (key) {
    case 'sword':
      return <Sword className="w-4 h-4 shrink-0" style={style} />;
    case 'solar_blade':
      return <Sun className="w-4 h-4 shrink-0" style={style} />;
    case 'frost_edge':
      return <Snowflake className="w-4 h-4 shrink-0" style={style} />;
    case 'quiver':
    case 'multibow':
      return (
        <span style={style} className="shrink-0 flex items-center">
          <BowMiniIcon className="w-4 h-4" />
        </span>
      );
    case 'phoenix_bow':
      return <Flame className="w-4 h-4 shrink-0" style={style} />;
    case 'vitality':
      return <Heart className="w-4 h-4 shrink-0" style={style} />;
    case 'discipline':
      return <Shield className="w-4 h-4 shrink-0" style={style} />;
    case 'humor':
      return <Laugh className="w-4 h-4 shrink-0" style={style} />;
    case 'meteor_slam':
      return <Flame className="w-4 h-4 shrink-0" style={style} />;
    case 'swift_step':
      return <Wind className="w-4 h-4 shrink-0" style={style} />;
    case 'sky_wings':
      return <Feather className="w-4 h-4 shrink-0" style={style} />;
    case 'iron_resolve':
      return <ShieldAlert className="w-4 h-4 shrink-0" style={style} />;
    case 'ally':
      return <Zap className="w-4 h-4 shrink-0" style={style} />;
    case 'ally_heal':
      return <HeartPulse className="w-4 h-4 shrink-0" style={style} />;
    case 'ally_nova':
      return <Sparkles className="w-4 h-4 shrink-0" style={style} />;
    case 'ally_chrono':
      return <Clock className="w-4 h-4 shrink-0" style={style} />;
    case 'ally_orb':
      return <Orbit className="w-4 h-4 shrink-0" style={style} />;
    case 'ally_blessing':
      return <Gem className="w-4 h-4 shrink-0" style={style} />;
    case 'essence_magnet':
      return <Magnet className="w-4 h-4 shrink-0" style={style} />;
    case 'vampiric_light':
      return <HeartPulse className="w-4 h-4 shrink-0" style={style} />;
    case 'combo_frenzy':
      return <Zap className="w-4 h-4 shrink-0" style={style} />;
    case 'thorns_aura':
      return <ShieldAlert className="w-4 h-4 shrink-0" style={style} />;
    case 'treasure_luck':
      return <Compass className="w-4 h-4 shrink-0" style={style} />;
  }
}

const TABS: ReadonlyArray<{ id: 'all' | UpgradeCategory; label: string }> = [
  { id: 'all', label: 'Todas (24)' },
  { id: 'weapon', label: 'Armas (6)' },
  { id: 'hero', label: 'Héroe (7)' },
  { id: 'fairy', label: 'Hada (6)' },
  { id: 'relic', label: 'Reliquias (5)' },
];

const CATEGORY_LABEL: Record<UpgradeCategory, string> = {
  weapon: 'Arsenal',
  hero: 'Senda del Héroe',
  fairy: 'Vínculo Feérico',
  relic: 'Reliquia Antigua',
};

export function UpgradeShopModal({
  essence,
  upgrades,
  onBuy,
  onClose,
  closeLabel = 'Volver a la aventura',
}: UpgradeShopModalProps) {
  const [activeTab, setActiveTab] = useState<'all' | UpgradeCategory>('all');
  const [encounter] = useState<CampEncounter>(
    () => CAMP_ENCOUNTERS[Math.floor(Math.random() * CAMP_ENCOUNTERS.length)]
  );

  const visibleItems =
    activeTab === 'all'
      ? UPGRADE_CATALOG
      : UPGRADE_CATALOG.filter((item) => item.category === activeTab);

  return (
    <div className="absolute inset-0 z-30 overflow-hidden bg-[#070811] flex flex-col">
      {/* Candlelit Adventure Bazaar & Forge Backdrop */}
      <img
        src="/src/assets/images/adventure_shop_bg_1795798098836.jpg"
        alt="Bazar y Fragua de Aventura"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center opacity-55 select-none pointer-events-none"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#070812]/90 via-[#080a16]/84 to-[#06070f]/95 pointer-events-none" />

      <div className="relative z-10 flex flex-col justify-between h-full p-3.5 sm:p-5 overflow-y-auto">
        {/* Adventure Shop Header & Merchant Encounter Banner */}
        <div className="flex flex-col gap-2.5 pb-2.5 border-b border-amber-500/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-400/45 flex items-center justify-center text-amber-300 shrink-0">
                <Tent className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-amber-100 tracking-wide">
                    {encounter.campTitle}
                  </h2>
                </div>
                <p className="text-[11px] text-amber-200/80">
                  {encounter.keeper} · {encounter.greeting}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="px-3 py-1 rounded-lg bg-[#0d1020]/90 border border-amber-400/45 flex items-center gap-1.5 text-sm font-mono-tabular font-bold text-amber-300 shadow">
                <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>{essence}</span>
                <span className="text-[11px] font-normal text-amber-100/70">Esencia</span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-display font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white shadow"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{closeLabel}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Categorías de tienda">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 font-bold shadow'
                        : 'bg-[#0b0e1d]/90 text-amber-100/85 border border-amber-500/25 hover:border-amber-400/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="hidden md:flex items-center gap-1.5 text-[11px] text-amber-100/80 bg-[#0b0e1d]/85 border border-amber-500/20 rounded-lg px-2.5 py-1">
              <ScrollText className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>{encounter.tip}</span>
            </div>
          </div>
        </div>

        {/* Upgrades Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 my-3 flex-1 overflow-y-auto pr-1 content-start">
          {visibleItems.map((item) => {
            const currentLevel = upgrades[item.key] ?? 0;
            const cost = getUpgradeCost(item, currentLevel);
            const isMax = cost === null;
            const canAfford = cost !== null && essence >= cost;

            return (
              <div
                key={item.key}
                className={`rounded-xl bg-[#0b0f1f]/92 border p-3 flex flex-col justify-between gap-2 transition-colors ${
                  isMax
                    ? 'border-emerald-400/45'
                    : canAfford
                      ? 'border-amber-400/45 hover:border-amber-300/80'
                      : 'border-slate-800/90'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg bg-slate-900/90 border border-slate-700/80 flex items-center justify-center shrink-0"
                        style={{ borderColor: `${item.accentColor}44` }}
                      >
                        {renderUpgradeIcon(item.key, item.accentColor)}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-bold text-amber-50 truncate">
                          {item.name}
                        </h3>
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">
                          {CATEGORY_LABEL[item.category]}
                        </div>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-[10px] font-mono-tabular text-amber-200 whitespace-nowrap shrink-0">
                      Nv. {currentLevel}/{item.maxLevel}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-snug mb-1.5">
                    {item.description}
                  </p>

                  <div className="text-[11px] font-mono-tabular text-slate-200">
                    Actual: <span className="text-amber-300">{item.effectLabel(currentLevel)}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
                    {[0, 1, 2].map((tier) => (
                      <div
                        key={tier}
                        className="h-1.5 rounded-sm transition-colors"
                        style={{
                          backgroundColor:
                            tier < currentLevel ? item.accentColor : 'rgba(30, 41, 59, 0.9)',
                        }}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => onBuy(item.key)}
                    className={`w-full px-3 py-1.5 rounded-lg text-xs font-semibold font-mono-tabular transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      isMax
                        ? 'bg-emerald-950/80 border border-emerald-500/45 text-emerald-300 cursor-default'
                        : canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 cursor-pointer shadow'
                          : 'bg-slate-900/90 border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? (
                      <span>Maestría completa</span>
                    ) : (
                      <>
                        <span>Forjar mejora</span>
                        <span aria-hidden="true">·</span>
                        <span>{cost} ✨</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Adventure Ledger */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/20 text-[11px] text-amber-100/75">
          <span>Todas las mejoras quedan grabadas en tu ranura de aventura al instante.</span>
          <span className="font-mono-tabular text-amber-200/90">
            Enemigos (+12 a +34 ✨) · Minijefes (+70 ✨) · Gemas (+6 a +8 ✨)
          </span>
        </div>
      </div>
    </div>
  );
}
