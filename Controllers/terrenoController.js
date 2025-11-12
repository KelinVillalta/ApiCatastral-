// Controllers/terrenoController.js
const db = require('../config/database');

/**
 * Convierte un array de vértices a un GeoJSON Polygon válido.
 * Acepta:
 * - array de pares [lng, lat]
 * - array de objetos { lng, lat } o { lon, lat } o { longitude, latitude }
 */
function verticesToGeoJSONPolygon(vertices) {
  if (!Array.isArray(vertices) || vertices.length < 3) return null;

  const coords = vertices.map(v => {
    if (Array.isArray(v) && v.length >= 2) return [Number(v[0]), Number(v[1])];
    if (v && (v.lng !== undefined || v.lon !== undefined)) return [Number(v.lng ?? v.lon), Number(v.lat)];
    if (v && v.longitude !== undefined) return [Number(v.longitude), Number(v.latitude)];
    return null;
  });

  if (coords.some(c => !c || Number.isNaN(c[0]) || Number.isNaN(c[1]))) return null;

  // Asegurar anillo cerrado (primer punto == último)
  const first = coords[0];
  const last = coords[coords.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) coords.push(first);

  return {
    type: 'Polygon',
    coordinates: [coords]
  };
}

const getTerrenos = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, zona, bloque, lote, propietario, area, tomo, asiento,
              colindancias, uso, fotos, vertices,
              ST_AsGeoJSON(geom_utm) as geom_utm_geojson,
              ST_AsGeoJSON(geom_wgs84) as geom_wgs84_geojson,
              created_at
       FROM terrenos
       ORDER BY created_at DESC`
    );

    const terrenos = result.rows.map(row => ({
      ...row,
      fotos: row.fotos ? JSON.parse(row.fotos) : null,
      vertices: row.vertices ? JSON.parse(row.vertices) : null,
      geom_utm: row.geom_utm_geojson ? JSON.parse(row.geom_utm_geojson) : null,
      geom_wgs84: row.geom_wgs84_geojson ? JSON.parse(row.geom_wgs84_geojson) : null
    }));

    res.json(terrenos);
  } catch (error) {
    console.error('Error en getTerrenos:', error);
    res.status(500).json({ error: 'Error al obtener terrenos' });
  }
};

const createTerreno = async (req, res) => {
  const client = await db.pool.connect();
  try {
    const {
      zona, bloque, lote, propietario, area, tomo, asiento,
      colindancias, uso, fotos = [], vertices = null, geom_wgs84 = null
    } = req.body;

    // Validaciones básicas
    if (!vertices && !geom_wgs84) {
      return res.status(400).json({ error: 'Se requieren vertices o geom_wgs84 (GeoJSON) para crear el polígono' });
    }

    // Normalizar fotos y vertices a JSON string
    const fotosJson = JSON.stringify(fotos);
    const verticesJson = vertices ? JSON.stringify(vertices) : null;

    // Obtener geojson final (si viene geom_wgs84 se usa, sino se genera desde vertices)
    let geojson = geom_wgs84 || null;
    if (!geojson && vertices) {
      const polygon = verticesToGeoJSONPolygon(vertices);
      if (!polygon) return res.status(400).json({ error: 'Formato inválido de vertices' });
      geojson = polygon;
    }

    await client.query('BEGIN');

    // Insertar registro base sin la geometría (la actualizaremos después)
    const insertQuery = `
      INSERT INTO terrenos
      (zona, bloque, lote, propietario, area, tomo, asiento,
       colindancias, uso, fotos, vertices, created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, NOW())
      RETURNING id
    `;
    const insertResult = await client.query(insertQuery, [
      zona || null,
      bloque || null,
      lote || null,
      propietario || null,
      area !== undefined ? area : null,
      tomo || null,
      asiento || null,
      colindancias || null,
      uso || null,
      fotosJson,
      verticesJson
    ]);

    const terrenoId = insertResult.rows[0].id;

    // Actualizar geometrías con PostGIS:
    // - geom_wgs84: SRID 4326 (GeoJSON assumes lon/lat)
    // - geom_utm: transformar a SRID de UTM o a 3857 si no defines SRID específico
    // Cambia 3857 por el SRID UTM que uses en tu región si lo necesitas.
    const geomUpdateQuery = `
      UPDATE terrenos
      SET geom_wgs84 = ST_SetSRID(ST_GeomFromGeoJSON($1), 4326),
          geom_utm = ST_Transform(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326), 3857)
      WHERE id = $2
      RETURNING id,
                zona, bloque, lote, propietario, area, tomo, asiento,
                colindancias, uso, fotos, vertices,
                ST_AsGeoJSON(geom_utm) as geom_utm_geojson,
                ST_AsGeoJSON(geom_wgs84) as geom_wgs84_geojson,
                created_at
    `;

    const updateResult = await client.query(geomUpdateQuery, [
      JSON.stringify(geojson),
      terrenoId
    ]);

    await client.query('COMMIT');

    const terreno = updateResult.rows[0];
    res.status(201).json({
      ...terreno,
      fotos: terreno.fotos ? JSON.parse(terreno.fotos) : null,
      vertices: terreno.vertices ? JSON.parse(terreno.vertices) : null,
      geom_utm: terreno.geom_utm_geojson ? JSON.parse(terreno.geom_utm_geojson) : null,
      geom_wgs84: terreno.geom_wgs84_geojson ? JSON.parse(terreno.geom_wgs84_geojson) : null
    });
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Error en createTerreno:', error);
    res.status(500).json({ error: 'Error al crear terreno' });
  } finally {
    client.release();
  }
};

module.exports = { getTerrenos, createTerreno };