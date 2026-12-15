const swaggerUi = require('swagger-ui-express');
const openapiDocument = require('../../docs/openapi.json');

/**
 * Menampilkan dokumentasi API di /api-docs.
 * Seluruh endpoint, parameter, contoh request, dan skema response
 * dijelaskan di docs/openapi.json.
 */
const swaggerOptions = {
  customSiteTitle: 'SIPUS API - Dokumentasi',
  customCss: '.swagger-ui .topbar { display: none }',
  swaggerOptions: {
    persistAuthorization: true,
    docExpansion: 'none',
    filter: true,
    displayRequestDuration: true,
  },
};

function setupSwagger(app) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument, swaggerOptions));

  // File JSON mentah, bisa diimpor ke Postman / Insomnia
  app.get('/api-docs.json', (req, res) => res.json(openapiDocument));
}

module.exports = setupSwagger;
