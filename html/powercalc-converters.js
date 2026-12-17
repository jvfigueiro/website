/* ==========================================================================
   jvfigueiro.com - PowerCalc Converters Module
   ========================================================================== */

(function () {
    'use strict';

    const U = window.POWERCALC_UTILS;
    if (!U) return;
    const { t, parseNum, formatDecimal, onLangChange } = U;

    function parseSigned(val) {
        if (val == null) return 0;
        const n = parseFloat(String(val).trim().replace(',', '.'));
        return Number.isFinite(n) ? n : 0;
    }

    // ------------------------------------------------------------------
    // 1. Decibels Converter (dB & dBm)
    // ------------------------------------------------------------------
    const dbMode = document.getElementById('dbMode');
    const dbRefWrap = document.getElementById('dbRefWrap');
    const dbInput1 = document.getElementById('dbInput1');
    const dbInput2 = document.getElementById('dbInput2');
    const dbInput1Lbl = document.getElementById('dbInput1Lbl');
    const dbInput2Lbl = document.getElementById('dbInput2Lbl');
    const dbMainOut = document.getElementById('dbMainOut');
    const dbAux1Out = document.getElementById('dbAux1Out');
    const dbAux2Out = document.getElementById('dbAux2Out');

    function calcDb() {
        if (!dbMode) return;
        const mode = dbMode.value;

        if (mode === 'dbm2mw' || mode === 'mw2dbm') {
            if (dbRefWrap) dbRefWrap.classList.add('d-none');
            if (mode === 'dbm2mw') {
                if (dbInput1Lbl) dbInput1Lbl.textContent = t('powercalc.dbLblDbm', 'Potência (dBm)');
                const dbm = parseSigned(dbInput1.value);
                const mw = Math.pow(10, dbm / 10);
                const w = mw / 1000;
                dbMainOut.textContent = mw >= 1000 ? `${formatDecimal(w, 4)} W` : `${formatDecimal(mw, 4)} mW`;
                dbAux1Out.textContent = `${formatDecimal(mw, 4)} mW`;
                dbAux2Out.textContent = `${formatDecimal(w, 6)} W`;
            } else {
                if (dbInput1Lbl) dbInput1Lbl.textContent = t('powercalc.dbLblMw', 'Potência (mW)');
                const mw = parseNum(dbInput1.value);
                const dbm = mw > 0 ? 10 * Math.log10(mw) : -Infinity;
                dbMainOut.textContent = Number.isFinite(dbm) ? `${formatDecimal(dbm, 2)} dBm` : '--';
                dbAux1Out.textContent = `${formatDecimal(mw, 3)} mW`;
                dbAux2Out.textContent = `${formatDecimal(mw / 1000, 6)} W`;
            }
            return;
        }

        if (dbRefWrap) dbRefWrap.classList.remove('d-none');
        if (dbInput1Lbl) dbInput1Lbl.textContent = t('powercalc.dbLblVal1', 'Valor Medido / Saída');
        if (dbInput2Lbl) dbInput2Lbl.textContent = t('powercalc.dbLblVal2', 'Referência / Entrada');

        const v1 = parseNum(dbInput1.value);
        const v2 = parseNum(dbInput2.value);
        const ratio = (v1 > 0 && v2 > 0) ? v1 / v2 : 0;
        const mult = mode === 'voltage' ? 20 : 10;
        const db = ratio > 0 ? mult * Math.log10(ratio) : 0;

        dbMainOut.textContent = ratio > 0 ? `${formatDecimal(db, 2)} dB` : '--';
        dbAux1Out.textContent = ratio > 0 ? `${formatDecimal(ratio, 4)}×` : '--';
        dbAux2Out.textContent = ratio > 0 ? `${formatDecimal(ratio * 100, 2)}%` : '--';
    }

    if (dbMode) dbMode.addEventListener('change', calcDb);
    [dbInput1, dbInput2].forEach(el => { if (el) el.addEventListener('input', calcDb); });

    // ------------------------------------------------------------------
    // 2. Frequency & Period Converter
    // ------------------------------------------------------------------
    const freqInput = document.getElementById('freqInput');
    const freqUnit = document.getElementById('freqUnit');
    const freqHzOut = document.getElementById('freqHzOut');
    const freqKhzOut = document.getElementById('freqKhzOut');
    const freqMhzOut = document.getElementById('freqMhzOut');
    const freqGhzOut = document.getElementById('freqGhzOut');
    const freqPeriodOut = document.getElementById('freqPeriodOut');
    const freqRpmOut = document.getElementById('freqRpmOut');

    function formatPeriod(sec) {
        if (!Number.isFinite(sec) || sec <= 0) return '--';
        if (sec >= 1) return `${formatDecimal(sec, 4)} s`;
        if (sec >= 1e-3) return `${formatDecimal(sec * 1e3, 4)} ms`;
        if (sec >= 1e-6) return `${formatDecimal(sec * 1e6, 4)} µs`;
        return `${formatDecimal(sec * 1e9, 4)} ns`;
    }

    function calcFreq() {
        if (!freqInput) return;
        const val = parseNum(freqInput.value);
        const mult = parseNum(freqUnit.value) || 1;
        const hz = val * mult;

        freqHzOut.textContent = `${formatDecimal(hz, 4)} Hz`;
        freqKhzOut.textContent = `${formatDecimal(hz / 1e3, 6)} kHz`;
        freqMhzOut.textContent = `${formatDecimal(hz / 1e6, 6)} MHz`;
        freqGhzOut.textContent = `${formatDecimal(hz / 1e9, 9)} GHz`;
        freqPeriodOut.textContent = hz > 0 ? formatPeriod(1 / hz) : '--';
        freqRpmOut.textContent = `${formatDecimal(hz * 60, 2)} RPM`;
    }

    if (freqInput) freqInput.addEventListener('input', calcFreq);
    if (freqUnit) freqUnit.addEventListener('change', calcFreq);

    // ------------------------------------------------------------------
    // 3. RMS, Peak & Peak-to-Peak (Sine Wave)
    // ------------------------------------------------------------------
    const rmsInput = document.getElementById('rmsInput');
    const rmsType = document.getElementById('rmsType');
    const rmsOut = document.getElementById('rmsOut');
    const rmsPeakOut = document.getElementById('rmsPeakOut');
    const rmsPpOut = document.getElementById('rmsPpOut');
    const rmsAvgOut = document.getElementById('rmsAvgOut');

    function calcRms() {
        if (!rmsInput) return;
        const val = parseNum(rmsInput.value);
        const type = rmsType ? rmsType.value : 'rms';

        let vp = 0;
        if (type === 'rms') vp = val * Math.SQRT2;
        else if (type === 'peak') vp = val;
        else if (type === 'pp') vp = val / 2;
        else if (type === 'avg') vp = val * (Math.PI / 2);

        const vrms = vp / Math.SQRT2;
        const vpp = vp * 2;
        const vavg = vp * (2 / Math.PI);

        rmsOut.textContent = `${formatDecimal(vrms, 3)} V`;
        rmsPeakOut.textContent = `${formatDecimal(vp, 3)} V`;
        rmsPpOut.textContent = `${formatDecimal(vpp, 3)} V`;
        rmsAvgOut.textContent = `${formatDecimal(vavg, 3)} V`;
    }

    if (rmsInput) rmsInput.addEventListener('input', calcRms);
    if (rmsType) rmsType.addEventListener('change', calcRms);

    // ------------------------------------------------------------------
    // 4. Analog-to-Digital Converter (ADC)
    // ------------------------------------------------------------------
    const adcBits = document.getElementById('adcBits');
    const adcVref = document.getElementById('adcVref');
    const adcDir = document.getElementById('adcDir');
    const adcValInput = document.getElementById('adcValInput');
    const adcValLbl = document.getElementById('adcValLbl');
    const adcMainOut = document.getElementById('adcMainOut');
    const adcLevelsOut = document.getElementById('adcLevelsOut');
    const adcStepOut = document.getElementById('adcStepOut');

    function calcAdc() {
        if (!adcBits) return;
        const bits = Math.min(Math.max(Math.round(parseNum(adcBits.value)), 1), 32);
        const vref = parseNum(adcVref.value);
        const dir = adcDir ? adcDir.value : 'd2v';
        const val = parseNum(adcValInput.value);

        const levels = Math.pow(2, bits);
        const maxCode = levels - 1;
        const lsbVolts = levels > 0 ? vref / levels : 0;

        adcLevelsOut.textContent = `${formatDecimal(levels, 0)} (0 – ${formatDecimal(maxCode, 0)})`;
        adcStepOut.textContent = lsbVolts >= 0.001
            ? `${formatDecimal(lsbVolts * 1000, 4)} mV`
            : `${formatDecimal(lsbVolts * 1e6, 3)} µV`;

        if (dir === 'd2v') {
            if (adcValLbl) adcValLbl.textContent = t('powercalc.adcLblCode', 'Código Digital');
            const clamped = Math.min(val, maxCode);
            const volts = maxCode > 0 ? (clamped / maxCode) * vref : 0;
            adcMainOut.textContent = `${formatDecimal(volts, 4)} V`;
        } else {
            if (adcValLbl) adcValLbl.textContent = t('powercalc.adcLblVolt', 'Tensão de Entrada (V)');
            const code = vref > 0 ? Math.min(Math.round((val / vref) * maxCode), maxCode) : 0;
            adcMainOut.textContent = `${formatDecimal(code, 0)}`;
        }
    }

    [adcBits, adcDir].forEach(el => { if (el) el.addEventListener('change', calcAdc); });
    [adcVref, adcValInput].forEach(el => { if (el) el.addEventListener('input', calcAdc); });

    // ------------------------------------------------------------------
    // 5. RTD / PT100 / PT1000 Converter (IEC 60751 Callendar-Van Dusen)
    // ------------------------------------------------------------------
    const RTD_A = 3.9083e-3;
    const RTD_B = -5.775e-7;
    const RTD_C = -4.183e-12;

    const rtdType = document.getElementById('rtdType');
    const rtdDir = document.getElementById('rtdDir');
    const rtdInput = document.getElementById('rtdInput');
    const rtdInputLbl = document.getElementById('rtdInputLbl');
    const rtdMainOut = document.getElementById('rtdMainOut');
    const rtdAuxOut = document.getElementById('rtdAuxOut');

    function tempToResistance(tC, r0) {
        if (tC >= 0) {
            return r0 * (1 + RTD_A * tC + RTD_B * tC * tC);
        }
        return r0 * (1 + RTD_A * tC + RTD_B * tC * tC + RTD_C * (tC - 100) * Math.pow(tC, 3));
    }

    function resistanceToTemp(r, r0) {
        if (r >= r0) {
            const disc = RTD_A * RTD_A - 4 * RTD_B * (1 - r / r0);
            if (disc < 0) return NaN;
            return (-RTD_A + Math.sqrt(disc)) / (2 * RTD_B);
        }
        // Newton-Raphson for T < 0°C
        let tGuess = (r / r0 - 1) / RTD_A;
        for (let i = 0; i < 12; i++) {
            const f = tempToResistance(tGuess, r0) - r;
            const df = r0 * (RTD_A + 2 * RTD_B * tGuess + RTD_C * (4 * Math.pow(tGuess, 3) - 300 * tGuess * tGuess));
            if (Math.abs(df) < 1e-12) break;
            tGuess -= f / df;
        }
        return tGuess;
    }

    function calcRtd() {
        if (!rtdType) return;
        const r0 = parseNum(rtdType.value) || 100;
        const dir = rtdDir ? rtdDir.value : 't2r';
        const val = parseSigned(rtdInput.value);

        if (dir === 't2r') {
            if (rtdInputLbl) rtdInputLbl.textContent = t('powercalc.rtdLblTemp', 'Temperatura (°C)');
            const tClamped = Math.max(-200, Math.min(850, val));
            const ohms = tempToResistance(tClamped, r0);
            const tF = (tClamped * 9) / 5 + 32;
            rtdMainOut.textContent = `${formatDecimal(ohms, 2)} Ω`;
            rtdAuxOut.textContent = `${formatDecimal(tF, 1)} °F`;
        } else {
            if (rtdInputLbl) rtdInputLbl.textContent = t('powercalc.rtdLblRes', 'Resistência (Ω)');
            const tempC = resistanceToTemp(Math.max(1, val), r0);
            if (!Number.isFinite(tempC)) {
                rtdMainOut.textContent = '--';
                rtdAuxOut.textContent = '--';
                return;
            }
            const tempF = (tempC * 9) / 5 + 32;
            rtdMainOut.textContent = `${formatDecimal(tempC, 2)} °C`;
            rtdAuxOut.textContent = `${formatDecimal(tempF, 2)} °F`;
        }
    }

    [rtdType, rtdDir].forEach(el => { if (el) el.addEventListener('change', calcRtd); });
    if (rtdInput) rtdInput.addEventListener('input', calcRtd);

    onLangChange(() => {
        calcDb();
        calcFreq();
        calcRms();
        calcAdc();
        calcRtd();
    });

    calcDb();
    calcFreq();
    calcRms();
    calcAdc();
    calcRtd();
})();
