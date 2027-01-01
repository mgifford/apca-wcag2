import { normalizeHex } from './contrast-utils.mjs';

const VALID_FILTERS = ['all', 'wcag_pass_apca_fail', 'apca_pass_wcag_fail', 'both_pass', 'all_disagreements'];
const VALID_RANGES = ['any', 'red', 'green', 'blue', 'yellow', 'orange', 'purple', 'cyan', 'gray'];
const VALID_WCAG_THRESHOLDS = ['3.0', '4.5', '7.0'];
const VALID_APCA_THRESHOLDS = ['45', '60', '75', '90'];
const SHARE_KEYS = ['filter', 'range', 'wcag', 'apca', 'lockFg', 'fg', 'lockBg', 'bg'];

function choice(value, allowed, fallback) {
    return allowed.includes(value) ? value : fallback;
}

function validColor(value) {
    const normalized = normalizeHex(value);
    return /^#[\da-f]{6}$/i.test(normalized || '') ? normalized.toLowerCase() : null;
}

export function readExplorerState(searchParams) {
    const foregroundColor = validColor(searchParams.get('fg'));
    const backgroundColor = validColor(searchParams.get('bg'));

    return {
        disagreementFilter: choice(searchParams.get('filter'), VALID_FILTERS, 'all'),
        colorRangeFilter: choice(searchParams.get('range'), VALID_RANGES, 'any'),
        wcagThreshold: choice(searchParams.get('wcag'), VALID_WCAG_THRESHOLDS, '4.5'),
        apcaThreshold: choice(searchParams.get('apca'), VALID_APCA_THRESHOLDS, '60'),
        lockForeground: searchParams.get('lockFg') === '1' && Boolean(foregroundColor),
        foregroundColor: foregroundColor || '#000000',
        lockBackground: searchParams.get('lockBg') === '1' && Boolean(backgroundColor),
        backgroundColor: backgroundColor || '#ffffff',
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

    if (state.lockForeground) url.searchParams.set('fg', validColor(state.foregroundColor) || '#000000');
    if (state.lockBackground) url.searchParams.set('bg', validColor(state.backgroundColor) || '#ffffff');

    return url;
}
