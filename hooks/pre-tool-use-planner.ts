#!/usr/bin/env tsx
/**
 * PreToolUse Hook: Intelligent Planning Requirement Detector
 *
 * Triggers automatic plan mode requirement based on:
 * - Operation criticality (database migrations, deployments, git push)
 * - Operation complexity (multi-file edits, high-risk operations)
 * - Workflow state (blockers detected, high-complexity tasks)
 *
 * Does NOT directly switch to plan mode (hooks cannot change permission mode)
 * Instead: Guides Claude to use exit_plan_mode tool via systemMessage
 */

import { readPreToolUseInput } from './input-validator';
import { EXIT_SUCCESS, EXIT_BLOCK } from './exit-codes';
import { loadState, getUnresolvedBlockers } from './workflow-state-manager';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

/**
 * Planning requirement assessment
 */
interface PlanningRequirement {
  required: boolean;
  reason: string;
  severity: 'info' | 'warning' | 'critical';
  action: 'allow' | 'ask' | 'deny';
}

/**
 * Assess if operation requires planning approval
 */
function requiresPlanning(input: ReturnType<typeof readPreToolUseInput>): PlanningRequirement {
  // Already in plan mode - allow (planning already happening)
  if (input.permissionMode === 'plan') {
    return {
      required: false,
      reason: 'Already in plan mode',
      severity: 'info',
      action: 'allow',
    };
  }

  // Check for critical database operations
  const databaseOp = checkDatabaseOperation(input);
  if (databaseOp.required) return databaseOp;

  // Check for destructive bash commands
  const destructiveBash = checkDestructiveBash(input);
  if (destructiveBash.required) return destructiveBash;

  // Check for multi-file edits
  const multiFileEdit = checkMultiFileEdit(input);
  if (multiFileEdit.required) return multiFileEdit;

  // Check workflow state for unresolved blockers
  const blockerCheck = checkUnresolvedBlockers();
  if (blockerCheck.required) return blockerCheck;

  // Check task complexity
  const complexityCheck = checkTaskComplexity();
  if (complexityCheck.required) return complexityCheck;

  // Default: No planning required
  return {
    required: false,
    reason: 'Operation is low-risk and straightforward',
    severity: 'info',
    action: 'allow',
  };
}

/**
 * Check if operation is a critical database operation
 */
function checkDatabaseOperation(input: ReturnType<typeof readPreToolUseInput>): PlanningRequirement {
  const toolName = input.toolName;

  // Supabase MCP tools
  const criticalDbTools = [
    'mcp__supabase__apply_migration',
    'mcp__supabase__execute_sql',
    'mcp__supabase__deploy_edge_function',
    'mcp__supabase__create_branch',
    'mcp__supabase__merge_branch',
    'mcp__supabase__delete_branch',
  ];

  if (criticalDbTools.includes(toolName)) {
    // Check if it's a SELECT query (read-only)
    if (toolName === 'mcp__supabase__execute_sql' && input.toolInput.query) {
      const query = input.toolInput.query.trim().toLowerCase();
      if (query.startsWith('select ')) {
        return { required: false, reason: 'Read-only SELECT query', severity: 'info', action: 'allow' };
      }
    }

    return {
      required: true,
      reason: `Database operation (${toolName}) requires plan approval for safety`,
      severity: 'critical',
      action: 'deny',
    };
  }

  return { required: false, reason: '', severity: 'info', action: 'allow' };
}

/**
 * Check if bash command is destructive
 */
function checkDestructiveBash(input: ReturnType<typeof readPreToolUseInput>): PlanningRequirement {
  if (input.toolName !== 'Bash') {
    return { required: false, reason: '', severity: 'info', action: 'allow' };
  }

  const command = input.toolInput.command || '';

  // Highly destructive patterns (CRITICAL - block immediately)
  const criticalPatterns = [
    'git push --force',
    'git push -f',
    'rm -rf /',
    'npm publish',
    'supabase deploy --production',
    '>  /dev/',
  ];

  for (const pattern of criticalPatterns) {
    if (command.includes(pattern)) {
      return {
        required: true,
        reason: `CRITICAL: Destructive command "${pattern}" requires plan approval`,
        severity: 'critical',
        action: 'deny',
      };
    }
  }

  // Moderately destructive patterns (WARNING - ask for confirmation)
  const warningPatterns = [
    'git push',
    'git reset --hard',
    'npm install -g',
    'supabase deploy',
    'rm -rf',
    'chmod -R',
  ];

  for (const pattern of warningPatterns) {
    if (command.includes(pattern)) {
      return {
        required: true,
        reason: `Destructive command "${pattern}" requires plan approval`,
        severity: 'warning',
        action: 'ask',
      };
    }
  }

  return { required: false, reason: '', severity: 'info', action: 'allow' };
}

/**
 * Check if multi-file edit operation
 */
