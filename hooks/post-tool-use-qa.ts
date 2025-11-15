#!/usr/bin/env tsx
/**
 * PostToolUse Hook: Task Completion Detection & QA Guidance
 *
 * Purpose: Detect when tasks complete, classify changes, suggest QA agents
 * Does NOT update state or invoke agents automatically
 * Simply detects completion and guides Claude to run QA agents
 */

import { readFileContent, findTaskFiles } from './utils';
import { readPostToolUseInput } from './input-validator';
import { isFrontendFile, isBackendFile, matchesTaskCompletion } from './patterns';
import { EXIT_SUCCESS, EXIT_ERROR } from './exit-codes';

interface QATrigger {
  shouldTrigger: boolean;
  taskFile?: string;
  storyFile?: string;
  modifiedFiles: string[];
  isFrontendChange: boolean;
  isBackendChange: boolean;
}

function isTaskComplete(taskPath: string): boolean {
  const content = readFileContent(taskPath);
  if (!content) return false;

  // Use pattern-based matching from configuration
  return matchesTaskCompletion(content);
}

function findActiveTask(): string | null {
  const taskFiles = findTaskFiles();

  // Look for recently modified tasks
  for (const taskFile of taskFiles) {
    // Check if task was recently marked complete
    if (isTaskComplete(`docs/tasks/${taskFile}`)) {
      return `docs/tasks/${taskFile}`;
    }
  }

  return null;
}

function findParentStory(taskPath: string): string | null {
  const content = readFileContent(taskPath);
  if (!content) return null;

  // Extract story reference from task file
  const storyMatch = content.match(/\*\*Story:\*\*\s*(.+\.md)/i) ||
                     content.match(/parent:\s*(.+\.md)/i) ||
                     content.match(/story:\s*(.+\.md)/i);

  if (storyMatch) {
    return storyMatch[1].includes('docs/stories/')
      ? storyMatch[1]
      : `docs/stories/${storyMatch[1]}`;
  }

  return null;
}

function isMcpToolStateModifying(toolName: string): boolean {
  // List of MCP tools that modify application state
  const stateModifyingTools = [
    'mcp__supabase__apply_migration',
    'mcp__supabase__execute_sql',
    'mcp__supabase__deploy_edge_function',
    'mcp__supabase__create_project',
    'mcp__supabase__create_branch',
    'mcp__supabase__pause_project',
    'mcp__supabase__restore_project',
    'mcp__supabase__merge_branch',
    'mcp__supabase__reset_branch',
    'mcp__supabase__rebase_branch',
    'mcp__supabase__delete_branch'
  ];

  return stateModifyingTools.includes(toolName);
}

function isExecuteSqlReadOnly(toolInput: Record<string, any>): boolean {
  // Check if execute_sql is a SELECT query (read-only)
  const query = toolInput.query?.trim().toLowerCase() || '';

  // If query starts with SELECT, WITH (CTE), EXPLAIN, or SHOW, it's read-only
  const readOnlyPrefixes = ['select', 'with', 'explain', 'show', '--'];
  return readOnlyPrefixes.some(prefix => query.startsWith(prefix));
}

