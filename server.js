const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_REDIRECT_URI =
  process.env.REDIRECT_URI || 'https://instastocker.vercel.app/api/auth/callback/swiggy';

app.get('/', (req, res) => {
  res.json({
    name: 'InstaStocker Redirect App',
    status: 'running',
    callback: '/api/auth/callback/swiggy',
    message: 'This app is ready for the Swiggy redirect callback.',
    redirectUri: DEFAULT_REDIRECT_URI
  });
});

app.get('/api/auth/callback/swiggy', (req, res) => {
  const { code, state, error } = req.query;

  res.json({
    ok: true,
    message: 'Swiggy callback received',
    code,
    state,
    error,
    redirectUri: DEFAULT_REDIRECT_URI
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`InstaStocker redirect app running on http://localhost:${PORT}`);
    console.log(`Callback URL: http://localhost:${PORT}/api/auth/callback/swiggy`);
  });
}

module.exports = app;
