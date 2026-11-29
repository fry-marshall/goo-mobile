import { defineConfig } from 'orval';

// goo-api writes its OpenAPI document to openapi.json; OPENAPI_INPUT points elsewhere (a file or a URL).
const input = process.env.OPENAPI_INPUT ?? '../goo-api/openapi.json';

export default defineConfig({
  goo: {
    input: { target: input },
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
      },
    },
  },
});
