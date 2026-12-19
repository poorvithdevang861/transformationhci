import React, { useState, useEffect } from 'react';
import { ExperimentSession, TrialData, ProblemCondition } from '../../core/storage/types';
import { LocalStore } from '../../core/storage/local-store';
import {
  saveResultsToServer,
  fetchProblemSetsFromServer,
  fetchStudyConfigFromServer,
} from '../../core/storage/api-client';
import { gazeTracker } from '../../core/gaze/webgazer-service';
import { journeyTracker } from '../../core/gaze/journey-tracker';
import { SETS, curateParticipantSession, CuratedProblem } from '../../core/geometry/problems';
import { WelcomeStep } from './WelcomeStep';
import { IntroStep } from './IntroStep';
import { CalibrationStep } from './CalibrationStep';
import { PuzzleTrial } from './PuzzleTrial';
import { EffortStep } from './questionnaires/EffortStep';
import { NasaTlxStep } from './questionnaires/NasaTlxStep';
import { AgencyStep } from './questionnaires/AgencyStep';
import { SusStep } from './questionnaires/SusStep';
import { CompletionStep } from './CompletionStep';
import { AppView } from '../../components/common/Header';

interface StudyContainerProps {
  onNavigate: (view: AppView) => void;
  onStepChange?: (isLanding: boolean) => void;
}

type StudyStep = 'welcome' | 'intro' | 'calibrate' | 'trial' | 'effort' | 'tlx' | 'agency' | 'sus' | 'done';

