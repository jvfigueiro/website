/* ==========================================================================
   jvfigueiro.com - PowerCalc Electronics Calculators (Part 2: Advanced & Signal)
   ========================================================================== */

(function () {
    'use strict';

    const U = window.POWERCALC_UTILS;
    const E = window.POWERCALC_ELEC;
    if (!U || !E) return;
    const { parseNum, formatDecimal, onLangChange } = U;
    const { formatOhms, parseResistorToken, parseCapToken } = E;

    function formatTime(sec) {
        if (!Number.isFinite(sec) || sec < 0) return '--';
        if (sec >= 1) return `${formatDecimal(sec, 3)} s`;
        if (sec >= 1e-3) return `${formatDecimal(sec * 1e3, 3)} ms`;
        if (sec >= 1e-6) return `${formatDecimal(sec * 1e6, 3)} µs`;
        return `${formatDecimal(sec * 1e9, 2)} ns`;
    }

    function formatFreq(hz) {
        if (!Number.isFinite(hz) || hz <= 0) return '--';
        if (hz >= 1e6) return `${formatDecimal(hz / 1e6, 3)} MHz`;
        if (hz >= 1e3) return `${formatDecimal(hz / 1e3, 3)} kHz`;
        return `${formatDecimal(hz, 2)} Hz`;
    }

    function parseIndToken(token) {
        const clean = String(token || '').trim().replace(',', '.').replace('µ', 'u');
        if (!clean) return 0;
        const m = clean.match(/^(\d+(?:\.\d+)?)\s*([nNuUmM]?)[hH]?$/);
        if (!m) return 0;
        const base = parseFloat(m[1]);
        if (!Number.isFinite(base) || base <= 0) return 0;
        const unit = m[2].toLowerCase();
        if (unit === 'n') return base * 1e-9;
        if (unit === 'u') return base * 1e-6;
        if (unit === 'm') return base * 1e-3;
        return base * 1e-6; // default µH
    }

    function parseFreqToken(token) {
        const clean = String(token || '').trim().replace(',', '.');
        if (!clean) return 0;
        const m = clean.match(/^(\d+(?:\.\d+)?)\s*([kKmMgG]?)(?:[hH][zZ])?$/);
        if (!m) return 0;
        const base = parseFloat(m[1]);
        if (!Number.isFinite(base) || base <= 0) return 0;
        const unit = m[2].toLowerCase();
        if (unit === 'k') return base * 1e3;
        if (unit === 'm') return base * 1e6;
        if (unit === 'g') return base * 1e9;
        return base;
    }

    // ------------------------------------------------------------------
    // 10. RC Charge & Discharge
    // ------------------------------------------------------------------
    const rcR = document.getElementById('rcR');
    const rcC = document.getElementById('rcC');
    const rcV0 = document.getElementById('rcV0');
    const rcT = document.getElementById('rcT');
    const rcTauOut = document.getElementById('rcTauOut');
    const rc5TauOut = document.getElementById('rc5TauOut');
    const rcChargeOut = document.getElementById('rcChargeOut');
    const rcDischargeOut = document.getElementById('rcDischargeOut');

    function calcRc() {
        if (!rcR) return;
        const r = parseResistorToken(rcR.value) || 0;
        const c = parseCapToken(rcC.value) || 0;
        const v0 = parseNum(rcV0.value);
        const tSec = parseNum(rcT.value) / 1000; // input in ms

        const tau = r * c;
        if (tau <= 0) {
            rcTauOut.textContent = '--';
            rc5TauOut.textContent = '--';
            rcChargeOut.textContent = '--';
            rcDischargeOut.textContent = '--';
            return;
        }
        const vcCharge = v0 * (1 - Math.exp(-tSec / tau));
        const vcDischarge = v0 * Math.exp(-tSec / tau);

        rcTauOut.textContent = formatTime(tau);
        rc5TauOut.textContent = formatTime(5 * tau);
        rcChargeOut.textContent = `${formatDecimal(vcCharge, 3)} V`;
        rcDischargeOut.textContent = `${formatDecimal(vcDischarge, 3)} V`;
    }
    [rcR, rcC, rcV0, rcT].forEach(el => { if (el) el.addEventListener('input', calcRc); });

    // ------------------------------------------------------------------
    // 11. Power & Thermal Dissipation
    // ------------------------------------------------------------------
    const thermP = document.getElementById('thermP');
    const thermTa = document.getElementById('thermTa');
    const thermRjc = document.getElementById('thermRjc');
    const thermRcs = document.getElementById('thermRcs');
    const thermRsa = document.getElementById('thermRsa');
    const thermTjOut = document.getElementById('thermTjOut');
    const thermDeltaOut = document.getElementById('thermDeltaOut');
    const thermRtotalOut = document.getElementById('thermRtotalOut');

    function calcThermal() {
        if (!thermP) return;
        const p = parseNum(thermP.value);
        const ta = parseNum(thermTa.value);
        const rjc = parseNum(thermRjc.value);
        const rcs = parseNum(thermRcs.value);
        const rsa = parseNum(thermRsa.value);

        const rTotal = rjc + rcs + rsa;
        const deltaT = p * rTotal;
        const tj = ta + deltaT;

        thermTjOut.textContent = `${formatDecimal(tj, 1)} °C`;
        thermDeltaOut.textContent = `+${formatDecimal(deltaT, 1)} °C`;
        thermRtotalOut.textContent = `${formatDecimal(rTotal, 2)} °C/W`;
    }
    [thermP, thermTa, thermRjc, thermRcs, thermRsa].forEach(el => { if (el) el.addEventListener('input', calcThermal); });

    // ------------------------------------------------------------------
    // 12. Electronic Filters (RC / RL)
    // ------------------------------------------------------------------
    const filtType = document.getElementById('filtType');
    const filtR = document.getElementById('filtR');
    const filtVal = document.getElementById('filtVal');
    const filtValLbl = document.getElementById('filtValLbl');
    const filtFcOut = document.getElementById('filtFcOut');
    const filtTauOut = document.getElementById('filtTauOut');

    function calcFilter() {
        if (!filtType) return;
        const type = filtType.value;
        const r = parseResistorToken(filtR.value) || 0;

        if (type === 'rc') {
            if (filtValLbl) filtValLbl.textContent = U.t('powercalc.filtLblC', 'Capacitância (ex: 100n, 1u)');
            const c = parseCapToken(filtVal.value) || 0;
            const fc = (r > 0 && c > 0) ? 1 / (2 * Math.PI * r * c) : 0;
            const tau = r * c;
            filtFcOut.textContent = formatFreq(fc);
            filtTauOut.textContent = tau > 0 ? formatTime(tau) : '--';
        } else {
            if (filtValLbl) filtValLbl.textContent = U.t('powercalc.filtLblL', 'Indutância (ex: 100u, 10m)');
            const l = parseIndToken(filtVal.value);
            const fc = (r > 0 && l > 0) ? r / (2 * Math.PI * l) : 0;
            const tau = r > 0 ? l / r : 0;
            filtFcOut.textContent = formatFreq(fc);
            filtTauOut.textContent = tau > 0 ? formatTime(tau) : '--';
        }
    }
    if (filtType) filtType.addEventListener('change', calcFilter);
    [filtR, filtVal].forEach(el => { if (el) el.addEventListener('input', calcFilter); });

    // ------------------------------------------------------------------
    // 14. Operational Amplifiers (Op-Amp)
    // ------------------------------------------------------------------
    const opMode = document.getElementById('opMode');
    const opRin = document.getElementById('opRin');
    const opRf = document.getElementById('opRf');
    const opVin = document.getElementById('opVin');
    const opGainOut = document.getElementById('opGainOut');
    const opVoutOut = document.getElementById('opVoutOut');
    const opDbOut = document.getElementById('opDbOut');

    function calcOpAmp() {
        if (!opMode) return;
        const mode = opMode.value;
        const rin = parseResistorToken(opRin.value) || 0;
        const rf = parseResistorToken(opRf.value) || 0;
        const vin = parseFloat(String(opVin.value || '0').trim().replace(',', '.')) || 0;

        let gain = 1;
        if (mode === 'inv') gain = rin > 0 ? -(rf / rin) : 0;
        else if (mode === 'noninv') gain = rin > 0 ? 1 + (rf / rin) : 1;

        const vout = vin * gain;
        const absGain = Math.abs(gain);
        const db = absGain > 0 ? 20 * Math.log10(absGain) : 0;

        opGainOut.textContent = `${formatDecimal(gain, 2)}×`;
        opVoutOut.textContent = `${formatDecimal(vout, 3)} V`;
        opDbOut.textContent = absGain > 0 ? `${formatDecimal(db, 2)} dB` : '--';
    }
    if (opMode) opMode.addEventListener('change', calcOpAmp);
    [opRin, opRf, opVin].forEach(el => { if (el) el.addEventListener('input', calcOpAmp); });

    // ------------------------------------------------------------------
    // 15. NE555 Timer (Astable & Monostable)
    // ------------------------------------------------------------------
    const neMode = document.getElementById('neMode');
    const neR2Wrap = document.getElementById('neR2Wrap');
    const neR1 = document.getElementById('neR1');
    const neR2 = document.getElementById('neR2');
    const neC = document.getElementById('neC');
    const neMainLbl = document.getElementById('neMainLbl');
    const neMainOut = document.getElementById('neMainOut');
    const nePeriodOut = document.getElementById('nePeriodOut');
    const neDutyOut = document.getElementById('neDutyOut');

    function calcNe555() {
        if (!neMode) return;
        const mode = neMode.value;
        const r1 = parseResistorToken(neR1.value) || 0;
        const r2 = parseResistorToken(neR2.value) || 0;
        const c = parseCapToken(neC.value) || 0;

        if (neR2Wrap) neR2Wrap.classList.toggle('d-none', mode === 'mono');

        if (mode === 'mono') {
            if (neMainLbl) neMainLbl.textContent = U.t('powercalc.nePulseLbl', 'Largura do Pulso (T)');
            const pulse = 1.1 * r1 * c;
            neMainOut.textContent = pulse > 0 ? formatTime(pulse) : '--';
            nePeriodOut.textContent = '--';
            neDutyOut.textContent = '--';
            return;
        }

        if (neMainLbl) neMainLbl.textContent = U.t('powercalc.neFreqLbl', 'Frequência de Oscilação');
        const denom = (r1 + 2 * r2) * c;
        if (denom <= 0) {
            neMainOut.textContent = '--';
            nePeriodOut.textContent = '--';
            neDutyOut.textContent = '--';
            return;
        }
        const freq = 1.44 / denom;
        const period = 0.693 * (r1 + 2 * r2) * c;
        const duty = ((r1 + r2) / (r1 + 2 * r2)) * 100;

        neMainOut.textContent = formatFreq(freq);
        nePeriodOut.textContent = formatTime(period);
        neDutyOut.textContent = `${formatDecimal(duty, 1)}%`;
    }
    if (neMode) neMode.addEventListener('change', calcNe555);
    [neR1, neR2, neC].forEach(el => { if (el) el.addEventListener('input', calcNe555); });

    // ------------------------------------------------------------------
    // 16. Air-Core Inductor (Wheeler's Formula)
    // ------------------------------------------------------------------
    const indTurns = document.getElementById('indTurns');
    const indDiam = document.getElementById('indDiam');
    const indLen = document.getElementById('indLen');
    const indUhOut = document.getElementById('indUhOut');
    const indMhOut = document.getElementById('indMhOut');

    function calcInductor() {
        if (!indTurns) return;
        const n = parseNum(indTurns.value);
        const dMm = parseNum(indDiam.value);
        const lMm = parseNum(indLen.value);

        const rMm = dMm / 2;
        const denom = 228.6 * rMm + 254 * lMm; // Wheeler metric: L(uH) = (r^2 * N^2) / (228.6*r + 254*l) -> wait: metric formula with cm or mm:
        // Standard metric Wheeler (r, l in mm): L(µH) = (r^2 * N^2) / (228.6*r + 254*l) is wrong by 10x because 9r+10l in inches -> 1 in = 25.4 mm -> 9*25.4*r_in -> L(uH) = r_in^2 * N^2 / (9*r_in + 10*l_in) = (r_mm^2 * N^2) / (25.4 * (9*r_mm + 10*l_mm))
        const lUh = denom > 0 ? (rMm * rMm * n * n) / (25.4 * (9 * rMm + 10 * lMm)) : 0;

        indUhOut.textContent = `${formatDecimal(lUh, 2)} µH`;
        indMhOut.textContent = `${formatDecimal(lUh / 1000, 4)} mH`;
    }
    [indTurns, indDiam, indLen].forEach(el => { if (el) el.addEventListener('input', calcInductor); });

    onLangChange(() => {
        calcRc();
        calcThermal();
        calcFilter();
        calcOpAmp();
        calcNe555();
        calcInductor();
    });

    calcRc();
    calcThermal();
    calcFilter();
    calcOpAmp();
    calcNe555();
    calcInductor();
})();
