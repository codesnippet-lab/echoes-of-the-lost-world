import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Gem,
  Heart,
  Magnet,
  Pause,
  Shield,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { sharedTouchInput } from '../game/systems/EventBus';
import type { GameSettings, HudSnapshot, PowerUpType } from '../game/types';
import { portraitDataUrls } from '../game/utils/TextureGenerator';

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  onToggleMute: () => void;
  onPause: () => void;
}

const POWERUP_META: Record<PowerUpType, { label: string; color: string; bar: string; icon: React.ReactNode }> = {
  speed: {
    label: 'Speed',
    color: 'text-sky-300',
    bar: 'bg-sky-400',
    icon: <Zap className="w-3.5 h-3.5" />,
  },
  shield: {
    label: 'Shield',
    color: 'text-amber-300',
    bar: 'bg-amber-400',
    icon: <Shield className="w-3.5 h-3.5" />,
  },
  magnet: {
    label: 'Magnet',
    color: 'text-purple-300',
    bar: 'bg-purple-400',
    icon: <Magnet className="w-3.5 h-3.5" />,
  },
};

export const GameHud: React.FC<GameHudProps> = ({ hud, settings, onToggleMute, onPause }) => {
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
    setIsTouchDevice(Boolean(coarse));
  }, []);

  const showTouch =
    settings.showTouchControls === 'always' ||
    (settings.showTouchControls === 'auto' && isTouchDevice);

  const portrait = portraitDataUrls[hud.characterId];

  const handleTouch = (control: 'left' | 'right' | 'jump', down: boolean) => {
    if (control === 'left') sharedTouchInput.left = down;
    if (control === 'right') sharedTouchInput.right = down;
    if (control === 'jump') {
      if (down && !sharedTouchInput.jumpHeld) sharedTouchInput.jumpPressed = true;
      sharedTouchInput.jumpHeld = down;
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Character Icon + Health + Active Power-ups */}
        <div className="flex flex-col gap-2">
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl bg-slate-950/75 px-3 py-2 border border-slate-700/60 backdrop-blur-md">
            <div className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-700/80 flex items-center justify-center overflow-hidden shrink-0">
              {portrait && (
                <img
                  src={portrait}
                  alt={hud.characterId}
                  className="w-7 h-9 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
                {Array.from({ length: hud.maxHp }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 transition-transform ${
                      i < hud.hp
                        ? 'text-rose-500 fill-rose-500 scale-100'
                        : 'text-slate-700 fill-slate-800/80 scale-90'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] text-slate-300 font-medium leading-none capitalize">
                {hud.characterId} · {hud.hp}/{hud.maxHp} HP
              </span>
            </div>
          </div>

          {/* Active Power-Ups */}
          {hud.activePowerUps.length > 0 && (
            <div className="flex flex-col gap-1.5">
              {hud.activePowerUps.map((p) => {
                const meta = POWERUP_META[p.type];
                const pct = Math.max(0, Math.min(100, (p.remainingMs / p.durationMs) * 100));
                return (
                  <div
                    key={p.type}
                    className="flex items-center gap-2 rounded-lg bg-slate-950/75 border border-slate-700/60 px-2.5 py-1 w-36 backdrop-blur-sm"
                  >
                    <span className={meta.color}>{meta.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-[10px] text-slate-200 font-medium leading-none mb-1">
                        <span>{meta.label}</span>
                        <span className="font-mono-nums">{Math.ceil(p.remainingMs / 1000)}s</span>
                      </div>
                      <div className="h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full ${meta.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top-Center: Level & Progress */}
        <div className="hidden md:flex flex-col items-center gap-1 rounded-xl bg-slate-950/70 px-4 py-2 border border-slate-700/50 backdrop-blur-md min-w-[210px]">
          <div className="flex items-center gap-2 text-xs text-slate-200 font-medium whitespace-nowrap">
            <span>World {hud.worldId}</span>
            <span className="text-slate-500">·</span>
            <span>{hud.worldName}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-400 transition-all duration-150"
              style={{ width: `${Math.round(hud.progress * 100)}%` }}
            />
          </div>
        </div>

        {/* Top-Right: Score, Crystals, Mute, Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex items-center gap-3 rounded-xl bg-slate-950/75 px-3 py-2 border border-slate-700/60 backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-sky-300">
              <Gem className="w-4 h-4" />
              <span className="font-mono-nums text-sm font-semibold text-white">
                {hud.crystals}
              </span>
            </div>
            <span className="text-slate-600 text-xs">|</span>
            <div className="flex flex-col items-end leading-none">
              <span className="text-[10px] text-slate-400">Score</span>
              <span className="font-mono-nums text-sm font-semibold text-amber-300">
                {hud.score}
              </span>
            </div>
          </div>

          <button
            onClick={onToggleMute}
            aria-label={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="w-10 h-10 rounded-xl bg-slate-950/75 hover:bg-slate-800 border border-slate-700/60 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
          >
            {settings.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            onClick={onPause}
            aria-label="Pause Game"
            className="w-10 h-10 rounded-xl bg-slate-950/75 hover:bg-slate-800 border border-slate-700/60 flex items-center justify-center text-slate-100 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Middle Floating Notices (Non-blocking) */}
      <div className="flex flex-col items-center gap-2 mt-2">
        {hud.boss && (
          <div className="w-full max-w-md rounded-xl bg-slate-950/85 border border-rose-500/40 px-4 py-2.5 backdrop-blur-md shadow-xl">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-display font-bold text-rose-200 tracking-wide">
                {hud.boss.name}
              </span>
              <span className="font-mono-nums text-slate-300">
                Phase {hud.boss.phase} · {hud.boss.hp}/{hud.boss.maxHp}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden border border-slate-700/70">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.boss.vulnerable ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${(hud.boss.hp / hud.boss.maxHp) * 100}%` }}
              />
            </div>
            {hud.boss.vulnerable && (
              <div className="text-center text-[11px] font-medium text-amber-300 mt-1">
                Core exposed — jump on top to strike!
              </div>
            )}
          </div>
        )}

        {hud.storyBanner && (
          <div className="max-w-lg text-center rounded-xl bg-slate-950/82 border border-sky-400/30 px-5 py-3 backdrop-blur-md shadow-2xl">
            <div className="font-display text-sm font-bold text-sky-300 mb-0.5">
              {hud.storyBanner.title}
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {hud.storyBanner.text}
            </p>
          </div>
        )}

        {hud.checkpointNotice && (
          <div className="rounded-lg bg-slate-950/80 border border-sky-400/40 px-4 py-1.5 text-xs font-medium text-sky-200 backdrop-blur-sm">
            {hud.checkpointNotice}
          </div>
        )}

        {hud.achievementToast && (
          <div className="flex items-center gap-2.5 rounded-xl bg-amber-950/90 border border-amber-400/50 px-4 py-2 text-amber-100 shadow-lg backdrop-blur-md">
            <Award className="w-5 h-5 text-amber-300 shrink-0" />
            <div className="leading-tight">
              <div className="text-[11px] text-amber-300 font-semibold">Achievement Unlocked</div>
              <div className="text-xs font-medium">{hud.achievementToast.title}</div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom: Touch Controls for Mobile/Tablet */}
      <div className="flex items-end justify-between w-full min-h-[12px]">
        {showTouch ? (
          <>
            <div className="pointer-events-auto flex items-center gap-3 pb-1 pl-1">
              <button
                aria-label="Move Left"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTouch('left', true);
                }}
                onPointerUp={() => handleTouch('left', false)}
                onPointerLeave={() => handleTouch('left', false)}
                onPointerCancel={() => handleTouch('left', false)}
                className="w-14 h-14 rounded-2xl bg-slate-900/75 active:bg-sky-500/40 border border-slate-500/50 flex items-center justify-center text-white backdrop-blur-sm"
              >
                <ArrowLeft className="w-7 h-7" />
              </button>
              <button
                aria-label="Move Right"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTouch('right', true);
                }}
                onPointerUp={() => handleTouch('right', false)}
                onPointerLeave={() => handleTouch('right', false)}
                onPointerCancel={() => handleTouch('right', false)}
                className="w-14 h-14 rounded-2xl bg-slate-900/75 active:bg-sky-500/40 border border-slate-500/50 flex items-center justify-center text-white backdrop-blur-sm"
              >
                <ArrowRight className="w-7 h-7" />
              </button>
            </div>
            <div className="pointer-events-auto pb-1 pr-1">
              <button
                aria-label="Jump"
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleTouch('jump', true);
                }}
                onPointerUp={() => handleTouch('jump', false)}
                onPointerLeave={() => handleTouch('jump', false)}
                onPointerCancel={() => handleTouch('jump', false)}
                className="w-16 h-16 rounded-full bg-sky-500/45 active:bg-sky-400/70 border border-sky-300/70 flex items-center justify-center text-white backdrop-blur-sm shadow-lg"
              >
                <ArrowUp className="w-8 h-8" />
              </button>
            </div>
          </>
        ) : (
          <div />
        )}
      </div>
    </div>
  );
};
