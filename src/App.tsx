import { useState, useEffect } from 'react';
import type { Patient, PatientAnalysis, AssessmentSubmission, SubmissionResponse } from './types';
import { fetchAllPatients, submitAssessment } from './services/api';
import { analyzePatients, generateAssessmentSubmission } from './utils/analysis';
import { PatientList } from './components/PatientList';
import { SubmissionResults } from './components/SubmissionResults';
import './App.css';

function App() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [analyzedPatients, setAnalyzedPatients] = useState<PatientAnalysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submissionResults, setSubmissionResults] = useState<SubmissionResponse['results'] | null>(null);
  const [submission, setSubmission] = useState<AssessmentSubmission | null>(null);

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (patients.length > 0) {
      const analyzed = analyzePatients(patients);
      setAnalyzedPatients(analyzed);
      const submissionData = generateAssessmentSubmission(analyzed);
      setSubmission(submissionData);
    }
  }, [patients]);

  async function loadPatients() {
    setLoading(true);
    setError(null);
    setLoadingProgress('Starting...');
    try {
      const data = await fetchAllPatients((page, totalPages) => {
        setLoadingProgress(`Fetching page ${page} of ${totalPages}...`);
      });
      setPatients(data);
      setLoadingProgress(`Loaded ${data.length} patients`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load patients');
      console.error('Error loading patients:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit() {
    if (!submission) {
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await submitAssessment(submission);
      setSubmissionResults(response.results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assessment');
      console.error('Error submitting assessment:', err);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="app">
        <div className="loading">
          <div>Loading patients...</div>
          {loadingProgress && <div className="loading-progress">{loadingProgress}</div>}
        </div>
      </div>
    );
  }

  if (error && patients.length === 0) {
    return (
      <div className="app">
        <div className="error">
          <p>Error: {error}</p>
          <button onClick={loadPatients}>Retry</button>
        </div>
      </div>
    );
  }

  const highRiskCount = analyzedPatients.filter(p => p.isHighRisk).length;
  const feverCount = analyzedPatients.filter(p => p.hasFever).length;
  const dataQualityCount = analyzedPatients.filter(p => p.hasDataQualityIssue).length;

  return (
    <div className="app">
      <header>
        <h1>Healthcare API Assessment</h1>
        <p>DemoMed Healthcare API - Patient Risk Scoring System</p>
      </header>

      {error && (
        <div className="error-banner">
          <p>Error: {error}</p>
          <button onClick={loadPatients}>Retry</button>
        </div>
      )}

      <div className="summary">
        <div className="summary-card">
          <h3>Total Patients</h3>
          <div className="summary-value">{analyzedPatients.length}</div>
        </div>
        <div className="summary-card">
          <h3>High Risk (≥4)</h3>
          <div className="summary-value">{highRiskCount}</div>
        </div>
        <div className="summary-card">
          <h3>Fever (≥99.6°F)</h3>
          <div className="summary-value">{feverCount}</div>
        </div>
        <div className="summary-card">
          <h3>Data Quality Issues</h3>
          <div className="summary-value">{dataQualityCount}</div>
        </div>
      </div>

      {submission && (
        <div className="submission-section">
          <h2>Assessment Submission</h2>
          <div className="submission-preview">
            <div className="submission-item">
              <strong>High Risk Patients ({submission.high_risk_patients.length}):</strong>
              <div className="patient-ids">
                {submission.high_risk_patients.join(', ') || 'None'}
              </div>
            </div>
            <div className="submission-item">
              <strong>Fever Patients ({submission.fever_patients.length}):</strong>
              <div className="patient-ids">
                {submission.fever_patients.join(', ') || 'None'}
              </div>
            </div>
            <div className="submission-item">
              <strong>Data Quality Issues ({submission.data_quality_issues.length}):</strong>
              <div className="patient-ids">
                {submission.data_quality_issues.join(', ') || 'None'}
              </div>
            </div>
          </div>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="submit-button"
          >
            {submitting ? 'Submitting...' : 'Submit Assessment'}
          </button>
        </div>
      )}

      {submissionResults && <SubmissionResults results={submissionResults} />}

      <PatientList patients={analyzedPatients} />
    </div>
  );
}

export default App;
