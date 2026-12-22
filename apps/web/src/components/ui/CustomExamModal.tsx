import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from './Dialog';
import {
  type ExamDefinition,
  type Question,
  getExamDefinition,
  computeExamTopicCounts,
} from '@zenith-cert/shared';

export interface CustomExamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (config: {
    topic: string;
    count: number;
    mode: 'official' | 'study';
    certification: string;
    onlyValidated?: boolean;
    avoidRepeats?: boolean;
  }) => void;
  exam?: ExamDefinition | null;
  questions?: Question[];
}

export const CustomExamModal: React.FC<CustomExamModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  exam,
  questions = [],
}) => {
  const currentExam = exam || getExamDefinition('DP-900')!;
  const defaultCount = currentExam.officialConfig?.questionCount || 40;

  const [topic, setTopic] = useState('all');
  const [count, setCount] = useState(String(defaultCount));
  const [mode, setMode] = useState<'official' | 'study'>('official');
  const [onlyValidated, setOnlyValidated] = useState(false);
  const [avoidRepeats, setAvoidRepeats] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setTopic('all');
      setCount(String(currentExam.officialConfig?.questionCount || 40));
      setMode('official');
      setOnlyValidated(false);
      setAvoidRepeats(true);
    }
  }, [isOpen, currentExam]);

  const { byTopic } = computeExamTopicCounts(questions, currentExam);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      certification: currentExam.id,
      topic,
      count: count === 'all' ? 9999 : parseInt(count, 10),
      mode,
      onlyValidated,
      ...(avoidRepeats === false ? { avoidRepeats: false } : {}),
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Personalizar simulado {currentExam.badge || currentExam.id}</DialogTitle>
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Fechar modal"
              className="text-text-secondary hover:text-text-primary text-xl leading-none px-1 cursor-pointer outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text rounded-badge"
            >
              ×
            </button>
          </DialogClose>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="custom-topic" className="font-sans text-xs font-medium text-text-secondary">
              Filtrar por domínio
            </label>
            <select
              id="custom-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full px-3 py-2.5 font-sans text-sm bg-surface border border-outline-strong rounded-card text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              <option value="all">Todos os domínios (equilibrado)</option>
              {currentExam.topics.map((t) => {
                const topicCount = byTopic[t.id] ?? 0;
                return (
                  <option key={t.id} value={t.id}>
                    {t.label} {topicCount > 0 ? `(${topicCount} questões)` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="custom-count" className="font-sans text-xs font-medium text-text-secondary">
              Quantidade de questões
            </label>
            <select
              id="custom-count"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-full px-3 py-2.5 font-sans text-sm bg-surface border border-outline-strong rounded-card text-text-primary cursor-pointer tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              <option value="15">15 questões (rápido)</option>
              <option value="30">30 questões (médio)</option>
              <option value={String(defaultCount)}>
                {defaultCount} questões (padrão oficial)
              </option>
              <option value="60">60 questões (avançado)</option>
              <option value="all">Todas as questões do domínio</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="custom-mode" className="font-sans text-xs font-medium text-text-secondary">
              Modo de resolução
            </label>
            <select
              id="custom-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'official' | 'study')}
              className="w-full px-3 py-2.5 font-sans text-sm bg-surface border border-outline-strong rounded-card text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
            >
              <option value="official">Modo real (cronometrado com gabarito no final)</option>
              <option value="study">Modo treino (feedback e explicação imediata)</option>
            </select>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <label
              htmlFor="custom-modal-only-validated"
              className="flex items-start gap-2.5 p-3 bg-surface border border-outline-strong rounded-card cursor-pointer select-none hover:bg-surface-subtle transition-colors"
            >
              <input
                type="checkbox"
                id="custom-modal-only-validated"
                data-testid="custom-modal-only-validated"
                checked={onlyValidated}
                onChange={(e) => setOnlyValidated(e.target.checked)}
                className="mt-0.5 rounded border-outline-strong accent-[var(--primary)] outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="font-sans text-xs font-semibold text-text-primary leading-tight">
                  Apenas questões validadas ou não marcadas para revisão
                </span>
                <span className="font-sans text-[11px] text-text-secondary mt-0.5">
                  Exclui questões marcadas para revisão técnica
                </span>
              </div>
            </label>

            <label
              htmlFor="custom-modal-avoid-repeats"
              className="flex items-start gap-2.5 p-3 bg-surface border border-outline-strong rounded-card cursor-pointer select-none hover:bg-surface-subtle transition-colors"
            >
              <input
                type="checkbox"
                id="custom-modal-avoid-repeats"
                data-testid="custom-modal-avoid-repeats"
                checked={avoidRepeats}
                onChange={(e) => setAvoidRepeats(e.target.checked)}
                className="mt-0.5 rounded border-outline-strong accent-[var(--primary)] outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="font-sans text-xs font-semibold text-text-primary leading-tight">
                  Priorizar questões inéditas (evitar repetições)
                </span>
                <span className="font-sans text-[11px] text-text-secondary mt-0.5">
                  Evita questões já respondidas proporcionalmente aos domínios
                </span>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 mt-1 border-t border-outline">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-sans text-xs font-medium bg-surface border border-outline-strong rounded-card text-text-primary hover:bg-surface-subtle transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 font-sans text-xs font-semibold bg-primary text-on-primary rounded-card hover:bg-primary-hover transition-colors cursor-pointer"
            >
              Iniciar simulado
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
