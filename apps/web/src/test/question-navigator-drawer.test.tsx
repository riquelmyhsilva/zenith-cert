import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QuestionNavigatorDrawer } from '../components/exam/QuestionNavigatorDrawer';

describe('QuestionNavigatorDrawer Component', () => {
  const defaultProps = {
    isOpen: true,
    onClose: vi.fn(),
    totalQuestions: 40,
    currentIndex: 0,
    userAnswers: { 0: 'a', 1: 'b' },
    flaggedQuestions: new Set([0, 3]),
    onSelectQuestion: vi.fn(),
  };

  it('renders all 40 question buttons in the grid', () => {
    render(<QuestionNavigatorDrawer {...defaultProps} />);

    expect(screen.getByRole('complementary', { name: 'Grade de Questões' })).toBeInTheDocument();
    expect(screen.getByText('Grade de Questões')).toBeInTheDocument();

    for (let i = 1; i <= 40; i++) {
      expect(screen.getByRole('button', { name: String(i) })).toBeInTheDocument();
    }
  });

  it('has adequate padding on the scroll container to prevent border and outline clipping', () => {
    const { container } = render(<QuestionNavigatorDrawer {...defaultProps} />);

    const scrollContainer = container.querySelector('.overflow-y-auto');
    expect(scrollContainer).toBeInTheDocument();
    // Verify padding and margin classes that prevent clipping of outline and border
    expect(scrollContainer).toHaveClass('-mx-2', 'px-2', 'py-2');

    const grid = scrollContainer?.querySelector('.grid');
    expect(grid).toBeInTheDocument();
    expect(grid).toHaveClass('grid-cols-5', 'gap-2');
  });

  it('applies the active primary style to the current question without clipping', () => {
    render(<QuestionNavigatorDrawer {...defaultProps} currentIndex={0} />);

    const currentButton = screen.getByRole('button', { name: '1' });
    expect(currentButton).toHaveClass('bg-primary-container', 'text-primary-text', 'border-[1.5px]', 'border-primary');
  });

  it('calls onSelectQuestion and onClose when a question button is clicked', () => {
    const onSelectQuestion = vi.fn();
    const onClose = vi.fn();

    render(
      <QuestionNavigatorDrawer
        {...defaultProps}
        onSelectQuestion={onSelectQuestion}
        onClose={onClose}
      />
    );

    const questionButton = screen.getByRole('button', { name: '5' });
    fireEvent.click(questionButton);

    expect(onSelectQuestion).toHaveBeenCalledWith(4);
    expect(onClose).toHaveBeenCalled();
  });

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn();
    render(<QuestionNavigatorDrawer {...defaultProps} onClose={onClose} />);

    const closeBtn = screen.getByRole('button', { name: 'Fechar grade' });
    fireEvent.click(closeBtn);

    expect(onClose).toHaveBeenCalled();
  });
});
