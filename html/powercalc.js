/* ==========================================================================
   jvfigueiro.com - PowerCalc Core, Navigation & Energy Calculators
   ========================================================================== */

(function () {
    'use strict';

    const t = (key, fallback) => {
        if (window.SITE_I18N) {
            const val = window.SITE_I18N.t(key);
            if (val && val !== key) return val;
        }
        return fallback;
    };

    const getLang = () => (window.SITE_I18N ? window.SITE_I18N.currentLang : (localStorage.getItem('site_lang') || 'pt'));

    function parseNum(val) {
        if (val == null) return 0;
        const normalized = String(val).trim().replace(',', '.');
        const num = parseFloat(normalized);
        return Number.isFinite(num) && num >= 0 ? num : 0;
    }

    function formatDecimal(num, maxDecimals) {
        const locale = getLang() === 'en' ? 'en-US' : 'pt-BR';
        return num.toLocaleString(locale, {
            minimumFractionDigits: 0,
            maximumFractionDigits: maxDecimals ?? 2
        });
    }

    const langCallbacks = [];
    function onLangChange(fn) {
        if (typeof fn === 'function') langCallbacks.push(fn);
    }

    window.POWERCALC_UTILS = {
        t,
        getLang,
        parseNum,
        formatDecimal,
        onLangChange
    };

    // ------------------------------------------------------------------
    // 2-Level Category & Sub-Tab Navigation
    // ------------------------------------------------------------------
    const catBtns = document.querySelectorAll('[data-calc-cat]');
    const subTabGroups = document.querySelectorAll('[data-subtabs-for]');
    const tabBtns = document.querySelectorAll('[data-calc-tab]');
    const allPanels = document.querySelectorAll('.calc-panel[id^="panel-"]');

    function activateTool(toolId) {
        tabBtns.forEach(b => {
            const isActive = b.getAttribute('data-calc-tab') === toolId;
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-selected', String(isActive));
        });
        allPanels.forEach(panel => {
            panel.classList.toggle('d-none', panel.id !== `panel-${toolId}`);
        });
    }

    function activateCategory(catId) {
        catBtns.forEach(b => {
            const isActive = b.getAttribute('data-calc-cat') === catId;
            b.classList.toggle('active', isActive);
            b.setAttribute('aria-selected', String(isActive));
        });

        let firstTool = null;
        subTabGroups.forEach(group => {
            const match = group.getAttribute('data-subtabs-for') === catId;
            group.classList.toggle('d-none', !match);
            if (match) {
                const activeSub = group.querySelector('[data-calc-tab].active') || group.querySelector('[data-calc-tab]');
                if (activeSub) firstTool = activeSub.getAttribute('data-calc-tab');
            }
        });

        if (firstTool) activateTool(firstTool);
    }

    catBtns.forEach(btn => {
        btn.addEventListener('click', () => activateCategory(btn.getAttribute('data-calc-cat')));
    });

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => activateTool(btn.getAttribute('data-calc-tab')));
    });

    // ------------------------------------------------------------------
    // Help Info Boxes (?)
    // ------------------------------------------------------------------
    document.querySelectorAll('[data-help-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-help-target');
            const box = document.getElementById(targetId);
            if (!box) return;
            const isHidden = box.classList.toggle('d-none');
            btn.setAttribute('aria-expanded', String(!isHidden));
        });
    });

    // ------------------------------------------------------------------
    // 1. PSU Calculator
    // ------------------------------------------------------------------
    const PSU_TIERS = [200, 250, 300, 350, 400, 450, 500, 550, 650, 750, 850, 1000, 1200, 1500, 1600];

    const psuCpuPreset = document.getElementById('psuCpuPreset');
    const psuCpuWatt = document.getElementById('psuCpuWatt');
    const psuGpuPreset = document.getElementById('psuGpuPreset');
    const psuGpuWatt = document.getElementById('psuGpuWatt');
    const psuBoardWatt = document.getElementById('psuBoardWatt');
    const psuRamCount = document.getElementById('psuRamCount');
    const psuSsdCount = document.getElementById('psuSsdCount');
    const psuHddCount = document.getElementById('psuHddCount');
    const psuFanCount = document.getElementById('psuFanCount');
    const psuCoolerWatt = document.getElementById('psuCoolerWatt');
    const psuMargin = document.getElementById('psuMargin');

    const psuRecommendedOut = document.getElementById('psuRecommendedOut');
    const psuPeakOut = document.getElementById('psuPeakOut');
    const psuMinOut = document.getElementById('psuMinOut');
    const psuLoadOut = document.getElementById('psuLoadOut');

    function calcPsu() {
        if (!psuCpuWatt) return;
        const cpu = parseNum(psuCpuWatt.value);
        const gpu = parseNum(psuGpuWatt.value);
        const board = parseNum(psuBoardWatt.value);
        const ram = parseNum(psuRamCount.value) * 4;
        const ssd = parseNum(psuSsdCount.value) * 5;
        const hdd = parseNum(psuHddCount.value) * 10;
        const fans = parseNum(psuFanCount.value) * 4;
        const cooler = parseNum(psuCoolerWatt.value);
        const margin = parseNum(psuMargin.value) || 1.25;

        const peak = Math.round(cpu + gpu + board + ram + ssd + hdd + fans + cooler);
        const minWithMargin = Math.ceil(peak * margin);
        const recommended = PSU_TIERS.find(w => w >= minWithMargin) || Math.ceil(minWithMargin / 100) * 100;
        const loadPct = recommended > 0 ? Math.round((peak / recommended) * 100) : 0;

        psuPeakOut.textContent = `${peak} W`;
        psuMinOut.textContent = `${minWithMargin} W`;
        psuRecommendedOut.textContent = `${recommended} W`;
        psuLoadOut.textContent = `${loadPct}%`;
    }

    if (psuCpuPreset && psuCpuWatt) {
        psuCpuPreset.addEventListener('change', () => {
            if (psuCpuPreset.value !== 'custom') psuCpuWatt.value = psuCpuPreset.value;
            calcPsu();
        });
        psuCpuWatt.addEventListener('input', () => {
            psuCpuPreset.value = 'custom';
            calcPsu();
        });
    }

    if (psuGpuPreset && psuGpuWatt) {
        psuGpuPreset.addEventListener('change', () => {
            if (psuGpuPreset.value !== 'custom') psuGpuWatt.value = psuGpuPreset.value;
            calcPsu();
        });
        psuGpuWatt.addEventListener('input', () => {
            psuGpuPreset.value = 'custom';
            calcPsu();
        });
    }

    [psuBoardWatt, psuRamCount, psuSsdCount, psuHddCount, psuFanCount, psuCoolerWatt, psuMargin].forEach(el => {
        if (el) {
            el.addEventListener('input', calcPsu);
            el.addEventListener('change', calcPsu);
        }
    });

    // ------------------------------------------------------------------
    // 2. UPS Estimator (VA -> Watts) + Autonomy & Battery Sizing
    // ------------------------------------------------------------------
    const upsVaInput = document.getElementById('upsVaInput');
    const upsPfSelect = document.getElementById('upsPfSelect');
    const upsPfCustomWrap = document.getElementById('upsPfCustomWrap');
    const upsPfCustomInput = document.getElementById('upsPfCustomInput');
    const upsPfWarningBox = document.getElementById('upsPfWarningBox');
    const upsWattsOut = document.getElementById('upsWattsOut');
    const upsFormulaOut = document.getElementById('upsFormulaOut');
    const upsKvaOut = document.getElementById('upsKvaOut');
    const upsKwOut = document.getElementById('upsKwOut');
    const upsSafeOut = document.getElementById('upsSafeOut');
    const upsPfOut = document.getElementById('upsPfOut');
    const upsPresetChips = document.querySelectorAll('[data-ups-va]');

    function getUpsPf() {
        if (upsPfSelect && upsPfSelect.value === 'custom') {
            const custom = parseNum(upsPfCustomInput ? upsPfCustomInput.value : 0);
            return Math.min(Math.max(custom, 0), 1);
        }
        return parseNum(upsPfSelect ? upsPfSelect.value : 0.5) || 0.5;
    }

    function calcUps() {
        if (!upsVaInput) return;
        const va = parseNum(upsVaInput.value);
        const pf = getUpsPf();
        const watts = va * pf;
        const safeWatts = watts * 0.8;

        const formulaPrefix = t('powercalc.formulaPrefix', 'Fórmula');
        upsWattsOut.textContent = `${formatDecimal(watts, 1)} W`;
        upsFormulaOut.textContent = `${formulaPrefix}: ${formatDecimal(va, 0)} VA × ${formatDecimal(pf, 2)} = ${formatDecimal(watts, 1)} W`;
        if (upsKvaOut) upsKvaOut.textContent = `${formatDecimal(va / 1000, 3)} kVA`;
        if (upsKwOut) upsKwOut.textContent = `${formatDecimal(watts / 1000, 3)} kW`;
        upsSafeOut.textContent = `${formatDecimal(safeWatts, 1)} W`;
        upsPfOut.textContent = pf.toLocaleString(getLang() === 'en' ? 'en-US' : 'pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    upsPresetChips.forEach(chip => {
        chip.addEventListener('click', () => {
            upsPresetChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            upsVaInput.value = chip.getAttribute('data-ups-va');
            calcUps();
        });
    });

    if (upsVaInput) {
        upsVaInput.addEventListener('input', () => {
            const val = String(parseNum(upsVaInput.value));
            upsPresetChips.forEach(c => c.classList.toggle('active', c.getAttribute('data-ups-va') === val));
            calcUps();
        });
    }
    if (upsPfSelect) {
        upsPfSelect.addEventListener('change', () => {
            const isCustom = upsPfSelect.value === 'custom';
            if (upsPfCustomWrap) upsPfCustomWrap.classList.toggle('d-none', !isCustom);
            if (upsPfWarningBox) upsPfWarningBox.classList.toggle('d-none', upsPfSelect.value !== '0.5');
            calcUps();
        });
    }
    if (upsPfCustomInput) upsPfCustomInput.addEventListener('input', calcUps);

    // 2B. UPS Autonomy Estimator
    const upsLoadWatts = document.getElementById('upsLoadWatts');
    const upsBattVolt = document.getElementById('upsBattVolt');
    const upsBattAh = document.getElementById('upsBattAh');
    const upsBattCount = document.getElementById('upsBattCount');
    const upsInvEff = document.getElementById('upsInvEff');
    const upsAutonomyOut = document.getElementById('upsAutonomyOut');
    const upsEnergyWhOut = document.getElementById('upsEnergyWhOut');
    const upsCurrentDrawOut = document.getElementById('upsCurrentDrawOut');

    function formatDuration(hours) {
        if (!Number.isFinite(hours) || hours <= 0) return '0 min';
        const totalMin = Math.round(hours * 60);
        const h = Math.floor(totalMin / 60);
        const m = totalMin % 60;
        if (h === 0) return `${m} min`;
        if (m === 0) return `${h}h`;
        return `${h}h ${m}min`;
    }

    function calcAutonomy() {
        if (!upsLoadWatts) return;
        const load = parseNum(upsLoadWatts.value);
        const v = parseNum(upsBattVolt.value) || 12;
        const ah = parseNum(upsBattAh.value);
        const count = Math.max(1, Math.round(parseNum(upsBattCount.value) || 1));
        const eff = parseNum(upsInvEff.value) || 0.85;
        // Usable depth of discharge (~80% for lead-acid/AGM typical UPS)
        const totalWh = v * ah * count;
        const usableWh = totalWh * 0.8 * eff;
        const hours = load > 0 ? usableWh / load : 0;
        const dcAmps = (v * count) > 0 ? (load / eff) / (v * count) : 0;

        upsAutonomyOut.textContent = formatDuration(hours);
        upsEnergyWhOut.textContent = `${formatDecimal(usableWh, 0)} Wh (${formatDecimal(totalWh, 0)} Wh nominal)`;
        upsCurrentDrawOut.textContent = `${formatDecimal(dcAmps, 1)} A`;
    }

    [upsLoadWatts, upsBattVolt, upsBattAh, upsBattCount, upsInvEff].forEach(el => {
        if (el) {
            el.addEventListener('input', calcAutonomy);
            el.addEventListener('change', calcAutonomy);
        }
    });

    // 2C. Battery Bank Sizing
    const battTargetLoad = document.getElementById('battTargetLoad');
    const battTargetMinutes = document.getElementById('battTargetMinutes');
    const battSysVolt = document.getElementById('battSysVolt');
    const battDod = document.getElementById('battDod');
    const battReqAhOut = document.getElementById('battReqAhOut');
    const battReqWhOut = document.getElementById('battReqWhOut');
    const battSuggestOut = document.getElementById('battSuggestOut');

    const COMMON_AH = [7, 9, 12, 18, 24, 36, 45, 60, 70, 100, 120, 150, 200, 240];

    function calcBatterySizing() {
        if (!battTargetLoad) return;
        const load = parseNum(battTargetLoad.value);
        const mins = parseNum(battTargetMinutes.value);
        const sysV = parseNum(battSysVolt.value) || 12;
        const dod = parseNum(battDod.value) || 0.8;
        const invEff = 0.85;

        const hours = mins / 60;
        const netWh = load * hours;
        const grossWh = (dod > 0 && invEff > 0) ? netWh / (dod * invEff) : 0;
        const reqAh = sysV > 0 ? grossWh / sysV : 0;
        const commercialAh = reqAh > 0 ? (COMMON_AH.find(a => a >= Math.ceil(reqAh)) || Math.ceil(reqAh)) : 0;

        battReqAhOut.textContent = `${formatDecimal(reqAh, 1)} Ah`;
        battReqWhOut.textContent = `${formatDecimal(grossWh, 0)} Wh`;
        battSuggestOut.textContent = commercialAh > 0 ? `${sysV}V / ${commercialAh} Ah` : '--';
    }

    [battTargetLoad, battTargetMinutes, battSysVolt, battDod].forEach(el => {
        if (el) {
            el.addEventListener('input', calcBatterySizing);
            el.addEventListener('change', calcBatterySizing);
        }
    });

    // ------------------------------------------------------------------
    // 3. Charger / Power Adapter Calculator (V x A -> W)
    // ------------------------------------------------------------------
    const COMMERCIAL_ADAPTERS = [5, 10, 12, 15, 18, 20, 25, 30, 33, 45, 65, 67, 90, 100, 120, 135, 150, 180, 200, 240, 300];

    const chargerVoltInput = document.getElementById('chargerVoltInput');
    const chargerAmpInput = document.getElementById('chargerAmpInput');
    const chargerWattsOut = document.getElementById('chargerWattsOut');
    const chargerFormulaOut = document.getElementById('chargerFormulaOut');
    const chargerCommercialOut = document.getElementById('chargerCommercialOut');
    const chargerClassOut = document.getElementById('chargerClassOut');
    const chargerPresetChips = document.querySelectorAll('[data-ch-v]');

    function calcCharger() {
        if (!chargerVoltInput) return;
        const v = parseNum(chargerVoltInput.value);
        const a = parseNum(chargerAmpInput.value);
        const watts = v * a;

        const commercial = watts > 0
            ? (COMMERCIAL_ADAPTERS.find(w => w >= Math.floor(watts)) || Math.ceil(watts))
            : 0;

        const formulaPrefix = t('powercalc.formulaPrefix', 'Fórmula');
        chargerWattsOut.textContent = `${formatDecimal(watts, 2)} W`;
        chargerFormulaOut.textContent = `${formulaPrefix}: ${formatDecimal(v, 2)} V × ${formatDecimal(a, 2)} A = ${formatDecimal(watts, 2)} W`;
        chargerCommercialOut.textContent = `${commercial} W`;

        if (watts === 0) {
            chargerClassOut.textContent = '--';
        } else if (watts <= 12) {
            chargerClassOut.textContent = t('powercalc.chClassStd', 'Carregamento padrão');
        } else if (watts <= 35) {
            chargerClassOut.textContent = t('powercalc.chClassFast', 'Fast Charge — Celular / Tablet');
        } else if (watts <= 100) {
            chargerClassOut.textContent = t('powercalc.chClassLaptop', 'Notebook / USB-C PD');
        } else {
            chargerClassOut.textContent = t('powercalc.chClassHigh', 'Notebook Workstation / Gamer');
        }
    }

    chargerPresetChips.forEach(chip => {
        chip.addEventListener('click', () => {
            chargerPresetChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            chargerVoltInput.value = chip.getAttribute('data-ch-v');
            chargerAmpInput.value = chip.getAttribute('data-ch-a');
            calcCharger();
        });
    });

    [chargerVoltInput, chargerAmpInput].forEach(el => {
        if (el) {
            el.addEventListener('input', () => {
                chargerPresetChips.forEach(c => c.classList.remove('active'));
                calcCharger();
            });
        }
    });

    // ------------------------------------------------------------------
    // 4. Energy Consumption & Electricity Cost
    // ------------------------------------------------------------------
    const consWatts = document.getElementById('consWatts');
    const consHoursDay = document.getElementById('consHoursDay');
    const consDaysMonth = document.getElementById('consDaysMonth');
    const consTariff = document.getElementById('consTariff');
    const consDailyKwhOut = document.getElementById('consDailyKwhOut');
    const consMonthlyKwhOut = document.getElementById('consMonthlyKwhOut');
    const consMonthlyCostOut = document.getElementById('consMonthlyCostOut');
    const consYearlyCostOut = document.getElementById('consYearlyCostOut');

    function calcConsumption() {
        if (!consWatts) return;
        const w = parseNum(consWatts.value);
        const h = Math.min(parseNum(consHoursDay.value), 24);
        const d = Math.min(parseNum(consDaysMonth.value), 31);
        const tariff = parseNum(consTariff.value);

        const dailyKwh = (w * h) / 1000;
        const monthlyKwh = dailyKwh * d;
        const monthlyCost = monthlyKwh * tariff;
        const yearlyCost = monthlyCost * 12;

        const currency = getLang() === 'en' ? '$' : 'R$';
        consMonthlyCostOut.textContent = `${currency} ${formatDecimal(monthlyCost, 2)}`;
        consDailyKwhOut.textContent = `${formatDecimal(dailyKwh, 2)} kWh`;
        consMonthlyKwhOut.textContent = `${formatDecimal(monthlyKwh, 2)} kWh`;
        consYearlyCostOut.textContent = `${currency} ${formatDecimal(yearlyCost, 2)}`;
    }

    [consWatts, consHoursDay, consDaysMonth, consTariff].forEach(el => {
        if (el) el.addEventListener('input', calcConsumption);
    });

    // Re-render localized strings/numbers on language change
    window.addEventListener('languagechange', () => {
        calcPsu();
        calcUps();
        calcAutonomy();
        calcBatterySizing();
        calcCharger();
        calcConsumption();
        langCallbacks.forEach(fn => fn());
    });

    // Initial calculations
    calcPsu();
    calcUps();
    calcAutonomy();
    calcBatterySizing();
    calcCharger();
    calcConsumption();
})();
