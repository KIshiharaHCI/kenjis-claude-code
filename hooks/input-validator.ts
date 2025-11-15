/**
 * Input validation for Claude Code hooks
 * Validates and parses JSON input from stdin
 */

import { readFileSync } from 'fs';

/**
 * Base hook input structure
 * All hooks receive these fields
 */
export interface BaseHookInput {
  sessionId: string;
  transcriptPath: string;
  cwd?: string;
  permissionMode?: string;
  hookEventName?: string;
}

/**
 * UserPromptSubmit hook input
 */
export interface UserPromptSubmitInput extends BaseHookInput {
  prompt: string;
}

/**
 * PostToolUse hook input
 */
export interface PostToolUseInput extends BaseHookInput {
  toolName: string;
  toolInput: Record<string, any>;
  toolOutput: string;
}

/**
 * PreToolUse hook input
 */
export interface PreToolUseInput extends BaseHookInput {
  toolName: string;
  toolInput: Record<string, any>;
}

/**
 * Generic validated hook input
 */
export type ValidatedHookInput = UserPromptSubmitInput | PostToolUseInput | PreToolUseInput;

/**
 * Read and validate hook input from stdin
 * Throws error if input is malformed or missing required fields
 */
export function readAndValidateInput<T extends BaseHookInput>(): T {
  try {
    // Read JSON from stdin
    const stdinBuffer = readFileSync(0, 'utf-8');

    // Parse JSON
    const parsed = JSON.parse(stdinBuffer);

    // Validate required base fields
    if (!parsed.sessionId || typeof parsed.sessionId !== 'string') {
      throw new Error('Missing or invalid required field: sessionId');
    }

    if (!parsed.transcriptPath || typeof parsed.transcriptPath !== 'string') {
      throw new Error('Missing or invalid required field: transcriptPath');
    }

    return parsed as T;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON input from stdin: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Validate UserPromptSubmit input specifically
 */
export function readUserPromptSubmitInput(): UserPromptSubmitInput {
  const input = readAndValidateInput<UserPromptSubmitInput>();

  if (!input.prompt || typeof input.prompt !== 'string') {
    throw new Error('Missing or invalid required field: prompt');
  }

  return input;
}

/**
 * Validate PostToolUse input specifically
 */
export function readPostToolUseInput(): PostToolUseInput {
  const input = readAndValidateInput<PostToolUseInput>();

  if (!input.toolName || typeof input.toolName !== 'string') {
    throw new Error('Missing or invalid required field: toolName');
  }

  if (!input.toolInput || typeof input.toolInput !== 'object') {
    throw new Error('Missing or invalid required field: toolInput');
  }

  return input;
}

/**
 * Validate PreToolUse input specifically
 */
export function readPreToolUseInput(): PreToolUseInput {
  const input = readAndValidateInput<PreToolUseInput>();

  if (!input.toolName || typeof input.toolName !== 'string') {
    throw new Error('Missing or invalid required field: toolName');
  }

  if (!input.toolInput || typeof input.toolInput !== 'object') {
    throw new Error('Missing or invalid required field: toolInput');
  }

  return input;
}
