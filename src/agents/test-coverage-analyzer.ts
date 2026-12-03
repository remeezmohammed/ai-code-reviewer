import { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { TEST_COVERAGE_ANALYZER_PROMPT } from '../prompts';

/**
 * Test Coverage Analyzer Agent
 *
 * Analyzes code files and identifies test coverage gaps:
 * - Identifies untested functions and classes
 * - Finds missing edge case tests
 * - Suggests test cases
 * - Estimates overall coverage
 */
export const testCoverageAnalyzer: AgentDefinition = {
  description: 'Analyzes test coverage and identifies gaps in test suites. Suggests test cases for untested functions, branches, and edge cases.',
  prompt: TEST_COVERAGE_ANALYZER_PROMPT,
  model: 'sonnet',
  tools: ['Read', 'Grep', 'Glob', 'Skill']
};
