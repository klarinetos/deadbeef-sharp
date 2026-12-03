import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { describeAnswer, gradeAnswer, initialKey } from '../quiz/answers';
import { createModePicker, type ModePicker } from '../quiz/picker';
import { makeFreshQuestion } from '../quiz/questions';
import type { AnswerPart, AnswerRecord, Choice, ChoicePart, Question, Settings } from '../quiz/types';
import { formatClock, formatCountdown, type SessionTiming } from '../quiz/timer';
import { ChallengeInput, IntervalInput, TonesInput } from './AnswerInputs';
import { PixelHeart } from './PixelHeart';

interface QuizScreenProps {
  settings: Settings;
  onFinish: (records: AnswerRecord[], timing: SessionTiming) => void;
}

/** A wrong answer costs a sprint life; a right answer with an unneeded switch (no point) doesn't. */
const losesLife = (record: AnswerRecord) => !record.correct && !record.noPoint;

/** How often the clock on screen updates. */
const TICK_MS = 200;
/** A sprint's clock turns red for the last few seconds. */
const SPRINT_WARNING_MS = 10_000;

/** The current answer key for each answer part, by part id. */
type Selections = Record<string, string>;

interface QuizState {
  pick: ModePicker;
  question: Question;
  number: number;
  records: AnswerRecord[];
  selections: Selections;
  checked: boolean;
}

/** Tone and interval inputs start with a value; button parts start with nothing chosen. */
function initialSelections(question: Question): Selections {
  const selections: Selections = {};
  for (const part of question.parts) {
    const key = initialKey(part);
    if (key !== undefined) selections[part.id] = key;
  }
  return selections;
}

