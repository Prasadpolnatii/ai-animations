import type { LonLat } from "../lib/geo";

/**
 * Roman Empire c. AD 30, hand-traced and deliberately coarse (shown on screen
 * as "approx."). Includes the Mediterranean ("Mare Nostrum") inside the shape.
 * Client kingdoms (Mauretania, Thrace, Nabataea...) are left out.
 */
export const ROMAN_EMPIRE_AD30: LonLat[] = [
  [-9.3, 43.2], [-7.5, 43.7], [-1.8, 43.4], [-1.3, 46.0], [-2.5, 47.3], [-4.7, 48.4],
  [-1.6, 49.6], [1.6, 50.9], [4.2, 51.9], [6.1, 51.8], [6.9, 50.9], [8.3, 49.6],
  [8.2, 48.9], [7.6, 47.6], [9.5, 47.6], [12.0, 48.3], [13.4, 48.6], [16.4, 48.2],
  [17.2, 47.9], [18.9, 47.8], [19.0, 46.0], [19.3, 44.9], [21.5, 44.7], [22.6, 44.6],
  [25.0, 43.7], [27.0, 44.0], [28.6, 44.2], [28.2, 43.0], [26.0, 42.3], [24.0, 41.6],
  [26.0, 40.9], [28.9, 41.0], [31.0, 41.2], [34.0, 42.0], [36.5, 41.3], [39.0, 40.8],
  [39.5, 39.5], [38.8, 38.0], [38.4, 37.0], [38.6, 36.2], [38.0, 35.0], [37.3, 34.0],
  [36.6, 33.0], [36.2, 32.3], [35.6, 31.3], [35.0, 30.5], [34.3, 31.2], [32.6, 30.9],
  [32.5, 29.9], [32.6, 28.0], [32.9, 26.0], [32.9, 24.1], [32.2, 24.1], [31.2, 26.5],
  [30.3, 28.5], [29.0, 30.5], [25.0, 31.4], [22.5, 32.5], [20.0, 31.3], [19.0, 30.4],
  [15.5, 31.2], [13.0, 32.6], [11.5, 33.0], [10.1, 33.6], [9.0, 34.5], [8.4, 35.6],
  [7.8, 36.6], [5.5, 36.5], [3.0, 36.3], [-1.0, 36.8], [-5.6, 36.0],
  [-6.4, 36.8], [-8.9, 37.0], [-8.8, 39.0], [-9.4, 40.5], [-8.7, 42.0], [-9.3, 43.2],
];

/** Cities of the empire (for the "Rome crucified thousands" beat). */
export const ROMAN_CITIES: LonLat[] = [
  [12.5, 41.9], [14.25, 40.85], [9.19, 45.46], [11.34, 44.49], [15.55, 38.19], [13.36, 38.11],
  [9.11, 39.22], [10.33, 36.85], [5.37, 43.3], [4.83, 45.76], [2.35, 48.86], [4.36, 43.84],
  [-0.58, 44.84], [-6.0, 37.39], [-4.42, 36.72], [-3.7, 40.42], [2.17, 41.39], [-0.38, 39.47],
  [-8.61, 41.15], [6.96, 50.94], [8.27, 49.99], [16.37, 48.21], [19.04, 47.5], [20.46, 44.82],
  [22.94, 40.64], [23.73, 37.98], [22.93, 37.94], [27.14, 38.42], [28.98, 41.01], [27.34, 37.94],
  [30.71, 36.89], [32.86, 39.93], [35.33, 37.0], [36.16, 36.2], [36.29, 33.51], [35.5, 33.89],
  [34.89, 32.5], [35.23, 31.78], [29.92, 31.2], [31.24, 30.04], [32.9, 24.09], [20.07, 32.12],
  [13.18, 32.89], [10.18, 36.8], [9.53, 36.4], [26.7, 35.3], [24.8, 35.3], [33.36, 35.17],
];

export const TACITUS = {
  ref: "TACITUS · ANNALES XV.44",
  written: "written c. AD 116",
  latin:
    "…auctor nominis eius Christus Tiberio imperitante per procuratorem Pontium Pilatum supplicio adfectus erat; repressaque in praesens exitiabilis superstitio rursum erumpebat, non modo per Iudaeam, originem eius mali…",
  // Church & Brodribb translation (1876, public domain), lightly trimmed.
  english: [
    { t: "“" },
    { t: "Christus", hl: "christus" },
    { t: ", from whom the name had its origin, suffered the extreme penalty during the reign of Tiberius at the hands of one of our procurators, " },
    { t: "Pontius Pilatus", hl: "pilate" },
    { t: ", and a most mischievous superstition, thus checked for the moment, again broke out not only in Judaea, the first source of the evil…”" },
  ],
};
