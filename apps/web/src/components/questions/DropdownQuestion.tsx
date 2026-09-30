import React from 'react';
import type { DropdownQuestion as DropdownType } from '@zenith-cert/shared';

interface DropdownProps {
  question: DropdownType;
  value?: Record<string, string>;
  onChange?: (val: Record<string, string>) => void;
  showFeedback?: boolean;
}

export const DropdownQuestion: React.FC<DropdownProps> = ({
  question,
  value = {},
  onChange,
  showFeedback = false,
}) => {
  const handleSelectChange = (slotId: string, optValue: string) => {
    if (showFeedback) return;
    const next = { ...value };
    if (optValue) {
      next[slotId] = optValue;
    } else {
      delete next[slotId];
    }
    onChange?.(next);
  };

  return (
    <div className="flex flex-col gap-4">
      {question.slots.map((slot, idx) => {
        const selectedVal = value[slot.id] || '';
        const correctVal = question.correctAnswers?.[slot.id];
        const isCorrect = selectedVal === correctVal;

        let selectStyle = 'border-border-strong bg-surface text-text-primary';
        if (selectedVal) {
          selectStyle = 'border-text-primary bg-surface-secondary text-text-primary';
        }

        if (showFeedback) {
          if (isCorrect) {
            selectStyle = 'border-correct-text bg-correct-tint text-text-primary';
          } else {
            selectStyle = 'border-incorrect-text bg-incorrect-tint text-text-primary';
          }
        }

        return (
          <div key={slot.id} className="flex flex-col gap-1.5 p-3 border border-border rounded-card bg-surface">
            <label htmlFor={`slot-${slot.id}`} className="font-mono text-xs font-semibold text-text-secondary flex items-center gap-1.5">
              <span className="text-text-tertiary">[{idx + 1}]</span> Lacuna #{idx + 1}
            </label>

            <select
              id={`slot-${slot.id}`}
              disabled={showFeedback}
              value={selectedVal}
              onChange={(e) => handleSelectChange(slot.id, e.target.value)}
              className={`w-full p-2.5 font-sans text-sm border rounded-badge cursor-pointer appearance-none outline-none transition-colors ${selectStyle}`}
            >
              <option value="">-- Selecione uma opção --</option>
              {slot.options.map((optText, oIdx) => (
                <option key={oIdx} value={optText}>
                  {optText}
                </option>
              ))}
            </select>

            {showFeedback && !isCorrect && (
              <div className="font-mono text-xs text-correct-text mt-1">
                <strong>Gabarito:</strong> {correctVal}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
