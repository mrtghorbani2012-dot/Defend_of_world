import React, { useState } from 'react';
import { CheckCircle2, Coins, XCircle } from 'lucide-react';
import { QuestionDef } from '../game/data/types';

interface Props {
  question: QuestionDef;
  onSubmit: (index: number) => { correct: boolean; explanation: string };
  onClose: (wasCorrect: boolean) => void;
}

export const QuestionModal: React.FC<Props> = ({ question, onSubmit, onClose }) => {
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<{ correct: boolean; explanation: string } | null>(null);

  const handleSelect = (idx: number) => {
    if (result?.correct) return;
    setSelected(idx);
    const res = onSubmit(idx);
    setResult(res);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/68 p-4" dir="rtl">
      <div className="rpg-panel w-full max-w-xl p-5">
        <div className="flex items-center justify-between border-b border-[#334654] pb-3">
          <div className="flex items-center gap-2 text-xs text-[#f5c75d]">
            <span className="font-bold">چالش آموزشی: {question.subject}</span>
            <span aria-hidden="true">·</span>
            <span className="flex items-center gap-1 tabular-nums">
              <Coins className="h-3.5 w-3.5" />
              پاداش {question.rewardCoins} سکه
            </span>
          </div>
          {!result?.correct && (
            <button
              onClick={() => onClose(false)}
              className="text-xs text-[#9eb2bd] hover:text-white"
            >
              بستن
            </button>
          )}
        </div>

        <p className="mt-4 text-base font-semibold leading-8 text-[#f4f7f8]">{question.prompt}</p>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {question.options.map((opt, idx) => {
            const isPicked = selected === idx;
            const isCorrectChoice = result?.correct && idx === question.correctIndex;
            const isWrongPick = result && !result.correct && isPicked;

            return (
              <button
                key={idx}
                onClick={() => handleSelect(idx)}
                className={`rpg-button flex items-center justify-between border-2 px-4 py-3 text-right text-sm font-semibold ${
                  isCorrectChoice
                    ? 'border-[#4ade80] bg-[#163628] text-[#dcffe8]'
                    : isWrongPick
                      ? 'border-[#ef6f6c] bg-[#361a1a] text-[#ffdad9]'
                      : 'border-[#465e6e] bg-[#192630] text-[#eaf0f2] hover:border-[#f2c45a] hover:bg-[#233442]'
                }`}
              >
                <span>{opt}</span>
                {isCorrectChoice && <CheckCircle2 className="h-4 w-4 text-[#4ade80]" />}
                {isWrongPick && <XCircle className="h-4 w-4 text-[#ef6f6c]" />}
              </button>
            );
          })}
        </div>

        {result && (
          <div
            className={`mt-5 border p-3.5 ${
              result.correct
                ? 'border-[#3fa87a] bg-[#122620] text-[#ccf5e2]'
                : 'border-[#c96255] bg-[#2a1715] text-[#ffdcd6]'
            }`}
          >
            <div className="text-sm font-bold">
              {result.correct
                ? `آفرین! پاسخ درست است (+${question.rewardCoins} سکه)`
                : 'این پاسخ درست نیست؛ دوباره امتحان کنید!'}
            </div>
            {result.correct && (
              <p className="mt-1.5 text-xs leading-6 text-[#b8e8d1]">{result.explanation}</p>
            )}
            <div className="mt-3 flex justify-end">
              {result.correct ? (
                <button
                  onClick={() => onClose(true)}
                  className="rpg-button border border-[#4ade80] bg-[#1d543c] px-5 py-1.5 text-xs font-bold text-white hover:bg-[#256b4d]"
                >
                  ادامه ماجرا
                </button>
              ) : (
                <button
                  onClick={() => {
                    setSelected(null);
                    setResult(null);
                  }}
                  className="rpg-button border border-[#d98577] bg-[#4a2621] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#5e312b]"
                >
                  تلاش دوباره
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
