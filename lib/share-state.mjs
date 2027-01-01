import { normalizeHex } from './contrast-utils.mjs';

const VALID_FILTERS = ['all', 'wcag_pass_apca_fail', 'apca_pass_wcag_fail', 'both_pass', 'all_disagreements'];
const VALID_RANGES = ['any', 'red', 'green', 'blue', 'yellow', 'orange', 'purple', 'cyan', 'gray'];
const VALID_WCAG_THRESHOLDS = ['3.0', '4.5', '7.0'];
const VALID_APCA_THRESHOLDS = ['45', '60', '75', '90'];
const VALID_VISION_SIMULATIONS = ['none', 'protanopia', 'deuteranopia', 'tritanopia'];
const VALID_THEMES = ['system', 'light', 'dark'];
const SHARE_KEYS = ['filter', 'range', 'wcag', 'apca', 'lockFg', 'fg', 'lockBg', 'bg', 'pairFg', 'pairBg', 'darkFg', 'darkBg', 'seed', 'vision', 'simFail', 'theme'];

function choice(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}

function validLockedColor(value) {
    const normalized = normalizeHex(value);
    return /^#[\da-f]{6}$/i.test(normalized || '') ? normalized.toLowerCase() : null;
}

// Preserve modern CSS color syntax in the share URL. The browser validates and
// converts the values before calculation; limit length and reject control chars.
function cssColorText(value) {
    const text = (value || '').trim();
    return text.length <= 128 && !/[\u0000-\u001f\u007f]/.test(text) ? text : '';
}

function validSeed(value) {
    if (!/^\d{1,10}$/.test(value || '')) return null;
    const seed = Number(value);
    return Number.isSafeInteger(seed) && seed <= 4294967295 ? String(seed) : null;
}

export function readExplorerState(searchParams) {
    const foregroundColor = validLockedColor(searchParams.get('fg'));
    const backgroundColor = validLockedColor(searchParams.get('bg'));
    const visionSimulation = choice(searchParams.get('vision'), VALID_VISION_SIMULATIONS, 'none');

    return {
        disagreementFilter: choice(searchParams.get('filter'), VALID_FILTERS, 'all'),
        colorRangeFilter: choice(searchParams.get('range'), VALID_RANGES, 'any'),
        wcagThreshold: choice(searchParams.get('wcag'), VALID_WCAG_THRESHOLDS, '4.5'),
        apcaThreshold: choice(searchParams.get('apca'), VALID_APCA_THRESHOLDS, '60'),
        lockForeground: searchParams.get('lockFg') === '1' && Boolean(foregroundColor),
        foregroundColor: foregroundColor || '#000000',
        lockBackground: searchParams.get('lockBg') === '1' && Boolean(backgroundColor),
        backgroundColor: backgroundColor || '#ffffff',
        pairForeground: cssColorText(searchParams.get('pairFg')),
        pairBackground: cssColorText(searchParams.get('pairBg')),
        darkPairForeground: cssColorText(searchParams.get('darkFg')),
        darkPairBackground: cssColorText(searchParams.get('darkBg')),
        sampleSeed: validSeed(searchParams.get('seed')),
        visionSimulation,
        filterSimulatedLoss: searchParams.get('simFail') === '1' && visionSimulation !== 'none',
        theme: choice(searchParams.get('theme'), VALID_THEMES, 'system'),
    };
}

export function writeExplorerState(urlValue, state) {
    const url = new URL(urlValue);
    SHARE_KEYS.forEach(key => url.searchParams.delete(key));

    url.searchParams.set('filter', state.disagreementFilter);
    url.searchParams.set('range', state.colorRangeFilter);
    url.searchParams.set('wcag', state.wcagThreshold);
    url.searchParams.set('apca', state.apcaThreshold);
    url.searchParams.set('lockFg', state.lockForeground ? '1' : '0');
    url.searchParams.set('lockBg', state.lockBackground ? '1' : '0');

    if (state.lockForeground) url.searchParams.set('fg', validLockedColor(state.foregroundColor) || '#000000');
    if (state.lockBackground) url.searchParams.set('bg', validLockedColor(state.backgroundColor) || '#ffffff');
    if (state.pairForeground) url.searchParams.set('pairFg', cssColorText(state.pairForeground));
    if (state.pairBackground) url.searchParams.set('pairBg', cssColorText(state.pairBackground));
    if (state.darkPairForeground) url.searchParams.set('darkFg', cssColorText(state.darkPairForeground));
    if (state.darkPairBackground) url.searchParams.set('darkBg', cssColorText(state.darkPairBackground));
    if (validSeed(state.sampleSeed) !== null) url.searchParams.set('seed', validSeed(state.sampleSeed));
    url.searchParams.set('vision', choice(state.visionSimulation, VALID_VISION_SIMULATIONS, 'none'));
    if (state.filterSimulatedLoss && state.visionSimulation !== 'none') url.searchParams.set('simFail', '1');
    url.searchParams.set('theme', choice(state.theme, VALID_THEMES, 'system'));

    return url;
}
