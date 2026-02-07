# Security Policy

## Supported Versions

Security updates are provided for:

- `main` (latest)

## Reporting a Vulnerability

Please do not open a public issue for vulnerabilities.

Report privately by one of these methods:

1. GitHub Security Advisory (preferred, once repo is public)
2. Private maintainer contact (if provided in repository profile)

Include:

- Affected area and impact
- Reproduction steps
- Proof of concept (minimal)
- Suggested mitigation if known

We aim to acknowledge reports within 72 hours and provide a remediation plan quickly.

## Secret and Privacy Requirements

- Never commit `.env` or secret-bearing files
- Never commit production logs with user identifiers
- Redact tokens, IDs, URLs, hostnames, and screenshots before posting

## Hardening Checklist for Contributors

- Validate permissions on admin commands
- Fail safely on missing config
- Avoid leaking sensitive data in logs
- Keep dependencies up to date
