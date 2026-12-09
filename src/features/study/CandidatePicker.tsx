import React, { useMemo } from 'react';
import { ProblemSet, optionCropPosition, sheetUrl } from '../../core/geometry/problems';
import { UploadedProblem, buildUploadedCandidateOptions } from '../../core/geometry/hint-builder';

interface CandidatePickerProps {
  set: ProblemSet;
  problemIdx: number;
  selectedOption: number | null;
  onSelectOption: (optionNum: number) => void;
  disabled?: boolean;
  uploadedProblem?: UploadedProblem;
}

export const CandidatePicker: React.FC<CandidatePickerProps> = ({
  set,
  problemIdx,
  selectedOption,
  onSelectOption,
  disabled,
  uploadedProblem
}) => {
  const options = [1, 2, 3, 4];
  const bgUrl = sheetUrl(set, problemIdx);
  const uploadedOptions = useMemo(
    () => (uploadedProblem ? buildUploadedCandidateOptions(uploadedProblem) : null),
    [uploadedProblem]
  );

  if (uploadedOptions) {
    return (
      <div className="choose" data-aoi="choose-d" style={{ marginTop: '14px' }}>
        <div className="edge" style={{ marginBottom: '8px' }}>
          <span className="lbl">Answer choices</span>
          <span className="meta">{selectedOption ? `Selected: Option ${selectedOption}` : 'Choose 1–4'}</span>
        </div>

        <div
          className="opts4"
          role="radiogroup"
          aria-label="Answer options"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '10px',
          }}
        >
          {options.map((num, idx) => {
            const isSelected = selectedOption === num;
            const shapes = uploadedOptions[idx];

            return (
              <div
                key={num}
                className={`cell ${isSelected ? 'target' : ''}`}
                onClick={() => !disabled && onSelectOption(num)}
                style={{ cursor: disabled ? 'default' : 'pointer' }}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectOption(num);
                  }}
                  style={{
                    width: '100%',
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    display: 'block',
                    cursor: disabled ? 'default' : 'pointer',
                  }}
                >
                  <svg viewBox="0 0 152 152" role="img" aria-label={`Option ${num}`} style={{ width: '100%', height: 'auto', display: 'block', borderRadius: '6px' }}>
                    <rect x=".5" y=".5" width="151" height="151" fill="#fff" stroke="#222" />
                    {shapes.map((s, sIdx) => (
                      <path
                        key={sIdx}
                        d={s.d}
                        transform={s.transform}
                        fill={s.fill}
                        stroke="#111"
                        strokeWidth={s.strokeWidth}
                        strokeLinejoin="round"
                      />
                    ))}
                  </svg>
                </button>
                <div className="cap" style={{ userSelect: 'none' }}>
                  <span>
                    <b>Option {num}</b>
                  </span>
                  {isSelected && <span className="mk" style={{ color: 'var(--ink)' }}>✓</span>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="choose" data-aoi="choose-d" style={{ marginTop: '14px' }}>
      <div className="edge" style={{ marginBottom: '8px' }}>
        <span className="lbl">Answer choices</span>
        <span className="meta">{selectedOption ? `Selected: Option ${selectedOption}` : 'Choose 1–4'}</span>
      </div>

      <div
        className="opts4"
        role="radiogroup"
        aria-label="Answer options"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: '10px',
          ['--img' as string]: bgUrl
        } as React.CSSProperties}
      >
        {options.map((num) => {
          const isSelected = selectedOption === num;
          const bgPos = optionCropPosition(num - 1);

          return (
            <div
              key={num}
              className={`cell ${isSelected ? 'target' : ''}`}
              onClick={() => !disabled && onSelectOption(num)}
              style={{ cursor: disabled ? 'default' : 'pointer' }}
            >
              <button
                type="button"
                className="opt"
                role="radio"
                aria-checked={isSelected}
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectOption(num);
                }}
                style={{
                  backgroundPosition: bgPos,
                  ['--img' as string]: bgUrl,
                  cursor: disabled ? 'default' : 'pointer'
                } as React.CSSProperties}
              />
              <div className="cap" style={{ userSelect: 'none' }}>
                <span>
                  <b>Option {num}</b>
                </span>
                {isSelected && <span className="mk" style={{ color: 'var(--ink)' }}>✓</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
