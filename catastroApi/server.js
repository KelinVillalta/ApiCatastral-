// server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Rutas (ajusta paths si tu carpeta es distinta)
const authRoutes = require('./src/routes/authRoutes');
const terrenoRoutes = require('./src/routes/terrenoRoutes');
const inspeccionRoutes = require('./src/routes/inspeccionRoutes');

const app = express();

// Seguridad y CORS
app.use(helmet());
app.use(cors({
  origin: process.env.NODE_ENV === 'production'
  //  ? ['*'] // reemplaza por tu dominio de producción o la URL de la app
    ? ['https://apicatastral.onrender.com']
    : ['http://localhost:3000', 'http://localhost:8080'],
  credentials: true
}));

// Logging y parsing
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' })); // para fotos grandes
app.use(express.urlencoded({ extended: true }));

// Rutas
app.use('/api/login', authRoutes);
app.use('/api/terrenos', terrenoRoutes);
app.use('/api/inspecciones', inspeccionRoutes);

// Healthcheck
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Servidor de catastro operativo',
    timestamp: new Date().toISOString()
  });
});

// 404 para rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Algo salió mal en el servidor',
    ...(process.env.NODE_ENV === 'development' && { details: err.message })
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor de catastro corriendo en puerto ${PORT}`);
  console.log(`🌍 http://localhost:${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});










