import { dotnet } from './_framework/dotnet.js';
try {
  const runtime = await dotnet.create();
  const config = runtime.getConfig();
  const exports = await runtime.getAssemblyExports(config.mainAssemblyName);
  await import('./ui-color.js');
  const result = JSON.parse(exports.Program.CheckOriginalAtmosphere());
  const colors = window.SS14_PALETTE;
  let maxError = 0, channels = 0;
  for (const [name, hex, l = .06, c = 0] of [
    ['navy','#4f5376',.05,.0045], ['slate','#545562'], ['green','#3c854a'],
    ['red','#b62124',.06,.02], ['gold','#a88b5e']
  ]) {
    const expected = JSON.parse(exports.Program.ReadPalette(hex,l,c));
    for (const [key, rgb] of Object.entries(expected)) {
      for (const [i, value] of rgb.entries()) {
        const error = Math.abs(colors[name][key][i] - value) * 255;
        if (!(error < .5)) throw Error('Color mismatch ' + [name,key,i,error].join(' '));
        maxError = Math.max(maxError, error);
        channels++;
      }
    }
  }
  window.SS14_WASM_RESULT = {...result, channels, maxError};
  document.body.textContent = JSON.stringify(window.SS14_WASM_RESULT, null, 2);
} catch (error) {
  window.SS14_WASM_ERROR = String(error?.stack || error);
  document.body.textContent = window.SS14_WASM_ERROR;
  throw error;
}