export function QuizScreen({ settings, onFinish }: QuizScreenProps) {
  // One initializer, so the picker and the first question always belong together.
  const [state, setState] = useState<QuizState>(() => {
    const pick = createModePicker(settings, Math.random);
    const question = makeFreshQuestion(pick(), settings, Math.random, null);
    return {
      pick,
      question,
      number: 1,
      records: [],
      selections: initialSelections(question),
      checked: false,
    };
  });
  const { question, number, records, selections, checked } = state;

  const sprint = settings.gameMode === 'sprint';
  const limitMs = settings.sprintSeconds * 1000;
  const total = sprint || settings.unlimited ? null : settings.count;
  const multiPart = question.parts.length > 1;
  const complete = question.parts.every((part) => part.id in selections);
  const lastRecord = records[records.length - 1];
  // A sprint loses a life for each wrong answer (not for a no-point respelling) and ends at none.
  const livesLeft = sprint ? settings.sprintLives - records.filter(losesLife).length : 0;
  const outOfLives = sprint && livesLeft <= 0;
  const isLast = (total !== null && number >= total) || outOfLives;
  const score = records.filter((record) => record.correct).length;

  // The clock starts with the first question. Classic stops it when the last question is
  // answered (reading the last feedback doesn't count); a sprint ends the session at zero.
  const [startedAt] = useState(() => performance.now());
  const [now, setNow] = useState(startedAt);
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const elapsed = (stoppedAt ?? now) - startedAt;
  const remaining = limitMs - elapsed;

  // The latest records, for finishing from the timer, which outlives renders.
  const latestRecords = useRef(records);
  latestRecords.current = records;
  const finished = useRef(false);

  function finish(finalRecords: AnswerRecord[]) {
    if (finished.current) return;
    finished.current = true;
    const end = stoppedAt ?? performance.now();
    const ran = end - startedAt;
    onFinish(
      finalRecords,
      sprint
        ? {
            mode: 'sprint',
            elapsedMs: Math.min(ran, limitMs),
            limitMs,
            outOfLives: finalRecords.filter(losesLife).length >= settings.sprintLives,
          }
        : { mode: 'classic', elapsedMs: ran },
    );
  }

  useEffect(() => {
    if (stoppedAt !== null) return;
    const id = setInterval(() => {
      const t = performance.now();
      setNow(t);
      if (sprint && t - startedAt >= limitMs) finish(latestRecords.current);
    }, TICK_MS);
    return () => clearInterval(id);
    // finish only reads refs and values fixed for the session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stoppedAt]);

  const nextButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (checked) nextButton.current?.focus();
  }, [checked]);

  // Each question first lays out normally. If it's taller than the screen, switch to the
  // compact layout before the browser paints, so it fits without scrolling and never
  // visibly jumps. (The compact styles only exist on phone-sized screens.)
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    if (!compact && document.documentElement.scrollHeight > window.innerHeight) setCompact(true);
  }, [question, compact]);

  function check(chosen: Selections) {
    const grades = question.parts.map((part) => gradeAnswer(part, chosen[part.id]));
    const record: AnswerRecord = {
      modeId: question.modeId,
      text: question.text,
      given: question.parts.map((part) => describeAnswer(part, chosen[part.id])).join(', '),
      answer: question.answerLabel,
      correct: grades.every((grade) => grade === 'correct'),
      noPoint: grades.includes('noPoint') && !grades.includes('wrong'),
    };
    // The clock stops on the last answer: the last of a set, or the one that loses the last life.
    if (isLast || (sprint && losesLife(record) && livesLeft <= 1)) setStoppedAt(performance.now());
    setState({
      ...state,
      selections: chosen,
      checked: true,
      records: [...records, record],
    });
  }

  // Every answer waits for Check, so a mis-tap can still be changed.
  function select(part: AnswerPart, key: string) {
    if (checked) return;
    setState({ ...state, selections: { ...selections, [part.id]: key } });
  }

  function next() {
    if (isLast) {
      finish(records);
      return;
    }
    // Picking happens here, outside any state updater, so each call advances the picker exactly once.
    const nextQuestion = makeFreshQuestion(state.pick(), settings, Math.random, question.signature);
    setCompact(false);
    setState({
      ...state,
      question: nextQuestion,
      number: number + 1,
      selections: initialSelections(nextQuestion),
      checked: false,
    });
  }

  function choiceState(part: ChoicePart, choice: Choice): string {
    const selected = selections[part.id] === choice.key;
    if (!checked) return selected ? 'is-selected' : '';
    if (choice.key === part.answerKey) return 'is-correct';
    if (selected) return 'is-wrong';
    return 'is-dim';
  }

  function renderPart(part: AnswerPart) {
    if (part.kind === 'choice') {
      return (
        <div className={`choices choices-${part.layout}`} role="group" aria-label={part.label}>
          {part.choices.map((choice) => (
            <button
              key={choice.key}
              type="button"
              className={`choice ${choiceState(part, choice)}`}
              aria-label={choice.longLabel ?? choice.label}
              aria-pressed={!checked ? selections[part.id] === choice.key : undefined}
              style={choice.row ? { gridRow: choice.row, gridColumn: choice.column } : undefined}
              disabled={checked}
              onClick={() => select(part, choice.key)}
            >
              <span className="choice-label">{choice.label}</span>
              {choice.detail && <span className="choice-detail">{choice.detail}</span>}
            </button>
          ))}
        </div>
      );
    }

    const grade = checked ? gradeAnswer(part, selections[part.id]) : null;
    const result = grade === 'correct' ? 'is-correct' : grade === 'noPoint' ? 'is-partial' : grade ? 'is-wrong' : '';
    const inputProps = {
      value: selections[part.id],
      disabled: checked,
      onChange: (key: string) => select(part, key),
      wide: part.wide,
      // A wrong interval gets struck through, with the right one written above it.
      correction: grade === 'wrong' && part.kind === 'interval' ? part.answerNames : undefined,
    };
    return (
      <div className={`answer-input-frame ${result}`}>
        {part.kind === 'tones' ? (
          <TonesInput {...inputProps} />
        ) : part.challenge ? (
          <ChallengeInput {...inputProps} preset={part.challenge.preset} />
        ) : (
          <IntervalInput {...inputProps} />
        )}
      </div>
    );
  }

  const completed = checked ? number : number - 1;
  const outcome =
    !checked || !lastRecord ? '' : lastRecord.correct ? 'correct' : lastRecord.noPoint ? 'partial' : 'wrong';
  const notes = checked ? answerNotes(question, lastRecord, outOfLives) : [];

  return (
    <div className={`quiz ${compact ? 'compact' : ''} ${settings.input.leftHanded ? 'left-handed' : ''}`}>
      <div className="quiz-bar">
        <span className="quiz-progress">{total ? `Question ${number} of ${total}` : `Question ${number}`}</span>
        <span className="quiz-score">
          {score} correct{records.length > 0 && ` of ${records.length}`}
        </span>
        <button type="button" className="button ghost small" onClick={() => finish(records)}>
          End
        </button>
      </div>
      {/* A sprint's bar is the time left; classic's is the questions done. Unlimited has only the clock. */}
      <div className="quiz-timer-row">
        {sprint && (
          <span
            className="quiz-lives"
            role="img"
            aria-label={`${Math.max(livesLeft, 0)} of ${settings.sprintLives} lives left`}
          >
            {Array.from({ length: settings.sprintLives }, (_, i) => (
              <PixelHeart key={i} className={`heart ${i < livesLeft ? '' : 'is-empty'}`} />
            ))}
          </span>
        )}
        {(sprint || total) && (
          <div className="progress-track" aria-hidden="true">
            <div
              className={`progress-fill ${sprint ? 'is-time' : ''}`}
              style={{
                width: `${sprint ? Math.max(0, remaining / limitMs) * 100 : (completed / total!) * 100}%`,
              }}
            />
          </div>
        )}
        <span
          className={`quiz-clock ${sprint && remaining <= SPRINT_WARNING_MS ? 'is-warning' : ''}`}
          role="timer"
          aria-label={sprint ? 'Time left' : 'Time'}
        >
          {sprint ? formatCountdown(remaining) : formatClock(elapsed)}
        </span>
      </div>

      <section className="prompt-card">
        <p className="prompt-title">{question.title}</p>
        <p className="prompt">{question.prompt}</p>
        <p className="prompt-hint">{question.hint}</p>
        {question.tip && <p className="prompt-tip">{question.tip}</p>}
        {question.badge && <p className="prompt-badge">{question.badge}</p>}
      </section>

      {/*
        One button, always in the same spot: Check, then Next in the colour of the result.
        The answer itself shows on the buttons or the counter, with any notes under it.
      */}
      <div className="feedback-slot">
        <div className="check-row">
          {!checked && !complete && (
            <span className="setting-help">{multiPart ? 'Pick an answer in each row.' : 'Pick an answer.'}</span>
          )}
          <button
            ref={nextButton}
            type="button"
            className={`button primary check-button ${checked ? `is-${outcome}` : ''}`}
            disabled={!checked && !complete}
            onClick={checked ? next : () => check(selections)}
          >
            {!checked ? 'Check' : isLast ? 'See results' : 'Next'}
          </button>
        </div>
      </div>

      {question.parts.map((part) => (
        <div className="answer-part" key={part.id}>
          {multiPart && <h2 className="setting-label">{part.label}</h2>}
          {renderPart(part)}
        </div>
      ))}

      {checked && notes.length > 0 && (
        <div className="answer-notes" aria-live="polite">
          {notes.map((note) => (
            <p key={note} className={`answer-note is-${outcome}`}>
              {note}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** Short notes under the answer after checking, for what the buttons and counters can't show. */
function answerNotes(question: Question, record: AnswerRecord | undefined, outOfLives: boolean): string[] {
  if (!record) return [];
  const notes: string[] = [];
  if (record.noPoint) notes.push("Right size, but you switched when you didn't need to, so no point.");
  if (!record.correct && !record.noPoint) {
    for (const part of question.parts) {
      // The tone counter has no spot for the right answer yet, so it's written out.
      if (part.kind === 'tones') notes.push(`The answer is ${question.answerLabel}.`);
      if (part.kind === 'interval' && part.challenge && !part.answerKey.startsWith(part.challenge.preset)) {
        notes.push(`There's no ${part.challenge.preset === 'A' ? 'augmented' : 'diminished'} way to spell it.`);
      }
    }
  }
  if (outOfLives) notes.push('That was your last life.');
  return notes;
}
