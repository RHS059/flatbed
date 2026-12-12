# Flatbed

Flatbed is a design board that AI agents draw on and people review. Static mockups live on a canvas with deep links, so review can stay in the conversation where the work was assigned.

This branch includes a read-only example board, D1-backed projects, and a private ChatGPT Sites agent publishing pilot. Agents can find and publish static HTML/CSS mockups and return links to saved revisions. The live connection requires platform setup; public signup and no-login sharing are separate release gates.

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
