import React, { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './Dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './Tabs';
import { generateExamSet } from '../../hooks/useQuestions';
import {
  EXAMS_REGISTRY,
  getExamDefinition,
  type Question,
  type ExamConfig,
} from '@zenith-cert/shared';

export interface DebugExamSetupProps {
  isOpen: boolean;
  onClose: () => void;
  onStartExam: (selectedQuestions: Question[], config: ExamConfig) => void;
  allQuestions: Question[];
  initialCertification?: string;
}

type SelectionMode = 'preset' | 'manual';

export const DebugExamSetup: React.FC<DebugExamSetupProps> = ({
  isOpen,
  onClose,
  onStartExam,
  allQuestions = [],
  initialCertification,
}) => {
  const [activeTab, setActiveTab] = useState<SelectionMode>('preset');

  // --- Shared Certification Filter State ---
  const [selectedCertification, setSelectedCertification] = useState<string>(
    initialCertification || 'all'
  );

  useEffect(() => {
    if (initialCertification) {
      setSelectedCertification(initialCertification);
    }
  }, [initialCertification]);

  // Distinct certifications with question count
  const availableCertifications = useMemo(() => {
    const map = new Map<string, { id: string; label: string; count: number }>();

    // Seed with registry active exams
    EXAMS_REGISTRY.forEach((exam) => {
      map.set(exam.id.toUpperCase(), {
        id: exam.id,
        label: `${exam.badge || exam.id} - ${exam.title}`,
        count: 0,
      });
    });

    // Populate question counts and any unknown certifications from data
    allQuestions.forEach((q) => {
      const certKey = (q.certification || '').trim().toUpperCase();
      if (!certKey) return;
      if (map.has(certKey)) {
        map.get(certKey)!.count += 1;
      } else {
        map.set(certKey, {
          id: q.certification,
          label: q.certification,
          count: 1,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.id.localeCompare(b.id));
  }, [allQuestions]);

  // --- Preset Mode State ---
  const [presetType, setPresetType] = useState<string>('standard-40');
  const [filterNeedsReview, setFilterNeedsReview] = useState<boolean>(false);
  const [filterUnverifiedOnly, setFilterUnverifiedOnly] = useState<boolean>(false);
  const [executionMode, setExecutionMode] = useState<'study' | 'official'>('study');
  const [customLimit, setCustomLimit] = useState<string>('default');

  // --- Manual Mode State ---
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [manualTypeFilter, setManualTypeFilter] = useState<string>('all');
  const [manualTopicFilter, setManualTopicFilter] = useState<string>('all');
  const [manualNeedsReviewFilter, setManualNeedsReviewFilter] = useState<boolean>(false);
  const [manualUnverifiedFilter, setManualUnverifiedFilter] = useState<boolean>(false);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<Set<string>>(new Set());

  const typeLabels: Record<string, string> = {
    single_choice: 'Múltipla Escolha (Única)',
    multiple_choice: 'Múltipla Escolha',
    dropdown: 'Menu Suspenso',
    yes_no_grid: 'Grade Sim/Não',
    drag_and_drop: 'Arrastar e Soltar',
  };

  // Helper filter function for state flags (needsReview & verifiedByAdmin === false)
  const applyStateFilters = (questions: Question[], needsReview: boolean, unverifiedOnly: boolean): Question[] => {
    let result = questions;
    if (needsReview) {
      result = result.filter((q) => q.needsReview === true);
    }
    if (unverifiedOnly) {
      result = result.filter((q) => q.verifiedByAdmin === false || q.verifiedByAdmin === undefined || q.verifiedByAdmin === null);
    }
    return result;
  };

  // Questions scoped to selected certification
  const questionsInCertification = useMemo(() => {
    if (selectedCertification === 'all') return allQuestions;
    return allQuestions.filter(
      (q) => (q.certification || '').trim().toUpperCase() === selectedCertification.trim().toUpperCase()
    );
  }, [allQuestions, selectedCertification]);

  // Extract distinct topics for filters (scoped to selected certification)
  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    questionsInCertification.forEach((q) => {
      if (q.topic) set.add(q.topic);
    });
    return Array.from(set).sort();
  }, [questionsInCertification]);

  // Computed questions for Preset Mode
  const computedPresetQuestions = useMemo(() => {
    let basePool = [...questionsInCertification];

    // 1. Topic filtering according to presetType
    if (presetType.startsWith('topic-')) {
      const topicKey = presetType.replace('topic-', '');
      basePool = basePool.filter((q) => (q.topic || '').toLowerCase().includes(topicKey.toLowerCase()));
    }

    // 2. State filters
    basePool = applyStateFilters(basePool, filterNeedsReview, filterUnverifiedOnly);

    // 3. Sampling logic
    if (basePool.length === 0) return [];

    let countTarget = basePool.length;
    if (presetType === 'standard-40' || presetType === 'practice-40') {
      countTarget = 40;
    }

    if (customLimit !== 'default' && customLimit !== 'all') {
      const parsedLimit = parseInt(customLimit, 10);
      if (!isNaN(parsedLimit) && parsedLimit > 0) {
        countTarget = parsedLimit;
      }
    }

    // If balanced standard/practice preset with full topic base, use generateExamSet
    if ((presetType === 'standard-40' || presetType === 'practice-40') && !filterNeedsReview && !filterUnverifiedOnly) {
      const { fullQuestions } = generateExamSet(basePool, {
        certification: selectedCertification !== 'all' ? selectedCertification : undefined,
        mode: presetType === 'standard-40' ? 'official' : 'study',
        count: Math.min(countTarget, basePool.length),
        shuffle: true,
        sanitize: false,
        includeAdminDebug: true,
      });
      return fullQuestions;
    }

    // Otherwise slice filtered pool
    return basePool.slice(0, Math.min(countTarget, basePool.length));
  }, [questionsInCertification, selectedCertification, presetType, filterNeedsReview, filterUnverifiedOnly, customLimit]);

  // Computed questions for Manual Mode (Filtered list)
  const computedManualFilteredQuestions = useMemo(() => {
    let result = [...questionsInCertification];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const cleanQ = q.replace(/[\s-_]/g, '');
      result = result.filter((item) => {
        const text = (item.questionText || '').toLowerCase();
        const id = (item.id || '').toLowerCase();
        const topic = (item.topic || '').toLowerCase();
        const srcNum = item.sourceQuestionNumber !== undefined ? String(item.sourceQuestionNumber) : '';
        const cert = (item.certification || '').toLowerCase();
        const cleanCert = cert.replace(/[\s-_]/g, '');
        return (
          text.includes(q) ||
          id.includes(q) ||
          topic.includes(q) ||
          srcNum.includes(q) ||
          cert.includes(q) ||
          cleanCert.includes(cleanQ)
        );
      });
    }

    // Type filter
    if (manualTypeFilter !== 'all') {
      result = result.filter((item) => item.questionType === manualTypeFilter);
    }

    // Topic filter
    if (manualTopicFilter !== 'all') {
      result = result.filter((item) => (item.topic || '').toLowerCase() === manualTopicFilter.toLowerCase());
    }

    // State filters
    result = applyStateFilters(result, manualNeedsReviewFilter, manualUnverifiedFilter);

    return result;
  }, [questionsInCertification, searchQuery, manualTypeFilter, manualTopicFilter, manualNeedsReviewFilter, manualUnverifiedFilter]);

  // Handle toggle single question selection
  const handleToggleQuestionSelect = (id: string) => {
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Handle select all visible in manual mode
  const handleSelectAllVisible = () => {
    setSelectedQuestionIds((prev) => {
      const next = new Set(prev);
      computedManualFilteredQuestions.forEach((q) => {
        if (q.id) next.add(q.id);
      });
      return next;
    });
  };

  // Handle deselect all
  const handleDeselectAll = () => {
    setSelectedQuestionIds(new Set());
  };

  // Final selected count based on active tab
  const activeSelectedQuestions = useMemo(() => {
    if (activeTab === 'preset') {
      return computedPresetQuestions;
    }
    const qMap = new Map(allQuestions.map((q) => [q.id || '', q]));
    const list: Question[] = [];
    selectedQuestionIds.forEach((id) => {
      const q = qMap.get(id);
      if (q) list.push(q);
    });
    return list;
  }, [activeTab, computedPresetQuestions, allQuestions, selectedQuestionIds]);

  const isValidToStart = activeSelectedQuestions.length > 0;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidToStart) return;

    let targetCert = 'DP-900';
    if (selectedCertification !== 'all') {
      targetCert = selectedCertification;
    } else if (activeSelectedQuestions.length > 0) {
      const distinctCerts = Array.from(
        new Set(activeSelectedQuestions.map((q) => (q.certification || '').trim().toUpperCase()).filter(Boolean))
      );
      if (distinctCerts.length === 1) {
        targetCert = distinctCerts[0];
      } else {
        targetCert = activeSelectedQuestions[0].certification || 'DP-900';
      }
    }

    const examDef = getExamDefinition(targetCert);
    const timeLimit = examDef?.officialConfig?.timeLimitMinutes || 60;

    const config: ExamConfig = {
      mode: executionMode,
      timeLimitMinutes: executionMode === 'official' ? timeLimit : 0,
      certification: targetCert,
      count: activeSelectedQuestions.length,
      isDebugMode: true,
    };

    onStartExam(activeSelectedQuestions, config);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[760px] max-h-[90vh] flex flex-col p-0 overflow-hidden bg-surface border-border">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border mb-0 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-badge bg-surface-secondary border border-border flex items-center justify-center text-text-primary">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-4m4-8a4 4 0 00-8 0v3h8V8zM8 12H6m2 4H6m10 4v1M8 20v1m1-9v8a3 3 0 006 0v-8" />
              </svg>
            </div>
            <div>
              <DialogTitle className="text-base font-semibold font-sans text-text-primary flex items-center gap-2">
                <span>Simulado de Debug</span>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-badge bg-review-tint border border-review-text text-review-text uppercase">
                  ADMIN ONLY
                </span>
              </DialogTitle>
              <p className="font-sans text-xs text-text-secondary mt-0.5">
                Execução técnica isolada com questões completas e edição no Firestore. Não altera métricas nem gera tentativas oficiais.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="debug-setup-close-btn"
            className="text-text-tertiary hover:text-text-primary p-1 rounded transition-colors"
            aria-label="Fechar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </DialogHeader>

        {/* Form Body with Tabs */}
        <form onSubmit={handleStart} className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 pt-3 flex-1 overflow-y-auto flex flex-col gap-4">
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as SelectionMode)}
              className="w-full flex flex-col"
            >
              <TabsList className="w-full justify-start border-b border-border pb-1">
                <TabsTrigger
                  value="preset"
                  data-testid="debug-tab-preset"
                  onClick={() => setActiveTab('preset')}
                  className="data-[state=active]:font-bold data-[state=active]:border-text-primary"
                >
                  1. Tipo Padrão & Filtros de Estado
                </TabsTrigger>
                <TabsTrigger
                  value="manual"
                  data-testid="debug-tab-manual"
                  onClick={() => setActiveTab('manual')}
                  className="data-[state=active]:font-bold data-[state=active]:border-text-primary flex items-center gap-1.5"
                >
                  <span>2. Seleção Manual</span>
                  {selectedQuestionIds.size > 0 && (
                    <span
                      data-testid="debug-manual-tab-badge"
                      className="px-1.5 py-0.2 rounded-full bg-text-primary text-bg text-[10px] font-mono font-bold"
                    >
                      {selectedQuestionIds.size}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: PRESETS & STATE FILTERS */}
              <TabsContent value="preset" className="flex flex-col gap-4 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* Certification / Simulado Selector */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="debug-preset-cert"
                      className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                    >
                      Simulado / Certificação
                    </label>
                    <select
                      id="debug-preset-cert"
                      data-testid="debug-certification-select"
                      value={selectedCertification}
                      onChange={(e) => {
                        setSelectedCertification(e.target.value);
                        setPresetType('full-bank');
                      }}
                      className="w-full p-2.5 font-sans text-sm bg-surface border border-border rounded-card cursor-pointer outline-none focus:border-text-primary text-text-primary"
                    >
                      <option value="all">Todos os Simulados (Banco Global)</option>
                      {availableCertifications.map((cert) => (
                        <option key={cert.id} value={cert.id}>
                          {cert.id} ({cert.count} {cert.count === 1 ? 'questão' : 'questões'})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Preset Selector */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="debug-preset-type"
                      className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                    >
                      Tipo de Simulado
                    </label>
                    <select
                      id="debug-preset-type"
                      data-testid="debug-preset-select"
                      value={presetType}
                      onChange={(e) => setPresetType(e.target.value)}
                      className="w-full p-2.5 font-sans text-sm bg-surface border border-border rounded-card cursor-pointer outline-none focus:border-text-primary text-text-primary"
                    >
                      <option value="standard-40">Simulado Padrão (40Q Balanceadas)</option>
                      <option value="practice-40">Modo Prática (40Q com Feedback)</option>
                      <option value="full-bank">
                        Banco Completo ({questionsInCertification.length} Questões)
                      </option>
                      {availableTopics.map((topic) => (
                        <option key={topic} value={`topic-${topic.toLowerCase()}`}>
                          Tópico: {topic}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Mode Selector */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="debug-exec-mode"
                      className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                    >
                      Modo de Execução
                    </label>
                    <select
                      id="debug-exec-mode"
                      data-testid="debug-exec-mode-select"
                      value={executionMode}
                      onChange={(e) => setExecutionMode(e.target.value as 'study' | 'official')}
                      className="w-full p-2.5 font-sans text-sm bg-surface border border-border rounded-card cursor-pointer outline-none focus:border-text-primary text-text-primary"
                    >
                      <option value="study">Modo Prática (Feedback Imediato)</option>
                      <option value="official">Modo Exame (Temporizado)</option>
                    </select>
                  </div>
                </div>

                {/* State Filters */}
                <div className="p-4 bg-surface-secondary/40 border border-border rounded-card flex flex-col gap-3">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                    Filtros de Estado de Curadoria (Cumulativos)
                  </span>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label
                      data-testid="filter-needs-review-label"
                      className={`flex items-start gap-2.5 p-3 rounded border cursor-pointer select-none transition-colors ${
                        filterNeedsReview ? 'bg-review-tint/30 border-review-text' : 'bg-surface border-border hover:bg-surface-secondary'
                      }`}
                    >
                      <input
                        type="checkbox"
                        data-testid="filter-needs-review-checkbox"
                        checked={filterNeedsReview}
                        onChange={(e) => setFilterNeedsReview(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-text-primary cursor-pointer"
                      />
                      <div className="flex flex-col">
                        <span className="font-sans text-xs font-semibold text-text-primary">
                          Apenas Necessitam Revisão
                        </span>
                        <span className="font-mono text-[10px] text-text-tertiary">
                          needsReview === true
                        </span>
                      </div>
                    </label>

                    <label
                      data-testid="filter-unverified-label"
                      className={`flex items-start gap-2.5 p-3 rounded border cursor-pointer select-none transition-colors ${
                        filterUnverifiedOnly ? 'bg-surface-secondary border-text-primary' : 'bg-surface border-border hover:bg-surface-secondary'
                      }`}
                    >
                      <input
                        type="checkbox"
                        data-testid="filter-unverified-checkbox"
                        checked={filterUnverifiedOnly}
                        onChange={(e) => setFilterUnverifiedOnly(e.target.checked)}
                        className="mt-0.5 w-4 h-4 accent-text-primary cursor-pointer"
                      />
                      <div className="flex flex-col">
                        <span className="font-sans text-xs font-semibold text-text-primary">
                          Apenas Não Validadas
                        </span>
                        <span className="font-mono text-[10px] text-text-tertiary">
                          verifiedByAdmin === false / ausente
                        </span>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Live Preview Info */}
                <div
                  data-testid="preset-summary-banner"
                  className="p-3 bg-surface border border-border rounded-card flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-sans text-xs text-text-secondary">
                      Questões encontradas para este conjunto:
                    </span>
                    {selectedCertification !== 'all' && (
                      <span className="px-1.5 py-0.5 rounded bg-surface-secondary border border-border font-mono text-[10px] font-semibold text-text-primary">
                        {selectedCertification}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-sm font-bold text-text-primary">
                    {computedPresetQuestions.length} questões
                  </span>
                </div>
              </TabsContent>

              {/* TAB 2: MANUAL SELECTION */}
              <TabsContent value="manual" className="flex flex-col gap-3 pt-2">
                {/* Search & Quick Filters Bar */}
                <div className="flex flex-col gap-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      data-testid="debug-search-input"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Pesquisar por texto, ID, Q# ou tópico..."
                      className="flex-1 p-2 bg-surface border border-border rounded-card font-sans text-xs text-text-primary focus:outline-none focus:border-text-primary"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-2.5 py-1 text-xs border border-border rounded text-text-secondary hover:text-text-primary"
                      >
                        Limpar
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    {/* Certification Filter */}
                    <select
                      data-testid="manual-certification-filter"
                      value={selectedCertification}
                      onChange={(e) => {
                        setSelectedCertification(e.target.value);
                        setManualTopicFilter('all');
                      }}
                      className="p-1.5 font-sans text-xs bg-surface border border-border rounded outline-none text-text-primary"
                    >
                      <option value="all">Todos os Simulados</option>
                      {availableCertifications.map((cert) => (
                        <option key={cert.id} value={cert.id}>
                          {cert.id} ({cert.count})
                        </option>
                      ))}
                    </select>

                    {/* Type Filter */}
                    <select
                      data-testid="manual-type-filter"
                      value={manualTypeFilter}
                      onChange={(e) => setManualTypeFilter(e.target.value)}
                      className="p-1.5 font-sans text-xs bg-surface border border-border rounded outline-none"
                    >
                      <option value="all">Todos os Tipos</option>
                      <option value="single_choice">Múltipla Escolha (Única)</option>
                      <option value="multiple_choice">Múltipla Escolha</option>
                      <option value="dropdown">Menu Suspenso</option>
                      <option value="yes_no_grid">Grade Sim/Não</option>
                      <option value="drag_and_drop">Arrastar e Soltar</option>
                    </select>

                    {/* Topic Filter */}
                    <select
                      data-testid="manual-topic-filter"
                      value={manualTopicFilter}
                      onChange={(e) => setManualTopicFilter(e.target.value)}
                      className="p-1.5 font-sans text-xs bg-surface border border-border rounded outline-none"
                    >
                      <option value="all">Todos os Tópicos</option>
                      {availableTopics.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>

                    {/* Quick State Checkboxes */}
                    <label className="flex items-center gap-1.5 p-1 bg-surface border border-border rounded text-[11px] font-sans cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={manualNeedsReviewFilter}
                        onChange={(e) => setManualNeedsReviewFilter(e.target.checked)}
                        className="w-3.5 h-3.5 accent-text-primary"
                      />
                      <span>needsReview</span>
                    </label>

                    <label className="flex items-center gap-1.5 p-1 bg-surface border border-border rounded text-[11px] font-sans cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={manualUnverifiedFilter}
                        onChange={(e) => setManualUnverifiedFilter(e.target.checked)}
                        className="w-3.5 h-3.5 accent-text-primary"
                      />
                      <span>Não verificadas</span>
                    </label>
                  </div>
                </div>

                {/* Bulk Action Header */}
                <div className="flex items-center justify-between pt-1 border-t border-border text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid="debug-select-all-btn"
                      onClick={handleSelectAllVisible}
                      className="px-2 py-1 font-mono text-[11px] font-medium border border-border rounded bg-surface hover:bg-surface-secondary text-text-primary"
                    >
                      Selecionar Visíveis ({computedManualFilteredQuestions.length})
                    </button>
                    {selectedQuestionIds.size > 0 && (
                      <button
                        type="button"
                        data-testid="debug-deselect-all-btn"
                        onClick={handleDeselectAll}
                        className="px-2 py-1 font-mono text-[11px] text-text-tertiary hover:text-incorrect-text"
                      >
                        Desmarcar Todas
                      </button>
                    )}
                  </div>

                  <span
                    data-testid="debug-selected-count"
                    className="font-mono text-xs font-bold text-text-primary"
                  >
                    {selectedQuestionIds.size} selecionada(s)
                  </span>
                </div>

                {/* Scrollable Question Table / List */}
                <div className="max-h-[300px] overflow-y-auto border border-border rounded-card bg-surface divide-y divide-border">
                  {computedManualFilteredQuestions.length === 0 ? (
                    <div className="p-8 text-center font-sans text-xs text-text-secondary">
                      Nenhuma questão encontrada com os filtros selecionados.
                    </div>
                  ) : (
                    computedManualFilteredQuestions.map((q) => {
                      const qId = q.id || '';
                      const isSelected = selectedQuestionIds.has(qId);
                      return (
                        <div
                          key={qId}
                          data-testid={`debug-question-row-${qId}`}
                          onClick={() => handleToggleQuestionSelect(qId)}
                          className={`p-3 flex items-start gap-3 cursor-pointer select-none transition-colors ${
                            isSelected ? 'bg-surface-secondary/60' : 'hover:bg-surface-secondary/20'
                          }`}
                        >
                          <input
                            type="checkbox"
                            data-testid={`debug-question-checkbox-${qId}`}
                            checked={isSelected}
                            onChange={() => handleToggleQuestionSelect(qId)}
                            onClick={(e) => e.stopPropagation()}
                            className="mt-1 w-4 h-4 accent-text-primary cursor-pointer shrink-0"
                          />

                          <div className="flex-1 flex flex-col gap-1 overflow-hidden">
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                              <span className="px-1.5 py-0.2 rounded bg-surface border border-border font-bold text-text-primary">
                                #{qId.slice(0, 8)}
                              </span>
                              {q.certification && (
                                <span
                                  data-testid={`debug-question-cert-${qId}`}
                                  className="px-1.5 py-0.2 rounded bg-surface-secondary border border-border font-semibold text-text-primary uppercase"
                                >
                                  {q.certification}
                                </span>
                              )}
                              {q.sourceQuestionNumber !== undefined && (
                                <span className="px-1.5 py-0.2 rounded bg-surface border border-border text-text-secondary">
                                  Q#{q.sourceQuestionNumber}
                                </span>
                              )}
                              <span className="px-1.5 py-0.2 rounded bg-surface border border-border text-text-tertiary uppercase">
                                {typeLabels[q.questionType] || q.questionType}
                              </span>
                              <span className="text-text-tertiary truncate max-w-[140px]">
                                {q.topic}
                              </span>

                              {q.needsReview && (
                                <span className="px-1.5 py-0.2 rounded bg-review-tint border border-review-text text-review-text font-bold uppercase">
                                  REVISÃO
                                </span>
                              )}
                              {q.verifiedByAdmin ? (
                                <span className="px-1.5 py-0.2 rounded bg-correct-tint border border-correct-text text-correct-text uppercase">
                                  VERIFICADA
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded bg-surface border border-border text-text-tertiary uppercase">
                                  NÃO VALIDADA
                                </span>
                              )}
                            </div>

                            <p className="font-sans text-xs text-text-primary line-clamp-2 leading-snug">
                              {q.questionText}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 border-t border-border flex flex-wrap items-center justify-between gap-3 bg-surface shrink-0 mt-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs text-text-secondary">
                Total para o Simulado:
              </span>
              <span
                data-testid="debug-total-badge"
                className={`font-mono text-xs font-bold px-2 py-0.5 rounded-badge ${
                  isValidToStart
                    ? 'bg-text-primary text-bg'
                    : 'bg-incorrect-tint text-incorrect-text border border-incorrect-text'
                }`}
              >
                {activeSelectedQuestions.length} questão(ões)
              </span>
            </div>

            {!isValidToStart && (
              <span
                data-testid="debug-empty-error"
                className="font-sans text-xs text-incorrect-text"
              >
                Nenhuma questão selecionada. Ajuste os filtros ou selecione manualmente.
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="debug-cancel-btn"
                onClick={onClose}
                className="px-4 py-2 font-sans text-xs border border-border rounded-card text-text-secondary hover:text-text-primary hover:bg-surface-secondary transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                data-testid="start-debug-exam-submit-btn"
                disabled={!isValidToStart}
                className="px-5 py-2 font-sans text-xs font-semibold bg-text-primary text-bg rounded-card hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer shadow-sm flex items-center gap-1.5"
              >
                <span>Iniciar Simulado de Debug</span>
              </button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
