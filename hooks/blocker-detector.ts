/**
 * Blocker Detection System
 * Identifies critical blockers that require user intervention or automatic plan mode
 */

import { Blocker } from './workflow-state-manager';

/**
 * Blocker detection result
 */
export interface BlockerDetectionResult {
  hasBlocker: boolean;
  blocker?: Omit<Blocker, 'timestamp' | 'resolved'>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  recommendedAction: 'continue' | 'research' | 'ask-user' | 'plan-mode';
}

/**
 * Context for blocker detection
 */
export interface BlockerContext {
  userPrompt?: string;
  taskContent?: string;
  storyContent?: string;
  toolName?: string;
  toolOutput?: string;
  errorMessage?: string;
  searchResults?: string[];
  documentationSources?: string[];
}

/**
 * Detect if there's a blocker based on context
 */
export function detectBlocker(context: BlockerContext): BlockerDetectionResult {
  // Check for conflicting documentation
  const conflictingDocs = detectConflictingDocumentation(context);
  if (conflictingDocs.hasBlocker) return conflictingDocs;

  // Check for unverifiable assumptions
  const unverifiableAssumption = detectUnverifiableAssumption(context);
  if (unverifiableAssumption.hasBlocker) return unverifiableAssumption;

  // Check for missing critical information
  const missingInfo = detectMissingInformation(context);
  if (missingInfo.hasBlocker) return missingInfo;

  // Check for ambiguous requirements
  const ambiguousReqs = detectAmbiguousRequirements(context);
  if (ambiguousReqs.hasBlocker) return ambiguousReqs;

  // Check for test/build failures
  const testFailure = detectTestFailure(context);
  if (testFailure.hasBlocker) return testFailure;

  // Check for dependency conflicts
  const depConflict = detectDependencyConflict(context);
  if (depConflict.hasBlocker) return depConflict;

  // No blocker detected
  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Detect conflicting documentation
 * Examples: Two docs say different things about the same API, implementation conflicts
 */
function detectConflictingDocumentation(context: BlockerContext): BlockerDetectionResult {
  const { documentationSources, searchResults, taskContent } = context;

  // Pattern: Multiple sources with contradictory information
  if (documentationSources && documentationSources.length >= 2) {
    // Check for contradiction keywords in results
    const contradictionKeywords = [
      'however', 'but', 'on the other hand', 'contrary to',
      'deprecated', 'outdated', 'instead use', 'no longer',
      'different from', 'conflicts with'
    ];

    const hasContradiction = searchResults?.some(result =>
      contradictionKeywords.some(keyword => result.toLowerCase().includes(keyword))
    );

    if (hasContradiction) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'conflicting-docs',
          description: `Found conflicting information across ${documentationSources.length} documentation sources`,
          resolutionAttempts: [],
        },
        severity: 'high',
        recommendedAction: 'plan-mode',
      };
    }
  }

  // Pattern: Task mentions "unclear" or "conflicting" documentation
  if (taskContent) {
    const unclearPatterns = /unclear|conflicting|contradictory|ambiguous.*documentation/i;
    if (unclearPatterns.test(taskContent)) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'conflicting-docs',
          description: 'Task mentions conflicting or unclear documentation',
          resolutionAttempts: [],
        },
        severity: 'medium',
        recommendedAction: 'research',
      };
    }
  }

  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Detect unverifiable assumptions
 * Examples: Can't find evidence in codebase for assumed pattern, missing files
 */
function detectUnverifiableAssumption(context: BlockerContext): BlockerDetectionResult {
  const { searchResults, toolOutput, errorMessage } = context;

  // Pattern: Search returned no results when expecting to find something
  if (searchResults !== undefined && searchResults.length === 0 && context.userPrompt) {
    const searchIntent = /find|search|look for|where is|locate/i.test(context.userPrompt);
    if (searchIntent) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'unverifiable-assumption',
          description: 'Search for expected pattern/file returned no results',
          resolutionAttempts: [],
        },
        severity: 'medium',
        recommendedAction: 'ask-user',
      };
    }
  }

  // Pattern: Tool error about missing file/module
  if (errorMessage) {
    const missingPatterns = /cannot find|does not exist|no such file|module not found|ENOENT/i;
    if (missingPatterns.test(errorMessage)) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'unverifiable-assumption',
          description: 'Assumed file or module does not exist',
          resolutionAttempts: [],
        },
        severity: 'high',
        recommendedAction: 'ask-user',
      };
    }
  }

  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Detect missing critical information
 * Examples: Missing API keys, credentials, external service setup
 */
function detectMissingInformation(context: BlockerContext): BlockerDetectionResult {
  const { taskContent, errorMessage, toolOutput } = context;

  // Pattern: Task has 🛑 STOP checkpoint (user verification required)
  if (taskContent) {
    const stopPattern = /🛑\s*STOP|USER VERIFICATION REQUIRED|MANUAL.*required/i;
    if (stopPattern.test(taskContent)) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'missing-info',
          description: 'Task requires user verification or manual setup',
          resolutionAttempts: [],
        },
        severity: 'critical',
        recommendedAction: 'ask-user',
      };
    }
  }

  // Pattern: Error about missing credentials/API keys
  if (errorMessage || toolOutput) {
    const text = (errorMessage || '') + (toolOutput || '');
    const credentialPatterns = /missing.*(?:api[_ ]key|credentials?|token|secret|password)|unauthorized|authentication.*fail/i;

    if (credentialPatterns.test(text)) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'missing-info',
          description: 'Missing credentials or API keys',
          resolutionAttempts: [],
        },
        severity: 'critical',
        recommendedAction: 'ask-user',
      };
    }
  }

  // Pattern: Mentions external service setup needed
  if (taskContent) {
    const externalSetupPattern = /setup|configure.*(?:twilio|supabase|retell|stripe|external service)|create.*account/i;
    const stopCheckpoint = /🛑/.test(taskContent);

    if (externalSetupPattern.test(taskContent) && stopCheckpoint) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'missing-info',
          description: 'External service setup or configuration required',
          resolutionAttempts: [],
        },
        severity: 'high',
        recommendedAction: 'ask-user',
      };
    }
  }

  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Detect ambiguous requirements
 * Examples: Multiple valid approaches, unclear design decision needed
 */
