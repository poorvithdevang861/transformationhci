import React, { useState, useEffect, useRef } from 'react';
import { UploadedProblemSet } from '../../core/storage/types';
import {
  UploadedProblem,
  buildPanelShapes,
  buildUploadedCandidateOptions,
  downloadProblemSheetPng,
  netScale,
  parseQuestionsAndAnswers,
  runTransformationEngine,
  DEFAULT_4_TRANSFORM_QUESTIONS_TXT,
  DEFAULT_4_TRANSFORM_ANSWERS_TXT,
  DEFAULT_3_TRANSFORM_QUESTIONS_TXT,
  DEFAULT_3_TRANSFORM_ANSWERS_TXT,
  RenderedShapePath,
} from '../../core/geometry/hint-builder';
import { downloadBlob } from '../../core/storage/api-client';
import { Icon } from '../../components/common/Icon';

interface ProblemSetManagerProps {
  problemSets: UploadedProblemSet[];
  activeProblemSetId: string | null | undefined;
  onSaveProblemSet: (set: UploadedProblemSet) => void;
  onDeleteProblemSet: (id: string) => void;
  onActivateProblemSet: (id: string | null) => void;
}

const SvgPanel: React.FC<{ shapes: RenderedShapePath[]; label?: string }> = ({ shapes, label }) => (
  <svg viewBox="0 0 152 152" role="img" aria-label={label} style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '6px' }}>
    <rect x=".5" y=".5" width="151" height="151" fill="#fff" stroke="#222" />
    {shapes.map((s, idx) => (
      <path
        key={idx}
        d={s.d}
        transform={s.transform}
        fill={s.fill}
        stroke="#111"
        strokeWidth={s.strokeWidth}
        strokeLinejoin="round"
      />
    ))}
  </svg>
);

const QuestionMarkPanel: React.FC = () => (
  <svg viewBox="0 0 152 152" role="img" aria-label="Unknown answer" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '6px' }}>
    <rect x=".5" y=".5" width="151" height="151" fill="#fff" stroke="#222" strokeDasharray="4 3" />
    <text x="76" y="98" textAnchor="middle" fontSize="64" fill="#111">
      ?
    </text>
  </svg>
);

