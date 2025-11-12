
//const express = require('express');

//const router = express.Router();
//const { getTerrenos, createTerreno } = require('../Controllers/terrenoController');
// const auth = require('../middleware/auth'); // Descomentar cuando implementes JWT

//router.get('/', /auth,/getTerrenos);
//router.post('/', /auth,/createTerreno);

//module.exports = router;


// src/routes/terrenoRoutes.js
const express = require('express');
const router = express.Router();

const { getTerrenos, createTerreno } = require('../Controllers/terrenoController');
const auth = require('../middleware/auth'); // Descomenta si quieres proteger las rutas

// Rutas
router.get('/', auth, getTerrenos);       // GET /api/terrenos  (protegida)
router.post('/', auth, createTerreno);    // POST /api/terrenos (protegida)

module.exports = router;