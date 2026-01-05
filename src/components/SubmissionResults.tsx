import type { SubmissionResponse } from '../types';

interface SubmissionResultsProps {
  results: SubmissionResponse['results'] | null;
}

export function SubmissionResults({ results }: SubmissionResultsProps) {
  if (!results) {
    return null;
  }

  return (
    <div className="submission-results">
      <h2>Submission Results</h2>
      <div className="score-card">
        <div className="main-score">
          <div className="score-value">{results.percentage}%</div>
          <div className="score-status">{results.status}</div>
          <div className="score-total">Score: {results.score.toFixed(2)}</div>
        </div>
        
        <div className="breakdown">
          <div className="breakdown-item">
            <h3>High Risk Patients</h3>
            <div className="breakdown-details">
              <span>Score: {results.breakdown.high_risk.score}/{results.breakdown.high_risk.max}</span>
              <span>Correct: {results.breakdown.high_risk.correct}</span>
              <span>Submitted: {results.breakdown.high_risk.submitted}</span>
              <span>Matches: {results.breakdown.high_risk.matches}</span>
            </div>
          </div>
          
          <div className="breakdown-item">
            <h3>Fever Patients</h3>
            <div className="breakdown-details">
              <span>Score: {results.breakdown.fever.score}/{results.breakdown.fever.max}</span>
              <span>Correct: {results.breakdown.fever.correct}</span>
              <span>Submitted: {results.breakdown.fever.submitted}</span>
              <span>Matches: {results.breakdown.fever.matches}</span>
            </div>
          </div>
          
          <div className="breakdown-item">
            <h3>Data Quality Issues</h3>
            <div className="breakdown-details">
              <span>Score: {results.breakdown.data_quality.score}/{results.breakdown.data_quality.max}</span>
              <span>Correct: {results.breakdown.data_quality.correct}</span>
              <span>Submitted: {results.breakdown.data_quality.submitted}</span>
              <span>Matches: {results.breakdown.data_quality.matches}</span>
            </div>
          </div>
        </div>
        
        <div className="feedback">
          {results.feedback.strengths.length > 0 && (
            <div className="feedback-section strengths">
              <h3>Strengths</h3>
              <ul>
                {results.feedback.strengths.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          
          {results.feedback.issues.length > 0 && (
            <div className="feedback-section issues">
              <h3>Issues</h3>
              <ul>
                {results.feedback.issues.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
        
        <div className="attempt-info">
          <p>Attempt: {results.attempt_number}</p>
          <p>Remaining Attempts: {results.remaining_attempts}</p>
          {results.is_personal_best && <p className="personal-best">🏆 Personal Best!</p>}
        </div>
      </div>
    </div>
  );
}
