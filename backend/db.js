import neo4j from "neo4j-driver";

const { NEO4J_URI, NEO4J_USERNAME, NEO4J_PASSWORD, NEO4J_DATABASE } =
  process.env;

const driver = neo4j.driver(
  NEO4J_URI,
  neo4j.auth.basic(NEO4J_USERNAME, NEO4J_PASSWORD),
  { disableLosslessIntegers: true }, // supaya angka dari Neo4j jadi angka JavaScript biasa
);

// Jalankan satu query, kembalikan hasilnya sebagai array objek
export async function run(cypher, params = {}) {
  const { records } = await driver.executeQuery(cypher, params, {
    database: NEO4J_DATABASE,
  });
  return records.map((r) => r.toObject());
}
