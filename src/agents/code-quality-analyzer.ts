import { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { CODE_QUALITY_ANALYZER_PROMPT } from '../prompts';

/**
 * Code Quality Analyzer Agent
 *
 * Analyzes code files for quality issues including:
 * - Security vulnerabilities
 * - Performance problems
 * - Maintainability concerns
 * - Style violations
 * - Bug risks
 * - Best practice violations
 */
export const codeQualityAnalyzer: AgentDefinition = {
  description: 'Analyzes code for quality issues including security, performance, and maintainability.',
  prompt: CODE_QUALITY_ANALYZER_PROMPT,
  model: 'sonnet',
  tools: ['Read', 'Grep', 'Glob', 'Skill']
};
