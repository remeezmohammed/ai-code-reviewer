import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { CodeReviewOrchestrator } from './orchestrator';
import { ReportGenerator } from './utils/report-generator';
import { logReviewStart, logReviewComplete, logReviewError } from './utils/logger';

// Load environment variables
dotenv.config();

/**
 * Main entry point for the Claude Multi-Agent Code Review System
 * Usage: npm run dev <owner> <repo> <pr-number>
 */
async function main() {
  console.log('[DEBUG] main() started');
  const [owner, repo, prStr] = process.argv.slice(2);
  console.log('[DEBUG] Arguments parsed:', { owner, repo, prStr });

  // Validate command line arguments
  if (!owner || !repo || !prStr) {
    console.error('❌ Missing required arguments');
    console.error('Usage: npm run dev <owner> <repo> <pr-number>');
    console.error('Example: npm run dev facebook react 12345');
    process.exit(1);
  }

  const prNumber = parseInt(prStr, 10);
  if (isNaN(prNumber) || prNumber <= 0) {
    console.error(`❌ Invalid PR number: "${prStr}". Must be a positive integer.`);
    process.exit(1);
  }

  // Validate authentication (choose ONE method)
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  const hasBedrockCreds = !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

  if (!hasAnthropicKey && !hasBedrockCreds) {
    console.error('❌ No authentication configured');
    console.error('\nPlease set ONE of the following:');
    console.error('  Option 1 - Anthropic API: ANTHROPIC_API_KEY=sk-ant-...');
    console.error('  Option 2 - AWS Bedrock: AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY');
    console.error('\nSet these in your .env file or as environment variables.');
    process.exit(1);
  }

  if (hasBedrockCreds && !process.env.AWS_REGION) {
    console.error('❌ AWS_REGION is required for AWS Bedrock authentication');
    process.exit(1);
  }

  // Log authentication method
  if (hasBedrockCreds) {
    console.log('🔐 Using AWS Bedrock authentication');
  } else {
    console.log('🔐 Using Anthropic API authentication');
  }

  // Validate ANTHROPIC_MODEL environment variable
  if (!process.env.ANTHROPIC_MODEL) {
    console.error('❌ ANTHROPIC_MODEL environment variable not set');
    console.error('\nRequired models:');
    console.error('  - For AWS Bedrock: us.anthropic.claude-sonnet-4-5-20250929-v1:0');
    console.error('  - For Anthropic API: claude-sonnet-4-5-20250929');
    process.exit(1);
  }

  console.log(`📝 Analyzing pull request: ${owner}/${repo}#${prNumber}`);
  console.log(`🤖 Using model: ${process.env.ANTHROPIC_MODEL}`);

  try {
    console.log('[DEBUG] Before creating orchestrator');
    // Create orchestrator instance
    logReviewStart(owner, repo, prNumber);
    console.log('[DEBUG] Creating orchestrator...');
    const orchestrator = new CodeReviewOrchestrator({
      timeoutMs: 600000, // 10 minutes per agent (GitHub MCP server can be slow for large PRs with many files)
      maxRetries: 1 // Reduce retries since we have a long timeout already
    });
    console.log('[DEBUG] Orchestrator created, starting review...');

    // Review the pull request
    const report = await orchestrator.reviewPullRequest(owner, repo, prNumber);
    console.log('[DEBUG] Review completed');

    // Generate formatted reports
    const reportGenerator = new ReportGenerator();
    const markdownReport = reportGenerator.generateMarkdownReport(report);
    const htmlReport = reportGenerator.generateHTMLReport(report);
    const jsonReport = reportGenerator.generateJSONReport(report);

    // Create reports directory if it doesn't exist
    const reportsDir = path.join(process.cwd(), 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    // Save reports with descriptive filenames
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
    const basename = `${owner}-${repo}-pr-${prNumber}-${timestamp}`;

    const mdPath = path.join(reportsDir, `${basename}.md`);
    const htmlPath = path.join(reportsDir, `${basename}.html`);
    const jsonPath = path.join(reportsDir, `${basename}.json`);

    fs.writeFileSync(mdPath, markdownReport);
    fs.writeFileSync(htmlPath, htmlReport);
    fs.writeFileSync(jsonPath, jsonReport);

    console.log('\n✅ Code review completed successfully!');
    console.log(`\n📊 Summary:`);
    console.log(`  Overall Score: ${report.summary.overallScore}/100`);
    console.log(`  Files Reviewed: ${report.summary.totalFiles}`);
    console.log(`  Critical Issues: ${report.summary.criticalIssues}`);
    console.log(`  High Priority Tests: ${report.summary.highPriorityTests}`);
    console.log(`  Refactoring Opportunities: ${report.summary.refactoringOpportunities}`);

    console.log(`\n📁 Reports saved:`);
    console.log(`  - Markdown: ${mdPath}`);
    console.log(`  - HTML: ${htmlPath}`);
    console.log(`  - JSON: ${jsonPath}`);

    logReviewComplete(owner, repo, prNumber, report.summary.overallScore, report.metadata.duration);
  } catch (error) {
    logReviewError(owner, repo, prNumber, error instanceof Error ? error : new Error(String(error)));
    console.error('\n❌ Error during code review:', error);
    process.exit(1);
  }
}

main();
