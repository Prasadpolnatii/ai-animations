import {loadFont as loadSerif} from '@remotion/google-fonts/PlayfairDisplay';
import {loadFont as loadSans} from '@remotion/google-fonts/Inter';
import {loadFont as loadHebrew} from '@remotion/google-fonts/FrankRuhlLibre';

export const serif = loadSerif('normal', {weights: ['700', '900'], subsets: ['latin']}).fontFamily;
export const sans = loadSans('normal', {weights: ['600', '700', '800', '900'], subsets: ['latin']}).fontFamily;

/** Classic Hebrew serif for words like בית לחם (render inside an RTL-isolated span, see HebrewWord). */
export const hebrew = loadHebrew('normal', {weights: ['900'], subsets: ['hebrew']}).fontFamily;
