import {loadFont as loadSerif} from '@remotion/google-fonts/PlayfairDisplay';
import {loadFont as loadSans} from '@remotion/google-fonts/Inter';

export const serif = loadSerif('normal', {weights: ['700', '900'], subsets: ['latin']}).fontFamily;
export const sans = loadSans('normal', {weights: ['600', '700', '800', '900'], subsets: ['latin']}).fontFamily;
