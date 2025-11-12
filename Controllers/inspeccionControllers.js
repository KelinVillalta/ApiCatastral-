// Controllers/inspeccionControllers.js

//Este archivo contiene las funciones que controlan las operaciones relacionadas con inspecicones. 
//se conecta con la base de datos y define como se obtiene, crean y filtran las inspecciones 
const db = require('../config/database');
//importa la conexion a la base de datos configurada en otro archivo. 

//Obtener todas las inpecciones 
const getInspecciones = async (req, res) => {
  try {
    //selecciona todas las inspecciones y ademas trae datos del terreno asociado 
    const result = await db.query(
      `SELECT i.*, t.zona, t.bloque, t.lote
       FROM inspecciones i
       JOIN terrenos t ON i.terreno_id = t.id
       ORDER BY i.fecha_inspeccion DESC`
    );

    //Devuelve el resultado en formato JSON 
    res.json(result.rows);
  } catch (error) {
    //si ocurre un error, se muestra en consola y se responde con un mensaje de error
    console.error('Error:', error);

    res.status(500).json({ error: 'Error al obtener inspecciones' });
  }
};

//Crear una nueva inspeccioon
const createInspeccion = async (req, res) => {
  try {
    //Extrae los datos enviados por el cliente en el cuerpo de la peticion
    const {
      terrenoId,
      tipoInspeccion,
      observaciones,
      propietarioVerificado,
      usoVerificado,
      colindanciasVerificadas,
      verticesActualizados,
      fotosNorte,
      fotosSur,
      fotosEste,
      fotosOeste,
      firmaBase64,
      estado
    } = req.body;

    // Comprueba que al menos se haya enviado el terreno y el tipo de inspeccion. 
    if (!terrenoId || !tipoInspeccion) {
      return res.status(400).json({ error: 'Faltan campos requeridos' });
    }

    //Inserts una nueva inspeccion en la base de datos 
    //Se guardan todos los campos, incluyendo fotos(convertidas a JSON), firma y estado. 
    //sincronizado se guarda como true y fecha_sincronizacion se guarda con la fecha actual
    const result = await db.query(
      `INSERT INTO inspecciones
       (terreno_id, tipo_inspeccion, inspector, observaciones,
        propietario_verificado, uso_verificado, colindancias_verificadas,
        vertices_actualizados, fotos_norte, fotos_sur, fotos_este, fotos_oeste,
        firma_base64, estado, sincronizado, fecha_sincronizacion)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, true, NOW())
       RETURNING *`,
      [
        terrenoId,
        tipoInspeccion,
        req.user ? req.user.nombre : null, //si hay usuario autenticado , guarda su nombre como inspector
        observaciones || null,
        propietarioVerificado || false,
        usoVerificado || false,
        colindanciasVerificadas || false,
        verticesActualizados || false,
        fotosNorte ? JSON.stringify(fotosNorte) : null,
        fotosSur ? JSON.stringify(fotosSur) : null,
        fotosEste ? JSON.stringify(fotosEste) : null,
        fotosOeste ? JSON.stringify(fotosOeste) : null,
        firmaBase64 || null,
        estado || 'PENDIENTE' //Si no se envia estado, se guarda como pendiente
      ]
    );

    //Devuelve la inspeccion recien creada al cliente
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al crear inspección' });
  }
};

//obtener inspecicones por terreno especifico
const getInspeccionesByTerreno = async (req, res) => {
  try {
    const { terrenoId } = req.params; //obtiene el ID del terreno desde la URL  
    const result = await db.query(
      'SELECT * FROM inspecciones WHERE terreno_id = $1 ORDER BY fecha_inspeccion DESC',
      [terrenoId]
    );

    //Devuelve todas las inspecciones relacionadas con ese terreno
    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener inspecciones del terreno' });
  }
};

//Obtener todas las incidencias 
const getIncidencias = async (req, res) => {
  try {
    //Selecciona todas las inspecciones cuyo estado sea INCIDENCIA 
    const result = await db.query(
      'SELECT * FROM inspecciones WHERE estado = $1 ORDER BY fecha_inspeccion DESC',
      ['INCIDENCIA']
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Error al obtener incidencias' });
  }
};

//Exporta las funciones para que puedan ser usadas en las rutas de la aplicacion 
module.exports = {
  getInspecciones,
  createInspeccion,
  getInspeccionesByTerreno,
  getIncidencias
};