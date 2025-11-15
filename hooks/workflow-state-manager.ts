/**
 * Workflow State Manager
 * Manages persistent state for the workflow orchestrator
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join } from 'path';

/**
 * Workflow phases based on document hierarchy
 */
export type WorkflowPhase =
  | 'no-prd'           // PRD missing
  | 'no-architecture'  // Architecture missing
  | 'prd-only'         // Epics needed
  | 'has-epics'        // Stories needed
  | 'has-stories'      // Tasks needed
  | 'has-tasks'        // Ready to implement
  | 'implementing';    // Active implementation

/**
 * Workflow steps within a task implementation
 */
export type WorkflowStep =
  | 'idle'             // No active task
  | 'researching'      // @agent-Explore, @agent-deep-research-agent
  | 'clarifying'       // Blocker detected, researching resolution
  | 'planning'         // In plan mode, presenting options
  | 'implementing'     // @agent-implementation-agent executing
  | 'qa-validation'    // @agent-qa-validator, @agent-frontend-qa running
  | 'debugging'        // @agent-debug-agent fixing issues
  | 'completing'       // @agent-onboarding generating handoff
  | 'completed';       // Task done, ready for next

/**
 * Agent execution record
 */
export interface AgentRun {
  agent: string;
  timestamp: string;
  success: boolean;
  output?: string;
}

/**
 * Blocker information
 */
export interface Blocker {
  type: 'conflicting-docs' | 'unverifiable-assumption' | 'missing-info' | 'ambiguous-requirements' | 'test-failure' | 'dependency-conflict' | 'unknown';
  description: string;
  timestamp: string;
  resolutionAttempts: string[]; // e.g., ["context7-mcp", "codebase-search"]
  resolved: boolean;
}

/**
 * Workflow state structure
 */
export interface WorkflowState {
  version: string;
  currentPhase: WorkflowPhase;
  currentTask: string | null;
  currentStory: string | null;
  currentEpic: string | null;
  workflowStep: WorkflowStep;
  agentsRun: AgentRun[];
  blockersEncountered: Blocker[];
  lastUpdated: string;
}

/**
 * Default state when no state file exists
 */
const DEFAULT_STATE: WorkflowState = {
  version: '1.0',
  currentPhase: 'no-prd',
  currentTask: null,
  currentStory: null,
  currentEpic: null,
  workflowStep: 'idle',
  agentsRun: [],
  blockersEncountered: [],
  lastUpdated: new Date().toISOString(),
};

/**
 * Get the path to the workflow state file
 */
function getStatePath(): string {
  const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  return join(projectRoot, '.claude', 'workflow-state.json');
}

/**
 * Load workflow state from file
 * Returns default state if file doesn't exist
 * Validates and migrates state if version mismatch
 */
export function loadState(): WorkflowState {
  const statePath = getStatePath();

  if (!existsSync(statePath)) {
    return { ...DEFAULT_STATE };
  }

  try {
    const content = readFileSync(statePath, 'utf-8');
    const state = JSON.parse(content) as WorkflowState;

    // Validate required fields
    if (!state.version || !state.currentPhase || !state.workflowStep) {
      console.error('Invalid state file, using defaults');
      return { ...DEFAULT_STATE };
    }

    // Version migration (future-proofing)
    if (state.version !== '1.0') {
      return migrateState(state);
    }

    return state;
  } catch (error) {
    console.error(`Error loading workflow state: ${error}`);
    return { ...DEFAULT_STATE };
  }
}

/**
 * Save workflow state to file
 * Creates .claude directory if it doesn't exist
 */
export function saveState(state: WorkflowState): void {
  const statePath = getStatePath();

  try {
    // Update timestamp
    state.lastUpdated = new Date().toISOString();

    // Write atomically (write to temp file, then rename)
    const tempPath = `${statePath}.tmp`;
    writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf-8');

    // Rename temp to actual (atomic on most filesystems)
    if (existsSync(statePath)) {
      // Backup old state
      const backupPath = `${statePath}.backup`;
      writeFileSync(backupPath, readFileSync(statePath, 'utf-8'), 'utf-8');
    }

    writeFileSync(statePath, readFileSync(tempPath, 'utf-8'), 'utf-8');

    // Clean up temp file
    if (existsSync(tempPath)) {
      require('fs').unlinkSync(tempPath);
    }
  } catch (error) {
    console.error(`Error saving workflow state: ${error}`);
    throw error;
  }
}

/**
 * Update current task in state
 */
export function updateCurrentTask(taskPath: string | null, storyPath?: string | null, epicPath?: string | null): void {
  const state = loadState();
  state.currentTask = taskPath;
  if (storyPath !== undefined) state.currentStory = storyPath;
  if (epicPath !== undefined) state.currentEpic = epicPath;
  saveState(state);
}

/**
 * Update workflow phase
 */
export function updatePhase(phase: WorkflowPhase): void {
  const state = loadState();
  state.currentPhase = phase;
  saveState(state);
}

/**
 * Update workflow step
 */
export function updateStep(step: WorkflowStep): void {
  const state = loadState();
  state.workflowStep = step;
  saveState(state);
}

/**
 * Add agent run record
 */
export function addAgentRun(agent: string, success: boolean, output?: string): void {
  const state = loadState();
  state.agentsRun.push({
    agent,
    timestamp: new Date().toISOString(),
    success,
    output,
  });
  saveState(state);
}

/**
 * Add blocker to state
 */
