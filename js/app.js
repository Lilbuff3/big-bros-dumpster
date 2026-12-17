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
let zipEmptyErrorShown = false;

const defaultStepNames = { 1: "Location", 2: "Size", 3: "Details", 4: "Send" };

function t(key, fallback = "") {
    if (typeof i18n !== "undefined" && i18n[lang] && i18n[lang][key]) {
        return i18n[lang][key];
    }
    return fallback;
}

function getStepName(n) {
    return t(`quote.step${n}`, defaultStepNames[n] || "");
}

function isValidZip(zip) {
    return /^\d{5}$/.test(String(zip || "").trim());
}

function getLocalTodayIso() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function createAlertIcon() {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "wizard-alert__icon");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("viewBox", "0 0 24 24");
    const path = document.createElementNS(ns, "path");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("d", "M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z");
    svg.appendChild(path);
    return svg;
}

function setAlertElement(el, i18nKey, fallbackText) {
    if (!el) return;
    el.dataset.errorKey = i18nKey;
    el.dataset.errorFallback = fallbackText;
    el.textContent = "";
    el.appendChild(createAlertIcon());
    const span = document.createElement("span");
    span.textContent = t(i18nKey, fallbackText);
    el.appendChild(span);
}

function clearAlertElement(el) {
    if (!el) return;
    el.classList.add("hidden");
    el.removeAttribute("data-error-key");
    el.removeAttribute("data-error-fallback");
    el.textContent = "";
}

function ensureStepAlert(stepNumber, id, insertAfterEl = null) {
    let alertEl = document.getElementById(id);
    if (alertEl) return alertEl;
    const stepEl = _qS(`.step[data-step="${stepNumber}"]`);
    if (!stepEl) return null;
    alertEl = document.createElement("div");
    alertEl.id = id;
    alertEl.className = "wizard-alert hidden";
    alertEl.setAttribute("role", "alert");
    if (insertAfterEl && insertAfterEl.parentElement === stepEl) {
        insertAfterEl.insertAdjacentElement("afterend", alertEl);
    } else {
        stepEl.appendChild(alertEl);
    }
    return alertEl;
}

function ensureFieldError(inputEl, id) {
    let errEl = document.getElementById(id);
    if (errEl) return errEl;
    if (!inputEl) return null;
    errEl = document.createElement("div");
    errEl.id = id;
    errEl.className = "wizard-field-error hidden";
    errEl.setAttribute("role", "alert");
    inputEl.insertAdjacentElement("afterend", errEl);
    return errEl;
}

function ensureSizeChip() {
    let chip = document.getElementById("wizardSizeChip");
    if (chip) return chip;
    const step1 = _qS('.step[data-step="1"]');
    if (!step1) return null;
    chip = document.createElement("div");
    chip.id = "wizardSizeChip";
    chip.className = "wizard-size-chip hidden";
    chip.setAttribute("data-purpose", "selected-size-confirmation");

    const labelSpan = document.createElement("span");
    labelSpan.className = "wizard-size-chip__label";

    const changeBtn = document.createElement("button");
    changeBtn.type = "button";
    changeBtn.className = "wizard-size-chip__action";
    changeBtn.addEventListener("click", () => {
        clearSelectedSize();
        _qS("#zip")?.focus();
    });

    chip.appendChild(labelSpan);
    chip.appendChild(changeBtn);
    step1.insertBefore(chip, step1.firstChild);
    return chip;
}

function renderSizeChip() {
    const chip = ensureSizeChip();
    if (!chip) return;
    const val = (_qS("#size")?.value || "").trim();
    if (!val) {
        chip.classList.add("hidden");
        return;
    }
    const labelSpan = _qS(".wizard-size-chip__label", chip);
    const changeBtn = _qS(".wizard-size-chip__action", chip);
    if (labelSpan) {
        if (val === "14") {
            labelSpan.textContent = t("quote.sizeChip14", "14 yard selected · $399 flat");
        } else if (val === "20") {
            labelSpan.textContent = t("quote.sizeChip20", "20 yard selected · $499 flat");
        } else {
            labelSpan.textContent = `${val} yard`;
        }
    }
    if (changeBtn) {
        changeBtn.textContent = t("quote.sizeChipChange", "Change");
    }
    chip.classList.remove("hidden");
}

