# Changelog

All notable changes to this project will be documented in this file.

The format is based on Keep a Changelog and this project follows Semantic Versioning.

## [Unreleased]

### Added

- OSS governance docs (`CONTRIBUTING`, `SECURITY`, `CODE_OF_CONDUCT`)
- GitHub issue and pull request templates
- CI workflow for build validation
- Hardened `.gitignore` for secrets and infra artifacts
- `engines` field and repository metadata in `package.json`

### Changed

- Renamed project from SlopeGuardian to **MadGuardian** across all files
- Reworked `README.md` with badges, feature table, architecture tree, and command reference
- Updated `.env.example` with all documented config options

### Fixed

- Replaced insecure `Math.random()` session secret with `crypto.randomBytes()`

### Removed

- Purged production database and log files from working tree
