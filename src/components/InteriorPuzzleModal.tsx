import { useState } from 'react';
import { KeyRound, ListOrdered, Lightbulb, CheckCircle2, X } from 'lucide-react';
import { InteriorPuzzleDef } from '../game/data/types';

interface InteriorPuzzleModalProps {
  puzzle: InteriorPuzzleDef;
  onSolve: (puzzleId: string, answer: string | string[]) => { correct: boolean; message: string };
  onClose: () => void;
}

export function InteriorPuzzleModal({ puzzle, onSolve, onClose }: InteriorPuzzleModalProps) {
  const [code, setCode] = useState('');
  const [order, setOrder] = useState<string[]>(
    puzzle.type === 'timeline' ? puzzle.events.map((e) => e.id) : [],
  );
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);

  const handleDigit = (d: string) => {
    if (feedback?.correct || code.length >= 6) return;
    setCode((prev) => prev + d);
  };

  const handleSubmit = () => {
    if (feedback?.correct) {
      onClose();
      return;
    }
    const res =
      puzzle.type === 'keypad'
        ? onSolve(puzzle.id, code)
        : onSolve(puzzle.id, order);
    setFeedback(res);
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    if (feedback?.correct) return;
    const next = [...order];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    setOrder(next);
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-amber-500/40 bg-[#141a21] p-5 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            {puzzle.type === 'keypad' ? (
              <KeyRound className="h-5 w-5 text-amber-400" />
            ) : (
              <ListOrdered className="h-5 w-5 text-sky-400" />
            )}
            <h2 className="text-base font-bold text-amber-100">{puzzle.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="بستن"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed text-slate-300">{puzzle.prompt}</p>

        {puzzle.type === 'keypad' ? (
          <div className="mb-4">
            <div
              dir="ltr"
              className="mb-3 flex h-12 items-center justify-center rounded-xl border border-white/15 bg-black/50 font-mono text-2xl font-bold tracking-[0.35em] text-amber-300 tabular-nums"
            >
              {code || '---'}
            </div>
            <div className="grid grid-cols-3 gap-2" dir="ltr">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '←'].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    if (k === 'C') setCode('');
                    else if (k === '←') setCode((p) => p.slice(0, -1));
                    else handleDigit(k);
                  }}
                  className="rounded-xl border border-white/10 bg-white/5 py-2.5 text-base font-bold text-slate-100 transition hover:bg-amber-500/20 hover:text-amber-200 active:scale-95 tabular-nums"
                >
                  {k}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mb-4 space-y-2">
            {order.map((evId, idx) => {
              const ev = puzzle.events.find((e) => e.id === evId);
              if (!ev) return null;
              return (
                <div
                  key={evId}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/12 bg-white/5 p-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sky-500/20 text-xs font-bold text-sky-300 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="text-xs leading-snug text-slate-100">{ev.label}</span>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, -1)}
                      className="rounded bg-white/10 px-2 py-0.5 text-[10px] hover:bg-sky-500/30 disabled:opacity-30"
                    >
                      بالا
                    </button>
                    <button
                      type="button"
                      disabled={idx === order.length - 1}
                      onClick={() => moveItem(idx, 1)}
                      className="rounded bg-white/10 px-2 py-0.5 text-[10px] hover:bg-sky-500/30 disabled:opacity-30"
                    >
                      پایین
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowHint((h) => !h)}
          className="mb-3 flex items-center gap-1.5 text-xs font-medium text-amber-300 hover:text-amber-200"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          <span>{showHint ? 'مخفی کردن راهنما' : 'نمایش راهنمای معما'}</span>
        </button>

        {showHint && (
          <div className="mb-3 rounded-xl border border-amber-500/30 bg-amber-950/35 p-3 text-xs leading-relaxed text-amber-100">
            {puzzle.hint}
          </div>
        )}

        {feedback && (
          <div
            className={`mb-3 flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
              feedback.correct
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-100'
                : 'border-rose-500/40 bg-rose-950/40 text-rose-100'
            }`}
          >
            {feedback.correct && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />}
            <span>{feedback.message}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-white/10"
          >
            بستن
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            {feedback?.correct ? 'ادامه کاوش' : 'بررسی پاسخ'}
          </button>
        </div>
      </div>
    </div>
  );
}
