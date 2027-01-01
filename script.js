import {
    hexToRgb,
    getRandomHexColor,
    getLuminanceWCAG,
    getWCAG2Contrast,
    sRGBtoY,
    getAPCAContrast,
    getColorRange,
    calculateResult,
} from './lib/contrast-utils.mjs';
import { readExplorerState, writeExplorerState } from './lib/share-state.mjs';

document.addEventListener('DOMContentLoaded', () => {
    // --- DOM ELEMENTS ---
    const resultsContainer = document.getElementById('results-container');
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
    }

    function getShareState() {
        return {
            disagreementFilter: disagreementFilter.value,
            colorRangeFilter: colorRangeFilter.value,
            wcagThreshold: wcagThresholdSelect.value,
            apcaThreshold: apcaThresholdSelect.value,
            lockForeground: lockFgCheckbox.checked,
            foregroundColor: fixedFgInput.value,
            lockBackground: lockBgCheckbox.checked,
            backgroundColor: fixedBgInput.value,
        };
    }

    function updateShareUrl() {
        const url = writeExplorerState(window.location.href, getShareState());
        window.history.replaceState(null, '', url);
        return url.toString();
    }

    function generateCards() {
        resultsContainer.innerHTML = '';
        statusMsg.textContent = 'Generating...';
        
        const exactPair = lockFgCheckbox.checked && lockBgCheckbox.checked;
        const count = exactPair ? 1 : 25;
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

        while (generatedCount < count && attempts < maxAttempts) {
            attempts++;
            
            const fg = lockFgCheckbox.checked ? fixedFgInput.value : getRandomHexColor();
            const bg = lockBgCheckbox.checked ? fixedBgInput.value : getRandomHexColor();
            
            const res = calculateResult(fg, bg, wcagThresh, apcaThresh);
            
            let validDisagreement = false;
            if (targetDisagreement === 'all') validDisagreement = true;
            else if (targetDisagreement === 'all_disagreements') validDisagreement = (res.wcagPass !== res.apcaPass);
            else validDisagreement = (res.disagreementType === targetDisagreement);

            let validRange = true;
            if (targetRange !== 'any' && !lockFgCheckbox.checked) {
                validRange = (res.fgRange === targetRange);
            }

            if (validDisagreement && validRange) {
                renderCard(res, wcagSample, apcaSample);
                generatedCount++;
            }
        }
        
        comboCountEl.textContent = generatedCount;
        if (exactPair && generatedCount === 0) {
            statusMsg.textContent = 'The locked color pair does not match this filter. Change the filter or unlock one color to explore alternatives.';
        } else {
            statusMsg.textContent = generatedCount < count ? `Could only find ${generatedCount} matches in ${attempts} tries.` : '';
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

    function renderCard(data, wcagSample, apcaSample) {
        const card = document.createElement('div');
        card.className = 'contrast-card';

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

        // 2b. Alt APCA Link (apcacontrast.com official demo tool)
        // Format: https://apcacontrast.com/?BG=abcdef&TXT=123456&DEV=G4g 
        // const apcaUrl = `https://apcacontrast.com/?BG=${cleanBg}&TXT=${cleanFg}&DEV=G4g`;


        const details = document.createElement('div');
        details.className = 'details';
        details.innerHTML = `
            <p>FG ${data.fgHex} <br> BG ${data.bgHex}</p>
            <p>
                <span>WCAG ${data.wcagRatio} (${wcagSample.level})</span>
                <span class="tag ${data.wcagPass ? 'pass' : 'fail'}">${data.wcagPass ? 'PASS' : 'FAIL'}</span>
            </p>
            <p>
                <span>APCA Lc ${data.apcaScore}</span>
                <span class="tag ${data.apcaPass ? 'pass' : 'fail'}">${data.apcaPass ? 'PASS' : 'FAIL'}</span>
            </p>
            
            <div class="links-row">
                <a href="${wcagUrl}" target="_blank" class="link-btn" title="Verify at OddContrast">Check WCAG ↗</a>
                <a href="${apcaUrl}" target="_blank" class="link-btn" title="Verify at Contrast.tools">Check APCA ↗</a>
            </div>
        `;
        
        card.appendChild(patch);
        card.appendChild(typeSamples);
        card.appendChild(details);
        resultsContainer.appendChild(card);
    }

    // --- EVENT LISTENERS ---
    
    // Generate Button
    generateButton.addEventListener('click', generateCards);

    function handleSettingsChange() {
        updateShareUrl();
        generateCards();
    }

    [
        disagreementFilter,
        colorRangeFilter,
        wcagThresholdSelect,
        apcaThresholdSelect,
        lockFgCheckbox,
        fixedFgInput,
        lockBgCheckbox,
        fixedBgInput,
    ].forEach(control => control.addEventListener('change', handleSettingsChange));

    // Initial Load
    applyShareState();
    generateCards();

});
