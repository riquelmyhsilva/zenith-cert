import React from 'react';
import type {
  Question,
  SingleChoiceQuestion as SingleChoiceType,
  MultipleChoiceQuestion as MultipleChoiceType,
  DropdownQuestion as DropdownType,
  YesNoGridQuestion as YesNoGridType,
  DragDropQuestion as DragDropType,
  UserAnswerValue,
} from '@zenith-cert/shared';

interface QuestionComparisonViewProps {
  question: Question;
  userAnswer?: UserAnswerValue;
}

/**
 * 1. Single Choice Comparison Renderer
 */
const SingleChoiceComparison: React.FC<{
  question: SingleChoiceType;
  userAnswer?: string;
}> = ({ question, userAnswer }) => {
  const correctId = question.correctAnswers?.[0];
  const isAnswered = userAnswer !== undefined && userAnswer !== null && userAnswer !== '';

  return (
    <div className="flex flex-col gap-2.5">
      {!isAnswered && (
        <div className="font-mono text-xs text-text-tertiary px-3 py-1.5 bg-surface-secondary border border-border rounded-badge mb-1">
          Nenhuma opção foi selecionada durante o simulado.
        </div>
      )}

      <div className="flex flex-col gap-2" role="group" aria-label="Comparativo de alternativas">
        {question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isUserSelection = userAnswer === opt.id;
          const isGabarito = opt.id === correctId;

          let cardStyle = 'border-border bg-surface text-text-secondary opacity-75';
          let markerStyle = 'border-border-strong bg-surface-secondary text-text-secondary';
          let badge: React.ReactNode = null;

          if (isUserSelection && isGabarito) {
            // User chose correctly
            cardStyle = 'border-correct-text bg-correct-tint text-text-primary font-medium opacity-100 ring-1 ring-correct-text/30';
            markerStyle = 'bg-correct-text text-white border-correct-text';
            badge = (
              <span className="font-mono text-[11px] font-semibold text-correct-text bg-surface px-2 py-0.5 rounded border border-correct-text ml-auto shrink-0">
                Sua resposta (Correta)
              </span>
            );
          } else if (isUserSelection && !isGabarito) {
            // User chose incorrectly
            cardStyle = 'border-incorrect-text bg-incorrect-tint text-text-primary font-medium opacity-100 ring-1 ring-incorrect-text/30';
            markerStyle = 'bg-incorrect-text text-white border-incorrect-text';
            badge = (
              <span className="font-mono text-[11px] font-semibold text-incorrect-text bg-surface px-2 py-0.5 rounded border border-incorrect-text ml-auto shrink-0">
                Sua resposta (Incorreta)
              </span>
            );
          } else if (!isUserSelection && isGabarito) {
            // Correct gabarito not chosen by user
            cardStyle = 'border-dashed border-correct-text/90 bg-correct-tint/30 text-text-primary font-medium opacity-100';
            markerStyle = 'border-correct-text text-correct-text bg-surface font-bold';
            badge = (
              <span className="font-mono text-[11px] font-semibold text-correct-text bg-surface px-2 py-0.5 rounded border border-correct-text ml-auto shrink-0">
                Gabarito Oficial
              </span>
            );
          }

          return (
            <div
              key={opt.id}
              className={`flex items-start gap-3.5 p-3.5 border rounded-card transition-colors ${cardStyle}`}
            >
              <div
                className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono text-xs font-semibold border rounded-badge ${markerStyle}`}
              >
                {letter}
              </div>

              <div className="font-sans text-sm leading-snug flex-1 pt-0.5">
                {opt.text}
              </div>

              {badge}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 2. Multiple Choice Comparison Renderer
 */
const MultipleChoiceComparison: React.FC<{
  question: MultipleChoiceType;
  userAnswer?: string[];
}> = ({ question, userAnswer = [] }) => {
  const userSet = new Set(Array.isArray(userAnswer) ? userAnswer : []);
  const correctSet = new Set(question.correctAnswers || []);
  const maxSelect = question.correctAnswers?.length || 2;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary px-3 py-1.5 bg-surface-secondary border border-border rounded-badge self-start mb-1">
        Gabarito requer {maxSelect} alternativas ({userSet.size} marcada{userSet.size !== 1 ? 's' : ''})
      </div>

      <div className="flex flex-col gap-2" role="group" aria-label="Comparativo de múltipla escolha">
        {question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isUserSelection = userSet.has(opt.id);
          const isGabarito = correctSet.has(opt.id);

          let cardStyle = 'border-border bg-surface text-text-secondary opacity-75';
          let markerStyle = 'border-border-strong bg-surface-secondary text-text-secondary';
          let badge: React.ReactNode = null;

          if (isUserSelection && isGabarito) {
            cardStyle = 'border-correct-text bg-correct-tint text-text-primary font-medium opacity-100 ring-1 ring-correct-text/30';
            markerStyle = 'bg-correct-text text-white border-correct-text';
            badge = (
              <span className="font-mono text-[11px] font-semibold text-correct-text bg-surface px-2 py-0.5 rounded border border-correct-text ml-auto shrink-0">
                Sua resposta (Correta)
              </span>
            );
          } else if (isUserSelection && !isGabarito) {
            cardStyle = 'border-incorrect-text bg-incorrect-tint text-text-primary font-medium opacity-100 ring-1 ring-incorrect-text/30';
            markerStyle = 'bg-incorrect-text text-white border-incorrect-text';
            badge = (
              <span className="font-mono text-[11px] font-semibold text-incorrect-text bg-surface px-2 py-0.5 rounded border border-incorrect-text ml-auto shrink-0">
                Sua resposta (Incorreta)
              </span>
            );
          } else if (!isUserSelection && isGabarito) {
            cardStyle = 'border-dashed border-correct-text/90 bg-correct-tint/30 text-text-primary font-medium opacity-100';
            markerStyle = 'border-correct-text text-correct-text bg-surface font-bold';
            badge = (
              <span className="font-mono text-[11px] font-semibold text-correct-text bg-surface px-2 py-0.5 rounded border border-correct-text ml-auto shrink-0">
                Gabarito (Não selecionada)
              </span>
            );
          }

          return (
            <div
              key={opt.id}
              className={`flex items-start gap-3.5 p-3.5 border rounded-card transition-colors ${cardStyle}`}
            >
              <div
                className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono text-xs font-semibold border rounded-badge ${markerStyle}`}
              >
                {letter}
              </div>

              <div className="font-sans text-sm leading-snug flex-1 pt-0.5">
                {opt.text}
              </div>

              {badge}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * 3. Dropdown (HOTSPOT Frases) Comparison Renderer
 */
const DropdownComparison: React.FC<{
  question: DropdownType;
  userAnswer?: Record<string, string>;
}> = ({ question, userAnswer = {} }) => {
  const ansMap = typeof userAnswer === 'object' && !Array.isArray(userAnswer) ? userAnswer : {};

  return (
    <div className="flex flex-col gap-3">
      {question.slots.map((slot, idx) => {
        const userChoice = ansMap[slot.id];
        const correctChoice = question.correctAnswers?.[slot.id];
        const isSlotCorrect =
          userChoice &&
          correctChoice &&
          String(userChoice).trim().toLowerCase() === String(correctChoice).trim().toLowerCase();

        return (
          <div
            key={slot.id}
            className={`p-3.5 border rounded-card flex flex-col gap-2.5 ${
              isSlotCorrect
                ? 'border-correct-text/40 bg-correct-tint/20'
                : 'border-incorrect-text/40 bg-incorrect-tint/20'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <span className="text-text-tertiary">[{idx + 1}]</span> Lacuna #{idx + 1}
              </span>

              <span
                className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${
                  isSlotCorrect
                    ? 'text-correct-text bg-surface border-correct-text'
                    : 'text-incorrect-text bg-surface border-incorrect-text'
                }`}
              >
                <span>{isSlotCorrect ? 'Correto' : 'Incorreto'}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 bg-surface border border-border rounded flex flex-col gap-1">
                <span className="font-mono text-[10px] text-text-tertiary uppercase tracking-wider">
                  Sua Seleção:
                </span>
                <span className={`font-sans text-sm ${userChoice ? 'text-text-primary font-medium' : 'text-text-tertiary italic'}`}>
                  {userChoice || '(Não preenchido)'}
                </span>
              </div>

              <div className="p-2.5 bg-surface border border-correct-text/40 rounded flex flex-col gap-1">
                <span className="font-mono text-[10px] text-correct-text uppercase tracking-wider font-semibold">
                  Gabarito Correto:
                </span>
                <span className="font-sans text-sm font-semibold text-text-primary">
                  {correctChoice || '(Não especificado)'}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * 4. Yes/No Grid Matrix Comparison Renderer
 */
const YesNoGridComparison: React.FC<{
  question: YesNoGridType;
  userAnswer?: Record<string, 'Yes' | 'No'>;
}> = ({ question, userAnswer = {} }) => {
  const ansMap = typeof userAnswer === 'object' && !Array.isArray(userAnswer) ? userAnswer : {};

  return (
    <div className="border border-border rounded-card overflow-hidden">
      {/* Table Header */}
      <div className="grid grid-cols-[1fr_110px_110px_80px] items-center bg-surface-secondary border-b border-border px-3.5 py-2.5 gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
        <span>Afirmação</span>
        <span className="text-center">Sua Resposta</span>
        <span className="text-center">Gabarito</span>
        <span className="text-center">Resultado</span>
      </div>

      {/* Rows */}
      {question.statements.map((stmt, idx) => {
        const userChoice = ansMap[stmt.id];
        const correctChoice = question.correctAnswers?.[stmt.id];
        const isRowCorrect =
          userChoice &&
          correctChoice &&
          String(userChoice).trim().toLowerCase() === String(correctChoice).trim().toLowerCase();
        const isEven = idx % 2 === 0;

        return (
          <div
            key={stmt.id}
            className={`grid grid-cols-[1fr_110px_110px_80px] items-center px-3.5 py-3 border-b border-border last:border-b-0 gap-2 ${
              isEven ? 'bg-surface' : 'bg-surface-secondary/50'
            }`}
          >
            <div className="font-sans text-xs sm:text-sm text-text-primary leading-relaxed pr-2">
              {stmt.text}
            </div>

            {/* User Choice */}
            <div className="flex justify-center">
              <span
                className={`font-mono text-xs font-semibold px-2.5 py-1 rounded border tabular-nums ${
                  userChoice
                    ? userChoice === correctChoice
                      ? 'bg-correct-tint text-correct-text border-correct-text'
                      : 'bg-incorrect-tint text-incorrect-text border-incorrect-text'
                    : 'bg-surface text-text-tertiary border-border italic text-[11px]'
                }`}
              >
                {userChoice ? (userChoice === 'Yes' ? 'SIM' : 'NÃO') : 'Em branco'}
              </span>
            </div>

            {/* Correct Choice */}
            <div className="flex justify-center">
              <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-surface border border-correct-text/60 text-correct-text tabular-nums">
                {correctChoice === 'Yes' ? 'SIM' : correctChoice === 'No' ? 'NÃO' : '-'}
              </span>
            </div>

            {/* Status */}
            <div className="flex justify-center">
              <span
                className={`font-mono text-xs font-semibold px-1.5 py-0.5 rounded ${
                  isRowCorrect ? 'text-correct-text' : 'text-incorrect-text'
                }`}
              >
                {isRowCorrect ? 'Correto' : 'Incorreto'}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * 5. Drag and Drop Comparison Renderer
 */
const DragDropComparison: React.FC<{
  question: DragDropType;
  userAnswer?: Record<string, string>;
}> = ({ question, userAnswer = {} }) => {
  const ansMap = typeof userAnswer === 'object' && !Array.isArray(userAnswer) ? userAnswer : {};

  return (
    <div className="flex flex-col gap-4">
      {/* Target Slots Comparison Grid */}
      <div className="flex flex-col gap-3">
        <div className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary pb-1 border-b border-border">
          Mapeamento dos Slots (Resposta vs. Gabarito)
        </div>

        <div className="flex flex-col gap-3">
          {question.targets.map((target, idx) => {
            const assignedItemId = ansMap[target.id];
            const assignedItem = question.items.find((i) => i.id === assignedItemId);
            const expectedItemId = question.correctMapping?.[target.id];
            const expectedItem = question.items.find((i) => i.id === expectedItemId);
            const isSlotCorrect =
              assignedItemId &&
              expectedItemId &&
              String(assignedItemId).trim().toLowerCase() === String(expectedItemId).trim().toLowerCase();

            return (
              <div
                key={target.id}
                className={`p-3.5 border rounded-card flex flex-col gap-2.5 ${
                  isSlotCorrect
                    ? 'border-correct-text/40 bg-correct-tint/20'
                    : 'border-incorrect-text/40 bg-incorrect-tint/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-sans text-xs font-semibold text-text-primary">
                    <span className="font-mono text-text-tertiary">[{idx + 1}]</span> {target.label}
                  </span>

                  <span
                    className={`font-mono text-[11px] font-semibold px-2 py-0.5 rounded border flex items-center gap-1 ${
                      isSlotCorrect
                        ? 'text-correct-text bg-surface border-correct-text'
                        : 'text-incorrect-text bg-surface border-incorrect-text'
                    }`}
                  >
                    <span>{isSlotCorrect ? 'Correto' : 'Incorreto'}</span>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {/* User item */}
                  <div className="p-2.5 bg-surface border border-border rounded flex flex-col gap-1">
                    <span className="font-mono text-[10px] text-text-tertiary uppercase tracking-wider">
                      Item Alocado por Você:
                    </span>
                    <span className={`font-sans text-sm ${assignedItem ? 'text-text-primary font-medium' : 'text-text-tertiary italic'}`}>
                      {assignedItem?.text || '(Nenhum item alocado)'}
                    </span>
                  </div>

                  {/* Expected item */}
                  <div className="p-2.5 bg-surface border border-correct-text/40 rounded flex flex-col gap-1">
                    <span className="font-mono text-[10px] text-correct-text uppercase tracking-wider font-semibold">
                      Gabarito Correto:
                    </span>
                    <span className="font-sans text-sm font-semibold text-text-primary">
                      {expectedItem?.text || '(Não especificado)'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Available Items Reference Pool (Read-only) */}
      <div className="p-3.5 bg-surface-secondary border border-border rounded-card">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-text-tertiary block mb-2">
          Opções Disponíveis no Repositório:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {question.items.map((item) => (
            <span
              key={item.id}
              className="font-sans text-xs px-2.5 py-1 bg-surface border border-border rounded-card text-text-secondary"
            >
              {item.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * Main Question Comparison Dispatcher Component
 */
export const QuestionComparisonView: React.FC<QuestionComparisonViewProps> = ({
  question,
  userAnswer,
}) => {
  switch (question.questionType) {
    case 'single_choice':
      return <SingleChoiceComparison question={question} userAnswer={userAnswer as string} />;
    case 'multiple_choice':
      return <MultipleChoiceComparison question={question} userAnswer={userAnswer as string[]} />;
    case 'dropdown':
      return (
        <DropdownComparison
          question={question}
          userAnswer={userAnswer as Record<string, string>}
        />
      );
    case 'yes_no_grid':
      return (
        <YesNoGridComparison
          question={question}
          userAnswer={userAnswer as Record<string, 'Yes' | 'No'>}
        />
      );
    case 'drag_and_drop':
      return (
        <DragDropComparison
          question={question}
          userAnswer={userAnswer as Record<string, string>}
        />
      );
    default:
      return null;
  }
};
