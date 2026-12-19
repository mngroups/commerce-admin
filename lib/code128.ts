/**
 * Code 128 (set B) as bar widths, for printing a waybill on a shipping label. Couriers scan the
 * waybill number; set B covers every printable ASCII character a waybill uses.
 *
 * Each pattern is six alternating bar/space widths in modules (eleven modules), value 0–105;
 * the stop pattern has seven (thirteen modules). Table: ISO/IEC 15417.
 */
const PATTERNS = [
  "212222",
  "222122",
  "222221",
  "121223",
  "121322",
  "131222",
  "122213",
  "122312",
  "132212",
  "221213",
  "221312",
  "231212",
  "112232",
  "122132",
  "122231",
  "113222",
  "123122",
  "123221",
  "223211",
  "221132",
  "221231",
  "213212",
  "223112",
  "312131",
  "311222",
  "321122",
  "321221",
  "312212",
  "322112",
  "322211",
  "212123",
  "212321",
  "232121",
  "111323",
  "131123",
  "131321",
  "112313",
  "132113",
  "132311",
  "211313",
  "231113",
  "231311",
  "112133",
  "112331",
  "132131",
  "113123",
  "113321",
  "133121",
  "313121",
  "211331",
  "231131",
  "213113",
  "213311",
  "213131",
  "311123",
  "311321",
  "331121",
  "312113",
  "312311",
  "332111",
  "314111",
  "221411",
  "431111",
  "111224",
  "111422",
  "121124",
  "121421",
  "141122",
  "141221",
  "112214",
  "112412",
  "122114",
  "122411",
  "142112",
  "142211",
  "241211",
  "221114",
  "413111",
  "241112",
  "134111",
  "111242",
  "121142",
  "121241",
  "114212",
  "124112",
  "124211",
  "411212",
  "421112",
  "421211",
  "212141",
  "214121",
  "412121",
  "111143",
  "111341",
  "131141",
  "114113",
  "114311",
  "411113",
  "411311",
  "113141",
  "114131",
  "311141",
  "411131",
  "211412",
  "211214",
  "211232",
];
const START_B = 104;
const STOP = "2331112";

/** The pattern of one Code 128 value (0–105). */
export const patternOf = (value: number): string => PATTERNS[value] ?? "";

/** True when every character fits Code 128 set B (ASCII 32–126). */
export const encodable = (text: string): boolean =>
  text.length > 0 && [...text].every((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 126);

/**
 * The widths of every bar and space, starting with a bar: start B, the characters, the check
 * value, then stop. Null for text set B cannot carry.
 */
export function code128Widths(text: string): number[] | null {
  if (!encodable(text)) return null;
  const values = [...text].map((c) => c.charCodeAt(0) - 32);
  const check = values.reduce((sum, v, i) => sum + v * (i + 1), START_B) % 103;
  const patterns = [START_B, ...values, check].map(patternOf).join("") + STOP;
  return [...patterns].map(Number);
}
