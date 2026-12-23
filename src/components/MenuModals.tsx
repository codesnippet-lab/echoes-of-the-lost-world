import React from 'react';
import { Award, Check, Lock, Play, RotateCcw, Shield, Sparkles, X, Zap } from 'lucide-react';
import { ACHIEVEMENTS, CHARACTERS, WORLD_LIST } from '../game/config';
import type { CharacterId, GameSettings, SaveData, WorldId } from '../game/types';
import { portraitDataUrls } from '../game/utils/TextureGenerator';

interface CloseBtnProps {
  onClose: () => void;
}

const ModalFrame: React.FC<{ title: string; subtitle?: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  subtitle,
  onClose,
  children,
}) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
    <div className="panel-surface w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">{title}</h2>
          {subtitle && <p className="text-sm text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="w-9 h-9 rounded-lg bg-slate-800/80 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-300 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {children}
    </div>
  </div>
);

export const CharacterSelectModal: React.FC<{
  selected: CharacterId;
  onSelect: (id: CharacterId) => void;
  onConfirm: () => void;
  onClose: () => void;
}> = ({ selected, onSelect, onConfirm, onClose }) => (
  <ModalFrame
    title="Choose Your Hero"
    subtitle="Each explorer brings distinct movement and defensive strengths."
    onClose={onClose}
  >
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
      {(['explorer', 'shadow', 'guardian'] as CharacterId[]).map((id) => {
        const c = CHARACTERS[id];
        const active = selected === id;
        const portrait = portraitDataUrls[id];
        return (
          <button
            key={id}
            onClick={() => onSelect(id)}
            className={`text-left rounded-xl p-4 border transition-all cursor-pointer flex flex-col justify-between ${
              active
                ? 'bg-slate-800/90 border-sky-400 shadow-lg shadow-sky-500/15'
                : 'bg-slate-900/70 border-slate-700/70 hover:border-slate-500'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="w-16 h-20 rounded-lg bg-slate-950/70 border border-slate-700/60 flex items-center justify-center">
                  {portrait && (
                    <img
                      src={portrait}
                      alt={c.name}
                      className="w-12 h-16 object-contain"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                </div>
                {active && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300">
                    <Check className="w-4 h-4" /> Selected
                  </span>
                )}
              </div>
              <h3 className="font-display text-lg font-bold text-white">{c.name}</h3>
              <p className="text-xs text-slate-400 mb-2">{c.role}</p>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">{c.description}</p>
            </div>

            <div className="space-y-1.5 text-[11px] text-slate-300">
              <StatRow label="Speed" value={c.stats.speed} color="bg-sky-400" />
              <StatRow label="Jump" value={c.stats.jump} color="bg-emerald-400" />
              <StatRow label="Defense" value={c.stats.defense} color="bg-amber-400" />
            </div>
          </button>
        );
      })}
    </div>

    <div className="flex justify-end gap-3">
      <button
        onClick={onClose}
        className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white bg-slate-800/80 border border-slate-700 cursor-pointer"
      >
        Back
      </button>
      <button
        onClick={onConfirm}
        className="px-5 py-2 rounded-lg text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 cursor-pointer inline-flex items-center gap-2"
      >
        <Play className="w-4 h-4 fill-current" /> Play Adventure
      </button>
    </div>
  </ModalFrame>
);

const StatRow: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => (
  <div className="flex items-center gap-2">
    <span className="w-14 text-slate-400">{label}</span>
    <div className="flex-1 h-1.5 rounded-full bg-slate-950 overflow-hidden">
      <div className={`h-full ${color}`} style={{ width: `${value * 10}%` }} />
    </div>
  </div>
);

export const LevelSelectModal: React.FC<{
  save: SaveData;
  onPlayWorld: (worldId: WorldId) => void;
  onClose: () => void;
}> = ({ save, onPlayWorld, onClose }) => (
  <ModalFrame
    title="Select World"
    subtitle="Restore each realm in order to unlock the path to the Ancient Ruins."
    onClose={onClose}
  >
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {WORLD_LIST.map((w) => {
        const unlocked = w.id <= save.unlockedWorlds;
        const completed = save.completedWorlds.includes(w.id);
        const bestCrystals = save.worldBestCrystals[w.id] ?? 0;
        const bestScore = save.worldBestScores[w.id] ?? 0;

        return (
          <div
            key={w.id}
            className={`rounded-xl p-4 border flex flex-col justify-between ${
              unlocked
                ? 'bg-slate-900/80 border-slate-600/80'
                : 'bg-slate-950/60 border-slate-800 opacity-75'
            }`}
          >
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-slate-400">{w.subtitle}</span>
                {completed ? (
                  <span className="text-emerald-300 font-medium inline-flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Cleared
                  </span>
                ) : !unlocked ? (
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5" /> Locked
                  </span>
                ) : null}
              </div>

              <div
                className="h-2 rounded-full mb-3"
                style={{ backgroundColor: unlocked ? w.themeColor : '#334155' }}
              />

              <h3 className="font-display text-lg font-bold text-white mb-1">{w.name}</h3>
              <p className="text-xs text-slate-300 leading-relaxed mb-4">{w.storyIntro}</p>
            </div>

            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3 font-mono-nums">
                <span>Best Crystals: {bestCrystals}</span>
                <span>Best: {bestScore}</span>
              </div>
              <button
                disabled={!unlocked}
                onClick={() => onPlayWorld(w.id)}
                className={`w-full py-2 rounded-lg text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                  unlocked
                    ? 'bg-sky-400 hover:bg-sky-300 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {unlocked ? (
                  <>
                    <Play className="w-4 h-4 fill-current" /> Enter World
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Clear World {w.id - 1}
                  </>
                )}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  </ModalFrame>
);

export const HowToPlayModal: React.FC<CloseBtnProps> = ({ onClose }) => (
  <ModalFrame title="How to Play" subtitle="Master movement, power-ups, and the final boss." onClose={onClose}>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm text-slate-200">
      <div className="space-y-3">
        <h3 className="font-semibold text-sky-300">Controls</h3>
        <div className="space-y-2 text-xs text-slate-300">
          <div className="flex justify-between py-1.5 border-b border-slate-800">
            <span>Move Left / Right</span>
            <span className="font-mono-nums text-white">A / D or Arrow Keys</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-800">
            <span>Jump & Double Jump</span>
            <span className="font-mono-nums text-white">W / Space / Up Arrow</span>
          </div>
          <div className="flex justify-between py-1.5 border-b border-slate-800">
            <span>Pause / Menu</span>
            <span className="font-mono-nums text-white">ESC</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span>Mobile / Tablet</span>
            <span className="font-mono-nums text-white">On-screen Touch Pad</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold text-amber-300">Gameplay Guide</h3>
        <ul className="space-y-2 text-xs text-slate-300 leading-relaxed">
          <li className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
            <span>Collect Energy Crystals (50 pts) and Golden Coins (10 pts) to raise your high score.</span>
          </li>
          <li className="flex items-start gap-2">
            <Zap className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
            <span>Jump on top of enemies to defeat them (25 pts) and bounce higher into secret areas.</span>
          </li>
          <li className="flex items-start gap-2">
            <Shield className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <span>Grab Speed, Shield, and Magnet power gems for temporary boosts.</span>
          </li>
          <li className="flex items-start gap-2">
            <Award className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
            <span>Against the Crystal Destroyer, dodge its telegraphed attacks and stomp its golden core when exposed.</span>
          </li>
        </ul>
      </div>
    </div>
  </ModalFrame>
);

export const SettingsModal: React.FC<{
  settings: GameSettings;
  onChange: (partial: Partial<GameSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}> = ({ settings, onChange, onResetProgress, onClose }) => (
  <ModalFrame title="Settings" subtitle="Tune audio levels and touch controls." onClose={onClose}>
    <div className="space-y-5 text-sm">
      <div className="flex items-center justify-between py-2 border-b border-slate-800">
        <div>
          <div className="font-medium text-white">Mute All Audio</div>
          <div className="text-xs text-slate-400">Silences music and sound effects.</div>
        </div>
        <button
          onClick={() => onChange({ muted: !settings.muted })}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            settings.muted ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50' : 'bg-sky-400 text-slate-950'
          }`}
        >
          {settings.muted ? 'Muted' : 'Audio On'}
        </button>
      </div>

      <div>
        <div className="flex justify-between text-xs text-slate-300 mb-1.5">
          <span>Music Volume</span>
          <span className="font-mono-nums">{Math.round(settings.musicVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.musicVolume}
          onChange={(e) => onChange({ musicVolume: parseFloat(e.target.value) })}
          className="w-full accent-sky-400"
        />
      </div>

      <div>
        <div className="flex justify-between text-xs text-slate-300 mb-1.5">
          <span>Sound Effects Volume</span>
          <span className="font-mono-nums">{Math.round(settings.sfxVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.sfxVolume}
          onChange={(e) => onChange({ sfxVolume: parseFloat(e.target.value) })}
          className="w-full accent-sky-400"
        />
      </div>

      <div className="flex items-center justify-between py-2 border-b border-slate-800">
        <div>
          <div className="font-medium text-white">On-Screen Touch Controls</div>
          <div className="text-xs text-slate-400">Show directional buttons during gameplay.</div>
        </div>
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {(['auto', 'always', 'off'] as const).map((opt) => (
            <button
              key={opt}
              onClick={() => onChange({ showTouchControls: opt })}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize cursor-pointer ${
                settings.showTouchControls === opt
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <div className="text-xs text-slate-400">Clear saved scores, worlds, and achievements.</div>
        <button
          onClick={onResetProgress}
          className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-rose-300 bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/40 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset Progress
        </button>
      </div>
    </div>
  </ModalFrame>
);

export const CreditsModal: React.FC<{ save: SaveData; onClose: () => void }> = ({ save, onClose }) => (
  <ModalFrame
    title="Credits & Achievements"
    subtitle="Track your milestones across the Lost World."
    onClose={onClose}
  >
    <div className="mb-6">
      <h3 className="text-sm font-semibold text-amber-300 mb-3">
        Achievements ({save.achievements.length}/{ACHIEVEMENTS.length})
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {ACHIEVEMENTS.map((a) => {
          const unlocked = save.achievements.includes(a.id);
          return (
            <div
              key={a.id}
              className={`rounded-xl p-3 border flex items-center gap-3 ${
                unlocked
                  ? 'bg-amber-950/35 border-amber-400/40 text-amber-50'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400'
              }`}
            >
              <Award className={`w-5 h-5 shrink-0 ${unlocked ? 'text-amber-300' : 'text-slate-600'}`} />
              <div>
                <div className="text-xs font-semibold">{a.title}</div>
                <div className="text-[11px] opacity-80">{a.description}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>

    <div className="border-t border-slate-800 pt-4 text-xs text-slate-300 space-y-1.5">
      <p>
        <span className="text-white font-semibold">Echoes of the Lost World</span> — Original 2D adventure platformer built with Phaser 3, HTML5 Canvas, and Web Audio API synthesis.
      </p>
      <p className="text-slate-400">
        All pixel-art sprites, tilesets, atmospheric lighting, particles, and chiptune music loops are procedurally crafted locally with zero external dependencies.
      </p>
    </div>
  </ModalFrame>
);
