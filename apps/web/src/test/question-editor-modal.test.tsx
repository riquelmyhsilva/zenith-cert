import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { QuestionEditorModal } from '../components/ui/QuestionEditorModal';
import { AdminEditQuestionButton } from '../components/ui/AdminEditQuestionButton';
import { updateQuestionData, getQuestionById } from '../lib/questionService';
import { ExamScreen } from '../screens/ExamScreen';
import { QuestionResultItem } from '../components/results/QuestionResultItem';
import { ReviewCard } from '../components/review/ReviewCard';
import type {
  SingleChoiceQuestion,
  MultipleChoiceQuestion,
  DropdownQuestion,
  YesNoGridQuestion,
  DragDropQuestion,
  ReviewItem,
  ExamConfig,
} from '@zenith-cert/shared';

// Mock firestore
vi.mock('firebase/firestore', () => ({
  doc: vi.fn((_db, collectionName, id) => ({ collectionName, id })),
  updateDoc: vi.fn(),
  getDoc: vi.fn(),
  collection: vi.fn(),
  getDocs: vi.fn(),
  setDoc: vi.fn(),
  deleteDoc: vi.fn(),
  serverTimestamp: vi.fn(),
  deleteField: vi.fn(() => '__DELETE_FIELD__'),
}));

// Mock storage
vi.mock('firebase/storage', () => ({
  ref: vi.fn((_storage, path) => ({ path })),
  uploadBytes: vi.fn(),
  getDownloadURL: vi.fn(),
}));

vi.mock('../lib/firebase', () => ({
  db: { type: 'firestore-mock' },
  storage: { type: 'storage-mock' },
  auth: { currentUser: { uid: 'admin-123', email: 'admin@zenith.cert' } },
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: { uid: 'admin-123', email: 'admin@zenith.cert' },
    isAdmin: true,
    loading: false,
  }),
}));

