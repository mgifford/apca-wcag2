import { test } from 'node:test';
import assert from 'node:assert/strict';

import { completeRowCount, gridColumnCount } from '../lib/grid-layout.mjs';

test('uses responsive column counts for the results grid', () => {
    assert.equal(gridColumnCount(1600), 5);
    assert.equal(gridColumnCount(1200), 4);
    assert.equal(gridColumnCount(900), 3);
    assert.equal(gridColumnCount(600), 2);
    assert.equal(gridColumnCount(400), 1);
});

test('rounds generated results down to a complete row', () => {
    assert.equal(completeRowCount(25, 5), 25);
    assert.equal(completeRowCount(25, 4), 24);
    assert.equal(completeRowCount(25, 3), 24);
    assert.equal(completeRowCount(25, 1), 25);
});
