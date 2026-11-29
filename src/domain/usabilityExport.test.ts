import { describe, expect, it } from 'vitest';
import { createSeedData } from '../data/seed';
import { createRound2CombinedSummary, createRound2ParticipantExport, createUsabilityExportPayload, participantResultsFilename, participantSessionFromData, round2ParticipantSessionFromData, round2ResultsFilename, sanitiseParticipantId } from './usabilityExport';

describe('participant usability export', () => {
  it('sanitises anonymous IDs and creates the requested filename', () => {
    expect(sanitiseParticipantId('  P03 <script> ')).toBe('P03script');
    expect(participantResultsFilename('P03')).toBe('FridgeMind_P03_results.json');
  });

  it('exports one local participant session with completion evidence and metrics', () => {
    const data = createSeedData();
    data.usabilitySessions = [{
      id: 'session-1', mode: 'participant', participantId: 'P01', startedAt: '2026-11-24T10:00:00Z',
      taskRuns: [{ id: 'run-1', taskId: 'task-1', status: 'completed', startedAt: '2026-11-24T10:01:00Z', completedAt: '2026-11-24T10:02:00Z', automaticSuccessAt: '2026-11-24T10:01:30Z', participantDeclaredAt: '2026-11-24T10:02:00Z', askPostTaskQuestions: true }],
      events: [
        { id: 'event-1', taskId: 'task-1', type: 'recipe_opened', at: '2026-11-24T10:01:30Z', metadata: { recipeId: 'recipe-1', availability: 'READY', usesAttentionFood: true } },
        { id: 'event-2', taskId: 'task-1', type: 'food_batch_added', at: '2026-11-24T10:01:40Z', metadata: { count: 4, source: 'quick' } },
        { id: 'event-3', taskId: 'task-1', type: 'personal_recipe_saved', at: '2026-11-24T10:01:50Z', metadata: { recipeId: 'personal-1', source: 'ocr' } },
      ], responses: [], observations: [],
    }];
    const payload = createUsabilityExportPayload(data.usabilitySessions);
    expect(payload.format).toBe('fridgemind-usability-v1');
    expect(payload.storage).toBe('local-only');
    expect(payload.sessions).toHaveLength(1);
    expect(payload.sessions[0].participantId).toBe('P01');
    expect(payload.sessions[0].taskRuns[0]).toMatchObject({ automaticSuccess: true, participantDeclaredCompletion: true, metrics: { completion: true } });
    expect(payload.sessions[0].events[0].metadata).toEqual({ recipeId: 'recipe-1', availability: 'READY', usesAttentionFood: true });
    expect(payload.sessions[0].events[1].metadata).toEqual({ count: 4, source: 'quick' });
    expect(payload.sessions[0].events[2].metadata).toEqual({ recipeId: 'personal-1', source: 'ocr' });
  });

  it('exports a structured Round-2 participant file and combined summary', () => {
    const data = createSeedData();
    const session = {
      id: 'round2-1', mode: 'participant' as const, studyVersion: 'round-2' as const, appVersion: '0.1.1-round2', participantId: 'R2-P01', startedAt: '2026-11-29T10:00:00Z', completedAt: '2026-11-29T10:02:00Z',
      taskRuns: [{ id: 'run-1', taskId: 'task-2' as const, status: 'completed' as const, startedAt: '2026-11-29T10:00:10Z', completedAt: '2026-11-29T10:01:10Z', participantDeclaredAt: '2026-11-29T10:01:10Z', automaticSuccessAt: '2026-11-29T10:00:55Z', askPostTaskQuestions: true }],
      events: [{ id: 'event-1', taskId: 'task-2' as const, type: 'food_batch_added' as const, at: '2026-11-29T10:00:55Z', metadata: { count: 4, source: 'quick', targetFoodsComplete: true } }],
      responses: [{ runId: 'run-1', taskId: 'task-2' as const, ease: 5 as const, confidence: 4 as const, submittedAt: '2026-11-29T10:01:20Z' }], observations: [],
    };
    data.usabilitySessions = [session];
    const participant = createRound2ParticipantExport(data, session);
    expect(participant).toMatchObject({ study: 'FridgeMind Round 2 Retest', participantId: 'R2-P01', tasks: [{ scenarioId: 'task-2', automaticSuccess: true, participantDeclaredCompletion: true, elapsedTimeSuccess: 45, ratings: { ease: 5, confidence: 4 } }] });
    expect(createRound2CombinedSummary(data).participants).toHaveLength(1);
    expect(round2ResultsFilename('R2-P01')).toBe('FridgeMind_Round2_R2-P01.json');
  });

  it('keeps Round-1 and Round-2 participant session lookup separate', () => {
    const data = createSeedData();
    const roundOne = { id: 'round1', mode: 'participant' as const, participantId: 'P01', startedAt: '2026-11-29T09:00:00Z', taskRuns: [], events: [], responses: [], observations: [] };
    const roundTwo = { id: 'round2', mode: 'participant' as const, studyVersion: 'round-2' as const, participantId: 'P06', participantEntryPath: '/test?participant=P06&round=2', startedAt: '2026-11-29T10:00:00Z', taskRuns: [], events: [], responses: [], observations: [] };
    data.usabilitySessions = [roundOne, roundTwo];
    data.participantStudySessionId = 'round1';
    expect(participantSessionFromData(data)?.participantId).toBe('P01');
    expect(round2ParticipantSessionFromData(data)).toBeUndefined();
    data.participantStudySessionId = 'round2';
    expect(participantSessionFromData(data)).toBeUndefined();
    expect(round2ParticipantSessionFromData(data)).toMatchObject({ participantId: 'P06', participantEntryPath: '/test?participant=P06&round=2' });
  });
});
