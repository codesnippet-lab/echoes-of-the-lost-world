import React from 'react';
import { Award, Home, Play, RotateCcw, Settings, Trophy } from 'lucide-react';
import type { EndSummary } from '../game/types';

function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PauseOverlay: React.FC<{
  onResume: () => void;
  onRestart: () => void;
  onSettings: () => void;
  onMenu: () => void;
}> = ({ onResume, onRestart, onSettings, onMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
    <div className="panel-surface w-full max-w-sm rounded-2xl p-6 text-center">
      <h2 className="font-display text-2xl font-bold text-white mb-1">Paused</h2>
      <p className="text-xs text-slate-400 mb-6">Take a breath — your progress is held.</p>

      <div className="flex flex-col gap-2.5">
        <button
          onClick={onResume}
          className="w-full py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" /> Resume
        </button>
        <button
          onClick={onRestart}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Restart Level
        </button>
        <button
          onClick={onSettings}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Settings className="w-4 h-4" /> Settings
        </button>
        <button
          onClick={onMenu}
          className="w-full py-2.5 rounded-xl bg-transparent hover:bg-slate-800/70 text-slate-300 border border-slate-700/60 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Home className="w-4 h-4" /> Return to Main Menu
        </button>
      </div>
    </div>
  </div>
);

export const GameOverOverlay: React.FC<{
  summary: EndSummary;
  onRetry: () => void;
  onMenu: () => void;
}> = ({ summary, onRetry, onMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
    <div className="panel-surface w-full max-w-md rounded-2xl p-6 text-center">
      <h2 className="font-display text-3xl font-bold text-rose-400 mb-1">Game Over</h2>
      <p className="text-xs text-slate-400 mb-6">
        {summary.isNewBest ? 'New personal best recorded!' : 'The crystal shards wait for your return.'}
      </p>

      <div className="grid grid-cols-3 gap-3 mb-6">
        <StatTile label="Final Score" value={String(summary.score)} accent="text-amber-300" />
        <StatTile label="Crystals" value={String(summary.crystals)} accent="text-sky-300" />
        <StatTile label="Worlds Cleared" value={String(summary.levelsCompleted)} accent="text-emerald-300" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onRetry}
          className="flex-1 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" /> Retry
        </button>
        <button
          onClick={onMenu}
          className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Home className="w-4 h-4" /> Main Menu
        </button>
      </div>
    </div>
  </div>
);

export const VictoryOverlay: React.FC<{
  summary: EndSummary;
  onPlayAgain: () => void;
  onMenu: () => void;
}> = ({ summary, onPlayAgain, onMenu }) => (
  <div className="fixed inset-0 z-30 flex items-center justify-center p-4">
    <div className="panel-surface w-full max-w-lg rounded-2xl p-6 sm:p-7 text-center">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/40 text-amber-300 mb-3">
        <Trophy className="w-7 h-7" />
      </div>

      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white title-glow mb-1.5">
        You Saved the Lost World!
      </h2>
      <p className="text-xs sm:text-sm text-slate-300 mb-6">
        The Heart Crystal burns bright again across the forest, glacier peaks, and ancient temple.
      </p>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <StatTile label="Total Score" value={String(summary.score)} accent="text-amber-300" />
        <StatTile label="Crystals" value={String(summary.crystals)} accent="text-sky-300" />
        <StatTile label="Clear Time" value={formatTime(summary.elapsedMs)} accent="text-emerald-300" />
      </div>

      {summary.unlockedAchievements.length > 0 && (
        <div className="mb-6 rounded-xl bg-amber-950/35 border border-amber-400/35 p-3 text-left">
          <div className="text-[11px] font-semibold text-amber-300 mb-1.5 flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5" /> Achievements Unlocked
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-amber-100">
            {summary.unlockedAchievements.map((a) => (
              <span key={a.id}>{a.title}</span>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onPlayAgain}
          className="flex-1 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" /> Play Again
        </button>
        <button
          onClick={onMenu}
          className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Home className="w-4 h-4" /> Return to Main Menu
        </button>
      </div>
    </div>
  </div>
);

const StatTile: React.FC<{ label: string; value: string; accent: string }> = ({ label, value, accent }) => (
  <div className="rounded-xl bg-slate-950/65 border border-slate-800 p-3">
    <div className="text-[11px] text-slate-400 mb-1">{label}</div>
    <div className={`font-mono-nums text-lg font-bold ${accent}`}>{value}</div>
  </div>
);
