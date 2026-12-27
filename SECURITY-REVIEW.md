# Terra & Mari · Security review

27 December 2026 · Static site on GitHub Pages

This review covers the published application’s source, the files selected for deployment and normal browser behavior. It excludes Git history analysis, external service internals, and active penetration testing. The 12 numbers below follow the supplied checklist.

| Item | Scope | Result |
| --- | --- | --- |
| 1 · Administration | No admin interface | The site serves static documents. Editing takes place in the project. |
| 2 · Browser credentials | Applies | Pages use local scripts, fonts and imagery. Reviews are compiled as text. No service credentials are required by the visitor experience. The browser test flags unexpected external requests. |
| 3 · Guest profiles | No accounts | The website has no private guest records or profile lookups. |
| 4 · Payments | No checkout | The booking action displays the restaurant’s telephone number. It creates no transaction or confirmation. |
| 5 · Order quantities | No ordering | Filters change only the displayed list of dishes. |
| 6 · Prices | Read-only display | Prices are rendered during the build. There is no order submission or charge. |
| 7 · Registration roles | No registration | Visitors have no privileged application roles. |
| 8 · Promotions | No redemption | The site maintains no balances, coupons or redemption state. |
| 9 · AI uploads | No uploads or AI processing | Restaurant assets are selected at build time. |
| 10 · Displaying guest text | Applies | [Templates](src/components.mjs) escape the content before insertion. Quotes and display names are plain text. The review source must match the configured Yandex branch. The client clones prebuilt elements and writes status messages using textContent. |
| 11 · Publication scope | Applies | The original publishing source was the repository root. Pages now uses [docs/](docs/). The [build](build.mjs) checks the selected assets, files and folders and rejects unexpected entries. The preview serves that same file list. |
| 12 · Database | No database | No Firebase, Supabase or other database connection is used. |

Both documents include a [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) that allows site scripts, styles, fonts and images from the same origin. It restricts browser data connections, embedded frames and form submission. Local preview additionally sends HTTP headers. GitHub controls the hosting headers on Pages.

The [Pages publishing folder](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) limits which files the website serves. The source repository remains public. Keep credentials and visitor records out of the repository, including unserved paths.

## Verification

The build suite checks escaping, review ratings, branch links, valid URL formats and the file list. Local Chrome tests cover both pages, menus, dialogs, mobile navigation, responsive layouts and JavaScript fallback. The suite simulates clipboard writes and does not place calls. Revisit the inapplicable items if accounts, online transactions, uploads or other services are added.
