import { pool, jsonResponse } from "./lib/db.mjs";

/**
 * GET /.netlify/functions/gear-asset?hash=<itemHash>
 * Devuelve los nombres de archivo de la geometría oficial de un arma/armadura de Destiny 2.
 */
export async function handler(event) {
  if (event.httpMethod !== "GET") return jsonResponse(405, { error: "Método no permitido." });
  // Tolerante con lo que se cuela al copiar la URL a mano (espacios, comillas, «`»…).
  let raw = event.queryStringParameters?.hash;
  if (!raw && event.rawUrl) {
    try { raw = new URL(event.rawUrl).searchParams.get("hash") ?? ""; } catch { raw = ""; }
  }
  const hash = String(raw ?? "").replace(/[^0-9]/g, "");
  if (!/^\d{1,10}$/.test(hash) || Number(hash) > 0xffffffff) {
    return jsonResponse(400, { error: "El identificador del objeto no es válido." });
  }
  try {
    const result = await pool.query("SELECT asset FROM gear_assets WHERE item_hash = $1", [hash]);
    if (result.rows.length === 0) return jsonResponse(404, { error: "Este objeto no tiene modelo 3D." });
    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
      body: JSON.stringify(result.rows[0].asset),
    };
  } catch (error) {
    // Si la tabla todavía no existe (Docker sin reiniciar), el visor simplemente no aparece.
    console.error("No se pudo consultar el modelo 3D:", error);
    return jsonResponse(404, { error: "Este objeto no tiene modelo 3D." });
  }
}
