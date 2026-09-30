import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  isValidatedOrNotReview,
  getExamDefinition,
  type Question,
} from '@zenith-cert/shared';
import { generateExamSet } from '../hooks/useQuestions';
import { createExamConfig } from '../lib/navigation';
import { ExamDetailScreen } from '../screens/ExamDetailScreen';
import { CustomExamModal } from '../components/ui/CustomExamModal';

describe('Exam Validation & Review Filter Feature', () => {
  const dp700 = getExamDefinition('DP-700')!;

  const sampleQuestions: Question[] = [
    {
      id: 'q-normal-unverified',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Normal question without flags',
      explanation: 'Explanation',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
      needsReview: false,
      verifiedByAdmin: false,
    },
    {
      id: 'q-verified-clean',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Verified question without review flag',
      explanation: 'Explanation',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
      needsReview: false,
      verifiedByAdmin: true,
    },
    {
      id: 'q-needs-review-unverified',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Question flagged for review and unverified',
      explanation: 'Explanation',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
      needsReview: true,
      verifiedByAdmin: false,
    },
    {
      id: 'q-needs-review-verified',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Question flagged for review despite being verified',
      explanation: 'Explanation',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
      needsReview: true,
      verifiedByAdmin: true,
    },
    {
      id: 'q-undefined-flags',
      questionType: 'single_choice',
      certification: 'DP-700',
      topic: 'Ingest and transform data',
      questionText: 'Legacy question with undefined flags',
      explanation: 'Explanation',
      options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
      correctAnswers: ['a'],
    },
  ];

  describe('Pure Function: isValidatedOrNotReview', () => {
    it('strictly excludes any question with needsReview === true, even if verifiedByAdmin is true', () => {
      expect(isValidatedOrNotReview(sampleQuestions[2])).toBe(false); // needsReview: true, verifiedByAdmin: false
      expect(isValidatedOrNotReview(sampleQuestions[3])).toBe(false); // needsReview: true, verifiedByAdmin: true
    });

    it('includes questions that are verified by admin and not marked for review', () => {
      expect(isValidatedOrNotReview(sampleQuestions[1])).toBe(true); // verifiedByAdmin: true, needsReview: false
    });

    it('includes questions that are not marked for review (needsReview === false or undefined)', () => {
      expect(isValidatedOrNotReview(sampleQuestions[0])).toBe(true); // needsReview: false, verifiedByAdmin: false
      expect(isValidatedOrNotReview(sampleQuestions[4])).toBe(true); // undefined flags
    });
  });

  describe('Exam Set Generation: generateExamSet', () => {
    it('excludes all questions marked for review when onlyValidated is true', () => {
      const result = generateExamSet(sampleQuestions, {
        certification: 'DP-700',
        mode: 'study',
        count: 10,
        onlyValidated: true,
        shuffle: false,
      });

      expect(result.examQuestions.length).toBe(3);
      const questionIds = result.examQuestions.map((q) => q.id);
      expect(questionIds).toContain('q-normal-unverified');
      expect(questionIds).toContain('q-verified-clean');
      expect(questionIds).toContain('q-undefined-flags');
      expect(questionIds).not.toContain('q-needs-review-unverified');
      expect(questionIds).not.toContain('q-needs-review-verified');
    });

    it('includes all questions when onlyValidated is false or omitted', () => {
      const result = generateExamSet(sampleQuestions, {
        certification: 'DP-700',
        mode: 'study',
        count: 10,
        onlyValidated: false,
        shuffle: false,
      });

      expect(result.examQuestions.length).toBe(5);
      const questionIds = result.examQuestions.map((q) => q.id);
      expect(questionIds).toContain('q-needs-review-unverified');
      expect(questionIds).toContain('q-needs-review-verified');
    });
  });

  describe('Config Builder: createExamConfig', () => {
    it('adds onlyValidated: true when option is passed for official mode', () => {
      const config = createExamConfig(dp700, 'official', { onlyValidated: true });
      expect(config.onlyValidated).toBe(true);
      expect(config.mode).toBe('official');
    });

    it('adds onlyValidated: true when option is passed for study and custom mode', () => {
      const studyConfig = createExamConfig(dp700, 'study', { onlyValidated: true });
      expect(studyConfig.onlyValidated).toBe(true);

      const customConfig = createExamConfig(dp700, 'custom', {
        topic: 'ingest-and-transform',
        count: 10,
        onlyValidated: true,
      });
      expect(customConfig.onlyValidated).toBe(true);
    });

    it('omits onlyValidated when option is false or not provided', () => {
      const config = createExamConfig(dp700, 'official');
      expect(config.onlyValidated).toBeUndefined();
    });
  });

  describe('UI Component: ExamDetailScreen', () => {
    it('renders global and inline onlyValidated checkboxes', () => {
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          onStartExam={vi.fn()}
          onReturnHub={vi.fn()}
        />
      );

      expect(screen.getByTestId('filter-only-validated-toggle')).toBeInTheDocument();
      expect(screen.getByTestId('custom-only-validated-checkbox')).toBeInTheDocument();
      expect(
        screen.getAllByText('Apenas questões validadas ou não marcadas para revisão').length
      ).toBeGreaterThanOrEqual(2);
    });

    it('passes onlyValidated: true when global toggle is checked before starting official mode', () => {
      const onStartExam = vi.fn();
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const toggle = screen.getByTestId('filter-only-validated-toggle');
      fireEvent.click(toggle);

      const officialBtn = screen.getByTestId('start-official-mode-btn');
      fireEvent.click(officialBtn);

      expect(onStartExam).toHaveBeenCalledWith({
        mode: 'official',
        timeLimitMinutes: 90,
        certification: 'DP-700',
        count: 45,
        onlyValidated: true,
      });
    });

    it('passes onlyValidated: true when inline checkbox is checked before starting custom mode', () => {
      const onStartExam = vi.fn();
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const customCheckbox = screen.getByTestId('custom-only-validated-checkbox');
      fireEvent.click(customCheckbox);

      const customBtn = screen.getByTestId('start-custom-mode-btn');
      fireEvent.click(customBtn);

      expect(onStartExam).toHaveBeenCalledWith({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        topic: null,
        count: 45,
        onlyValidated: true,
      });
    });

    it('does NOT pass onlyValidated when checkbox is unchecked', () => {
      const onStartExam = vi.fn();
      render(
        <ExamDetailScreen
          exam={dp700}
          questions={sampleQuestions}
          onStartExam={onStartExam}
          onReturnHub={vi.fn()}
        />
      );

      const studyBtn = screen.getByTestId('start-study-mode-btn');
      fireEvent.click(studyBtn);

      expect(onStartExam).toHaveBeenCalledWith({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        count: 45,
      });
    });
  });

  describe('UI Component: CustomExamModal', () => {
    it('renders onlyValidated checkbox and submits onlyValidated: true when selected', () => {
      const onSubmit = vi.fn();
      render(
        <CustomExamModal
          isOpen={true}
          onClose={vi.fn()}
          onSubmit={onSubmit}
          exam={dp700}
          questions={sampleQuestions}
        />
      );

      const checkbox = screen.getByTestId('custom-modal-only-validated');
      expect(checkbox).toBeInTheDocument();
      expect(
        screen.getByText('Apenas questões validadas ou não marcadas para revisão')
      ).toBeInTheDocument();

      fireEvent.click(checkbox);

      const submitBtn = screen.getByRole('button', { name: /Iniciar Simulado/i });
      fireEvent.click(submitBtn);

      expect(onSubmit).toHaveBeenCalledWith({
        certification: 'DP-700',
        topic: 'all',
        count: 45,
        mode: 'official',
        onlyValidated: true,
      });
    });

    it('submits onlyValidated: false when checkbox is left unchecked', () => {
      const onSubmit = vi.fn();
      render(
        <CustomExamModal
          isOpen={true}
          onClose={vi.fn()}
          onSubmit={onSubmit}
          exam={dp700}
          questions={sampleQuestions}
        />
      );

      const submitBtn = screen.getByRole('button', { name: /Iniciar Simulado/i });
      fireEvent.click(submitBtn);

      expect(onSubmit).toHaveBeenCalledWith({
        certification: 'DP-700',
        topic: 'all',
        count: 45,
        mode: 'official',
        onlyValidated: false,
      });
    });
  });
});
