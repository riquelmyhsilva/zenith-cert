import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExamCard } from '../components/ui/ExamCard';
import { HubScreen } from '../screens/HubScreen';
import { getExamDefinition, type Question } from '@zenith-cert/shared';

// Mock auth, firestore and reviewService for HubScreen grid integration
vi.mock('../lib/firebase', () => ({
  auth: { currentUser: null },
  db: null,
}));

vi.mock('../hooks/useAuth', () => ({
  useAuth: () => ({
    user: null,
    isAdmin: false,
    loading: false,
  }),
}));

vi.mock('../lib/reviewService', () => ({
  fetchUserReviewItems: vi.fn().mockResolvedValue([]),
}));

describe('Tier 2: ExamCard Component', () => {
  const mockDp700Questions: Question[] = [
    {
      id: 'dp700-1',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Test Fabric 1',
      explanation: 'Explanation 1',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
    {
      id: 'dp700-2',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Monitor and optimize data analytics solutions',
      questionText: 'Test Fabric 2',
      explanation: 'Explanation 2',
      options: [{ id: 'a', text: 'Option A' }, { id: 'b', text: 'Option B' }],
      correctAnswers: ['a'],
    },
  ];

  it('TC-T2C-01: renders active DP-700 card with code, title, and minimalist layout', () => {
    const dp700 = getExamDefinition('DP-700')!;
    const onSelectExam = vi.fn();

    render(
      <ExamCard
        exam={dp700}
        questions={mockDp700Questions}
        onSelectExam={onSelectExam}
      />
    );

    expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
    expect(screen.getByText('DP-700')).toBeInTheDocument();
    expect(screen.queryByText('ATIVO')).toBeNull();
    expect(screen.getByText('Iniciar')).toBeInTheDocument();
  });

  it('TC-T2C-02: renders question count cleanly (bank total when available)', () => {
    const dp700 = getExamDefinition('DP-700')!;
    render(<ExamCard exam={dp700} questions={mockDp700Questions} />);

    expect(screen.getByText('2 questões')).toBeInTheDocument();
  });

  it('TC-T2C-03: asserts NO direct action or customize buttons exist on the card', () => {
    const dp700 = getExamDefinition('DP-700')!;
    render(<ExamCard exam={dp700} questions={mockDp700Questions} />);

    expect(screen.queryByTestId('start-official-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('start-study-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('customize-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('start-full-exam-btn-dp-700')).toBeNull();
    expect(screen.queryByTestId('start-debug-exam-btn')).toBeNull();
    expect(screen.queryByTestId('start-debug-exam-btn-dp-700')).toBeNull();
  });

  it('TC-T2C-04: clicking active card invokes onSelectExam with exam definition', () => {
    const dp700 = getExamDefinition('DP-700')!;
    const onSelectExam = vi.fn();

    render(<ExamCard exam={dp700} onSelectExam={onSelectExam} />);

    const card = screen.getByTestId('exam-card-dp-700');
    fireEvent.click(card);

    expect(onSelectExam).toHaveBeenCalledTimes(1);
    expect(onSelectExam).toHaveBeenCalledWith(dp700);
  });

  it('TC-T2C-05: keyboard navigation (Enter and Space) on active card invokes onSelectExam', () => {
    const dp700 = getExamDefinition('DP-700')!;
    const onSelectExam = vi.fn();

    render(<ExamCard exam={dp700} onSelectExam={onSelectExam} />);

    const card = screen.getByTestId('exam-card-dp-700');
    fireEvent.keyDown(card, { key: 'Enter' });
    expect(onSelectExam).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(card, { key: ' ' });
    expect(onSelectExam).toHaveBeenCalledTimes(2);
  });

  it('TC-T2C-06: renders coming soon AZ-900 card with Em breve label', () => {
    const az900 = getExamDefinition('AZ-900')!;
    const onSelectExam = vi.fn();

    render(<ExamCard exam={az900} onSelectExam={onSelectExam} />);

    expect(screen.getByTestId('exam-card-az-900')).toBeInTheDocument();
    expect(screen.getByText('Azure Fundamentals')).toBeInTheDocument();
    expect(screen.getByText('AZ-900')).toBeInTheDocument();
    expect(screen.queryByText('EM PREPARAÇÃO')).toBeNull();
    expect(screen.getByText('Em breve')).toBeInTheDocument();
  });

  it('TC-T2C-07: clicking coming soon card does NOT invoke onSelectExam', () => {
    const az900 = getExamDefinition('AZ-900')!;
    const onSelectExam = vi.fn();

    render(<ExamCard exam={az900} onSelectExam={onSelectExam} />);

    const card = screen.getByTestId('exam-card-az-900');
    fireEvent.click(card);

    expect(onSelectExam).not.toHaveBeenCalled();
  });

  it('TC-T2C-08: renders clean editorial card without inline topic chip grid', () => {
    const dp700 = getExamDefinition('DP-700')!;
    render(<ExamCard exam={dp700} questions={mockDp700Questions} />);

    expect(screen.queryByText('Ingest and transform data')).toBeNull();
    expect(screen.getByText('2 questões')).toBeInTheDocument();
  });

  it('TC-T2C-09: renders cleanly without errors when questions array is empty or undefined', () => {
    const dp700 = getExamDefinition('DP-700')!;
    render(<ExamCard exam={dp700} questions={[]} />);

    expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();
    expect(screen.getByText('Fabric Data Engineer Associate')).toBeInTheDocument();
  });

  it('TC-T2C-10: HubScreen propagates onSelectExam when an active exam in the grid is clicked', () => {
    const onSelectExam = vi.fn();

    render(
      <HubScreen
        onSelectExam={onSelectExam}
        activeSession={null}
      />
    );

    // Verify cards are rendered
    expect(screen.getByTestId('exam-card-dp-900')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-dp-700')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-dp-600')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-ai-901')).toBeInTheDocument();
    expect(screen.getByTestId('exam-card-az-900')).toBeInTheDocument();

    // Click active card
    fireEvent.click(screen.getByTestId('exam-card-dp-700'));
    expect(onSelectExam).toHaveBeenCalledTimes(1);
    expect(onSelectExam).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'DP-700', status: 'active' })
    );
  });
});
