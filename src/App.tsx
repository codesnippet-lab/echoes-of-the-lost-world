import { useEffect, useRef, useState } from 'react';
import { Award, Compass, HelpCircle, Play, Settings, User, Volume2, VolumeX } from 'lucide-react';
import { GameOverOverlay, PauseOverlay, VictoryOverlay } from './components/EndOverlays';
import { GameHud } from './components/GameHud';
import {
  CharacterSelectModal,
  CreditsModal,
  HowToPlayModal,
  LevelSelectModal,
  SettingsModal,
} from './components/MenuModals';
import { createPhaserGame } from './game/createGame';
import { audioManager } from './game/systems/AudioManager';
import {
  gameBus,
  gameEvents,
  type EndSummary,
  type HudSnapshot,
  type ScreenChangedPayload,
} from './game/systems/EventBus';
import { saveManager } from './game/systems/SaveManager';
import type { CharacterId, GameSettings, SaveData, ScreenMode, WorldId } from './game/types';

type ActiveModal = 'none' | 'character' | 'levels' | 'how' | 'settings' | 'credits';

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [screen, setScreen] = useState<ScreenMode>('MENU');
  const [currentWorld, setCurrentWorld] = useState<WorldId>(1);
  const [modal, setModal] = useState<ActiveModal>('none');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [endSummary, setEndSummary] = useState<EndSummary | null>(null);
  const [save, setSave] = useState<SaveData>(() => ({ ...saveManager.getData() }));
  const [selectedChar, setSelectedChar] = useState<CharacterId>(saveManager.getData().selectedCharacter);

  useEffect(() => {
    if (!containerRef.current) return;
    const destroyGame = createPhaserGame(containerRef.current);

    const unsubs = [
      gameBus.on<ScreenChangedPayload>(gameEvents.SCREEN_CHANGED, (payload) => {
        setScreen(payload.mode);
        if (payload.worldId) setCurrentWorld(payload.worldId);
        setSave({ ...saveManager.getData() });
        if (payload.mode === 'MENU') {
          setModal('none');
          setHud(null);
        }
      }),
      gameBus.on<HudSnapshot>(gameEvents.HUD_UPDATED, (snapshot) => {
        setHud(snapshot);
      }),
      gameBus.on<EndSummary>(gameEvents.END_SUMMARY, (summary) => {
        setEndSummary(summary);
        setSave({ ...saveManager.getData() });
      }),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
      destroyGame();
    };
  }, []);

  const refreshSave = () => setSave({ ...saveManager.getData() });

  const startWorld = (worldId: WorldId) => {
    audioManager.unlock();
    audioManager.playMenuClick();
    setModal('none');
    setCurrentWorld(worldId);
    setScreen('PLAYING');
    gameBus.emit(gameEvents.START_WORLD, { worldId, characterId: selectedChar });
  };

  const handleSelectCharacter = (id: CharacterId) => {
    audioManager.playMenuClick();
    setSelectedChar(id);
    saveManager.setCharacter(id);
    refreshSave();
    gameBus.emit(gameEvents.CHARACTER_CHANGED, id);
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    saveManager.updateSettings(partial);
    refreshSave();
    gameBus.emit(gameEvents.SETTINGS_CHANGED);
  };

  const handleResetProgress = () => {
    saveManager.resetProgress();
    refreshSave();
  };

  const toggleMute = () => {
    handleUpdateSettings({ muted: !save.settings.muted });
  };

  const handlePause = () => {
    gameBus.emit(gameEvents.PAUSE_GAME);
  };

  const handleResume = () => {
    audioManager.playMenuClick();
    setModal('none');
    gameBus.emit(gameEvents.RESUME_GAME);
  };

  const handleRestartLevel = () => {
    audioManager.playMenuClick();
    setModal('none');
    gameBus.emit(gameEvents.RESTART_LEVEL, {
      worldId: currentWorld,
      characterId: selectedChar,
    });
  };

  const handleReturnMenu = () => {
    setModal('none');
    gameBus.emit(gameEvents.RETURN_TO_MENU);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#081018]">
      {/* Live Phaser 3 Canvas Container */}
      <div ref={containerRef} className="w-full h-full flex items-center justify-center" />

      {/* Main Menu Overlay floating cleanly over the animated Phaser MenuScene */}
      {screen === 'MENU' && modal === 'none' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8">
          {/* Quiet Top Bar */}
          <div className="flex items-center justify-between">
            <div className="text-xs sm:text-sm text-slate-200/90 font-medium">
              Best Score <span className="text-slate-500 mx-1.5">·</span>
              <span className="font-mono-nums text-amber-300 font-semibold">{save.bestScore}</span>
            </div>
            <button
              onClick={toggleMute}
              aria-label={save.settings.muted ? 'Unmute Audio' : 'Mute Audio'}
              className="pointer-events-auto w-10 h-10 rounded-xl bg-slate-950/60 hover:bg-slate-900/90 border border-slate-600/50 flex items-center justify-center text-slate-200 backdrop-blur-sm cursor-pointer"
            >
              {save.settings.muted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Center Hero Title & Primary Navigation */}
          <div className="flex flex-col items-center text-center my-auto px-2">
            <h1 className="font-display text-4xl sm:text-6xl font-bold text-white title-glow tracking-wide leading-tight animate-float-slow max-w-2xl text-balance">
              Echoes of the Lost World
            </h1>
            <p className="text-sm sm:text-base text-slate-200/85 max-w-md mt-3 mb-7 leading-relaxed">
              Gather the shattered energy crystals across three realms and awaken the ancient sanctuary.
            </p>

            <div className="pointer-events-auto flex flex-col items-center gap-3 w-full max-w-xs">
              <button
                onClick={() => startWorld(1)}
                className="w-full py-3 px-6 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-base font-bold inline-flex items-center justify-center gap-2 shadow-lg shadow-sky-500/25 transition-transform active:scale-[0.98] cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" /> Play Game
              </button>

              <div className="grid grid-cols-2 gap-2.5 w-full">
                <button
                  onClick={() => {
                    audioManager.playMenuClick();
                    setModal('levels');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/90 border border-slate-600/60 text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 backdrop-blur-md cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-emerald-300" /> Levels
                </button>
                <button
                  onClick={() => {
                    audioManager.playMenuClick();
                    setModal('character');
                  }}
                  className="py-2.5 px-3 rounded-xl bg-slate-950/70 hover:bg-slate-800/90 border border-slate-600/60 text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 backdrop-blur-md cursor-pointer"
                >
                  <User className="w-4 h-4 text-sky-300" /> Heroes
                </button>
              </div>

              <div className="flex items-center justify-center gap-5 pt-2 text-xs text-slate-300">
                <button
                  onClick={() => {
                    audioManager.playMenuClick();
                    setModal('how');
                  }}
                  className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> How to Play
                </button>
                <button
                  onClick={() => {
                    audioManager.playMenuClick();
                    setModal('settings');
                  }}
                  className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" /> Settings
                </button>
                <button
                  onClick={() => {
                    audioManager.playMenuClick();
                    setModal('credits');
                  }}
                  className="hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <Award className="w-3.5 h-3.5" /> Credits
                </button>
              </div>
            </div>
          </div>

          <div className="text-center text-xs text-slate-300/70">
            Active Hero: <span className="text-white capitalize font-medium">{selectedChar}</span>
            <span className="mx-2 text-slate-600">·</span>
            Unlocked Worlds: <span className="font-mono-nums text-white">{save.unlockedWorlds}/3</span>
          </div>
        </div>
      )}

      {/* Active Gameplay HUD */}
      {screen === 'PLAYING' && hud && (
        <GameHud hud={hud} settings={save.settings} onToggleMute={toggleMute} onPause={handlePause} />
      )}

      {/* Pause Overlay */}
      {screen === 'PAUSED' && modal === 'none' && (
        <PauseOverlay
          onResume={handleResume}
          onRestart={handleRestartLevel}
          onSettings={() => setModal('settings')}
          onMenu={handleReturnMenu}
        />
      )}

      {/* Game Over Overlay */}
      {screen === 'GAME_OVER' && endSummary && (
        <GameOverOverlay
          summary={endSummary}
          onRetry={handleRestartLevel}
          onMenu={handleReturnMenu}
        />
      )}

      {/* Victory Overlay */}
      {screen === 'VICTORY' && endSummary && (
        <VictoryOverlay
          summary={endSummary}
          onPlayAgain={() => startWorld(1)}
          onMenu={handleReturnMenu}
        />
      )}

      {/* Modals */}
      {modal === 'character' && (
        <CharacterSelectModal
          selected={selectedChar}
          onSelect={handleSelectCharacter}
          onConfirm={() => startWorld(1)}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'levels' && (
        <LevelSelectModal
          save={save}
          onPlayWorld={startWorld}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'how' && <HowToPlayModal onClose={() => setModal('none')} />}

      {modal === 'settings' && (
        <SettingsModal
          settings={save.settings}
          onChange={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setModal('none')}
        />
      )}

      {modal === 'credits' && <CreditsModal save={save} onClose={() => setModal('none')} />}
    </div>
  );
}
