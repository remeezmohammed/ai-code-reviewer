---
description: Expert guidance on TypeScript-specific patterns, type safety best practices, and common typing mistakes
---

# TypeScript Patterns & Best Practices

Master TypeScript's type system, advanced patterns, and best practices for type-safe code.

## Type Safety Fundamentals

- **Strict null checks** - Always enable, handle `null` and `undefined` explicitly
- **Never use `any`** - Use `unknown` with type guards instead
- **Explicit types** - Type annotations for parameters and returns, not just inference
- **Never ignore `@ts-ignore`** - Fix the underlying type issues instead
- **Proper type widening** - Be aware of inference: `[] as const` vs `[]`

## Advanced Type Patterns

- **Discriminated Unions** - Use `type` field to narrow union types
- **Generic Constraints** - Use `<T extends Base>` to ensure type safety
- **Conditional Types** - `T extends U ? A : B` for complex type logic
- **Utility Types** - Use `Partial<T>`, `Readonly<T>`, `Pick<T>`, `Omit<T>`, `Record<K, V>`
- **Mapped Types** - Transform existing types with `{[K in keyof T]: ...}`

## Common TypeScript Mistakes

- **Incorrect `instanceof` checks** - Works with classes, not interfaces
- **Loose object typing** - `{}` and `Object` are too permissive
- **Unsafe type assertions** - Avoid `as` casts, use proper typing
- **Generic type parameters forgotten** - Functions should properly propagate generics
- **Array element type confusion** - `Array<T>` vs `T[]` have same semantics
- **Missing readonly modifiers** - Use `readonly` for immutable data
- **Implicit `any` from destructuring** - Always type destructured parameters

## Async/Promise Patterns

- **Proper Promise types** - `Promise<T>` not `Promise<any>`
- **Error handling** - Type catch clauses: `catch (error: unknown)`
- **Async function return types** - Explicitly type return values
- **Avoid mixing callbacks with Promises** - Choose one pattern
- **Promise.all type safety** - Properly infer tuple types

## Enum Considerations

- **String enums preferred** - Better debugging than numeric enums
- **Const assertions as alternatives** - `as const` is often better than enums
- **Avoid heterogeneous enums** - Mix of strings and numbers is confusing
- **Const enum trade-offs** - Performance vs portability

## Class Patterns

- **Access modifiers** - Explicit `public`, `private`, `protected`
- **readonly properties** - Immutability and clear intent
- **Static typing in class inheritance** - Proper override patterns
- **Abstract classes** - Define contracts, can have implementations
- **Interface segregation** - Smaller, focused interfaces

## Performance Considerations

- **Avoid deep type nesting** - Can slow down type checking
- **Use `noEmit` during development** - Faster development cycle
- **Circular dependencies** - Avoid import cycles affecting types
- **Large union types** - Consider discriminating or simplifying

## Output:
For each issue provide:
1. **Line number** where issue occurs
2. **Severity** (critical, high, medium, low, info)
3. **Description** of the TypeScript issue
4. **Why problematic** - What could go wrong
5. **Fix** - Specific code correction with example
6. **Category** - Best practice, type-safety, performance, etc.