function checkMultiFileEdit(input: ReturnType<typeof readPreToolUseInput>): PlanningRequirement {
  if (input.toolName === 'MultiEdit') {
    const fileCount = input.toolInput.edits?.length || 0;

    if (fileCount > 3) {
      return {
        required: true,
        reason: `Multi-file edit affecting ${fileCount} files requires planning`,
        severity: 'warning',
        action: 'ask',
      };
    }
  }

  return { required: false, reason: '', severity: 'info', action: 'allow' };
}

/**
 * Check workflow state for unresolved blockers
 */
function checkUnresolvedBlockers(): PlanningRequirement {
  try {
    const blockers = getUnresolvedBlockers();

    if (blockers.length > 0) {
      const blockersDesc = blockers.map(b => `[${b.type}] ${b.description}`).join(', ');

      return {
        required: true,
        reason: `Unresolved blockers detected: ${blockersDesc}`,
        severity: 'critical',
        action: 'deny',
      };
    }
  } catch (error) {
    // State file doesn't exist or corrupted - non-blocking
    console.error(`Warning: Could not check workflow state: ${error}`);
  }

  return { required: false, reason: '', severity: 'info', action: 'allow' };
}

/**
 * Check current task complexity
 */
function checkTaskComplexity(): PlanningRequirement {
  try {
    const state = loadState();

    if (!state.currentTask) {
      return { required: false, reason: '', severity: 'info', action: 'allow' };
    }

    // Read task file
    const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const taskPath = join(projectRoot, state.currentTask);

    if (!existsSync(taskPath)) {
      return { required: false, reason: '', severity: 'info', action: 'allow' };
    }

    const taskContent = readFileSync(taskPath, 'utf-8');

    // Assess complexity based on indicators
    const complexityIndicators = {
      multiFile: /\d+\s+(files?|components?|modules?)/.test(taskContent),
      database: /(database|migration|schema|table|column)/i.test(taskContent),
      api: /(api|endpoint|webhook|integration)/i.test(taskContent),
      multiPhase: /(phase|step) \d+/i.test(taskContent),
      stopCheckpoint: /🛑\s*STOP|USER VERIFICATION REQUIRED/i.test(taskContent),
    };

    const complexityScore = Object.values(complexityIndicators).filter(Boolean).length;

    if (complexityScore >= 3) {
      return {
        required: true,
        reason: `High-complexity task (score: ${complexityScore}/5) requires planning`,
        severity: 'warning',
        action: 'ask',
      };
    }
  } catch (error) {
    console.error(`Warning: Could not assess task complexity: ${error}`);
  }

  return { required: false, reason: '', severity: 'info', action: 'allow' };
}

/**
 * Format planning requirement message
 */
function formatPlanningMessage(requirement: PlanningRequirement): string {
  const emoji = {
    'info': 'ℹ️',
    'warning': '⚠️',
    'critical': '🛑',
  }[requirement.severity];

  return `
${emoji} **PLANNING REQUIRED**

**Reason**: ${requirement.reason}
**Severity**: ${requirement.severity.toUpperCase()}

💡 **Next Steps**:

1. Present your implementation plan using the \`exit_plan_mode\` tool
2. Structure your plan with:
   - Overview of what will be accomplished
   - Phase-by-phase breakdown
   - Specific files to be modified
   - Verification steps
   - Risk assessment

3. Wait for user approval

4. Then proceed with execution

**Example Plan Structure**:
\`\`\`
## Implementation Plan

### Overview
Brief description of what will be accomplished

### Phase 1: [Name]
- Specific action 1
- Specific action 2
- Files affected: path/to/file.ts

### Phase 2: [Name]
- Specific action 1
- Expected outcome

### Verification
- [ ] Test case 1
- [ ] Test case 2

Ready to proceed?
\`\`\`

${requirement.severity === 'critical' ? '\n⚠️ **CRITICAL OPERATION** - This operation cannot proceed without plan approval.\n' : ''}
`.trim();
}

/**
 * Main hook logic
 */
function main() {
  try {
    const input = readPreToolUseInput();
    const requirement = requiresPlanning(input);

    if (requirement.required) {
      // Output guidance message
      console.error(formatPlanningMessage(requirement));

      // Output structured JSON for Claude
      const hookOutput = {
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: requirement.action === 'deny' ? 'deny' : 'ask',
          permissionDecisionReason: requirement.reason,
          systemMessage: `IMPORTANT: Before proceeding with this ${input.toolName} operation, you MUST use the exit_plan_mode tool to present your implementation plan. Structure your plan clearly with phases, files to modify, and verification steps. Wait for user approval before executing any changes.`,
        },
      };

      console.log(JSON.stringify(hookOutput));

      process.exit(requirement.action === 'deny' ? EXIT_BLOCK : EXIT_SUCCESS);
    }

    // No planning required - allow execution
    process.exit(EXIT_SUCCESS);

  } catch (error) {
    console.error(`PreToolUse planning hook error: ${error}`);
    // Non-blocking on error - allow execution
    process.exit(EXIT_SUCCESS);
  }
}

main();
