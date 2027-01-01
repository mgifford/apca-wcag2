import {
    hexToRgb,
    getLuminanceWCAG,
    getWCAG2Contrast,
    sRGBtoY,
    getAPCAContrast,
    getColorRange,
    calculateResult,
    simulateColorBlindness,
} from './lib/contrast-utils.mjs';
import { readExplorerState } from './lib/share-state.mjs';
import { createSeededColorGenerator } from './lib/sample-seed.mjs';

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM ELEMENTS ---
    const resultsContainer = document.getElementById('results-container');
    const featuredContainer = document.getElementById('featured-container');
    const settingsForm = document.getElementById('settings-form');
    const seedInput = document.getElementById('sample-seed');
    const comboCountEl = document.getElementById('combo-count');
    const generateButton = document.getElementById('generate-button');
    const statusMsg = document.getElementById('status-msg');
    
    // Inputs
    const disagreementFilter = document.getElementById('disagreement-filter');
    const colorRangeFilter = document.getElementById('color-range-filter');
    const wcagThresholdSelect = document.getElementById('wcag-threshold');
    const apcaThresholdSelect = document.getElementById('apca-threshold');
    
    // Lock Controls
    const lockFgCheckbox = document.getElementById('lock-fg');
    const fixedFgInput = document.getElementById('fixed-fg');
    const lockBgCheckbox = document.getElementById('lock-bg');
    const fixedBgInput = document.getElementById('fixed-bg');
    const pairFgInput = document.getElementById('pair-fg');
    const pairBgInput = document.getElementById('pair-bg');
    const darkFgInput = document.getElementById('dark-fg');
    const darkBgInput = document.getElementById('dark-bg');
    const themeSelect = document.getElementById('theme-select');
    const visionSimulationSelect = document.getElementById('vision-simulation');
    const filterSimulatedLossCheckbox = document.getElementById('filter-sim-loss');
    const VISION_LABELS = {
        protanopia: 'protanopia',
        deuteranopia: 'deuteranopia',
        tritanopia: 'tritanopia',
    };

    function updateSimulationFilterAvailability() {
        const available = visionSimulationSelect.value !== 'none';
        filterSimulatedLossCheckbox.disabled = !available;
        if (!available) filterSimulatedLossCheckbox.checked = false;
    }

    function getVisionSimulation(data, type, wcagThreshold, apcaThreshold) {
        if (type === 'none') return null;
        const foreground = simulateColorBlindness(data.fgHex, type);
        const background = simulateColorBlindness(data.bgHex, type);
        const result = calculateResult(foreground, background, wcagThreshold, apcaThreshold);
        const lostWcagPass = data.wcagPass && !result.wcagPass;
        const lostApcaPass = data.apcaPass && !result.apcaPass;
        return {
            type,
            label: VISION_LABELS[type],
            foreground,
            background,
            result,
            lostWcagPass,
            lostApcaPass,
            lostPass: lostWcagPass || lostApcaPass,
            lostPassLabel: [lostWcagPass && 'WCAG', lostApcaPass && 'APCA'].filter(Boolean).join(' and '),
        };
    }

    function newSampleSeed() {
        const value = new Uint32Array(1);
        if (window.crypto?.getRandomValues) window.crypto.getRandomValues(value);
        else value[0] = Math.floor(Math.random() * 4294967296);
        return String(value[0]);
    }

    function applyShareState() {
        const state = readExplorerState(new URLSearchParams(window.location.search));
        disagreementFilter.value = state.disagreementFilter;
        colorRangeFilter.value = state.colorRangeFilter;
        wcagThresholdSelect.value = state.wcagThreshold;
        apcaThresholdSelect.value = state.apcaThreshold;
        lockFgCheckbox.checked = state.lockForeground;
        fixedFgInput.value = state.foregroundColor;
        lockBgCheckbox.checked = state.lockBackground;
        fixedBgInput.value = state.backgroundColor;
        pairFgInput.value = state.pairForeground;
        pairBgInput.value = state.pairBackground;
        darkFgInput.value = state.darkPairForeground;
        darkBgInput.value = state.darkPairBackground;
        themeSelect.value = state.theme;
        applyTheme();
        seedInput.value = state.sampleSeed ?? newSampleSeed();
        visionSimulationSelect.value = state.visionSimulation;
        filterSimulatedLossCheckbox.checked = state.filterSimulatedLoss;
        updateSimulationFilterAvailability();
    }

    function applyTheme() {
        document.documentElement.dataset.theme = themeSelect.value;
    }

    function cssColorToHex(value) {
        const color = value.trim();
        if (!color || !CSS.supports('color', color) || /^(currentcolor|inherit|initial|unset)$/i.test(color) || /\bvar\s*\(/i.test(color)) return null;
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return null;
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        const [r, g, b, alpha] = context.getImageData(0, 0, 1, 1).data;
        if (alpha !== 255) return null;
        return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
    }

    function generateCards() {
        resultsContainer.innerHTML = '';
        featuredContainer.innerHTML = '';
        statusMsg.textContent = 'Generating...';
        
        const exactPair = lockFgCheckbox.checked && lockBgCheckbox.checked;
        const pairFgText = pairFgInput.value.trim();
        const pairBgText = pairBgInput.value.trim();
        const hasFeaturedPair = Boolean(pairFgText || pairBgText);
        const pairFg = pairFgText ? cssColorToHex(pairFgText) : null;
        const pairBg = pairBgText ? cssColorToHex(pairBgText) : null;
        const featuredPairError = hasFeaturedPair && (!pairFgText || !pairBgText || !pairFg || !pairBg);
        const darkFgText = darkFgInput.value.trim();
        const darkBgText = darkBgInput.value.trim();
        const hasDarkPair = Boolean(darkFgText || darkBgText);
        const darkFg = darkFgText ? cssColorToHex(darkFgText) : null;
        const darkBg = darkBgText ? cssColorToHex(darkBgText) : null;
        const darkPairError = hasDarkPair && (!darkFgText || !darkBgText || !darkFg || !darkBg);
        const hasAnyFeaturedPair = hasFeaturedPair || hasDarkPair;
        const visionType = visionSimulationSelect.value;
        const filterSimulatedLoss = filterSimulatedLossCheckbox.checked && visionType !== 'none';
        const targetDisagreement = disagreementFilter.value;
        const targetRange = colorRangeFilter.value;
        const wcagThresh = wcagThresholdSelect.value;
        const apcaThresh = apcaThresholdSelect.value;
        const wcagSample = {
            size: WCAG_SIZE[wcagThresh] || 16,
            caption: WCAG_DESC[wcagThresh] || '',
            level: WCAG_LEVEL[wcagThresh] || '',
        };
        const apcaOption = apcaThresholdSelect.selectedOptions[0];
        const apcaSample = {
            size: apcaOption ? Number(apcaOption.dataset.size) : 20,
            caption: apcaOption ? apcaOption.dataset.level : '', // "Basic" / "Enhanced"
        };

        let generatedCount = 0;
        let attempts = 0;
        const maxAttempts = 2000; 
        const nextRandomColor = createSeededColorGenerator(seedInput.value);
        const sample = [];
        const featuredPairIsOnlyLockedPair = exactPair && pairFg && pairBg &&
            pairFg.toLowerCase() === fixedFgInput.value.toLowerCase() &&
            pairBg.toLowerCase() === fixedBgInput.value.toLowerCase();
        const requestedSampleCount = featuredPairIsOnlyLockedPair ? 0 : (exactPair ? 1 : (hasAnyFeaturedPair ? 25 : 26));

        while (generatedCount < requestedSampleCount && attempts < maxAttempts) {
            attempts++;
            
            const fg = lockFgCheckbox.checked ? fixedFgInput.value : nextRandomColor();
            const bg = lockBgCheckbox.checked ? fixedBgInput.value : nextRandomColor();

            if (hasFeaturedPair && pairFg && pairBg && fg.toLowerCase() === pairFg.toLowerCase() && bg.toLowerCase() === pairBg.toLowerCase()) continue;
            
            const res = calculateResult(fg, bg, wcagThresh, apcaThresh);
            
            let validDisagreement = false;
            if (targetDisagreement === 'all') validDisagreement = true;
            else if (targetDisagreement === 'all_disagreements') validDisagreement = (res.wcagPass !== res.apcaPass);
            else validDisagreement = (res.disagreementType === targetDisagreement);

            let validRange = true;
            if (targetRange !== 'any' && !lockFgCheckbox.checked) {
                validRange = (res.fgRange === targetRange);
            }

            const visionSimulation = getVisionSimulation(res, visionType, wcagThresh, apcaThresh);
            if (filterSimulatedLoss && !visionSimulation?.lostPass) continue;

            if (validDisagreement && validRange) {
                res.visionSimulation = visionSimulation;
                sample.push(res);
                generatedCount++;
            }
        }

        if (hasFeaturedPair) {
            if (featuredPairError) {
                statusMsg.textContent = 'Enter a valid, opaque CSS color for both light FG and BG to show the featured pair.';
            } else {
                const featured = calculateResult(pairFg, pairBg, wcagThresh, apcaThresh);
                featured.fgLabel = pairFgText;
                featured.bgLabel = pairBgText;
                featured.visionSimulation = getVisionSimulation(featured, visionType, wcagThresh, apcaThresh);
                const dark = !darkPairError && darkFg && darkBg ? calculateResult(darkFg, darkBg, wcagThresh, apcaThresh) : null;
                if (dark) {
                    dark.fgLabel = darkFgText;
                    dark.bgLabel = darkBgText;
                    dark.visionSimulation = getVisionSimulation(dark, visionType, wcagThresh, apcaThresh);
                }
                renderFeatured(featured, wcagSample, apcaSample, 'Featured pair', dark);
            }
        } else if (hasDarkPair) {
            if (darkPairError) {
                statusMsg.textContent = 'Enter a valid, opaque CSS color for both dark FG and BG to show the dark featured pair.';
            } else {
                const dark = calculateResult(darkFg, darkBg, wcagThresh, apcaThresh);
                dark.fgLabel = darkFgText;
                dark.bgLabel = darkBgText;
                dark.visionSimulation = getVisionSimulation(dark, visionType, wcagThresh, apcaThresh);
                renderFeatured(dark, wcagSample, apcaSample, 'Featured pair');
            }
        } else if (sample.length) {
            const hardestIndex = sample.reduce((bestIndex, result, index) => {
                const score = Math.min(Number(result.wcagRatio) / Number(wcagThresh), Math.abs(Number(result.apcaScore)) / Number(apcaThresh));
                const best = sample[bestIndex];
                const bestScore = Math.min(Number(best.wcagRatio) / Number(wcagThresh), Math.abs(Number(best.apcaScore)) / Number(apcaThresh));
                return score < bestScore ? index : bestIndex;
            }, 0);
            const [hardest] = sample.splice(hardestIndex, 1);
            renderFeatured(hardest, wcagSample, apcaSample, 'Hardest to read in this sample');
        }
        sample.forEach(result => renderCard(result, wcagSample, apcaSample, resultsContainer));
        
        comboCountEl.textContent = sample.length;
        if (featuredPairError || darkPairError) {
            // The specific invalid-field message above is more useful than a sample count.
        } else if (filterSimulatedLoss && generatedCount === 0) {
            statusMsg.textContent = `No sample pair matched the current filters and lost a selected pass under the ${VISION_LABELS[visionType]} simulation in ${attempts} tries.`;
        } else if (featuredPairIsOnlyLockedPair) {
            statusMsg.textContent = 'The featured pair is also the only locked pair, so there are no other pairs to show in the sample.';
        } else if (exactPair && generatedCount === 0) {
            statusMsg.textContent = 'The locked color pair does not match this filter. Change the filter or unlock one color to explore alternatives.';
        } else {
            statusMsg.textContent = generatedCount < requestedSampleCount ? `Could only find ${generatedCount} matches in ${attempts} tries.` : '';
        }
    }

    // WCAG sample size (px), size caption, and conformance level by WCAG threshold.
    // The APCA sample size and level caption come from the selected dropdown
    // option's data-size / data-level attributes, read in generateCards().
    const WCAG_SIZE  = { '3.0': 24, '4.5': 16, '7.0': 13 };
    const WCAG_DESC  = { '3.0': 'Large', '4.5': 'Small', '7.0': 'AAA small' }; // caption under the sample
    const WCAG_LEVEL = { '3.0': 'AA', '4.5': 'AA', '7.0': 'AAA' };             // conformance, shown by the ratio

    // Two-line sample (algorithm name + caption descriptor), both lines at the
    // selected size, inside the shared color field.
    function makeAlgo(text, sizePx, caption) {
        const wrap = document.createElement('div');
        wrap.className = 'sample-algo';
        wrap.style.fontSize = sizePx + 'px';

        const name = document.createElement('div');
        name.textContent = text;
        wrap.appendChild(name);

        if (caption) {
            const cap = document.createElement('div');
            cap.textContent = caption;
            wrap.appendChild(cap);
        }
        return wrap;
    }

    function makeTypeSample(data, sizePx, weight, label) {
        const item = document.createElement('div');
        item.className = 'type-sample';

        const sample = document.createElement('span');
        sample.className = 'type-sample-text';
        sample.textContent = 'Aa';
        sample.style.color = data.fgHex;
        sample.style.backgroundColor = data.bgHex;
        sample.style.fontSize = sizePx + 'px';
        sample.style.fontWeight = weight;
        item.appendChild(sample);

        const caption = document.createElement('span');
        caption.className = 'type-sample-caption';
        caption.textContent = label;
        item.appendChild(caption);
        return item;
    }

    function escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
    }

    function renderFeatured(data, wcagSample, apcaSample, heading, darkData = null) {
        const sectionHeading = document.createElement('h2');
        sectionHeading.id = 'featured-heading';
        sectionHeading.textContent = heading;
        featuredContainer.appendChild(sectionHeading);
        const explanation = document.createElement('p');
        explanation.className = 'featured-explanation';
        explanation.textContent = heading === 'Hardest to read in this sample'
            ? 'This is the pair with the lowest normalized WCAG or APCA score among the generated sample.'
            : 'This pair is shared separately from the random sample filters below.';
        featuredContainer.appendChild(explanation);
        if (!darkData) {
            renderCard(data, wcagSample, apcaSample, featuredContainer, true);
            return;
        }
        const modeGrid = document.createElement('div');
        modeGrid.className = 'featured-mode-grid';
        [['Light pair', data], ['Dark pair', darkData]].forEach(([label, pair]) => {
            const mode = document.createElement('div');
            mode.className = 'featured-mode';
            const modeHeading = document.createElement('h3');
            modeHeading.textContent = label;
            mode.appendChild(modeHeading);
            renderCard(pair, wcagSample, apcaSample, mode, true);
            modeGrid.appendChild(mode);
        });
        featuredContainer.appendChild(modeGrid);
    }

    function renderCard(data, wcagSample, apcaSample, destination = resultsContainer, isFeatured = false) {
        const card = document.createElement('div');
        card.className = isFeatured ? 'contrast-card featured-card' : 'contrast-card';
        const fgLabel = data.fgLabel || data.fgHex;
        const bgLabel = data.bgLabel || data.bgHex;

        // One full-width color field holding both algorithm samples, each at the
        // size selected in its own threshold (WCAG and APCA sizes differ).
        const patch = document.createElement('div');
        patch.className = 'sample-patch';
        patch.style.color = data.fgHex;
        patch.style.backgroundColor = data.bgHex;
        patch.appendChild(makeAlgo('WCAG', wcagSample.size, wcagSample.caption));
        patch.appendChild(makeAlgo('APCA', apcaSample.size, apcaSample.caption));

        const typeSamples = document.createElement('div');
        typeSamples.className = 'type-samples';
        typeSamples.appendChild(makeTypeSample(data, 16, 400, '16px regular'));
        typeSamples.appendChild(makeTypeSample(data, 18.7, 700, '18.7px bold'));
        typeSamples.appendChild(makeTypeSample(data, 24, 400, '24px regular'));
        typeSamples.appendChild(makeTypeSample(data, 42, 700, '42px bold'));

        // Prepare clean Hex values (remove '#')
        const cleanFg = data.fgHex.replace('#', '');
        const cleanBg = data.bgHex.replace('#', '');

        // 1. WCAG Link (OddContrast)
        // Format: https://www.oddcontrast.com/#hex__*FG__*BG
        const wcagUrl = `https://www.oddcontrast.com/#hex__*${cleanFg}__*${cleanBg}`;

        // 2. APCA Link (Contrast.tools)
        // Format: https://contrast.tools/?text=FG&background=BG
        const apcaUrl = `https://contrast.tools/?text=${cleanFg}&background=${cleanBg}`;
        const simulation = data.visionSimulation;
        const simulationDetails = simulation ? `
            <div class="simulation-result">
                <strong>Approximate ${simulation.label} simulation</strong>
                <span class="simulation-flag ${simulation.lostPass ? 'fail' : 'pass'}">${simulation.lostPass ? `Loses ${simulation.lostPassLabel} pass` : 'No selected pass is lost'}</span>
                <div class="simulation-preview" style="color:${simulation.foreground};background-color:${simulation.background}">Aa</div>
                <p>Simulated WCAG ${simulation.result.wcagRatio}: ${simulation.result.wcagPass ? 'PASS' : 'FAIL'}; APCA Lc ${simulation.result.apcaScore}: ${simulation.result.apcaPass ? 'PASS' : 'FAIL'}.</p>
            </div>` : '';

        // 2b. Alt APCA Link (apcacontrast.com official demo tool)
        // Format: https://apcacontrast.com/?BG=abcdef&TXT=123456&DEV=G4g 
        // const apcaUrl = `https://apcacontrast.com/?BG=${cleanBg}&TXT=${cleanFg}&DEV=G4g`;


        const details = document.createElement('div');
        details.className = 'details';
        details.innerHTML = `
            <p>FG ${escapeHTML(fgLabel)} <br> BG ${escapeHTML(bgLabel)}</p>
            <p>
                <span>WCAG ${data.wcagRatio} (${wcagSample.level})</span>
                <span class="tag ${data.wcagPass ? 'pass' : 'fail'}">${data.wcagPass ? 'PASS' : 'FAIL'}</span>
            </p>
            <p>
                <span>APCA Lc ${data.apcaScore}</span>
                <span class="tag ${data.apcaPass ? 'pass' : 'fail'}">${data.apcaPass ? 'PASS' : 'FAIL'}</span>
            </p>
            ${simulationDetails}
            ${isFeatured ? '' : `<button type="button" class="feature-pair-button" data-fg="${data.fgHex}" data-bg="${data.bgHex}" aria-label="Feature this pair: foreground ${data.fgHex}, background ${data.bgHex}">Feature this pair</button>`}
            
            <div class="links-row">
                <a href="${wcagUrl}" target="_blank" class="link-btn" title="Verify at OddContrast">Check WCAG ↗</a>
                <a href="${apcaUrl}" target="_blank" class="link-btn" title="Verify at Contrast.tools">Check APCA ↗</a>
            </div>
        `;
        
        card.appendChild(patch);
        card.appendChild(typeSamples);
        card.appendChild(details);
        destination.appendChild(card);
        return card;
    }

    // --- EVENT LISTENERS ---
    
    // htmx serializes the GET form into a shareable URL as controls change.
    // The app computes cards locally because GitHub Pages is a static host.
    document.body.addEventListener('htmx:afterRequest', event => {
        if (event.detail.elt === settingsForm || settingsForm.contains(event.detail.elt)) generateCards();
    });
    resultsContainer.addEventListener('click', event => {
        const button = event.target.closest?.('.feature-pair-button');
        if (!button) return;
        pairFgInput.value = button.dataset.fg;
        pairBgInput.value = button.dataset.bg;
        updateFallbackUrl();
        generateCards();
    });
    visionSimulationSelect.addEventListener('change', updateSimulationFilterAvailability);
    themeSelect.addEventListener('change', applyTheme);
    generateButton.addEventListener('click', () => {
        seedInput.value = newSampleSeed();
    });
    settingsForm.addEventListener('submit', event => {
        if (window.htmx) return;
        event.preventDefault();
        updateFallbackUrl();
        generateCards();
    });
    function updateFallbackUrl() {
        const url = new URL(settingsForm.action, window.location.href);
        ['filter', 'range', 'wcag', 'apca', 'lockFg', 'fg', 'lockBg', 'bg', 'pairFg', 'pairBg', 'darkFg', 'darkBg', 'seed', 'vision', 'simFail', 'theme'].forEach(key => url.searchParams.delete(key));
        for (const [key, value] of new FormData(settingsForm)) url.searchParams.set(key, value);
        window.history.replaceState(null, '', url);
    }
    if (!window.htmx) {
        settingsForm.addEventListener('change', () => {
            updateFallbackUrl();
            generateCards();
        });
        let inputTimer;
        settingsForm.addEventListener('input', event => {
            if (!event.target.matches('input[type="text"]')) return;
            window.clearTimeout(inputTimer);
            inputTimer = window.setTimeout(() => {
                updateFallbackUrl();
                generateCards();
            }, 500);
        });
    }
    window.addEventListener('popstate', () => {
        applyShareState();
        updateFallbackUrl();
        generateCards();
    });

    // Initial Load
    applyShareState();
    updateFallbackUrl();
    generateCards();

});
