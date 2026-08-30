const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('./server');
const http = require('node:http');

function request(path, method = 'GET', payload = undefined) {
  return new Promise((resolve, reject) => {
    const data = payload ? JSON.stringify(payload) : undefined;
    const server = app.listen(0, () => {
      const { port } = server.address();
      const req = http.request({
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(data)
            }
          : {}
      }, (res) => {
        let body = '';
        res.on('data', (chunk) => {
          body += chunk;
        });
        res.on('end', () => {
          server.close();
          resolve({ statusCode: res.statusCode, body });
        });
      });

      req.on('error', (err) => {
        server.close();
        reject(err);
      });

      if (data) req.write(data);
      req.end();
    });
  });
}

test('GET / returns app metadata', async () => {
  const res = await request('/');
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.name, 'InstaStocker Redirect App');
  assert.equal(json.callback, '/api/auth/callback/swiggy');
});

test('POST /api/mcp initialize succeeds', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: {
        name: 'test-client',
        version: '1.0.0'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.jsonrpc, '2.0');
  assert.equal(json.id, 1);
  assert.equal(json.result.serverInfo.name, 'InstaStocker MCP');
  assert.ok(json.result.capabilities);
});

test('POST /api/mcp tools/list returns registered tools', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/list'
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.tools[0].name, 'get_insta_stocker_status');
});

test('POST /api/mcp tools/call search_restaurants works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'search_restaurants',
      arguments: {
        city: 'Bengaluru',
        query: 'pizza'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.ok(json.result.content[0].text.includes('Bengaluru'));
});

test('POST /api/mcp tools/call get_order_status works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: {
      name: 'get_order_status',
      arguments: {
        orderId: 'SWIGGY-1001'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.equal(json.result.status, 'out_for_delivery');
});

test('POST /api/mcp tools/call get_cart works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'get_cart',
      arguments: {
        cartId: 'CART-0001'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.ok(Array.isArray(json.result.items));
});

test('POST /api/mcp tools/call get_restaurant_details works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: {
      name: 'get_restaurant_details',
      arguments: {
        restaurantId: 'RST-001'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.equal(json.result.details.name, 'Spice Route');
});

test('POST /api/mcp tools/call cancel_order works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 7,
    method: 'tools/call',
    params: {
      name: 'cancel_order',
      arguments: {
        orderId: 'SWIGGY-1001'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.equal(json.result.status, 'cancelled');
});

test('POST /api/mcp tools/call checkout works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 8,
    method: 'tools/call',
    params: {
      name: 'checkout',
      arguments: {
        cartId: 'CART-0001',
        paymentMethod: 'UPI'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.equal(json.result.status, 'created');
  assert.equal(json.result.total, 449);
});

test('POST /api/mcp tools/call confirm_order works', async () => {
  const payload = {
    jsonrpc: '2.0',
    id: 9,
    method: 'tools/call',
    params: {
      name: 'confirm_order',
      arguments: {
        orderId: 'SWIGGY-1001'
      }
    }
  };

  const res = await request('/api/mcp', 'POST', payload);
  assert.equal(res.statusCode, 200);
  const json = JSON.parse(res.body);
  assert.equal(json.result.ok, true);
  assert.equal(json.result.status, 'confirmed');
});
