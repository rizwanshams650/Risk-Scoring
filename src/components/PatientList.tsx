import type { PatientAnalysis } from '../types';

interface PatientListProps {
  patients: PatientAnalysis[];
}

export function PatientList({ patients }: PatientListProps) {
  return (
    <div className="patient-list">
      <h2>Patient Analysis ({patients.length} patients)</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Patient ID</th>
              <th>Name</th>
              <th>Age</th>
              <th>BP</th>
              <th>Temp</th>
              <th>BP Score</th>
              <th>Temp Score</th>
              <th>Age Score</th>
              <th>Total Score</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {patients.map(patient => (
              <tr
                key={patient.patient_id}
                className={
                  patient.isHighRisk
                    ? 'high-risk'
                    : patient.hasDataQualityIssue
                    ? 'data-quality-issue'
                    : ''
                }
              >
                <td>{patient.patient_id}</td>
                <td>{patient.name}</td>
                <td>{patient.age}</td>
                <td>{patient.blood_pressure}</td>
                <td>{patient.temperature}</td>
                <td>{patient.riskScores.bpScore}</td>
                <td>{patient.riskScores.tempScore}</td>
                <td>{patient.riskScores.ageScore}</td>
                <td className="total-score">{patient.riskScores.totalScore}</td>
                <td>
                  {patient.isHighRisk && <span className="badge high-risk-badge">High Risk</span>}
                  {patient.hasFever && <span className="badge fever-badge">Fever</span>}
                  {patient.hasDataQualityIssue && (
                    <span className="badge data-quality-badge">Data Issue</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
