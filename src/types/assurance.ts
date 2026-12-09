export type ModuleId =
  | "overview"
  | "inventory"
  | "walkthrough"
  | "testing"
  | "evidence"
  | "exceptions"
  | "remediation"
  | "reports"
  | "methodology";

export type ReviewStatus =
  | "Draft"
  | "Submitted for Review"
  | "Reviewed - Changes Requested"
  | "Approved";

export type ControlNature = "Preventive" | "Detective";
export type ControlAutomation = "Manual" | "Automated" | "IT-Dependent Manual";
export type ControlFrequency =
  | "Continuous / Real-time"
  | "Daily"
  | "Weekly"
  | "Monthly"
  | "Quarterly"
  | "Annual"
  | "Event-Driven";

export type DesignRating =
  | "Effective"
  | "Partially Effective"
  | "Ineffective"
  | "Insufficient Evidence"
  | "Not Assessed";

export type OperatingConclusion =
  | "Effective"
  | "Effective with Observations"
  | "Ineffective"
  | "Unable to Conclude"
  | "Not Tested";

export type SampleResult =
  | "Pass"
  | "Fail"
  | "Partial"
  | "Unable to conclude"
  | "Not applicable";

export type EvidenceClassification =
  | "Sufficient"
  | "Sufficient with observations"
  | "Insufficient"
  | "Inconsistent"
  | "Missing"
  | "Requires further validation";

export type RiskSignificance = "Critical" | "High" | "Medium" | "Low";

export type ExceptionNature =
  | "Isolated Testing Deviation"
  | "Systemic Control Weakness"
  | "Pending Root-Cause Analysis";

export type DeficiencySeverity =
  | "Control Deficiency"
  | "Significant Deficiency"
  | "Material Weakness";

export type RemediationStatus =
  | "Not Started"
  | "In Progress"
  | "Implemented - Pending Retest"
  | "Retesting"
  | "Closed";

export type EvidenceDimensionKey =
  | "completeness"
  | "accuracy"
  | "consistency"
  | "traceability"
  | "relevance"
  | "timeliness"
  | "sufficiency";

// 1. User
export interface User {
  id: string;
  name: string;
  role:
    | "Control Testing Analyst"
    | "Assurance Reviewer"
    | "Risk & Governance Manager"
    | "Operational Risk Specialist";
  department: string;
}

// 2. Risk
export interface Risk {
  id: string;
  code: string;
  category: string;
  title: string;
  statement: string;
  inherentSeverity: RiskSignificance;
}

// 3. Control
export interface Control {
  id: string;
  riskId: string;
  name: string;
  riskCategory: string;
  riskStatement: string;
  controlObjective: string;
  controlDescription: string;
  controlOwner: string;
  controlOperator: string;
  frequency: ControlFrequency;
  nature: ControlNature;
  automation: ControlAutomation;
  isKeyControl: boolean;
  systemsInvolved: string[];
  populationSource: string;
  testingPeriod: string;
  evidenceRequirements: string;
  isSyntheticDemo: boolean;
  updatedAt: string;
}

// 4. Walkthrough
export interface Walkthrough {
  id: string;
  controlId: string;
  walkthroughDate: string;
  facilitatorId: string;
  participants: string;
  processDescription: string;
  executionSteps: string[];
  responsibleParties: string;
  inputsAndOutputs: string;
  systemsAndDependencies: string;
  observedFrequency: ControlFrequency;
  evidenceProduced: string;
  identifiedDesignWeaknesses: string;
  reviewStatus: ReviewStatus;
  updatedAt: string;
}

// 5. DesignAssessment
export interface DesignAttributeEvaluation {
  attribute:
    | "Risk Coverage"
    | "Appropriate Ownership"
    | "Defined Responsibilities"
    | "Frequency Suitability"
    | "Precision"
    | "Completeness of Execution Steps"
    | "Evidence Generation"
    | "Escalation & Exception Handling";
  rating: DesignRating;
  rationale: string;
}

export interface DesignAssessment {
  id: string;
  controlId: string;
  walkthroughId: string;
  assessorId: string;
  reviewerId?: string;
  attributes: DesignAttributeEvaluation[];
  overallDesignConclusion: DesignRating;
  overallRationale: string;
  reviewStatus: ReviewStatus;
  reviewerComments: string;
  assessedAt: string;
}

// 6. Population
export interface Population {
  id: string;
  controlId: string;
  sourceSystem: string;
  extractionQueryOrMethod: string;
  extractionDate: string;
  periodCovered: string;
  totalPopulationSize: number;
  completenessVerified: boolean;
  completenessEvidenceNote: string;
}

// 7. TestingPlan
export interface TestingPlan {
  id: string;
  controlId: string;
  populationId: string;
  testerId: string;
  reviewerId?: string;
  testingObjectives: string;
  scopeAndPeriod: string;
  testingProcedures: string[];
  samplingMethodology: string;
  targetSampleSize: number;
  overallOperatingConclusion: OperatingConclusion;
  overallConclusionRationale: string;
  deviationEvaluationSummary: string;
  reviewStatus: ReviewStatus;
  reviewerComments: string;
  updatedAt: string;
}

