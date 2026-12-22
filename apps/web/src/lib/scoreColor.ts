/**
 * Utilitário centralizado para cor semântica de pontuação / taxa de acerto.
 * Regra do Design System:
 *  - >= 70% -> success
 *  - < 70%  -> warning-text (amarelo-ouro, nunca vermelho)
 */
export const PASSING_THRESHOLD = 70;

export function isPassingScore(score: number): boolean {
  return score >= PASSING_THRESHOLD;
}

export function getScoreTextClass(score: number): string {
  return isPassingScore(score) ? 'text-success' : 'text-warning-text';
}

export function getScoreContainerClass(score: number): string {
  return isPassingScore(score)
    ? 'bg-success-container text-success-on-container'
    : 'bg-warning-container text-warning-on-container';
}
