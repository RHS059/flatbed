# Flatbed implementation decisions

## 2026-12-11: platform check and foundation preview

The owner selected **Flatbed**, **flatbed.bravofivenine.com**, ChatGPT Sites for hosting, and the public GitHub repository for source. Hosting does not mean the app launches to the public before the PRD acceptance checks pass. The foundation preview stays owner-private and contains only a fictional built-in example; app identity and MCP publishing default to disabled.

| PRD check | Result |
| --- | --- |
| V1 | Signed-in private Worker request had both platform ID and email headers. Sites documents site-scoped stable IDs. The cross-account and same-origin fetch cases still need live acceptance. |
| V2 | Not independently confirmed on a production-like optional-sign-in deployment. No real account writes or public launch until the identity trust gate is verified. |
| V3 | Public optional sign-in is documented. This preview did not test a public audience. |
| V4 | Not run. Verify the actual plugin identity and installation audience with a separate account. |
| V5 | Not run on a public Site. A private service probe could not establish bearer-only access. |
| V6 | Not run end-to-end; implementation uses the documented platform `return_to` with a same-origin path. |
| V7 | Native runtime secrets are documented. No secrets are in source. Runtime secret round-trip pending. |
| V8 | Hosted D1 query and a two-statement prepared batch responded. The probe did not establish transaction rollback, FTS5 or R2 access. Use ordinary search until FTS is verified; image publishing remains off. |
| V9 | No scheduled Worker/queue assumption. Test lazy maintenance separately. |
| V10 | Worker sets response security headers. Verify the final deployed CSP and branded hostname independently. |
| V11 | Request and CPU limits not measured. Browser JSON writes have a local 8 KB limit. |
| V12 | Separate platform check and product Site projects provisioned. Live restore still unverified. |
| V13 | Hosting data location, log retention and processor terms require separate review. |
| V14 | Hosting cost for polling not measured. |
| V15 | Official MCP SDK is a dependency; no managed client negotiation is active yet. |
| V16 | Example frames are script-disabled. Cross-browser isolation tests for untrusted agent input remain a gate. |

Local tests use SQLite, not production identities or data. The test fixture is a checkout mockup; it does not imply a real agent created it or that agent connections work. The PRD remains the launch acceptance contract.

## Agent publishing candidate (M2, partial)

The review branch adds a real stateless MCP transport with project-scoped bearer credentials, Settings token issuance and revocation, key-based artboard/component writes, conflict checks, and atomic revisions/activity in the database. Exact revision links read the saved source. HTML is filtered on write and frame read; the document is served with a separate no-network/no-script CSP. The renderer supports static HTML with class-based internal and inline CSS plus media queries, stripped of network access and active controls. A new stable key is required for a separate visual direction.

Both runtime flags must be enabled for agent publishing; neither is enabled on the live Site. The test suite runs against a local SQLite database and the packaged Worker with synthetic users. It is not proof of ChatGPT Sites bearer routing, platform identity-header trust, or cross-browser frame isolation. Still outside this slice: the site plugin and OAuth, image uploads, full authoring toolkit, activity UI, revision restore, capabilities validation, and independent-account acceptance. Do not deploy with real identities until V2 is independently established.

## Reference board and public artboard links

The example uses desktop and mobile checkout screens to exercise the mockup flow. It is fictional HTML/CSS, not a checkout app. The board follows the supplied reference layout. The new sharing rule supersedes SHR-4 for individual artboards: owners can publish a read-only snapshot behind an unlisted link. The link returns exactly one artboard and remains anonymous, even when the workspace API requires a session. Future unpublished revisions do not appear on the public view. Make private revokes the URL; republishing generates a new URL after revocation. The app route is gated off on the current owner-private hosting setup. Sign-in gates must pass before enabling optional-login hosting; no real artboard has been shared.

## Artboard link controls

Owner direction supersedes Copy prompt actions in the UI. Copy the compact item link beside its name and add instructions in chat instead. An artboard’s Inspector shows Public access, including an explicit unavailable state in the private preview. No change to share authorization, publishing, or the Site’s audience.


## Private Sites publishing pilot

In the owner-only pilot, Flatbed uses the Site's native MCP plugin and identity, without asking the person to exchange a project token. Native requests use the same project authorization, D1 writes, static HTML filter and saved revisions. The project-scoped token transport remains available as a separate, non-native option. Discovery exposes only the tool schemas. Tools need the signed-in Site identity; native writes also re-check current membership and suspension in the write query. Workspace links are parsed in Flatbed, not fetched over the network.

A mockup is ready for handoff when a real reader can open the visual at its authored size, open the referenced revision rather than latest, see the reason for the change, and reuse the filtered static source. Responsive views and consequential flow states are separate frames. Public no-login sharing is not implied by the owner-only pilot.


## Review and implementation handoff

A screen's revision now retains its HTML/CSS, authored width and height, name, description and change note. Canvas refresh uses revision-keyed document URLs so a new revision re-renders while the board stays in place. Focus mode preserves the authored CSS viewport at Fit and 100%. The revision picker and downloadable static HTML point at the same revision. Only pre-upgrade revisions with missing historical dimensions are marked unavailable rather than presented at the wrong size.
