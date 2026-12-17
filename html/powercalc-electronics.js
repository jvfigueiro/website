/* ==========================================================================
   jvfigueiro.com - PowerCalc Electronics Calculators (Part 1: Core & Components)
   ========================================================================== */

(function () {
    'use strict';

    const U = window.POWERCALC_UTILS;
    if (!U) return;
    const { t, parseNum, formatDecimal, onLangChange } = U;

    function formatOhms(ohms) {
        if (!Number.isFinite(ohms) || ohms < 0) return '--';
        if (ohms >= 1e9) return `${formatDecimal(ohms / 1e9, 3)} GΩ`;
        if (ohms >= 1e6) return `${formatDecimal(ohms / 1e6, 3)} MΩ`;
        if (ohms >= 1e3) return `${formatDecimal(ohms / 1e3, 3)} kΩ`;
        return `${formatDecimal(ohms, 2)} Ω`;
    }

    function formatFarads(farads) {
        if (!Number.isFinite(farads) || farads <= 0) return '--';
        if (farads >= 1e-3) return `${formatDecimal(farads * 1e3, 3)} mF`;
        if (farads >= 1e-6) return `${formatDecimal(farads * 1e6, 3)} µF`;
        if (farads >= 1e-9) return `${formatDecimal(farads * 1e9, 3)} nF`;
        return `${formatDecimal(farads * 1e12, 2)} pF`;
    }

    function parseResistorToken(token) {
        const clean = String(token || '').trim().replace(',', '.');
        if (!clean) return null;
        const m = clean.match(/^(\d+(?:\.\d+)?)\s*([rRkKmMgG]?)$/);
        if (!m) return null;
        const base = parseFloat(m[1]);
        if (!Number.isFinite(base) || base <= 0) return null;
        const unit = m[2].toLowerCase();
        if (unit === 'k') return base * 1e3;
        if (unit === 'm') return base * 1e6;
        if (unit === 'g') return base * 1e9;
        return base;
    }

    function parseCapToken(token) {
        const clean = String(token || '').trim().replace(',', '.').replace('µ', 'u');
        if (!clean) return null;
        const m = clean.match(/^(\d+(?:\.\d+)?)\s*([pPnNuUmM]?)[fF]?$/);
        if (!m) return null;
        const base = parseFloat(m[1]);
        if (!Number.isFinite(base) || base <= 0) return null;
        const unit = m[2].toLowerCase();
        if (unit === 'p') return base * 1e-12;
        if (unit === 'n') return base * 1e-9;
        if (unit === 'u') return base * 1e-6;
        if (unit === 'm') return base * 1e-3;
        return base * 1e-6; // default µF if unit omitted
    }

    window.POWERCALC_ELEC = { formatOhms, formatFarads, parseResistorToken, parseCapToken };

    // ------------------------------------------------------------------
    // 1. Resistor Decoder (Colors 4/5/6 + Value->Colors + SMD)
    // ------------------------------------------------------------------
    const BAND_COLORS = {
        black:  { hex: '#1f2937', pt: 'Preto',    en: 'Black',  digit: 0, mult: 1,    tol: null,    tcr: null },
        brown:  { hex: '#78350f', pt: 'Marrom',   en: 'Brown',  digit: 1, mult: 10,   tol: '±1%',   tcr: '100 ppm/K' },
        red:    { hex: '#dc2626', pt: 'Vermelho', en: 'Red',    digit: 2, mult: 100,  tol: '±2%',   tcr: '50 ppm/K' },
        orange: { hex: '#f97316', pt: 'Laranja',  en: 'Orange', digit: 3, mult: 1e3,  tol: null,    tcr: '15 ppm/K' },
        yellow: { hex: '#eab308', pt: 'Amarelo',  en: 'Yellow', digit: 4, mult: 1e4,  tol: null,    tcr: '25 ppm/K' },
        green:  { hex: '#16a34a', pt: 'Verde',    en: 'Green',  digit: 5, mult: 1e5,  tol: '±0,5%', tcr: '20 ppm/K' },
        blue:   { hex: '#2563eb', pt: 'Azul',     en: 'Blue',   digit: 6, mult: 1e6,  tol: '±0,25%',tcr: '10 ppm/K' },
        violet: { hex: '#7c3aed', pt: 'Violeta',  en: 'Violet', digit: 7, mult: 1e7,  tol: '±0,1%', tcr: '5 ppm/K' },
        gray:   { hex: '#6b7280', pt: 'Cinza',    en: 'Gray',   digit: 8, mult: 1e8,  tol: '±0,05%',tcr: '1 ppm/K' },
        white:  { hex: '#f8fafc', pt: 'Branco',   en: 'White',  digit: 9, mult: 1e9,  tol: null,    tcr: null },
        gold:   { hex: '#d97706', pt: 'Dourado',  en: 'Gold',   digit: null, mult: 0.1,  tol: '±5%',  tcr: null },
        silver: { hex: '#9ca3af', pt: 'Prata',    en: 'Silver', digit: null, mult: 0.01, tol: '±10%', tcr: null }
    };

    const DIGIT_TO_COLOR = ['black', 'brown', 'red', 'orange', 'yellow', 'green', 'blue', 'violet', 'gray', 'white'];
    const EXP_TO_MULT = {
        '-2': 'silver', '-1': 'gold', '0': 'black', '1': 'brown', '2': 'red',
        '3': 'orange', '4': 'yellow', '5': 'green', '6': 'blue', '7': 'violet',
        '8': 'gray', '9': 'white'
    };

    // EIA-96 1% SMD lookup table (codes 01..96)
    const EIA96_VALS = [
        100,102,105,107,110,113,115,118,121,124,127,130,133,137,140,143,147,150,154,158,162,165,169,174,
        178,182,187,191,196,200,205,210,215,221,226,232,237,243,249,255,261,267,274,280,287,294,301,309,
        316,324,332,340,348,357,365,374,383,392,402,412,422,432,442,453,464,475,487,499,511,523,536,549,
        562,576,590,604,619,634,649,665,681,698,715,732,750,768,787,806,825,845,866,887,909,931,953,976
    ];
    const EIA96_MULT = { Z: 0.001, Y: 0.01, R: 0.01, X: 0.1, S: 0.1, A: 1, B: 10, H: 10, C: 100, D: 1000, E: 10000, F: 100000 };

    let resMode = 'c2v';
    const resModeBtns = document.querySelectorAll('[data-res-mode]');
    const resPreviewWrap = document.getElementById('resPreviewWrap');
    const resModeC2VWrap = document.getElementById('resModeC2VWrap');
    const resModeV2CWrap = document.getElementById('resModeV2CWrap');
    const resModeSmdWrap = document.getElementById('resModeSmdWrap');

    const resBandsSelect = document.getElementById('resBandsSelect');
    const resBand1 = document.getElementById('resBand1');
    const resBand2 = document.getElementById('resBand2');
    const resBand3 = document.getElementById('resBand3');
    const resBand3Wrap = document.getElementById('resBand3Wrap');
    const resBandMult = document.getElementById('resBandMult');
    const resBandTol = document.getElementById('resBandTol');
    const resBandTcr = document.getElementById('resBandTcr');
    const resBandTcrWrap = document.getElementById('resBandTcrWrap');

    const resTargetInput = document.getElementById('resTargetInput');
    const resV2CBands = document.getElementById('resV2CBands');
    const resV2CTol = document.getElementById('resV2CTol');

    const resSmdInput = document.getElementById('resSmdInput');
    const resSmdChips = document.querySelectorAll('[data-smd-code]');

    const resSvgB1 = document.getElementById('resSvgB1');
    const resSvgB2 = document.getElementById('resSvgB2');
    const resSvgB3 = document.getElementById('resSvgB3');
    const resSvgMult = document.getElementById('resSvgMult');
    const resSvgTol = document.getElementById('resSvgTol');
    const resSvgTcr = document.getElementById('resSvgTcr');

    const resValueOut = document.getElementById('resValueOut');
    const resSeqRow = document.getElementById('resSeqRow');
    const resSeqOut = document.getElementById('resSeqOut');
    const resTolOut = document.getElementById('resTolOut');
    const resTcrOut = document.getElementById('resTcrOut');
    const resTcrRow = document.getElementById('resTcrRow');

    function colorLabel(key) {
        const c = BAND_COLORS[key];
        if (!c) return key;
        return U.getLang() === 'en' ? c.en : c.pt;
    }

    function updateResistorVisual(bands, keys) {
        if (resSvgB3) resSvgB3.classList.toggle('d-none', bands < 5);
        if (resSvgTcr) resSvgTcr.classList.toggle('d-none', bands < 6);
        if (resTcrRow) resTcrRow.classList.toggle('d-none', bands < 6);

        if (resSvgB1) resSvgB1.setAttribute('fill', BAND_COLORS[keys.b1].hex);
        if (resSvgB2) resSvgB2.setAttribute('fill', BAND_COLORS[keys.b2].hex);
        if (resSvgB3 && keys.b3) resSvgB3.setAttribute('fill', BAND_COLORS[keys.b3].hex);
        if (resSvgMult) resSvgMult.setAttribute('fill', BAND_COLORS[keys.mult].hex);
        if (resSvgTol) resSvgTol.setAttribute('fill', BAND_COLORS[keys.tol].hex);
        if (resSvgTcr && keys.tcr) resSvgTcr.setAttribute('fill', BAND_COLORS[keys.tcr].hex);

        const seq = [keys.b1, keys.b2];
        if (bands >= 5 && keys.b3) seq.push(keys.b3);
        seq.push(keys.mult, keys.tol);
        if (bands >= 6 && keys.tcr) seq.push(keys.tcr);
        if (resSeqOut) resSeqOut.textContent = seq.map(colorLabel).join(' • ');
    }

    function encodeOhmsToKeys(ohms, bands, tolKey) {
        const sigCount = bands >= 5 ? 3 : 2;
        const minSig = Math.pow(10, sigCount - 1);
        const maxSig = Math.pow(10, sigCount) - 1;

        let exp = Math.floor(Math.log10(ohms)) - (sigCount - 1);
        exp = Math.max(-2, Math.min(9, exp));
        let sig = Math.round(ohms / Math.pow(10, exp));

        if (sig > maxSig) {
            sig = Math.round(sig / 10);
            exp = Math.min(9, exp + 1);
        }
        if (sig < minSig && exp > -2) {
            sig = sig * 10;
            exp -= 1;
        }
        sig = Math.max(minSig, Math.min(maxSig, sig));

        const digits = String(sig).split('').map(Number);
        return {
            ohms: sig * Math.pow(10, exp),
            keys: {
                b1: DIGIT_TO_COLOR[digits[0]] || 'brown',
                b2: DIGIT_TO_COLOR[digits[1]] || 'black',
                b3: sigCount === 3 ? (DIGIT_TO_COLOR[digits[2]] || 'black') : null,
                mult: EXP_TO_MULT[String(exp)] || 'black',
                tol: tolKey || 'gold',
                tcr: 'brown'
            }
        };
    }

    function decodeSmdCode(rawCode) {
        const code = String(rawCode || '').trim().toUpperCase();
        if (!code) return null;

        // 0 or 000 / 0000 jumper
        if (/^0+$/.test(code)) return { ohms: 0, tol: 'Jumper (0 Ω)', type: 'Jumper' };

        // R notation: e.g. 4R7, R22, 1R0
        const rMatch = code.match(/^(\d*)R(\d+)$/);
        if (rMatch) {
            const val = parseFloat(`${rMatch[1] || '0'}.${rMatch[2]}`);
            return Number.isFinite(val) ? { ohms: val, tol: '±5% / ±1%', type: 'R-Notation' } : null;
        }

        // EIA-96: 2 digits (01..96) + multiplier letter
        const eiaMatch = code.match(/^(\d{2})([A-Z])$/);
        if (eiaMatch) {
            const idx = parseInt(eiaMatch[1], 10);
            const mult = EIA96_MULT[eiaMatch[2]];
            if (idx >= 1 && idx <= 96 && mult != null) {
                return { ohms: EIA96_VALS[idx - 1] * mult, tol: '±1%', type: 'EIA-96' };
            }
        }

        // 3-digit standard (e.g. 103 -> 10 * 10^3)
        if (/^\d{3}$/.test(code)) {
            const sig = parseInt(code.slice(0, 2), 10);
            const pow = parseInt(code[2], 10);
            return { ohms: sig * Math.pow(10, pow), tol: '±5%', type: '3-Digit' };
        }

        // 4-digit precision (e.g. 4702 -> 470 * 10^2)
        if (/^\d{4}$/.test(code)) {
            const sig = parseInt(code.slice(0, 3), 10);
            const pow = parseInt(code[3], 10);
            return { ohms: sig * Math.pow(10, pow), tol: '±1%', type: '4-Digit' };
        }

        return null;
    }

    function calcResistor() {
        if (!resBandsSelect) return;

        if (resMode === 'smd') {
            const decoded = decodeSmdCode(resSmdInput ? resSmdInput.value : '');
            if (!decoded) {
                resValueOut.textContent = '--';
                resTolOut.textContent = t('powercalc.smdInvalid', 'Código SMD inválido (ex: 103, 4702, 4R7, 01C)');
                return;
            }
            resValueOut.textContent = decoded.ohms === 0 ? '0 Ω' : formatOhms(decoded.ohms);
            resTolOut.textContent = `${decoded.tol} (${decoded.type})`;
            return;
        }

        if (resMode === 'v2c') {
            const bands = parseInt(resV2CBands ? resV2CBands.value : '5', 10) || 5;
            const tolKey = resV2CTol ? resV2CTol.value : 'red';
            const targetOhms = parseResistorToken(resTargetInput ? resTargetInput.value : '');

            if (!targetOhms || targetOhms <= 0) {
                resValueOut.textContent = '--';
                if (resSeqOut) resSeqOut.textContent = '--';
                resTolOut.textContent = BAND_COLORS[tolKey]?.tol || '±2%';
                return;
            }

            const encoded = encodeOhmsToKeys(targetOhms, bands, tolKey);
            updateResistorVisual(bands, encoded.keys);
            resValueOut.textContent = formatOhms(encoded.ohms);
            resTolOut.textContent = BAND_COLORS[tolKey]?.tol || '±2%';
            if (resTcrOut) resTcrOut.textContent = BAND_COLORS[encoded.keys.tcr].tcr;
            return;
        }

        const bands = parseInt(resBandsSelect.value, 10) || 4;
        if (resBand3Wrap) resBand3Wrap.classList.toggle('d-none', bands < 5);
        if (resBandTcrWrap) resBandTcrWrap.classList.toggle('d-none', bands < 6);

        const keys = {
            b1: resBand1.value,
            b2: resBand2.value,
            b3: resBand3.value,
            mult: resBandMult.value,
            tol: resBandTol.value,
            tcr: resBandTcr.value
        };
        updateResistorVisual(bands, keys);

        const c1 = BAND_COLORS[keys.b1] || BAND_COLORS.brown;
        const c2 = BAND_COLORS[keys.b2] || BAND_COLORS.black;
        const c3 = BAND_COLORS[keys.b3] || BAND_COLORS.black;
        const cm = BAND_COLORS[keys.mult] || BAND_COLORS.red;
        const ct = BAND_COLORS[keys.tol] || BAND_COLORS.gold;
        const ctcr = BAND_COLORS[keys.tcr] || BAND_COLORS.brown;

        const baseDigits = bands >= 5
            ? (c1.digit * 100 + c2.digit * 10 + c3.digit)
            : (c1.digit * 10 + c2.digit);
        const ohms = baseDigits * (cm.mult ?? 1);

        resValueOut.textContent = formatOhms(ohms);
        resTolOut.textContent = ct.tol || '±5%';
        if (resTcrOut) resTcrOut.textContent = ctcr.tcr || '100 ppm/K';
    }

    resModeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            resMode = btn.getAttribute('data-res-mode') || 'c2v';
            resModeBtns.forEach(b => b.classList.toggle('active', b === btn));
            if (resModeC2VWrap) resModeC2VWrap.classList.toggle('d-none', resMode !== 'c2v');
            if (resModeV2CWrap) resModeV2CWrap.classList.toggle('d-none', resMode !== 'v2c');
            if (resModeSmdWrap) resModeSmdWrap.classList.toggle('d-none', resMode !== 'smd');
            if (resPreviewWrap) resPreviewWrap.classList.toggle('d-none', resMode === 'smd');
            if (resSeqRow) resSeqRow.classList.toggle('d-none', resMode === 'smd');
            if (resTcrRow && resMode === 'smd') resTcrRow.classList.add('d-none');
            calcResistor();
        });
    });

    resSmdChips.forEach(chip => {
        chip.addEventListener('click', () => {
            resSmdChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            if (resSmdInput) resSmdInput.value = chip.getAttribute('data-smd-code');
            calcResistor();
        });
    });

    [resBandsSelect, resBand1, resBand2, resBand3, resBandMult, resBandTol, resBandTcr, resV2CBands, resV2CTol].forEach(el => {
        if (el) el.addEventListener('change', calcResistor);
    });
    if (resTargetInput) resTargetInput.addEventListener('input', calcResistor);
    if (resSmdInput) resSmdInput.addEventListener('input', () => {
        resSmdChips.forEach(c => c.classList.remove('active'));
        calcResistor();
    });

    // ------------------------------------------------------------------
    // 2. Ohm's Law Calculator
    // ------------------------------------------------------------------
    const ohmInputs = {
        v: document.getElementById('ohmVoltInput'),
        i: document.getElementById('ohmAmpInput'),
        r: document.getElementById('ohmResInput'),
        p: document.getElementById('ohmWattInput')
    };
    const ohmClearBtn = document.getElementById('ohmClearBtn');
    const ohmVOut = document.getElementById('ohmVOut');
    const ohmIOut = document.getElementById('ohmIOut');
    const ohmROut = document.getElementById('ohmROut');
    const ohmPOut = document.getElementById('ohmPOut');

    let ohmOrder = ['v', 'r'];

    function calcOhm() {
        if (!ohmInputs.v) return;
        const vals = {};
        Object.entries(ohmInputs).forEach(([k, el]) => {
            const raw = el ? el.value.trim() : '';
            if (raw !== '') {
                const n = parseNum(raw);
                if (n > 0) vals[k] = n;
            }
        });

        const keys = ohmOrder.filter(k => vals[k] != null);
        if (keys.length < 2) {
            ohmVOut.textContent = vals.v != null ? `${formatDecimal(vals.v, 3)} V` : '--';
            ohmIOut.textContent = vals.i != null ? `${formatDecimal(vals.i, 4)} A` : '--';
            ohmROut.textContent = vals.r != null ? formatOhms(vals.r) : '--';
            ohmPOut.textContent = vals.p != null ? `${formatDecimal(vals.p, 3)} W` : '--';
            return;
        }

        const [a, b] = keys.slice(-2);
        const pair = new Set([a, b]);
        let V = vals.v || 0, I = vals.i || 0, R = vals.r || 0, P = vals.p || 0;

        if (pair.has('v') && pair.has('i')) { R = V / I; P = V * I; }
        else if (pair.has('v') && pair.has('r')) { I = V / R; P = (V * V) / R; }
        else if (pair.has('v') && pair.has('p')) { I = P / V; R = (V * V) / P; }
        else if (pair.has('i') && pair.has('r')) { V = I * R; P = I * I * R; }
        else if (pair.has('i') && pair.has('p')) { V = P / I; R = P / (I * I); }
        else if (pair.has('r') && pair.has('p')) { V = Math.sqrt(P * R); I = Math.sqrt(P / R); }

        ohmVOut.textContent = `${formatDecimal(V, 3)} V`;
        ohmIOut.textContent = `${formatDecimal(I, 4)} A`;
        ohmROut.textContent = formatOhms(R);
        ohmPOut.textContent = `${formatDecimal(P, 3)} W`;
    }

    Object.entries(ohmInputs).forEach(([key, el]) => {
        if (!el) return;
        el.addEventListener('input', () => {
            ohmOrder = ohmOrder.filter(k => k !== key);
            if (el.value.trim() !== '') ohmOrder.push(key);
            calcOhm();
        });
    });

    if (ohmClearBtn) {
        ohmClearBtn.addEventListener('click', () => {
            Object.values(ohmInputs).forEach(el => { if (el) el.value = ''; });
            ohmOrder = [];
            calcOhm();
        });
    }

    // ------------------------------------------------------------------
    // 3. Capacitor Code Decoder
    // ------------------------------------------------------------------
    const CAP_TOL = { '': '--', F: '±1%', G: '±2%', J: '±5%', K: '±10%', M: '±20%', Z: '+80% / -20%' };
    const capCodeInput = document.getElementById('capCodeInput');
    const capTolSelect = document.getElementById('capTolSelect');
    const capMainOut = document.getElementById('capMainOut');
    const capPfOut = document.getElementById('capPfOut');
    const capNfOut = document.getElementById('capNfOut');
    const capUfOut = document.getElementById('capUfOut');
    const capTolOut = document.getElementById('capTolOut');
    const capPresetChips = document.querySelectorAll('[data-cap-code]');

    function calcCapacitor() {
        if (!capCodeInput) return;
        const raw = capCodeInput.value.trim().toUpperCase();
        const match = raw.match(/^(\d{2})(\d)([A-Z]?)$/);

        if (!match) {
            capMainOut.textContent = '--';
            capPfOut.textContent = t('powercalc.capInvalid', 'Código inválido (use 3 dígitos, ex: 104)');
            capNfOut.textContent = '--';
            capUfOut.textContent = '--';
            capTolOut.textContent = CAP_TOL[capTolSelect ? capTolSelect.value : ''] || '--';
            return;
        }

        const sig = parseInt(match[1], 10);
        const multPow = parseInt(match[2], 10);
        const letter = match[3] || (capTolSelect ? capTolSelect.value : '');
        if (match[3] && capTolSelect && CAP_TOL[match[3]]) capTolSelect.value = match[3];

        let pf = multPow === 8 ? sig * 0.01 : multPow === 9 ? sig * 0.1 : sig * Math.pow(10, multPow);
        const nf = pf / 1000;
        const uf = pf / 1e6;

        capMainOut.textContent = uf >= 1 ? `${formatDecimal(uf, 4)} µF` : nf >= 1 ? `${formatDecimal(nf, 4)} nF` : `${formatDecimal(pf, 2)} pF`;
        capPfOut.textContent = `${formatDecimal(pf, 2)} pF`;
        capNfOut.textContent = `${formatDecimal(nf, 4)} nF`;
        capUfOut.textContent = `${formatDecimal(uf, 6)} µF`;
        capTolOut.textContent = CAP_TOL[letter] || '--';
    }

    capPresetChips.forEach(chip => {
        chip.addEventListener('click', () => {
            capPresetChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            capCodeInput.value = chip.getAttribute('data-cap-code');
            calcCapacitor();
        });
    });

    if (capCodeInput) {
        capCodeInput.addEventListener('input', () => {
            const val = capCodeInput.value.trim().toUpperCase();
            capPresetChips.forEach(c => c.classList.toggle('active', c.getAttribute('data-cap-code') === val));
            calcCapacitor();
        });
    }
    if (capTolSelect) capTolSelect.addEventListener('change', calcCapacitor);

    // ------------------------------------------------------------------
    // 4. Resistors in Series & Parallel
    // ------------------------------------------------------------------
    const resNetInput = document.getElementById('resNetInput');
    const resNetSeriesOut = document.getElementById('resNetSeriesOut');
    const resNetParallelOut = document.getElementById('resNetParallelOut');
    const resNetCountOut = document.getElementById('resNetCountOut');

    function calcResistorNetwork() {
        if (!resNetInput) return;
        const tokens = resNetInput.value.split(/[;|\s]+/).flatMap(p => p.split(/,(?=\s|$|[0-9])/));
        const values = tokens.map(parseResistorToken).filter(v => v != null && v > 0);

        if (values.length === 0) {
            resNetSeriesOut.textContent = '--';
            resNetParallelOut.textContent = '--';
            resNetCountOut.textContent = '0';
            return;
        }

        const series = values.reduce((a, b) => a + b, 0);
        const parallel = 1 / values.reduce((a, b) => a + 1 / b, 0);
        resNetSeriesOut.textContent = formatOhms(series);
        resNetParallelOut.textContent = formatOhms(parallel);
        resNetCountOut.textContent = String(values.length);
    }
    if (resNetInput) resNetInput.addEventListener('input', calcResistorNetwork);

    // ------------------------------------------------------------------
    // 5. Capacitors in Series & Parallel
    // ------------------------------------------------------------------
    const capNetInput = document.getElementById('capNetInput');
    const capNetSeriesOut = document.getElementById('capNetSeriesOut');
    const capNetParallelOut = document.getElementById('capNetParallelOut');
    const capNetCountOut = document.getElementById('capNetCountOut');

    function calcCapNetwork() {
        if (!capNetInput) return;
        const tokens = capNetInput.value.split(/[;|\s]+/).flatMap(p => p.split(/,(?=\s|$|[0-9])/));
        const values = tokens.map(parseCapToken).filter(v => v != null && v > 0);

        if (values.length === 0) {
            capNetSeriesOut.textContent = '--';
            capNetParallelOut.textContent = '--';
            capNetCountOut.textContent = '0';
            return;
        }

        const parallel = values.reduce((a, b) => a + b, 0);
        const series = 1 / values.reduce((a, b) => a + 1 / b, 0);
        capNetSeriesOut.textContent = formatFarads(series);
        capNetParallelOut.textContent = formatFarads(parallel);
        capNetCountOut.textContent = String(values.length);
    }
    if (capNetInput) capNetInput.addEventListener('input', calcCapNetwork);

    // ------------------------------------------------------------------
    // 6. PCB Trace Width (IPC-2221)
    // ------------------------------------------------------------------
    const pcbCurr = document.getElementById('pcbCurr');
    const pcbTemp = document.getElementById('pcbTemp');
    const pcbOz = document.getElementById('pcbOz');
    const pcbLayer = document.getElementById('pcbLayer');
    const pcbWidthMmOut = document.getElementById('pcbWidthMmOut');
    const pcbWidthMilOut = document.getElementById('pcbWidthMilOut');
    const pcbAreaOut = document.getElementById('pcbAreaOut');

    function calcPcb() {
        if (!pcbCurr) return;
        const i = parseNum(pcbCurr.value);
        const dt = Math.max(1, parseNum(pcbTemp.value));
        const oz = parseNum(pcbOz.value) || 1;
        const isExt = pcbLayer ? pcbLayer.value === 'external' : true;

        const k = isExt ? 0.048 : 0.024;
        const b = 0.44;
        const c = 0.725;

        const areaMil2 = i > 0 ? Math.pow(i / (k * Math.pow(dt, b)), 1 / c) : 0;
        const thicknessMil = oz * 1.378;
        const widthMil = thicknessMil > 0 ? areaMil2 / thicknessMil : 0;
        const widthMm = widthMil * 0.0254;

        pcbWidthMmOut.textContent = `${formatDecimal(widthMm, 2)} mm`;
        pcbWidthMilOut.textContent = `${formatDecimal(widthMil, 1)} mil`;
        pcbAreaOut.textContent = `${formatDecimal(areaMil2, 1)} mil²`;
    }
    [pcbCurr, pcbTemp, pcbOz, pcbLayer].forEach(el => {
        if (el) { el.addEventListener('input', calcPcb); el.addEventListener('change', calcPcb); }
    });

    // ------------------------------------------------------------------
    // 7. Voltage Divider
    // ------------------------------------------------------------------
    const vdivVin = document.getElementById('vdivVin');
    const vdivR1 = document.getElementById('vdivR1');
    const vdivR2 = document.getElementById('vdivR2');
    const vdivVoutOut = document.getElementById('vdivVoutOut');
    const vdivCurrOut = document.getElementById('vdivCurrOut');
    const vdivPowerOut = document.getElementById('vdivPowerOut');

    function calcVdiv() {
        if (!vdivVin) return;
        const vin = parseNum(vdivVin.value);
        const r1 = parseResistorToken(vdivR1.value) || 0;
        const r2 = parseResistorToken(vdivR2.value) || 0;

        if (r1 + r2 <= 0) {
            vdivVoutOut.textContent = '--';
            vdivCurrOut.textContent = '--';
            vdivPowerOut.textContent = '--';
            return;
        }

        const vout = vin * (r2 / (r1 + r2));
        const currMa = (vin / (r1 + r2)) * 1000;
        const totalMw = ((vin * vin) / (r1 + r2)) * 1000;

        vdivVoutOut.textContent = `${formatDecimal(vout, 3)} V`;
        vdivCurrOut.textContent = `${formatDecimal(currMa, 2)} mA`;
        vdivPowerOut.textContent = `${formatDecimal(totalMw, 2)} mW`;
    }
    [vdivVin, vdivR1, vdivR2].forEach(el => { if (el) el.addEventListener('input', calcVdiv); });

    // ------------------------------------------------------------------
    // 8. LED Resistor Calculator
    // ------------------------------------------------------------------
    const E24 = [10,11,12,13,15,16,18,20,22,24,27,30,33,36,39,43,47,51,56,62,68,75,82,91];
    function nearestStandardResistor(ohms) {
        if (!Number.isFinite(ohms) || ohms <= 0) return 0;
        const exp = Math.floor(Math.log10(ohms)) - 1;
        const base = ohms / Math.pow(10, exp);
        const match = E24.find(v => v >= base) || E24[0] * 10;
        return match * Math.pow(10, exp);
    }

    const ledVin = document.getElementById('ledVin');
    const ledPreset = document.getElementById('ledPreset');
    const ledVf = document.getElementById('ledVf');
    const ledIf = document.getElementById('ledIf');
    const ledCount = document.getElementById('ledCount');
    const ledResOut = document.getElementById('ledResOut');
    const ledStdOut = document.getElementById('ledStdOut');
    const ledPowerOut = document.getElementById('ledPowerOut');

    function calcLed() {
        if (!ledVin) return;
        const vin = parseNum(ledVin.value);
        const vf = parseNum(ledVf.value);
        const ifMa = parseNum(ledIf.value);
        const n = Math.max(1, Math.round(parseNum(ledCount.value) || 1));

        const vDrop = vin - (vf * n);
        const iAmps = ifMa / 1000;
        if (vDrop <= 0 || iAmps <= 0) {
            ledResOut.textContent = t('powercalc.ledLowVin', 'Tensão insuficiente');
            ledStdOut.textContent = '--';
            ledPowerOut.textContent = '--';
            return;
        }

        const rExact = vDrop / iAmps;
        const rStd = nearestStandardResistor(rExact);
        const pMw = vDrop * iAmps * 1000;

        ledResOut.textContent = formatOhms(rExact);
        ledStdOut.textContent = formatOhms(rStd);
        ledPowerOut.textContent = `${formatDecimal(pMw, 1)} mW`;
    }

    if (ledPreset && ledVf) {
        ledPreset.addEventListener('change', () => {
            if (ledPreset.value !== 'custom') ledVf.value = ledPreset.value;
            calcLed();
        });
        ledVf.addEventListener('input', () => { ledPreset.value = 'custom'; calcLed(); });
    }
    [ledVin, ledIf, ledCount].forEach(el => { if (el) el.addEventListener('input', calcLed); });

    // ------------------------------------------------------------------
    // 9. Zener Diode Regulator
    // ------------------------------------------------------------------
    const zenerVin = document.getElementById('zenerVin');
    const zenerVz = document.getElementById('zenerVz');
    const zenerIload = document.getElementById('zenerIload');
    const zenerRsOut = document.getElementById('zenerRsOut');
    const zenerPzOut = document.getElementById('zenerPzOut');
    const zenerPrsOut = document.getElementById('zenerPrsOut');

    function calcZener() {
        if (!zenerVin) return;
        const vin = parseNum(zenerVin.value);
        const vz = parseNum(zenerVz.value);
        const iloadMa = parseNum(zenerIload.value);

        if (vin <= vz || vz <= 0) {
            zenerRsOut.textContent = t('powercalc.ledLowVin', 'Tensão insuficiente');
            zenerPzOut.textContent = '--';
            zenerPrsOut.textContent = '--';
            return;
        }

        const izMinMa = Math.max(5, iloadMa * 0.1);
        const totalCurrentA = (iloadMa + izMinMa) / 1000;
        const rs = (vin - vz) / totalCurrentA;
        const izMaxA = (vin - vz) / rs; // no-load worst-case
        const pzMaxMw = vz * izMaxA * 1000;
        const prsMw = (vin - vz) * izMaxA * 1000;

        zenerRsOut.textContent = formatOhms(rs);
        zenerPzOut.textContent = `${formatDecimal(pzMaxMw, 1)} mW`;
        zenerPrsOut.textContent = `${formatDecimal(prsMw, 1)} mW`;
    }
    [zenerVin, zenerVz, zenerIload].forEach(el => { if (el) el.addEventListener('input', calcZener); });

    onLangChange(() => {
        calcResistor();
        calcOhm();
        calcCapacitor();
        calcResistorNetwork();
        calcCapNetwork();
        calcPcb();
        calcVdiv();
        calcLed();
        calcZener();
    });

    calcResistor();
    calcOhm();
    calcCapacitor();
    calcResistorNetwork();
    calcCapNetwork();
    calcPcb();
    calcVdiv();
    calcLed();
    calcZener();
})();
