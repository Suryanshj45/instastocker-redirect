const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const DEFAULT_REDIRECT_URI =
  process.env.REDIRECT_URI || 'https://instastocker-redirect.vercel.app/api/auth/callback/swiggy';

tokenStore = global.tokenStore || new Map();
if (!global.tokenStore) global.tokenStore = tokenStore;

app.use(express.json());

const MCP_TOOLS = [
  {
    name: 'get_insta_stocker_status',
    description: 'Get the current status of the InstaStocker MCP app.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'get_redirect_url',
    description: 'Get the configured Swiggy redirect URL.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'get_oauth_status',
    description: 'Check whether Swiggy OAuth credentials are configured for exchange.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: []
    }
  },
  {
    name: 'search_restaurants',
    description: 'Search for restaurants in a city using a keyword query.',
    inputSchema: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'City to search in' },
        query: { type: 'string', description: 'Restaurant or cuisine name to search for' }
      },
      required: ['city']
    }
  },
  {
    name: 'get_order_status',
    description: 'Get the current status of an order by order ID.',
    inputSchema: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'The order ID to look up' }
      },
      required: ['orderId']
    }
  },
  {
    name: 'get_cart',
    description: 'Get the current cart contents for a user session or order.',
    inputSchema: {
      type: 'object',
      properties: {
        cartId: { type: 'string', description: 'Optional cart ID' }
      },
      required: []
    }
  },
  {
    name: 'get_restaurant_details',
    description: 'Get restaurant details such as rating, cuisine, and ETA.',
    inputSchema: {
      type: 'object',
      properties: {
        restaurantId: { type: 'string', description: 'The restaurant ID to look up' }
      },
      required: ['restaurantId']
    }
  },
  {
    name: 'cancel_order',
    description: 'Cancel an active order by order ID.',
    inputSchema: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'The order ID to cancel' }
      },
      required: ['orderId']
    }
  },
  {
    name: 'checkout',
    description: 'Create a checkout session and confirm the order total for a cart.',
    inputSchema: {
      type: 'object',
      properties: {
        cartId: { type: 'string', description: 'Cart ID to checkout' },
        paymentMethod: { type: 'string', description: 'Payment method to use' }
      },
      required: ['cartId']
    }
  },
  {
    name: 'confirm_order',
    description: 'Confirm a previously created order and mark it as placed.',
    inputSchema: {
      type: 'object',
      properties: {
        orderId: { type: 'string', description: 'Order ID to confirm' }
      },
      required: ['orderId']
    }
  }
];

function isOauthConfigured() {
  return Boolean(
    process.env.SWIGGY_CLIENT_ID &&
    process.env.SWIGGY_CLIENT_SECRET &&
    process.env.SWIGGY_TOKEN_URL
  );
}

function buildAuthUrl() {
  if (!process.env.SWIGGY_CLIENT_ID || !process.env.SWIGGY_AUTH_URL) {
    return null;
  }

  const params = new URLSearchParams({
    client_id: process.env.SWIGGY_CLIENT_ID,
    redirect_uri: DEFAULT_REDIRECT_URI,
    response_type: 'code',
    scope: process.env.SWIGGY_SCOPE || 'openid profile',
    state: process.env.SWIGGY_STATE || 'instastocker_state'
  });

  return `${process.env.SWIGGY_AUTH_URL}?${params.toString()}`;
}

async function exchangeCodeForToken(code) {
  if (!isOauthConfigured()) {
    return {
      demoMode: true,
      message: 'OAuth credentials not configured yet. Set SWIGGY_CLIENT_ID, SWIGGY_CLIENT_SECRET, and SWIGGY_TOKEN_URL.'
    };
  }

  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: DEFAULT_REDIRECT_URI,
    client_id: process.env.SWIGGY_CLIENT_ID,
    client_secret: process.env.SWIGGY_CLIENT_SECRET
  });

  const response = await fetch(process.env.SWIGGY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json'
    },
    body: params.toString()
  });

  const tokenData = await response.json().catch(() => ({}));

  if (!response.ok) {
    return {
      ok: false,
      error: tokenData.error || 'token_exchange_failed',
      details: tokenData
    };
  }

  tokenStore.set('swiggy_access_token', tokenData.access_token);
  tokenStore.set('swiggy_refresh_token', tokenData.refresh_token || null);

  return {
    ok: true,
    message: 'Swiggy OAuth exchange succeeded',
    token: tokenData
  };
}

function buildInitializeResult() {
  return {
    protocolVersion: '2024-11-05',
    capabilities: {
      tools: {},
      prompts: {},
      resources: {}
    },
    serverInfo: {
      name: 'InstaStocker MCP',
      version: '0.1.0'
    }
  };
}

