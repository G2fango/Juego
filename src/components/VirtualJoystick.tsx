import { memo, useCallback, useEffect, useRef, useState } from 'react';

interface VirtualJoystickProps {
  size?: 'sm' | 'lg';
  disabled?: boolean;
  onChange: (axisX: number) => void;
}

const SIZES = {
  sm: { base: 64, knob: 28, maxTravel: 20 },
  lg: { base: 106, knob: 44, maxTravel: 34 },
};

const COMPASS_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function VirtualJoystickBase({
  size = 'lg',
  disabled = false,
  onChange,
}: VirtualJoystickProps) {
  const dims = SIZES[size];
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const knobShadowRef = useRef<HTMLDivElement | null>(null);
  const thrustBarRef = useRef<HTMLDivElement | null>(null);
  const leftCueRef = useRef<HTMLSpanElement | null>(null);
  const rightCueRef = useRef<HTMLSpanElement | null>(null);
  const sprintRingRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastAxisRef = useRef<number>(0);
  const [dragging, setDragging] = useState(false);

  const applyVisuals = useCallback(
    (nx: number, ny: number, axisX: number) => {
      if (knobRef.current) {
        const tiltX = Math.max(-14, Math.min(14, (-ny / Math.max(1, dims.maxTravel)) * 12));
        const tiltY = Math.max(-18, Math.min(18, (nx / Math.max(1, dims.maxTravel)) * 15));
        knobRef.current.style.transform = `translate3d(${nx.toFixed(1)}px, ${(ny * 0.42).toFixed(1)}px, 0) rotateX(${tiltX.toFixed(1)}deg) rotateY(${tiltY.toFixed(1)}deg)`;
      }
      if (knobShadowRef.current) {
        knobShadowRef.current.style.transform = `translate3d(${(-nx * 0.25 + nx * 0.72).toFixed(1)}px, ${(ny * 0.25 + 4).toFixed(1)}px, 0)`;
      }
      if (thrustBarRef.current) {
        const absAxis = Math.abs(axisX);
        const halfBase = dims.base * 0.42;
        const barW = Math.max(0, absAxis * halfBase);
        thrustBarRef.current.style.width = `${barW.toFixed(1)}px`;
        thrustBarRef.current.style.opacity = absAxis > 0.05 ? (0.35 + absAxis * 0.65).toFixed(2) : '0';
        if (axisX >= 0) {
          thrustBarRef.current.style.left = '50%';
          thrustBarRef.current.style.right = 'auto';
          thrustBarRef.current.style.transform = 'translateY(-50%)';
        } else {
          thrustBarRef.current.style.right = '50%';
          thrustBarRef.current.style.left = 'auto';
          thrustBarRef.current.style.transform = 'translateY(-50%)';
        }
      }
      if (baseRef.current) {
        baseRef.current.setAttribute('aria-valuenow', axisX.toFixed(2));
      }
      const absAxis = Math.abs(axisX);
      const isSprint = absAxis >= 0.76;
      if (sprintRingRef.current) {
        sprintRingRef.current.classList.toggle('border-cyan-300/85', isSprint);
        sprintRingRef.current.classList.toggle('border-slate-700/70', !isSprint);
      }
      const dir = axisX < -0.06 ? -1 : axisX > 0.06 ? 1 : 0;
      if (leftCueRef.current) {
        leftCueRef.current.classList.toggle('text-amber-300', dir === -1);
        leftCueRef.current.classList.toggle('text-slate-500', dir !== -1);
      }
      if (rightCueRef.current) {
        rightCueRef.current.classList.toggle('text-amber-300', dir === 1);
        rightCueRef.current.classList.toggle('text-slate-500', dir !== 1);
      }
      if (axisX !== lastAxisRef.current) {
        lastAxisRef.current = axisX;
        onChange(axisX);
      }
    },
    [dims.base, dims.maxTravel, onChange]
  );

  const resetStick = useCallback(() => {
    pointerIdRef.current = null;
    setDragging(false);
    applyVisuals(0, 0, 0);
  }, [applyVisuals]);

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = dims.maxTravel;
      const clampedDist = Math.min(dist, maxR);
      const scale = dist > 0.001 ? clampedDist / dist : 0;
      const nx = dx * scale;
      const ny = dy * scale;

      // Instant, crisp lateral response with tight deadzone (0.06) and fast sprint lock (>= 0.76)
      const rawX = Math.max(-1, Math.min(1, dx / (maxR * 0.72)));
      const deadzone = 0.06;
      let mapped = 0;
      if (Math.abs(rawX) >= deadzone) {
        const linear = Math.min(1, (Math.abs(rawX) - deadzone) / (1 - deadzone));
        const curved = linear >= 0.76 ? 1 : Math.pow(linear, 1.04);
        mapped = Math.sign(rawX) * curved;
      }

      applyVisuals(nx, ny, mapped);
    },
    [applyVisuals, dims.maxTravel]
  );

  useEffect(() => {
    if (disabled && pointerIdRef.current !== null) {
      resetStick();
    }
  }, [disabled, resetStick]);

  useEffect(() => {
    const handleBlur = () => {
      if (pointerIdRef.current !== null || lastAxisRef.current !== 0) {
        resetStick();
      }
    };
    const handleGlobalPointerEnd = (e: PointerEvent) => {
      if (pointerIdRef.current !== null && e.pointerId === pointerIdRef.current) {
        resetStick();
      }
    };
    window.addEventListener('blur', handleBlur);
    window.addEventListener('pointerup', handleGlobalPointerEnd);
    window.addEventListener('pointercancel', handleGlobalPointerEnd);
    return () => {
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('pointerup', handleGlobalPointerEnd);
      window.removeEventListener('pointercancel', handleGlobalPointerEnd);
      if (lastAxisRef.current !== 0) {
        lastAxisRef.current = 0;
        onChange(0);
      }
    };
  }, [onChange, resetStick]);

  return (
    <div className="p-1.5 -m-1.5 touch-none select-none">
      <div
        ref={baseRef}
        role="slider"
        aria-label="Joystick de movimiento"
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={0}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          if (disabled || pointerIdRef.current !== null) return;
          e.preventDefault();
          pointerIdRef.current = e.pointerId;
          setDragging(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Fallback handled by window listeners
          }
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore
          }
          resetStick();
        }}
        onPointerCancel={(e) => {
          if (pointerIdRef.current === e.pointerId) {
            resetStick();
          }
        }}
        onLostPointerCapture={() => {
          if (pointerIdRef.current !== null) {
            resetStick();
          }
        }}
        style={{ width: dims.base, height: dims.base }}
        className={`relative rounded-full touch-none select-none flex items-center justify-center border-2 transition-colors cursor-grab active:cursor-grabbing ${
          dragging
            ? 'bg-[radial-gradient(circle_at_50%_45%,#172038_0%,#090d1a_68%,#04060d_100%)] border-amber-400/85 shadow-[inset_0_4px_14px_rgba(0,0,0,0.85),0_0_18px_rgba(251,191,36,0.28)]'
            : 'bg-[radial-gradient(circle_at_50%_42%,#131a2e_0%,#080b16_70%,#04050a_100%)] border-slate-700/90 hover:border-slate-500 shadow-[inset_0_4px_12px_rgba(0,0,0,0.85)]'
        } ${disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
      >
        {/* Radial 8-way octagonal precision gate marks */}
        {COMPASS_ANGLES.map((deg) => (
          <span
            key={deg}
            aria-hidden="true"
            style={{ transform: `rotate(${deg}deg)` }}
            className="pointer-events-none absolute inset-1.5 flex justify-center"
          >
            <span className={`w-0.5 ${deg % 90 === 0 ? 'h-1.5 bg-slate-500/85' : 'h-1 bg-slate-600/55'} rounded-full`} />
          </span>
        ))}

        {/* Outer precision / sprint track */}
        <div
          ref={sprintRingRef}
          className="pointer-events-none rounded-full border transition-colors border-slate-700/70"
          style={{ width: dims.base * 0.72, height: dims.base * 0.72 }}
        />

        {/* Analog lateral thrust indicator */}
        <div
          ref={thrustBarRef}
          aria-hidden="true"
          style={{ width: 0, opacity: 0 }}
          className="pointer-events-none absolute top-1/2 h-1.5 rounded-full bg-gradient-to-r from-amber-300/85 to-cyan-300/90 shadow-[0_0_8px_rgba(56,225,255,0.65)]"
        />

        {/* Center socket anchor */}
        <div className="pointer-events-none absolute w-2 h-2 rounded-full bg-slate-950 border border-slate-600/80" />

        {/* Left / Right directional cues */}
        <span
          ref={leftCueRef}
          aria-hidden="true"
          className="pointer-events-none absolute left-2 text-[10px] font-bold transition-colors text-slate-500"
        >
          ◀
        </span>
        <span
          ref={rightCueRef}
          aria-hidden="true"
          className="pointer-events-none absolute right-2 text-[10px] font-bold transition-colors text-slate-500"
        >
          ▶
        </span>

        {/* Cast contact shadow beneath lifted thumbstick cap */}
        <div
          ref={knobShadowRef}
          aria-hidden="true"
          style={{
            width: dims.knob * 0.92,
            height: dims.knob * 0.92,
            transform: 'translate3d(0px, 4px, 0)',
          }}
          className={`pointer-events-none absolute rounded-full bg-black/65 blur-[2px] ${
            dragging ? 'transition-none' : 'transition-transform duration-150 ease-out'
          }`}
        />

        {/* Movable concave tactile thumbstick cap */}
        <div
          ref={knobRef}
          style={{
            width: dims.knob,
            height: dims.knob,
            transform: 'translate3d(0px, 0px, 0)',
          }}
          className={`pointer-events-none absolute rounded-full border-2 shadow-[0_5px_12px_rgba(0,0,0,0.75)] will-change-transform flex items-center justify-center ${
            dragging
              ? 'bg-[radial-gradient(circle_at_35%_28%,#fde68a_0%,#f59e0b_48%,#b45309_100%)] border-amber-100/95 transition-none'
              : 'bg-[radial-gradient(circle_at_35%_28%,#94a3b8_0%,#475569_55%,#1e293b_100%)] border-slate-300/70 transition-transform duration-150 ease-out'
          }`}
        >
          {/* Concave rubber grip dish */}
          <div
            className={`w-[58%] h-[58%] rounded-full border shadow-inner flex items-center justify-center ${
              dragging
                ? 'border-amber-200/60 bg-gradient-to-b from-amber-600/45 to-amber-300/20'
                : 'border-white/25 bg-gradient-to-b from-slate-800/55 to-slate-400/20'
            }`}
          >
            <div className="w-[46%] h-[46%] rounded-full border border-white/30" />
          </div>
        </div>
      </div>
    </div>
  );
}

export const VirtualJoystick = memo(VirtualJoystickBase);
