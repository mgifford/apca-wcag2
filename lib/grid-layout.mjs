export function gridColumnCount(viewportWidth) {
    if (viewportWidth >= 1360) return 5;
    if (viewportWidth >= 1080) return 4;
    if (viewportWidth >= 800) return 3;
    if (viewportWidth >= 540) return 2;
    return 1;
}

export function completeRowCount(requestedCount, columns) {
    const requested = Math.max(0, Number(requestedCount) || 0);
    const count = Math.max(1, Number(columns) || 1);
    return Math.floor(requested / count) * count;
}