export function addBlocker(blocker: Omit<Blocker, 'timestamp' | 'resolved'>): void {
  const state = loadState();
  state.blockersEncountered.push({
    ...blocker,
    timestamp: new Date().toISOString(),
    resolved: false,
  });
  saveState(state);
}

/**
 * Mark blocker as resolved
 */
export function resolveBlocker(index: number): void {
  const state = loadState();
  if (state.blockersEncountered[index]) {
    state.blockersEncountered[index].resolved = true;
    saveState(state);
  }
}

/**
 * Get unresolved blockers
 */
export function getUnresolvedBlockers(): Blocker[] {
  const state = loadState();
  return state.blockersEncountered.filter(b => !b.resolved);
}

/**
 * Clear completed task data (after handoff)
 */
export function clearCompletedTask(): void {
  const state = loadState();
  state.currentTask = null;
  state.workflowStep = 'idle';
  state.agentsRun = [];
  // Keep blockers for reference
  saveState(state);
}

/**
 * Reset state to defaults (use with caution)
 */
export function resetState(): void {
  saveState({ ...DEFAULT_STATE });
}

/**
 * Migrate state from older versions
 */
function migrateState(oldState: any): WorkflowState {
  // Future: Add migration logic when version changes
  console.warn(`State version ${oldState.version} not recognized, using defaults`);
  return { ...DEFAULT_STATE };
}

/**
 * Get state summary for display
 */
export function getStateSummary(): string {
  const state = loadState();
  const unresolved = getUnresolvedBlockers();

  return `
📊 **Workflow State Summary**

**Phase**: ${state.currentPhase}
**Step**: ${state.workflowStep}
**Current Task**: ${state.currentTask || 'None'}
**Current Story**: ${state.currentStory || 'None'}
**Current Epic**: ${state.currentEpic || 'None'}

**Agents Run**: ${state.agentsRun.length}
${state.agentsRun.slice(-3).map(a => `  - ${a.agent} (${a.success ? '✓' : '✗'}) at ${new Date(a.timestamp).toLocaleTimeString()}`).join('\n')}

**Blockers**: ${state.blockersEncountered.length} total, ${unresolved.length} unresolved
${unresolved.map(b => `  - [${b.type}] ${b.description}`).join('\n')}

**Last Updated**: ${new Date(state.lastUpdated).toLocaleString()}
`.trim();
}

/**
 * Detect current workflow phase by checking file existence
 * Used after state reset to re-detect where we are
 */
export function detectCurrentPhase(): WorkflowPhase {
  const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const { readdirSync } = require('fs');

  // Check PRD
  if (!existsSync(join(projectRoot, 'docs/prd.md'))) {
    return 'no-prd';
  }

  // Check Architecture
  if (!existsSync(join(projectRoot, 'docs/system-architecture.md'))) {
    return 'no-architecture';
  }

  // Check Epics
  const epicsDir = join(projectRoot, 'docs/epics/ongoing');
  const hasEpics = existsSync(epicsDir) &&
    readdirSync(epicsDir).filter((f: string) => f.endsWith('.md')).length > 0;

  if (!hasEpics) {
    return 'prd-only';
  }

  // Check Stories
  const storiesDir = join(projectRoot, 'docs/stories/ongoing');
  const hasStories = existsSync(storiesDir) &&
    readdirSync(storiesDir).filter((f: string) => f.endsWith('.md')).length > 0;

  if (!hasStories) {
    return 'has-epics';
  }

  // Check Tasks
  const tasksDir = join(projectRoot, 'docs/tasks/ongoing');
  const hasTasks = existsSync(tasksDir) &&
    readdirSync(tasksDir).filter((f: string) => f.endsWith('.md')).length > 0;

  if (!hasTasks) {
    return 'has-stories';
  }

  // Has tasks, ready to implement
  return 'has-tasks';
}

/**
 * Reset state after task completion
 * Clears all task-specific data, re-detects phase
 */
export function resetStateAfterCompletion(): void {
  saveState({
    version: '1.0',
    currentPhase: detectCurrentPhase(),
    currentTask: null,
    currentStory: null,
    currentEpic: null,
    workflowStep: 'idle',
    agentsRun: [],
    blockersEncountered: [],
    lastUpdated: new Date().toISOString(),
  });
}

/**
 * Create troubleshooting documentation file
 * Call this when issues are resolved after user input or research
 */
export function createTroubleshootingDoc(
  issue: string,
  solution: string,
  context: string,
  filename?: string
): void {
  const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const troubleshootingDir = join(projectRoot, 'docs/troubleshooting');

  // Ensure directory exists
  if (!existsSync(troubleshootingDir)) {
    require('fs').mkdirSync(troubleshootingDir, { recursive: true });
  }

  // Generate filename from issue if not provided
  const safeFilename = filename ||
    issue.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') + '.md';

  const filepath = join(troubleshootingDir, safeFilename);

  // Create markdown content
  const content = `# ${issue}

## Problem

${context}

## Solution

${solution}

## When This Occurs

This issue was encountered during task implementation and resolved through:
- User input/clarification, or
- Research (Context7 MCP, codebase search), or
- Debugging and testing

## Prevention

Document any patterns or checks that can prevent this issue in the future.

---

*Generated: ${new Date().toISOString()}*
`;

  writeFileSync(filepath, content, 'utf-8');
  console.log(`✅ Created troubleshooting doc: ${filepath}`);
}
