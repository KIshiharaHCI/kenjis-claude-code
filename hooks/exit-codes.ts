/**
 * Hook Exit Codes per Anthropic Documentation
 * https://docs.claude.com/en/docs/claude-code/hooks
 *
 * Exit codes determine how Claude Code processes hook output:
 * - EXIT_SUCCESS: Hook completed successfully, stdout shown as context
 * - EXIT_ERROR: Non-blocking error, stderr shown to user but execution continues
 * - EXIT_BLOCK: Blocking error, stderr fed to Claude for processing, execution blocked
 */

/**
 * Success - Hook completed successfully
 * stdout will be shown in transcript or added as context
 */
export const EXIT_SUCCESS = 0;

/**
 * Non-blocking error - Hook failed but execution continues
 * stderr will be shown to user
 */
export const EXIT_ERROR = 1;

/**
 * Blocking error - Hook failed and execution should be blocked
 * stderr will be fed to Claude for processing
 * Used for workflow violations that prevent coding
 */
export const EXIT_BLOCK = 2;
