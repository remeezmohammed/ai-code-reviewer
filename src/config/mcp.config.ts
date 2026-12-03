/**
 * Model Context Protocol (MCP) server configurations
 *
 * Required MCP Servers:
 * 1. GitHub - For PR/repo operations
 * 2. ESLint - For code linting and style analysis
 *
 * Documentation:
 * - MCP Protocol: https://modelcontextprotocol.io
 * - GitHub MCP: https://github.com/github/github-mcp-server
 * - ESLint MCP: https://eslint.org/docs/latest/use/mcp
 */

import * as dotenv from 'dotenv';

// Load environment variables early to ensure GITHUB_TOKEN is available
dotenv.config({ override: true });

export interface McpServerConfig {
  type?: 'stdio';
  command: string;
  args: string[];
  env?: Record<string, string>;
}

export const mcpServersConfig: Record<string, McpServerConfig> = {
  /**
   * GitHub MCP Server
   * Provides tools for GitHub API operations
   *
   * Note: When env is not specified, subprocess inherits parent process environment
   * which includes PATH and other system variables needed for npx execution.
   * The GitHub MCP server automatically reads GITHUB_PERSONAL_ACCESS_TOKEN from parent env.
   */
  github: {
    type: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    env: {
      GITHUB_PERSONAL_ACCESS_TOKEN: process.env.GITHUB_TOKEN || ''
    }
  },

  /**
   * ESLint MCP Server
   * Provides tools for linting and code quality analysis
   */
  eslint: {
    type: 'stdio',
    command: 'npx',
    args: ['-y', '@eslint/mcp@latest']
  }
};

/**
 * GitHub MCP Tools
 * Tools available from the GitHub MCP server for PR/repo operations
 */
export const githubTools = [
  'mcp__github__*' // Wildcard for all GitHub tools
];

/**
 * ESLint MCP Tools
 * Tools available from the ESLint MCP server for code quality analysis
 */
export const eslintTools = [
  'mcp__eslint__lint' // Lint files using ESLint
];