function handleMcpRequest(body = {}) {
  const { method, params = {}, id } = body;

  switch (method) {
    case 'initialize':
      return { jsonrpc: '2.0', id, result: buildInitializeResult() };

    case 'ping':
      return { jsonrpc: '2.0', id, result: { ok: true, message: 'pong' } };

    case 'tools/list':
      return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };

    case 'tools/call': {
      const { name } = params;

      if (name === 'get_insta_stocker_status') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: 'InstaStocker MCP server is running and ready.' }],
            ok: true,
            status: 'healthy'
          }
        };
      }

      if (name === 'get_redirect_url') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: DEFAULT_REDIRECT_URI }],
            redirectUri: DEFAULT_REDIRECT_URI
          }
        };
      }

      if (name === 'get_oauth_status') {
        return {
          jsonrpc: '2.0',
          id,
          result: {
            content: [{ type: 'text', text: JSON.stringify({ configured: isOauthConfigured() }) }],
            configured: isOauthConfigured(),
            redirectUri: DEFAULT_REDIRECT_URI
          }
        };
      }

      if (name === 'search_restaurants') {
        const city = params.arguments?.city || 'Bengaluru';
        const query = params.arguments?.query || 'popular';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            city,
            query,
            content: [{
              type: 'text',
              text: `Found example restaurants in ${city} matching "${query}": 1) Spice Route 2) Pizza Hub 3) Biryani Junction.`
            }]
          }
        };
      }

      if (name === 'get_order_status') {
        const orderId = params.arguments?.orderId || 'SWIGGY-1001';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            orderId,
            status: 'out_for_delivery',
            content: [{
              type: 'text',
              text: `Order ${orderId} is currently out for delivery.`
            }]
          }
        };
      }

      if (name === 'get_cart') {
        const cartId = params.arguments?.cartId || 'CART-0001';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            cartId,
            items: [
              { name: 'Margherita Pizza', quantity: 1, price: 329 },
              { name: 'Coke', quantity: 2, price: 120 }
            ],
            content: [{
              type: 'text',
              text: `Cart ${cartId} contains 2 items for a total of ₹449.`
            }]
          }
        };
      }

      if (name === 'get_restaurant_details') {
        const restaurantId = params.arguments?.restaurantId || 'RST-001';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            restaurantId,
            details: {
              name: 'Spice Route',
              city: 'Bengaluru',
              rating: 4.6,
              cuisine: 'North Indian, Italian',
              etaMinutes: 24
            },
            content: [{
              type: 'text',
              text: `Restaurant ${restaurantId} is Spice Route in Bengaluru, rating 4.6, ETA 24 minutes.`
            }]
          }
        };
      }

      if (name === 'cancel_order') {
        const orderId = params.arguments?.orderId || 'SWIGGY-1001';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            orderId,
            status: 'cancelled',
            content: [{
              type: 'text',
              text: `Order ${orderId} has been cancelled successfully.`
            }]
          }
        };
      }

      if (name === 'checkout') {
        const cartId = params.arguments?.cartId || 'CART-0001';
        const paymentMethod = params.arguments?.paymentMethod || 'UPI';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            cartId,
            paymentMethod,
            total: 449,
            orderId: `SWIGGY-${Date.now()}`,
            status: 'created',
            content: [{
              type: 'text',
              text: `Checkout created for ${cartId} using ${paymentMethod}. Total: ₹449.`
            }]
          }
        };
      }

      if (name === 'confirm_order') {
        const orderId = params.arguments?.orderId || 'SWIGGY-1001';

        return {
          jsonrpc: '2.0',
          id,
          result: {
            ok: true,
            orderId,
            status: 'confirmed',
            content: [{
              type: 'text',
              text: `Order ${orderId} has been confirmed and placed successfully.`
            }]
          }
        };
      }

      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Tool not found: ${name || 'unknown'}`
        }
      };
    }

    default:
      return {
        jsonrpc: '2.0',
        id,
        error: {
          code: -32601,
          message: `Method not supported: ${method || 'unknown'}`
        }
      };
  }
}

app.get('/', (req, res) => {
  res.json({
    name: 'InstaStocker Redirect App',
    status: 'running',
    callback: '/api/auth/callback/swiggy',
    mcp: '/api/mcp',
    auth: '/api/auth/start',
    message: 'This app is ready for the Swiggy redirect callback and MCP endpoint.',
    redirectUri: DEFAULT_REDIRECT_URI,
    oauthConfigured: isOauthConfigured()
  });
});

app.get('/api/auth/start', (req, res) => {
  const authUrl = buildAuthUrl();

  if (!authUrl) {
    return res.status(400).json({
      ok: false,
      message: 'Swiggy OAuth not configured yet. Set SWIGGY_CLIENT_ID and SWIGGY_AUTH_URL.'
    });
  }

  return res.json({
    ok: true,
    authUrl,
    redirectUri: DEFAULT_REDIRECT_URI
  });
});

app.get('/api/auth/callback/swiggy', async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    return res.status(400).json({
      ok: false,
      message: 'Swiggy OAuth callback returned an error',
      error,
      redirectUri: DEFAULT_REDIRECT_URI
    });
  }

  if (!code) {
    return res.status(400).json({
      ok: false,
      message: 'No authorization code received from Swiggy callback.',
      redirectUri: DEFAULT_REDIRECT_URI
    });
  }

  const exchangeResult = await exchangeCodeForToken(code);

  return res.json({
    ok: exchangeResult.ok !== false,
    message: exchangeResult.message || 'Swiggy callback received',
    code,
    state,
    redirectUri: DEFAULT_REDIRECT_URI,
    exchangeResult
  });
});

app.get('/api/mcp/health', (req, res) => {
  res.json({
    ok: true,
    service: 'InstaStocker MCP',
    status: 'healthy',
    redirectUri: DEFAULT_REDIRECT_URI,
    oauthConfigured: isOauthConfigured()
  });
});

app.post('/api/mcp', (req, res) => {
  const payload = req.body || {};
  res.json(handleMcpRequest(payload));
});

app.post('/mcp', (req, res) => {
  const payload = req.body || {};
  res.json(handleMcpRequest(payload));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`InstaStocker redirect app running on http://localhost:${PORT}`);
    console.log(`Callback URL: http://localhost:${PORT}/api/auth/callback/swiggy`);
    console.log(`MCP Endpoint: http://localhost:${PORT}/api/mcp`);
  });
}

module.exports = app;
