# instastocker-redirect

A minimal Express app that exposes a Swiggy OAuth callback route for InstaStocker.

## Redirect URI

A meaningful production URL for this app is:

https://instastocker.vercel.app/api/auth/callback/swiggy

If you own a custom domain instead, use a similar branded pattern such as:

https://auth.instastocker.com/api/auth/callback/swiggy

Do not use localhost or 127.0.0.1 for the final Swiggy whitelist value.

## Local development

```bash
npm install
npm start
```

Then open:

http://localhost:3000/api/auth/callback/swiggy?code=test-code&state=demo

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import the project into Vercel.
3. Set the production domain to a branded URL such as `instastocker.vercel.app` or a custom domain.
4. After deployment, use the live URL in this format:

https://instastocker.vercel.app/api/auth/callback/swiggy

This is the path Swiggy expects for the callback URL.
