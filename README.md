# Kenji's Claude Code Toolkit

A comprehensive Claude Code plugin for fullstack development with Next.js, Supabase, and browser automation. Includes MCP servers, custom commands, specialized agents, project management skills, and workflow automation hooks.

## Features

### 🔌 MCP Servers (4)
Pre-configured Model Context Protocol servers for enhanced capabilities:

- **context7** - Access up-to-date documentation for any library
- **playwright** - Browser automation and web testing
- **supabase** - Database operations and management
- **chrome-devtools** - Live browser control, performance analysis, and debugging

### 📝 Custom Commands (14)
Ready-to-use slash commands for common development tasks:

#### API Development
- `/api-new` - Create new Next.js API routes with validation and error handling
- `/api-test` - Test API endpoints with automated test generation
- `/api-protect` - Add authentication, authorization, and security to API endpoints

#### Code Quality
- `/lint` - Run linting and fix code quality issues
- `/code-explain` - Get detailed explanations of code functionality
- `/code-optimize` - Analyze and optimize code for performance
- `/code-cleanup` - Refactor and clean up code following best practices
- `/docs-generate` - Generate documentation for code, APIs, and components

#### Planning & Development
- `/feature-plan` - Plan feature implementation with technical specifications
- `/new-task` - Analyze task complexity and create actionable implementation plans

#### Supabase
- `/types-gen` - Generate TypeScript types from Supabase database schema
- `/edge-function-new` - Create new Supabase Edge Functions with Deno

#### UI Development
- `/page-new` - Create new Next.js pages with App Router best practices
- `/component-new` - Create React components with TypeScript

### 🤖 Specialized Agents (18)
AI agents for specific development tasks:

#### Architecture & Design
- `backend-architect` - Design reliable backend systems with data integrity focus
- `frontend-architect` - Create accessible, performant user interfaces
- `system-architect` - Design scalable system architecture
- `security-engineer` - Identify vulnerabilities and ensure compliance

#### Development & Optimization
- `implementation-agent` - Focused implementation with task-only context
- `refactoring-expert` - Improve code quality and reduce technical debt
- `performance-engineer` - Optimize system performance through analysis
- `tech-stack-researcher` - Research and recommend technology choices

#### Analysis & Planning
- `deep-research-agent` - Comprehensive research with adaptive strategies
- `requirements-analyst` - Transform ideas into concrete specifications
- `debug-agent` - Debugging specialist for errors and failures

#### Quality Assurance
- `frontend-qa` - Frontend QA with Playwright and Chrome DevTools
- `qa-validator` - Backend QA with full context validation

#### Documentation & Learning
- `technical-writer` - Create clear, comprehensive documentation
- `learning-guide` - Teach programming concepts progressively

#### Workflow Management
- `workflow-orchestrator` - Intelligent workflow coordination with state management
- `workflow-guide` - Help understand workflow state and next steps
- `onboarding-agent` - Generate handoffs and commit validated work

### 🎯 Project Management Skills (3)
Agent skills for structured project planning:

- **epic-breakdown** - Break PRDs into epics (1-2 week work bodies)
- **story-breakdown** - Break epics into user stories (1-3 day features)
- **task-breakdown** - Break stories into atomic tasks (single commits)

### 🪝 Workflow Automation Hooks (12)
Event hooks for automated validation and workflow management:

#### Input Validation
- `user-prompt-submit-hook` - Validate user input before processing
- `input-validator.ts` - Input validation logic and patterns

#### Quality Assurance
- `post-tool-use-qa` - QA checks after tool execution
- `validate-bash.sh` - Validate bash commands for safety

#### Workflow Management
- `workflow-state-manager.ts` - Track and manage workflow state
- `blocker-detector.ts` - Detect and flag blockers
- `pre-tool-use-planner.ts` - Planning logic before tool use

#### Utilities
- `utils.ts` - Common hook utilities
- `exit-codes.ts` - Standardized exit codes
- `patterns.ts` - Regex patterns for validation

### 📋 Project Guidelines
The plugin includes comprehensive coding guidelines (`CLAUDE.md`) covering:

- **Language Requirements** - German for all user-facing content
- **Tool Usage Patterns** - Best practices for Claude Code tools
- **Token Optimization** - Avoiding expensive operations
- **Documentation Policy** - When and how to document
- **Verification Rules** - Assumption validation requirements
- **Stop Points** - When to pause and ask for user input
- **Workflow Management** - Using workflow orchestrator

## Installation

### Local Installation
```bash
# Install the plugin from your local path
claude plugin install /Users/kenji/.claude/plugins/kenji-claude-toolkit
```

### From Git Repository (after publishing)
```bash
# Add marketplace
claude plugin marketplace add kenji/claude-toolkit

# Install plugin
claude plugin install kenji-claude-toolkit@kenji
```

## Usage

### Using Commands
After installation, use any command with a slash prefix:
```bash
/api-new
/component-new
/feature-plan
```

### Using Agents
Launch agents with the `@` prefix:
```bash
@workflow-orchestrator
@deep-research-agent
@frontend-qa
```

### Using Skills
Skills are invoked automatically by agents when needed, or manually:
```bash
/skill task-breakdown
```

### MCP Servers
MCP servers are automatically started when the plugin is enabled. They require a Claude Code restart after installation.

## Requirements

- Claude Code CLI
- Node.js (for npx commands)
- Internet connection (for MCP server downloads)

## Configuration

### Environment Variables
Some MCP servers may require environment variables:

```bash
# Add to your ~/.bashrc or ~/.zshrc if needed
export SUPABASE_ACCESS_TOKEN=your_token_here
```

### Hooks
Hooks are automatically registered and will run at their configured events. To disable a specific hook, modify the plugin's hooks configuration.

## Project Structure

```
kenji-claude-toolkit/
├── .claude-plugin/
│   └── plugin.json              # Plugin manifest
├── .mcp.json                    # MCP server configurations
├── commands/                    # 14 custom slash commands
├── agents/                      # 18 specialized agents
├── skills/                      # 3 project management skills
├── hooks/                       # 12 workflow automation hooks
├── CLAUDE.md                    # Project guidelines
├── README.md                    # This file
└── LICENSE                      # MIT License
```

## Troubleshooting

### MCP Servers Not Connecting
```bash
# Check MCP server status
claude mcp list

# Restart Claude Code after plugin installation
# MCP servers require a restart to initialize
```

### Commands Not Found
```bash
# Verify plugin is enabled
claude plugin list

# Reinstall if needed
claude plugin uninstall kenji-claude-toolkit
claude plugin install /Users/kenji/.claude/plugins/kenji-claude-toolkit
```

### Hooks Not Running
Hooks require proper permissions. Make sure hook scripts are executable:
```bash
chmod +x ~/.claude/plugins/kenji-claude-toolkit/hooks/*.sh
```

## Development

To modify this plugin:

1. Edit files in `/Users/kenji/.claude/plugins/kenji-claude-toolkit/`
2. Restart Claude Code to reload changes
3. Test changes in a project

## Contributing

This is a personal toolkit. Fork and modify as needed for your own use.

## License

MIT License - See LICENSE file for details.

## Version History

### 1.0.0 (2025-01-15)
- Initial release
- 4 MCP servers (context7, playwright, supabase, chrome-devtools)
- 14 custom commands
- 18 specialized agents
- 3 project management skills
- 12 workflow automation hooks
- Comprehensive project guidelines

## Credits

Created by Kenji for fullstack development with Next.js and Supabase.
