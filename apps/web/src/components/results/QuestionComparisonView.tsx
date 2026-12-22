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

const SingleChoiceComparison: React.FC<{
  question: SingleChoiceType;
  userAnswer?: string;
}> = ({ question, userAnswer }) => {
  const correctId = question.correctAnswers?.[0];
  const isAnswered = userAnswer !== undefined && userAnswer !== null && userAnswer !== '';

  return (
    <div className="flex flex-col gap-2.5">
      {!isAnswered && (
        <div className="font-sans text-xs text-text-secondary px-3 py-2 bg-surface-subtle border border-outline rounded-badge">
          Nenhuma opção foi selecionada durante o simulado.
        </div>
      )}

      <div className="flex flex-col gap-2" role="group" aria-label="Comparativo de alternativas">
        {question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isUserSelection = userAnswer === opt.id;
          const isGabarito = opt.id === correctId;

          let cardStyle = 'border-outline bg-surface';
          let markerStyle = 'border-outline-strong bg-surface text-text-primary';
          let badge: React.ReactNode = null;

          if (isUserSelection && isGabarito) {
            cardStyle = 'border-success bg-success-container';
            markerStyle = 'bg-success text-on-success border-success';
            badge = (
              <span className="font-sans text-[11px] font-semibold text-success-on-container bg-surface px-2 py-0.5 rounded-badge border border-success ml-auto shrink-0">
                Sua resposta · Correta
              </span>
            );
          } else if (isUserSelection && !isGabarito) {
            cardStyle = 'border-error bg-error-container';
            markerStyle = 'bg-error text-on-error border-error';
            badge = (
              <span className="font-sans text-[11px] font-semibold text-error-on-container bg-surface px-2 py-0.5 rounded-badge border border-error ml-auto shrink-0">
                Sua resposta · Incorreta
              </span>
            );
          } else if (!isUserSelection && isGabarito) {
            cardStyle = 'border-dashed border-success bg-success-container/60';
            markerStyle = 'border-success text-success bg-surface font-semibold';
            badge = (
              <span className="font-sans text-[11px] font-semibold text-success-on-container bg-surface px-2 py-0.5 rounded-badge border border-success ml-auto shrink-0">
                Gabarito oficial
              </span>
            );
          }

          return (
            <div
              key={opt.id}
              className={`flex flex-wrap sm:flex-nowrap items-start gap-3 p-3.5 border rounded-card ${cardStyle}`}
            >
              <div
                className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono text-xs font-semibold border rounded-badge ${markerStyle}`}
              >
                {letter}
              </div>

              <div className="font-sans text-sm leading-snug text-text-primary flex-1 pt-0.5">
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

const MultipleChoiceComparison: React.FC<{
  question: MultipleChoiceType;
  userAnswer?: string[];
}> = ({ question, userAnswer = [] }) => {
  const userSet = new Set(Array.isArray(userAnswer) ? userAnswer : []);
  const correctSet = new Set(question.correctAnswers || []);
  const maxSelect = question.correctAnswers?.length || 2;
  const markedLabel = userSet.size === 1 ? 'marcada' : 'marcadas';

  return (
    <div className="flex flex-col gap-2.5">
      <div className="font-sans text-xs font-medium text-text-secondary px-3 py-1.5 bg-surface-subtle border border-outline rounded-badge self-start tabular-nums">
        Gabarito requer {maxSelect} alternativas ({userSet.size} {markedLabel})
      </div>

      <div className="flex flex-col gap-2" role="group" aria-label="Comparativo de múltipla escolha">
        {question.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isUserSelection = userSet.has(opt.id);
          const isGabarito = correctSet.has(opt.id);

          let cardStyle = 'border-outline bg-surface';
          let markerStyle = 'border-outline-strong bg-surface text-text-primary';
          let badge: React.ReactNode = null;

          if (isUserSelection && isGabarito) {
            cardStyle = 'border-success bg-success-container';
            markerStyle = 'bg-success text-on-success border-success';
            badge = (
              <span className="font-sans text-[11px] font-semibold text-success-on-container bg-surface px-2 py-0.5 rounded-badge border border-success ml-auto shrink-0">
                Sua resposta · Correta
              </span>
            );
          } else if (isUserSelection && !isGabarito) {
            cardStyle = 'border-error bg-error-container';
            markerStyle = 'bg-error text-on-error border-error';
            badge = (
              <span className="font-sans text-[11px] font-semibold text-error-on-container bg-surface px-2 py-0.5 rounded-badge border border-error ml-auto shrink-0">
                Sua resposta · Incorreta
              </span>
            );
          } else if (!isUserSelection && isGabarito) {
            cardStyle = 'border-dashed border-success bg-success-container/60';
            markerStyle = 'border-success text-success bg-surface font-semibold';
            badge = (
              <span className="font-sans text-[11px] font-semibold text-success-on-container bg-surface px-2 py-0.5 rounded-badge border border-success ml-auto shrink-0">
                Gabarito · Não selecionada
              </span>
            );
          }

          return (
            <div
              key={opt.id}
              className={`flex flex-wrap sm:flex-nowrap items-start gap-3 p-3.5 border rounded-card ${cardStyle}`}
            >
              <div
                className={`w-6 h-6 shrink-0 flex items-center justify-center font-mono text-xs font-semibold border rounded-badge ${markerStyle}`}
              >
                {letter}
              </div>

              <div className="font-sans text-sm leading-snug text-text-primary flex-1 pt-0.5">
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
                ? 'border-success bg-success-container/50'
                : 'border-error bg-error-container/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans text-xs font-semibold text-text-primary tabular-nums">
                Lacuna #{idx + 1}
              </span>

              <span
                className={`font-sans text-[11px] font-semibold px-2 py-0.5 rounded-badge border ${
                  isSlotCorrect
                    ? 'text-success-on-container bg-surface border-success'
                    : 'text-error-on-container bg-surface border-error'
                }`}
              >
                {isSlotCorrect ? 'Correto' : 'Incorreto'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 bg-surface border border-outline rounded-badge flex flex-col gap-1">
                <span className="font-sans text-[11px] text-text-secondary">
                  Sua seleção
                </span>
                <span className={`font-sans text-sm text-text-primary ${userChoice ? 'font-medium' : 'italic text-text-secondary'}`}>
                  {userChoice || 'Não preenchido'}
                </span>
              </div>

              <div className="p-2.5 bg-surface border border-success rounded-badge flex flex-col gap-1">
                <span className="font-sans text-[11px] text-success font-medium">
                  Gabarito correto
                </span>
                <span className="font-sans text-sm font-semibold text-text-primary">
                  {correctChoice || 'Não especificado'}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const YesNoGridComparison: React.FC<{
  question: YesNoGridType;
  userAnswer?: Record<string, 'Yes' | 'No'>;
}> = ({ question, userAnswer = {} }) => {
  const ansMap = typeof userAnswer === 'object' && !Array.isArray(userAnswer) ? userAnswer : {};

  return (
    <div className="border border-outline rounded-card overflow-x-auto bg-surface">
      <div className="min-w-[520px]">
        <div className="grid grid-cols-[1fr_110px_100px_84px] items-center bg-surface-subtle border-b border-outline px-4 py-2.5 gap-2 font-sans text-xs font-semibold text-text-secondary">
          <span>Afirmação</span>
          <span className="text-center">Sua resposta</span>
          <span className="text-center">Gabarito</span>
          <span className="text-center">Status</span>
        </div>

        {question.statements.map((stmt) => {
          const userChoice = ansMap[stmt.id];
          const correctChoice = question.correctAnswers?.[stmt.id];
          const isRowCorrect =
            userChoice &&
            correctChoice &&
            String(userChoice).trim().toLowerCase() === String(correctChoice).trim().toLowerCase();

          return (
            <div
              key={stmt.id}
              className="grid grid-cols-[1fr_110px_100px_84px] items-center px-4 py-3 border-b border-outline last:border-b-0 gap-2 bg-surface"
            >
              <div className="font-sans text-sm text-text-primary leading-relaxed pr-2">
                {stmt.text}
              </div>

              <div className="flex justify-center">
                <span
                  className={`font-sans text-xs font-semibold px-2.5 py-1 rounded-badge border ${
                    userChoice
                      ? isRowCorrect
                        ? 'bg-success-container text-success-on-container border-success'
                        : 'bg-error-container text-error-on-container border-error'
                      : 'bg-surface text-text-secondary border-outline italic'
                  }`}
                >
                  {userChoice ? (userChoice === 'Yes' ? 'Sim' : 'Não') : 'Em branco'}
                </span>
              </div>

              <div className="flex justify-center">
                <span className="font-sans text-xs font-semibold px-2.5 py-1 rounded-badge bg-surface border border-success text-success">
                  {correctChoice === 'Yes' ? 'Sim' : correctChoice === 'No' ? 'Não' : '-'}
                </span>
              </div>

              <div className="flex justify-center">
                <span
                  className={`font-sans text-xs font-semibold ${
                    isRowCorrect ? 'text-success' : 'text-error'
                  }`}
                >
                  {isRowCorrect ? 'Correto' : 'Incorreto'}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const DragDropComparison: React.FC<{
  question: DragDropType;
  userAnswer?: Record<string, string>;
}> = ({ question, userAnswer = {} }) => {
  const ansMap = typeof userAnswer === 'object' && !Array.isArray(userAnswer) ? userAnswer : {};

  return (
    <div className="flex flex-col gap-4">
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
                  ? 'border-success bg-success-container/50'
                  : 'border-error bg-error-container/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-sans text-xs font-semibold text-text-primary tabular-nums">
                  <span className="font-mono text-text-secondary">[{idx + 1}]</span> {target.label}
                </span>

                <span
                  className={`font-sans text-[11px] font-semibold px-2 py-0.5 rounded-badge border ${
                    isSlotCorrect
                      ? 'text-success-on-container bg-surface border-success'
                      : 'text-error-on-container bg-surface border-error'
                  }`}
                >
                  {isSlotCorrect ? 'Correto' : 'Incorreto'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 bg-surface border border-outline rounded-badge flex flex-col gap-1">
                  <span className="font-sans text-[11px] text-text-secondary">
                    Sua alocação
                  </span>
                  <span className={`font-sans text-sm text-text-primary ${assignedItem ? 'font-medium' : 'italic text-text-secondary'}`}>
                    {assignedItem?.text || 'Nenhum item alocado'}
                  </span>
                </div>

                <div className="p-2.5 bg-surface border border-success rounded-badge flex flex-col gap-1">
                  <span className="font-sans text-[11px] text-success font-medium">
                    Gabarito correto
                  </span>
                  <span className="font-sans text-sm font-semibold text-text-primary">
                    {expectedItem?.text || 'Não especificado'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-3.5 bg-surface-subtle border border-outline rounded-card">
        <span className="font-sans text-xs font-medium text-text-secondary block mb-2">
          Opções disponíveis no repositório
        </span>
        <div className="flex flex-wrap gap-1.5">
          {question.items.map((item) => (
            <span
              key={item.id}
              className="font-sans text-xs px-2.5 py-1 bg-surface border border-outline rounded-badge text-text-primary"
            >
              {item.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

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
