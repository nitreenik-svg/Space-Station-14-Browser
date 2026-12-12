'use strict';
/* Compatibility translation of SS14 ColorExtensions/ColorPalette and Robust Color.
 * Source snapshots and original MIT notices are retained under upstream-ui/ and
 * third_party/. Keep each gamut clip between lightness and chroma operations. */
(function(root){
 const clamp=x=>Math.max(0,Math.min(1,x));
 const fromHex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
 const linear=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
 const srgb=x=>x<=.0031308?12.92*x:1.055*Math.pow(x,1/2.4)-.055;
 function toLab(rgb){const [r,g,b]=rgb.map(linear);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.7936177850*m-.0040720468*s,1.9779984951*l-2.4285922050*m+.4505937099*s,.0259040371*l+.7827717662*m-.8086757660*s];}
 function fromLab([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.2914855480*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s].map(clamp).map(srgb);}
 function nudgeLightness(rgb,d){const lab=toLab(rgb);lab[0]=clamp(lab[0]+d);return fromLab(lab);}
 function nudgeChroma(rgb,d){const [l,a,b]=toLab(rgb),c=clamp(Math.hypot(a,b)+d),h=Math.atan2(b,a);return fromLab([l,c*Math.cos(h),c*Math.sin(h)]);}
 function shift(c,L,C,k){return nudgeChroma(nudgeLightness(c,L*k),C*k);}
 function palette(hex,L=.06,C=0){const base=fromHex(hex),element=shift(base,L,C,-1),background=shift(base,L,C,-3);return {base,element,hover:shift(element,L,C,1),pressed:shift(element,L,C,-1),disabled:nudgeChroma(shift(element,L,C,-2),-C*2),background,backgroundLight:shift(background,L,C,1),backgroundDark:shift(background,L,C,-1),text:base,textDark:shift(base,L,C,-1)};}
 const css=c=>'rgb('+c.map(x=>(clamp(x)*255).toFixed(5)).join(' ')+')';
 const api={fromHex,toLab,fromLab,nudgeLightness,nudgeChroma,palette,css,navy:palette('#4f5376',.05,.0045),slate:palette('#545562'),green:palette('#3c854a'),red:palette('#b62124',.06,.02),gold:palette('#a88b5e')};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SS14_PALETTE=api;
})(typeof window!=='undefined'?window:globalThis);
