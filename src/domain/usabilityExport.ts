import type { AppData, UsabilitySession } from './types';
import { calculateTaskMetrics } from './usability';
import { usabilityTasks } from './usability';

export const USABILITY_EXPORT_FORMAT = 'fridgemind-usability-v1';

export function sanitiseParticipantId(value: string) {
  return value.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);
}

export function createUsabilityExportPayload(sessions: UsabilitySession[]) {
  return {
    format: USABILITY_EXPORT_FORMAT,
    exportedAt: new Date().toISOString(),
    storage: 'local-only',
    sessions: sessions.map((session) => ({
      ...session,
      taskRuns: session.taskRuns.map((run) => ({
        ...run,
        automaticSuccess: Boolean(run.automaticSuccessAt),
        participantDeclaredCompletion: Boolean(run.participantDeclaredAt),
        metrics: calculateTaskMetrics(run, session.events),
      })),
    })),
  };
}

export function participantResultsFilename(participantId: string) {
  return `FridgeMind_${sanitiseParticipantId(participantId) || 'participant'}_results.json`;
}

export function downloadUsabilityResults(payload: unknown, filename: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function participantSessionFromData(data: AppData) {
  return data.usabilitySessions.find((session) => session.id === data.participantStudySessionId && session.studyVersion !== 'round-2');
}

export function round2ParticipantSessionFromData(data: AppData) {
  return data.usabilitySessions.find((session) => session.id === data.participantStudySessionId && session.studyVersion === 'round-2');
}

export function createRound2ParticipantExport(data: AppData, session: UsabilitySession) {
  const completedAt = session.completedAt;
  return {
    study: 'FridgeMind Round 2 Retest',
    version: session.studyVersion ?? 'round-2',
    appVersion: session.appVersion ?? '0.1.1-round2',
    participantId: session.participantId,
    researcherNote: session.researcherNote,
    startedAt: session.startedAt,
    completedAt,
    tasks: session.taskRuns.map((run) => {
      const definition = usabilityTasks.find((task) => task.id === run.taskId);
      const events = session.events.filter((event) => event.taskId === run.taskId && new Date(event.at) >= new Date(run.startedAt) && (!run.completedAt && !run.abandonedAt || new Date(event.at) <= new Date(run.completedAt ?? run.abandonedAt!)));
      const response = session.responses.find((entry) => entry.runId === run.id);
      const metrics = calculateTaskMetrics(run, session.events);
      return {
        scenarioId: run.taskId,
        scenario: definition?.scenario,
        goal: definition?.prompt,
        startedAt: run.startedAt,
        endedAt: run.completedAt ?? run.abandonedAt,
        participantDeclaredCompletion: Boolean(run.participantDeclaredAt),
        automaticSuccess: Boolean(run.automaticSuccessAt),
        automaticSuccessTimestamp: run.automaticSuccessAt,
        taskSuccessReason: run.successReason,
        taskFailureReason: run.failureReason,
        abandonment: run.status === 'abandoned',
        elapsedTimeDeclared: run.participantDeclaredAt ? Math.max(0, Math.round((new Date(run.participantDeclaredAt).getTime() - new Date(run.startedAt).getTime()) / 1000)) : null,
        elapsedTimeSuccess: run.automaticSuccessAt ? Math.max(0, Math.round((new Date(run.automaticSuccessAt).getTime() - new Date(run.startedAt).getTime()) / 1000)) : null,
        events,
        errorsAndRecovery: events.filter((event) => ['ocr_failed', 'ocr_retry', 'fallback_selected', 'back_navigation', 'task_abandoned'].includes(event.type)),
        ratings: response ? { ease: response.ease, confidence: response.confidence } : undefined,
        comment: response?.comment,
        metrics,
        finalRelevantApplicationState: run.finalRelevantState ?? {
          fridgeFoods: data.inventory.map((food) => ({ name: food.name, canonicalName: food.canonicalName, kind: food.kind, portions: food.portions, amount: food.batches[0]?.physicalStock, unit: food.batches[0]?.unit })),
          cookingSession: data.cookingSession,
          personalRecipeIds: data.recipes.filter((recipe) => recipe.ownership === 'personal').map((recipe) => recipe.id),
        },
      };
    }),
  };
}

export function createRound2CombinedSummary(data: AppData) {
  const sessions = data.usabilitySessions.filter((session) => session.studyVersion === 'round-2');
  return {
    study: 'FridgeMind Round 2 Retest',
    exportedAt: new Date().toISOString(),
    participants: sessions.map((session) => createRound2ParticipantExport(data, session)),
  };
}

export function round2ResultsFilename(participantId: string) {
  return `FridgeMind_Round2_${sanitiseParticipantId(participantId) || 'participant'}.json`;
}
