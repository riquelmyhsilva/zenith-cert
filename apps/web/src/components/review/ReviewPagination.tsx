import React from 'react';

interface ReviewPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export const ReviewPagination: React.FC<ReviewPaginationProps> = ({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}) => {
  if (totalItems === 0) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  // Generate page numbers array (sliding window)
  const getPageNumbers = () => {
    const pages: number[] = [];
    const maxVisible = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 mt-6 border-t border-border">
      <span className="font-mono text-xs text-text-tertiary">
        Exibindo <strong className="text-text-primary tabular-nums">{startItem}–{endItem}</strong> de{' '}
        <strong className="text-text-primary tabular-nums">{totalItems}</strong> questão(ões)
      </span>

      <div className="flex items-center gap-1 font-mono text-xs">
        {/* Previous button */}
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          data-testid="pagination-prev"
          aria-label="Página anterior"
          className="px-2.5 py-1.5 border border-border rounded-badge text-text-secondary hover:bg-surface-secondary hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          ← Anterior
        </button>

        {/* Numbered page buttons */}
        {getPageNumbers().map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            data-testid={`pagination-page-${pageNum}`}
            aria-label={`Ir para a página ${pageNum}`}
            aria-current={pageNum === currentPage ? 'page' : undefined}
            className={`min-w-[32px] py-1.5 border rounded-badge font-semibold transition-colors cursor-pointer ${
              pageNum === currentPage
                ? 'bg-text-primary text-bg border-text-primary'
                : 'bg-surface text-text-secondary border-border hover:bg-surface-secondary hover:text-text-primary'
            }`}
          >
            {pageNum}
          </button>
        ))}

        {/* Next button */}
        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          data-testid="pagination-next"
          aria-label="Próxima página"
          className="px-2.5 py-1.5 border border-border rounded-badge text-text-secondary hover:bg-surface-secondary hover:text-text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Próxima →
        </button>
      </div>
    </div>
  );
};
