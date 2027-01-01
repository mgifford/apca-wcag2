import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createSeededColorGenerator } from '../lib/sample-seed.mjs';

test('the same seed produces the same sequence of valid opaque colors', () => {
    const first = createSeededColorGenerator('2343945539');
    const second = createSeededColorGenerator('2343945539');
    const firstSequence = Array.from({ length: 25 }, () => first());
    const secondSequence = Array.from({ length: 25 }, () => second());

    assert.deepEqual(firstSequence, secondSequence);
    assert.ok(firstSequence.every(color => /^#[\da-f]{6}$/i.test(color)));
});

test('different seeds produce different sample sequences', () => {
    const first = createSeededColorGenerator('2343945539');
    const second = createSeededColorGenerator('2343945540');

    assert.notDeepEqual(
        Array.from({ length: 8 }, () => first()),
        Array.from({ length: 8 }, () => second()),
    );
});
