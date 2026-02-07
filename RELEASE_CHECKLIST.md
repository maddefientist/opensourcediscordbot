# Release Checklist (Private -> Public)

- [ ] Run secret scan on full history and working tree
- [ ] Rotate any tokens used during development
- [ ] Confirm `.env` and local infra files are ignored
- [ ] Verify `README.md` and `QUICKSTART.md` are accurate
- [ ] Confirm `LICENSE`, `SECURITY.md`, and `CODE_OF_CONDUCT.md` exist
- [ ] Enable branch protection on `main`
- [ ] Enable GitHub Dependabot and security alerts
- [ ] Tag initial public release (`v1.0.0` or chosen version)
- [ ] Publish release notes from `CHANGELOG.md`
