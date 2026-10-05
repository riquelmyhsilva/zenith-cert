import { describe, it, expect } from 'vitest';
import {
  EXAMS_REGISTRY,
  getExamDefinition,
  getActiveExams,
  matchQuestionTopic,
  computeExamTopicCounts,
  type ExamDefinition,
} from '@zenith-cert/shared';

describe('Exam Registry & Dynamic Topic Helpers', () => {
  it('contains DP-900, DP-700, DP-600, and AI-901 as active exams', () => {
    const active = getActiveExams();
    const activeIds = active.map((e) => e.id);
    expect(activeIds).toContain('DP-900');
    expect(activeIds).toContain('DP-700');
    expect(activeIds).toContain('DP-600');
    expect(activeIds).toContain('AI-901');
  });

  it('contains AZ-900 as coming_soon exam', () => {
    const az900 = getExamDefinition('AZ-900');
    expect(az900?.status).toBe('coming_soon');
  });

  it('retrieves DP-700 with official metadata and 4 topic definitions', () => {
    const dp700 = getExamDefinition('DP-700');
    expect(dp700).toBeDefined();
    expect(dp700?.title).toBe('Fabric Data Engineer Associate');
    expect(dp700?.officialConfig.questionCount).toBe(45);
    expect(dp700?.officialConfig.timeLimitMinutes).toBe(90);
    expect(dp700?.topics).toHaveLength(4);

    const topicLabels = dp700?.topics.map((t) => t.label);
    expect(topicLabels).toContain('Ingest and transform data');
    expect(topicLabels).toContain('Monitor and optimize data analytics solutions');
    expect(topicLabels).toContain('Design and implement data security and governance');
    expect(topicLabels).toContain('Design and implement a data analytics architecture');
  });

  it('retrieves DP-600 with official metadata and 4 topic definitions', () => {
    const dp600 = getExamDefinition('DP-600');
    expect(dp600).toBeDefined();
    expect(dp600?.provider).toBe('MICROSOFT FABRIC');
    expect(dp600?.title).toBe('Fabric Analytics Engineer Associate');
    expect(dp600?.officialConfig.questionCount).toBe(45);
    expect(dp600?.officialConfig.timeLimitMinutes).toBe(90);
    expect(dp600?.topics).toHaveLength(4);

    const topicLabels = dp600?.topics.map((t) => t.label);
    expect(topicLabels).toContain('Prepare and serve data');
    expect(topicLabels).toContain('Implement and manage semantic models');
    expect(topicLabels).toContain('Plan, implement, and manage a solution for data analytics');
    expect(topicLabels).toContain('Explore and analyze data');
  });

  it('retrieves AI-901 with official metadata and 5 topic definitions', () => {
    const ai901 = getExamDefinition('AI-901');
    expect(ai901).toBeDefined();
    expect(ai901?.provider).toBe('MICROSOFT AZURE');
    expect(ai901?.title).toBe('Azure AI Fundamentals');
    expect(ai901?.officialConfig.questionCount).toBe(40);
    expect(ai901?.officialConfig.timeLimitMinutes).toBe(60);
    expect(ai901?.topics).toHaveLength(5);

    const topicLabels = ai901?.topics.map((t) => t.label);
    expect(topicLabels).toContain('Generative AI and AI agents');
    expect(topicLabels).toContain('Content understanding and information extraction');
    expect(topicLabels).toContain('Responsible AI');
    expect(topicLabels).toContain('Speech and conversational AI');
    expect(topicLabels).toContain('Natural language processing');
  });

  it('matches question topic flexibly case-insensitively and with patterns', () => {
    const dp700 = getExamDefinition('DP-700')!;
    const ingestTopic = dp700.topics.find((t) => t.id === 'ingest-and-transform')!;
    expect(matchQuestionTopic('Ingest and transform data', ingestTopic)).toBe(true);
    expect(matchQuestionTopic('ingest and transform', ingestTopic)).toBe(true);
    expect(matchQuestionTopic('INGEST AND TRANSFORM DATA', ingestTopic)).toBe(true);
    expect(matchQuestionTopic('Relational Data', ingestTopic)).toBe(false);

    const dp600 = getExamDefinition('DP-600')!;
    const semanticTopic = dp600.topics.find((t) => t.id === 'semantic-models')!;
    expect(matchQuestionTopic('Implement and manage semantic models', semanticTopic)).toBe(true);
    expect(matchQuestionTopic('semantic models', semanticTopic)).toBe(true);

    const ai901 = getExamDefinition('AI-901')!;
    const genAiTopic = ai901.topics.find((t) => t.id === 'generative-ai-agents')!;
    expect(matchQuestionTopic('Generative AI and AI agents', genAiTopic)).toBe(true);
    expect(matchQuestionTopic('Generative AI', genAiTopic)).toBe(true);
    expect(matchQuestionTopic('AI agents', genAiTopic)).toBe(true);
  });

  it('computes exam topic counts dynamically for DP-700, DP-900, DP-600, and AI-901', () => {
    const mockQuestions = [
      { id: '1', certification: 'DP-700', topic: 'Ingest and transform data' },
      { id: '2', certification: 'DP-700', topic: 'Ingest and transform data' },
      { id: '3', certification: 'DP-700', topic: 'Monitor and optimize data analytics solutions' },
      { id: '4', certification: 'DP-700', topic: 'Design and implement data security and governance' },
      { id: '5', certification: 'DP-900', topic: 'Relational Data on Azure' },
      { id: '6', certification: 'DP-900', topic: 'Analytics Workloads on Azure' },
      { id: '7', certification: 'DP-600', topic: 'Prepare and serve data' },
      { id: '8', certification: 'DP-600', topic: 'Prepare and serve data' },
      { id: '9', certification: 'DP-600', topic: 'Implement and manage semantic models' },
      { id: '10', certification: 'DP-600', topic: 'Explore and analyze data' },
      { id: '11', certification: 'AI-901', topic: 'Generative AI and AI agents' },
      { id: '12', certification: 'AI-901', topic: 'Speech and conversational AI' },
    ];

    const dp700 = getExamDefinition('DP-700')!;
    const dp700Counts = computeExamTopicCounts(mockQuestions, dp700);
    expect(dp700Counts.total).toBe(4);
    expect(dp700Counts.byTopic['ingest-and-transform']).toBe(2);
    expect(dp700Counts.byTopic['monitor-and-optimize']).toBe(1);
    expect(dp700Counts.byTopic['security-and-governance']).toBe(1);
    expect(dp700Counts.byTopic['analytics-architecture']).toBe(0);

    const dp900 = getExamDefinition('DP-900')!;
    const dp900Counts = computeExamTopicCounts(mockQuestions, dp900);
    expect(dp900Counts.total).toBe(2);
    expect(dp900Counts.byTopic['relational data']).toBe(1);
    expect(dp900Counts.byTopic['analytics workloads']).toBe(1);

    const dp600 = getExamDefinition('DP-600')!;
    const dp600Counts = computeExamTopicCounts(mockQuestions, dp600);
    expect(dp600Counts.total).toBe(4);
    expect(dp600Counts.byTopic['prepare-and-serve']).toBe(2);
    expect(dp600Counts.byTopic['semantic-models']).toBe(1);
    expect(dp600Counts.byTopic['plan-and-implement']).toBe(0);
    expect(dp600Counts.byTopic['explore-and-analyze']).toBe(1);

    const ai901 = getExamDefinition('AI-901')!;
    const ai901Counts = computeExamTopicCounts(mockQuestions, ai901);
    expect(ai901Counts.total).toBe(2);
    expect(ai901Counts.byTopic['generative-ai-agents']).toBe(1);
    expect(ai901Counts.byTopic['speech-conversational-ai']).toBe(1);
    expect(ai901Counts.byTopic['content-understanding']).toBe(0);
  });
});
