
// src/routes/inspeccionRoutes.js
const express = require ('express');
const router = express.Router();
const {
  getInspecciones,
  createInspeccion,
  updateInspeccion,
  getInspeccionesByTerreno,
  getIncidencias
} = require('../Controllers/inspeccionControllers'); // asegúrate del nombre exacto del archivo
const auth = require('../middleware/auth');

// Todos los endpoints requieren autenticación
router.get('/', auth, getInspecciones);
router.post('/', auth, createInspeccion);
if (typeof updateInspeccion === 'function') {
  router.put('/:id', auth, updateInspeccion);
}
router.get('/terreno/:terrenoId', auth, getInspeccionesByTerreno);
router.get('/incidencias', auth, getIncidencias);

module.exports = router;