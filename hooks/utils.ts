#!/usr/bin/env tsx
/**
 * Shared utilities for Claude Code hooks
 * Provides common file system operations and validation
 */

import { readFileSync, existsSync, readdirSync } from 'fs';
import { join, resolve } from 'path';

export const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();

/**
 * Check if a file exists within the project directory
 * Prevents path traversal attacks
 */
export function checkFileExists(path: string): boolean {
  // Prevent path traversal
  if (path.includes('..')) {
    throw new Error(`Path traversal detected: ${path}`);
  }

  const fullPath = join(projectDir, path);
  const resolvedPath = resolve(fullPath);

  // Ensure resolved path is still within project
  if (!resolvedPath.startsWith(projectDir)) {
    throw new Error(`Path outside project directory: ${path}`);
  }

  return existsSync(resolvedPath);
}

/**
 * Read file content safely within project directory
 * Returns null if file doesn't exist
 */
export function readFileContent(path: string): string | null {
  // Prevent path traversal
  if (path.includes('..')) {
    throw new Error(`Path traversal detected: ${path}`);
  }

  const fullPath = join(projectDir, path);
  const resolvedPath = resolve(fullPath);

  // Ensure resolved path is still within project
  if (!resolvedPath.startsWith(projectDir)) {
    throw new Error(`Path outside project directory: ${path}`);
  }

  if (!existsSync(resolvedPath)) return null;
  return readFileSync(resolvedPath, 'utf-8');
}

/**
 * Find files in a directory matching an extension
 * Returns empty array if directory doesn't exist
 */
export function findFiles(dir: string, extension: string = '.md'): string[] {
  const fullDir = join(projectDir, dir);
  if (!existsSync(fullDir)) return [];

  try {
    return readdirSync(fullDir).filter(f => f.endsWith(extension));
  } catch (error) {
    // Directory exists but not readable
    return [];
  }
}

/**
 * Find all task files in docs/tasks/
 */
export function findTaskFiles(): string[] {
  return findFiles('docs/tasks');
}

/**
 * Find all story files in docs/stories/
 */
export function findStoryFiles(): string[] {
  return findFiles('docs/stories');
}

/**
 * Find all epic files in docs/epics/
 */
export function findEpicFiles(): string[] {
  return findFiles('docs/epics');
}