const ProblemHintCard: React.FC<{
  problem: UploadedProblem;
  revealD: boolean;
  onChangeAnswer?: (newAnswer: number) => void;
}> = ({ problem, revealD, onChangeAnswer }) => {
  const N = problem.transforms.length;
  const [progress, setProgress] = useState<number>(N);
  const rafRef = useRef<number | null>(null);
  const candidateOptions = React.useMemo(() => buildUploadedCandidateOptions(problem), [problem]);

  useEffect(() => {
    setProgress(N);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [problem, N]);

  const handlePlay = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(N, (now - t0) / 1400);
      setProgress(p);
      if (p < N) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const stepIdx = Math.min(N - 1, Math.floor(progress));
  const stepText =
    progress >= N
      ? `All ${N} steps shown.`
      : `Step ${stepIdx + 1} of ${N}: ` +
        problem.transforms[stepIdx].map((o, k) => `shape ${k + 1} ${o.replace(/_/g, ' ')}`).join(', ');

  const netScales = problem.A.map((_, i) => netScale(problem.transforms, i));
  const engineTraceA = React.useMemo(() => runTransformationEngine(problem.A, problem.transforms), [problem]);
  const engineTraceC = React.useMemo(() => runTransformationEngine(problem.C, problem.transforms), [problem]);
  const finalMatchVerified =
    engineTraceA.every((t, i) => Math.abs(t.accumulatedScale - netScales[i]) < 1e-6) &&
    engineTraceC.every((t, i) => Math.abs(t.accumulatedScale - netScales[i]) < 1e-6);

  return (
    <div
      style={{
        background: 'var(--sunken)',
        border: '1px solid var(--line)',
        borderRadius: '10px',
        padding: '14px',
        marginBottom: '12px',
      }}
    >
      <div className="edge" style={{ marginBottom: '10px' }}>
        <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
          Problem {problem.id}
          {revealD ? ` · correct option ${problem.answer ?? '?'}` : ''}
        </div>
        <button type="button" className="ibtn tb" onClick={handlePlay}>
          <Icon name="i-play" size="sm" />
          <span>Play hint</span>
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '10px',
        }}
      >
        <figure style={{ margin: 0, textAlign: 'center', fontSize: '0.78rem', color: 'var(--muted)' }}>
          <SvgPanel shapes={buildPanelShapes(problem.A, problem.transforms, 0)} label={`Problem ${problem.id} A`} />
          <div style={{ marginTop: '4px' }}>A</div>
        </figure>
        <figure style={{ margin: 0, textAlign: 'center', fontSize: '0.78rem', color: 'var(--muted)' }}>
          <SvgPanel shapes={buildPanelShapes(problem.A, problem.transforms, progress)} label={`Problem ${problem.id} B`} />
          <div style={{ marginTop: '4px' }}>B</div>
        </figure>
        <figure style={{ margin: 0, textAlign: 'center', fontSize: '0.78rem', color: 'var(--muted)' }}>
          <SvgPanel shapes={buildPanelShapes(problem.C, problem.transforms, 0)} label={`Problem ${problem.id} C`} />
          <div style={{ marginTop: '4px' }}>C</div>
        </figure>
        <figure style={{ margin: 0, textAlign: 'center', fontSize: '0.78rem', color: 'var(--muted)' }}>
          {revealD ? (
            <SvgPanel shapes={buildPanelShapes(problem.C, problem.transforms, progress)} label={`Problem ${problem.id} D`} />
          ) : (
            <QuestionMarkPanel />
          )}
          <div style={{ marginTop: '4px' }}>{revealD ? 'D (admin check)' : 'D: your turn'}</div>
        </figure>
      </div>

      <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginTop: '10px', lineHeight: 1.5 }}>
        <div>{stepText}</div>
        <div>
          Size change from A to B:{' '}
          {netScales.map((v, i) => (
            <span key={i}>
              {i > 0 ? ', ' : ''}
              <strong style={{ color: 'var(--ink)' }}>shape {i + 1} {v.toFixed(4)}×</strong>
            </span>
          ))}
          {finalMatchVerified && (
            <span style={{ marginLeft: '10px', color: 'var(--ok, #17703a)', fontWeight: 600 }}>
              ✓ Final state verified
            </span>
          )}
        </div>
      </div>

      {/* 4 Candidate Options Preview (corroborating with hints & net sizes) */}
      <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid var(--line)' }}>
        <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginBottom: '6px', display: 'flex', justifyContent: 'space-between' }}>
          <span>Generated Answer Options (1–4)</span>
          <span>Click an option to set correct answer</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
          {candidateOptions.map((optShapes, idx) => {
            const optNum = idx + 1;
            const isCorrect = problem.answer === optNum;
            return (
              <button
                key={optNum}
                type="button"
                onClick={() => onChangeAnswer?.(optNum)}
                style={{
                  padding: '6px',
                  borderRadius: '8px',
                  border: isCorrect ? '2px solid var(--ok, #17703a)' : '1px solid var(--line)',
                  background: isCorrect ? 'rgba(23, 112, 58, 0.08)' : 'var(--panel)',
                  cursor: onChangeAnswer ? 'pointer' : 'default',
                  textAlign: 'center',
                }}
                title={`Set Option ${optNum} as correct answer`}
              >
                <SvgPanel shapes={optShapes} label={`Problem ${problem.id} Option ${optNum}`} />
                <div style={{ marginTop: '4px', fontSize: '0.76rem', fontWeight: isCorrect ? 700 : 500, color: isCorrect ? 'var(--ok, #17703a)' : 'var(--muted)' }}>
                  Option {optNum} {isCorrect ? '✓' : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ProblemSetManager: React.FC<ProblemSetManagerProps> = ({
  problemSets,
  activeProblemSetId,
  onSaveProblemSet,
  onDeleteProblemSet,
  onActivateProblemSet,
}) => {
  const [setName, setSetName] = useState('');
  const [qFile, setQFile] = useState<File | null>(null);
  const [aFile, setAFile] = useState<File | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'bad'; lines: string[] } | null>(null);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(() => problemSets[0]?.id || null);
  const [revealD, setRevealD] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    if (!selectedSetId && problemSets.length > 0) {
      setSelectedSetId(problemSets[0].id);
    } else if (selectedSetId && !problemSets.some((s) => s.id === selectedSetId)) {
      setSelectedSetId(problemSets[0]?.id || null);
    }
  }, [problemSets, selectedSetId]);

  const selectedSet = problemSets.find((s) => s.id === selectedSetId) || null;

  const buildAndSave = (
    name: string,
    questionsText: string,
    answersText: string,
    qFileName?: string,
    aFileName?: string
  ) => {
    const { items, warnings } = parseQuestionsAndAnswers(questionsText, answersText);
    const now = new Date().toISOString();
    const id = `set_${Date.now()}`;
    const cleanName = name.trim() || qFileName?.replace(/\.txt$/i, '') || `Uploaded Set ${problemSets.length + 1}`;

    if (items.length === 0 || warnings.length > 0) {
      setStatusMsg({
        type: 'bad',
        lines: [
          'Validation failed — batch was NOT saved (no partial JSON written):',
          ...(warnings.length ? warnings : ['No valid problems could be parsed from the questions file.']),
        ],
      });
      return;
    }

    const newSet: UploadedProblemSet = {
      id,
      name: cleanName,
      questionsFileName: qFileName,
      answersFileName: aFileName,
      createdAt: now,
      updatedAt: now,
      problems: items,
      warnings,
      questionsText,
      answersText,
    };

    onSaveProblemSet(newSet);
    setSelectedSetId(newSet.id);
    setStatusMsg(
      warnings.length
        ? { type: 'bad', lines: [`Saved "${cleanName}" with ${items.length} problems and warnings:`, ...warnings] }
        : { type: 'ok', lines: [`Saved "${cleanName}": ${items.length} problems and ${items.length} answers read, no problems found.`] }
    );
  };

  const handleBuildUpload = async () => {
    if (!qFile || !aFile) {
      setStatusMsg({ type: 'bad', lines: ['Choose both the questions (.txt) file and the answers (.txt) file.'] });
      return;
    }
    const [qt, at] = await Promise.all([qFile.text(), aFile.text()]);
    buildAndSave(setName, qt, at, qFile.name, aFile.name);
  };

  const handleLoadSample = () => {
    const combinedQuestions = `${DEFAULT_4_TRANSFORM_QUESTIONS_TXT}\n${DEFAULT_3_TRANSFORM_QUESTIONS_TXT
      .split(/\r?\n/)
      .map((line, idx) => line.replace(/^Problem\s+\d+:/i, `Problem ${11 + idx}:`))
      .join('\n')}`;
    const combinedAnswers = `${DEFAULT_4_TRANSFORM_ANSWERS_TXT}\n${DEFAULT_3_TRANSFORM_ANSWERS_TXT}`;
    buildAndSave(
      setName.trim() || 'Default 15-Problem Bank (10×4-step + 5×3-step)',
      combinedQuestions,
      combinedAnswers,
      'questions_15.txt',
      'answers_15.txt'
    );
  };

  const handleUpdateProblemAnswer = (problemId: number, newAnswer: number) => {
    if (!selectedSet) return;
    const updatedProblems = selectedSet.problems.map((p) =>
      p.id === problemId ? { ...p, answer: newAnswer } : p
    );
    const updatedAnswersText = updatedProblems.map((p) => p.answer ?? 1).join('\n');
    const updatedSet: UploadedProblemSet = {
      ...selectedSet,
      problems: updatedProblems,
      answersText: updatedAnswersText,
      updatedAt: new Date().toISOString(),
    };
    onSaveProblemSet(updatedSet);
  };

  const handleCopyJson = async () => {
    if (!selectedSet) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(selectedSet.problems, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadUploadPngs = async () => {
    if (qFile && aFile) {
      const [qt, at] = await Promise.all([qFile.text(), aFile.text()]);
      const { items, warnings } = parseQuestionsAndAnswers(qt, at);
      if (items.length === 0) {
        setStatusMsg({
          type: 'bad',
          lines: warnings.length ? warnings : ['No valid problems could be parsed from the uploaded files.'],
        });
        return;
      }
      const prefix = (setName.trim() || qFile.name.replace(/\.txt$/i, '') || 'uploaded')
        .replace(/[^a-z0-9_-]+/gi, '_')
        .toLowerCase();
      for (const p of items) {
        await downloadProblemSheetPng(p, `${prefix}_problem_${p.id}.png`);
        await new Promise((r) => setTimeout(r, 180));
      }
      return;
    }

    if (selectedSet) {
      await handleDownloadAllPngs();
      return;
    }

    setStatusMsg({
      type: 'bad',
      lines: ['Choose Questions (.txt) and Answers (.txt) files, or select an uploaded set first.'],
    });
  };

  const handleDownloadAllPngs = async () => {
    if (!selectedSet) return;
    const prefix = selectedSet.name.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase();
    for (const p of selectedSet.problems) {
      await downloadProblemSheetPng(p, `${prefix}_problem_${p.id}.png`);
      await new Promise((r) => setTimeout(r, 180));
    }
  };

  return (
    <div className="panel" style={{ marginTop: '16px' }}>
      <div className="edge" style={{ marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <div className="eyebrow">Content Pipeline</div>
          <h2 className="ptitle" style={{ margin: 0 }}>
            Problem Sets &amp; Mental-Model Hint Builder
          </h2>
        </div>
        <div className="r" style={{ gap: '8px' }}>
          <span className="pill">
            Active in Study:{' '}
            <strong>
              {activeProblemSetId
                ? problemSets.find((s) => s.id === activeProblemSetId)?.name || 'Uploaded Set'
                : 'Built-in Curated Study'}
            </strong>
          </span>
          {activeProblemSetId && (
            <button type="button" className="ibtn tb" onClick={() => onActivateProblemSet(null)}>
              Use Default Study
            </button>
          )}
        </div>
      </div>

      {/* Upload & Build Form */}
      <div
        style={{
          background: 'var(--sunken)',
          border: '1px solid var(--line)',
          borderRadius: '10px',
          padding: '14px',
          marginBottom: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
            alignItems: 'end',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', color: 'var(--muted)' }}>
            Set Name (optional)
            <input
              type="text"
              placeholder="e.g. Batch 1 — 10 problems"
              value={setName}
              onChange={(e) => setSetName(e.target.value)}
              style={{
                background: 'var(--panel)',
                border: '1px solid var(--line)',
                borderRadius: '8px',
                padding: '7px 10px',
                color: 'var(--ink)',
              }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', color: 'var(--muted)' }}>
            Questions (.txt)
            <input
              type="file"
              accept=".txt,text/plain"
              onChange={(e) => setQFile(e.target.files?.[0] || null)}
              style={{ fontSize: '0.8rem', color: 'var(--ink)' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.8rem', color: 'var(--muted)' }}>
            Answers (.txt)
            <input
              type="file"
              accept=".txt,text/plain"
              onChange={(e) => setAFile(e.target.files?.[0] || null)}
              style={{ fontSize: '0.8rem', color: 'var(--ink)' }}
            />
          </label>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            paddingTop: '10px',
            borderTop: '1px solid var(--line)',
          }}
        >
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', fontSize: '0.78rem', color: 'var(--muted)' }}>
            <span>Templates:</span>
            <button
              type="button"
              onClick={() => downloadBlob(DEFAULT_4_TRANSFORM_QUESTIONS_TXT, 'template_4_transforms.txt', 'text/plain')}
              style={{ background: 'none', border: 0, padding: 0, color: 'var(--accent)', cursor: 'pointer', fontSize: 'inherit', textDecoration: 'underline' }}
            >
              4-Transform (.txt)
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(DEFAULT_3_TRANSFORM_QUESTIONS_TXT, 'template_3_transforms.txt', 'text/plain')}
              style={{ background: 'none', border: 0, padding: 0, color: 'var(--accent)', cursor: 'pointer', fontSize: 'inherit', textDecoration: 'underline' }}
            >
              3-Transform (.txt)
            </button>
            <button
              type="button"
              onClick={() => downloadBlob(DEFAULT_4_TRANSFORM_ANSWERS_TXT, 'template_answers.txt', 'text/plain')}
              style={{ background: 'none', border: 0, padding: 0, color: 'var(--accent)', cursor: 'pointer', fontSize: 'inherit', textDecoration: 'underline' }}
            >
              Answers (.txt)
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="ibtn tb" onClick={handleLoadSample}>
              <span>Load 15-Problem Bank</span>
            </button>
            <button
              type="button"
              className="ibtn tb"
              onClick={handleDownloadUploadPngs}
              title="Download generated 2x4 question & options sheets as PNGs"
            >
              <Icon name="i-download" size="sm" />
              <span>Download PNGs</span>
            </button>
            <button type="button" className="ibtn tb primary" onClick={handleBuildUpload}>
              <Icon name="i-upload" size="sm" />
              <span>Build &amp; Save</span>
            </button>
          </div>
        </div>
      </div>

      {statusMsg && (
        <div
          style={{
            marginBottom: '14px',
            padding: '10px 12px',
            borderRadius: '8px',
            fontSize: '0.84rem',
            border: '1px solid var(--line)',
            background: 'var(--sunken)',
            color: statusMsg.type === 'ok' ? 'var(--ok, #17703a)' : 'var(--bad, #d84a3a)',
          }}
        >
          {statusMsg.lines.map((line, idx) => (
            <div key={idx}>{statusMsg.lines.length > 1 && idx > 0 ? `• ${line}` : line}</div>
          ))}
        </div>
      )}

      {/* Uploaded Sets Library */}
      <div style={{ marginBottom: '16px' }}>
        <div className="edge" style={{ marginBottom: '6px' }}>
          <div className="eyebrow" style={{ margin: 0 }}>
            Uploaded Problem Sets ({problemSets.length})
          </div>
          {problemSets.length > 0 && (
            <button
              type="button"
              className="ibtn tb danger"
              onClick={() => {
                if (window.confirm(`Remove all ${problemSets.length} uploaded problem sets?`)) {
                  problemSets.forEach((s) => onDeleteProblemSet(s.id));
                }
              }}
              style={{ height: '28px', fontSize: '0.76rem', padding: '0 10px' }}
            >
              Clear All
            </button>
          )}
        </div>
        {problemSets.length === 0 ? (
          <div
            style={{
              padding: '16px',
              border: '1px dashed var(--line)',
              borderRadius: '10px',
              fontSize: '0.86rem',
              color: 'var(--muted)',
              textAlign: 'center',
            }}
          >
            No problem sets uploaded yet. Upload a Questions (.txt) + Answers (.txt) pair above or load the 10 sample problems.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl" style={{ width: '100%' }}>
              <thead>
                <tr>
                  <th>Set Name</th>
                  <th>Questions</th>
                  <th>Uploaded</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {problemSets.map((set) => {
                  const isActive = activeProblemSetId === set.id;
                  const isSelected = selectedSet?.id === set.id;
                  return (
                    <tr
                      key={set.id}
                      style={{
                        background: isSelected ? 'var(--sunken)' : undefined,
                      }}
                    >
                      <td>
                        <strong style={{ color: 'var(--ink)' }}>{set.name}</strong>
                        {set.warnings.length > 0 && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--bad, #d84a3a)' }}>
                            {set.warnings.length} warning{set.warnings.length === 1 ? '' : 's'}
                          </div>
                        )}
                      </td>
                      <td>{set.problems.length}</td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                        {new Date(set.updatedAt || set.createdAt).toLocaleString()}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <button type="button" className="ibtn tb" onClick={() => setSelectedSetId(set.id)}>
                            {isSelected ? 'Previewing' : 'Preview'}
                          </button>
                          <button
                            type="button"
                            className={`ibtn tb ${isActive ? '' : 'primary'}`}
                            onClick={() => onActivateProblemSet(isActive ? null : set.id)}
                          >
                            {isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="ibtn tb danger"
                            onClick={() => {
                              if (window.confirm(`Delete uploaded problem set "${set.name}"?`)) {
                                onDeleteProblemSet(set.id);
                              }
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Previewer for Selected Uploaded Set */}
      {selectedSet && (
        <div style={{ borderTop: '1px solid var(--line)', paddingTop: '14px' }}>
          <div className="edge" style={{ marginBottom: '12px', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div className="eyebrow">Hint Preview</div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>
                {selectedSet.name} ({selectedSet.problems.length} problems)
              </h3>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <button type="button" className="ibtn tb" onClick={handleDownloadAllPngs}>
                <Icon name="i-download" size="sm" />
                <span>Download All Sheets (PNG)</span>
              </button>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', cursor: 'pointer' }}>
                <input type="checkbox" checked={revealD} onChange={(e) => setRevealD(e.target.checked)} />
                Reveal D (admin check)
              </label>
            </div>
          </div>

          {selectedSet.problems.map((p) => (
            <ProblemHintCard
              key={p.id}
              problem={p}
              revealD={revealD}
              onChangeAnswer={(newAns) => handleUpdateProblemAnswer(p.id, newAns)}
            />
          ))}

          <details style={{ marginTop: '10px' }}>
            <summary style={{ cursor: 'pointer', fontSize: '0.84rem', color: 'var(--muted)' }}>
              Parsed JSON (copy this into your backend or database)
            </summary>
            <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="button" className="ibtn tb" onClick={handleCopyJson}>
                  <Icon name="i-code" size="sm" />
                  <span>{copiedJson ? 'Copied!' : 'Copy JSON'}</span>
                </button>
              </div>
              <textarea
                readOnly
                value={JSON.stringify(selectedSet.problems, null, 1)}
                style={{
                  width: '100%',
                  height: '180px',
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: '0.78rem',
                  background: 'var(--sunken)',
                  color: 'var(--ink)',
                  border: '1px solid var(--line)',
                  borderRadius: '8px',
                  padding: '8px',
                }}
              />
            </div>
          </details>
        </div>
      )}
    </div>
  );
};