export const StudyContainer: React.FC<StudyContainerProps> = ({ onNavigate, onStepChange }) => {
  const [step, setStep] = useState<StudyStep>('welcome');
  const [session, setSession] = useState<ExperimentSession | null>(null);
  const [trialIndex, setTrialIndex] = useState(0);
  const [trialStartTime, setTrialStartTime] = useState(0);

  useEffect(() => {
    onStepChange?.(step === 'welcome' || step === 'intro');
  }, [step, onStepChange]);

  useEffect(() => {
    fetchStudyConfigFromServer().then((serverCfg) => {
      if (serverCfg) {
        LocalStore.saveConfig({ ...LocalStore.getConfig(), ...serverCfg });
      }
    });
    fetchProblemSetsFromServer().then((serverSets) => {
      if (serverSets && serverSets.length > 0) {
        LocalStore.replaceProblemSets(serverSets);
      }
    });
  }, []);

  const config = LocalStore.getConfig();
  const mainQuestions = config.mainQuestions;
  const curatedProblems = session?.curatedProblems as (CuratedProblem & { uploadedProblem?: any })[] | undefined;
  const isCurated = Boolean(curatedProblems && curatedProblems.length > 0);
  const totalTrialsCount = isCurated && curatedProblems ? curatedProblems.length : mainQuestions.length;

  const handleStartWelcome = async (
    pid: string,
    mode: 'static' | 'animation' | 'randomise' | 'curated',
    deviceType: string
  ) => {
    const res = await gazeTracker.connectCamera();
    const latestConfig = LocalStore.getConfig();
    const activeUploadedSet = latestConfig.activeProblemSetId
      ? LocalStore.getProblemSets().find((s) => s.id === latestConfig.activeProblemSetId)
      : null;

    const curated = activeUploadedSet
      ? activeUploadedSet.problems.map((p, idx) => ({
          id: `uploaded-${p.id}`,
          category: (mode === 'static'
            ? 'static'
            : mode === 'randomise'
            ? idx % 2 === 0
              ? 'animated'
              : 'static'
            : 'animated') as 'animated' | 'static' | 'mixed',
          problemIdx: idx,
          globalId: p.id,
          title: `Problem ${p.id}`,
          setIdx: 0,
          sheetProblemIdx: idx,
          spec: '',
          answer: p.answer ?? 1,
          uploadedProblem: p,
        }))
      : curateParticipantSession();

    const newSession: ExperimentSession = {
      id: pid,
      mode: mode || 'curated',
      createdAt: new Date().toISOString(),
      eyeTracking: res.camera,
      device: { type: deviceType, w: window.innerWidth, h: window.innerHeight, touch: 'ontouchstart' in window },
      config: latestConfig,
      curatedProblems: curated,
      trials: [],
      survey: {}
    };
    setSession(newSession);
    LocalStore.saveSession(newSession);
    setStep('intro');
  };

  const handleBeginTrials = () => {
    setTrialIndex(0);
    setTrialStartTime(performance.now());
    gazeTracker.startRecording();
    if (session) {
      const pIdx = isCurated && curatedProblems ? (curatedProblems[0].globalId || 1) : (mainQuestions[0] + 1);
      journeyTracker.startTrial(session.id, session.id, pIdx);
    }
    setStep('trial');
  };

  const handleExitStudy = () => {
    if (window.confirm('Exit study and return to home screen? Current session progress will be cancelled.')) {
      gazeTracker.stopRecording();
      setStep('welcome');
    }
  };

  const handleAnswerTrial = (choice: number, hintsUsed: number) => {
    if (!session) return;
    const qGrid = (document.querySelector('.qgrid') || document.querySelector('.qpanel')) as HTMLElement | null;
    const gazeRes = gazeTracker.stopRecording(qGrid);

    let problemIdx = mainQuestions[trialIndex];
    let correctAns = SETS[config.mainSet].answers[problemIdx];
    let condition: ProblemCondition =
      session.mode === 'randomise'
        ? (trialIndex % 2 === 0 ? 'animated' : 'static')
        : session.mode === 'animation'
        ? 'animated'
        : 'static';

    if (isCurated && curatedProblems && curatedProblems[trialIndex]) {
      const curProblem = curatedProblems[trialIndex];
      problemIdx = curProblem.problemIdx;
      correctAns = curProblem.answer;
      condition = curProblem.category;
    }

    const isCorrect = choice === correctAns;
    const elapsed = Math.round(performance.now() - trialStartTime);
    const journeyRes = journeyTracker.completeTrial(choice, isCorrect);

    const trial: TrialData = {
      idx: trialIndex + 1,
      problemIdx,
      condition,
      choice,
      answer: correctAns,
      correct: isCorrect,
      timeMs: elapsed,
      hintsUsed,
      aoi: gazeRes.aoiMetrics,
      samples: gazeRes.samples,
      fixations: gazeRes.fixations,
      boundaries: gazeRes.boundaries,
      journeyEvents: journeyRes.events,
      hintJourneys: journeyRes.hintJourneys,
      gazeQuality: gazeRes.gazeQuality
    };

    const updatedTrials = [...session.trials, trial];
    const updatedSession = { ...session, trials: updatedTrials };
    setSession(updatedSession);
    LocalStore.saveSession(updatedSession);
    saveResultsToServer(updatedSession).then((res) => {
      if (res.folderUrl) {
        const withUrl = { ...updatedSession, driveFolderUrl: res.folderUrl };
        setSession(withUrl);
        LocalStore.saveSession(withUrl);
      }
    });

    if (trialIndex + 1 < totalTrialsCount) {
      const nextIdx = trialIndex + 1;
      setTrialIndex(nextIdx);
      setTrialStartTime(performance.now());
      gazeTracker.startRecording();
      const nextPIdx = isCurated && curatedProblems
        ? (curatedProblems[nextIdx].globalId || nextIdx + 1)
        : (mainQuestions[nextIdx] + 1);
      journeyTracker.startTrial(session.id, session.id, nextPIdx);
    } else {
      setStep('effort');
    }
  };

  const updateSurveyFieldsAndNext = (
    patch: Partial<ExperimentSession['survey']>,
    nextStep: StudyStep
  ) => {
    if (!session) return;
    const updated = { ...session, survey: { ...session.survey, ...patch } };
    if (nextStep === 'done') updated.completedAt = new Date().toISOString();
    setSession(updated);
    LocalStore.saveSession(updated);
    saveResultsToServer(updated).then((res) => {
      if (res.folderUrl) {
        const withUrl = { ...updated, driveFolderUrl: res.folderUrl };
        setSession(withUrl);
        LocalStore.saveSession(withUrl);
      }
    });
    setStep(nextStep);
  };

  const averageConditionMaps = (
    byCond: Record<ProblemCondition, Record<string, number>>
  ): Record<string, number> => {
    const conds: ProblemCondition[] = ['static', 'animated', 'mixed'];
    const keys = Object.keys(byCond.static || {});
    const avg: Record<string, number> = {};
    keys.forEach((k) => {
      const sum = conds.reduce((acc, c) => acc + (byCond[c]?.[k] ?? 0), 0);
      avg[k] = Number((sum / conds.length).toFixed(2));
    });
    return avg;
  };

  return (
    <div style={{ maxWidth: 'min(1680px, 96vw)', margin: '0 auto', width: '100%', paddingBottom: '24px' }}>
      {step === 'welcome' && <WelcomeStep onStart={handleStartWelcome} />}
      {step === 'intro' && session && (
        <IntroStep
          mode={session.mode}
          onBegin={() => setStep('calibrate')}
          onBack={() => setStep('welcome')}
        />
      )}
      {step === 'calibrate' && session && (
        <CalibrationStep
          participantId={session.id}
          onComplete={handleBeginTrials}
          onBack={() => setStep('intro')}
        />
      )}
      {step === 'trial' && session && (
        <PuzzleTrial
          setIdx={isCurated && curatedProblems && curatedProblems[trialIndex] ? curatedProblems[trialIndex].setIdx : config.mainSet}
          problemIdx={isCurated && curatedProblems && curatedProblems[trialIndex] ? curatedProblems[trialIndex].problemIdx : mainQuestions[trialIndex]}
          sheetProblemIdx={isCurated && curatedProblems && curatedProblems[trialIndex] ? curatedProblems[trialIndex].sheetProblemIdx : mainQuestions[trialIndex]}
          specString={isCurated && curatedProblems && curatedProblems[trialIndex] ? curatedProblems[trialIndex].spec : undefined}
          uploadedProblem={isCurated && curatedProblems && curatedProblems[trialIndex] ? curatedProblems[trialIndex].uploadedProblem : undefined}
          trialNumber={trialIndex + 1}
          totalTrials={totalTrialsCount}
          condition={
            isCurated && curatedProblems && curatedProblems[trialIndex]
              ? curatedProblems[trialIndex].category
              : session.mode === 'randomise'
              ? (trialIndex % 2 === 0 ? 'animated' : 'static')
              : session.mode === 'animation'
              ? 'animated'
              : 'static'
          }
          hintWindows={config.hintWindows}
          animSeconds={config.animSeconds}
          onAnswerConfirmed={handleAnswerTrial}
          onExitStudy={handleExitStudy}
        />
      )}
      {step === 'effort' && (
        <EffortStep
          onComplete={(byCond) => {
            const avg = Number(((byCond.static + byCond.animated + byCond.mixed) / 3).toFixed(2));
            updateSurveyFieldsAndNext({ mentalEffort: avg, mentalEffortByCondition: byCond }, 'tlx');
          }}
        />
      )}
      {step === 'tlx' && (
        <NasaTlxStep
          onComplete={(byCond) => {
            updateSurveyFieldsAndNext(
              { tlx: averageConditionMaps(byCond), tlxByCondition: byCond },
              'agency'
            );
          }}
          onBack={() => setStep('effort')}
        />
      )}
      {step === 'agency' && (
        <AgencyStep
          onComplete={(byCond) => {
            updateSurveyFieldsAndNext(
              { agency: averageConditionMaps(byCond), agencyByCondition: byCond },
              'sus'
            );
          }}
          onBack={() => setStep('tlx')}
        />
      )}
      {step === 'sus' && (
        <SusStep
          onComplete={(byCond, comments) => {
            updateSurveyFieldsAndNext(
              { sus: averageConditionMaps(byCond), susByCondition: byCond, comments },
              'done'
            );
          }}
          onBack={() => setStep('agency')}
        />
      )}
      {step === 'done' && session && (
        <CompletionStep session={session} onNewSession={() => setStep('welcome')} onOpenResearcher={() => onNavigate('researcher')} />
      )}
    </div>
  );
};
