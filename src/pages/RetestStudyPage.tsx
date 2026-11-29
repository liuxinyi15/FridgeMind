import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usabilityTasks } from '../domain/usability';
import { createRound2CombinedSummary, createRound2ParticipantExport, downloadUsabilityResults, round2ResultsFilename, sanitiseParticipantId } from '../domain/usabilityExport';
import type { UsabilityTaskRun } from '../domain/types';
import { useAppState } from '../state/AppState';

type Rating = 1 | 2 | 3 | 4 | 5;

export function RetestStudyPage() {
  const { data, actions } = useAppState();
  const navigate = useNavigate();
  const [participantId, setParticipantId] = useState('');
  const [researcherNote, setResearcherNote] = useState('');
  const session = data.usabilitySessions.find((entry) => entry.id === data.participantStudySessionId && entry.studyVersion === 'round-2');
  const latestRun = session?.taskRuns.at(-1);
  const latestResponse = latestRun ? session?.responses.find((response) => response.runId === latestRun.id) : undefined;
  const completedTaskCount = useMemo(() => new Set(session?.taskRuns.filter((run) => run.status !== 'running').filter((run) => session.responses.some((response) => response.runId === run.id)).map((run) => run.taskId) ?? []).size, [session]);
  const nextTask = useMemo(() => !session || latestRun?.status === 'running' || latestRun && !latestResponse ? undefined : usabilityTasks[completedTaskCount], [session, latestRun, latestResponse, completedTaskCount]);

  const start = () => actions.startRound2Retest(participantId, researcherNote);
  const begin = (index: number) => {
    const task = usabilityTasks[index];
    if (!task) return;
    actions.launchUsabilityTask(task.id, true);
    navigate(task.startPath);
  };
  const exportParticipant = () => {
    if (!session?.participantId) return;
    downloadUsabilityResults(createRound2ParticipantExport(data, session), round2ResultsFilename(session.participantId));
    actions.markParticipantResultsDownloaded();
  };
  const exportCombined = () => downloadUsabilityResults(createRound2CombinedSummary(data), 'FridgeMind_Round2_combined_summary.json');

  if (!session) return <div className="page-stack narrow-page retest-page"><section><span className="overline">Research · Round 2</span><h1>Round 2 Retest</h1><p>Start an isolated, deterministic participant session. The original Round‑1 study remains unchanged.</p></section><section className="form-card"><label>Participant ID<input value={participantId} onChange={(event) => setParticipantId(sanitiseParticipantId(event.target.value))} placeholder="For example, R2-P01" autoComplete="off" /></label><label>Researcher note <span className="optional-label">Optional</span><textarea rows={3} value={researcherNote} onChange={(event) => setResearcherNote(event.target.value)} placeholder="Session context only — no personal information" /></label><div className="study-build-row"><span>Study version</span><strong>Round 2 · 0.1.1-round2</strong></div><button className="button primary full" disabled={!sanitiseParticipantId(participantId)} onClick={start}>Start retest</button></section><aside className="evidence-banner"><strong>Local and isolated</strong><p>Starting a participant loads seeded task fixtures and does not reuse ordinary app inventory.</p></aside></div>;

  if (session.completedAt) return <div className="page-stack narrow-page retest-page"><section className="completion-hero"><div className="completion-icon">✓</div><span className="overline">Round 2 complete</span><h1>Study data is ready</h1><p>Export the participant JSON before resetting for the next session.</p></section><section className="form-card"><button className="button primary full" onClick={exportParticipant}>Export study data</button><button className="button secondary full" onClick={exportCombined}>Export combined summary</button><button className="button ghost full" onClick={actions.resetRound2Retest}>New participant session</button></section></div>;

  if (latestRun?.status === 'running') {
    const task = usabilityTasks.find((entry) => entry.id === latestRun.taskId)!;
    return <div className="page-stack narrow-page retest-page"><section><span className="overline">Task {task.id.replace('task-', '')} of 7</span><h1>Task in progress</h1><blockquote className="participant-task-prompt">{task.prompt}</blockquote></section><section className="form-card"><button className="button primary full" onClick={() => navigate(task.startPath)}>Continue task</button><button className="button secondary full" onClick={() => { actions.resetCurrentRetestTask(); navigate(task.startPath); }}>Reset current task</button><button className="button ghost full" onClick={() => { if (window.confirm('Reset this full Round-2 session?')) actions.resetRound2Retest(); }}>Reset full study</button></section></div>;
  }

  if (latestRun && !latestResponse) return <Round2PostTask run={latestRun} last={latestRun.taskId === 'task-7'} />;

  const index = nextTask ? usabilityTasks.indexOf(nextTask) : 0;
  const task = nextTask ?? usabilityTasks[0];
  return <div className="page-stack narrow-page retest-page"><section><span className="overline">Task {index + 1} of 7</span><h1>{task.title}</h1><p className="scenario-label">Scenario</p><blockquote className="participant-task-prompt">{task.prompt}</blockquote>{task.studyAsset && <img className="study-inline-asset" src={task.studyAsset.path} alt={task.studyAsset.label} />}</section><section className="form-card"><button className="button primary full" onClick={() => begin(index)}>Start task</button><button className="button ghost full" onClick={() => { if (window.confirm('Reset this full Round-2 session?')) actions.resetRound2Retest(); }}>Reset full study</button></section></div>;
}

function Round2PostTask({ run, last }: { run: UsabilityTaskRun; last: boolean }) {
  const { actions } = useAppState();
  const [ease, setEase] = useState<Rating | null>(null);
  const [confidence, setConfidence] = useState<Rating | null>(null);
  const [comment, setComment] = useState('');
  const submit = () => {
    if (!ease || !confidence) return;
    actions.submitPostTaskResponse(run.id, run.taskId, ease, confidence, comment);
    if (last) actions.endUsabilitySession();
  };
  return <div className="page-stack narrow-page retest-page"><section><span className="overline">Post-task questions</span><h1>Quick feedback</h1></section><section className="form-card"><RetestRating label="Ease" low="Very difficult" high="Very easy" value={ease} setValue={setEase} /><RetestRating label="Confidence" low="Not confident" high="Very confident" value={confidence} setValue={setConfidence} /><label>What, if anything, was confusing or difficult?<textarea rows={4} value={comment} onChange={(event) => setComment(event.target.value)} /></label><button className="button primary full" disabled={!ease || !confidence} onClick={submit}>{last ? 'Finish study' : 'Continue'}</button></section></div>;
}

function RetestRating({ label, low, high, value, setValue }: { label: string; low: string; high: string; value: Rating | null; setValue: (value: Rating) => void }) {
  return <fieldset className="participant-rating"><legend>{label}: 1–5</legend><div className="rating-scale">{([1, 2, 3, 4, 5] as const).map((number) => <label key={number} className={value === number ? 'selected' : ''}><input type="radio" name={label} checked={value === number} onChange={() => setValue(number)} /><span>{number}</span></label>)}</div><div className="rating-anchors"><span>1 — {low}</span><span>5 — {high}</span></div></fieldset>;
}