function selectSize(val, { save = true } = {}) {
    const sizeEl = _qS("#size");
    if (sizeEl) sizeEl.value = val || "";
    _qSA(".sizeBtn").forEach(b => {
        b.classList.toggle("is-selected", Boolean(val) && b.getAttribute("data-value") === String(val));
    });
    const sizeGroup = _qS(".sizeBtn")?.parentElement;
    sizeGroup?.classList.remove("choice-group-error");
    clearAlertElement(document.getElementById("sizeError"));
    renderSizeChip();
    if (save) saveProgress();
}

function clearSelectedSize() {
    selectSize("", { save: true });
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
    if (step === 1) {
        renderSizeChip();
    }
}

function validateZip({ showEmptyError = false } = {}) {
    const zipEl = _qS("#zip");
    const zip = String(zipEl?.value || "").trim();
    const status = _qS("#zipStatus");
    if (!status) return isValidZip(zip);

    if (zip.length === 0) {
        if (showEmptyError) {
            zipEmptyErrorShown = true;
            status.className = "wizard-alert zip-err";
            status.setAttribute("role", "alert");
            setAlertElement(status, "quote.errZip", "Enter a 5-digit ZIP code to check delivery availability.");
            zipEl?.classList.add("input-error");
            zipEl?.setAttribute("aria-invalid", "true");
            return false;
        }
        zipEmptyErrorShown = false;
        status.className = "hidden";
        status.removeAttribute("role");
        status.removeAttribute("data-error-key");
        status.removeAttribute("data-error-fallback");
        status.textContent = "";
        zipEl?.classList.remove("input-error");
        zipEl?.removeAttribute("aria-invalid");
        return false;
    }

    if (!isValidZip(zip)) {
        zipEmptyErrorShown = false;
        status.className = "wizard-alert zip-err";
        status.setAttribute("role", "alert");
        setAlertElement(status, "quote.errZip", "Enter a 5-digit ZIP code to check delivery availability.");
        zipEl?.classList.add("input-error");
        zipEl?.setAttribute("aria-invalid", "true");
        return false;
    }

    zipEmptyErrorShown = false;
    zipEl?.classList.remove("input-error");
    zipEl?.removeAttribute("aria-invalid");
    const isCore = coreZips.has(zip);
    status.className = isCore ? "wizard-status zip-ok" : "wizard-status zip-out";
    status.setAttribute("role", "status");
    status.removeAttribute("data-error-key");
    status.removeAttribute("data-error-fallback");
    status.textContent = isCore
        ? t("quote.zipOk", "Within core service area (Fresno/Clovis).")
        : t("quote.zipOut", "Outside core area — we'll confirm availability by text or call.");

    return true;
}

function validateSize({ focus = true } = {}) {
    const val = (_qS("#size")?.value || "").trim();
    const firstBtn = _qS(".sizeBtn");
    const group = firstBtn?.parentElement;
    const alertEl = ensureStepAlert(2, "sizeError", group);

    if (!val) {
        group?.classList.add("choice-group-error");
        if (alertEl) {
            alertEl.classList.remove("hidden");
            setAlertElement(alertEl, "quote.errSize", "Choose a dumpster size to continue.");
        }
        if (focus) firstBtn?.focus();
        return false;
    }

    group?.classList.remove("choice-group-error");
    clearAlertElement(alertEl);
    return true;
}

function validateDebris({ focus = true } = {}) {
    const val = (_qS("#debris")?.value || "").trim();
    const firstBtn = _qS(".debrisBtn");
    const group = firstBtn?.parentElement;
    const alertEl = ensureStepAlert(3, "debrisError", group);

    if (!val) {
        group?.classList.add("choice-group-error");
        if (alertEl) {
            alertEl.classList.remove("hidden");
            setAlertElement(alertEl, "quote.errDebris", "Select a debris type so we can give you an accurate quote.");
        }
        if (focus) firstBtn?.focus();
        return false;
    }

    group?.classList.remove("choice-group-error");
    clearAlertElement(alertEl);
    return true;
}

function initDateMin() {
    const dateEl = _qS("#date");
    if (dateEl) {
        dateEl.min = getLocalTodayIso();
    }
}