// 8. Sample
export interface Sample {
  id: string;
  controlId: string;
  testingPlanId: string;
  sampleRef: string;
  selectionBasis: string;
  transactionOrEventDate: string;
  itemDescription: string;
  result: SampleResult;
  testingRationale: string;
  deviationsObserved: string;
  testerComments: string;
  reviewStatus: ReviewStatus;
  testedBy: string;
  testedAt: string;
}

// 9. EvidenceRecord
export interface EvidenceRecord {
  id: string;
  controlId: string;
  sampleId: string;
  name: string;
  evidenceType:
    | "System Extract / Log"
    | "Approval Workflow Record"
    | "Reconciliation Workbook"
    | "Governance Minutes"
    | "Exception Report"
    | "Email / Attestation"
    | "Configuration Screenshot";
  source: string;
  dateReceived: string;
  evidenceOwner: string;
  description: string;
  uploadedFileName?: string;
  uploadedFileSizeBytes?: number;
  uploadedFileSha256?: string;
  uploadedAt?: string;
  reviewStatus: ReviewStatus;
}

// 10. EvidenceAssessment
export interface DimensionScore {
  score: 1 | 2 | 3 | 4 | 5;
  notes: string;
}

export interface EvidenceAssessment {
  id: string;
  evidenceId: string;
  sampleId: string;
  controlId: string;
  assessorId: string;
  dimensions: Record<EvidenceDimensionKey, DimensionScore>;
  classification: EvidenceClassification;
  validationNotes: string;
  identifiedGaps: string;
  assessedAt: string;
}

// 11. Exception
export interface Exception {
  id: string;
  controlId: string;
  sampleId?: string;
  title: string;
  description: string;
  expectedRequirement: string;
  actualObservedCondition: string;
  potentialCause: string;
  impactAssessment: string;
  riskSignificance: RiskSignificance;
  exceptionNature: ExceptionNature;
  rootCauseHypothesis: string;
  supportingEvidenceIds: string[];
  reviewerComments: string;
  managementResponse: string;
  status: "Open" | "Under Assessment" | "Escalated to Deficiency" | "Closed";
  identifiedAt: string;
}

// 12. Deficiency
export interface Deficiency {
  id: string;
  controlId: string;
  linkedExceptionIds: string[];
  title: string;
  severity: DeficiencySeverity;
  aggregationRationale: string;
  designOrOperating: "Design" | "Operating" | "Both";
  status: "Open" | "Remediation Planned" | "Pending Retest" | "Closed";
  identifiedDate: string;
  owner: string;
}

// 13. RemediationAction
export interface RemediationAction {
  id: string;
  controlId: string;
  deficiencyId?: string;
  exceptionId?: string;
  agreedCorrectiveAction: string;
  actionOwner: string;
  createdDate: string;
  targetDate: string;
  rootCauseAddressed: string;
  supportingRemediationEvidence: string;
  evidenceValidated: boolean;
  implementationStatus: RemediationStatus;
  closureRecommendation:
    | "Pending Action"
    | "Ready for Retest"
    | "Recommend Closure"
    | "Closure Blocked - Insufficient Evidence";
  reviewStatus: ReviewStatus;
}

// 14. Retest
export interface Retest {
  id: string;
  remediationId: string;
  controlId: string;
  retestDate: string;
  retesterId: string;
  retestingProcedure: string;
  samplesRetestedCount: number;
  retestingResults: "Passed" | "Failed" | "Partial" | "Inconclusive";
  residualIssues: string;
  conclusionNotes: string;
  reviewStatus: ReviewStatus;
}

// 15. AssuranceReport
export interface AssuranceReport {
  id: string;
  controlId: string;
  generatedAt: string;
  preparedBy: string;
  reviewerObservations: string;
  executiveSummary: string;
  signOffStatus: ReviewStatus;
}

// 16. ReviewHistory
export interface ReviewHistory {
  id: string;
  entityType:
    | "Control"
    | "Walkthrough"
    | "DesignAssessment"
    | "TestingPlan"
    | "Sample"
    | "Evidence"
    | "Exception"
    | "Deficiency"
    | "Remediation"
    | "Retest"
    | "AssuranceReport";
  entityId: string;
  controlId: string;
  action: string;
  actorName: string;
  actorRole: string;
  timestamp: string;
  details: string;
}

export interface MethodologyConfig {
  sufficientEvidenceThreshold: number;
  dailySampleTarget: number;
  weeklySampleTarget: number;
  monthlySampleTarget: number;
  quarterlySampleTarget: number;
  annualSampleTarget: number;
  requireIpeVerification: boolean;
  requireIndependentReviewerSignOff: boolean;
}

export interface WorkbenchState {
  currentUserId: string;
  methodologyConfig: MethodologyConfig;
  users: User[];
  risks: Risk[];
  controls: Control[];
  walkthroughs: Walkthrough[];
  designAssessments: DesignAssessment[];
  populations: Population[];
  testingPlans: TestingPlan[];
  samples: Sample[];
  evidenceRecords: EvidenceRecord[];
  evidenceAssessments: EvidenceAssessment[];
  exceptions: Exception[];
  deficiencies: Deficiency[];
  remediations: RemediationAction[];
  retests: Retest[];
  assuranceReports: AssuranceReport[];
  reviewHistory: ReviewHistory[];
}
