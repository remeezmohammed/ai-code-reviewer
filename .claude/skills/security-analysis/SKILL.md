---
description: Security-focused code review expertise covering OWASP top vulnerabilities and secure coding practices
---

# Security Analysis & Vulnerability Detection

Expert identification of security vulnerabilities and secure coding best practices.

## OWASP Top 10 Vulnerabilities

### Injection (SQL, Command, etc.)
- **SQL Injection** - Use parameterized queries, never concatenate strings
- **Command Injection** - Avoid shell commands with user input, use libraries
- **Template Injection** - Sanitize data before template rendering
- **Prevention** - Always parameterize, use ORM/query builders

### Authentication & Session Issues
- **Weak password handling** - Hash with bcrypt/Argon2, never plain text
- **Credential storage** - Never store tokens/keys in localStorage
- **Session fixation** - Regenerate session ID on login
- **Missing CSRF tokens** - Use CSRF protection for state-changing operations

### Cross-Site Scripting (XSS)
- **Reflected XSS** - Sanitize all user input before displaying
- **Stored XSS** - Escape data when stored and retrieved
- **DOM-based XSS** - Be careful with innerHTML, use textContent
- **Prevention** - Use framework XSS protection, sanitize with DOMPurify

### Broken Access Control
- **Insecure direct object references** - Validate user has permission
- **Missing authorization checks** - Verify access on EVERY protected operation
- **Horizontal privilege escalation** - Users shouldn't access others' data
- **Vertical privilege escalation** - Enforce role-based access control

### Sensitive Data Exposure
- **Hardcoded secrets** - Use environment variables, never commit secrets
- **Unencrypted transmission** - Always use HTTPS
- **Inadequate encryption** - Use TLS 1.2+, proper key management
- **Logging sensitive data** - Never log passwords, tokens, PII

### XML External Entity (XXE)
- **External entity attacks** - Disable XML external entities parsing
- **XML bomb** - Limit entity expansion and file size
- **Prevention** - Use safe XML parsers with XXE disabled

### Broken Authentication
- **Weak password policy** - Enforce strong passwords
- **Missing rate limiting** - Prevent brute force attacks
- **Session timeout** - Expire sessions appropriately
- **Multi-factor authentication** - Implement MFA for sensitive accounts

### Insecure Deserialization
- **Untrusted deserialization** - Never deserialize untrusted data
- **Code injection** - Deserialization can execute arbitrary code
- **Prevention** - Validate data type, use safe libraries
- **Pickle/Marshal** - Never deserialize Python pickle from untrusted sources

### Using Components with Known Vulnerabilities
- **Outdated dependencies** - Regular security updates
- **Vulnerable library versions** - Check CVE databases
- **Unmaintained libraries** - Replace with actively maintained alternatives
- **Prevention** - Use `npm audit`, `cargo audit`, dependency scanners

### Insufficient Logging & Monitoring
- **No security logging** - Log authentication, access control, sensitive operations
- **Missing alerts** - Alert on suspicious activity patterns
- **Data retention** - Keep logs long enough for incident investigation
- **Prevention** - Centralized logging, monitoring, alerting

## Secure Coding Practices

### Input Validation
- **Whitelist approach** - Define what's allowed, reject everything else
- **Length limits** - Enforce maximum input lengths
- **Type checking** - Verify input type matches expectations
- **Format validation** - Emails, URLs, phone numbers with proper validation

### Output Encoding
- **Context-aware encoding** - HTML, URL, CSS, JavaScript encoding
- **Framework protection** - Use framework's built-in XSS protection
- **Content Security Policy** - Restrict script sources
- **HTTP Security Headers** - X-Frame-Options, X-Content-Type-Options, etc.

### Authentication Security
- **Password hashing** - Use bcrypt, Argon2, or PBKDF2
- **Salt randomness** - Generate unique salt for each password
- **MFA implementation** - Support 2FA/MFA
- **Token security** - Use secure, random tokens, appropriate expiration

### API Security
- **Rate limiting** - Prevent abuse and brute force
- **Request validation** - Validate all API inputs
- **Response filtering** - Don't expose sensitive data in responses
- **CORS configuration** - Restrict cross-origin requests appropriately

## Common Security Mistakes

- **Hardcoded credentials** - API keys, database passwords in code
- **Overly permissive CORS** - `Access-Control-Allow-Origin: *` is dangerous
- **Missing HTTPS** - Always use HTTPS in production
- **SQL string concatenation** - Use parameterized queries
- **Eval/exec/dynamic code** - Huge security risk
- **Insecure random** - Use cryptographic RNG, not `Math.random()`
- **Prototype pollution** - Be careful with recursive object assignment
- **Path traversal** - Validate file paths, use whitelists
- **Logic errors** - Business logic vulnerabilities can be worse than technical

## Cryptography Best Practices

- **Never implement crypto** - Use established libraries
- **Proper key management** - Rotate keys, secure storage
- **Authenticated encryption** - Use AES-GCM, not raw encryption
- **Random IV/Nonce** - Generate fresh for each encryption
- **Avoid weak algorithms** - MD5, SHA1, DES are broken

## Output:
For each security issue provide:
1. **Line number** where vulnerability exists
2. **Severity** (critical, high, medium, low)
3. **Vulnerability type** (Injection, XSS, etc.)
4. **Description** of the security risk
5. **Why dangerous** - Attack vector and impact
6. **Fix** - Specific secure code correction with example
7. **Category** - security
