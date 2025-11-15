#!/bin/bash

# Bash Command Validator for Claude Code
# Prevents token waste by blocking commands that access unnecessary directories
# Version: 1.0.0

# Read the tool input from stdin
TOOL_INPUT=$(cat)

# Extract the command from the tool input JSON
# Handle both direct command strings and JSON-wrapped commands
COMMAND=$(echo "$TOOL_INPUT" | jq -r '.tool_input.command // .command // empty' 2>/dev/null)

# If jq fails or returns empty, try to use the raw input as command
if [ -z "$COMMAND" ]; then
    COMMAND="$TOOL_INPUT"
fi

# Define blocked directory patterns
# Format: regex pattern matching paths that should never be accessed
BLOCKED_PATTERNS=(
    "node_modules"
    "\.git/"
    "\.git$"
    "\.next"
    "dist/"
    "dist$"
    "build/"
    "build$"
    "out/"
    "out$"
    "\.turbo"
    "\.cache"
    "coverage"
    "\.nyc_output"
    "__pycache__"
    "\.DS_Store"
    # .env patterns - allow .local, .example, .development
    "\.env\"$"              # Block exact .env file only
    "\.env\.production"     # Block production secrets
    "\.env\.staging"        # Block staging secrets
    "\.env\.test"           # Block test secrets (if sensitive)
    "\.pem$"
    "\.key$"
    "credentials\.json"
    "secrets\.json"
    "\.swp$"
    "\.eslintcache"
)

# Build the regex pattern
BLOCKED_REGEX=$(IFS='|'; echo "${BLOCKED_PATTERNS[*]}")

# Check if command matches any blocked pattern
if echo "$COMMAND" | grep -qE "$BLOCKED_REGEX"; then
    # Extract which pattern was matched for better error messages
    MATCHED_PATTERN=$(echo "$COMMAND" | grep -oE "$BLOCKED_REGEX" | head -n 1)

    echo "❌ BLOCKED: Command attempts to access restricted directory/file pattern: '$MATCHED_PATTERN'" >&2
    echo "" >&2
    echo "🛑 This path pattern is blocked to prevent token waste." >&2
    echo "   Blocked patterns include: node_modules, .git, .next, dist, build, .env, etc." >&2
    echo "" >&2
    echo "💡 If you need to access this legitimately:" >&2
    echo "   1. Check if there's a more specific file you can target" >&2
    echo "   2. Use specific file paths instead of directory traversal" >&2
    echo "   3. Update .claude/hooks/validate-bash.sh if this is a false positive" >&2
    echo "" >&2
    echo "📊 Estimated token savings: Preventing potential 50,000-500,000 token reads" >&2

    exit 2
fi

# Command is allowed - let it proceed
exit 0