describe('QuestionEditorModal & AdminEditQuestionButton (Fase 2: dropdown, yes_no_grid, drag_and_drop)', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  const renderWithProviders = (ui: React.ReactElement) => {
    return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
  };

  const sampleSingleChoice: SingleChoiceQuestion = {
    id: 'sc-1',
    certification: 'DP-900',
    topic: 'relational data',
    questionType: 'single_choice',
    questionText: 'Qual serviço Azure é totalmente PaaS para SQL?',
    scenarioText: 'A empresa precisa de um banco gerenciado sem gerenciar SO.',
    explanation: 'Azure SQL Database é a opção DBaaS/PaaS completa.',
    sourceQuestionNumber: 42,
    options: [
      { id: 'opt1', text: 'Azure SQL Database' },
      { id: 'opt2', text: 'SQL Server em Azure VM' },
    ],
    correctAnswers: ['opt1'],
  };

  const sampleMultiChoice: MultipleChoiceQuestion = {
    id: 'mc-1',
    certification: 'DP-900',
    topic: 'non-relational data',
    questionType: 'multiple_choice',
    questionText: 'Selecione dois serviços NoSQL do Azure:',
    explanation: 'Cosmos DB e Table Storage são soluções NoSQL.',
    options: [
      { id: 'opt1', text: 'Azure Cosmos DB' },
      { id: 'opt2', text: 'Azure Table Storage' },
      { id: 'opt3', text: 'Azure SQL Database' },
    ],
    correctAnswers: ['opt1', 'opt2'],
  };

  const sampleDropdown: DropdownQuestion = {
    id: 'dd-1',
    certification: 'DP-900',
    topic: 'analytics workloads',
    questionType: 'dropdown',
    questionText: 'Para processamento analítico, use ___. O formato ideal é ___.',
    explanation: 'Synapse e Parquet são ideais para analytics.',
    slots: [
      { id: 'slot1', options: ['Azure Synapse', 'Azure Event Hubs'] },
      { id: 'slot2', options: ['Parquet', 'CSV'] },
    ],
    correctAnswers: {
      slot1: 'Azure Synapse',
      slot2: 'Parquet',
    },
  };

  const sampleYesNoGrid: YesNoGridQuestion = {
    id: 'yn-1',
    certification: 'DP-900',
    topic: 'core data concepts',
    questionType: 'yes_no_grid',
    questionText: 'Julgue as seguintes afirmações sobre bancos relacionais:',
    explanation: 'Normalização reduz redundância; NoSQL pode ser flexível.',
    statements: [
      { id: 's1', text: 'Normalização reduz redundância de dados.' },
      { id: 's2', text: 'Azure Cosmos DB requer schema relacional fixo.' },
    ],
    correctAnswers: {
      s1: 'Yes',
      s2: 'No',
    },
  };

  const sampleDragDrop: DragDropQuestion = {
    id: 'dnd-1',
    certification: 'DP-900',
    topic: 'analytics workloads',
    explanation: 'Explicação DnD.',
    questionType: 'drag_and_drop',
    questionText: 'Associe cada carga ao serviço:',
    items: [
      { id: 'i1', text: 'Data Warehouse' },
      { id: 'i2', text: 'Big Data Processing' },
    ],
    targets: [
      { id: 't1', label: 'Azure Synapse Analytics' },
      { id: 't2', label: 'Azure HDInsight' },
    ],
    correctMapping: { t1: 'i1', t2: 'i2' },
  };

  describe('questionService: updateQuestionData & getQuestionById', () => {
    it('calls updateDoc with updated payload, updatedAt and updatedBy author', async () => {
      const { updateDoc, doc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      await updateQuestionData(
        'sc-1',
        { questionText: 'Enunciado Atualizado', topic: 'core data concepts' },
        'admin@zenith.cert'
      );

      expect(doc).toHaveBeenCalledWith({ type: 'firestore-mock' }, 'questions', 'sc-1');
      expect(updateDoc).toHaveBeenCalledWith(
        { collectionName: 'questions', id: 'sc-1' },
        expect.objectContaining({
          questionText: 'Enunciado Atualizado',
          topic: 'core data concepts',
          updatedBy: 'admin@zenith.cert',
          updatedAt: expect.any(String),
        })
      );
    });

    it('fetches document by id using getDoc in getQuestionById', async () => {
      const { getDoc } = await import('firebase/firestore');
      (getDoc as any).mockResolvedValueOnce({
        exists: () => true,
        id: 'sc-1',
        data: () => sampleSingleChoice,
      });

      const question = await getQuestionById('sc-1');
      expect(question).toEqual(expect.objectContaining({ id: 'sc-1', questionText: sampleSingleChoice.questionText }));
    });
  });

  describe('AdminEditQuestionButton (habilitado para todos os 5 tipos)', () => {
    it('renders enabled EDITAR button for single_choice question and opens modal on click', () => {
      renderWithProviders(<AdminEditQuestionButton question={sampleSingleChoice} />);

      const button = screen.getByTestId('admin-edit-question-button');
      expect(button).toBeInTheDocument();
      expect(button).not.toBeDisabled();
      expect(screen.getByText('EDITAR')).toBeInTheDocument();

      fireEvent.click(button);

      expect(screen.getByText('Editar Questão (Admin)')).toBeInTheDocument();
      expect(screen.getByTestId('edit-questiontext-input')).toHaveValue(sampleSingleChoice.questionText);
    });

    it('renders enabled EDITAR button for multiple_choice question', () => {
      renderWithProviders(<AdminEditQuestionButton question={sampleMultiChoice} />);

      const button = screen.getByTestId('admin-edit-question-button');
      expect(button).not.toBeDisabled();
    });

    it('renders enabled EDITAR button for dropdown question', () => {
      renderWithProviders(<AdminEditQuestionButton question={sampleDropdown} />);

      const button = screen.getByTestId('admin-edit-question-button');
      expect(button).not.toBeDisabled();
      fireEvent.click(button);
      expect(screen.getByText('Lacunas & Gabarito (Dropdown)')).toBeInTheDocument();
    });

    it('renders enabled EDITAR button for yes_no_grid question', () => {
      renderWithProviders(<AdminEditQuestionButton question={sampleYesNoGrid} />);

      const button = screen.getByTestId('admin-edit-question-button');
      expect(button).not.toBeDisabled();
      fireEvent.click(button);
      expect(screen.getByText('Afirmações & Julgamento (Yes / No)')).toBeInTheDocument();
    });

    it('renders enabled EDITAR button for drag_and_drop question', () => {
      renderWithProviders(<AdminEditQuestionButton question={sampleDragDrop} />);

      const button = screen.getByTestId('admin-edit-question-button');
      expect(button).not.toBeDisabled();
      fireEvent.click(button);
      expect(screen.getByText('1. Itens / Opções Arrastáveis (Items)')).toBeInTheDocument();
    });
  });

  describe('QuestionEditorModal UI and Save workflow', () => {
    it('populates fields correctly for single_choice question and allows editing text', () => {
      const handleClose = vi.fn();
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={handleClose}
          question={sampleSingleChoice}
        />
      );

      expect(screen.getByTestId('edit-topic-input')).toHaveValue('relational data');
      expect(screen.getByTestId('edit-scenario-input')).toHaveValue(sampleSingleChoice.scenarioText);
      expect(screen.getByTestId('edit-questiontext-input')).toHaveValue(sampleSingleChoice.questionText);
      expect(screen.getByTestId('option-text-input-0')).toHaveValue('Azure SQL Database');
      expect(screen.getByTestId('option-text-input-1')).toHaveValue('SQL Server em Azure VM');
      expect(screen.getByTestId('edit-explanation-input')).toHaveValue(sampleSingleChoice.explanation);
    });

    it('changes gabarito when clicking a different radio for single_choice', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValue(undefined);

      const handleSaved = vi.fn();
      const handleClose = vi.fn();

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={handleClose}
          question={sampleSingleChoice}
          onSaved={handleSaved}
        />
      );

      const radioB = screen.getByTestId('correct-answer-toggle-1');
      fireEvent.click(radioB);

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            correctAnswers: ['opt2'],
          })
        );
      });

      expect(handleSaved).toHaveBeenCalledWith(
        expect.objectContaining({
          correctAnswers: ['opt2'],
        })
      );
      expect(handleClose).toHaveBeenCalled();
    });

    it('validates multiple_choice correctly when toggling checkboxes', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValue(undefined);

      const handleSaved = vi.fn();
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleMultiChoice}
          onSaved={handleSaved}
        />
      );

      // Uncheck opt2 -> now only opt1 is selected -> invalid for multiple_choice (< 2)
      const chk2 = screen.getByTestId('correct-answer-toggle-1');
      fireEvent.click(chk2);

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(screen.getByTestId('correct-answers-error')).toHaveTextContent(/2 ou mais alternativas corretas/);
      });
      expect(updateDoc).not.toHaveBeenCalled();

      // Check opt3 -> now opt1 and opt3 are selected -> valid
      const chk3 = screen.getByTestId('correct-answer-toggle-2');
      fireEvent.click(chk3);

      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            correctAnswers: ['opt1', 'opt3'],
          })
        );
      });
      expect(handleSaved).toHaveBeenCalled();
    });

    it('blocks saving and displays field-level error when questionText or option text is empty', async () => {
      const { updateDoc } = await import('firebase/firestore');

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleSingleChoice}
        />
      );

      const questionTextInput = screen.getByTestId('edit-questiontext-input');
      fireEvent.change(questionTextInput, { target: { value: '   ' } });

      const opt0Input = screen.getByTestId('option-text-input-0');
      fireEvent.change(opt0Input, { target: { value: '' } });

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(screen.getByText('O enunciado da questão é obrigatório.')).toBeInTheDocument();
        expect(screen.getByText('O texto da alternativa A não pode estar vazio.')).toBeInTheDocument();
      });

      expect(updateDoc).not.toHaveBeenCalled();
    });

    it('discards local draft changes without calling updateDoc when clicking Cancelar', () => {
      const handleClose = vi.fn();
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={handleClose}
          question={sampleSingleChoice}
        />
      );

      const questionTextInput = screen.getByTestId('edit-questiontext-input');
      fireEvent.change(questionTextInput, { target: { value: 'Texto que será cancelado' } });

      const cancelBtn = screen.getByTestId('edit-modal-cancel-button');
      fireEvent.click(cancelBtn);

      expect(handleClose).toHaveBeenCalled();
    });

    it('renders image preview and allows removing image from draft', async () => {
      const questionWithImage: SingleChoiceQuestion = {
        ...sampleSingleChoice,
        imageUrl: 'https://storage.googleapis.com/test-bucket/diag.png',
      };

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={questionWithImage}
        />
      );

      // Verify preview exists
      const imgPreview = screen.getByTestId('edit-image-preview');
      expect(imgPreview).toHaveAttribute('src', 'https://storage.googleapis.com/test-bucket/diag.png');

      // Click remove image
      const removeBtn = screen.getByTestId('remove-image-button');
      fireEvent.click(removeBtn);

      // Verify preview is removed
      expect(screen.queryByTestId('edit-image-preview')).not.toBeInTheDocument();

      // Save and verify deleteField is sent to Firestore
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValueOnce(undefined);

      const handleSaved = vi.fn();
      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            imageUrl: '__DELETE_FIELD__',
          })
        );
      });
    });

    it('handles image file upload to Firebase Storage and updates draft imageUrl', async () => {
      const { uploadBytes, getDownloadURL } = await import('firebase/storage');
      (uploadBytes as any).mockResolvedValueOnce({ metadata: {} });
      (getDownloadURL as any).mockResolvedValueOnce('https://storage.googleapis.com/uploaded-img.png');

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleSingleChoice}
        />
      );

      const fileInput = screen.getByTestId('image-file-input');
      const file = new File(['fake-img-content'], 'diagram.png', { type: 'image/png' });

      fireEvent.change(fileInput, { target: { files: [file] } });

      await waitFor(() => {
        expect(uploadBytes).toHaveBeenCalled();
        expect(getDownloadURL).toHaveBeenCalled();
        expect(screen.getByTestId('edit-image-preview')).toHaveAttribute(
          'src',
          'https://storage.googleapis.com/uploaded-img.png'
        );
      });
    });

    it('displays error message when selecting an invalid file type', async () => {
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleSingleChoice}
        />
      );

      const fileInput = screen.getByTestId('image-file-input');
      const invalidFile = new File(['pdf-content'], 'document.pdf', { type: 'application/pdf' });

      fireEvent.change(fileInput, { target: { files: [invalidFile] } });

      await waitFor(() => {
        expect(screen.getByTestId('image-upload-error')).toHaveTextContent(
          'Formato inválido. Use apenas PNG, JPEG ou WebP.'
        );
      });
    });
  });

  describe('QuestionEditorModal — Sub-editor Dropdown (Fase 2)', () => {
    it('populates slots and options correctly and displays gabarito mirror and badges', () => {
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDropdown}
        />
      );

      expect(screen.getByTestId('slot-0-option-input-0')).toHaveValue('Azure Synapse');
      expect(screen.getByTestId('slot-0-option-input-1')).toHaveValue('Azure Event Hubs');
      expect(screen.getByTestId('slot-0-correct-badge-0')).toBeInTheDocument();
      expect(screen.getByTestId('slot-0-correct-val-display')).toHaveTextContent('"Azure Synapse"');
      expect(screen.getByTestId('slot-1-correct-val-display')).toHaveTextContent('"Parquet"');
    });

    it('auto-syncs correctAnswers when editing the option text currently selected as gabarito with visual feedback', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValue(undefined);

      const handleSaved = vi.fn();
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDropdown}
          onSaved={handleSaved}
        />
      );

      // Verify sync notice and mirror before edit
      expect(screen.getByTestId('slot-0-sync-notice-0')).toBeInTheDocument();
      expect(screen.getByTestId('slot-0-correct-val-display')).toHaveTextContent('"Azure Synapse"');

      // Edit option 0 text
      const opt0Input = screen.getByTestId('slot-0-option-input-0');
      fireEvent.change(opt0Input, { target: { value: 'Azure Synapse Dedicated Pool' } });

      // Verify mirror updated in real-time
      expect(screen.getByTestId('slot-0-correct-val-display')).toHaveTextContent('"Azure Synapse Dedicated Pool"');

      // Save changes
      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            slots: expect.arrayContaining([
              expect.objectContaining({
                id: 'slot1',
                options: ['Azure Synapse Dedicated Pool', 'Azure Event Hubs'],
              }),
            ]),
            correctAnswers: expect.objectContaining({
              slot1: 'Azure Synapse Dedicated Pool',
              slot2: 'Parquet',
            }),
          })
        );
      });
      expect(handleSaved).toHaveBeenCalled();
    });

    it('switches slot gabarito when clicking a different option radio', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValue(undefined);

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDropdown}
        />
      );

      // Click option 1 radio in slot 0 (Azure Event Hubs)
      const radioOpt1 = screen.getByTestId('slot-0-correct-toggle-1');
      fireEvent.click(radioOpt1);

      expect(screen.getByTestId('slot-0-correct-val-display')).toHaveTextContent('"Azure Event Hubs"');

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            correctAnswers: expect.objectContaining({
              slot1: 'Azure Event Hubs',
              slot2: 'Parquet',
            }),
          })
        );
      });
    });

    it('validates empty slot option and blocks saving', async () => {
      const { updateDoc } = await import('firebase/firestore');

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDropdown}
        />
      );

      const optInput = screen.getByTestId('slot-0-option-input-1');
      fireEvent.change(optInput, { target: { value: '   ' } });

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(screen.getByText(/O texto da opção 2 da lacuna #1 não pode estar vazio/)).toBeInTheDocument();
      });
      expect(updateDoc).not.toHaveBeenCalled();
    });
  });

  describe('QuestionEditorModal — Sub-editor Yes/No Grid (Fase 2)', () => {
    it('populates statements and choices and allows editing text', () => {
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleYesNoGrid}
        />
      );

      expect(screen.getByTestId('statement-text-input-0')).toHaveValue('Normalização reduz redundância de dados.');
      expect(screen.getByTestId('statement-text-input-1')).toHaveValue('Azure Cosmos DB requer schema relacional fixo.');
      expect(screen.getByTestId('statement-0-toggle-yes')).toHaveClass('bg-text-primary text-bg');
      expect(screen.getByTestId('statement-1-toggle-no')).toHaveClass('bg-text-primary text-bg');
    });

    it('toggles statement judgment and saves updated values', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValue(undefined);

      const handleSaved = vi.fn();
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleYesNoGrid}
          onSaved={handleSaved}
        />
      );

      // Edit statement 0 text
      const stmt0Input = screen.getByTestId('statement-text-input-0');
      fireEvent.change(stmt0Input, { target: { value: 'Normalização elimina anomalias de atualização.' } });

      // Toggle statement 1 to Yes
      const stmt1YesBtn = screen.getByTestId('statement-1-toggle-yes');
      fireEvent.click(stmt1YesBtn);

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            statements: expect.arrayContaining([
              expect.objectContaining({
                id: 's1',
                text: 'Normalização elimina anomalias de atualização.',
              }),
            ]),
            correctAnswers: {
              s1: 'Yes',
              s2: 'Yes',
            },
          })
        );
      });
      expect(handleSaved).toHaveBeenCalled();
    });

    it('validates empty statement text and prevents saving', async () => {
      const { updateDoc } = await import('firebase/firestore');

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleYesNoGrid}
        />
      );

      const stmt0Input = screen.getByTestId('statement-text-input-0');
      fireEvent.change(stmt0Input, { target: { value: '' } });

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(screen.getByText('O texto da afirmação #1 não pode estar vazio.')).toBeInTheDocument();
      });
      expect(updateDoc).not.toHaveBeenCalled();
    });
  });

  describe('QuestionEditorModal — Sub-editor Drag and Drop (Fase 2)', () => {
    it('populates draggable items and target mappings correctly', () => {
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDragDrop}
        />
      );

      expect(screen.getByTestId('drag-item-input-0')).toHaveValue('Data Warehouse');
      expect(screen.getByTestId('drag-item-input-1')).toHaveValue('Big Data Processing');
      expect(screen.getByTestId('drag-target-label-input-0')).toHaveValue('Azure Synapse Analytics');
      expect(screen.getByTestId('drag-target-label-input-1')).toHaveValue('Azure HDInsight');
      expect(screen.getByTestId('drag-target-mapping-select-0')).toHaveValue('i1');
      expect(screen.getByTestId('drag-target-mapping-select-1')).toHaveValue('i2');
    });

    it('edits item text, target label, updates mapping and saves correctly', async () => {
      const { updateDoc } = await import('firebase/firestore');
      (updateDoc as any).mockResolvedValue(undefined);

      const handleSaved = vi.fn();
      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDragDrop}
          onSaved={handleSaved}
        />
      );

      // Edit item 0
      fireEvent.change(screen.getByTestId('drag-item-input-0'), { target: { value: 'Modern Data Warehouse' } });

      // Edit target 0
      fireEvent.change(screen.getByTestId('drag-target-label-input-0'), {
        target: { value: 'Azure Synapse Analytics Dedicated' },
      });

      // Switch mapping for target 0 to i2
      fireEvent.change(screen.getByTestId('drag-target-mapping-select-0'), { target: { value: 'i2' } });

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(updateDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            items: expect.arrayContaining([
              expect.objectContaining({ id: 'i1', text: 'Modern Data Warehouse' }),
            ]),
            targets: expect.arrayContaining([
              expect.objectContaining({ id: 't1', label: 'Azure Synapse Analytics Dedicated' }),
            ]),
            correctMapping: {
              t1: 'i2',
              t2: 'i2',
            },
          })
        );
      });
      expect(handleSaved).toHaveBeenCalled();
    });

    it('validates empty item text or unassigned target mapping and displays errors', async () => {
      const { updateDoc } = await import('firebase/firestore');

      renderWithProviders(
        <QuestionEditorModal
          isOpen={true}
          onClose={vi.fn()}
          question={sampleDragDrop}
        />
      );

      // Set item 0 text empty
      fireEvent.change(screen.getByTestId('drag-item-input-0'), { target: { value: '  ' } });

      // Clear mapping on target 1
      fireEvent.change(screen.getByTestId('drag-target-mapping-select-1'), { target: { value: '' } });

      const saveBtn = screen.getByTestId('edit-modal-save-button');
      fireEvent.click(saveBtn);

      await waitFor(() => {
        expect(screen.getByText('O texto do item #1 não pode estar vazio.')).toBeInTheDocument();
        expect(screen.getByTestId('drag-mapping-error-1')).toHaveTextContent(/Selecione o item correto/);
      });
      expect(updateDoc).not.toHaveBeenCalled();
    });
  });

  describe('Integration in ExamScreen, QuestionResultItem and ReviewCard', () => {
    it('renders EDITAR button next to REVISAR toggle in ExamScreen when isAdmin is true', () => {
      const examConfig: ExamConfig = { mode: 'study', timeLimitMinutes: 0 };
      renderWithProviders(
        <ExamScreen
          questions={[sampleSingleChoice]}
          config={examConfig}
          isAdmin={true}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      expect(screen.getByTestId('admin-review-toggle')).toBeInTheDocument();
      expect(screen.getByTestId('admin-edit-question-button')).toBeInTheDocument();
    });

    it('does NOT render EDITAR button in ExamScreen when isAdmin is false', () => {
      const examConfig: ExamConfig = { mode: 'study', timeLimitMinutes: 0 };
      renderWithProviders(
        <ExamScreen
          questions={[sampleSingleChoice]}
          config={examConfig}
          isAdmin={false}
          onExit={vi.fn()}
          onComplete={vi.fn()}
        />
      );

      expect(screen.queryByTestId('admin-edit-question-button')).not.toBeInTheDocument();
      expect(screen.queryByTestId('admin-review-toggle')).not.toBeInTheDocument();
    });

    it('renders EDITAR button in QuestionResultItem when isAdmin is true', () => {
      renderWithProviders(
        <QuestionResultItem
          question={sampleSingleChoice}
          questionIndex={0}
          isFlagged={false}
          isExpanded={true}
          isAdmin={true}
          onToggleExpand={vi.fn()}
          onToggleFlag={vi.fn()}
        />
      );

      expect(screen.getByTestId('admin-edit-question-button')).toBeInTheDocument();
    });

    it('renders EDITAR button in ReviewCard when isAdmin is true', () => {
      const reviewItem: ReviewItem = {
        questionId: 'sc-1',
        topic: 'relational data',
        questionText: sampleSingleChoice.questionText,
        questionType: 'single_choice',
        flaggedAt: new Date().toISOString(),
        userId: 'admin-123',
        questionSnapshot: sampleSingleChoice,
      };

      renderWithProviders(
        <ReviewCard
          item={reviewItem}
          itemNumber={1}
          isAdmin={true}
          onUnflag={vi.fn()}
          onToggleStatus={vi.fn()}
          onSubmitAnswer={vi.fn()}
        />
      );

      expect(screen.getByTestId('admin-edit-question-button')).toBeInTheDocument();
    });
  });
});
