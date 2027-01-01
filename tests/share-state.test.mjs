import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readExplorerState, writeExplorerState } from '../lib/share-state.mjs';

test('reads filters, thresholds, and both locked colors from a share URL', () => {
    const params = new URLSearchParams('filter=both_pass&range=green&wcag=7.0&apca=75&lockFg=1&fg=%23aabbcc&lockBg=1&bg=%23123456&vision=deuteranopia&simFail=1');

    assert.deepEqual(readExplorerState(params), {
        disagreementFilter: 'both_pass',
        colorRangeFilter: 'green',
        wcagThreshold: '7.0',
        apcaThreshold: '75',
        lockForeground: true,
        foregroundColor: '#aabbcc',
        lockBackground: true,
        backgroundColor: '#123456',
        pairForeground: '',
        pairBackground: '',
        darkPairForeground: '',
        darkPairBackground: '',
        sampleSeed: null,
        visionSimulation: 'deuteranopia',
        filterSimulatedLoss: true,
        theme: 'system',
    });
});

test('uses defaults for invalid values and ignores a lock with an invalid color', () => {
    const params = new URLSearchParams('filter=unknown&range=unknown&wcag=99&apca=15&lockFg=1&fg=red&lockBg=1&bg=%23abc&vision=unknown&simFail=1');

    assert.deepEqual(readExplorerState(params), {
        disagreementFilter: 'all',
        colorRangeFilter: 'any',
        wcagThreshold: '4.5',
        apcaThreshold: '60',
        lockForeground: false,
        foregroundColor: '#000000',
        lockBackground: true,
        backgroundColor: '#aabbcc',
        pairForeground: '',
        pairBackground: '',
        darkPairForeground: '',
        darkPairBackground: '',
        sampleSeed: null,
        visionSimulation: 'none',
        filterSimulatedLoss: false,
        theme: 'system',
    });
});

test('writes current settings while preserving unrelated query values and the hash', () => {
    const url = writeExplorerState('https://example.test/explorer?campaign=spring&fg=%23eeeeee#results', {
        disagreementFilter: 'all_disagreements',
        colorRangeFilter: 'purple',
        wcagThreshold: '3.0',
        apcaThreshold: '90',
        lockForeground: false,
        foregroundColor: '#112233',
        lockBackground: true,
        backgroundColor: '#445566',
        visionSimulation: 'tritanopia',
        filterSimulatedLoss: true,
        darkPairForeground: 'oklch(90% 0.08 90)',
        darkPairBackground: '#171b24',
        theme: 'dark',
    });

    assert.equal(url.origin, 'https://example.test');
    assert.equal(url.pathname, '/explorer');
    assert.equal(url.hash, '#results');
    assert.equal(url.searchParams.get('campaign'), 'spring');
    assert.equal(url.searchParams.get('filter'), 'all_disagreements');
    assert.equal(url.searchParams.get('range'), 'purple');
    assert.equal(url.searchParams.get('wcag'), '3.0');
    assert.equal(url.searchParams.get('apca'), '90');
    assert.equal(url.searchParams.get('lockFg'), '0');
    assert.equal(url.searchParams.has('fg'), false);
    assert.equal(url.searchParams.get('lockBg'), '1');
    assert.equal(url.searchParams.get('bg'), '#445566');
    assert.equal(url.searchParams.get('vision'), 'tritanopia');
    assert.equal(url.searchParams.get('simFail'), '1');
    assert.equal(url.searchParams.get('darkFg'), 'oklch(90% 0.08 90)');
    assert.equal(url.searchParams.get('darkBg'), '#171b24');
    assert.equal(url.searchParams.get('theme'), 'dark');
});

test('round-trips one locked color and all selected filters', () => {
    const initial = {
        disagreementFilter: 'wcag_pass_apca_fail',
        colorRangeFilter: 'cyan',
        wcagThreshold: '4.5',
        apcaThreshold: '45',
        lockForeground: true,
        foregroundColor: '#abcdef',
        lockBackground: false,
        backgroundColor: '#ffffff',
        pairForeground: '',
        pairBackground: '',
        sampleSeed: null,
        visionSimulation: 'protanopia',
        filterSimulatedLoss: true,
        darkPairForeground: '',
        darkPairBackground: '',
        theme: 'system',
    };

    const url = writeExplorerState('https://example.test/', initial);
    assert.deepEqual(readExplorerState(url.searchParams), initial);
});
