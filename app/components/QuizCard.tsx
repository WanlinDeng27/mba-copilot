'use client';

import { CheckCircle2, FileText, RefreshCw, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import type { QuizQuestion } from '../types';

interface Props {
  questions: QuizQuestion[];
  onNewQuiz: () => void;
  onClose: () => void;
  disabled: boolean;
}

/** A multiple-choice quiz: pick answers, submit, then see the score and the explanations. */
export default function QuizCard({ questions, onNewQuiz, onClose, disabled }: Props) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [submitted, setSubmitted] = useState(false);

  const score = questions.filter((q, i) => picked[i] === q.answer).length;
  const allAnswered = picked.every((p) => p !== null);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <span className="w-1 h-5 bg-columbia-500 rounded"></span>
          Quiz
          {submitted && (
            <span className="text-sm font-bold text-columbia-600 bg-columbia-100 px-2.5 py-0.5 rounded-full">
              {score} / {questions.length}
            </span>
          )}
        </h2>
        <button
          onClick={onClose}
          className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
          title="Close quiz"
        >
          <X className="w-4 h-4 text-slate-600" />
        </button>
      </div>

      {questions.map((q, i) => {
        const right = picked[i] === q.answer;
        return (
          <div key={i} className="space-y-2">
            <p className="font-medium text-slate-800 text-sm">
              {i + 1}. {q.question}
            </p>
            <div className="space-y-1.5">
              {q.options.map((option, j) => {
                const isPicked = picked[i] === j;
                let style = 'border-slate-200 hover:border-columbia-400 hover:bg-columbia-50';
                if (submitted && j === q.answer) style = 'border-green-400 bg-green-50';
                else if (submitted && isPicked) style = 'border-red-400 bg-red-50';
                else if (isPicked) style = 'border-columbia-500 bg-columbia-50';
                return (
                  <label
                    key={j}
                    className={`flex items-start gap-2 px-3 py-2 border rounded-lg text-sm text-slate-700 transition-colors ${style} ${submitted ? '' : 'cursor-pointer'}`}
                  >
                    <input
                      type="radio"
                      name={`quiz-${i}`}
                      checked={isPicked}
                      disabled={submitted}
                      onChange={() => setPicked((prev) => prev.map((p, k) => (k === i ? j : p)))}
                      className="mt-1"
                    />
                    <span>{option}</span>
                  </label>
                );
              })}
            </div>
            {submitted && (
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 space-y-1">
                <p className="flex items-center gap-1.5 font-semibold">
                  {right ? (
                    <CheckCircle2 className="w-4 h-4 text-green-600" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-600" />
                  )}
                  {right ? 'Correct' : `Wrong. Correct answer: ${q.options[q.answer]}`}
                </p>
                <p>{q.explanation}</p>
                <p className="flex items-center gap-1.5 text-slate-700">
                  <FileText className="w-3.5 h-3.5 text-columbia-600 flex-shrink-0" />
                  {q.source}
                </p>
              </div>
            )}
          </div>
        );
      })}

      <div className="flex gap-3">
        {!submitted ? (
          <button
            onClick={() => setSubmitted(true)}
            disabled={!allAnswered}
            className="px-4 py-2 bg-columbia-600 text-white rounded-xl hover:bg-columbia-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          >
            Submit
          </button>
        ) : (
          <button
            onClick={onNewQuiz}
            disabled={disabled}
            className="px-4 py-2 bg-columbia-600 text-white rounded-xl hover:bg-columbia-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            New quiz
          </button>
        )}
      </div>
    </div>
  );
}
