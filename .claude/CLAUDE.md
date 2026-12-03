# Multi-Agent Code Review Orchestrator

This is a Claude Code project for comprehensive pull request analysis using multi-agent orchestration.

## Project Overview

The orchestrator system coordinates three specialized subagents to perform parallel code analysis:

1. **code-quality-analyzer** - Identifies security vulnerabilities, performance issues, and maintainability concerns
2. **test-coverage-analyzer** - Analyzes test coverage gaps and suggests test cases
3. **refactoring-suggester** - Identifies refactoring opportunities and improvement patterns

## Available Skills

The project uses Claude Skills for specialized domain analysis:

- **security-analysis/** - OWASP Top 10 vulnerability detection and secure coding practices
- **typescript-patterns/** - TypeScript type safety, patterns, and best practices
- **javascript-best-practices/** - Modern JavaScript patterns and anti-patterns

## Agents

### code-quality-analyzer
Performs comprehensive code quality analysis using multiple skills and tools:
- Invokes security-analysis skill for all files
- Invokes javascript-best-practices skill for .js files
- Invokes typescript-patterns skill for .ts files
- Uses Grep/Glob for codebase exploration
- Uses Read for detailed file analysis

### test-coverage-analyzer
Analyzes test coverage and identifies gaps:
- Uses typescript-patterns and javascript-best-practices skills
- Explores codebase with Grep/Glob/Read tools
- Identifies untested functions, classes, branches, and edge cases

### refactoring-suggester
Identifies refactoring opportunities:
- Invokes javascript-best-practices for JS modernization
- Invokes typescript-patterns for TS improvements
- Invokes security-analysis before suggesting refactorings
- Uses Grep/Glob/Read for codebase understanding

## Configuration

This project is configured with:
- Multiple MCP servers (GitHub, ESLint)
- Claude Skills for domain expertise
- Read, Grep, Glob tools for codebase navigation
- Skill tool for invoking specialized analysis
- Task tool for multi-agent orchestration

## Running Analysis

```bash
npm run build
node dist/main.js <owner> <repo> <pr-number>
```

Example:
```bash
node dist/main.js octocat Hello-World 1
```

## Reports

Analysis generates three report formats:
- Markdown: For PR comments and documentation
- JSON: For programmatic access
- HTML: For web display (optional)

Reports are saved to the `reports/` directory.
