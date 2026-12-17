// -----------------------------
// Config (replace with real values)
// -----------------------------
const BUSINESS = {
    phoneDisplay: "(559) 495-8034",
    phoneTel: "+15594958034",
    smsNumber: "+15594958034",
    email: "will@bigbrosdumpster.com",
    googleReviewUrl: "https://g.page/r/CXZ1QsLG5e_dEBM/review"
};

// -----------------------------
// Helpers
// -----------------------------
const _qS = (sel, root = document) => root.querySelector(sel);
const _qSA = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function setBusinessLinks() {
    const phoneText = BUSINESS.phoneDisplay;
    const tel = `tel:${BUSINESS.phoneTel}`;
    const sms = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent('Hi Big Bros — I need a dumpster quote. ZIP: ')}`;

    ["topPhone", "callCta", "callSide", "callSticky", "modalCall"].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.href = tel; }
    });
    ["textCta", "textSide", "textSticky", "modalText"].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.href = sms; }
    });
    // Google review links: id (legacy) or data-review-link (multiple per page)
    _qSA('#googleReviewBtn, [data-review-link]').forEach(el => { el.href = BUSINESS.googleReviewUrl; });
}

// -----------------------------
// Mobile menu
// -----------------------------
const menuBtn = _qS("#menuBtn");
const mobileMenu = _qS("#mobileMenu");
if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
        const open = mobileMenu.classList.toggle("hidden") === false;
        menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    // Close on link tap
    _qSA("a,button", mobileMenu).forEach(el => {
        el.addEventListener("click", () => mobileMenu.classList.add("hidden"));
    });
}

// -----------------------------
// Quote modal
// -----------------------------
const quoteModal = _qS("#quoteModal");
function openModal() { quoteModal?.classList.remove("hidden"); }
function closeModal() { quoteModal?.classList.add("hidden"); }

_qS("#openQuote")?.addEventListener("click", openModal);
_qS("#openQuoteMobile")?.addEventListener("click", openModal);
_qS("#quoteSticky")?.addEventListener("click", openModal);
_qSA('[data-close]', quoteModal || document).forEach(el => el.addEventListener('click', closeModal));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
_qS("#modalGo")?.addEventListener("click", () => {
    closeModal();
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('zip')?.focus(), 450);
});

// Scroll quote
_qS("#scrollQuote")?.addEventListener("click", () => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => document.getElementById('zip')?.focus(), 450);
});

// -----------------------------
// Quote wizard
// -----------------------------
const stepLabel = _qS("#stepLabel");
const stepNum = _qS("#stepNum");
const progress = _qS("#progress");
const nextBtn = _qS("#nextBtn");
const toStep4 = _qS("#toStep4");
const form = _qS("#quoteForm");

const steps = _qSA(".step");
let step = 1;

function t(key, fallback = "") {
    return (typeof i18n !== "undefined" && i18n[lang]?.[key]) || fallback;
}

function getStepName(n) {
    const defaults = { 1: "Location", 2: "Size", 3: "Details", 4: "Send" };
    return t(`quote.step${n}`, defaults[n] || "");
}

// Service ZIP hints (not exhaustive)
const coreZips = new Set([
    // Fresno
    "93701", "93702", "93703", "93704", "93705", "93706", "93710", "93711", "93720", "93721", "93722", "93723", "93725", "93726", "93727", "93728", "93730",
    // Clovis
    "93611", "93612", "93619"
]);

function showStep(n) {
    step = n;
    steps.forEach(s => s.classList.toggle('hidden', Number(s.dataset.step) !== step));
    if (stepNum) stepNum.textContent = String(step);
    if (stepLabel) stepLabel.textContent = getStepName(step);
    if (progress) progress.style.width = `${(step / 4) * 100}%`;
    if (nextBtn) {
        nextBtn.classList.toggle('hidden', step >= 3);
    }
}

function setFieldError(errorId, groupId, msgKey) {
    const errEl = document.getElementById(errorId);
    const groupEl = groupId ? document.getElementById(groupId) : null;
    if (errEl) {
        if (msgKey) {
            errEl.dataset.errKey = msgKey;
            errEl.textContent = t(msgKey);
            errEl.classList.remove("hidden");
        } else {
            delete errEl.dataset.errKey;
            errEl.textContent = "";
            errEl.classList.add("hidden");
        }
    }
    if (groupEl) {
        groupEl.classList.toggle("field-group--invalid", Boolean(msgKey));
    }
}

function refreshVisibleErrors() {
    ["sizeError", "debrisError", "dateError", "timeError"].forEach(id => {
        const el = document.getElementById(id);
        if (el && !el.classList.contains("hidden") && el.dataset.errKey) {
            el.textContent = t(el.dataset.errKey);
        }
    });
}

function validateZip({ showEmptyError = false } = {}) {
    const zipInput = _qS("#zip");
    const zip = String(zipInput?.value || "").trim();
    const status = _qS("#zipStatus");
    if (!status) return /^\d{5}$/.test(zip);

    if (zip.length === 0) {
        if (showEmptyError) {
            status.classList.remove('hidden');
            status.className = "mt-3 rounded-lg border p-3 text-sm zip-err";
            status.textContent = t("err.zipRequired", "Please enter a 5-digit ZIP code.");
            zipInput?.classList.add("input--invalid");
            zipInput?.setAttribute("aria-invalid", "true");
        } else {
            status.classList.add('hidden');
            status.textContent = "";
            zipInput?.classList.remove("input--invalid");
            zipInput?.removeAttribute("aria-invalid");
        }
        return false;
    }

    if (!/^\d{5}$/.test(zip)) {
        status.classList.remove('hidden');
        status.className = "mt-3 rounded-lg border p-3 text-sm zip-err";
        status.textContent = t("err.zipRequired", "Please enter a 5-digit ZIP code.");
        zipInput?.classList.add("input--invalid");
        zipInput?.setAttribute("aria-invalid", "true");
        return false;
    }

    zipInput?.classList.remove("input--invalid");
    zipInput?.removeAttribute("aria-invalid");

    const isCore = coreZips.has(zip);
    status.classList.remove('hidden');
    status.className = isCore
        ? "mt-3 rounded-lg border p-3 text-sm zip-ok"
        : "mt-3 rounded-lg border p-3 text-sm zip-out";

    status.textContent = isCore
        ? (lang === 'es' ? "Dentro de zona principal (Fresno/Clovis)." : "Within core service area (Fresno/Clovis).")
        : (lang === 'es' ? "Fuera de zona principal — confirmamos disponibilidad por texto/llamada." : "Outside core area — we’ll confirm availability by text/call.");

    return true;
}

// -----------------------------
// Inline Step 3 Delivery Calendar & 1-Hour Window Picker
// -----------------------------
const calendarState = {
    displayedMonth: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selectedDate: null,
    selectedTime: ""
};

function formatIsoDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function parseIsoDate(str) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(str || "")) return null;
    const [y, m, d] = str.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
    return dt;
}

function isSameDay(a, b) {
    return a && b &&
        a.getFullYear() === b.getFullYear() &&
        a.getMonth() === b.getMonth() &&
        a.getDate() === b.getDate();
}

function formatReadableDate(d, locale) {
    if (!d) return "";
    return d.toLocaleDateString(locale, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function updateSelectedDateLabel() {
    const labelEl = _qS("#selectedDate");
    if (!labelEl) return;
    if (calendarState.selectedDate) {
        labelEl.textContent = formatReadableDate(
            calendarState.selectedDate,
            lang === "es" ? "es-ES" : "en-US"
        );
        labelEl.classList.remove("text-stone");
        labelEl.classList.add("text-ink");
    } else {
        labelEl.textContent = t("booking.selectDatePrompt", "Select a date");
        labelEl.classList.remove("text-ink");
        labelEl.classList.add("text-stone");
    }
}

function updateTimeSlotsAvailability() {
    const slots = _qSA("#timeSlots .timeSlot");
    if (!slots.length) return;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const selectingToday = isSameDay(calendarState.selectedDate, today);
    const minAllowedHour = now.getHours() + 1; // 1-hour buffer from current local hour
    let enabledCount = 0;

    slots.forEach(slot => {
        const rawTime = slot.getAttribute("data-time") || "";
        const hourAttr = slot.getAttribute("data-hour");
        let slotHour = hourAttr ? Number(hourAttr) : Number(rawTime.split(":")[0]);
        if (rawTime === "00:00" || slotHour === 0) slotHour = 24;

        const isDisabled = selectingToday && slotHour < minAllowedHour;
        slot.disabled = isDisabled;
        slot.classList.toggle("time-slot--disabled", isDisabled);
        slot.setAttribute("aria-disabled", isDisabled ? "true" : "false");

        const slotLabel = slot.textContent.trim();
        if (isDisabled) {
            slot.classList.remove("is-selected");
            slot.setAttribute("aria-pressed", "false");
            if (calendarState.selectedTime === slotLabel) {
                calendarState.selectedTime = "";
                const timeInput = _qS("#deliveryTime");
                if (timeInput) timeInput.value = "";
            }
        } else {
            enabledCount++;
            const isSelected = calendarState.selectedTime === slotLabel;
            slot.classList.toggle("is-selected", isSelected);
            slot.setAttribute("aria-pressed", isSelected ? "true" : "false");
        }
    });

    const noSlotsEl = _qS("#noSlotsTodayMsg");
    if (noSlotsEl) {
        const showEmpty = selectingToday && enabledCount === 0;
        noSlotsEl.textContent = showEmpty ? t("booking.noSlotsToday") : "";
        noSlotsEl.classList.toggle("hidden", !showEmpty);
    }
}

function renderQuoteCalendar() {
    const calendarDays = _qS("#calendarDays");
    if (!calendarDays) return;

    const calendarMonth = _qS("#calendarMonth");
    const prevMonthBtn = _qS("#prevMonth");
    const nextMonthBtn = _qS("#nextMonth");

    const year = calendarState.displayedMonth.getFullYear();
    const month = calendarState.displayedMonth.getMonth();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (calendarMonth) {
        const monthText = calendarState.displayedMonth.toLocaleString(
            lang === "es" ? "es-ES" : "en-US",
            { month: "long", year: "numeric" }
        );
        calendarMonth.textContent = monthText.charAt(0).toUpperCase() + monthText.slice(1);
    }

    if (prevMonthBtn) {
        const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
        prevMonthBtn.disabled = isCurrentMonth;
        prevMonthBtn.setAttribute("aria-label", t("cal.prevMonth", "Previous month"));
    }
    if (nextMonthBtn) {
        nextMonthBtn.setAttribute("aria-label", t("cal.nextMonth", "Next month"));
    }

    calendarDays.innerHTML = "";
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDayIndex; i++) {
        const emptyCell = document.createElement("span");
        emptyCell.className = "cal-cell--empty";
        emptyCell.setAttribute("aria-hidden", "true");
        calendarDays.appendChild(emptyCell);
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const cellDate = new Date(year, month, day);
        const isPast = cellDate < today;
        const isSelected = isSameDay(cellDate, calendarState.selectedDate);

        const cell = document.createElement("button");
        cell.type = "button";
        cell.textContent = String(day);
        cell.dataset.date = formatIsoDate(cellDate);
        cell.setAttribute(
            "aria-label",
            formatReadableDate(cellDate, lang === "es" ? "es-ES" : "en-US")
        );

        if (isPast) {
            cell.className = "cal-cell cal-cell--past select-none";
            cell.disabled = true;
        } else if (isSelected) {
            cell.className = "cal-cell cal-cell--selected font-semibold select-none";
            cell.setAttribute("aria-pressed", "true");
        } else {
            cell.className = "cal-cell font-medium select-none";
            cell.setAttribute("aria-pressed", "false");
        }

        if (!isPast) {
            cell.addEventListener("click", () => {
                selectDeliveryDate(cellDate);
                saveProgress();
                if (step === 4) buildSummary();
            });
        }

        calendarDays.appendChild(cell);
    }

    updateSelectedDateLabel();
    updateTimeSlotsAvailability();
}

function selectDeliveryDate(dateObj) {
    calendarState.selectedDate = dateObj;
    const dateInput = _qS("#date");
    if (dateInput) dateInput.value = dateObj ? formatIsoDate(dateObj) : "";
    setFieldError("dateError", "calendarCard", "");
    renderQuoteCalendar();
}

function selectDeliveryTime(label) {
    calendarState.selectedTime = label || "";
    const timeInput = _qS("#deliveryTime");
    if (timeInput) timeInput.value = calendarState.selectedTime;
    setFieldError("timeError", "timeSlots", "");
    updateTimeSlotsAvailability();
}

function setupQuoteCalendar() {
    if (!_qS("#calendarDays")) return;

    _qS("#prevMonth")?.addEventListener("click", () => {
        const now = new Date();
        const minMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const target = new Date(
            calendarState.displayedMonth.getFullYear(),
            calendarState.displayedMonth.getMonth() - 1,
            1
        );
        if (target < minMonth) return;
        calendarState.displayedMonth = target;
        renderQuoteCalendar();
    });

    _qS("#nextMonth")?.addEventListener("click", () => {
        calendarState.displayedMonth = new Date(
            calendarState.displayedMonth.getFullYear(),
            calendarState.displayedMonth.getMonth() + 1,
            1
        );
        renderQuoteCalendar();
    });

    _qSA("#timeSlots .timeSlot").forEach(slot => {
        slot.addEventListener("click", () => {
            if (slot.disabled) return;
            selectDeliveryTime(slot.textContent.trim());
            saveProgress();
            if (step === 4) buildSummary();
        });
    });

    renderQuoteCalendar();
}

function buildSummary() {
    const zip = _qS("#zip")?.value?.trim() || "";
    const size = _qS("#size")?.value || "";
    const debris = _qS("#debris")?.value || "";
    const dateVal = _qS("#date")?.value || "";
    const deliveryTime = _qS("#deliveryTime")?.value || "";
    const placement = _qS("#placement")?.value || "";
    const name = _qS("#name")?.value?.trim() || "";
    const phone = _qS("#phone")?.value?.trim() || "";
    const notes = _qS("#notes")?.value?.trim() || "";

    const parsedDate = parseIsoDate(dateVal);
    const formattedDate = parsedDate
        ? formatReadableDate(parsedDate, lang === "es" ? "es-ES" : "en-US")
        : dateVal;

    const isEs = lang === "es";
    const lines = [
        `${isEs ? "Código postal" : "ZIP"}: ${zip}`,
        `${isEs ? "Tamaño" : "Size"}: ${size ? `${size} ${isEs ? "yardas" : "yard"}` : ""}`,
        `${isEs ? "Material" : "Debris"}: ${debris}`,
        `${isEs ? "Fecha de entrega" : "Delivery date"}: ${formattedDate || (isEs ? "Lo antes posible" : "ASAP")}`,
        deliveryTime ? `${isEs ? "Ventana de entrega" : "Delivery window"}: ${deliveryTime} (${isEs ? "1 hora" : "1 hour"})` : "",
        `${isEs ? "Lugar" : "Placement"}: ${placement}`,
        name ? `${isEs ? "Nombre" : "Name"}: ${name}` : "",
        phone ? `${isEs ? "Teléfono" : "Phone"}: ${phone}` : "",
        notes ? `${isEs ? "Notas" : "Notes"}: ${notes}` : ""
    ].filter(Boolean);

    const summaryText = lines.join("\n");
    const summaryEl = _qS("#summary");
    if (summaryEl) summaryEl.textContent = summaryText;
    return summaryText;
}

function setSize(val) {
    const sizeEl = _qS("#size");
    if (sizeEl) sizeEl.value = val;
    _qSA(".sizeBtn").forEach(b => {
        const selected = b.getAttribute("data-value") === val;
        b.classList.toggle("is-selected", selected);
        b.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    setFieldError("sizeError", "sizeGrid", "");
}

function setDebris(val) {
    const debrisEl = _qS("#debris");
    if (debrisEl) debrisEl.value = val;
    _qSA(".debrisBtn").forEach(b => {
        const selected = b.getAttribute("data-value") === val;
        b.classList.toggle("is-selected", selected);
        b.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    setFieldError("debrisError", "debrisGrid", "");
}

function validateStep3() {
    const debris = (_qS("#debris")?.value || "").trim();
    const dateVal = (_qS("#date")?.value || "").trim();
    const deliveryTime = (_qS("#deliveryTime")?.value || "").trim();

    let firstInvalidTarget = null;

    if (!debris) {
        setFieldError("debrisError", "debrisGrid", "err.debrisRequired");
        if (!firstInvalidTarget) firstInvalidTarget = _qS(".debrisBtn");
    } else {
        setFieldError("debrisError", "debrisGrid", "");
    }

    if (!dateVal) {
        setFieldError("dateError", "calendarCard", "err.dateRequired");
        if (!firstInvalidTarget) firstInvalidTarget = _qS("#calendarDays .cal-cell:not(:disabled)") || _qS("#nextMonth");
    } else {
        setFieldError("dateError", "calendarCard", "");
    }

    if (!deliveryTime) {
        setFieldError("timeError", "timeSlots", "err.timeRequired");
        if (!firstInvalidTarget) firstInvalidTarget = _qS("#timeSlots .timeSlot:not(:disabled)") || _qS("#nextMonth");
    } else {
        setFieldError("timeError", "timeSlots", "");
    }

    if (firstInvalidTarget) {
        firstInvalidTarget.focus?.();
        firstInvalidTarget.scrollIntoView?.({ behavior: "smooth", block: "center" });
        return false;
    }
    return true;
}

// Step nav
nextBtn?.addEventListener('click', () => {
    if (step === 1) {
        if (!validateZip({ showEmptyError: true })) {
            _qS("#zip")?.focus();
            return;
        }
        showStep(2);
    } else if (step === 2) {
        const sizeVal = (_qS("#size")?.value || "").trim();
        if (!sizeVal) {
            setFieldError("sizeError", "sizeGrid", "err.sizeRequired");
            _qS(".sizeBtn")?.focus();
            return;
        }
        setFieldError("sizeError", "sizeGrid", "");
        showStep(3);
    }
});

toStep4?.addEventListener('click', () => {
    if (!validateStep3()) return;
    showStep(4);
    buildSummary();
});

_qSA("[data-prev]").forEach(btn => btn.addEventListener('click', () => {
    showStep(Math.max(1, step - 1));
}));

// ZIP live check
_qS("#zip")?.addEventListener('input', () => validateZip({ showEmptyError: false }));

// Size buttons
_qSA(".sizeBtn").forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-value');
        setSize(val);
        saveProgress();
        showStep(3);
    });
});

// Debris buttons
_qSA(".debrisBtn").forEach(btn => {
    btn.addEventListener('click', () => {
        setDebris(btn.getAttribute('data-value'));
        saveProgress();
        if (step === 4) buildSummary();
    });
});

// Cards select -> prefill and jump to quote
_qSA("[data-size-pick]").forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-size-pick');
        document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showStep(1);
        setTimeout(() => {
            showStep(2);
            setSize(val);
            saveProgress();
            showStep(3);
        }, 450);
    });
});

_qS("#select20")?.addEventListener('click', () => {
    const val = _qS("#select20")?.dataset.size || "14";
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showStep(2);
    setSize(val);
    saveProgress();
    showStep(3);
});

// Lead persistence (save to localStorage)
function saveProgress() {
    const data = {
        zip: _qS("#zip")?.value || "",
        size: _qS("#size")?.value || "",
        debris: _qS("#debris")?.value || "",
        date: _qS("#date")?.value || "",
        deliveryTime: _qS("#deliveryTime")?.value || "",
        placement: _qS("#placement")?.value || "",
        name: _qS("#name")?.value || "",
        phone: _qS("#phone")?.value || "",
        notes: _qS("#notes")?.value || "",
        savedAt: Date.now()
    };
    try {
        localStorage.setItem('bigBrosLead', JSON.stringify(data));
    } catch (e) { /* private mode */ }
}

function loadProgress() {
    try {
        const saved = localStorage.getItem('bigBrosLead');
        if (!saved) return;
        const data = JSON.parse(saved);
        const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - (data.savedAt || 0) > EXPIRY_MS) {
            localStorage.removeItem('bigBrosLead');
            return;
        }
        const set = (sel, val) => { const el = _qS(sel); if (el && val) el.value = val; };
        set("#zip", data.zip);
        if (data.size) setSize(data.size);
        if (data.debris) setDebris(data.debris);

        if (data.date) {
            const parsed = parseIsoDate(data.date);
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            if (parsed && parsed >= today) {
                calendarState.displayedMonth = new Date(parsed.getFullYear(), parsed.getMonth(), 1);
                selectDeliveryDate(parsed);
            }
        }
        if (data.deliveryTime) {
            selectDeliveryTime(data.deliveryTime);
        }

        set("#placement", data.placement);
        set("#name", data.name);
        set("#phone", data.phone);
        set("#notes", data.notes);
        validateZip({ showEmptyError: false });
    } catch (e) { console.warn("Persistence failed", e); }
}

// Keep summary updated and save progress
["zip", "size", "debris", "date", "deliveryTime", "placement", "name", "phone", "notes"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    ['input', 'change'].forEach(evt => {
        el.addEventListener(evt, () => {
            if (step === 4) buildSummary();
            saveProgress();
        });
    });
});

// Copy summary
_qS("#copyBtn")?.addEventListener('click', async () => {
    const text = buildSummary();
    try {
        await navigator.clipboard.writeText(text);
        const btn = _qS("#copyBtn");
        const old = btn.textContent;
        btn.textContent = lang === 'es' ? "Copiado" : "Copied";
        setTimeout(() => btn.textContent = old, 900);
    } catch (e) {
        const btn = _qS("#copyBtn");
        const old = btn.textContent;
        btn.textContent = lang === 'es' ? "Error al copiar" : "Copy failed";
        setTimeout(() => { btn.textContent = old; }, 1500);
    }
});

// Submit -> prefer SMS (mobile) else email (no mandatory #smsModal QR scan)
form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateZip({ showEmptyError: true })) {
        showStep(1);
        _qS("#zip")?.focus();
        return;
    }
    if (!(_qS("#size")?.value || "").trim()) {
        showStep(2);
        setFieldError("sizeError", "sizeGrid", "err.sizeRequired");
        _qS(".sizeBtn")?.focus();
        return;
    }
    if (!validateStep3()) {
        showStep(3);
        return;
    }
    const summary = buildSummary();
    const msg = lang === "es"
        ? `Solicitud de Cotización Big Bros Dumpster\n${summary}`
        : `Big Bros Dumpster Quote Request\n${summary}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
        window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
    } else {
        const subject = lang === "es" ? "Solicitud de Cotización de Contenedor" : "Dumpster Quote Request";
        window.location.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
    }
});

