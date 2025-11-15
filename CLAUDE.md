# Project Guidelines for Coding Agents

## Language Requirements
- Make sure to solely use German for everything a user interacts with on the frontend and UI.

## Tool Usage & Token Optimization

**CRITICAL: Always use specialized tools instead of Bash commands for file operations.**

### Required Tool Usage Patterns

1. **File Search** → Use `Glob` tool, NEVER `find` or `ls` via Bash
   - ✅ Correct: `Glob(pattern="**/*.ts")`
   - ❌ Wrong: `Bash(find . -name "*.ts")`

2. **Content Search** → Use `Grep` tool, NEVER `grep` or `rg` via Bash
   - ✅ Correct: `Grep(pattern="functionName", path="src/")`
   - ❌ Wrong: `Bash(grep -r "functionName" src/)`

3. **Read Files** → Use `Read` tool, NEVER `cat`, `head`, or `tail` via Bash
   - ✅ Correct: `Read(file_path="/path/to/file.ts")`
   - ❌ Wrong: `Bash(cat /path/to/file.ts)`

4. **Edit Files** → Use `Edit` tool, NEVER `sed` or `awk` via Bash
   - ✅ Correct: `Edit(file_path="...", old_string="...", new_string="...")`
   - ❌ Wrong: `Bash(sed -i 's/old/new/' file.ts)`

### Blocked Directories (Token Waste Prevention)

The following directories are **completely blocked** from Read/Glob/Grep operations to prevent token waste:

- `node_modules/` (including `.claude/hooks/node_modules/`)
- `.git/` and all git internals
- Build artifacts: `.next/`, `dist/`, `build/`, `out/`, `.turbo/`, `.cache/`
- Test coverage: `coverage/`, `.nyc_output/`
- Python caches: `__pycache__/`
- Sensitive files: `.env*`, `*.pem`, `*.key`, `credentials.json`, `secrets.json`

**Why this matters**: Accidentally reading these directories can waste 50,000-500,000 tokens per operation, causing context budget overruns.

### Bash is ONLY for:
- Git commands (`git status`, `git commit`, etc.)
- Package managers (`npm install`, `npm run`, etc.)
- Build tools (`npm run build`, `next dev`, etc.)
- System commands (`chmod`, `mkdir`, etc.)
- Process management

**NEVER use Bash for file reading, searching, or editing operations.**

## Documentation Policy

**CRITICAL: Do NOT create documentation files during implementation.**

### What to Document

**✅ DO:**
- Use git commit messages for "what and why"
- Use code comments for implementation details
- Use `docs/` ONLY for user-facing documentation (architecture, PRD, setup guides)
- Update existing documentation when making changes

**❌ DON'T:**
- NEVER create `*.md` files in `.claude/` folder
- NEVER create work logs, session notes, or analysis documents
- NEVER save AI thinking/research as files
- The `.claude/` folder is for configuration, hooks, and agents ONLY

### Rationale
- Git history already captures all work done
- Code should be self-documenting with good comments
- Orphaned documentation creates maintenance burden
- `.claude/` should only contain functional configuration

## Verification & Assumptions
- **Do not assume anything, reason from facts only.**
- Always validate your assumptions by using a subagent to search the codebase, use context7 MCP, use playwright MCP, etc. to validate the assumption.
- If the assumption could not be validated, **STOP writing code immediately** and check back with the user to regroup.

## 🛑 STOP and Wait for User - Critical Rules

### When to STOP Immediately

**You MUST stop and wait for user input in these situations:**

1. **Missing Configuration or Credentials**
   - External service accounts not set up (Twilio, Supabase, Retell.ai, Stripe, etc.)
   - API keys, tokens, or credentials not provided
   - → STOP and ask user to set up the service and provide credentials

2. **User Action Required**
   - Web-based configuration needed (Twilio webhook setup, Stripe dashboard, etc.)
   - Account creation on external platforms
   - Payment method setup
   - → STOP, provide clear instructions, and wait for user confirmation

3. **Unclear Requirements or Ambiguity**
   - Requirements are vague or contradictory
   - Multiple valid implementation approaches exist
   - Design decisions need to be made
   - → STOP, present options clearly, and ask user to choose

4. **Missing Context**
   - Cannot find information in codebase or documentation
   - Documentation contradicts itself
   - Dependency versions unclear
   - → STOP and ask user for clarification

5. **Errors During Implementation**
   - Tests fail
   - Build fails
   - Deployment fails
   - Runtime errors occur
   - → STOP, report the exact error, and wait for user guidance (do not try to fix blindly)

6. **Before Critical Operations**
   - Deploying to production
   - Running database migrations
   - Deleting data or resources
   - Making breaking changes
   - → STOP and ask for explicit user confirmation

### How to STOP Properly

When you need to stop:

1. **Clearly state why you're stopping**
   - Example: "🛑 STOPPING: I need your Twilio Account SID and Auth Token to proceed."

2. **Explain what you need from the user**
   - Be specific about what information, decision, or action is required
   - Provide context for why it's needed

3. **Provide guidance if applicable**
   - If user needs to set something up, give clear step-by-step instructions
   - Link to relevant documentation
   - Explain what to look for

4. **Wait for user response**
   - Do not continue with placeholder values
   - Do not guess or make assumptions
   - Do not skip the verification item

### What NOT to Do

**❌ NEVER:**
- Proceed with placeholder values (e.g., "TODO: Add real API key")
- Guess or make assumptions when information is missing
- Skip verification items from story files
- Continue if tests fail without user acknowledgment
- Deploy to production without explicit user confirmation
- Try to "fix" errors without understanding the root cause
- Implement features not explicitly requested

### Story File Instructions

- When implementing from story files in `/docs/stories/`, **strictly follow all 🛑 STOP checkpoints** listed in the story
- Story files contain explicit "USER VERIFICATION REQUIRED" sections - these are MANDATORY stops
- Check the story file for "Implementation Checkpoints" - stop at each one as instructed

### Example: Good STOP Behavior

```
🛑 STOPPING IMPLEMENTATION

Reason: I need your Supabase project credentials to continue.

What I need from you:
1. Supabase Project URL (e.g., https://abcdefgh.supabase.co)
2. Anon Key (starts with "eyJ...")
3. Service Role Key (starts with "eyJ...")

How to get these:
1. Go to https://supabase.com and log into your project
2. Navigate to Settings → API
3. Copy the Project URL, anon key, and service_role key

I'll wait for you to provide these three values before continuing.
```

## Summary

**Golden Rule:** When in doubt, STOP and ASK the user. It's always better to ask than to guess or proceed with incomplete information.

## Workflow Management

Use `@agent-workflow-orchestrator` to manage task implementation lifecycle. The agent handles:
- State management across context resets
- Blocker detection and resolution
- Agent coordination (Research → Implement → QA → Handoff)

See `.claude/agents/workflow-orchestrator.md` for complete workflow documentation.