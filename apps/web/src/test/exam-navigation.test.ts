import { describe, it, expect } from 'vitest';
import { getExamDefinition } from '@zenith-cert/shared';
import {
  parseExamSlug,
  formatExamSlug,
  buildExamUrl,
  buildAnalyticsUrl,
  buildReviewUrl,
  createExamConfig,
  resolveRoute,
} from '../lib/navigation';

describe('Tier 1: Navigation and Routing Helpers', () => {
  const dp700 = getExamDefinition('DP-700')!;
  const dp900 = getExamDefinition('DP-900')!;

  describe('parseExamSlug', () => {
    it('TC-T1-01: parses canonical lowercase slug for DP-700', () => {
      expect(parseExamSlug('/simulados/dp-700')).toBe('DP-700');
    });

    it('TC-T1-02: parses canonical lowercase slug for DP-600', () => {
      expect(parseExamSlug('/simulados/dp-600')).toBe('DP-600');
    });

    it('TC-T1-03: parses canonical lowercase slug for DP-900', () => {
      expect(parseExamSlug('/simulados/dp-900')).toBe('DP-900');
    });

    it('TC-T1-04: parses coming soon exam slugs (AZ-900)', () => {
      expect(parseExamSlug('/simulados/az-900')).toBe('AZ-900');
    });

    it('TC-T1-04b: parses canonical lowercase slug for AI-901', () => {
      expect(parseExamSlug('/simulados/ai-901')).toBe('AI-901');
    });

    it('TC-T1-05: handles uppercase slug case-insensitively', () => {
      expect(parseExamSlug('/simulados/DP-700')).toBe('DP-700');
    });

    it('TC-T1-06: handles mixed-case slug case-insensitively', () => {
      expect(parseExamSlug('/simulados/Dp-700')).toBe('DP-700');
    });

    it('TC-T1-07: handles uppercase prefix /SIMULADOS/', () => {
      expect(parseExamSlug('/SIMULADOS/dp-700')).toBe('DP-700');
    });

    it('TC-T1-08: handles single trailing slash', () => {
      expect(parseExamSlug('/simulados/dp-700/')).toBe('DP-700');
    });

    it('TC-T1-09: handles multiple trailing slashes', () => {
      expect(parseExamSlug('/simulados/dp-700///')).toBe('DP-700');
    });

    it('TC-T1-10: handles path with query parameters and hash fragments', () => {
      expect(parseExamSlug('/simulados/dp-700?tab=overview&mode=study#start')).toBe('DP-700');
    });

    it('TC-T1-11: returns null for base route without exam slug', () => {
      expect(parseExamSlug('/simulados')).toBeNull();
      expect(parseExamSlug('/simulados/')).toBeNull();
    });

    it('TC-T1-12: returns null for root and non-exam routes', () => {
      expect(parseExamSlug('/')).toBeNull();
      expect(parseExamSlug('/telemetria')).toBeNull();
      expect(parseExamSlug('/revisao')).toBeNull();
    });

    it('TC-T1-13: returns null for unknown/unregistered exam slugs', () => {
      expect(parseExamSlug('/simulados/unknown-cert-xyz')).toBeNull();
      expect(parseExamSlug('/simulados/12345')).toBeNull();
    });

    it('TC-T1-14: returns null for edge case empty, null, or undefined inputs', () => {
      expect(parseExamSlug('')).toBeNull();
      expect(parseExamSlug(null)).toBeNull();
      expect(parseExamSlug(undefined)).toBeNull();
    });

    it('TC-T1-15: handles paths without leading slashes gracefully', () => {
      expect(parseExamSlug('simulados/dp-700')).toBe('DP-700');
    });
  });

  describe('formatExamSlug', () => {
    it('TC-T1-16: formats uppercase exam IDs into lowercase slugs', () => {
      expect(formatExamSlug('DP-700')).toBe('dp-700');
      expect(formatExamSlug('DP-600')).toBe('dp-600');
      expect(formatExamSlug('AZ-900')).toBe('az-900');
    });

    it('TC-T1-17: trims whitespace around exam IDs', () => {
      expect(formatExamSlug('  DP-700  ')).toBe('dp-700');
    });

    it('TC-T1-18: handles empty, null, and undefined values', () => {
      expect(formatExamSlug('')).toBe('');
      expect(formatExamSlug(null)).toBe('');
      expect(formatExamSlug(undefined)).toBe('');
    });
  });

  describe('buildExamUrl', () => {
    it('TC-T1-19: builds canonical exam URLs from uppercase exam IDs', () => {
      expect(buildExamUrl('DP-700')).toBe('/simulados/dp-700');
      expect(buildExamUrl('dp-600')).toBe('/simulados/dp-600');
    });

    it('TC-T1-20: falls back to /simulados when ID is empty or undefined', () => {
      expect(buildExamUrl('')).toBe('/simulados');
      expect(buildExamUrl(null)).toBe('/simulados');
      expect(buildExamUrl(undefined)).toBe('/simulados');
    });
  });

  describe('createExamConfig', () => {
    it('TC-T1-21: builds official mode config with official counts and time limits for DP-700', () => {
      const config = createExamConfig(dp700, 'official');
      expect(config).toEqual({
        mode: 'official',
        timeLimitMinutes: 90,
        certification: 'DP-700',
        count: 45,
      });
    });

    it('TC-T1-22: builds official mode config with official counts and time limits for DP-900', () => {
      const config = createExamConfig(dp900, 'official');
      expect(config).toEqual({
        mode: 'official',
        timeLimitMinutes: 60,
        certification: 'DP-900',
        count: 40,
      });
    });

    it('TC-T1-23: builds study mode config with untimed duration (0 min)', () => {
      const config = createExamConfig(dp700, 'study');
      expect(config).toEqual({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        count: 45,
      });
    });

    it('TC-T1-24: builds custom mode config with specific topic filter and custom question count', () => {
      const config = createExamConfig(dp700, 'custom', {
        topic: 'ingest-and-transform',
        count: 15,
      });
      expect(config).toEqual({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        topic: 'ingest-and-transform',
        count: 15,
      });
    });

    it('TC-T1-25: builds custom mode config with topic "all" converted to null', () => {
      const config = createExamConfig(dp700, 'custom', {
        topic: 'all',
        count: 20,
      });
      expect(config).toEqual({
        mode: 'study',
        timeLimitMinutes: 0,
        certification: 'DP-700',
        topic: null,
        count: 20,
      });
    });

    it('TC-T1-26: builds custom timed mode when timeLimitMinutes is provided', () => {
      const config = createExamConfig(dp700, 'custom', {
        timeLimitMinutes: 60,
        count: 30,
      });
      expect(config).toEqual({
        mode: 'official',
        timeLimitMinutes: 60,
        certification: 'DP-700',
        count: 30,
      });
    });
  });

  describe('resolveRoute', () => {
    it('TC-T1-27: resolves root path and empty paths to hub', () => {
      expect(resolveRoute('/')).toEqual({ route: 'hub' });
      expect(resolveRoute('')).toEqual({ route: 'hub' });
      expect(resolveRoute(null)).toEqual({ route: 'hub' });
      expect(resolveRoute(undefined)).toEqual({ route: 'hub' });
    });

    it('TC-T1-28: resolves /simulados and /simulados/ to hub', () => {
      expect(resolveRoute('/simulados')).toEqual({ route: 'hub' });
      expect(resolveRoute('/simulados/')).toEqual({ route: 'hub' });
    });

    it('TC-T1-29: resolves valid exam slugs to exam-detail with uppercase examId', () => {
      expect(resolveRoute('/simulados/dp-700')).toEqual({
        route: 'exam-detail',
        examId: 'DP-700',
      });
      expect(resolveRoute('/simulados/DP-600/')).toEqual({
        route: 'exam-detail',
        examId: 'DP-600',
      });
    });

    it('TC-T1-30: resolves unrecognized exam slugs to hub fallback', () => {
      expect(resolveRoute('/simulados/unknown-exam-999')).toEqual({ route: 'hub' });
    });

    it('TC-T1-31: resolves /telemetria to analytics and /revisao to review', () => {
      expect(resolveRoute('/telemetria')).toEqual({ route: 'analytics' });
      expect(resolveRoute('/revisao')).toEqual({ route: 'review' });
      expect(resolveRoute('/TELEMETRIA/')).toEqual({ route: 'analytics' });
    });

    it('TC-T1-32: resolves scoped /telemetria/:examId and /revisao/:examId', () => {
      expect(resolveRoute('/telemetria/dp-900')).toEqual({ route: 'analytics', examId: 'DP-900' });
      expect(resolveRoute('/revisao/dp-900')).toEqual({ route: 'review', examId: 'DP-900' });
      expect(resolveRoute('/telemetria/DP-700/')).toEqual({ route: 'analytics', examId: 'DP-700' });
      expect(resolveRoute('/revisao/DP-600/')).toEqual({ route: 'review', examId: 'DP-600' });
      expect(resolveRoute('/telemetria?cert=dp-900')).toEqual({ route: 'analytics', examId: 'DP-900' });
    });
  });

  describe('buildAnalyticsUrl & buildReviewUrl', () => {
    it('TC-T1-33: builds canonical URLs for global and scoped analytics and review', () => {
      expect(buildAnalyticsUrl()).toBe('/telemetria');
      expect(buildAnalyticsUrl(null)).toBe('/telemetria');
      expect(buildAnalyticsUrl('DP-900')).toBe('/telemetria/dp-900');
      expect(buildAnalyticsUrl('dp-700')).toBe('/telemetria/dp-700');

      expect(buildReviewUrl()).toBe('/revisao');
      expect(buildReviewUrl(null)).toBe('/revisao');
      expect(buildReviewUrl('DP-900')).toBe('/revisao/dp-900');
      expect(buildReviewUrl('dp-700')).toBe('/revisao/dp-700');
    });
  });
});
