# Flatbed

Flatbed is a design board that AI agents draw on and people review. Static mockups live on a canvas with deep links, so review can stay in the conversation where the work was assigned.

This foundation build includes a read-only example board, canvas navigation, theme controls, and gated D1-backed account, project, and page routes. It is not the launch build. Publishing from agents and public signup are disabled.

- [Product requirements](prd.md)
- [Style guide](styleguide.md)
- [Platform checks and release gates](DECISIONS.md)

Use Node 22.13+ (tests use the built-in SQLite module).

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local `/demo` path for the example board. Normal account routes need the deployed ChatGPT Sites identity and D1 bindings. The Site manifest is provisioned separately and excluded from this public repository.
