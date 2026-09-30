import React, { useState, useEffect } from 'react';
import {
  DndContext,
  useDraggable,
  useDroppable,
  DragStartEvent,
  DragEndEvent,
  DragOverlay,
  defaultDropAnimationSideEffects,
  DropAnimation,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  pointerWithin,
  rectIntersection,
} from '@dnd-kit/core';
import {
  getItemMaxUses,
  type DragDropQuestion as DragDropType,
} from '@zenith-cert/shared';

interface DragAndDropProps {
  question: DragDropType;
  value?: Record<string, string>; // { targetId: itemId }
  onChange?: (val: Record<string, string>) => void;
  showFeedback?: boolean;
}

interface DraggableChipProps {
  id: string;
  text: string;
  isKeyboardSelected: boolean;
  isClickTargetForSelected?: boolean;
  disabled?: boolean;
  inSlot?: boolean;
  slotLabel?: string;
  usageBadge?: string;
  onKeyboardSelect?: () => void;
  onRemove?: () => void;
}

const DraggableChip: React.FC<DraggableChipProps> = ({
  id,
  text,
  isKeyboardSelected,
  isClickTargetForSelected = false,
  disabled,
  inSlot = false,
  slotLabel,
  usageBadge,
  onKeyboardSelect,
  onRemove,
}) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id,
    disabled,
  });

  let cursorAndHoverStyle =
    'cursor-grab active:cursor-grabbing hover:border-border-strong hover:bg-surface-secondary border-border shadow-sm';

  if (disabled) {
    cursorAndHoverStyle = 'cursor-default opacity-80 border-border';
  } else if (isDragging) {
    cursorAndHoverStyle =
      'opacity-25 border-dashed border-border-strong bg-surface-secondary/40 cursor-grabbing scale-[0.98]';
  } else if (isKeyboardSelected) {
    cursorAndHoverStyle =
      'cursor-pointer outline outline-2 outline-text-primary bg-surface-secondary ring-2 ring-text-primary/20 border-text-primary';
  } else if (isClickTargetForSelected) {
    cursorAndHoverStyle =
      'cursor-pointer hover:border-text-primary hover:bg-surface-secondary hover:ring-2 hover:ring-text-primary/30 hover:scale-[1.01] border-border shadow-sm';
  }

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      tabIndex={disabled ? -1 : 0}
      onClick={(e) => {
        // Prevent click when dragging or clicking remove button
        if (e.defaultPrevented) return;
        onKeyboardSelect?.();
      }}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onKeyboardSelect?.();
        } else if (inSlot && (e.key === 'Backspace' || e.key === 'Delete')) {
          e.preventDefault();
          onRemove?.();
        }
      }}
      className={`flex items-center gap-3 p-3 bg-surface border rounded-card select-none transition-all duration-150 min-h-[44px] w-full ${cursorAndHoverStyle}`}
    >
      <span
        className={`font-mono text-sm select-none ${
          isDragging ? 'text-text-tertiary/40' : 'text-text-tertiary'
        }`}
        aria-hidden="true"
      >
        ⋮⋮
      </span>
      <span
        className={`font-sans text-sm flex-1 ${
          isDragging ? 'text-text-secondary' : 'text-text-primary font-normal'
        }`}
      >
        {text}
      </span>
      {usageBadge && (
        <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-secondary text-text-tertiary border border-border">
          {usageBadge}
        </span>
      )}
      {inSlot && !disabled && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove?.();
          }}
          className="text-text-tertiary hover:text-incorrect-text hover:bg-surface-secondary p-1 text-sm rounded leading-none transition-colors cursor-pointer"
          title="Remover resposta"
          aria-label={`Remover ${text}${slotLabel ? ` do slot ${slotLabel}` : ''}`}
        >
          ×
        </button>
      )}
    </div>
  );
};

