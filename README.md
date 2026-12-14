# me.yuvathy.in

The social counts in `index.html` come from `social-stats.json`. The checked-in snapshot uses the numbers shown on the public profiles, including the rounded figures YouTube shows for individual Shorts.

## Daily refresh

1. In the GitHub repository, set **Settings → Pages → Source** to **GitHub Actions**. The workflow deploys `main` on pushes, manual runs, and daily around 9:17 a.m. India time.
2. Add a repository Actions secret named `YOUTUBE_API_KEY`. Enable the YouTube Data API v3 in the key's Google Cloud project and restrict the key to that API. It supplies channel views, subscribers, video totals, and the views and available likes for the Shorts shown on the page. [Google setup guide](https://developers.google.com/youtube/v3/getting-started)
3. Add a repository Actions secret named `INSTAGRAM_ACCESS_TOKEN`. Use a long-lived Instagram Login token for the `yuvathy_with_bharathy` Creator or Business account, with `instagram_business_basic`. Renew or replace it before it expires. The workflow reads the public follower count from this account. [Meta setup guide](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/)
4. Run **Deploy Pages and refresh social counts** from the Actions tab to check the credential setup. Both platforms refresh independently. The site uses the last published snapshot during a temporary outage and stops displaying figures that are 30 days old.

Run `node scripts/sync-social.mjs` with Node.js 22 or newer to rebuild the numbers from the repository snapshot locally. Add `--refresh` to fetch new counts using the same credential names as environment variables. The browser receives pre-rendered figures and never needs the credentials.
