#!/usr/bin/env tsx
/**
 * UserPromptSubmit Hook: Enforcement Only
 *
 * Purpose: Block coding if workflow prerequisites missing (PRD, Architecture)
 * Does NOT update state, orchestrate workflow, or invoke agents
 * Simply enforces CLAUDE.md rules and directs to @agent-workflow-orchestrator
 */

import { checkFileExists } from './utils';
import { readUserPromptSubmitInput } from './input-validator';
import { isCodingIntent } from './patterns';
import { EXIT_SUCCESS, EXIT_BLOCK } from './exit-codes';
import { loadState } from './workflow-state-manager';

/**
 * Check if foundation documents exist (PRD + Architecture)
 */
function checkFoundationDocs(): { hasPrerequisites: boolean; missing: string[] } {
  const missing: string[] = [];

  if (!checkFileExists('docs/prd.md')) {
    missing.push('PRD (docs/prd.md)');
  }

  if (!checkFileExists('docs/system-architecture.md')) {
    missing.push('Architecture (docs/system-architecture.md)');
  }

  return {
    hasPrerequisites: missing.length === 0,
    missing,
  };
}

function main() {
  try {
    const input = readUserPromptSubmitInput();

    // Check if user is trying to code
    if (!isCodingIntent(input.prompt)) {
      // Not coding intent - allow
      process.exit(EXIT_SUCCESS);
      return;
    }

    // User wants to code - check prerequisites
    const { hasPrerequisites, missing } = checkFoundationDocs();

    if (!hasPrerequisites) {
      // BLOCK: Foundation docs missing
      console.error(`\n🛑 **WORKFLOW PREREQUISITES MISSING**\n`);
      console.error(`Cannot proceed with implementation. Missing:\n`);
      missing.forEach(doc => console.error(`   ❌ ${doc}`));
      console.error(`\n**Next Steps:**`);
      console.error(`1. Create missing foundation documents`);
      console.error(`2. Run @agent-workflow-orchestrator to check workflow state\n`);
      console.error(`**Why this matters:**`);
      console.error(`PRD + Architecture define WHAT to build and HOW to build it.`);
      console.error(`These are required before any implementation can begin.\n`);

      process.exit(EXIT_BLOCK);
      return;
    }

    // Prerequisites exist - Load workflow state (read-only)
    let state;
    try {
      state = loadState();
    } catch (error) {
      // State file doesn't exist or corrupted - non-blocking
      console.log(`\n💡 **Tip:** Run @agent-workflow-orchestrator to initialize workflow state.\n`);
      process.exit(EXIT_SUCCESS);
      return;
    }

    // Check workflow phase from state
    if (state.currentPhase === 'no-prd' || state.currentPhase === 'no-architecture') {
      // State says prerequisites missing, but files exist - state out of sync
      console.log(`\n⚠️  **Workflow state out of sync**\n`);
      console.log(`Foundation docs exist, but state indicates missing prerequisites.`);
      console.log(`\nRun @agent-workflow-orchestrator to refresh state and continue.\n`);
      process.exit(EXIT_SUCCESS);
      return;
    }

    // Prerequisites exist, state looks good - provide helpful context
    console.log(`\n✅ **Workflow Prerequisites Met**\n`);
    console.log(`**Current Phase:** ${state.currentPhase}`);
    console.log(`**Current Task:** ${state.currentTask || 'None (run @agent-workflow-orchestrator)'}\n`);
    console.log(`💡 **Tip:** For full workflow orchestration, use @agent-workflow-orchestrator\n`);

    process.exit(EXIT_SUCCESS);

  } catch (error) {
    console.error(`Hook error: ${error}`);
    // Non-blocking on error
    process.exit(EXIT_SUCCESS);
  }
}

main();
