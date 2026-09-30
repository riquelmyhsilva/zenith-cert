import React, { useState, useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './Dialog';
import { useAuth } from '../../hooks/useAuth';
import { getQuestionById, updateQuestionData } from '../../lib/questionService';
import { storage } from '../../lib/firebase';
import {
  validateQuestionData,
  type Question,
  type SingleChoiceQuestion,
  type MultipleChoiceQuestion,
  type DropdownQuestion,
  type YesNoGridQuestion,
  type DragDropQuestion,
} from '@zenith-cert/shared';

export interface QuestionEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  question: Question;
  certification?: string;
  onSaved?: (updatedQuestion: Question) => void;
}

export const QuestionEditorModal: React.FC<QuestionEditorModalProps> = ({
  isOpen,
  onClose,
  question,
  certification = 'DP-900',
  onSaved,
}) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [draft, setDraft] = useState<Question | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Initialize draft when modal opens
  useEffect(() => {
    if (!isOpen || !question) return;

    setErrors({});
    setGeneralError(null);

    // If the question appears sanitized (e.g. opened from active official exam), fetch full doc
    const rawAnswers = (question as any).correctAnswers || (question as any).correctMapping;
    const isSanitized =
      !rawAnswers ||
      (Array.isArray(rawAnswers) && rawAnswers.length === 0) ||
      (typeof rawAnswers === 'object' && Object.keys(rawAnswers).length === 0);

    if (isSanitized && question.id) {
      setIsLoading(true);
      getQuestionById(question.id)
        .then((fullDoc) => {
          if (fullDoc) {
            setDraft(JSON.parse(JSON.stringify(fullDoc)));
          } else {
            setDraft(JSON.parse(JSON.stringify(question)));
          }
        })
        .catch((err) => {
          console.error('[QuestionEditorModal] Erro ao buscar documento completo:', err);
          setDraft(JSON.parse(JSON.stringify(question)));
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setDraft(JSON.parse(JSON.stringify(question)));
    }
  }, [isOpen, question]);

  if (!isOpen || !draft) return null;

  const isSingleChoice = draft.questionType === 'single_choice';
  const isMultipleChoice = draft.questionType === 'multiple_choice';
  const isDropdown = draft.questionType === 'dropdown';
  const isYesNoGrid = draft.questionType === 'yes_no_grid';
  const isDragDrop = draft.questionType === 'drag_and_drop';
  const isSupportedType =
    isSingleChoice || isMultipleChoice || isDropdown || isYesNoGrid || isDragDrop;

  const currentOptions = (draft as SingleChoiceQuestion | MultipleChoiceQuestion).options || [];
  const currentCorrectAnswers = (draft as SingleChoiceQuestion | MultipleChoiceQuestion).correctAnswers || [];

  const handleTextChange = (field: string, value: string) => {
    setDraft((prev) => (prev ? ({ ...prev, [field]: value } as Question) : prev));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  // --- Handlers for single_choice / multiple_choice ---
  const handleOptionTextChange = (optIdx: number, text: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const updatedOpts = [...((prev as any).options || [])];
      if (updatedOpts[optIdx]) {
        updatedOpts[optIdx] = { ...updatedOpts[optIdx], text };
      }
      return { ...prev, options: updatedOpts } as Question;
    });

    const errKey = `options.${optIdx}.text`;
    if (errors[errKey]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[errKey];
        return next;
      });
    }
  };

  const handleToggleCorrectAnswer = (optId: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      if (prev.questionType === 'single_choice') {
        const updated: SingleChoiceQuestion = {
          ...prev,
          correctAnswers: [optId],
        };
        return updated as Question;
      }
      if (prev.questionType === 'multiple_choice') {
        const cur = prev.correctAnswers || [];
        const exists = cur.includes(optId);
        const nextAnswers = exists ? cur.filter((id) => id !== optId) : [...cur, optId];
        const updated: MultipleChoiceQuestion = {
          ...prev,
          correctAnswers: nextAnswers,
        };
        return updated as Question;
      }
      return prev;
    });

    if (errors.correctAnswers) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.correctAnswers;
        return next;
      });
    }
  };

  // --- Handlers for dropdown ---
  const handleDropdownOptionChange = (slotIdx: number, optIdx: number, newText: string) => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'dropdown') return prev;
      const slots = [...prev.slots];
      const currentSlot = slots[slotIdx];
      if (!currentSlot) return prev;

      const oldOptionText = currentSlot.options[optIdx];
      const updatedOptions = [...currentSlot.options];
      updatedOptions[optIdx] = newText;

      const updatedSlot = { ...currentSlot, options: updatedOptions };
      slots[slotIdx] = updatedSlot;

      const correctAnswers = { ...(prev.correctAnswers || {}) };
      // If this option was selected as the correct answer, auto-sync it with the new text!
      if (correctAnswers[currentSlot.id] === oldOptionText) {
        correctAnswers[currentSlot.id] = newText;
      }

      return {
        ...prev,
        slots,
        correctAnswers,
      } as Question;
    });

    const errKey = `slots.${slotIdx}.options.${optIdx}`;
    const generalSlotErrKey = `slots.${slotIdx}.options`;
    const slotId = (draft as DropdownQuestion).slots?.[slotIdx]?.id;
    const correctErrKey = slotId ? `correctAnswers.${slotId}` : '';
    setErrors((prev) => {
      const next = { ...prev };
      delete next[errKey];
      delete next[generalSlotErrKey];
      if (correctErrKey) delete next[correctErrKey];
      return next;
    });
  };

  const handleDropdownSelectCorrect = (slotId: string, optText: string) => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'dropdown') return prev;
      return {
        ...prev,
        correctAnswers: {
          ...(prev.correctAnswers || {}),
          [slotId]: optText,
        },
      } as Question;
    });

    const correctErrKey = `correctAnswers.${slotId}`;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[correctErrKey];
      return next;
    });
  };

  // --- Handlers for yes_no_grid ---
  const handleStatementTextChange = (stmtIdx: number, text: string) => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'yes_no_grid') return prev;
      const statements = [...prev.statements];
      if (statements[stmtIdx]) {
        statements[stmtIdx] = { ...statements[stmtIdx], text };
      }
      return { ...prev, statements } as Question;
    });

    const errKey = `statements.${stmtIdx}.text`;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  const handleYesNoToggle = (stmtId: string, choice: 'Yes' | 'No') => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'yes_no_grid') return prev;
      return {
        ...prev,
        correctAnswers: {
          ...(prev.correctAnswers || {}),
          [stmtId]: choice,
        },
      } as Question;
    });

    const errKey = `correctAnswers.${stmtId}`;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  // --- Handlers for drag_and_drop ---
  const handleDragItemTextChange = (itemIdx: number, text: string) => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'drag_and_drop') return prev;
      const items = [...prev.items];
      if (items[itemIdx]) {
        items[itemIdx] = { ...items[itemIdx], text };
      }
      return { ...prev, items } as Question;
    });

    const errKey = `items.${itemIdx}.text`;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  const handleDragTargetLabelChange = (targetIdx: number, label: string) => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'drag_and_drop') return prev;
      const targets = [...prev.targets];
      if (targets[targetIdx]) {
        targets[targetIdx] = { ...targets[targetIdx], label };
      }
      return { ...prev, targets } as Question;
    });

    const errKey = `targets.${targetIdx}.label`;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  const handleDragMappingChange = (targetId: string, itemId: string) => {
    setDraft((prev) => {
      if (!prev || prev.questionType !== 'drag_and_drop') return prev;
      const correctMapping = { ...(prev.correctMapping || {}) };
      if (itemId) {
        correctMapping[targetId] = itemId;
      } else {
        delete correctMapping[targetId];
      }
      return { ...prev, correctMapping } as Question;
    });

    const errKey = `correctMapping.${targetId}`;
    setErrors((prev) => {
      const next = { ...prev };
      delete next[errKey];
      return next;
    });
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setImageUploadError('Formato inválido. Use apenas PNG, JPEG ou WebP.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    const qId = draft.id || question.id || 'new';
    const timestamp = Date.now();
    const sanitizedFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `question-images/${qId}/${timestamp}_${sanitizedFileName}`;

    setIsUploadingImage(true);
    setImageUploadError(null);

    try {
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);

      setDraft((prev) => (prev ? ({ ...prev, imageUrl: downloadUrl } as Question) : prev));
    } catch (err: any) {
      console.error('[QuestionEditorModal] Erro ao fazer upload da imagem:', err);
      setImageUploadError(err?.message || 'Falha ao enviar imagem para o Firebase Storage.');
    } finally {
      setIsUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveImage = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      const copy = { ...prev };
      delete (copy as any).imageUrl;
      return copy as Question;
    });
    setImageUploadError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    if (!draft || isSaving) return;

    setGeneralError(null);

    // Clean optional imageUrl if empty
    const draftToValidate = { ...draft };
    if (!draftToValidate.imageUrl || !draftToValidate.imageUrl.trim()) {
      delete (draftToValidate as any).imageUrl;
    }

    // Validate using validateQuestionData
    const validation = validateQuestionData(draftToValidate);
    if (!validation.success) {
      setErrors(validation.errors);
      if (validation.errors._general) {
        setGeneralError(validation.errors._general);
      }
      return;
    }

    const validatedData = validation.data || draftToValidate;
    const qId = draft.id || question.id;

    if (!qId) {
      setGeneralError('ID da questão não encontrado para salvar.');
      return;
    }

    setIsSaving(true);
    try {
      const author = user?.email || user?.uid || 'admin';
      await updateQuestionData(qId, validatedData, author);

      const savedQuestion: Question = {
        ...validatedData,
        id: qId,
        updatedAt: new Date().toISOString(),
        updatedBy: author,
      };
      if (!draftToValidate.imageUrl) {
        delete (savedQuestion as any).imageUrl;
        delete (savedQuestion as any).imageAlt;
      }

      // Optimistically update React Query cache
      const certKey = draft.certification || certification;
      queryClient.setQueryData<Question[]>(['questions', certKey], (old) => {
        if (!old) return old;
        return old.map((q) => (q.id === qId ? savedQuestion : q));
      });
      queryClient.invalidateQueries({ queryKey: ['questions', certKey] });

      onSaved?.(savedQuestion);
      onClose();
    } catch (err: any) {
      console.error('[QuestionEditorModal] Falha ao atualizar questão:', err);
      setGeneralError(err?.message || 'Falha ao salvar alterações no Firestore.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 overflow-hidden bg-surface border-border">
        {/* Header */}
        <DialogHeader className="px-6 pt-5 pb-4 border-b border-border mb-0 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <DialogTitle className="text-base font-semibold font-sans text-text-primary">
              Editar Questão (Admin)
            </DialogTitle>
            <span className="font-mono text-xs px-2 py-0.5 rounded-badge bg-surface-secondary border border-border text-text-secondary">
              {draft.questionType.toUpperCase()}
            </span>
            {draft.sourceQuestionNumber !== undefined && (
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-secondary border border-border text-text-secondary">
                FONTE: Q#{draft.sourceQuestionNumber}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-text-tertiary hover:text-text-primary p-1 rounded transition-colors"
            aria-label="Fechar"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </DialogHeader>

        {/* Scrollable Form Body */}
        <div className="px-6 py-4 overflow-y-auto flex-1 flex flex-col gap-5 text-left">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center text-text-tertiary gap-2 font-mono text-xs">
              <span className="animate-pulse">Carregando dados completos da questão...</span>
            </div>
          ) : !isSupportedType ? (
            <div className="p-4 bg-surface-secondary border border-border rounded-card font-mono text-xs text-text-secondary">
              A edição inline para o tipo <strong>{(draft as any).questionType}</strong> não está disponível.
            </div>
          ) : (
            <>
              {/* General Error Notice */}
              {generalError && (
                <div className="p-3 bg-incorrect-tint border border-incorrect-text text-incorrect-text rounded-card font-sans text-xs">
                  {generalError}
                </div>
              )}

              {/* Tópico */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-topic"
                  className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                >
                  Tópico / Domínio
                </label>
                <input
                  id="edit-topic"
                  data-testid="edit-topic-input"
                  type="text"
                  value={draft.topic || ''}
                  onChange={(e) => handleTextChange('topic', e.target.value)}
                  className="w-full p-2.5 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary"
                  placeholder="ex: relational data, core data concepts"
                />
                {errors.topic && (
                  <span className="font-mono text-xs text-incorrect-text">{errors.topic}</span>
                )}
              </div>

              {/* Caso de Estudo / Scenario Text (Opcional) */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-scenario"
                  className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center justify-between"
                >
                  <span>Contexto de Cenário (Opcional)</span>
                  <span className="text-[10px] text-text-tertiary lowercase">scenarioText</span>
                </label>
                <textarea
                  id="edit-scenario"
                  data-testid="edit-scenario-input"
                  rows={2}
                  value={draft.scenarioText || ''}
                  onChange={(e) => handleTextChange('scenarioText', e.target.value)}
                  className="w-full p-2.5 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary resize-y"
                  placeholder="Texto contextual de caso de estudo (se aplicável)"
                />
              </div>

              {/* Enunciado */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-question-text"
                  className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                >
                  Enunciado da Questão
                </label>
                <textarea
                  id="edit-question-text"
                  data-testid="edit-questiontext-input"
                  rows={3}
                  value={draft.questionText || ''}
                  onChange={(e) => handleTextChange('questionText', e.target.value)}
                  className="w-full p-2.5 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary resize-y"
                  placeholder="Digite o enunciado da questão..."
                />
                {errors.questionText && (
                  <span className="font-mono text-xs text-incorrect-text">{errors.questionText}</span>
                )}
              </div>

              {/* Imagem do Enunciado (Firebase Storage) */}
              <div className="flex flex-col gap-2.5 p-3.5 bg-surface-secondary/40 border border-border rounded-card">
                <div className="flex items-center justify-between">
                  <label className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary flex items-center gap-1.5">
                    <span>Imagem do Enunciado (Opcional)</span>
                    <span className="text-[10px] text-text-tertiary lowercase">storage</span>
                  </label>
                  {draft.imageUrl && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      data-testid="remove-image-button"
                      className="font-mono text-xs text-incorrect-text hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <span>Remover Imagem</span>
                    </button>
                  )}
                </div>

                {/* Preview da Imagem */}
                {draft.imageUrl && (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-2.5 bg-surface border border-border rounded-card">
                    <img
                      src={draft.imageUrl}
                      alt={draft.imageAlt || draft.questionText || 'Preview da imagem'}
                      data-testid="edit-image-preview"
                      className="max-h-36 max-w-full sm:max-w-xs object-contain rounded border border-border bg-bg"
                    />
                    <div className="flex flex-col gap-1 overflow-hidden flex-1">
                      <span className="font-mono text-[11px] text-text-secondary font-medium">
                        Imagem carregada no Storage
                      </span>
                      <span
                        className="font-mono text-[10px] text-text-tertiary truncate max-w-full"
                        title={draft.imageUrl}
                      >
                        {draft.imageUrl}
                      </span>
                    </div>
                  </div>
                )}

                {/* File Input & Trigger */}
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/png, image/jpeg, image/webp"
                    onChange={handleImageFileChange}
                    disabled={isUploadingImage || isSaving}
                    data-testid="image-file-input"
                    className="hidden"
                    id="question-image-upload-input"
                  />
                  <label
                    htmlFor="question-image-upload-input"
                    data-testid="upload-image-label"
                    className={`px-3 py-1.5 font-mono text-xs font-medium border rounded-badge transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      isUploadingImage
                        ? 'opacity-60 cursor-not-allowed bg-surface-secondary text-text-tertiary border-border'
                        : 'bg-surface text-text-primary border-border hover:bg-surface-secondary hover:border-text-secondary'
                    }`}
                  >
                    {isUploadingImage ? (
                      <>
                        <span className="animate-spin text-xs">⠋</span>
                        <span>Enviando para Storage...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4 text-text-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                        <span>{draft.imageUrl ? 'Substituir Imagem' : 'Selecionar Imagem (PNG, JPEG, WebP)'}</span>
                      </>
                    )}
                  </label>
                  <span className="font-mono text-[11px] text-text-tertiary">
                    Formatos: PNG, JPG, WebP
                  </span>
                </div>

                {imageUploadError && (
                  <span className="font-mono text-xs text-incorrect-text" data-testid="image-upload-error">
                    {imageUploadError}
                  </span>
                )}
              </div>

              {/* Sub-Editor: Single Choice & Multiple Choice */}
              {(isSingleChoice || isMultipleChoice) && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between pb-1 border-b border-border">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                      Alternativas & Gabarito
                    </span>
                    <span className="font-mono text-[11px] text-text-tertiary">
                      {isSingleChoice
                        ? 'Selecione exatamente 1 correta'
                        : `Múltipla escolha (${currentCorrectAnswers.length} marcadas)`}
                    </span>
                  </div>

                  {errors.options && (
                    <span className="font-mono text-xs text-incorrect-text">{errors.options}</span>
                  )}
                  {errors.correctAnswers && (
                    <span
                      data-testid="correct-answers-error"
                      className="font-mono text-xs text-incorrect-text font-semibold"
                    >
                      {errors.correctAnswers}
                    </span>
                  )}

                  <div className="flex flex-col gap-2.5">
                    {currentOptions.map((opt, idx) => {
                      const letter = String.fromCharCode(65 + idx);
                      const isCorrect = currentCorrectAnswers.includes(opt.id);
                      const optErr = errors[`options.${idx}.text`];

                      return (
                        <div
                          key={opt.id || idx}
                          data-testid={`edit-option-row-${idx}`}
                          className={`flex flex-col gap-1.5 p-3 rounded-card border transition-colors ${
                            isCorrect
                              ? 'border-text-primary/70 bg-surface-secondary/40'
                              : 'border-border bg-surface'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {/* Gabarito selection control */}
                            <label
                              className="cursor-pointer flex items-center justify-center shrink-0 p-1"
                              title={
                                isSingleChoice
                                  ? `Marcar opção ${letter} como resposta correta`
                                  : `Alternar opção ${letter} no gabarito`
                              }
                            >
                              <input
                                type={isSingleChoice ? 'radio' : 'checkbox'}
                                name="admin-correct-answer"
                                checked={isCorrect}
                                onChange={() => handleToggleCorrectAnswer(opt.id)}
                                className="w-4 h-4 accent-text-primary cursor-pointer"
                                data-testid={`correct-answer-toggle-${idx}`}
                              />
                            </label>

                            {/* Letter Badge */}
                            <div
                              className={`w-6 h-6 flex-shrink-0 flex items-center justify-center font-mono text-xs font-semibold border rounded-badge ${
                                isCorrect
                                  ? 'bg-text-primary text-bg border-text-primary'
                                  : 'bg-surface-secondary text-text-secondary border-border'
                              }`}
                            >
                              {letter}
                            </div>

                            {/* Option text input */}
                            <input
                              type="text"
                              data-testid={`option-text-input-${idx}`}
                              value={opt.text}
                              onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                              className="flex-1 p-2 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary"
                              placeholder={`Texto da alternativa ${letter}...`}
                            />

                            {/* ID badge */}
                            <span
                              className="font-mono text-[10px] text-text-tertiary shrink-0 hidden sm:inline"
                              title="ID único da opção"
                            >
                              #{opt.id}
                            </span>
                          </div>

                          {optErr && (
                            <span className="font-mono text-xs text-incorrect-text pl-14">
                              {optErr}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sub-Editor: Dropdown */}
              {isDropdown && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between pb-1 border-b border-border">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                      Lacunas & Gabarito (Dropdown)
                    </span>
                    <span className="font-mono text-[11px] text-text-tertiary">
                      {(draft as DropdownQuestion).slots?.length || 0} lacunas configuradas
                    </span>
                  </div>

                  {errors.slots && (
                    <span className="font-mono text-xs text-incorrect-text">{errors.slots}</span>
                  )}

                  <div className="flex flex-col gap-4">
                    {((draft as DropdownQuestion).slots || []).map((slot, sIdx) => {
                      const slotCorrectVal = (draft as DropdownQuestion).correctAnswers?.[slot.id];
                      const slotErr = errors[`correctAnswers.${slot.id}`];
                      const slotOptionsErr = errors[`slots.${sIdx}.options`];

                      return (
                        <div
                          key={slot.id || sIdx}
                          data-testid={`edit-slot-card-${sIdx}`}
                          className="flex flex-col gap-3 p-3.5 rounded-card border border-border bg-surface-secondary/20"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-xs font-semibold text-text-primary flex items-center gap-2">
                              <span className="px-1.5 py-0.5 rounded bg-surface-secondary border border-border text-text-secondary">
                                #{sIdx + 1}
                              </span>
                              <span>Lacuna #{sIdx + 1}</span>
                              <span className="text-[10px] text-text-tertiary font-normal">ID: {slot.id}</span>
                            </span>
                            <span className="font-mono text-[11px] text-text-tertiary">
                              Selecione a opção correta no rádio
                            </span>
                          </div>

                          {slotOptionsErr && (
                            <span className="font-mono text-xs text-incorrect-text">{slotOptionsErr}</span>
                          )}
                          {slotErr && (
                            <span data-testid={`slot-error-${sIdx}`} className="font-mono text-xs text-incorrect-text font-semibold">
                              {slotErr}
                            </span>
                          )}

                          {/* List of options for this slot */}
                          <div className="flex flex-col gap-2">
                            {slot.options.map((optText, oIdx) => {
                              const isSelectedCorrect = slotCorrectVal === optText && Boolean(optText);
                              const optErr = errors[`slots.${sIdx}.options.${oIdx}`];

                              return (
                                <div
                                  key={oIdx}
                                  data-testid={`edit-slot-${sIdx}-option-${oIdx}`}
                                  className={`flex flex-col gap-1 p-2 rounded border transition-colors ${
                                    isSelectedCorrect
                                      ? 'border-text-primary/70 bg-surface-secondary/60'
                                      : 'border-border bg-surface'
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <label
                                      className="cursor-pointer flex items-center justify-center shrink-0 p-1"
                                      title={`Marcar opção ${oIdx + 1} como gabarito da lacuna #${sIdx + 1}`}
                                    >
                                      <input
                                        type="radio"
                                        name={`dropdown-correct-${slot.id}`}
                                        checked={isSelectedCorrect}
                                        onChange={() => handleDropdownSelectCorrect(slot.id, optText)}
                                        className="w-4 h-4 accent-text-primary cursor-pointer"
                                        data-testid={`slot-${sIdx}-correct-toggle-${oIdx}`}
                                      />
                                    </label>

                                    <span className="font-mono text-xs text-text-tertiary w-6 text-center shrink-0">
                                      {oIdx + 1}.
                                    </span>

                                    <input
                                      type="text"
                                      data-testid={`slot-${sIdx}-option-input-${oIdx}`}
                                      value={optText}
                                      onChange={(e) => handleDropdownOptionChange(sIdx, oIdx, e.target.value)}
                                      className="flex-1 p-2 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary"
                                      placeholder={`Opção ${oIdx + 1}...`}
                                    />

                                    {isSelectedCorrect && (
                                      <span
                                        data-testid={`slot-${sIdx}-correct-badge-${oIdx}`}
                                        className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-text-primary text-bg shrink-0 hidden sm:inline-flex items-center gap-1"
                                      >
                                        GABARITO
                                      </span>
                                    )}
                                  </div>

                                  {isSelectedCorrect && (
                                    <span
                                      data-testid={`slot-${sIdx}-sync-notice-${oIdx}`}
                                      className="font-mono text-[11px] text-text-secondary pl-12 flex items-center gap-1"
                                    >
                                      <span className="text-text-primary font-bold">↳</span>
                                      <span>Gabarito sincronizado com o texto digitado</span>
                                    </span>
                                  )}

                                  {optErr && (
                                    <span className="font-mono text-xs text-incorrect-text pl-12">
                                      {optErr}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Slot Footer: Mirror of selected correct answer */}
                          <div
                            data-testid={`slot-${sIdx}-footer-mirror`}
                            className="mt-1 pt-2 border-t border-border/70 flex items-center justify-between font-mono text-xs"
                          >
                            <span className="text-text-secondary">Gabarito Atual da Lacuna #{sIdx + 1}:</span>
                            <span
                              data-testid={`slot-${sIdx}-correct-val-display`}
                              className={`font-semibold px-2 py-0.5 rounded ${
                                slotCorrectVal
                                  ? 'bg-surface text-text-primary border border-border'
                                  : 'text-incorrect-text bg-incorrect-tint border border-incorrect-text'
                              }`}
                            >
                              {slotCorrectVal ? `"${slotCorrectVal}"` : '(Nenhum selecionado)'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sub-Editor: Yes/No Grid */}
              {isYesNoGrid && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between pb-1 border-b border-border">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                      Afirmações & Julgamento (Yes / No)
                    </span>
                    <span className="font-mono text-[11px] text-text-tertiary">
                      {(draft as YesNoGridQuestion).statements?.length || 0} afirmações
                    </span>
                  </div>

                  {errors.statements && (
                    <span className="font-mono text-xs text-incorrect-text">{errors.statements}</span>
                  )}

                  <div className="flex flex-col gap-3">
                    {((draft as YesNoGridQuestion).statements || []).map((stmt, sIdx) => {
                      const choice = (draft as YesNoGridQuestion).correctAnswers?.[stmt.id];
                      const textErr = errors[`statements.${sIdx}.text`];
                      const choiceErr = errors[`correctAnswers.${stmt.id}`];

                      return (
                        <div
                          key={stmt.id || sIdx}
                          data-testid={`edit-statement-row-${sIdx}`}
                          className="flex flex-col gap-2 p-3 rounded-card border border-border bg-surface"
                        >
                          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="w-6 h-6 flex items-center justify-center font-mono text-xs font-semibold rounded bg-surface-secondary border border-border text-text-secondary">
                                {sIdx + 1}
                              </span>
                              <span className="font-mono text-[10px] text-text-tertiary shrink-0">
                                #{stmt.id}
                              </span>
                            </div>

                            {/* Statement text */}
                            <input
                              type="text"
                              data-testid={`statement-text-input-${sIdx}`}
                              value={stmt.text}
                              onChange={(e) => handleStatementTextChange(sIdx, e.target.value)}
                              className="flex-1 p-2 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary w-full"
                              placeholder={`Texto da afirmação #${sIdx + 1}...`}
                            />

                            {/* Yes / No Toggle buttons */}
                            <div className="flex items-center border border-border rounded-badge overflow-hidden shrink-0 self-end sm:self-center bg-surface-secondary/40">
                              <button
                                type="button"
                                data-testid={`statement-${sIdx}-toggle-yes`}
                                onClick={() => handleYesNoToggle(stmt.id, 'Yes')}
                                className={`px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                                  choice === 'Yes'
                                    ? 'bg-text-primary text-bg'
                                    : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                                }`}
                              >
                                Sim (Yes)
                              </button>
                              <button
                                type="button"
                                data-testid={`statement-${sIdx}-toggle-no`}
                                onClick={() => handleYesNoToggle(stmt.id, 'No')}
                                className={`px-3 py-1.5 font-mono text-xs font-semibold transition-colors border-l border-border cursor-pointer ${
                                  choice === 'No'
                                    ? 'bg-text-primary text-bg'
                                    : 'text-text-secondary hover:bg-surface-secondary hover:text-text-primary'
                                }`}
                              >
                                Não (No)
                              </button>
                            </div>
                          </div>

                          {textErr && (
                            <span className="font-mono text-xs text-incorrect-text pl-8">
                              {textErr}
                            </span>
                          )}
                          {choiceErr && (
                            <span
                              data-testid={`statement-choice-error-${sIdx}`}
                              className="font-mono text-xs text-incorrect-text font-semibold pl-8"
                            >
                              {choiceErr}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sub-Editor: Drag and Drop */}
              {isDragDrop && (
                <div className="flex flex-col gap-5">
                  {/* Section 1: Draggable Items */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between pb-1 border-b border-border">
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                        1. Itens / Opções Arrastáveis (Items)
                      </span>
                      <span className="font-mono text-[11px] text-text-tertiary">
                        {(draft as DragDropQuestion).items?.length || 0} itens
                      </span>
                    </div>

                    {errors.items && (
                      <span className="font-mono text-xs text-incorrect-text">{errors.items}</span>
                    )}

                    <div className="flex flex-col gap-2.5">
                      {((draft as DragDropQuestion).items || []).map((item, iIdx) => {
                        const itemErr = errors[`items.${iIdx}.text`];

                        return (
                          <div
                            key={item.id || iIdx}
                            data-testid={`edit-drag-item-row-${iIdx}`}
                            className="flex flex-col gap-1 p-2.5 rounded-card border border-border bg-surface"
                          >
                            <div className="flex items-center gap-3">
                              <span className="font-mono text-xs text-text-tertiary select-none" aria-hidden="true">
                                ⋮⋮
                              </span>
                              <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-secondary border border-border text-text-secondary shrink-0">
                                Item #{iIdx + 1}
                              </span>

                              <input
                                type="text"
                                data-testid={`drag-item-input-${iIdx}`}
                                value={item.text}
                                onChange={(e) => handleDragItemTextChange(iIdx, e.target.value)}
                                className="flex-1 p-2 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary"
                                placeholder={`Texto do item #${iIdx + 1}...`}
                              />

                              <span
                                className="font-mono text-[10px] text-text-tertiary shrink-0 hidden sm:inline"
                                title="ID do item"
                              >
                                #{item.id}
                              </span>
                            </div>

                            {itemErr && (
                              <span className="font-mono text-xs text-incorrect-text pl-10">
                                {itemErr}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 2: Targets and Gabarito Mapping */}
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between pb-1 border-b border-border">
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
                        2. Áreas de Destino & Mapeamento de Gabarito (Targets)
                      </span>
                      <span className="font-mono text-[11px] text-text-tertiary">
                        {(draft as DragDropQuestion).targets?.length || 0} destinos
                      </span>
                    </div>

                    {errors.targets && (
                      <span className="font-mono text-xs text-incorrect-text">{errors.targets}</span>
                    )}

                    <div className="flex flex-col gap-3">
                      {((draft as DragDropQuestion).targets || []).map((target, tIdx) => {
                        const mappedItemId = (draft as DragDropQuestion).correctMapping?.[target.id] || '';
                        const targetErr = errors[`targets.${tIdx}.label`];
                        const mappingErr = errors[`correctMapping.${target.id}`];

                        return (
                          <div
                            key={target.id || tIdx}
                            data-testid={`edit-drag-target-row-${tIdx}`}
                            className="flex flex-col gap-2.5 p-3 rounded-card border border-border bg-surface-secondary/20"
                          >
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-mono text-xs px-2 py-0.5 rounded bg-surface-secondary border border-border text-text-secondary">
                                  Destino #{tIdx + 1}
                                </span>
                                <span className="font-mono text-[10px] text-text-tertiary">
                                  #{target.id}
                                </span>
                              </div>

                              <div className="flex-1 w-full">
                                <input
                                  type="text"
                                  data-testid={`drag-target-label-input-${tIdx}`}
                                  value={target.label}
                                  onChange={(e) => handleDragTargetLabelChange(tIdx, e.target.value)}
                                  className="w-full p-2 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary"
                                  placeholder={`Rótulo / Descrição do destino #${tIdx + 1}...`}
                                />
                              </div>
                            </div>

                            {/* Mapeamento de Gabarito (Select Item) */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 pt-2 border-t border-border/60">
                              <label
                                htmlFor={`drag-mapping-select-${target.id}`}
                                className="font-mono text-xs font-semibold text-text-secondary shrink-0"
                              >
                                Item Correto (Gabarito):
                              </label>
                              <select
                                id={`drag-mapping-select-${target.id}`}
                                data-testid={`drag-target-mapping-select-${tIdx}`}
                                value={mappedItemId}
                                onChange={(e) => handleDragMappingChange(target.id, e.target.value)}
                                className={`flex-1 w-full p-2 font-sans text-sm bg-surface border rounded-badge cursor-pointer appearance-none outline-none transition-colors ${
                                  mappedItemId
                                    ? 'border-text-primary bg-surface text-text-primary'
                                    : 'border-border text-text-tertiary'
                                }`}
                              >
                                <option value="">-- Selecione o item correspondente --</option>
                                {((draft as DragDropQuestion).items || []).map((item, iIdx) => (
                                  <option key={item.id || iIdx} value={item.id}>
                                    [{item.id}] {item.text || `(Item #${iIdx + 1} sem texto)`}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {targetErr && (
                              <span className="font-mono text-xs text-incorrect-text">
                                {targetErr}
                              </span>
                            )}
                            {mappingErr && (
                              <span
                                data-testid={`drag-mapping-error-${tIdx}`}
                                className="font-mono text-xs text-incorrect-text font-semibold"
                              >
                                {mappingErr}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Explicação / Justificativa */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-explanation"
                  className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary"
                >
                  Explicação / Justificativa Pedagógica
                </label>
                <textarea
                  id="edit-explanation"
                  data-testid="edit-explanation-input"
                  rows={3}
                  value={draft.explanation || ''}
                  onChange={(e) => handleTextChange('explanation', e.target.value)}
                  className="w-full p-2.5 bg-surface border border-border rounded-badge font-sans text-sm text-text-primary focus:outline-none focus:border-text-primary focus:ring-1 focus:ring-text-primary resize-y"
                  placeholder="Justificativa do gabarito e conceitos avaliados..."
                />
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-surface-secondary/40 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            data-testid="edit-modal-cancel-button"
            className="px-4 py-2 font-mono text-xs font-semibold text-text-secondary hover:text-text-primary bg-surface border border-border hover:border-text-secondary rounded-badge transition-colors disabled:opacity-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || isLoading || !isSupportedType}
            data-testid="edit-modal-save-button"
            className="px-4 py-2 font-mono text-xs font-semibold text-bg bg-text-primary hover:bg-text-primary/90 border border-text-primary rounded-badge transition-all disabled:opacity-50 cursor-pointer flex items-center gap-2"
          >
            {isSaving ? (
              <>
                <span className="animate-spin text-xs">⠋</span>
                <span>Salvando...</span>
              </>
            ) : (
              'Salvar Alterações'
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
