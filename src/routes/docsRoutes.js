const express = require('express');
const openapi = require('../docs/openapi');

const router = express.Router();

// File Swagger UI diambil dari CDN, karena Vercel tidak menyajikan file statis lewat Express
const CDN = 'https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14';

const halaman = `<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Laundry Kilat API</title>
    <link rel="stylesheet" href="${CDN}/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="${CDN}/swagger-ui-bundle.js"></script>
    <script>
      SwaggerUIBundle({ url: '/api-docs.json', dom_id: '#swagger-ui', persistAuthorization: true });
    </script>
  </body>
</html>`;

router.get('/api-docs', (req, res) => res.type('html').send(halaman));
router.get('/api-docs.json', (req, res) => res.json(openapi));

module.exports = router;
