import React from 'react';
import { useAuth } from '../hooks/useAuth';
import { useReviewItems } from '../hooks/useReviewItems';
import { AppHeader } from '../components/layout/AppHeader';
import { ReviewStatsHeader } from '../components/review/ReviewStatsHeader';
import { ReviewFiltersBar } from '../components/review/ReviewFiltersBar';
import { ReviewPagination } from '../components/review/ReviewPagination';
import { ReviewCard } from '../components/review/ReviewCard';
import type { Question } from '@zenith-cert/shared';

interface ReviewScreenProps {
  onReturnHub: () => void;
  onOpenAnalytics?: () => void;
  onStartFocusedPractice?: (questions: Question[]) => void;
}

export const ReviewScreen: React.FC<ReviewScreenProps> = ({
  onReturnHub,
  onOpenAnalytics,
  onStartFocusedPractice,
}) => {
  const { user, isAdmin } = useAuth();
  const {
    items,
    filteredItems,
    paginatedItems,
    loading,
    error,
    refetch,
    currentPage,
    totalPages,
    pageSize,
    setPage,
    setPageSize,
    statusFilter,
    setStatusFilter,
    topicFilter,
    setTopicFilter,
    searchQuery,
    setSearchQuery,
    availableTopics,
    stats,
    unflagItem,
    toggleStatus,
    submitAnswer,
  } = useReviewItems(user?.uid);

  const handlePracticePending = () => {
    if (!onStartFocusedPractice) return;
    const pendingItems = items.filter((i) => i.status === 'pending');
    if (pendingItems.length === 0) {
      alert('Não há questões pendentes no momento para praticar.');
      return;
    }
    const questionsToPractice: Question[] = pendingItems.map((item) => {
      return item.questionSnapshot || ({
        id: item.questionId,
        certification: item.certification,
        topic: item.topic,
        questionText: item.questionText,
        questionType: item.questionType,
        explanation: '',
        options: [],
        sourceQuestionNumber: item.sourceQuestionNumber,
      } as Question);
    });

    onStartFocusedPractice(questionsToPractice);
  };

  return (
    <div className="flex flex-col min-h-screen bg-bg text-text-primary">
      {/* Top Navigation Header */}
      <AppHeader
        currentTab="revisao"
        onNavigateSimulados={onReturnHub}
        onNavigateTelemetria={onOpenAnalytics}
        reviewPendingCount={stats.pending}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-[1080px] mx-auto w-full p-4 md:p-6 pb-20">
        {/* Stats Header */}
        <ReviewStatsHeader
          stats={stats}
          onPracticePending={onStartFocusedPractice ? handlePracticePending : undefined}
        />

        {/* Filters Bar */}
        <ReviewFiltersBar
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          topicFilter={topicFilter}
          onTopicChange={setTopicFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          availableTopics={availableTopics}
          counts={{
            total: stats.total,
            pending: stats.pending,
            resolved: stats.resolved,
          }}
          pageSize={pageSize}
          onPageSizeChange={setPageSize}
        />

        {/* Loading State */}
        {loading && (
          <div className="p-12 flex flex-col items-center justify-center gap-3 bg-surface border border-border rounded-card">
            <div className="w-6 h-6 border-2 border-text-primary border-t-transparent rounded-full animate-spin" />
            <span className="font-mono text-xs text-text-tertiary">
              CARREGANDO QUESTÕES MARCADAS PARA REVISÃO...
            </span>
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="p-6 bg-surface border border-incorrect-text rounded-card text-center flex flex-col items-center gap-3">
            <span className="font-sans text-sm text-incorrect-text">{error}</span>
            <button
              type="button"
              onClick={() => refetch()}
              className="px-4 py-2 font-sans text-xs bg-text-primary text-bg rounded-card"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Global Empty State (No questions flagged yet) */}
        {!loading && !error && items.length === 0 && (
          <div
            data-testid="review-empty-global"
            className="p-10 md:p-12 bg-surface border border-border rounded-card text-center flex flex-col items-center max-w-[620px] mx-auto gap-4"
          >
            <div className="w-12 h-12 rounded-full bg-review-tint border border-review-text flex items-center justify-center">
              <svg className="w-6 h-6 text-review-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
              </svg>
            </div>

            <div className="flex flex-col gap-1.5">
              <h2 className="font-sans text-lg font-semibold text-text-primary">
                Nenhuma questão no Caderno de Revisão
              </h2>
              <p className="font-sans text-sm text-text-secondary leading-relaxed max-w-[460px]">
                Durante a realização dos simulados, utilize o botão <strong>"Marcar Questão"</strong> para adicionar itens que exigem estudo aprofundado a este repositório persistente.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onReturnHub}
                data-testid="start-exam-from-empty-review"
                className="px-5 py-2.5 bg-text-primary text-bg font-sans text-sm font-semibold rounded-card hover:opacity-90 transition-opacity cursor-pointer"
              >
                Ir para o Hub de Simulados
              </button>
            </div>
          </div>
        )}

        {/* Filtered Empty State (Items exist, but none match filter/search) */}
        {!loading && !error && items.length > 0 && filteredItems.length === 0 && (
          <div
            data-testid="review-empty-filtered"
            className="p-8 bg-surface border border-border rounded-card text-center flex flex-col items-center gap-3"
          >
            <span className="font-sans text-sm text-text-secondary">
              Nenhuma questão encontrada com os filtros selecionados.
            </span>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all');
                setTopicFilter('all');
                setSearchQuery('');
              }}
              className="px-3 py-1.5 border border-border rounded-badge font-sans text-xs text-text-primary hover:bg-surface-secondary transition-colors"
            >
              Limpar Filtros
            </button>
          </div>
        )}

        {/* List of Review Items */}
        {!loading && !error && filteredItems.length > 0 && (
          <div className="flex flex-col gap-6">
            {paginatedItems.map((item, idx) => {
              const itemNumber = (currentPage - 1) * pageSize + idx + 1;
              return (
                <ReviewCard
                  key={item.questionId}
                  item={item}
                  itemNumber={itemNumber}
                  isAdmin={isAdmin}
                  onUnflag={unflagItem}
                  onToggleStatus={toggleStatus}
                  onSubmitAnswer={submitAnswer}
                />
              );
            })}

            {/* Pagination Controls */}
            <ReviewPagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredItems.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        )}
      </main>
    </div>
  );
};
