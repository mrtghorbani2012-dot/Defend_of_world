import { useEffect, useRef, useState } from 'react';
import { GameManager } from '../game/GameManager';
import { GameHUDState } from '../game/data/types';
import { MainMenu } from '../components/MainMenu';
import { GameHUD } from '../components/GameHUD';
import { DialogueBox } from '../components/DialogueBox';
import { InventoryPanel } from '../components/InventoryPanel';
import { ShopPanel } from '../components/ShopPanel';
import { QuestPanel } from '../components/QuestPanel';
import { QuestionModal } from '../components/QuestionModal';
import { ElectricPuzzleModal } from '../components/ElectricPuzzleModal';
import { PauseMenu } from '../components/PauseMenu';
import { HelpModal } from '../components/HelpModal';
import { SettingsModal } from '../components/SettingsModal';
import { NoteModal } from '../components/NoteModal';
import { OutcomeModal } from '../components/OutcomeModal';
import { InteriorPuzzleModal } from '../components/InteriorPuzzleModal';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<GameHUDState>(() => GameManager.getHUDState());
  const [exitMessage, setExitMessage] = useState(false);

  useEffect(() => {
    const unsubscribe = GameManager.subscribe((next) => {
      setHud(next);
    });
    if (mountRef.current) {
      GameManager.mountGame(mountRef.current);
    }
    return () => {
      unsubscribe();
      GameManager.unmountGame();
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1419]" dir="rtl">
      {/* Isolated High-DPI HD 2D Canvas Viewport */}
      <div
        ref={mountRef}
        className="relative h-full w-full overflow-hidden"
        aria-label="صفحه دوبعدی باکیفیت بازی دفاع از جهان دانش"
      />

      {/* TITLE MENU */}
      {hud.screen === 'TITLE_MENU' && (
        <MainMenu
          hud={hud}
          onStartNew={() => {
            setExitMessage(false);
            GameManager.startNewGame();
          }}
          onContinue={() => {
            setExitMessage(false);
            GameManager.continueGame();
          }}
          onOpenSettings={() => GameManager.toggleSettings(true)}
          onOpenHelp={() => GameManager.toggleHelp(true)}
          onExit={() => setExitMessage(true)}
        />
      )}

      {/* ACTIVE GAMEPLAY HUD */}
      {hud.screen === 'PLAYING' && (
        <GameHUD
          hud={hud}
          onToggleInventory={() => GameManager.toggleInventory()}
          onToggleQuests={() => GameManager.toggleQuests()}
          onToggleMinimap={() => GameManager.toggleMinimap()}
          onToggleHelp={() => GameManager.toggleHelp()}
          onToggleMute={() => GameManager.toggleMute()}
          onPause={() => GameManager.pauseGame()}
          onUseDecoy={() => GameManager.useItem('decoy_chime')}
          onToggleFlashlight={() => GameManager.toggleFlashlight()}
          onToggleRadio={() => GameManager.toggleRadio()}
        />
      )}

      {/* DIALOGUE */}
      {hud.activeDialogue && (
        <DialogueBox
          node={hud.activeDialogue.node}
          npcId={hud.activeDialogue.npcId}
          flags={hud.flags}
          inventory={hud.inventory}
          helperSupportUsed={hud.helperSupportUsed}
          onSelect={(opt) => GameManager.selectDialogueOption(opt)}
          onClose={() => GameManager.selectDialogueOption({ label: 'بستن', action: { type: 'close' } })}
        />
      )}

      {/* SUB-PANELS & MODALS */}
      {hud.showInventory && (
        <InventoryPanel
          hud={hud}
          onUseItem={(id) => GameManager.useItem(id)}
          onClose={() => GameManager.toggleInventory(false)}
        />
      )}

      {hud.showShop && (
        <ShopPanel
          hud={hud}
          onBuy={(id) => GameManager.buyItem(id)}
          onClose={() => GameManager.toggleShop(false)}
        />
      )}

      {hud.showQuests && (
        <QuestPanel hud={hud} onClose={() => GameManager.toggleQuests(false)} />
      )}

      {hud.activeQuestion && (
        <QuestionModal
          question={hud.activeQuestion}
          onSubmit={(idx) => GameManager.submitQuestionAnswer(idx)}
          onClose={(wasCorrect) => GameManager.closeQuestion(wasCorrect)}
        />
      )}

      {hud.activeInteriorPuzzle && (
        <InteriorPuzzleModal
          puzzle={hud.activeInteriorPuzzle}
          onSolve={(id, ans) => GameManager.solveInteriorPuzzle(id, ans)}
          onClose={() => GameManager.closeInteriorPuzzle()}
        />
      )}

      {hud.showElectricPuzzle && (
        <ElectricPuzzleModal
          onSolved={() => GameManager.solveElectricPuzzle()}
          onClose={() => GameManager.closeElectricPuzzle()}
        />
      )}

      {hud.activeHouseNote && (
        <NoteModal
          title={hud.activeHouseNote.title}
          body={hud.activeHouseNote.body}
          onClose={() => GameManager.closeHouseNote()}
        />
      )}

      {hud.screen === 'PAUSED' && (
        <PauseMenu
          onResume={() => GameManager.resumeGame()}
          onSave={() => GameManager.saveGame(false)}
          onSettings={() => GameManager.toggleSettings(true)}
          onReturnMenu={() => GameManager.returnToMenu()}
        />
      )}

      {hud.showHelp && <HelpModal onClose={() => GameManager.toggleHelp(false)} />}

      {hud.showSettings && (
        <SettingsModal
          hud={hud}
          onToggleMute={() => GameManager.toggleMute()}
          onChangeVolumes={(sfx, music) => GameManager.setVolumes(sfx, music)}
          onChangeDefaultRetries={(count) => GameManager.setDefaultRetries(count)}
          onClose={() => GameManager.toggleSettings(false)}
        />
      )}

      {(hud.screen === 'GAME_OVER' || hud.screen === 'VICTORY') && (
        <OutcomeModal
          mode={hud.screen}
          score={hud.score}
          coins={hud.coins}
          completedCount={hud.completedQuests.length}
          retriesLeft={hud.retriesLeft}
          maxRetries={hud.maxRetries}
          onRetry={() => GameManager.retryAfterDefeat()}
          onRestart={() => GameManager.startNewGame()}
          onReturnMenu={() => GameManager.returnToMenu()}
        />
      )}

      {exitMessage && (
        <NoteModal
          title="خروج از بازی"
          body="پیشرفت شما در حافظه مرورگر ذخیره می‌شود. برای خروج می‌توانید این تب مرورگر را ببندید یا دوباره وارد بازی شوید."
          onClose={() => setExitMessage(false)}
        />
      )}
    </div>
  );
}
