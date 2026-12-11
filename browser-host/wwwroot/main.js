import { dotnet } from './_framework/dotnet.js';
try {
  const runtime = await dotnet.create();
  const config = runtime.getConfig();
  const exports = await runtime.getAssemblyExports(config.mainAssemblyName);
  window.SS14_WASM_RESULT = JSON.parse(exports.Program.CheckOriginalAtmosphere());
  document.body.textContent = JSON.stringify(window.SS14_WASM_RESULT, null, 2);
} catch (error) {
  window.SS14_WASM_ERROR = String(error?.stack || error);
  document.body.textContent = window.SS14_WASM_ERROR;
  throw error;
}
