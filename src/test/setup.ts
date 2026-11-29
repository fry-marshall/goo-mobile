type FetchGlobals = Record<string, unknown>;

const nodeGlobals = (globalThis as { __NODE_FETCH_GLOBALS__?: FetchGlobals })
  .__NODE_FETCH_GLOBALS__;
for (const [name, value] of Object.entries(nodeGlobals ?? {})) {
  if (value !== undefined) {
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
}