interface DroppableSlotProps {
  targetId: string;
  label: string;
  assignedItem?: { id: string; text: string };
  expectedItem?: { id: string; text: string };
  isCorrect?: boolean;
  showFeedback?: boolean;
  isKeyboardActive?: boolean;
  isSelected?: boolean;
  isClickTargetForSelected?: boolean;
  isDraggingAny?: boolean;
  onSlotClick?: () => void;
  onRemove?: () => void;
  onKeyboardSelectAssigned?: () => void;
}

const DroppableSlot: React.FC<DroppableSlotProps> = ({
  targetId,
  label,
  assignedItem,
  expectedItem,
  isCorrect,
  showFeedback,
  isKeyboardActive,
  isSelected,
  isClickTargetForSelected,
  isDraggingAny,
  onSlotClick,
  onRemove,
  onKeyboardSelectAssigned,
}) => {
  const { isOver, setNodeRef } = useDroppable({
    id: targetId,
    disabled: showFeedback,
  });

  const isClickTarget = Boolean(isKeyboardActive && !assignedItem);

  let slotContainerStyle = 'border-dashed border-border-strong bg-surface';

  if (isDraggingAny && !isOver) {
    slotContainerStyle = 'border-dashed border-border-strong bg-surface/90 hover:border-text-secondary';
  }

  if (isOver) {
    slotContainerStyle =
      'border-solid border-text-primary bg-surface-secondary ring-2 ring-text-primary/20 scale-[1.01]';
  } else if (isClickTarget) {
    slotContainerStyle =
      'border-dashed border-text-primary/70 bg-surface-secondary/40 ring-1 ring-text-primary/20 cursor-pointer hover:border-solid hover:border-text-primary hover:bg-surface-secondary hover:ring-2 hover:ring-text-primary/30 hover:scale-[1.01] shadow-sm';
  } else if (assignedItem) {
    slotContainerStyle = 'border-solid border-border-strong/50 bg-surface-secondary/20';
  }

  if (showFeedback) {
    if (isCorrect) {
      slotContainerStyle = 'border-solid border-correct-text bg-correct-tint';
    } else {
      slotContainerStyle = 'border-solid border-incorrect-text bg-incorrect-tint';
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-sans text-sm font-medium text-text-primary">{label}</span>
      <div
        ref={setNodeRef}
        tabIndex={!assignedItem && !showFeedback ? 0 : -1}
        onClick={() => {
          if (!assignedItem) {
            onSlotClick?.();
          }
        }}
        onKeyDown={(e) => {
          if (!assignedItem && (e.key === ' ' || e.key === 'Enter')) {
            e.preventDefault();
            onSlotClick?.();
          }
        }}
        className={`min-h-[52px] border-1.5 rounded-card flex items-center justify-between p-1.5 transition-all duration-150 ${slotContainerStyle}`}
      >
        {assignedItem ? (
          <DraggableChip
            id={`slot-${targetId}`}
            text={assignedItem.text}
            disabled={showFeedback}
            isKeyboardSelected={Boolean(isSelected)}
            isClickTargetForSelected={isClickTargetForSelected}
            inSlot={true}
            slotLabel={label}
            onKeyboardSelect={onKeyboardSelectAssigned}
            onRemove={onRemove}
          />
        ) : (
          <span
            className={`font-sans text-xs italic px-3 py-2 select-none ${
              isOver || isClickTarget ? 'text-text-primary font-medium' : 'text-text-tertiary'
            }`}
          >
            {isOver
              ? 'Solte aqui para fixar a opção'
              : isClickTarget
              ? 'Clique aqui para alocar a opção selecionada'
              : 'Solte ou selecione o item aqui'}
          </span>
        )}
      </div>

      {showFeedback && !isCorrect && expectedItem && (
        <div className="font-mono text-xs text-correct-text mt-0.5 px-1">
          <strong>Correto:</strong> {expectedItem.text}
        </div>
      )}
    </div>
  );
};

interface DroppableOriginPoolProps {
  isDraggingFromSlot: boolean;
  isSelectedFromSlot: boolean;
  disabled?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}

const DroppableOriginPool: React.FC<DroppableOriginPoolProps> = ({
  isDraggingFromSlot,
  isSelectedFromSlot,
  disabled,
  onClick,
  children,
}) => {
  const { isOver, setNodeRef } = useDroppable({
    id: 'origin-pool',
    disabled,
  });

  return (
    <div
      ref={setNodeRef}
      onClick={onClick}
      className={`flex flex-col gap-3 p-3 rounded-card transition-all duration-150 ${
        isOver && isDraggingFromSlot
          ? 'bg-surface-secondary/70 border-2 border-dashed border-text-primary'
          : isSelectedFromSlot
          ? 'bg-surface-secondary/30 border-2 border-dashed border-border-strong cursor-pointer hover:border-text-primary hover:bg-surface-secondary/60'
          : 'bg-transparent border border-transparent'
      }`}
    >
      <div className="flex items-center justify-between pb-1 border-b border-border">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary">
          Opções Disponíveis
        </span>
        {isOver && isDraggingFromSlot ? (
          <span className="font-mono text-[11px] font-medium text-text-primary animate-pulse">
            Solte aqui para devolver ao repositório
          </span>
        ) : isSelectedFromSlot ? (
          <span className="font-mono text-[11px] font-medium text-text-primary">
            Clique aqui para devolver ao repositório
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5">
        {children}
      </div>
    </div>
  );
};

const dropAnimationConfig: DropAnimation = {
  sideEffects: defaultDropAnimationSideEffects({
    styles: {
      active: {
        opacity: '0.35',
      },
    },
  }),
  duration: 250,
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
};

interface KeyboardSelectionState {
  source: 'pool' | 'target';
  itemId: string;
  targetId?: string;
}

export const DragAndDropQuestion: React.FC<DragAndDropProps> = ({
  question,
  value = {},
  onChange,
  showFeedback = false,
}) => {
  const [selectedKeyboardSource, setSelectedKeyboardSource] = useState<KeyboardSelectionState | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  const mouseSensor = useSensor(MouseSensor, {
    activationConstraint: {
      distance: 4,
    },
  });
  const touchSensor = useSensor(TouchSensor, {
    activationConstraint: {
      delay: 150,
      tolerance: 5,
    },
  });

  const sensors = useSensors(mouseSensor, touchSensor);

  // Sync dragging state to body for consistent global grabbing cursor
  useEffect(() => {
    if (activeId) {
      document.body.classList.add('is-dragging');
    } else {
      document.body.classList.remove('is-dragging');
    }
    return () => {
      document.body.classList.remove('is-dragging');
    };
  }, [activeId]);

  const isDraggingFromSlot = Boolean(activeId && activeId.startsWith('slot-'));
  const isSelectedFromSlot = Boolean(selectedKeyboardSource && selectedKeyboardSource.source === 'target');

  const handleDragStart = (event: DragStartEvent) => {
    if (showFeedback) return;
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over || showFeedback) return;

    const activeIdStr = String(active.id);
    const overIdStr = String(over.id);

    const isFromSlot = activeIdStr.startsWith('slot-');
    const sourceTargetId = isFromSlot ? activeIdStr.replace('slot-', '') : undefined;
    const draggedItemId = isFromSlot ? value[sourceTargetId!] : activeIdStr;

    if (!draggedItemId) return;

    // Case 1: Dropped onto Origin Pool ('origin-pool')
    if (overIdStr === 'origin-pool') {
      if (isFromSlot && sourceTargetId) {
        const next = { ...value };
        delete next[sourceTargetId];
        onChange?.(next);
      }
      setSelectedKeyboardSource(null);
      return;
    }

    // Case 2: Dropped onto a Target Dropzone
    const destTargetId = overIdStr;
    const isTargetValid = question.targets.some((t) => t.id === destTargetId);
    if (!isTargetValid) return;

    const existingItemId = value[destTargetId];

    if (isFromSlot && sourceTargetId) {
      if (sourceTargetId === destTargetId) {
        setSelectedKeyboardSource(null);
        return;
      }

      const next = { ...value };
      if (existingItemId && existingItemId !== draggedItemId) {
        // Target-to-Target Swap: A goes to Target 2, B goes to Target 1
        next[destTargetId] = draggedItemId;
        next[sourceTargetId] = existingItemId;
      } else {
        // Direct Migration: A goes to Target 2, Target 1 becomes empty
        delete next[sourceTargetId];
        next[destTargetId] = draggedItemId;
      }

      onChange?.(next);
      setSelectedKeyboardSource(null);
      return;
    }

    // From Pool to Target Slot
    const next = { ...value };
    next[destTargetId] = draggedItemId;
    onChange?.(next);
    setSelectedKeyboardSource(null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
  };

  const handlePoolKeyboardSelect = (itemId: string) => {
    if (showFeedback) return;
    setSelectedKeyboardSource((prev) =>
      prev?.source === 'pool' && prev.itemId === itemId
        ? null
        : { source: 'pool', itemId }
    );
  };

  const handleAssignedKeyboardSelect = (targetId: string, itemId: string) => {
    if (showFeedback) return;

    if (selectedKeyboardSource) {
      // If an item is already selected, clicking another assigned slot triggers a swap or overwrite
      handleSlotConfirm(targetId);
      return;
    }

    setSelectedKeyboardSource({
      source: 'target',
      targetId,
      itemId,
    });
  };

  const handleSlotConfirm = (targetId: string) => {
    if (showFeedback || !selectedKeyboardSource) return;

    const { source, itemId, targetId: sourceTargetId } = selectedKeyboardSource;
    const existingItemId = value[targetId];

    if (source === 'target' && sourceTargetId) {
      if (sourceTargetId === targetId) {
        setSelectedKeyboardSource(null);
        return;
      }

      const next = { ...value };
      if (existingItemId) {
        // Swap
        next[targetId] = itemId;
        next[sourceTargetId] = existingItemId;
      } else {
        // Migrate
        delete next[sourceTargetId];
        next[targetId] = itemId;
      }
      onChange?.(next);
    } else {
      // Pool to target
      const next = { ...value };
      next[targetId] = itemId;
      onChange?.(next);
    }

    setSelectedKeyboardSource(null);
  };

  const handleRemoveSlot = (targetId: string) => {
    if (showFeedback) return;
    const next = { ...value };
    delete next[targetId];
    onChange?.(next);
    setSelectedKeyboardSource(null);
  };

  // Determine active item for DragOverlay
  let activeItemText = '';
  if (activeId) {
    if (activeId.startsWith('slot-')) {
      const tId = activeId.replace('slot-', '');
      const assignedId = value[tId];
      const found = question.items.find((i) => i.id === assignedId);
      activeItemText = found?.text || '';
    } else {
      const found = question.items.find((i) => i.id === activeId);
      activeItemText = found?.text || '';
    }
  }

  const customCollisionDetection = (args: Parameters<typeof pointerWithin>[0]) => {
    const pointerCollisions = pointerWithin(args);
    if (pointerCollisions.length > 0) {
      return pointerCollisions;
    }
    return rectIntersection(args);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={customCollisionDetection}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex flex-col gap-4">
        {/* Interaction Note */}
        <div className="font-mono text-xs text-text-secondary p-2.5 bg-surface-secondary border-l-2 border-border-strong rounded-r-badge">
          <strong>Instrução:</strong> Arraste o item até o slot correspondente ou selecione pelo teclado (Enter/Espaço) e confirme no slot. Itens alocados podem ser reposicionados ou trocados diretamente.
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Source Chips / Origin Pool */}
          <DroppableOriginPool
            disabled={showFeedback}
            isDraggingFromSlot={isDraggingFromSlot}
            isSelectedFromSlot={isSelectedFromSlot}
            onClick={() => {
              if (selectedKeyboardSource?.source === 'target' && selectedKeyboardSource.targetId) {
                handleRemoveSlot(selectedKeyboardSource.targetId);
              }
            }}
          >
            {question.items.map((item) => {
              const maxUses = getItemMaxUses(question, item);
              const usedCount = Object.values(value).filter((assignedId) => assignedId === item.id).length;
              const isExhausted = usedCount >= maxUses;
              const isSelected =
                selectedKeyboardSource?.source === 'pool' && selectedKeyboardSource.itemId === item.id;

              if (isExhausted) {
                // Consumed / Reserved placeholder in pool (opaque without "Alocado" text)
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 border border-dashed border-border/80 rounded-card bg-surface-secondary/25 select-none min-h-[44px] opacity-35 transition-opacity"
                  >
                    <span className="font-mono text-sm text-text-tertiary/40 select-none" aria-hidden="true">
                      ⋮⋮
                    </span>
                    <span className="font-sans text-sm text-text-tertiary flex-1 truncate">
                      {item.text}
                    </span>
                    {maxUses > 1 && maxUses < Infinity && (
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-surface-secondary text-text-tertiary/60 border border-border">
                        {usedCount}/{maxUses}
                      </span>
                    )}
                  </div>
                );
              }

              return (
                <DraggableChip
                  key={item.id}
                  id={item.id}
                  text={item.text}
                  usageBadge={maxUses > 1 && maxUses < Infinity ? `${usedCount}/${maxUses}` : undefined}
                  disabled={showFeedback}
                  isKeyboardSelected={isSelected}
                  onKeyboardSelect={() => handlePoolKeyboardSelect(item.id)}
                />
              );
            })}
          </DroppableOriginPool>

          {/* Target Slots */}
          <div className="flex flex-col gap-3 p-3">
            <div className="font-mono text-xs font-semibold uppercase tracking-wider text-text-secondary pb-1 border-b border-border">
              Área de Resposta
            </div>
            <div className="flex flex-col gap-4">
              {question.targets.map((target) => {
                const assignedItemId = value[target.id];
                const assignedItem = question.items.find((i) => i.id === assignedItemId);
                const expectedItemId = question.correctMapping?.[target.id];
                const expectedItem = question.items.find((i) => i.id === expectedItemId);
                const isCorrect = assignedItemId === expectedItemId;

                const isSelected =
                  selectedKeyboardSource?.source === 'target' &&
                  selectedKeyboardSource.targetId === target.id;
                const isClickTargetForSelected = Boolean(
                  selectedKeyboardSource &&
                    !(
                      selectedKeyboardSource.source === 'target' &&
                      selectedKeyboardSource.targetId === target.id
                    )
                );

                return (
                  <DroppableSlot
                    key={target.id}
                    targetId={target.id}
                    label={target.label}
                    assignedItem={assignedItem}
                    expectedItem={expectedItem}
                    isCorrect={isCorrect}
                    showFeedback={showFeedback}
                    isKeyboardActive={Boolean(selectedKeyboardSource)}
                    isSelected={isSelected}
                    isClickTargetForSelected={isClickTargetForSelected}
                    isDraggingAny={Boolean(activeId)}
                    onSlotClick={() => handleSlotConfirm(target.id)}
                    onRemove={() => handleRemoveSlot(target.id)}
                    onKeyboardSelectAssigned={() => {
                      if (assignedItemId) {
                        handleAssignedKeyboardSelect(target.id, assignedItemId);
                      }
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Drag Preview Overlay */}
        <DragOverlay dropAnimation={dropAnimationConfig}>
          {activeItemText ? (
            <div className="flex items-center gap-3 p-3 bg-surface border-2 border-text-primary rounded-card shadow-elevated cursor-grabbing select-none rotate-1 scale-[1.02] min-h-[44px] pointer-events-none transition-transform">
              <span className="font-mono text-sm text-text-tertiary select-none" aria-hidden="true">
                ⋮⋮
              </span>
              <span className="font-sans text-sm font-medium text-text-primary flex-1">
                {activeItemText}
              </span>
            </div>
          ) : null}
        </DragOverlay>
      </div>
    </DndContext>
  );
};