// -----------------------------
// Language toggle
// -----------------------------
function handleLangToggle() {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    if (stepLabel) stepLabel.textContent = getStepName(step);
    const zipStatusVisible = !_qS("#zipStatus")?.classList.contains("hidden");
    validateZip({ showEmptyError: zipStatusVisible && !(_qS("#zip")?.value || "").trim() });
    renderQuoteCalendar();
    refreshVisibleErrors();
    if (step === 4) buildSummary();
}

document.getElementById('langBtn')?.addEventListener('click', handleLangToggle);
document.getElementById('langBtnMobile')?.addEventListener('click', handleLangToggle);

// -----------------------------
// SMS Feature Logic
// -----------------------------
function setupSmsFeature() {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const smsLinks = _qSA("#textCtaHero, #fabSms, #textSticky, #textCta, #textSide");
    const smsModal = _qS("#smsModal");
    const closeBtn = _qS("#closeSmsModal");
    const qrImage = _qS("#smsQrCode");

    const smsBody = encodeURIComponent("Hi Big Bros, I need a dumpster quote. ZIP: ");
    const smsHref = `sms:${BUSINESS.smsNumber}?&body=${smsBody}`;

    // Set QR code (using api.qrserver.com)
    if (qrImage) {
        const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:Hi Big Bros, I need a dumpster quote. ZIP: `);
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
        qrImage.classList.remove('hidden');
    }

    smsLinks.forEach(link => {
        if (!link) return;

        if (isMobile) {
            link.href = smsHref;
        } else {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                smsModal?.classList.remove('hidden');
            });
        }
    });

    closeBtn?.addEventListener('click', () => smsModal?.classList.add('hidden'));
    smsModal?.addEventListener('click', (e) => {
        if (e.target === smsModal) smsModal.classList.add('hidden');
    });
}

// -----------------------------
// Scroll-trigger reveal
// -----------------------------
function setupScrollReveal() {
    const targets = _qSA('.reveal-on-scroll');
    if (!targets.length || !('IntersectionObserver' in window)) {
        targets.forEach(el => el.classList.add('revealed'));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });
    targets.forEach(el => observer.observe(el));
}

// -----------------------------
// Final Init
// -----------------------------
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
applyLang();
showStep(1);
setBusinessLinks();
setupQuoteCalendar();
loadProgress();
setupSmsFeature();
setupScrollReveal();

