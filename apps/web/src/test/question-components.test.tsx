import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { SingleChoiceQuestion } from '../components/questions/SingleChoiceQuestion';
import { MultipleChoiceQuestion } from '../components/questions/MultipleChoiceQuestion';
import { DropdownQuestion } from '../components/questions/DropdownQuestion';
import { YesNoGridQuestion } from '../components/questions/YesNoGridQuestion';
import { DragAndDropQuestion } from '../components/questions/DragAndDropQuestion';
import type {
  SingleChoiceQuestion as SingleChoiceType,
  MultipleChoiceQuestion as MultipleChoiceType,
  DropdownQuestion as DropdownType,
  YesNoGridQuestion as YesNoGridType,
  DragDropQuestion as DragDropType,
} from '@zenith-cert/shared';

describe('Question Components Suite (5 Question Types)', () => {
  it('renders and interacts with SingleChoiceQuestion', () => {
    const question: SingleChoiceType = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Azure SQL é PaaS.',
      questionText: 'Qual opção é um banco relacional gerenciado?',
      options: [
        { id: 'opt1', text: 'Azure SQL Database' },
        { id: 'opt2', text: 'Azure Blob Storage' },
      ],
      correctAnswers: ['opt1'],
    };

    const handleChange = vi.fn();
    render(<SingleChoiceQuestion question={question} value="opt1" onChange={handleChange} />);

    expect(screen.getByText('Azure SQL Database')).toBeInTheDocument();
    expect(screen.getByText('Azure Blob Storage')).toBeInTheDocument();

    const secondOption = screen.getByText('Azure Blob Storage');
    fireEvent.click(secondOption);
    expect(handleChange).toHaveBeenCalledWith('opt2');
  });

  it('renders and interacts with MultipleChoiceQuestion', () => {
    const question: MultipleChoiceType = {
      questionType: 'multiple_choice',
      certification: 'DP-900',
      topic: 'analytics workloads',
      explanation: 'Ambos são ferramentas analíticas.',
      questionText: 'Selecione duas ferramentas analíticas:',
      options: [
        { id: 'opt1', text: 'Azure Synapse Analytics' },
        { id: 'opt2', text: 'Azure Databricks' },
        { id: 'opt3', text: 'Azure Table Storage' },
      ],
      correctAnswers: ['opt1', 'opt2'],
    };

    const handleChange = vi.fn();
    render(<MultipleChoiceQuestion question={question} value={['opt1']} onChange={handleChange} />);

    expect(screen.getByText(/SELECIONE 2 RESPOSTAS/i)).toBeInTheDocument();

    const secondOption = screen.getByText('Azure Databricks');
    fireEvent.click(secondOption);
    expect(handleChange).toHaveBeenCalledWith(['opt1', 'opt2']);
  });

  it('renders minimalist feedback in MultipleChoiceQuestion without text badges, with opaque green for unmarked correct', () => {
    const question: MultipleChoiceType = {
      questionType: 'multiple_choice',
      certification: 'DP-900',
      topic: 'analytics workloads',
      explanation: 'Explicacao',
      questionText: 'Selecione duas ferramentas:',
      options: [
        { id: 'opt1', text: 'Opção A (Correta e Marcada)' },
        { id: 'opt2', text: 'Opção B (Correta e Não Marcada)' },
        { id: 'opt3', text: 'Opção C (Incorreta e Marcada)' },
        { id: 'opt4', text: 'Opção D (Incorreta e Não Marcada)' },
      ],
      correctAnswers: ['opt1', 'opt2'],
    };

    // User selected opt1 (correct) and opt3 (incorrect)
    render(
      <MultipleChoiceQuestion
        question={question}
        value={['opt1', 'opt3']}
        showFeedback={true}
      />
    );

    // 1. Check that text badges "✔ Correto" and "✖ Incorreto" are NOT present
    expect(screen.queryByText(/Correto/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Incorreto/i)).not.toBeInTheDocument();
    expect(screen.queryByText('✔')).not.toBeInTheDocument();
    expect(screen.queryByText('✖')).not.toBeInTheDocument();

    // 2. Option A (Marked & Correct): Success border & container
    const optACard = screen.getByText('Opção A (Correta e Marcada)').closest('[role="checkbox"]');
    expect(optACard).toHaveClass('border-success');
    expect(optACard).toHaveClass('bg-success-container');
    expect(optACard).not.toHaveClass('opacity-85');

    // 3. Option B (Unmarked & Correct): Success border & container with subtle opacity
    const optBCard = screen.getByText('Opção B (Correta e Não Marcada)').closest('[role="checkbox"]');
    expect(optBCard).toHaveClass('border-success');
    expect(optBCard).toHaveClass('bg-success-container');
    expect(optBCard).toHaveClass('opacity-85');

    // 4. Option C (Marked & Incorrect): Error border & container
    const optCCard = screen.getByText('Opção C (Incorreta e Marcada)').closest('[role="checkbox"]');
    expect(optCCard).toHaveClass('border-error');
    expect(optCCard).toHaveClass('bg-error-container');
    expect(optCCard).not.toHaveClass('opacity-85');

    // 5. Option D (Unmarked & Incorrect): Neutral default, not colored
    const optDCard = screen.getByText('Opção D (Incorreta e Não Marcada)').closest('[role="checkbox"]');
    expect(optDCard).not.toHaveClass('border-success');
    expect(optDCard).not.toHaveClass('border-error');
    expect(optDCard).not.toHaveClass('opacity-85');
  });

  it('renders minimalist feedback in SingleChoiceQuestion without text badges, with opaque green for unmarked correct', () => {
    const question: SingleChoiceType = {
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Explicacao',
      questionText: 'Qual opção?',
      options: [
        { id: 'opt1', text: 'Opção Correta' },
        { id: 'opt2', text: 'Opção Incorreta Marcada' },
      ],
      correctAnswers: ['opt1'],
    };

    // User selected opt2 (wrong answer)
    render(
      <SingleChoiceQuestion
        question={question}
        value="opt2"
        showFeedback={true}
      />
    );

    // No text badges
    expect(screen.queryByText(/Correto/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Incorreto/i)).not.toBeInTheDocument();

    // Selected wrong answer uses error border & container
    const opt2Card = screen.getByText('Opção Incorreta Marcada').closest('[role="radio"]');
    expect(opt2Card).toHaveClass('border-error');
    expect(opt2Card).toHaveClass('bg-error-container');
    expect(opt2Card).not.toHaveClass('opacity-85');

    // Unselected correct answer uses success border & container with subtle opacity
    const opt1Card = screen.getByText('Opção Correta').closest('[role="radio"]');
    expect(opt1Card).toHaveClass('border-success');
    expect(opt1Card).toHaveClass('bg-success-container');
    expect(opt1Card).toHaveClass('opacity-85');
  });

  it('renders and interacts with DropdownQuestion', () => {
    const question: DropdownType = {
      questionType: 'dropdown',
      certification: 'DP-900',
      topic: 'core data concepts',
      explanation: 'ETL carrega depois de transformar.',
      questionText: 'O processo de ETL requer ___.',
      slots: [
        {
          id: 'slot1',
          options: ['esquema idêntico', 'transformação antes da carga'],
        },
      ],
      correctAnswers: {
        slot1: 'transformação antes da carga',
      },
    };

    const handleChange = vi.fn();
    render(<DropdownQuestion question={question} value={{}} onChange={handleChange} />);

    expect(screen.getByLabelText(/Lacuna #1/i)).toBeInTheDocument();
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'transformação antes da carga' } });

    expect(handleChange).toHaveBeenCalledWith({
      slot1: 'transformação antes da carga',
    });
  });

  it('renders and interacts with YesNoGridQuestion', () => {
    const question: YesNoGridType = {
      questionType: 'yes_no_grid',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Normalização reduz redundâncias.',
      questionText: 'Julgue as afirmações:',
      statements: [
        { id: 's1', text: 'Normalização elimina redundâncias em tabelas relacionais.' },
      ],
      correctAnswers: {
        s1: 'Yes',
      },
    };

    const handleChange = vi.fn();
    render(<YesNoGridQuestion question={question} value={{}} onChange={handleChange} />);

    expect(screen.getByText(/Normalização elimina redundâncias/i)).toBeInTheDocument();
    const simButton = screen.getByRole('button', { name: 'Sim' });
    fireEvent.click(simButton);

    expect(handleChange).toHaveBeenCalledWith({ s1: 'Yes' });
  });

  it('renders and interacts with DragAndDropQuestion', () => {
    const question: DragDropType = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Cosmos DB suporta chave-valor e documentos.',
      questionText: 'Associe as APIs aos modelos:',
      items: [
        { id: 'i1', text: 'API Core (SQL)' },
        { id: 'i2', text: 'API MongoDB' },
      ],
      targets: [
        { id: 't1', label: 'Documentos JSON' },
        { id: 't2', label: 'Protocolo MongoDB nativo' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i2',
      },
    };

    const handleChange = vi.fn();
    render(<DragAndDropQuestion question={question} value={{}} onChange={handleChange} />);

    expect(screen.getByText('API Core (SQL)')).toBeInTheDocument();
    expect(screen.getByText('Documentos JSON')).toBeInTheDocument();

    // Test accessible keyboard interaction: Click/select item chip
    const chip = screen.getByText('API Core (SQL)');
    fireEvent.click(chip);

    // Confirm slot (shows clickable prompt and cursor-pointer when item is selected)
    const slotPrompt = screen.getAllByText(/Clique aqui para alocar a opção selecionada/i)[0];
    const slotContainer = slotPrompt.closest('div');
    expect(slotContainer).toHaveClass('cursor-pointer');
    fireEvent.click(slotPrompt);

    expect(handleChange).toHaveBeenCalledWith({ t1: 'i1' });

  });

  it('handles item removal and feedback state in DragAndDropQuestion', () => {
    const question: DragDropType = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Cosmos DB suporta chave-valor e documentos.',
      questionText: 'Associe as APIs aos modelos:',
      items: [
        { id: 'i1', text: 'API Core (SQL)' },
        { id: 'i2', text: 'API MongoDB' },
      ],
      targets: [
        { id: 't1', label: 'Documentos JSON' },
        { id: 't2', label: 'Protocolo MongoDB nativo' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i2',
      },
    };

    const handleChange = vi.fn();
    const { rerender } = render(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1' }}
        onChange={handleChange}
      />
    );

    // Shows that the assigned item in the pool has the opaque reserved placeholder without "Alocado" text
    expect(screen.queryByText('Alocado')).not.toBeInTheDocument();
    const poolPlaceholder = screen.getAllByText('API Core (SQL)')[0].closest('div');
    expect(poolPlaceholder).toHaveClass('opacity-35');

    // The assigned item inside the target slot is draggable and has cursor-grab affordance
    const assignedChip = screen.getAllByText('API Core (SQL)')[1].closest('div');
    expect(assignedChip).toHaveClass('cursor-grab');

    // Remove button removes assigned item from slot
    const removeBtn = screen.getByTitle('Remover resposta');
    fireEvent.click(removeBtn);
    expect(handleChange).toHaveBeenCalledWith({});


    // Rerender with feedback mode active
    rerender(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i2' }} // wrong answer
        showFeedback={true}
      />
    );

    // Shows correct answer hints in feedback mode for both slots
    expect(screen.getAllByText(/Correto:/i).length).toBe(2);
  });

  it('supports target-to-target swap and pool-to-target ejection via accessible selection', () => {
    const question: DragDropType = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Explicação de swap',
      questionText: 'Associe as APIs:',
      items: [
        { id: 'i1', text: 'Item 1' },
        { id: 'i2', text: 'Item 2' },
      ],
      targets: [
        { id: 't1', label: 'Slot 1' },
        { id: 't2', label: 'Slot 2' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i2',
      },
    };

    const handleChange = vi.fn();
    // Test Target-to-Target Swap: Slot 1 has Item 1, Slot 2 has Item 2
    const { rerender } = render(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1', t2: 'i2' }}
        onChange={handleChange}
      />
    );

    // Select Item 1 from Slot 1
    const item1InSlot = screen.getAllByText('Item 1')[1];
    fireEvent.click(item1InSlot);

    // Click Item 2 in Slot 2 to trigger target-to-target swap
    const item2InSlot = screen.getAllByText('Item 2')[1];
    fireEvent.click(item2InSlot);

    // Expect swapped assignments: t1 has i2, t2 has i1
    expect(handleChange).toHaveBeenCalledWith({
      t1: 'i2',
      t2: 'i1',
    });

    // Test Pool-to-Target Ejection: Slot 1 has Item 1, Item 2 is in Pool
    handleChange.mockClear();
    rerender(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1' }}
        onChange={handleChange}
      />
    );

    // Select Item 2 from pool
    const item2InPool = screen.getByText('Item 2');
    fireEvent.click(item2InPool);

    // Click Slot 1 occupied by Item 1 -> Ejects Item 1 and assigns Item 2
    const slot1Item = screen.getAllByText('Item 1')[1];
    fireEvent.click(slot1Item);

    expect(handleChange).toHaveBeenCalledWith({
      t1: 'i2',
    });
  });

  it('allows allocating a single source item to multiple targets when M > N (targets > items) or allowReuse is enabled', () => {
    const question: DragDropType = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'relational data',
      explanation: 'Item 1 é utilizado no Slot 1 e no Slot 3.',
      questionText: 'Associe os tipos aos cenários:',
      items: [
        { id: 'i1', text: 'Opção A (Reutilizável)' },
        { id: 'i2', text: 'Opção B' },
      ],
      targets: [
        { id: 't1', label: 'Destino 1' },
        { id: 't2', label: 'Destino 2' },
        { id: 't3', label: 'Destino 3' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i2',
        t3: 'i1',
      },
    };

    const handleChange = vi.fn();
    const { rerender } = render(
      <DragAndDropQuestion
        question={question}
        value={{}}
        onChange={handleChange}
      />
    );

    // Step 1: Assign Opção A to Destino 1
    fireEvent.click(screen.getByText('Opção A (Reutilizável)'));
    const slot1Prompt = screen.getAllByText(/Clique aqui para alocar a opção selecionada/i)[0];
    fireEvent.click(slot1Prompt);
    expect(handleChange).toHaveBeenCalledWith({ t1: 'i1' });

    // Step 2: Opção A remains active in the pool (not exhausted because M > N)
    handleChange.mockClear();
    rerender(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1' }}
        onChange={handleChange}
      />
    );

    // Opção A is present in pool AND in Destino 1
    const opcaoAInstances = screen.getAllByText('Opção A (Reutilizável)');
    expect(opcaoAInstances.length).toBe(2);
    // The pool instance is active and not disabled/opacity-35
    const poolChip = opcaoAInstances[0].closest('div');
    expect(poolChip).toHaveClass('cursor-grab');

    // Step 3: Assign Opção B to Destino 2
    fireEvent.click(screen.getByText('Opção B'));
    const slot2Prompt = screen.getAllByText(/Clique aqui para alocar a opção selecionada/i)[0];
    fireEvent.click(slot2Prompt);
    expect(handleChange).toHaveBeenCalledWith({ t1: 'i1', t2: 'i2' });

    // Step 4: Assign Opção A to Destino 3
    handleChange.mockClear();
    rerender(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1', t2: 'i2' }}
        onChange={handleChange}
      />
    );

    const poolOpcaoA = screen.getAllByText('Opção A (Reutilizável)')[0];
    fireEvent.click(poolOpcaoA);
    const slot3Prompt = screen.getByText(/Clique aqui para alocar a opção selecionada/i);
    fireEvent.click(slot3Prompt);
    expect(handleChange).toHaveBeenCalledWith({ t1: 'i1', t2: 'i2', t3: 'i1' });

    // Step 5: Test removing one slot without affecting other slot holding the same item
    handleChange.mockClear();
    rerender(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1', t2: 'i2', t3: 'i1' }}
        onChange={handleChange}
      />
    );

    // Click remove button on Slot 1
    const removeButtons = screen.getAllByTitle('Remover resposta');
    expect(removeButtons.length).toBe(3);
    fireEvent.click(removeButtons[0]);

    // Only t1 is removed, t2 and t3 remain
    expect(handleChange).toHaveBeenCalledWith({
      t2: 'i2',
      t3: 'i1',
    });
  });

  it('allows dragging an allocated item from slot back to origin pool to unassign it', () => {
    const question: DragDropType = {
      questionType: 'drag_and_drop',
      certification: 'DP-900',
      topic: 'non-relational data',
      explanation: 'Cosmos DB',
      questionText: 'Associe as APIs:',
      items: [
        { id: 'i1', text: 'Item 1' },
        { id: 'i2', text: 'Item 2' },
      ],
      targets: [
        { id: 't1', label: 'Slot 1' },
        { id: 't2', label: 'Slot 2' },
      ],
      correctMapping: {
        t1: 'i1',
        t2: 'i2',
      },
    };

    const handleChange = vi.fn();
    render(
      <DragAndDropQuestion
        question={question}
        value={{ t1: 'i1', t2: 'i2' }}
        onChange={handleChange}
      />
    );

    // Item 1 in Slot 1
    const assignedItem1 = screen.getAllByText('Item 1')[1].closest('div')!;
    const poolTitle = screen.getByText('Opções Disponíveis');
    const poolContainer = poolTitle.closest('div')!.parentElement!;

    const origGetBoundingClientRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      if (this === poolContainer) {
        return {
          top: 100,
          bottom: 400,
          left: 50,
          right: 450,
          width: 400,
          height: 300,
          x: 50,
          y: 100,
          toJSON: () => {},
        } as DOMRect;
      }
      if (this === assignedItem1) {
        return {
          top: 100,
          bottom: 150,
          left: 500,
          right: 900,
          width: 400,
          height: 50,
          x: 500,
          y: 100,
          toJSON: () => {},
        } as DOMRect;
      }
      return {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0,
        width: 0,
        height: 0,
        x: 0,
        y: 0,
        toJSON: () => {},
      } as DOMRect;
    };

    try {
      act(() => {
        fireEvent.mouseDown(assignedItem1, { clientX: 600, clientY: 120, button: 0, buttons: 1 });
      });
      act(() => {
        fireEvent.mouseMove(assignedItem1, { clientX: 590, clientY: 120, button: 0, buttons: 1 });
      });
      act(() => {
        fireEvent.mouseMove(assignedItem1, { clientX: 200, clientY: 200, button: 0, buttons: 1 });
      });
      act(() => {
        fireEvent.mouseUp(assignedItem1, { clientX: 200, clientY: 200, button: 0, buttons: 0 });
      });

      // Only t1 was returned, t2 remains
      expect(handleChange).toHaveBeenCalledWith({
        t2: 'i2',
      });
    } finally {
      HTMLElement.prototype.getBoundingClientRect = origGetBoundingClientRect;
    }
  });
});




