/**
 * Browser-safe shared contract. Keep source adapters and their operational defaults out of this
 * entrypoint: immutable browser assets may render public board data but must not carry upstream
 * implementation configuration.
 */
export type {
  AttentionTreatment,
  Board,
  BoardConfig,
  HttpValueFact,
  HttpValueGroupedPanel,
  HttpValueScalarPanel,
  Panel,
  PanelDensity,
  Position,
  TestResultsArtifact,
} from './board-config.ts'
export {
  type ClientEnv,
  type ClientIdentityResponse,
  type ClientSecurityState,
  clientEnvSchema,
  clientIdentityResponseSchema,
  clientSecurityStateSchema,
  clientSecurityStates,
  readClientEnv,
} from './client-env.ts'
export { dashboardMode } from './dashboard-mode.ts'
export { type Duration, durationSchema, parseDuration } from './duration.ts'
export {
  type ContributorNames,
  type Envelope,
  type ErrorEnvelope,
  type ErrorKind,
  envelopeSchema,
  errorKindSchema,
  type HttpValue,
  httpValueSchema,
  type OkEnvelope,
  type PipelineActivity,
  type PipelineStatus,
  type PullRequestBuildObservation,
  type PullRequestCandidate,
  type PullRequestCandidates,
  type PullRequestHealth,
  type PullRequestWorkflowObservation,
  pipelineActivitySchema,
  pipelineStatusPriority,
  pipelineStatusSchema,
  pullRequestBuildObservationSchema,
  pullRequestCandidateSchema,
  pullRequestCandidatesSchema,
  pullRequestHealthSchema,
  pullRequestWorkflowObservationSchema,
  type TestCount,
  type TestEvidence,
  testCountSchema,
  testEvidenceSchema,
} from './envelope.ts'
export { analyzeBoardLayout, isZeroPosition, normalizeBoardLayout } from './layout.ts'
export { type PollingSettings, pollingDefaults, resolvePollingSettings } from './polling-policy.ts'
export { type RunningAnimation, visibleRunningAnimations } from './running-animations.ts'
export {
  type SecurityDetailsResponse,
  securityDetailsResponseSchema,
} from './security-details.ts'
export {
  retryAfterTime,
  type TestHistory,
  type TestHistorySample,
  testHistoryHeader,
  testHistorySampleSchema,
  testHistorySchema,
} from './test-history.ts'
export { widgetIntegritySchema } from './widget-integrity.ts'
export {
  approvedDisplay,
  type DisplayGrant,
  publicWidgetBinding,
  readWidgetManifest,
  requestPublishers,
  type SessionWidget,
  sameWidgetBinding,
} from './widget-manifest.ts'
export {
  type BuildTransfer,
  buildFieldsSchema,
  buildReadingSchema,
  buildTransferSchema,
  type CheckProgress,
  type CommitReading,
  type DetailReading,
  hasReadingWidget,
  includesContributorNames,
  readingDetail,
  requestDetail,
} from './widget-reading.ts'
