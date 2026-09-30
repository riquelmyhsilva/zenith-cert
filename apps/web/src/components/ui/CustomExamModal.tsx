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
          <DialogTitle>Personalizar Simulado {currentExam.badge || currentExam.id}</DialogTitle>
          <DialogClose asChild>
            <button className="text-text-secondary hover:text-text-primary text-xl leading-none">×</button>
          </DialogClose>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="custom-topic" className="font-sans text-xs font-semibold text-text-secondary">
              Filtrar por Domínio
            </label>
            <select
              id="custom-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full p-2.5 font-sans text-sm bg-surface border border-border rounded-card cursor-pointer outline-none"
            >
              <option value="all">Todos os Domínios (Equilibrado)</option>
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
            <label htmlFor="custom-count" className="font-sans text-xs font-semibold text-text-secondary">
              Quantidade de Questões
            </label>
            <select
              id="custom-count"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-full p-2.5 font-sans text-sm bg-surface border border-border rounded-card cursor-pointer outline-none"
            >
              <option value="15">15 Questões (Rápido)</option>
              <option value="30">30 Questões (Médio)</option>
              <option value={String(defaultCount)}>
                {defaultCount} Questões (Padrão Oficial)
              </option>
              <option value="60">60 Questões (Avançado)</option>
              <option value="all">Todas as Questões do Domínio</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="custom-mode" className="font-sans text-xs font-semibold text-text-secondary">
              Modo de Resolução
            </label>
            <select
              id="custom-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'official' | 'study')}
              className="w-full p-2.5 font-sans text-sm bg-surface border border-border rounded-card cursor-pointer outline-none"
            >
              <option value="official">Modo Simulado (Cronometrado com Gabarito no Final)</option>
              <option value="study">Modo Prática (Feedback e Explicação Imediata)</option>
            </select>
          </div>

          <div className="pt-1">
            <label
              htmlFor="custom-modal-only-validated"
              className="flex items-start gap-2.5 p-2.5 bg-surface border border-border rounded-card cursor-pointer select-none hover:border-border-strong transition-colors"
            >
              <input
                type="checkbox"
                id="custom-modal-only-validated"
                data-testid="custom-modal-only-validated"
                checked={onlyValidated}
                onChange={(e) => setOnlyValidated(e.target.checked)}
                className="mt-0.5 rounded border-border text-text-primary focus:ring-text-primary/20 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="font-sans text-xs font-semibold text-text-primary leading-tight">
                  Apenas questões validadas ou não marcadas para revisão
                </span>
                <span className="font-sans text-[11px] text-text-secondary mt-0.5">
                  Exclui todas as questões marcadas para revisão (needsReview)
                </span>
              </div>
            </label>
          </div>

          <div className="pt-1">
            <label
              htmlFor="custom-modal-avoid-repeats"
              className="flex items-start gap-2.5 p-2.5 bg-surface border border-border rounded-card cursor-pointer select-none hover:border-border-strong transition-colors"
            >
              <input
                type="checkbox"
                id="custom-modal-avoid-repeats"
                data-testid="custom-modal-avoid-repeats"
                checked={avoidRepeats}
                onChange={(e) => setAvoidRepeats(e.target.checked)}
                className="mt-0.5 rounded border-border text-text-primary focus:ring-text-primary/20 cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="font-sans text-xs font-semibold text-text-primary leading-tight">
                  Priorizar questões inéditas (evitar repetições)
                </span>
                <span className="font-sans text-[11px] text-text-secondary mt-0.5">
                  Evita questões já respondidas proporcionalmente aos domínios do exame
                </span>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium border border-border rounded-card text-text-primary hover:bg-surface-secondary cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-text-primary text-bg rounded-card hover:opacity-90 cursor-pointer"
            >
              Iniciar Simulado
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
