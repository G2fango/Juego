import { useState } from 'react';
import { ArrowLeft, BookOpen, Check, Play, RotateCcw, Save, Trash2 } from 'lucide-react';
import { LEVELS } from '../game/levels';
import { SaveData } from '../game/types';

interface SaveSlotsModalProps {
  activeSlotId: 1 | 2 | 3;
  slots: Record<1 | 2 | 3, SaveData>;
  canSaveCurrentRun: boolean;
  onSelectSlot: (slotId: 1 | 2 | 3) => void;
  onSaveToSlot: (slotId: 1 | 2 | 3) => void;
  onResumeSlotRun: (slotId: 1 | 2 | 3) => void;
  onResetSlot: (slotId: 1 | 2 | 3) => void;
  onClose: () => void;
}

function formatSavedDate(ts: number | null): string {
  if (!ts) return 'Sin partida guardada';
  try {
    return new Date(ts).toLocaleString('es-ES', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Guardado';
  }
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

export function SaveSlotsModal({
  activeSlotId,
  slots,
  canSaveCurrentRun,
  onSelectSlot,
  onSaveToSlot,
  onResumeSlotRun,
  onResetSlot,
  onClose,
}: SaveSlotsModalProps) {
  const [confirmResetId, setConfirmResetId] = useState<1 | 2 | 3 | null>(null);

  return (
    <div className="absolute inset-0 z-30 bg-[#060711]/96 flex flex-col p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-800/90 shrink-0">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver</span>
          </button>
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight">
              Ranuras de Progreso
            </h2>
            <p className="text-[11px] text-slate-400">
              Guarda o carga tu campaña, mejoras, historia desbloqueada y puntos de calma
            </p>
          </div>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs text-amber-300 font-mono-tabular whitespace-nowrap shrink-0">
          <Save className="w-3.5 h-3.5" />
          <span>Ranura activa #{activeSlotId}</span>
        </span>
      </div>

      {/* Slots Grid */}
      <div className="flex-1 overflow-y-auto py-4 grid grid-cols-1 md:grid-cols-3 gap-3 content-start">
        {([1, 2, 3] as const).map((slotId) => {
          const data = slots[slotId];
          const isActive = slotId === activeSlotId;
          const totalUpgrades = Object.values(data.upgrades).reduce((acc, v) => acc + v, 0);
          const unlockedName = LEVELS[data.unlockedLevel]?.shortName ?? 'Nivel 1';
          const runLevelName = data.activeRun
            ? LEVELS[data.activeRun.levelIndex]?.shortName ?? `Nivel ${data.activeRun.levelIndex + 1}`
            : null;
          const isConfirmingReset = confirmResetId === slotId;

          return (
            <div
              key={slotId}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                isActive
                  ? 'bg-slate-900/95 border-amber-400/75 shadow-lg'
                  : 'bg-slate-900/65 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-white">
                    Ranura {slotId}
                  </span>
                  {isActive && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400/15 border border-amber-400/45 text-[10px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
                      <Check className="w-3 h-3" />
                      <span>Activa</span>
                    </span>
                  )}
                </div>

                <div className="text-[11px] text-slate-400 font-mono-tabular">
                  {formatSavedDate(data.lastSavedAt ?? data.activeRun?.savedAt ?? null)}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800/80 text-xs">
                  <div>
                    <div className="text-[10px] text-slate-400">Capítulo máx.</div>
                    <div className="font-semibold text-slate-100 truncate">
                      {unlockedName} ({data.unlockedLevel + 1}/{LEVELS.length})
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">Esencia & Mejoras</div>
                    <div className="font-mono-tabular font-semibold text-amber-300">
                      {data.essence} ✨ · Nv.{totalUpgrades}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[11px] text-sky-300">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Historia vista: {data.seenStoryLevels.length}/{LEVELS.length} capítulos
                  </span>
                </div>

                {data.activeRun && (
                  <div className="rounded-lg bg-emerald-950/50 border border-emerald-500/35 px-2.5 py-2 text-[11px] flex flex-col gap-0.5">
                    <div className="font-semibold text-emerald-300">
                      Campaña en curso · {runLevelName}
                    </div>
                    <div className="text-slate-300 font-mono-tabular">
                      ♥ {data.activeRun.hp} · 🏹 {data.activeRun.arrows} ·{' '}
                      {data.activeRun.checkpointReached ? 'Calma activa' : 'Inicio'} ·{' '}
                      {formatDuration(data.activeRun.totalTime)}
                    </div>
                  </div>
                )}

                {data.totalBestRun !== null && (
                  <div className="text-[11px] font-mono-tabular text-amber-300/90">
                    Mejor campaña: {formatDuration(data.totalBestRun)}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 pt-2 border-t border-slate-800/80">
                {data.activeRun && (
                  <button
                    type="button"
                    onClick={() => onResumeSlotRun(slotId)}
                    className="w-full px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Continuar campaña</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectSlot(slotId)}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      Activar
                    </button>
                  )}

                  {canSaveCurrentRun && (
                    <button
                      type="button"
                      onClick={() => onSaveToSlot(slotId)}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/50 text-amber-200 text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Guardar aquí</span>
                    </button>
                  )}

                  {!isConfirmingReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResetId(slotId)}
                      title="Reiniciar ranura"
                      aria-label={`Reiniciar ranura ${slotId}`}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 border border-slate-800 hover:border-rose-500/50 text-slate-400 hover:text-rose-300 text-xs flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onResetSlot(slotId);
                        setConfirmResetId(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>¿Confirmar?</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
