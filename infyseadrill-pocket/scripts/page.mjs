// The one page both the preview and the renderer load.
const fonts = [['Space Grotesk', 'space-grotesk', [500, 600, 700]], ['Inter', 'inter', [500, 600]], ['JetBrains Mono', 'jetbrains-mono', [600]]]
export const page = `<!doctype html><meta charset=utf8><style>body{margin:0}${fonts.flatMap(([n, f, w]) => w.map((k) => `@font-face{font-family:"${n}";font-weight:${k};src:url(/fonts/${f}/files/${f}-latin-${k}-normal.woff2)}`)).join('')}</style><body><script type=module src=/main.js></script>`