function analyzeChanges(input: ReturnType<typeof readPostToolUseInput>): QATrigger {
  const result: QATrigger = {
    shouldTrigger: false,
    modifiedFiles: [],
    isFrontendChange: false,
    isBackendChange: false
  };

  // Extract file path from tool input
  let modifiedFile: string | null = null;

  if (input.toolName === 'Edit' || input.toolName === 'Write') {
    modifiedFile = input.toolInput.file_path || input.toolInput.filePath;
  } else if (input.toolName === 'MultiEdit') {
    // Handle multiple files
    const edits = input.toolInput.edits || [];
    result.modifiedFiles = edits.map((e: any) => e.file_path || e.filePath).filter(Boolean);
  } else if (isMcpToolStateModifying(input.toolName)) {
    // MCP tool that modifies state

    // Special handling for execute_sql - check if it's read-only
    if (input.toolName === 'mcp__supabase__execute_sql') {
      if (isExecuteSqlReadOnly(input.toolInput)) {
        // It's a SELECT query, don't trigger QA
        return result;
      }
    }

    // For state-modifying MCP tools, mark as backend change
    result.isBackendChange = true;
    result.modifiedFiles.push(`[MCP: ${input.toolName}]`);
  }

  if (modifiedFile) {
    result.modifiedFiles.push(modifiedFile);
  }

  // Determine type of changes using pattern-based detection
  for (const file of result.modifiedFiles) {
    // Skip MCP tool markers
    if (file.startsWith('[MCP:')) continue;

    if (isFrontendFile(file)) {
      result.isFrontendChange = true;
    }
    if (isBackendFile(file)) {
      result.isBackendChange = true;
    }
  }

  // Check if a task was just marked complete
  const activeTask = findActiveTask();
  if (activeTask) {
    result.shouldTrigger = true;
    result.taskFile = activeTask;
    result.storyFile = findParentStory(activeTask) || undefined;
  }

  return result;
}

function triggerQA(trigger: QATrigger) {
  console.log(`\n🎯 **Task Completed - Triggering Parallel QA**\n`);
  console.log(`📋 Task: ${trigger.taskFile}`);
  if (trigger.storyFile) {
    console.log(`📖 Story: ${trigger.storyFile}`);
  }
  console.log(`📝 Modified files: ${trigger.modifiedFiles.join(', ')}\n`);

  const qaAgents: string[] = [];

  // Always trigger backend QA
  if (trigger.isBackendChange || !trigger.isFrontendChange) {
    qaAgents.push('@agent-qa-validator');
    console.log(`🔍 Launching Backend QA Agent (@agent-qa-validator)`);
    console.log(`   - Validates code quality`);
    console.log(`   - Checks architecture alignment`);
    console.log(`   - Identifies refactoring opportunities`);
    console.log(`   - Ensures requirements met\n`);
  }

  // Trigger frontend QA if frontend files changed
  if (trigger.isFrontendChange) {
    qaAgents.push('@agent-frontend-qa');
    console.log(`🎨 Launching Frontend QA Agent (@agent-frontend-qa)`);
    console.log(`   - Uses Playwright to test UI`);
    console.log(`   - Checks console for errors`);
    console.log(`   - Validates visual rendering`);
    console.log(`   - Tests user interactions\n`);
  }

  // Provide guidance for QA (orchestrator will handle invocation)
  console.log(`\n🤖 **QA AGENTS RECOMMENDED**`);
  console.log(`\n💡 Run @agent-workflow-orchestrator to trigger QA validation.`);
  console.log(`\nOr manually launch these agents IN PARALLEL:`);
  for (const agent of qaAgents) {
    console.log(`   - ${agent}`);
  }

  console.log(`\nContext to provide:`);
  console.log(`   - Task file: ${trigger.taskFile}`);
  if (trigger.storyFile) {
    console.log(`   - Story file: ${trigger.storyFile}`);
  }
  console.log(`   - Modified files: ${trigger.modifiedFiles.join(', ')}`);
  console.log(`\n📝 After QA passes, orchestrator will:`);
  console.log(`   - Launch @agent-onboarding (handoff generation)`);
  console.log(`   - Create troubleshooting docs if needed`);
  console.log(`   - Reset state for next task\n`);

  // Return success - this instructs Claude to launch QA
  process.exit(EXIT_SUCCESS);
}

function main() {
  try {
    const input = readPostToolUseInput();

    // Process all matched tools (Edit/Write/MultiEdit + MCP state-modifying tools)
    // The matcher in settings.local.json controls which tools reach this hook

    const trigger = analyzeChanges(input);

    if (trigger.shouldTrigger) {
      triggerQA(trigger);
    } else {
      // No QA trigger needed
      process.exit(EXIT_SUCCESS);
    }

  } catch (error) {
    console.error('QA Hook error:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    });
    process.exit(EXIT_ERROR); // Non-blocking error
  }
}

main();