function validateDate({ focus = true } = {}) {
    const dateEl = _qS("#date");
    if (!dateEl) return true;
    const today = getLocalTodayIso();
    dateEl.min = today;
    const val = (dateEl.value || "").trim();
    const errEl = ensureFieldError(dateEl, "dateError");

    if (val && val < today) {
        dateEl.classList.add("input-error");
        dateEl.setAttribute("aria-invalid", "true");
        if (errEl) {
            errEl.classList.remove("hidden");
            setAlertElement(errEl, "quote.errDatePast", "Choose today or a future delivery date.");
        }
        if (focus) dateEl.focus();
        return false;
    }

    dateEl.classList.remove("input-error");
    dateEl.removeAttribute("aria-invalid");
    clearAlertElement(errEl);
    return true;
}

function validateName({ focus = false } = {}) {
    const nameEl = _qS("#name");
    if (!nameEl) return true;
    const val = (nameEl.value || "").trim();
    const errEl = ensureFieldError(nameEl, "nameError");

    if (!val) {
        nameEl.classList.add("input-error");
        nameEl.setAttribute("aria-invalid", "true");
        if (errEl) {
            errEl.classList.remove("hidden");
            setAlertElement(errEl, "quote.errName", "Enter your name so we know who to ask for.");
        }
        if (focus) nameEl.focus();
        return false;
    }

    nameEl.classList.remove("input-error");
    nameEl.removeAttribute("aria-invalid");
    clearAlertElement(errEl);
    return true;
}

function validatePhone({ focus = false } = {}) {
    const phoneEl = _qS("#phone");
    if (!phoneEl) return true;
    const raw = (phoneEl.value || "").trim();
    const digits = raw.replace(/\D/g, "");
    const errEl = ensureFieldError(phoneEl, "phoneError");

    if (!raw) {
        phoneEl.classList.add("input-error");
        phoneEl.setAttribute("aria-invalid", "true");
        if (errEl) {
            errEl.classList.remove("hidden");
            setAlertElement(errEl, "quote.errPhoneEmpty", "Enter a phone number where we can text or call your quote.");
        }
        if (focus) phoneEl.focus();
        return false;
    }

    if (digits.length < 7) {
        phoneEl.classList.add("input-error");
        phoneEl.setAttribute("aria-invalid", "true");
        if (errEl) {
            errEl.classList.remove("hidden");
            setAlertElement(errEl, "quote.errPhoneInvalid", "Enter a valid phone number with at least 7 digits.");
        }
        if (focus) phoneEl.focus();
        return false;
    }

    phoneEl.classList.remove("input-error");
    phoneEl.removeAttribute("aria-invalid");
    clearAlertElement(errEl);
    return true;
}

function validateContact() {
    const nameOk = validateName({ focus: false });
    const phoneOk = validatePhone({ focus: false });
    if (!nameOk) {
        _qS("#name")?.focus();
    } else if (!phoneOk) {
        _qS("#phone")?.focus();
    }
    return nameOk && phoneOk;
}

function refreshWizardI18n() {
    if (stepLabel) stepLabel.textContent = getStepName(step);
    renderSizeChip();
    validateZip({ showEmptyError: zipEmptyErrorShown });
    _qSA(".wizard-alert:not(.hidden), .wizard-field-error:not(.hidden)").forEach(el => {
        const key = el.dataset.errorKey;
        const fallback = el.dataset.errorFallback || "";
        if (key) {
            setAlertElement(el, key, fallback);
        }
    });
    if (step === 4) buildSummary();
}

