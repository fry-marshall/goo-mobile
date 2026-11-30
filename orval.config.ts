import { defineConfig } from 'orval';

// goo-api writes its OpenAPI document to openapi.json; OPENAPI_INPUT points elsewhere (a file or a URL).
const input = process.env.OPENAPI_INPUT ?? '../goo-api/openapi.json';

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Every route exists twice (with and without /v1); the app calls the unversioned one.
// Admin routes belong to goo-admin. The Jeko webhook and return URL are called by Jeko,
// and the messaging routes are no longer used by the app (D-032).
const EXCLUDED_PATHS = new Set([
  '/payments/webhooks/jeko',
  '/payments/return',
  '/rentals/sendmessage',
  '/rentals/conversation/report',
]);

function isAppPath(path: string): boolean {
  return !path.startsWith('/v1/') && !path.startsWith('/admin/') && !EXCLUDED_PATHS.has(path);
}

// "VehiclesController_findAvailable[0]" -> "vehiclesFindAvailable": unique across controllers.
function operationName(operationId: string): string {
  const match = /^(\w+?)Controller_(\w+?)(\[\d+\])?(_v1)?$/.exec(operationId);
  if (!match) return operationId;
  const [, controller = '', method = ''] = match;
  return (
    controller.charAt(0).toLowerCase() +
    controller.slice(1) +
    method.charAt(0).toUpperCase() +
    method.slice(1)
  );
}

// Responses are wrapped in {is_error, data, statusCode}; src/api/fetcher.ts unwraps `data`,
// so the generated types describe `data` only.
function unwrapEnvelope(response: unknown): void {
  if (!isObject(response) || !isObject(response.content)) return;
  for (const media of Object.values(response.content)) {
    if (!isObject(media) || !isObject(media.schema)) continue;
    const properties = media.schema.properties;
    if (isObject(properties) && 'data' in properties && 'is_error' in properties) {
      media.schema = properties.data;
    }
  }
}

function collectRefs(value: unknown, refs: Set<string>): void {
  if (Array.isArray(value)) {
    value.forEach((item) => collectRefs(item, refs));
  } else if (isObject(value)) {
    if (typeof value.$ref === 'string') refs.add(value.$ref.split('/').pop() ?? '');
    Object.values(value).forEach((item) => collectRefs(item, refs));
  }
}

// Keeps only the schemas the app's routes reach, so admin-only models are not generated.
function reachableSchemas(paths: JsonObject, schemas: JsonObject): JsonObject {
  const reached = new Set<string>();
  const pending = new Set<string>();
  collectRefs(paths, pending);
  while (pending.size > 0) {
    const [name = ''] = pending;
    pending.delete(name);
    if (reached.has(name) || !(name in schemas)) continue;
    reached.add(name);
    const found = new Set<string>();
    collectRefs(schemas[name], found);
    found.forEach((ref) => pending.add(ref));
  }
  return Object.fromEntries(Object.entries(schemas).filter(([name]) => reached.has(name)));
}

function transformer(spec: JsonObject): JsonObject {
  const paths = isObject(spec.paths) ? spec.paths : {};
  const kept: JsonObject = {};
  for (const [path, item] of Object.entries(paths)) {
    if (!isAppPath(path) || !isObject(item)) continue;
    for (const operation of Object.values(item)) {
      if (!isObject(operation)) continue;
      if (typeof operation.operationId === 'string') {
        operation.operationId = operationName(operation.operationId);
      }
      if (isObject(operation.responses)) {
        Object.values(operation.responses).forEach(unwrapEnvelope);
      }
    }
    kept[path] = item;
  }
  const components = isObject(spec.components) ? spec.components : {};
  const schemas = isObject(components.schemas) ? components.schemas : {};
  return {
    ...spec,
    paths: kept,
    components: { ...components, schemas: reachableSchemas(kept, schemas) },
  };
}

export default defineConfig({
  goo: {
    input: {
      target: input,
      // Orval types the transformer with its own OpenAPI document type.
      override: { transformer: transformer as never },
    },
    output: {
      mode: 'tags-split',
      target: 'src/api/generated/endpoints.ts',
      schemas: 'src/api/generated/model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: { path: 'src/api/fetcher.ts', name: 'customFetch' },
        query: { version: 5 },
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
});
