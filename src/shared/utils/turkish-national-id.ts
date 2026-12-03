/** Normalize a Turkish national ID to 11 digits, or null when the shape is wrong. */
export function normalizeTurkishNationalId(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (!/^[1-9]\d{10}$/.test(digits)) {
    return null;
  }
  return digits;
}

/** Official T.C. kimlik checksum. Does not check whether the number is issued. */
export function isValidTurkishNationalId(value: string): boolean {
  const digits = normalizeTurkishNationalId(value);
  if (!digits) {
    return false;
  }

  const numbers = digits.split("").map((digit) => Number(digit));
  const oddSum = numbers[0] + numbers[2] + numbers[4] + numbers[6] + numbers[8];
  const evenSum = numbers[1] + numbers[3] + numbers[5] + numbers[7];
  const tenth = (((oddSum * 7 - evenSum) % 10) + 10) % 10;
  if (tenth !== numbers[9]) {
    return false;
  }

  const eleventh = numbers.slice(0, 10).reduce((sum, digit) => sum + digit, 0) % 10;
  return eleventh === numbers[10];
}
