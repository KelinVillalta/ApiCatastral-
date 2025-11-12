
require('dotenv').config(); 
const express = require('express'); 
const cors = require('cors'); 
const {Pool} = require('pg'); 
const bcrypt = require('bcrypt');
const authRoutes = require('./routes/authRoutes'); 
const terrenoRoutes = require('./routes/terrenosRoutes'); 

 app.use(express.json({limit: '10mb'})); //para fotos grandes 

 //Rutas
 app.use('/api/login', authRoutes); 
 app.use('/api/terrenos',terrenoRoutes); 

 
const app = express(); 
app.use(cors()); 
app.use(express.json()); 

//CONFIGURACION DE PostGreSQL 
const pool = new Pool({ 
    user: "", 
    host: 'localhost',
    database : 'catastro_slv', 
    password: "", 
    port: 5432,

}); 

app.get('/', (req, res) => {
  res.send('API Catastro funcionando correctamente');
});

// ENDPOINT: Login
app.post('/api/login', async (req, res) => {
  try {
    const { usuario, contrasena } = req.body;

    //Validacion Basica 
    if (!usuario || !contrasena){ 
        return res.status(400).json ({error: 'Usuario y contrasena son obligatorios'}); 

    }

    const result = await pool.query(
      'SELECT * FROM usuarios WHERE usuario = $1',
      [usuario]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }
    
    const user = result.rows[0];
    // Para pruebas: compara directamente (en producción usa bcrypt)
    if (contrasena !== user.contrasena) {
      return res.status(401).json({ error: 'Credenciales Inválidas' });
    }
    
    res.json({
      token: 'fake-token-para-pruebas',
      user: {
        id: user.id,
        nombre: user.nombre,
        usuario: user.usuario,
        rol: user.rol
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error en el servidor' });
  }
});

// ENDPOINT: Obtener todos los terrenos
app.get('/api/terrenos', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM terrenos ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al obtener terrenos' });
  }
});

// ENDPOINT: Crear terreno
app.post('/api/terrenos', async (req, res) => {
  try {
    const {
      zona, bloque, lote, propietario, area, tomo, asiento,
      coordX, coordY, colindancias, uso, fotos = []
    } = req.body;
    
    //Validaciones basicas 
    if(!zona || !bloque ||!lote ||!propietario || !area||!coordX ||!coordY) { 
        return res.status(400).json ({error: 'Faltan campos obligatorio'}); 

    }


    if (!Array.isArray(fotos)) { 
        return res.status(400).json({error: 'Fotos debe ser una lista de URLs'}); 

    }
    const result = await pool.query(
      `INSERT INTO terrenos 
       (zona, bloque, lote, propietario, area, tomo, asiento, 
        coord_x, coord_y, colindancias, uso, fotos)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [zona, bloque, lote, propietario, area, tomo, asiento,
       coord_x, coord_y, colindancias, uso, JSON.stringify(fotos)]
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error al crear terreno' });
  }
});

//Inspecciones 
const inspeccionRoutes = require('./routes/inspeccionRoutes'); 
app.use('/api/inspecciones',  inspeccionRoutes); 

// Iniciar servidor
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
