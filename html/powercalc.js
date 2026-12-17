/* ==========================================================================
   jvfigueiro.com - PowerCalc Multi-Purpose Power Calculator (/projects/powercalc)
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

    // ------------------------------------------------------------------
    // Tabs Switching
    // ------------------------------------------------------------------
    const tabBtns = document.querySelectorAll('[data-calc-tab]');
    const panels = {
        psu: document.getElementById('panel-psu'),
        ups: document.getElementById('panel-ups'),
        charger: document.getElementById('panel-charger')
    };

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-calc-tab');
            tabBtns.forEach(b => {
                const isActive = b === btn;
                b.classList.toggle('active', isActive);
                b.setAttribute('aria-selected', String(isActive));
            });
            Object.entries(panels).forEach(([key, panel]) => {
                if (panel) panel.classList.toggle('d-none', key !== target);
            });
        });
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
    const PSU_TIERS = [400, 450, 500, 550, 650, 750, 850, 1000, 1200, 1500, 1600];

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
            if (psuCpuPreset.value !== 'custom') {
                psuCpuWatt.value = psuCpuPreset.value;
            }
            calcPsu();
        });
        psuCpuWatt.addEventListener('input', () => {
            psuCpuPreset.value = 'custom';
            calcPsu();
        });
    }

    if (psuGpuPreset && psuGpuWatt) {
        psuGpuPreset.addEventListener('change', () => {
            if (psuGpuPreset.value !== 'custom') {
                psuGpuWatt.value = psuGpuPreset.value;
            }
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
    // 2. UPS Estimator (VA -> Watts)
    // ------------------------------------------------------------------
    const upsVaInput = document.getElementById('upsVaInput');
    const upsPfSelect = document.getElementById('upsPfSelect');
    const upsPfCustomWrap = document.getElementById('upsPfCustomWrap');
    const upsPfCustomInput = document.getElementById('upsPfCustomInput');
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
        const va = parseNum(upsVaInput.value);
        const pf = getUpsPf();
        const watts = va * pf;
        const safeWatts = watts * 0.8;

        upsWattsOut.textContent = `${formatDecimal(watts, 1)} W`;
        upsFormulaOut.textContent = `${formatDecimal(va, 0)} VA × ${formatDecimal(pf, 2)} = ${formatDecimal(watts, 1)} W`;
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
            calcUps();
        });
    }
    if (upsPfCustomInput) {
        upsPfCustomInput.addEventListener('input', calcUps);
    }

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
        const v = parseNum(chargerVoltInput.value);
        const a = parseNum(chargerAmpInput.value);
        const watts = v * a;

        const commercial = watts > 0
            ? (COMMERCIAL_ADAPTERS.find(w => w >= Math.floor(watts)) || Math.ceil(watts))
            : 0;

        chargerWattsOut.textContent = `${formatDecimal(watts, 2)} W`;
        chargerFormulaOut.textContent = `${formatDecimal(v, 2)} V × ${formatDecimal(a, 2)} A = ${formatDecimal(watts, 2)} W`;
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

    // Re-render localized strings/numbers on language change
    window.addEventListener('languagechange', () => {
        calcPsu();
        calcUps();
        calcCharger();
    });

    // Initial calculations
    calcPsu();
    calcUps();
    calcCharger();
})();
