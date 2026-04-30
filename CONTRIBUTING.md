# Contributing

## Development workflow

1. Create a branch from `main`.
2. Install dependencies with `npm install`.
3. Run `make test` before opening a PR.
4. Run `make typecheck` and `make build` for UI/API compatibility.
5. Keep backend contract changes reflected in `src/server/openapi.yaml`.

## Code style

- TypeScript strict mode is enabled.
- Keep registration logic in `src/lib` testable and UI-independent.
- Keep DRS API calls behind `drsClient.ts`.
- Avoid putting authorization decisions in the browser.
- Prefer small components with explicit props.

## Pull request checklist

- [ ] Tests added or updated
- [ ] `make test` passes
- [ ] `make typecheck` passes
- [ ] README updated for user-visible behavior changes
- [ ] OpenAPI contract updated for backend behavior changes
- [ ] Security implications documented for S3 credentials or DRS writes

## Design principles

The browser captures user intent. The server creates truth.

DRS records should only be created after server-side validation of identity, authorization, object metadata, and storage policy.
