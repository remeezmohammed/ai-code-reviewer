import { AgentDefinition } from '@anthropic-ai/claude-agent-sdk';
import { REFACTORING_SUGGESTER_PROMPT } from '../prompts';

/**
 * Refactoring Suggester Agent
 *
 * Identifies refactoring opportunities:
 * - Functions to extract for reusability
 * - Variables/functions that need better names
 * - Code that could be modernized
 * - Complex logic that could be simplified
 * - Design pattern improvements
 */
export const refactoringSuggester: AgentDefinition = {
  description: 'Identifies refactoring opportunities to improve code quality and maintainability. Recommends extraction, renaming, modernization, simplification, and design pattern improvements.',
  prompt: REFACTORING_SUGGESTER_PROMPT,
  model: 'sonnet',
  tools: ['Read', 'Grep', 'Glob', 'Skill']
};
