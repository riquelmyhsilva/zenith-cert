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
        className="md:hidden flex items-center justify-between w-full p-3 mb-4 bg-surface-secondary border border-border rounded-card font-sans text-xs font-medium text-text-secondary"
      >
        <span>{isMobileOpen ? 'Ocultar cenário da questão' : 'Ver cenário da questão'}</span>
        <span className="font-mono text-xs">{isMobileOpen ? '▲' : '▼'}</span>
      </button>

      {/* Panel Container */}
      <aside
        className={`${
          isMobileOpen ? 'block' : 'hidden'
        } md:block w-full md:w-[35%] md:max-w-[380px] bg-surface-secondary border-l-2 border-border-strong rounded-r-card p-5 overflow-y-auto max-h-[260px] md:max-h-[calc(100vh-220px)]`}
      >
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
          <span className="font-mono text-xs font-semibold tracking-wider text-text-secondary">
            CENÁRIO DO EXAME
          </span>
          <span className="font-mono text-xs text-text-tertiary">{stepInfo}</span>
        </div>

        <div className="font-sans text-sm leading-relaxed text-text-primary whitespace-pre-line">
          {scenarioText}
        </div>
      </aside>
    </>
  );
};
