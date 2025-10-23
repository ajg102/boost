const {
  makeGenerateZodSchemas,
  defaultGetZodIdentifierMetadata,
  defaultGetZodSchemaMetadata,
  defaultZodTypeMap,
} = require("kanel-zod");
const { knexTypeFilter } = require("kanel-knex");

const { generateIndexFile, defaultGetMetadata } = require("kanel");

// Custom getMetadata that uses default behavior but flattens the path
const customGetMetadata = (details, generateFor, instantiatedConfig) => {
  const defaultResult = defaultGetMetadata(details, generateFor, instantiatedConfig);

  return {
    ...defaultResult,
    path: `${instantiatedConfig.outputPath}/${defaultResult.name}`,
  };
};

const generateZodSchemas = makeGenerateZodSchemas({
  getZodSchemaMetadata: defaultGetZodSchemaMetadata,
  getZodIdentifierMetadata: defaultGetZodIdentifierMetadata,
  zodTypeMap: {
    ...defaultZodTypeMap,
    "pg_catalog.tsvector": "z.set(z.string())",
    "pg_catalog.bytea": {
      name: "z.custom<Bytea>(v => v)",
      typeImports: [{ name: "Bytea", path: "postgres-bytea", isAbsolute: true, isDefault: false }],
    },
    "public.citext": "z.string()",
  },
  castToSchema: true,
});

/** @type {import('kanel').Config} */
module.exports = {
  connection: {
    host: "127.0.0.1",
    user: "app",
    password: "app",
    database: "boost",
    port: 5432,
  },
  resolveViews: true,
  schemas: ["dev", "public"],
  preDeleteOutputFolder: true,
  outputPath: "../types/src/generated",
  preRenderHooks: [generateZodSchemas, generateIndexFile],
  typeFilter: knexTypeFilter,
  includeSchemaPrefix: false,
  getMetadata: customGetMetadata,
  enumStyle: "type",
  customTypeMap: {
    "pg_catalog.tsvector": "string",
    "pg_catalog.bpchar": "string",
    "public.citext": "string",
    "pg_catalog.bytea": {
      name: "bytea",
      typeImports: [{ name: "bytea", path: "postgres-bytea", isAbsolute: true, isDefault: true }],
    },
  },
};
