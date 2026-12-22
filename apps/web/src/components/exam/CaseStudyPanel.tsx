import React, { useState } from 'react';

interface CaseStudyPanelProps {
  scenarioText?: string;
  stepInfo?: string;
}

export const CaseStudyPanel: React.FC<CaseStudyPanelProps> = ({
  scenarioText,
  stepInfo = 'Pergunta 1 de 1',
}) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  if (!scenarioText) return null;

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        type="button"
        onClick={() => setIsMobileOpen((prev) => !prev)}
        className="md:hidden flex items-center justify-between w-full px-4 py-3 mb-4 bg-surface border border-outline-strong rounded-card font-sans text-xs font-medium text-text-primary cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-text"
      >
        <span>{isMobileOpen ? 'Ocultar cenário da questão' : 'Ver cenário da questão'}</span>
        <span className="font-mono text-xs text-text-secondary">{isMobileOpen ? '▲' : '▼'}</span>
      </button>

      {/* Panel Container */}
      <aside
        className={`${
          isMobileOpen ? 'block' : 'hidden'
        } md:block w-full md:w-[35%] md:max-w-[380px] bg-surface border border-outline rounded-card p-5 overflow-y-auto max-h-[260px] md:max-h-[calc(100vh-190px)] shrink-0`}
      >
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-outline gap-2">
          <span className="font-display text-sm font-semibold text-text-primary">
            Cenário do exame
          </span>
          <span className="font-sans text-xs text-text-secondary tabular-nums">{stepInfo}</span>
        </div>

        <div className="font-sans text-sm leading-relaxed text-text-primary whitespace-pre-line">
          {scenarioText}
        </div>
      </aside>
    </>
  );
};
