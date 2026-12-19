import React, { useState, useEffect } from 'react';
import { SETS } from '../../core/geometry/problems';
import { parseSpec, ProblemSpec } from '../../core/geometry/spec-parser';
import { UploadedProblem } from '../../core/geometry/hint-builder';
import { parseOp } from '../../core/geometry/operations';
import { PuzzleFigures } from './PuzzleFigures';
import { CandidatePicker } from './CandidatePicker';
import { HintPlayer } from './HintPlayer';
import { Icon } from '../../components/common/Icon';
import { journeyTracker } from '../../core/gaze/journey-tracker';

interface PuzzleTrialProps {
  setIdx: number;
  problemIdx: number;
  trialNumber: number;
  totalTrials: number;
  condition: 'static' | 'animated' | 'mixed';
  specString?: string;
  sheetProblemIdx?: number;
  hintWindows?: number[];
  animSeconds?: number;
  uploadedProblem?: UploadedProblem;
  onAnswerConfirmed: (choice: number, hintsUsed: number) => void;
  onExitStudy?: () => void;
}

function specFromUploaded(p: UploadedProblem): ProblemSpec {
  const a0 = p.A[0] || 'circle';
  const a1 = p.A[1] || a0;
  const c0 = p.C[0] || 'circle';
  const c1 = p.C[1] || c0;
  return {
    A: [a0, a1],
    C: [c0, c1],
    steps: p.transforms.map((row) => [
      parseOp(row[0] || 'fill(empty)'),
      parseOp(row[1] || row[0] || 'fill(empty)'),
    ]),
  };
}

export const PuzzleTrial: React.FC<PuzzleTrialProps> = ({
  setIdx,
  problemIdx,
  trialNumber,
  totalTrials,
  condition,
  specString: propSpecString,
  sheetProblemIdx,
  hintWindows = [20, 20, 20, 20],
  animSeconds = 1.6,
  uploadedProblem,
  onAnswerConfirmed,
  onExitStudy
}) => {
  const currentSet = SETS[setIdx] || SETS[0];
  const activeSheetProblemIdx = sheetProblemIdx !== undefined ? sheetProblemIdx : problemIdx;
  const specString = propSpecString || currentSet.specs[activeSheetProblemIdx] || currentSet.specs[0];
  const spec = uploadedProblem ? specFromUploaded(uploadedProblem) : parseSpec(specString);

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);

  useEffect(() => {
    setSelectedOption(null);
    setHintsUsed(0);
  }, [problemIdx, setIdx]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Trial Status & Calibration Header (Boundaries strictly hidden from participant) */}
      <div
        className="edge"
        style={{
          background: 'var(--sunken)',
          padding: '6px 14px',
          borderRadius: '10px',
          border: '1px solid var(--line)',
          fontSize: '0.82rem',
          minHeight: '36px'
        }}
      >
        <div className="l" style={{ gap: '10px', alignItems: 'center' }}>
          <span className="eyebrow" style={{ margin: 0, fontWeight: 600 }}>
            Question {trialNumber} of {totalTrials}
          </span>
        </div>

        <div className="r" style={{ alignItems: 'center' }}>
          <span
            className="meta"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.8rem',
              fontWeight: 500
            }}
          >
            <span className="live-dot" />
            <span>Eye tracking active</span>
          </span>
        </div>
      </div>

      {/* Main Study Grid with calibrated AOI boundaries */}
      <div
        className="qgrid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 0.9fr)',
          gap: '24px',
          alignItems: 'stretch'
        }}
      >
        <section className="panel qpanel" style={{ minWidth: 0, padding: '22px 26px' }}>
          <div className="phead" style={{ marginBottom: '14px' }}>
            <h2 className="ptitle" style={{ margin: 0 }}>A : B :: C : ?</h2>
          </div>

          <PuzzleFigures
            spec={spec}
            condition={condition}
            set={currentSet}
            problemIdx={activeSheetProblemIdx}
            uploadedProblem={uploadedProblem}
          />

          <CandidatePicker
            set={currentSet}
            problemIdx={activeSheetProblemIdx}
            selectedOption={selectedOption}
            uploadedProblem={uploadedProblem}
            onSelectOption={(num) => {
              setSelectedOption(num);
              journeyTracker.recordAnswerSelected(num);
            }}
          />

          <div className="edge" style={{ marginTop: '18px', borderTop: '1px solid var(--line)', paddingTop: '14px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="ibtn tb primary"
              disabled={selectedOption === null}
              onClick={() => selectedOption !== null && onAnswerConfirmed(selectedOption, hintsUsed)}
              style={{ borderRadius: '8px', padding: '0 18px', height: '38px', fontSize: '0.92rem' }}
            >
              <Icon name="i-check" />
              <span>Confirm answer</span>
            </button>
          </div>
        </section>

        <section style={{ minWidth: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
          <HintPlayer
            key={`hint-player-${setIdx}-${problemIdx}-${condition}`}
            spec={spec}
            condition={condition}
            windows={hintWindows}
            animSeconds={animSeconds}
            uploadedProblem={uploadedProblem}
            onHintsChanged={setHintsUsed}
            onHintAction={(action, hintIdx) => {
              const hintNum = hintIdx + 1;
              const hintName = `Clue ${hintNum}`;
              if (action === 'reveal' || action === 'select' || action === 'next') {
                journeyTracker.recordHintClick(hintNum, hintName, action);
              } else {
                journeyTracker.recordHintChange(hintNum, hintName);
              }
            }}
          />
        </section>
      </div>
    </div>
  );
};
