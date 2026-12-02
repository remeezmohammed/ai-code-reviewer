# 🔍 Code Review Report

## Summary

| Metric | Value |
|--------|-------|
| **Overall Score** | 25/100 |
| **Files Reviewed** | 1 |
| **Critical Issues** | 3 |
| **High Priority Tests** | 6 |
| **Refactoring Opportunities** | 6 |

## 🎯 Top Recommendations

1. 🚨 **security**: SQL Injection vulnerabilities in searchTodos, searchTodosByStatus, and getTodosByUser functions. All three functions use string concatenation or template literals with unsanitized user input directly in SQL queries. This violates OWASP Top 10 and contradicts the secure patterns established elsewhere in the codebase. These vulnerabilities must be fixed before merging by converting to parameterized queries (placeholder syntax like $1, $2).
   - Files: src/todo.ts

2. ⚠️ **type-safety**: Type mismatch in searchTodosByStatus: parameter 'completed' is typed as string but logically should be boolean. This allows invalid values to reach the database query layer. Change parameter type to boolean for compile-time type safety.
   - Files: src/todo.ts

3. ⚠️ **code-quality**: Inconsistent security patterns. Existing code uses parameterized queries (createTodo, getTodoById, updateTodoStatus, deleteTodo) but new functions ignore this pattern. Establish and enforce security code review standards to prevent similar vulnerabilities in future PRs.
   - Files: src/todo.ts

4. ⚠️ **testing**: Zero test coverage for new functions. All three search functions and their security validations lack test coverage. This is especially critical given the security vulnerabilities. Add comprehensive unit tests covering normal cases, edge cases, and security scenarios (SQL injection attempts).
   - Files: src/todo.ts

5. 📝 **input-validation**: Missing input validation in search functions. While the existing code validates todo input (validateTodoInput), new search functions accept any string without length limits or type checks. Add validation to prevent performance issues and ensure data integrity.
   - Files: src/todo.ts

## 📁 File Details

### 📄 `src/todo.ts`

**Quality Score:** 25/100 | **Coverage:** ~0%

#### Issues (8)
  - Line 118: `critical` SQL Injection vulnerability in searchTodos function. Direct string interpolation of keyword parameter in LIKE clause without parameterization or sanitization: `SELECT * FROM todos WHERE title LIKE '%${keyword}%' OR description LIKE '%${keyword}%'`. Attacker could inject malicious SQL like `%' OR '1'='1` to bypass query logic.
  - Line 125: `critical` SQL Injection vulnerability in searchTodosByStatus function. User input directly concatenated without validation: `SELECT * FROM todos WHERE completed = " + completed`. Parameter name suggests boolean but accepts string, allowing injection of arbitrary SQL like `1; DROP TABLE todos;--`.
  - Line 134: `critical` SQL Injection vulnerability in getTodosByUser function. User ID directly interpolated in template literal without sanitization: `SELECT t.* FROM todos t JOIN user_todos ut ON t.id = ut.todo_id WHERE ut.user_id = '${userId}'`. JOIN operation increases attack surface - injected SQL could expose data from multiple tables.

  *...and 5 more*

#### Test Gaps (10)
  - `searchTodos(keyword: string)` (critical priority)
  - `searchTodos(keyword: string)` (high priority)

  *...and 8 more*

#### Refactoring Opportunities (6)
  - **pattern-improvement**: Convert all three search functions from vulnerable string concatenation/interpolation to parameterized queries using the established pattern already used in createTodo, getTodoById, updateTodoStatus, and deleteTodo.
  - **simplify**: Fix type mismatch and simplify by changing parameter from string to boolean, then use parameterized query.

  *...and 4 more*

---

*Generated at 2026-12-02T10:30:00Z • Duration: 15000ms*
