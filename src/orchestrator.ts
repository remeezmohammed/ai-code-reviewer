import { query } from '@anthropic-ai/claude-agent-sdk';
import { ReviewReport, ReviewReportSchema, ReviewReportJSONSchema } from './types/report-types';
import {
  CodeQualityResult,
  TestCoverageResult,
  RefactoringSuggestion,
  CodeQualityResultSchema,
  TestCoverageResultSchema,
  RefactoringSuggestionSchema,
  CodeQualityResultJSONSchema,
  TestCoverageResultJSONSchema,
  RefactoringSuggestionJSONSchema
} from './types';
import {
  codeQualityAnalyzer,
  testCoverageAnalyzer,
  refactoringSuggester
} from './agents';
import { buildOrchestratorPrompt } from './prompts';
import { mcpServersConfig, githubTools, eslintTools } from './config/mcp.config';
import { logger } from './utils/logger';
import { withTimeout, withRetry } from './utils/error-handler';

/**
 * Orchestrator configuration options
 */
export interface OrchestratorOptions {
  timeoutMs?: number;
  maxRetries?: number;
}

/**
 * Main Code Review Orchestrator
 * Coordinates subagents to analyze pull requests and generate comprehensive reports
 */
export class CodeReviewOrchestrator {
  private timeoutMs: number;
  private maxRetries: number;

  constructor(options: OrchestratorOptions = {}) {
    this.timeoutMs = options.timeoutMs || 120000; // 2 minutes per agent
    this.maxRetries = options.maxRetries || 2;
  }

  /**
   * Review a pull request using parallel subagent analysis
   * @param owner - Repository owner
   * @param repo - Repository name
   * @param prNumber - Pull request number
   * @returns Complete review report
   */
  async reviewPullRequest(
    owner: string,
    repo: string,
    prNumber: number
  ): Promise<ReviewReport> {
    const startTime = Date.now();
    logger.info('Starting pull request review', { owner, repo, prNumber });

    try {
      // Execute the orchestrator query with subagents
      const result = await withRetry(
        () =>
          withTimeout(
            async () => {
              const queryResult = query({
                prompt: buildOrchestratorPrompt(owner, repo, prNumber),
                options: {
                  model: process.env.ANTHROPIC_MODEL || 'sonnet',
                  allowedTools: ['task', ...githubTools, ...eslintTools],
                  agents: {
                    codeQualityAnalyzer,
                    testCoverageAnalyzer,
                    refactoringSuggester
                  },
                  mcpServers: mcpServersConfig as Record<string, any>,
                  outputFormat: {
                    type: 'json_schema',
                    schema: ReviewReportJSONSchema
                  }
                }
              });
              console.log('[DEBUG-orch] query() returned, entering for await loop...');

              let structuredOutput: unknown = null;
              let iterationCount = 0;
              let hasResult = false;
              for await (const message of queryResult) {
                iterationCount++;
                console.log(`[Iteration ${iterationCount}] Type: ${message.type}, Subtype: ${(message as any).subtype}`);
                const msgType = (message as any).type;
                if (msgType !== 'user' && msgType !== 'assistant') {
                  console.log('[DEBUG-orch] Iteration ' + iterationCount + ', message type:', msgType, 'subtype:', (message as any).subtype);
                }
                if (message.type === 'result') {
                  hasResult = true;
                  console.log('[DEBUG-orch] Got result message!', { subtype: (message as any).subtype });
                  console.log('[DEBUG-orch] Full result message:', JSON.stringify(message, null, 2));
                  if (message.subtype === 'success') {
                    structuredOutput = message.structured_output;
                    break;
                  } else {
                    throw new Error(`Agent execution failed: ${(message.errors || []).join(', ')}`);
                  }
                }
                // Safety: Stop if we get too many messages without a result
                if (iterationCount > 100) {
                  console.log('[DEBUG-orch] WARNING: Reached 100 iterations without result message');
                  throw new Error(`Agent query exceeded 100 message iterations without returning result. Last 10 message types: system, assistant, user, ...`);
                }
              }
              console.log('[DEBUG-orch] For await loop completed. hasResult:', hasResult, 'iterationCount:', iterationCount);

              // Validate structured output with safeParse
              if (structuredOutput) {
                const validation = ReviewReportSchema.safeParse(structuredOutput);
                if (!validation.success) {
                  throw new Error(`Structured output validation failed: ${validation.error.message}`);
                }
                return validation.data;
              }

              throw new Error('No structured output received from agent');
            },
            this.timeoutMs,
            `Pull request analysis timed out after ${this.timeoutMs}ms`
          ),
        this.maxRetries
      );

      // Result is already validated (see lines 97-106)
      const validatedReport = result as ReviewReport;

      const duration = Date.now() - startTime;
      logger.info('Pull request review completed', {
        owner,
        repo,
        prNumber,
        score: validatedReport.summary.overallScore,
        duration
      });

      return validatedReport;
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error('Pull request review failed', {
        owner,
        repo,
        prNumber,
        error: error instanceof Error ? error.message : String(error),
        duration
      });

      throw error;
    }
  }

