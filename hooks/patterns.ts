/**
 * Pattern loader for workflow configuration
 * Loads patterns from workflow-rules.json for consistent behavior
 */

import { readFileSync } from 'fs';
import { join } from 'path';

export interface WorkflowPatterns {
  codingIntent: string[];
  guidanceRequest: string[];
  taskCompletion: string[];
  frontend: string[];
  backend: string[];
}

interface WorkflowConfig {
  version: string;
  patterns: WorkflowPatterns;
}

let cachedPatterns: WorkflowPatterns | null = null;

/**
 * Load patterns from workflow-rules.json
 * Caches the result for performance
 */
export function loadPatterns(): WorkflowPatterns {
  if (cachedPatterns) {
    return cachedPatterns;
  }

  const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const configPath = join(projectDir, '.claude/workflows/workflow-rules.json');

  try {
    const configContent = readFileSync(configPath, 'utf-8');
    const config: WorkflowConfig = JSON.parse(configContent);

    if (!config.patterns) {
      throw new Error('workflow-rules.json missing "patterns" section');
    }

    cachedPatterns = config.patterns;
    return cachedPatterns;
  } catch (error) {
    // Fallback to default patterns if config can't be loaded
    console.error(`Warning: Could not load patterns from workflow-rules.json: ${error}`);
    return getDefaultPatterns();
  }
}

/**
 * Get default patterns as fallback
 */
function getDefaultPatterns(): WorkflowPatterns {
  return {
    codingIntent: [
      'implement', 'create', 'build', 'write', 'add',
      'modify', 'update', 'fix', 'refactor', 'code',
      'develop', 'change', 'edit'
    ],
    guidanceRequest: [
      'what next', 'next step', 'what should', 'how do i',
      'what do i', 'guide', 'help', 'where', 'status', 'workflow'
    ],
    taskCompletion: [
      'status:\\s*completed',
      'status:\\s*done',
      '\\[x\\]\\s*implementation\\s*complete',
      '✅\\s*task\\s*complete',
      '##\\s*completion'
    ],
    frontend: [
      '\\.(tsx?|jsx?)$',
      '/components/',
      '/app/',
      '/pages/',
      '/styles/',
      '\\.css$',
      '/public/',
      '/ui/'
    ],
    backend: [
      '/api/',
      '/supabase/',
      '/functions/',
      '/lib/.*\\.ts$',
      '/utils/',
      '/migrations/',
      '\\.sql$',
      '/server/'
    ]
  };
}

/**
 * Check if prompt contains coding intent
 */
export function isCodingIntent(prompt: string, patterns?: WorkflowPatterns): boolean {
  const p = patterns || loadPatterns();
  const lowerPrompt = prompt.toLowerCase();
  return p.codingIntent.some(keyword => lowerPrompt.includes(keyword));
}

/**
 * Check if prompt is asking for guidance
 */
export function isGuidanceRequest(prompt: string, patterns?: WorkflowPatterns): boolean {
  const p = patterns || loadPatterns();
  const lowerPrompt = prompt.toLowerCase();
  return p.guidanceRequest.some(keyword => lowerPrompt.includes(keyword));
}

/**
 * Check if file path matches frontend patterns
 */
export function isFrontendFile(filepath: string, patterns?: WorkflowPatterns): boolean {
  const p = patterns || loadPatterns();
  return p.frontend.some(pattern => new RegExp(pattern).test(filepath));
}

/**
 * Check if file path matches backend patterns
 */
export function isBackendFile(filepath: string, patterns?: WorkflowPatterns): boolean {
  const p = patterns || loadPatterns();
  return p.backend.some(pattern => new RegExp(pattern).test(filepath));
}

/**
 * Check if content matches task completion patterns
 */
export function matchesTaskCompletion(content: string, patterns?: WorkflowPatterns): boolean {
  const p = patterns || loadPatterns();
  return p.taskCompletion.some(pattern => new RegExp(pattern, 'i').test(content));
}
