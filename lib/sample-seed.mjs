/** Create a deterministic source of opaque six-digit sRGB colors from a seed. */
export function createSeededColorGenerator(seedValue) {
    let state = Number(seedValue) >>> 0;
    return () => {
        state += 0x6D2B79F5;
        let value = state;
        value = Math.imul(value ^ value >>> 15, value | 1);
        value ^= value + Math.imul(value ^ value >>> 7, value | 61);
        value = (value ^ value >>> 14) >>> 0;
        return `#${value.toString(16).padStart(8, '0').slice(-6)}`;
    };
}
