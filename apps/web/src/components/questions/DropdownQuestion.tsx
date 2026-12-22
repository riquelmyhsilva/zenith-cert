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
    <div className="flex flex-col gap-3.5">
      {question.slots.map((slot, idx) => {
        const selectedVal = value[slot.id] || '';
        const correctVal = question.correctAnswers?.[slot.id];
        const isCorrect = selectedVal === correctVal;

        let selectStyle = 'border-outline-strong bg-surface text-text-primary';
        if (selectedVal) {
          selectStyle = 'border-primary bg-primary-container text-text-primary';
        }

        if (showFeedback) {
          if (isCorrect) {
            selectStyle = 'border-success bg-success-container text-text-primary';
          } else {
            selectStyle = 'border-error bg-error-container text-text-primary';
          }
        }

        return (
          <div key={slot.id} className="flex flex-col gap-1.5 p-3.5 border border-outline rounded-card bg-surface">
            <label htmlFor={`slot-${slot.id}`} className="font-sans text-xs font-medium text-text-secondary flex items-center gap-1.5 tabular-nums">
              <span className="font-mono text-text-secondary">[{idx + 1}]</span> Lacuna #{idx + 1}
            </label>

            <select
              id={`slot-${slot.id}`}
              disabled={showFeedback}
              value={selectedVal}
              onChange={(e) => handleSelectChange(slot.id, e.target.value)}
              className={`w-full px-3 py-2.5 font-sans text-sm border rounded-badge cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text ${selectStyle}`}
            >
              <option value="">-- Selecione uma opção --</option>
              {slot.options.map((optText, oIdx) => (
                <option key={oIdx} value={optText}>
                  {optText}
                </option>
              ))}
            </select>

            {showFeedback && !isCorrect && (
              <div className="font-sans text-xs text-success mt-1">
                <strong>Gabarito:</strong> <span className="text-text-primary">{correctVal}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