function detectAmbiguousRequirements(context: BlockerContext): BlockerDetectionResult {
  const { taskContent, storyContent, userPrompt } = context;

  // Pattern: Task or prompt mentions multiple options/approaches
  const text = [taskContent, storyContent, userPrompt].filter(Boolean).join(' ');

  const multipleOptionsPattern = /(?:option|approach|alternative|choice|either).{0,50}(?:or|vs|versus)/i;
  const decisionNeeded = /(?:decide|choose|pick|select|determine).{0,50}(?:approach|method|implementation|design)/i;

  if (multipleOptionsPattern.test(text) && decisionNeeded.test(text)) {
    return {
      hasBlocker: true,
      blocker: {
        type: 'ambiguous-requirements',
        description: 'Multiple valid implementation approaches - decision needed',
        resolutionAttempts: [],
      },
      severity: 'high',
      recommendedAction: 'plan-mode',
    };
  }

  // Pattern: User asks "how should I" or "which way" or "what's the best"
  if (userPrompt) {
    const clarificationPattern = /(?:how should|which (?:way|approach|method)|what'?s (?:the )?best|should (?:i|we) use)/i;
    if (clarificationPattern.test(userPrompt)) {
      return {
        hasBlocker: true,
        blocker: {
          type: 'ambiguous-requirements',
          description: 'User seeking guidance on implementation approach',
          resolutionAttempts: [],
        },
        severity: 'medium',
        recommendedAction: 'research',
      };
    }
  }

  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Detect test or build failures
 */
function detectTestFailure(context: BlockerContext): BlockerDetectionResult {
  const { toolOutput, errorMessage } = context;

  const text = (toolOutput || '') + (errorMessage || '');

  // Pattern: Test failure indicators
  const testFailurePattern = /(?:test|spec).{0,50}fail|failing|FAIL:|✗.*test|error.*test|(\d+)\s*fail/i;
  const buildFailurePattern = /build fail|compilation error|type error|TypeScript error|cannot compile/i;

  if (testFailurePattern.test(text) || buildFailurePattern.test(text)) {
    return {
      hasBlocker: true,
      blocker: {
        type: 'test-failure',
        description: 'Tests or build failing',
        resolutionAttempts: [],
      },
      severity: 'high',
      recommendedAction: 'ask-user',
    };
  }

  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Detect dependency conflicts
 */
function detectDependencyConflict(context: BlockerContext): BlockerDetectionResult {
  const { toolOutput, errorMessage } = context;

  const text = (toolOutput || '') + (errorMessage || '');

  // Pattern: Dependency conflict indicators
  const conflictPattern = /(?:peer )?dependency conflict|version mismatch|incompatible version|ERESOLVE|npm ERR.*conflict/i;

  if (conflictPattern.test(text)) {
    return {
      hasBlocker: true,
      blocker: {
        type: 'dependency-conflict',
        description: 'Dependency version conflict detected',
        resolutionAttempts: [],
      },
      severity: 'high',
      recommendedAction: 'research',
    };
  }

  return {
    hasBlocker: false,
    severity: 'low',
    recommendedAction: 'continue',
  };
}

/**
 * Get human-readable blocker description with next steps
 */
export function formatBlockerMessage(result: BlockerDetectionResult): string {
  if (!result.hasBlocker || !result.blocker) {
    return '';
  }

  const emoji = {
    'low': 'ℹ️',
    'medium': '⚠️',
    'high': '⚠️',
    'critical': '🛑',
  }[result.severity];

  const action = {
    'continue': 'Continue with implementation',
    'research': 'Research using Context7 MCP and codebase search',
    'ask-user': 'Stop and ask user for clarification',
    'plan-mode': 'Switch to plan mode and present options',
  }[result.recommendedAction];

  return `
${emoji} **BLOCKER DETECTED: ${result.blocker.type}**

**Description**: ${result.blocker.description}
**Severity**: ${result.severity}
**Recommended Action**: ${action}

${result.recommendedAction === 'research' ? `
**Research Steps**:
1. Try Context7 MCP (if library/framework related)
2. Try deep codebase search (@agent-Explore, @agent-deep-research-agent)
3. If unresolved → Ask user or present plan
` : ''}

${result.recommendedAction === 'plan-mode' ? `
**Next Steps**:
1. Present available options using exit_plan_mode
2. Wait for user to choose approach
3. Then proceed with selected implementation
` : ''}

${result.recommendedAction === 'ask-user' ? `
**Next Steps**:
1. Stop implementation immediately
2. Clearly explain what information is needed
3. Wait for user to provide required information
` : ''}
`.trim();
}
