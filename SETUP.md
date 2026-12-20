# Sunsun profile

Copy the contents into your existing sunsunit2k3 profile repository, including .github and .gitignore. Preserve your existing Git history. Review profile/config.json before you publish. The only portrait asset is a masked 40 × 40 PNG.

Use Node.js 24. Run these commands from the project root.

```sh
npm ci
npm run fetch
npm run render
npm test
npm run preview
```

Open http://127.0.0.1:4173/ and stop the server with Ctrl+C. Restart after rendering. To export a standalone page, run `node profile/preview.mjs preview.html`.

## Editing

Edit only profile/config.json for profile changes. The pixel font accepts up to eight Latin letters, digits or spaces. Keep four history entries, up to 16 tools, four projects with short descriptions and four links. Use HTTPS URLs or a plain email address for Email. Blank links are disabled. Review relative dates as your work changes.

## Data

GitHub Actions uses its built-in token on the daily schedule, manual runs and pushes affecting profile outside cards. Enable Actions and allow the workflow to write to your default branch. A protected branch may require a separate review. To fetch locally, supply GITHUB_TOKEN through the environment. Use a token with public access only. Never put it in the config.

Without a token, fetch keeps the last local snapshot. With no matching snapshot, charts show labeled fixtures. API errors fail the workflow before any commit. Commits, PRs and issues are contribution counts over 365 UTC dates. Stars received and language bytes are summed across owned public repositories including forks. Percentages use largest remainders. Followers are saved in the ignored data file. The current run can end yesterday while today is still open. Ties for longest go to the earliest run in the window.

The SVGs include reduced-motion CSS. The standalone preview also selects still images for browsers that do not pass that preference into embedded SVGs. JetBrains Mono is distributed under the license in profile/OFL.txt.
