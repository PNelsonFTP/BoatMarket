// Prose is weaker evidence than a structured motor specification. Reject options,
// accessory ratings and alternate motors before interpreting an explicit hp value.
const notInstalled =
  /\b(?:max(?:imum)?|rated for|up to|capacity|kicker|trolling|auxiliary|optional?|upgrade|available with|choice of|or|compatible|without|removed|no motor|no engine|twin|each)\b|\b\d{2,3}\s*[-–/]\s*\d{2,3}/i;
export function ambiguousPower(text: string) {
  return notInstalled.test(text);
}
export function prosePower(description: string) {
  const candidates = new Set<number>();
  for (const line of description
    .slice(0, 4000)
    .split(/(?:[.!?;]\s+|[\r\n]+)/)) {
    if (ambiguousPower(line)) continue;
    if (
      !/\b(?:powered by|equipped with|engine|motor|outboard|Ilmor|Indmar|Monsoon|Mercury|Yamaha|Honda|Suzuki|PCM|Evinrude|Johnson|Mercruiser)\b/i.test(
        line,
      )
    )
      continue;
    for (const m of line.matchAll(
      /(?<![.\d])(\d{2,3})[ -]*(?:hp|horsepower)\b/gi,
    )) {
      candidates.add(Number(m[1]));
    }
  }
  return candidates.size === 1 ? [...candidates][0] : null;
}
