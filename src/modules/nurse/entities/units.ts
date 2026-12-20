/**
 * Unit switches on the vitals form. The record always holds one unit (°F, kg, cm); these only convert what the nurse types,
 * so a scale that shows pounds or a patient who knows their height in feet needs no sum on paper.
 */

const POUNDS_PER_KILO = 2.20462262185;
const CM_PER_INCH = 2.54;

/** A number as text with at most `decimals` decimals and no trailing zeros ("68", "68.5"). */
export const roundTo = (value: number, decimals: number): string => String(Number(value.toFixed(decimals)));

export const kilosToPounds = (kilos: number) => kilos * POUNDS_PER_KILO;
export const poundsToKilos = (pounds: number) => pounds / POUNDS_PER_KILO;
export const fahrenheitToCelsius = (fahrenheit: number) => ((fahrenheit - 32) * 5) / 9;
export const celsiusToFahrenheit = (celsius: number) => (celsius * 9) / 5 + 32;
export const feetInchesToCm = (feet: number, inches: number) => (feet * 12 + inches) * CM_PER_INCH;
export const cmToFeetInches = (cm: number): { feet: number; inches: number } => {
  const totalInches = Math.round(cm / CM_PER_INCH);
  return { feet: Math.floor(totalInches / 12), inches: totalInches % 12 };
};
