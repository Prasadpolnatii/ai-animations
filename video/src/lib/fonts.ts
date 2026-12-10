// Same three families as before (Playfair Display, Inter, Frank Ruhl Libre), bundled from npm (@fontsource) so
// renders never depend on reaching Google Fonts at render time.
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/900.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/900.css';
import '@fontsource/frank-ruhl-libre/hebrew-900.css';

export const serif = "'Playfair Display', Georgia, serif";
export const sans = "'Inter', Arial, sans-serif";

/** Classic Hebrew serif for words like בית לחם (render inside an RTL-isolated span, see HebrewWord). */
export const hebrew = "'Frank Ruhl Libre', serif";