  /**
   * Analyze individual files in parallel using subagents
   * @param files - Array of file contents to analyze
   * @returns Analysis results from each subagent
   */
  async analyzeFiles(
    files: Array<{ path: string; content: string }>
  ): Promise<{
    codeQuality: CodeQualityResult[];
    testCoverage: TestCoverageResult[];
    refactorings: RefactoringSuggestion[];
  }> {
    logger.debug('Analyzing files', { fileCount: files.length });

    // Prepare file content for analysis
    const fileContent = files.map(f => `${f.path}:\n${f.content}`).join('\n\n');

    // Execute all agents in parallel
    const [codeQualityResults, testCoverageResults, refactoringResults] = await Promise.all([
      withRetry(
        () =>
          withTimeout(
            async () => {
              const queryResult = query({
                prompt: `Analyze these files for code quality issues:\n${fileContent}`,
                options: {
                  model: process.env.ANTHROPIC_MODEL || 'sonnet',
                  allowedTools: [...eslintTools, 'skill'],
                  agents: { codeQualityAnalyzer },
                  mcpServers: { eslint: mcpServersConfig['eslint'] as any },
                  outputFormat: {
                    type: 'json_schema',
                    schema: CodeQualityResultJSONSchema
                  }
                }
              });

              let structuredOutput: unknown = null;
              for await (const message of queryResult) {
                if (message.type === 'result') {
                  if (message.subtype === 'success') {
                    structuredOutput = message.structured_output;
                    break;
                  } else {
                    throw new Error(`Agent execution failed: ${(message.errors || []).join(', ')}`);
                  }
                }
              }

              if (structuredOutput) {
                const validation = CodeQualityResultSchema.safeParse(structuredOutput);
                if (!validation.success) {
                  throw new Error(`Code quality validation failed: ${validation.error.message}`);
                }
                return validation.data;
              }
              throw new Error('No structured output from code quality analyzer');
            },
            this.timeoutMs,
            'Code quality analysis timed out'
          ),
        this.maxRetries
      ),
      withRetry(
        () =>
          withTimeout(
            async () => {
              const queryResult = query({
                prompt: `Analyze these files for test coverage gaps:\n${fileContent}`,
                options: {
                  model: process.env.ANTHROPIC_MODEL || 'sonnet',
                  allowedTools: ['skill'],
                  agents: { testCoverageAnalyzer },
                  outputFormat: {
                    type: 'json_schema',
                    schema: TestCoverageResultJSONSchema
                  }
                }
              });

              let structuredOutput: unknown = null;
              for await (const message of queryResult) {
                if (message.type === 'result') {
                  if (message.subtype === 'success') {
                    structuredOutput = message.structured_output;
                    break;
                  } else {
                    throw new Error(`Agent execution failed: ${(message.errors || []).join(', ')}`);
                  }
                }
              }

              if (structuredOutput) {
                const validation = TestCoverageResultSchema.safeParse(structuredOutput);
                if (!validation.success) {
                  throw new Error(`Test coverage validation failed: ${validation.error.message}`);
                }
                return validation.data;
              }
              throw new Error('No structured output from test coverage analyzer');
            },
            this.timeoutMs,
            'Test coverage analysis timed out'
          ),
        this.maxRetries
      ),
      withRetry(
        () =>
          withTimeout(
            async () => {
              const queryResult = query({
                prompt: `Analyze these files for refactoring opportunities:\n${fileContent}`,
                options: {
                  model: process.env.ANTHROPIC_MODEL || 'sonnet',
                  allowedTools: ['skill'],
                  agents: { refactoringSuggester },
                  outputFormat: {
                    type: 'json_schema',
                    schema: RefactoringSuggestionJSONSchema
                  }
                }
              });

              let structuredOutput: unknown = null;
              for await (const message of queryResult) {
                if (message.type === 'result') {
                  if (message.subtype === 'success') {
                    structuredOutput = message.structured_output;
                    break;
                  } else {
                    throw new Error(`Agent execution failed: ${(message.errors || []).join(', ')}`);
                  }
                }
              }

              if (structuredOutput) {
                const validation = RefactoringSuggestionSchema.safeParse(structuredOutput);
                if (!validation.success) {
                  throw new Error(`Refactoring validation failed: ${validation.error.message}`);
                }
                return validation.data;
              }
              throw new Error('No structured output from refactoring suggester');
            },
            this.timeoutMs,
            'Refactoring analysis timed out'
          ),
        this.maxRetries
      )
    ]);

    // Results are already validated (see structured output extraction above)
    return {
      codeQuality: Array.isArray(codeQualityResults) ? codeQualityResults : [codeQualityResults],
      testCoverage: Array.isArray(testCoverageResults) ? testCoverageResults : [testCoverageResults],
      refactorings: Array.isArray(refactoringResults) ? refactoringResults : [refactoringResults]
    };
  }
}