function buildSummary() {
    const zip = _qS("#zip")?.value?.trim() || "";
    const size = _qS("#size")?.value || "";
    const debris = _qS("#debris")?.value || "";
    const date = _qS("#date")?.value || "";
    const placement = _qS("#placement")?.value || "";
    const name = _qS("#name")?.value?.trim() || "";
    const phone = _qS("#phone")?.value?.trim() || "";
    const notes = _qS("#notes")?.value?.trim() || "";

    const lines = [
        `ZIP: ${zip}`,
        `Size: ${size ? size + ' yard' : ''}`,
        `Debris: ${debris}`,
        `Needed: ${date || 'ASAP'}`,
        `Placement: ${placement}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        notes ? `Notes: ${notes}` : ""
    ].filter(Boolean);

    const summaryText = lines.join("\n");
    const summaryEl = _qS("#summary");
    if (summaryEl) summaryEl.textContent = summaryText;
    return summaryText;
}

function setDebris(val, { save = true } = {}) {
    const debrisEl = _qS("#debris");
    if (debrisEl) debrisEl.value = val;
    // Stay on step 3; user can set date/placement then next
    _qSA(".debrisBtn").forEach(b => b.classList.remove("is-selected"));
    const btn = _qS(`.debrisBtn[data-value="${CSS.escape(val)}"]`);
    btn?.classList.add("is-selected");
    const debrisGroup = _qS(".debrisBtn")?.parentElement;
    debrisGroup?.classList.remove("choice-group-error");
    clearAlertElement(document.getElementById("debrisError"));
    if (save) saveProgress();
}

function handleSizeCardPick(val) {
    selectSize(val, { save: true });
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    const zip = String(_qS("#zip")?.value || "").trim();
    if (isValidZip(zip)) {
        validateZip();
        showStep(3);
    } else {
        showStep(1);
        renderSizeChip();
        _qS("#zip")?.focus({ preventScroll: true });
    }
}

if (form) {
    form.noValidate = true;
}

// Step nav
nextBtn?.addEventListener('click', () => {
    if (step === 1) {
        if (!validateZip({ showEmptyError: true })) {
            _qS("#zip")?.focus();
            return;
        }
        const selectedSize = (_qS("#size")?.value || "").trim();
        showStep(selectedSize ? 3 : 2);
    } else if (step === 2) {
        if (!validateSize({ focus: true })) return;
        showStep(3);
    }
});

toStep4?.addEventListener('click', () => {
    if (!validateDebris({ focus: true })) return;
    if (!validateDate({ focus: true })) return;
    showStep(4);
    buildSummary();
});

_qSA("[data-prev]").forEach(btn => btn.addEventListener('click', () => {
    showStep(Math.max(1, step - 1));
}));

// ZIP live check & Enter key
_qS("#zip")?.addEventListener('input', () => validateZip({ showEmptyError: false }));
_qS("#zip")?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        nextBtn?.click();
    }
});

// Date, Name, Phone live validation clearing
_qS("#date")?.addEventListener('input', () => validateDate({ focus: false }));
_qS("#date")?.addEventListener('change', () => validateDate({ focus: false }));
_qS("#name")?.addEventListener('input', () => {
    if (_qS("#name")?.classList.contains("input-error")) {
        validateName({ focus: false });
    }
});
_qS("#phone")?.addEventListener('input', () => {
    if (_qS("#phone")?.classList.contains("input-error")) {
        validatePhone({ focus: false });
    }
});

// Size buttons
_qSA(".sizeBtn").forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-value');
        selectSize(val, { save: true });
        showStep(3);
    });
});

// Debris buttons
_qSA(".debrisBtn").forEach(btn => {
    btn.addEventListener('click', () => {
        setDebris(btn.getAttribute('data-value'), { save: true });
    });
});

// Cards select -> prefill and route with ZIP gating
_qSA("[data-size-pick]").forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-size-pick');
        handleSizeCardPick(val);
    });
});

_qS("#select20")?.addEventListener('click', () => {
    const val = _qS("#select20")?.dataset.size || "14";
    handleSizeCardPick(val);
});

// Lead persistence (save to localStorage)
function saveProgress() {
    const data = {
        zip: _qS("#zip")?.value || "",
        size: _qS("#size")?.value || "",
        debris: _qS("#debris")?.value || "",
        date: _qS("#date")?.value || "",
        placement: _qS("#placement")?.value || "",
        name: _qS("#name")?.value || "",
        phone: _qS("#phone")?.value || "",
        notes: _qS("#notes")?.value || "",
        savedAt: Date.now()
    };
    localStorage.setItem('bigBrosLead', JSON.stringify(data));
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
        if (data.size) selectSize(data.size, { save: false });
        if (data.debris) setDebris(data.debris, { save: false });
        set("#date", data.date);
        set("#placement", data.placement);
        set("#name", data.name);
        set("#phone", data.phone);
        set("#notes", data.notes);
        validateZip({ showEmptyError: false });
    } catch (e) { console.warn("Persistence failed", e); }
}

// Keep summary updated and save progress
["zip", "size", "debris", "date", "placement", "name", "phone", "notes"].forEach(id => {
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
        btn.classList.add("input-error");
        setTimeout(() => { btn.textContent = old; btn.classList.remove("input-error"); }, 1500);
    }
});

// Submit -> validate all steps then prefer SMS (mobile) else email
form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateZip({ showEmptyError: true })) {
        showStep(1);
        _qS("#zip")?.focus();
        return;
    }
    if (!validateSize({ focus: false })) {
        showStep(2);
        validateSize({ focus: true });
        return;
    }
    if (!validateDebris({ focus: false })) {
        showStep(3);
        validateDebris({ focus: true });
        return;
    }
    if (!validateDate({ focus: false })) {
        showStep(3);
        validateDate({ focus: true });
        return;
    }
    if (!validateContact()) {
        showStep(4);
        return;
    }
    const summary = buildSummary();
    const msg = `Big Bros Dumpster Quote Request\n${summary}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
        window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
    } else {
        window.location.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent('Dumpster Quote Request')}&body=${encodeURIComponent(msg)}`;
    }
});

// -----------------------------
// Language toggle
// -----------------------------
document.getElementById('langBtn')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    refreshWizardI18n();
});

document.getElementById('langBtnMobile')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en';
    applyLang();
    refreshWizardI18n();
});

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
    if (qrImage && !qrImage.dataset.customSms) {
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
// Booking Calendar Interactivity
// -----------------------------
function setupCalendar() {
    const calendarMonth = _qS("#calendarMonth");
    const calendarDays = _qS("#calendarDays");
    const prevMonthBtn = _qS("#prevMonth");
    const nextMonthBtn = _qS("#nextMonth");
    const selectedDateLabel = _qS("#selectedDate");
    const timeSlots = _qSA("#timeSlots .timeSlot");
    const bookingSizeBtns = _qSA(".bookingSizeBtn");
    const bookingDebrisSelect = _qS("#bookingDebris");
    const bookNowBtn = _qS("#bookNowBtn");
    const smsModal = _qS("#smsModal");
    const qrImage = _qS("#smsQrCode");

    if (!calendarDays || !bookNowBtn) return; // Exit if no calendar on page

    let displayedMonth = new Date();
    let selectedDate = null;
    let selectedTimeSlot = null;
    let selectedSize = null;
    let selectedDebris = bookingDebrisSelect?.value || "Household Junk";

    function getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    function renderCalendar() {
        const year = displayedMonth.getFullYear();
        const month = displayedMonth.getMonth();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // Update Header Month/Year
        if (calendarMonth) {
            calendarMonth.textContent = displayedMonth.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', {
                month: 'long',
                year: 'numeric'
            });
        }

        // Disable Prev Month if displayedMonth is current month
        if (prevMonthBtn) {
            const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
            prevMonthBtn.disabled = isCurrentMonth;
            prevMonthBtn.style.opacity = isCurrentMonth ? "0.4" : "1";
            prevMonthBtn.style.cursor = isCurrentMonth ? "not-allowed" : "pointer";
        }

        // Clear Days
        calendarDays.innerHTML = "";

        // First day of the month (0 = Sunday, 1 = Monday, etc.)
        const firstDayIndex = new Date(year, month, 1).getDay();
        const daysInMonth = getDaysInMonth(year, month);

        // Render Empty cells for padding
        for (let i = 0; i < firstDayIndex; i++) {
            const emptyCell = document.createElement("div");
            calendarDays.appendChild(emptyCell);
        }

        // Render Day cells
        for (let day = 1; day <= daysInMonth; day++) {
            const cellDate = new Date(year, month, day);
            const isPast = cellDate < today;
            const isSelected = selectedDate && cellDate.toDateString() === selectedDate.toDateString();

            const cell = document.createElement("button");
            cell.type = "button";
            cell.textContent = String(day);
            cell.className = "cal-cell font-semibold select-none";

            if (isPast) {
                cell.className = "cal-cell cal-cell--past select-none";
                cell.disabled = true;
            } else if (isSelected) {
                cell.className = "cal-cell cal-cell--selected font-bold select-none";
            } else {
                cell.addEventListener("click", () => {
                    selectedDate = cellDate;
                    renderCalendar();
                    updateSelectedDateLabel();
                    updateSmsLink();
                });
            }

            calendarDays.appendChild(cell);
        }
    }

    function updateSelectedDateLabel() {
        if (!selectedDateLabel) return;
        if (selectedDate) {
            selectedDateLabel.textContent = selectedDate.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
            selectedDateLabel.classList.remove('text-stone');
            selectedDateLabel.classList.add('text-ink');
        } else {
            selectedDateLabel.textContent = lang === 'es' ? "Seleccione una fecha" : "Select a date";
            selectedDateLabel.classList.remove('text-ink');
            selectedDateLabel.classList.add('text-stone');
        }
    }

    function updateSmsLink() {
        if (!selectedDate) {
            bookNowBtn.href = "#";
            return;
        }

        const dateStr = selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const timeStr = selectedTimeSlot ? selectedTimeSlot : "(choose time)";
        const sizeStr = selectedSize ? `${selectedSize}yd` : "(choose size)";
        
        let msg = `Hi Big Bros — I want to check availability for a dumpster drop-off:\n`;
        msg += `Date: ${dateStr}\n`;
        msg += `Time slot: ${timeStr}\n`;
        msg += `Size: ${sizeStr}\n`;
        msg += `Debris: ${selectedDebris}`;

        const smsHref = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        
        if (isMobile) {
            bookNowBtn.href = smsHref;
            bookNowBtn.removeAttribute('target');
        } else {
            bookNowBtn.href = "#";
            // Set dynamic QR code generation
            if (qrImage) {
                qrImage.dataset.customSms = "true";
                const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${msg}`);
                qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
                qrImage.classList.remove('hidden');
            }
        }
    }

    // Month Navigation Listeners
    if (prevMonthBtn) {
        prevMonthBtn.addEventListener("click", () => {
            displayedMonth.setMonth(displayedMonth.getMonth() - 1);
            renderCalendar();
        });
    }

    if (nextMonthBtn) {
        nextMonthBtn.addEventListener("click", () => {
            displayedMonth.setMonth(displayedMonth.getMonth() + 1);
            renderCalendar();
        });
    }

    // Time Slot Click Listeners
    timeSlots.forEach(slot => {
        slot.addEventListener("click", () => {
            timeSlots.forEach(s => s.classList.remove("is-selected"));
            slot.classList.add("is-selected");
            selectedTimeSlot = slot.getAttribute("data-time") || slot.textContent;
            // Format time for user display if needed
            updateSmsLink();
        });
    });

    // Dumpster Size Buttons
    bookingSizeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            bookingSizeBtns.forEach(b => b.classList.remove("is-selected"));
            btn.classList.add("is-selected");
            selectedSize = btn.getAttribute("data-size");
            updateSmsLink();
        });
    });

    // Debris Select
    if (bookingDebrisSelect) {
        bookingDebrisSelect.addEventListener("change", (e) => {
            selectedDebris = e.target.value;
            updateSmsLink();
        });
    }

    // Book Now Click (Validation on Desktop fallback)
    bookNowBtn.addEventListener("click", (e) => {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        
        if (!selectedDate) {
            e.preventDefault();
            alert(lang === 'es' ? "Por favor, seleccione una fecha en el calendario." : "Please select a date on the calendar.");
            calendarDays.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        if (!selectedTimeSlot) {
            e.preventDefault();
            alert(lang === 'es' ? "Por favor, elija un horario de entrega." : "Please choose a delivery time slot.");
            _qS("#timeSlots")?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        if (!selectedSize) {
            e.preventDefault();
            alert(lang === 'es' ? "Por favor, elija el tamaño del contenedor." : "Please choose a dumpster size.");
            _qS(".bookingSizeBtn")?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        if (!isMobile) {
            e.preventDefault();
            smsModal?.classList.remove('hidden');
        }
    });

    // Initial render
    renderCalendar();
    updateSelectedDateLabel();
    updateSmsLink();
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
initDateMin();
showStep(1);
setBusinessLinks();
loadProgress();
setupSmsFeature();
setupCalendar();
setupScrollReveal();

