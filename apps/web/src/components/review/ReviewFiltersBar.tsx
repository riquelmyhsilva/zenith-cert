import React from 'react';

interface ReviewFiltersBarProps {
  statusFilter: 'all' | 'pending' | 'resolved';
  onStatusChange: (status: 'all' | 'pending' | 'resolved') => void;
  topicFilter: string;
  onTopicChange: (topic: string) => void;
  searchQuery: string;
  onSearchChange: (search: string) => void;
  availableTopics: string[];
  certificationFilter?: string;
  onCertificationChange?: (cert: string) => void;
  availableCertifications?: string[];
  counts: {
    total: number;
    pending: number;
    resolved: number;
  };
  pageSize: number;
  onPageSizeChange: (size: number) => void;
}

export const ReviewFiltersBar: React.FC<ReviewFiltersBarProps> = ({
  statusFilter,
  onStatusChange,
  topicFilter,
  onTopicChange,
  certificationFilter,
  onCertificationChange,
  availableCertifications,
  searchQuery,
  onSearchChange,
  availableTopics,
  counts,
  pageSize,
  onPageSizeChange,
}) => {
  return (
    <div className="bg-surface border border-border rounded-card p-4 mb-6 flex flex-col gap-4">
      {/* Top row: Status Tabs & Page Size */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 font-mono text-xs overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => onStatusChange('all')}
            data-testid="filter-status-all"
            className={`px-3 py-1.5 border rounded-badge font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'all'
                ? 'bg-text-primary text-bg border-text-primary'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text-primary'
            }`}
          >
            Todas ({counts.total})
          </button>

          <button
            type="button"
            onClick={() => onStatusChange('pending')}
            data-testid="filter-status-pending"
            className={`px-3 py-1.5 border rounded-badge font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'pending'
                ? 'bg-review-tint text-review-text border-review-text'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text-primary'
            }`}
          >
            Pendentes ({counts.pending})
          </button>

          <button
            type="button"
            onClick={() => onStatusChange('resolved')}
            data-testid="filter-status-resolved"
            className={`px-3 py-1.5 border rounded-badge font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              statusFilter === 'resolved'
                ? 'bg-correct-tint text-correct-text border-correct-text'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text-primary'
            }`}
          >
            Concluídas ({counts.resolved})
          </button>
        </div>

        {/* Page size dropdown */}
        <div className="flex items-center gap-2 self-end sm:self-auto font-mono text-xs text-text-secondary">
          <span>Itens por pág:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            data-testid="page-size-select"
            aria-label="Itens por página"
            className="bg-surface-secondary border border-border text-text-primary px-2 py-1 rounded-badge text-xs font-mono outline-none focus:border-border-strong cursor-pointer"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </div>
      </div>

      {/* Bottom row: Search Input & Topic Filter */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        {/* Search Bar */}
        <div className="relative flex-1 w-full">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-text-tertiary">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <input
            type="text"
            placeholder="Buscar por palavras no enunciado ou tópico..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            data-testid="search-review-input"
            className="w-full bg-surface-secondary border border-border rounded-card pl-9 pr-8 py-2 font-sans text-xs text-text-primary placeholder:text-text-tertiary outline-none focus:border-border-strong"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-tertiary hover:text-text-primary"
              title="Limpar busca"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Certification Filter (optional) */}
        {onCertificationChange && (
          <div className="w-full sm:w-auto min-w-[170px]">
            <select
              value={certificationFilter || 'all'}
              onChange={(e) => onCertificationChange(e.target.value)}
              data-testid="filter-certification-select"
              aria-label="Filtrar por certificação"
              className="w-full bg-surface-secondary border border-border text-text-primary px-3 py-2 rounded-card text-xs font-mono outline-none focus:border-border-strong cursor-pointer"
            >
              <option value="all">Todas as Certificações</option>
              {availableCertifications?.map((cert) => (
                <option key={cert} value={cert}>
                  {cert}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Topic Filter */}
        <div className="w-full sm:w-auto min-w-[220px]">
          <select
            value={topicFilter}
            onChange={(e) => onTopicChange(e.target.value)}
            data-testid="filter-topic-select"
            aria-label="Filtrar por domínio de conteúdo"
            className="w-full bg-surface-secondary border border-border text-text-primary px-3 py-2 rounded-card text-xs font-sans outline-none focus:border-border-strong cursor-pointer"
          >
            <option value="all">Todos os Domínios ({availableTopics.length})</option>
            {availableTopics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
