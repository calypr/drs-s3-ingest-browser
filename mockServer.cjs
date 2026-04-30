// Simple mock server for DRS API testing
// Usage: node mockServer.cjs

const http = require('http');

const PORT = process.env.MOCK_PORT || 8081;

const routes = {
  '/api/drs/s3/locations': (req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify([
      {
        id: 'project-a-raw',
        bucket: 'my-data-bucket',
        prefix: 'project-a/raw/',
        type: 'PREFIX',
        permissions: ['get', 'list', 'write'],
      },
    ]));
  },
  '/api/drs/s3/credentials': (req, res) => {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        credentials: {
          accessKeyId: 'mockAccessKey',
          secretAccessKey: 'mockSecret',
          sessionToken: 'mockToken',
          expiration: new Date(Date.now() + 3600 * 1000).toISOString(),
        },
      }));
    });
  },
  '/api/drs/objects/batch': (req, res) => {
    let body = '';
    req.on('data', chunk => (body += chunk));
    req.on('end', () => {
      const { objects } = JSON.parse(body || '{}');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify(
          (objects || []).map((obj, i) => ({
            id: `dg.mock/${i}`,
            name: obj.name,
            self_uri: `drs://mock/${i}`,
            status: 'created',
          }))
        )
      );
    });
  },
};

const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (routes[url]) {
    routes[url](req, res);
  } else {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`Mock DRS server running at http://localhost:${PORT}`);
});
