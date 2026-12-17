/* ==========================================================================
   jvfigueiro.com - PowerCalc Cameras & Video Surveillance Calculators
   ========================================================================== */

(function () {
    'use strict';

    const U = window.POWERCALC_UTILS;
    if (!U) return;
    const { t, parseNum, formatDecimal, onLangChange } = U;

    const COMMERCIAL_HDS_GB = [500, 1000, 2000, 3000, 4000, 6000, 8000, 10000, 12000, 14000, 16000, 18000, 20000, 24000, 32000, 48000, 64000];
    const COMMERCIAL_SDS_GB = [16, 32, 64, 128, 256, 512, 1000, 2000];

    function getModeHours(radios, customInput) {
        let mode = '24';
        radios.forEach(r => { if (r.checked) mode = r.value; });
        if (mode === 'custom') return Math.min(Math.max(parseNum(customInput ? customInput.value : 0), 0), 24);
        return parseNum(mode) || 24;
    }

    function formatStorageGb(gb) {
        if (gb >= 1000) return `${formatDecimal(gb / 1000, 2)} TB`;
        return `${formatDecimal(gb, 1)} GB`;
    }

    function formatCommercialGb(gb) {
        if (gb >= 1000) return `${gb / 1000} TB`;
        return `${gb} GB`;
    }

    function bindStoragePair(cfg) {
        const capCams = document.getElementById(cfg.capCams);
        const capDays = document.getElementById(cfg.capDays);
        const capRadios = document.querySelectorAll(`input[name="${cfg.capModeName}"]`);
        const capHoursWrap = document.getElementById(cfg.capHoursWrap);
        const capHours = document.getElementById(cfg.capHours);
        const capPreset = document.getElementById(cfg.capPreset);
        const capBitrate = document.getElementById(cfg.capBitrate);
        const capOut = document.getElementById(cfg.capOut);
        const capSuggest = document.getElementById(cfg.capSuggest);
        const capBw = document.getElementById(cfg.capBw);

        const retCams = document.getElementById(cfg.retCams);
        const retCap = document.getElementById(cfg.retCap);
        const retRadios = document.querySelectorAll(`input[name="${cfg.retModeName}"]`);
        const retHoursWrap = document.getElementById(cfg.retHoursWrap);
        const retHours = document.getElementById(cfg.retHours);
        const retPreset = document.getElementById(cfg.retPreset);
        const retBitrate = document.getElementById(cfg.retBitrate);
        const retDaysOut = document.getElementById(cfg.retDaysOut);
        const retDailyGb = document.getElementById(cfg.retDailyGb);
        const retBw = document.getElementById(cfg.retBw);

        function calcCap() {
            if (!capCams) return;
            const cams = Math.max(0, Math.round(parseNum(capCams.value)));
            const days = parseNum(capDays.value);
            const hours = getModeHours(capRadios, capHours);
            const kbps = parseNum(capBitrate.value);

            const gbPerDay = (cams * kbps * hours * 3600) / 8000000;
            const totalGb = gbPerDay * days;
            const suggestedGb = totalGb > 0
                ? (cfg.tiersGb.find(g => g >= totalGb) || Math.ceil(totalGb / 1000) * 1000)
                : 0;
            const totalMbps = (cams * kbps) / 1000;

            capOut.textContent = formatStorageGb(totalGb);
            capSuggest.textContent = suggestedGb > 0 ? formatCommercialGb(suggestedGb) : '--';
            capBw.textContent = `${formatDecimal(totalMbps, 2)} Mbps`;
        }

        function calcRet() {
            if (!retCams) return;
            const cams = Math.max(0, Math.round(parseNum(retCams.value)));
            const rawCap = parseNum(retCap.value);
            const totalGb = cfg.retUnit === 'tb' ? rawCap * 1000 : rawCap;
            const hours = getModeHours(retRadios, retHours);
            const kbps = parseNum(retBitrate.value);

            const gbPerDay = (cams * kbps * hours * 3600) / 8000000;
            const days = gbPerDay > 0 ? totalGb / gbPerDay : 0;
            const totalMbps = (cams * kbps) / 1000;

            const daysLabel = t('powercalc.daysUnit', 'dias');
            retDaysOut.textContent = `${formatDecimal(days, 1)} ${daysLabel}`;
            retDailyGb.textContent = `${formatDecimal(gbPerDay, 2)} GB/dia`;
            retBw.textContent = `${formatDecimal(totalMbps, 2)} Mbps`;
        }

        capRadios.forEach(r => {
            r.addEventListener('change', () => {
                if (capHoursWrap) capHoursWrap.classList.toggle('d-none', r.value !== 'custom' || !r.checked);
                calcCap();
            });
        });
        if (capPreset && capBitrate) {
            capPreset.addEventListener('change', () => {
                if (capPreset.value !== 'custom') capBitrate.value = capPreset.value;
                calcCap();
            });
            capBitrate.addEventListener('input', () => {
                capPreset.value = 'custom';
                calcCap();
            });
        }
        [capCams, capDays, capHours].forEach(el => { if (el) el.addEventListener('input', calcCap); });

        retRadios.forEach(r => {
            r.addEventListener('change', () => {
                if (retHoursWrap) retHoursWrap.classList.toggle('d-none', r.value !== 'custom' || !r.checked);
                calcRet();
            });
        });
        if (retPreset && retBitrate) {
            retPreset.addEventListener('change', () => {
                if (retPreset.value !== 'custom') retBitrate.value = retPreset.value;
                calcRet();
            });
            retBitrate.addEventListener('input', () => {
                retPreset.value = 'custom';
                calcRet();
            });
        }
        [retCams, retCap, retHours].forEach(el => { if (el) el.addEventListener('input', calcRet); });

        onLangChange(() => { calcCap(); calcRet(); });
        calcCap();
        calcRet();
    }

    // 1. HD (DVR/NVR)
    bindStoragePair({
        tiersGb: COMMERCIAL_HDS_GB,
        retUnit: 'tb',
        capCams: 'hddCapCams',
        capDays: 'hddCapDays',
        capModeName: 'hddCapMode',
        capHoursWrap: 'hddCapHoursWrap',
        capHours: 'hddCapHours',
        capPreset: 'hddCapBitratePreset',
        capBitrate: 'hddCapBitrate',
        capOut: 'hddCapTbOut',
        capSuggest: 'hddCapSuggestOut',
        capBw: 'hddCapBwOut',
        retCams: 'hddRetCams',
        retCap: 'hddRetTb',
        retModeName: 'hddRetMode',
        retHoursWrap: 'hddRetHoursWrap',
        retHours: 'hddRetHours',
        retPreset: 'hddRetBitratePreset',
        retBitrate: 'hddRetBitrate',
        retDaysOut: 'hddRetDaysOut',
        retDailyGb: 'hddRetDailyGbOut',
        retBw: 'hddRetBwOut'
    });

    // 2. Cartão microSD (Câmera IP)
    bindStoragePair({
        tiersGb: COMMERCIAL_SDS_GB,
        retUnit: 'gb',
        capCams: 'sdCapCams',
        capDays: 'sdCapDays',
        capModeName: 'sdCapMode',
        capHoursWrap: 'sdCapHoursWrap',
        capHours: 'sdCapHours',
        capPreset: 'sdCapBitratePreset',
        capBitrate: 'sdCapBitrate',
        capOut: 'sdCapGbOut',
        capSuggest: 'sdCapSuggestOut',
        capBw: 'sdCapBwOut',
        retCams: 'sdRetCams',
        retCap: 'sdRetGb',
        retModeName: 'sdRetMode',
        retHoursWrap: 'sdRetHoursWrap',
        retHours: 'sdRetHours',
        retPreset: 'sdRetBitratePreset',
        retBitrate: 'sdRetBitrate',
        retDaysOut: 'sdRetDaysOut',
        retDailyGb: 'sdRetDailyGbOut',
        retBw: 'sdRetBwOut'
    });

    // 3. Cable Voltage Drop Calculator (DC Round-trip)
    const vdropVoltage = document.getElementById('vdropVoltage');
    const vdropCurrent = document.getElementById('vdropCurrent');
    const vdropDistance = document.getElementById('vdropDistance');
    const vdropGauge = document.getElementById('vdropGauge');
    const vdropMaterial = document.getElementById('vdropMaterial');

    const vdropEndVoltOut = document.getElementById('vdropEndVoltOut');
    const vdropLossVoltOut = document.getElementById('vdropLossVoltOut');
    const vdropLossPctOut = document.getElementById('vdropLossPctOut');
    const vdropStatusOut = document.getElementById('vdropStatusOut');

    function calcVoltageDrop() {
        if (!vdropVoltage) return;
        const v = parseNum(vdropVoltage.value);
        const i = parseNum(vdropCurrent.value);
        const d = parseNum(vdropDistance.value);
        const areaMm2 = parseNum(vdropGauge.value) || 1.5;
        const rho = parseNum(vdropMaterial.value) || 0.0172;

        const resistance = (rho * 2 * d) / areaMm2;
        const dropV = i * resistance;
        const endV = Math.max(0, v - dropV);
        const dropPct = v > 0 ? (dropV / v) * 100 : 0;

        vdropEndVoltOut.textContent = `${formatDecimal(endV, 2)} V`;
        vdropLossVoltOut.textContent = `${formatDecimal(dropV, 2)} V`;
        vdropLossPctOut.textContent = `${formatDecimal(dropPct, 1)}%`;

        if (dropPct <= 5) {
            vdropStatusOut.textContent = t('powercalc.vdropOk', 'Dentro do ideal (≤ 5%)');
            vdropStatusOut.className = 'text-success fw-bold';
        } else if (dropPct <= 10) {
            vdropStatusOut.textContent = t('powercalc.vdropWarn', 'Atenção (5% a 10%)');
            vdropStatusOut.className = 'text-warning fw-bold';
        } else {
            vdropStatusOut.textContent = t('powercalc.vdropCrit', 'Crítico (> 10%) — aumente a bitola');
            vdropStatusOut.className = 'text-danger fw-bold';
        }
    }

    [vdropVoltage, vdropCurrent, vdropDistance, vdropGauge, vdropMaterial].forEach(el => {
        if (el) {
            el.addEventListener('input', calcVoltageDrop);
            el.addEventListener('change', calcVoltageDrop);
        }
    });

    onLangChange(calcVoltageDrop);
    calcVoltageDrop();
})();
