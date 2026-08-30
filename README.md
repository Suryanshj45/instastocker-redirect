# instastocker-redirect

A lightweight InstaStocker MCP app with an OAuth callback and a JSON-RPC style MCP endpoint.

## Feature plan

### Phase 1: MVP foundation
- OAuth redirect endpoint for Swiggy callback
- MCP health endpoint
- MCP tools registry for discovery and execution
- Production-ready Vercel deployment setup

### Phase 2: Real business features
- Authenticate with Swiggy and store OAuth tokens securely
- Fetch inventory and stock-related data through the Swiggy integration
- Expose tool calls for status, inventory, and sync operations
- Add admin dashboard or logs for callback verification

### Phase 3: Production hardening
- Environment-based configuration and secrets management
- Logging, monitoring, and error handling
- Domain and custom URL mapping
- Security checks for callback validation and token refresh

## Redirect URI

The current verified live callback URL is:

https://instastocker-redirect.vercel.app/api/auth/callback/swiggy

If you later set up a custom domain, the target pattern should look like:

https://auth.instastocker.com/api/auth/callback/swiggy

Do not use localhost or 127.0.0.1 for the final Swiggy whitelist value.

## MCP endpoint

The app exposes a simple MCP-style API at:

- POST /api/mcp
- POST /mcp

Example payload:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/list"
}
```

Example response:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "tools": [
      {
        "name": "get_insta_stocker_status",
        "description": "Get the current status of the InstaStocker MCP app."
      }
    ]
  }
}
```

## Local development

```bash
npm install
npm start
```

Then test:

- http://localhost:3000/
- http://localhost:3000/api/auth/callback/swiggy?code=test-code&state=demo
- http://localhost:3000/api/mcp/health

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import the project into Vercel.
3. Keep the default Node project settings.
4. Use the generated live URL or add a custom domain.
5. The production callback should use a path in this form:

https://your-vercel-project.vercel.app/api/auth/callback/swiggy

## Next implementation steps

1. Add real Swiggy OAuth token exchange
2. Store tokens securely in environment variables or a database
3. Add a tool for inventory or stock lookup
4. Expose additional MCP tools for merchant actions
5. Connect the callback to real app logic instead of a demo response
