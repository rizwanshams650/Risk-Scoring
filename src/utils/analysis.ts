import type { Patient, PatientAnalysis, AssessmentSubmission } from '../types';
import {
  calculateRiskScores,
  hasFever,
  hasDataQualityIssue,
} from './riskScoring';

/**
 * Analyzes a single patient and returns analysis with risk scores
 */
export function analyzePatient(patient: Patient): PatientAnalysis {
  const riskScores = calculateRiskScores(patient);
  const hasDataIssue = hasDataQualityIssue(patient);
  const hasFeverValue = hasFever(patient);
  const isHighRisk = riskScores.totalScore >= 4;
  
  return {
    ...patient,
    riskScores,
    hasDataQualityIssue: hasDataIssue,
    hasFever: hasFeverValue,
    isHighRisk,
  };
}

/**
 * Analyzes all patients and returns the analysis results
 */
export function analyzePatients(patients: Patient[]): PatientAnalysis[] {
  return patients.map(analyzePatient);
}

/**
 * Generates assessment submission from analyzed patients
 */
export function generateAssessmentSubmission(
  analyzedPatients: PatientAnalysis[]
): AssessmentSubmission {
  const highRiskPatients: string[] = [];
  const feverPatients: string[] = [];
  const dataQualityIssues: string[] = [];
  
  analyzedPatients.forEach(patient => {
    if (patient.isHighRisk) {
      highRiskPatients.push(patient.patient_id);
    }
    
    if (patient.hasFever) {
      feverPatients.push(patient.patient_id);
    }
    
    if (patient.hasDataQualityIssue) {
      dataQualityIssues.push(patient.patient_id);
    }
  });
  
  // Sort arrays for consistency
  return {
    high_risk_patients: highRiskPatients.sort(),
    fever_patients: feverPatients.sort(),
    data_quality_issues: dataQualityIssues.sort(),
  };
}
