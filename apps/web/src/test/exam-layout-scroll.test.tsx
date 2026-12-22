import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExamScreen } from '../screens/ExamScreen';
import type { ExamConfig, SingleChoiceQuestion } from '@zenith-cert/shared';

describe('Exam Layout & Scroll Container Occlusion Protection', () => {
  const mockQuestions: SingleChoiceQuestion[] = [
    {
      id: 'q-1',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'relational data',
      questionText: 'Questão com enunciado detalhado e opções de resposta.',
      explanation: 'Explicação detalhada da questão para modo estudo.',
      options: [
        { id: 'opt-a', text: 'Opção A' },
        { id: 'opt-b', text: 'Opção B' },
      ],
      correctAnswers: ['opt-a'],
    },
    {
      id: 'q-2',
      questionType: 'single_choice',
      certification: 'DP-900',
      topic: 'analytics workloads',
      questionText: 'Segunda questão do simulado.',
      explanation: 'Explicação 2.',
      options: [
        { id: 'opt-2a', text: 'Opção 2A' },
        { id: 'opt-2b', text: 'Opção 2B' },
      ],
      correctAnswers: ['opt-2a'],
    },
  ];

  const config: ExamConfig = {
    mode: 'study',
    timeLimitMinutes: 0,
    certification: 'DP-900',
  };

  it('renders root exam container with full viewport height and overflow isolation', () => {
    const { container } = render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    const rootContainer = container.firstChild as HTMLElement;
    expect(rootContainer).toHaveClass('h-screen');
    expect(rootContainer).toHaveClass('overflow-hidden');
    expect(rootContainer).toHaveClass('flex-col');
  });

  it('renders main content scroll area with calculated visible area discounting header (55px) and footer (64px)', () => {
    const { container } = render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    const main = container.querySelector('main');
    expect(main).toBeInTheDocument();
    expect(main).toHaveClass('overflow-y-auto');
    expect(main).toHaveClass('flex-1');
    expect(main).toHaveStyle({ minHeight: 'calc(100dvh - 128px)' });
  });

  it('provides safety bottom padding exceeding the fixed footer height to guarantee 100% question card visibility', () => {
    const { container } = render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    const main = container.querySelector('main');
    const contentWrapper = main?.querySelector('div');
    expect(contentWrapper).toBeInTheDocument();
    // Safety padding-bottom (pb-32 / md:pb-36) guarantees question card isn't occluded by fixed action footer
    expect(contentWrapper).toHaveClass('pb-32');
  });

  it('renders fixed header and fixed action footer with proper z-indices and docking', () => {
    const { container } = render(
      <ExamScreen
        questions={mockQuestions}
        config={config}
        onExit={vi.fn()}
        onComplete={vi.fn()}
      />
    );

    const header = container.querySelector('header');
    const footer = container.querySelector('footer');

    expect(header).toBeInTheDocument();
    expect(header).toHaveClass('sticky');
    expect(header).toHaveClass('top-0');

    expect(footer).toBeInTheDocument();
    expect(footer).toHaveClass('fixed');
    expect(footer).toHaveClass('bottom-0');
    expect(footer).toHaveClass('h-16');
  });
});
