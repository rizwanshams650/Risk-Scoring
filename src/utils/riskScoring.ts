import type { Patient, RiskScores } from '../types';

/**
 * Parses blood pressure string (e.g., "120/80") and returns systolic and diastolic values
 * Returns null if invalid or missing
 */
function parseBloodPressure(bp: string | null | undefined): { systolic: number; diastolic: number } | null {
  if (!bp || typeof bp !== 'string') {
    return null;
  }
  
  const trimmed = bp.trim();
  if (trimmed === '' || trimmed === 'N/A' || trimmed.toUpperCase() === 'INVALID') {
    return null;
  }
  
  // Handle cases like "150/" or "/90"
  if (trimmed.endsWith('/') || trimmed.startsWith('/')) {
    return null;
  }
  
  const parts = trimmed.split('/');
  if (parts.length !== 2) {
    return null;
  }
  
  const systolic = parseFloat(parts[0].trim());
  const diastolic = parseFloat(parts[1].trim());
  
  if (isNaN(systolic) || isNaN(diastolic)) {
    return null;
  }
  
  return { systolic, diastolic };
}

/**
 * Calculates blood pressure risk score
 * Returns 0 for invalid/missing data
 * 
 * Rules:
 * - Normal (Systolic <120 AND Diastolic <80): 1 point
 * - Elevated (Systolic 120‑129 AND Diastolic <80): 2 points
 * - Stage 1 (Systolic 130‑139 OR Diastolic 80‑89): 3 points
 * - Stage 2 (Systolic ≥140 OR Diastolic ≥90): 4 points
 * 
 * If systolic and diastolic fall into different categories, use the higher risk stage.
 * 
 * Implementation: Check conditions in priority order (highest to lowest risk),
 * but when conditions use OR, we need to check both readings independently.
 */
export function calculateBPScore(patient: Patient): number {
  const bp = parseBloodPressure(patient.blood_pressure);
  
  if (!bp) {
    return 0; // Invalid/Missing Data
  }
  
  const { systolic, diastolic } = bp;
  
  // Determine the maximum stage that either reading qualifies for
  let maxStage = 0;
  
  // Check Stage 2: Systolic ≥140 OR Diastolic ≥90
  if (systolic >= 140 || diastolic >= 90) {
    maxStage = Math.max(maxStage, 4);
  }
  
  // Check Stage 1: Systolic 130‑139 OR Diastolic 80‑89
  if ((systolic >= 130 && systolic <= 139) || (diastolic >= 80 && diastolic <= 89)) {
    maxStage = Math.max(maxStage, 3);
  }
  
  // Check Elevated: Systolic 120‑129 AND Diastolic <80 (requires both conditions)
  if (systolic >= 120 && systolic <= 129 && diastolic < 80) {
    maxStage = Math.max(maxStage, 2);
  }
  
  // Check Normal: Systolic <120 AND Diastolic <80 (requires both conditions)
  if (systolic < 120 && diastolic < 80) {
    maxStage = Math.max(maxStage, 1);
  }
  
  return maxStage;
}

/**
 * Parses temperature value
 * Returns null if invalid or missing
 */
function parseTemperature(temp: number | string | null | undefined): number | null {
  if (temp === null || temp === undefined || temp === '') {
    return null;
  }
  
  if (typeof temp === 'number') {
    return isNaN(temp) ? null : temp;
  }
  
  if (typeof temp === 'string') {
    const trimmed = temp.trim().toUpperCase();
    if (trimmed === '' || trimmed === 'N/A' || trimmed === 'INVALID' || trimmed === 'TEMP_ERROR') {
      return null;
    }
    
    const parsed = parseFloat(trimmed);
    return isNaN(parsed) ? null : parsed;
  }
  
  return null;
}

/**
 * Calculates temperature risk score
 * Returns 0 for invalid/missing data
 */
export function calculateTempScore(patient: Patient): number {
  const temp = parseTemperature(patient.temperature);
  
  if (temp === null) {
    return 0; // Invalid/Missing Data
  }
  
  if (temp <= 99.5) {
    return 0; // Normal
  } else if (temp >= 99.6 && temp <= 100.9) {
    return 1; // Low Fever
  } else {
    return 2; // High Fever (≥101°F)
  }
}

/**
 * Checks if patient has fever (temperature ≥ 99.6°F)
 */
export function hasFever(patient: Patient): boolean {
  const temp = parseTemperature(patient.temperature);
  return temp !== null && temp >= 99.6;
}

/**
 * Parses age value
 * Returns null if invalid or missing
 * Handles non-numeric strings like "fifty-three", "unknown", etc.
 */
function parseAge(age: number | string | null | undefined): number | null {
  if (age === null || age === undefined || age === '') {
    return null;
  }
  
  if (typeof age === 'number') {
    return isNaN(age) ? null : age;
  }
  
  if (typeof age === 'string') {
    const trimmed = age.trim();
    if (trimmed === '') {
      return null;
    }
    
    // Check for common invalid string values
    const upperTrimmed = trimmed.toUpperCase();
    if (upperTrimmed === 'UNKNOWN' || upperTrimmed === 'N/A' || upperTrimmed === 'INVALID') {
      return null;
    }
    
    // Try to parse as number
    const parsed = parseFloat(trimmed);
    
    // If parseFloat returns NaN, it's likely a non-numeric string like "fifty-three"
    if (isNaN(parsed)) {
      return null;
    }
    
    return parsed;
  }
  
  return null;
}

/**
 * Calculates age risk score
 * Returns 0 for invalid/missing data
 */
export function calculateAgeScore(patient: Patient): number {
  const age = parseAge(patient.age);
  
  if (age === null) {
    return 0; // Invalid/Missing Data
  }
  
  if (age < 40) {
    return 1; // Under 40
  } else if (age >= 40 && age <= 65) {
    return 1; // 40-65 (inclusive)
  } else {
    return 2; // Over 65
  }
}

/**
 * Checks if patient has data quality issues
 */
export function hasDataQualityIssue(patient: Patient): boolean {
  const bp = parseBloodPressure(patient.blood_pressure);
  const temp = parseTemperature(patient.temperature);
  const age = parseAge(patient.age);
  
  return bp === null || temp === null || age === null;
}

/**
 * Calculates all risk scores for a patient
 */
export function calculateRiskScores(patient: Patient): RiskScores {
  const bpScore = calculateBPScore(patient);
  const tempScore = calculateTempScore(patient);
  const ageScore = calculateAgeScore(patient);
  const totalScore = bpScore + tempScore + ageScore;
  
  return {
    bpScore,
    tempScore,
    ageScore,
    totalScore,
  };
}
