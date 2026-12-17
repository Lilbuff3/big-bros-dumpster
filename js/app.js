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

function isMobileUserAgent() {
    return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

function t(key, fallback = "") {
    if (typeof i18n !== "undefined" && i18n[lang] && i18n[lang][key]) {
        return i18n[lang][key];
    }
    if (typeof i18n !== "undefined" && i18n.en && i18n.en[key]) {
        return i18n.en[key];
    }
    return fallback;
}

function getDefaultSmsMessage() {
    return lang === "es"
        ? "Hola Big Bros — necesito una cotización de contenedor. Código postal: "
        : "Hi Big Bros — I need a dumpster quote. ZIP: ";
}

function extractSmsBody(href) {
    if (!href) return getDefaultSmsMessage();
    const match = href.match(/[?&]body=([^#]*)/i);
    if (!match || !match[1]) return getDefaultSmsMessage();
    try {
        const decoded = decodeURIComponent(match[1].replace(/\+/g, " ")).trim();
        return decoded || getDefaultSmsMessage();
    } catch {
        return getDefaultSmsMessage();
    }
}

async function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
        return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    if (!ok) throw new Error("Copy failed");
}

function flashButtonLabel(btn, success) {
    if (!btn) return;
    const key = btn.getAttribute("data-i18n");
    const restoreText = key ? t(key, btn.textContent) : btn.textContent;
    btn.textContent = success ? t("quote.copied", "Copied!") : t("quote.copyFailed", "Copy failed");
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
        btn.textContent = key ? t(key, restoreText) : restoreText;
    }, 1500);
}

function setBusinessLinks() {
    const tel = `tel:${BUSINESS.phoneTel}`;
    const defaultSms = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent("Hi Big Bros — I need a dumpster quote. ZIP: ")}`;

    ["topPhone", "callCta", "callSide", "callSticky", "modalCall"].forEach(id => {
        const el = document.getElementById(id);
        if (el) { el.href = tel; }
    });
    ["textCta", "textSide", "textSticky", "modalText"].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        const currentHref = el.getAttribute("href") || "";
        // Preserve page-specific sms:?&body=... links; only fill empty/# or body-less links
        if (!/^sms:.*[?&]body=/i.test(currentHref)) {
            el.href = defaultSms;
        }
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
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        if (isSmsModalOpen()) {
            closeSmsModal();
        }
        if (quoteModal && !quoteModal.classList.contains('hidden')) {
            closeModal();
        }
    }
});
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

const stepNames = { 1: "Location", 2: "Size", 3: "Details", 4: "Send" };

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
    if (stepLabel) stepLabel.textContent = stepNames[step] || "";
    if (progress) progress.style.width = `${(step / 4) * 100}%`;
    if (nextBtn) {
        nextBtn.classList.toggle('hidden', step >= 3);
    }
}

function validateZip() {
    const zip = String(_qS("#zip")?.value || "").trim();
    const status = _qS("#zipStatus");
    if (!status) return true;

    if (zip.length === 0) {
        status.classList.add('hidden');
        status.textContent = "";
        return false;
    }

    if (!/^\d{5}$/.test(zip)) {
        status.classList.remove('hidden');
        status.className = "mt-3 rounded-lg border p-3 text-sm zip-err";
        status.textContent = lang === 'es' ? "Ingresa un ZIP de 5 dígitos." : "Enter a 5-digit ZIP.";
        return false;
    }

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

function requireField(id) {
    const el = document.getElementById(id);
    if (!el) return false;
    const val = (el.value || "").trim();
    if (!val) {
        el.classList.add("border-[var(--orange)]");
        setTimeout(() => el.classList.remove("border-[var(--orange)]"), 700);
        el.focus?.();
        return false;
    }
    return true;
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

function setSizeAndAdvance(val) {
    const sizeEl = _qS("#size");
    if (sizeEl) sizeEl.value = val;
    showStep(3);
}

function setDebris(val) {
    _qS("#debris").value = val;
    // Stay on step 3; user can set date/placement then next
    _qSA(".debrisBtn").forEach(b => b.classList.remove("is-selected"));
    const btn = _qS(`.debrisBtn[data-value="${CSS.escape(val)}"]`);
    btn?.classList.add("is-selected");
}

// Step nav
nextBtn?.addEventListener('click', () => {
    if (step === 1) {
        if (!validateZip() || !requireField('zip')) return;
        showStep(2);
    } else if (step === 2) {
        if (!requireField('size')) return;
        showStep(3);
    }
});

toStep4?.addEventListener('click', () => {
    if (!requireField('debris')) return;
    showStep(4);
    buildSummary();
});

_qSA("[data-prev]").forEach(btn => btn.addEventListener('click', () => {
    showStep(Math.max(1, step - 1));
}));

// ZIP live check
_qS("#zip")?.addEventListener('input', validateZip);

// Size buttons
_qSA(".sizeBtn").forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-value');
        _qS("#size").value = val;
        _qSA(".sizeBtn").forEach(b => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        showStep(3);
    });
});

// Debris buttons
_qSA(".debrisBtn").forEach(btn => {
    btn.addEventListener('click', () => {
        setDebris(btn.getAttribute('data-value'));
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
            _qS("#size").value = val;
            showStep(3);
        }, 450);
    });
});

_qS("#select20")?.addEventListener('click', () => {
    const val = _qS("#select20")?.dataset.size || "14";
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    showStep(2);
    const sizeEl = _qS("#size");
    if (sizeEl) sizeEl.value = val;
    showStep(3);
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
        set("#size", data.size);
        if (data.debris) setDebris(data.debris);
        set("#date", data.date);
        set("#placement", data.placement);
        set("#name", data.name);
        set("#phone", data.phone);
        set("#notes", data.notes);
        validateZip();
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
    const btn = _qS("#copyBtn");
    const text = buildSummary();
    try {
        await copyTextToClipboard(text);
        flashButtonLabel(btn, true);
    } catch {
        flashButtonLabel(btn, false);
    }
});

// Quote confirmation & error state helpers
let lastSubmittedQuote = null;

function renderConfirmBody() {
    const bodyEl = _qS("#confirmBody");
    if (!bodyEl) return;
    const submittedPhone = lastSubmittedQuote?.phone || "";
    if (submittedPhone) {
        const template = t(
            "quote.confirmBodyWithPhone",
            "We received your details and will text or call {phone} within about 15 minutes with your exact price and delivery window."
        );
        const parts = template.split("{phone}");
        bodyEl.textContent = "";
        bodyEl.appendChild(document.createTextNode(parts[0] || ""));
        const phoneSpan = document.createElement("span");
        phoneSpan.className = "font-semibold text-ink price";
        phoneSpan.textContent = submittedPhone;
        bodyEl.appendChild(phoneSpan);
        bodyEl.appendChild(document.createTextNode(parts[1] || ""));
    } else {
        bodyEl.textContent = t(
            "quote.confirmBody",
            "We received your details and will text or call you within about 15 minutes with your exact price and delivery window."
        );
    }
}

function showQuoteError(titleKey, bodyKey, showFallbackBtn = true) {
    const banner = _qS("#quoteErrorBanner");
    if (!banner) return;
    const titleEl = _qS("#quoteErrorTitle", banner);
    const bodyEl = _qS("#quoteErrorBody", banner);
    const fallbackBtn = _qS("#quoteFallbackBtn", banner);

    if (titleEl) {
        titleEl.setAttribute("data-i18n", titleKey);
        titleEl.textContent = t(titleKey, titleEl.textContent);
    }
    if (bodyEl) {
        if (bodyKey) {
            bodyEl.setAttribute("data-i18n", bodyKey);
            bodyEl.textContent = t(bodyKey, bodyEl.textContent);
            bodyEl.classList.remove("hidden");
        } else {
            bodyEl.classList.add("hidden");
        }
    }
    if (fallbackBtn) {
        fallbackBtn.classList.toggle("hidden", !showFallbackBtn);
    }
    banner.classList.remove("hidden");
}

function hideQuoteError() {
    _qS("#quoteErrorBanner")?.classList.add("hidden");
}

function showQuoteConfirmation(summaryText, phoneValue) {
    const confirmation = _qS("#quoteConfirmation");
    const wizardHeader = _qS("#quoteWizardHeader");
    const confirmSummary = _qS("#confirmSummary");
    const confirmHeading = _qS("#confirmHeading");

    lastSubmittedQuote = { summary: summaryText, phone: phoneValue };

    if (confirmSummary) confirmSummary.textContent = summaryText;
    renderConfirmBody();

    wizardHeader?.classList.add("hidden");
    form?.classList.add("hidden");
    confirmation?.classList.remove("hidden");
    confirmHeading?.focus?.();
}

function resetToQuoteForm() {
    const confirmation = _qS("#quoteConfirmation");
    const wizardHeader = _qS("#quoteWizardHeader");

    lastSubmittedQuote = null;
    confirmation?.classList.add("hidden");
    wizardHeader?.classList.remove("hidden");
    form?.classList.remove("hidden");
    form?.reset();
    _qSA(".sizeBtn, .debrisBtn").forEach(b => b.classList.remove("is-selected"));
    const sizeInput = _qS("#size");
    const debrisInput = _qS("#debris");
    if (sizeInput) sizeInput.value = "";
    if (debrisInput) debrisInput.value = "";
    hideQuoteError();
    validateZip();
    showStep(1);
    _qS("#zip")?.focus?.();
}

_qS("#confirmCopyBtn")?.addEventListener("click", async () => {
    const btn = _qS("#confirmCopyBtn");
    const text = _qS("#confirmSummary")?.textContent?.trim() || lastSubmittedQuote?.summary || "";
    try {
        await copyTextToClipboard(text);
        flashButtonLabel(btn, true);
    } catch {
        flashButtonLabel(btn, false);
    }
});

_qS("#startAnotherQuoteBtn")?.addEventListener("click", () => {
    resetToQuoteForm();
});

_qS("#quoteFallbackBtn")?.addEventListener("click", (e) => {
    const summary = buildSummary();
    const msg = `Big Bros Dumpster Quote Request\n${summary}`;
    openSmsModal({ message: msg, triggerEl: e.currentTarget });
});

// Submit -> mobile uses direct SMS; desktop posts to /api/quote with fallback to #smsModal
form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideQuoteError();

    if (!validateZip() || !requireField('zip')) {
        showStep(1);
        return;
    }
    if (!requireField('size')) {
        showStep(2);
        return;
    }
    if (!requireField('debris')) {
        showStep(3);
        return;
    }

    const summary = buildSummary();
    const msg = `Big Bros Dumpster Quote Request\n${summary}`;

    if (isMobileUserAgent()) {
        window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        return;
    }

    const nameVal = _qS("#name")?.value?.trim() || "";
    const phoneVal = _qS("#phone")?.value?.trim() || "";
    if (!phoneVal && !nameVal) {
        showQuoteError("quote.contactRequired", "", false);
        requireField('phone');
        return;
    }

    const submitBtn = _qS('#quoteSubmitBtn') || _qS('button[type="submit"]', form);
    const originalDisabled = submitBtn?.disabled || false;
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.setAttribute("aria-busy", "true");
        submitBtn.textContent = t("quote.sending", "Sending request…");
    }

    const payload = {
        zip: _qS("#zip")?.value?.trim() || "",
        size: _qS("#size")?.value || "",
        debris: _qS("#debris")?.value || "",
        date: _qS("#date")?.value || "",
        placement: _qS("#placement")?.value || "",
        name: nameVal,
        phone: phoneVal,
        notes: _qS("#notes")?.value?.trim() || "",
        website: _qS("#quoteWebsite")?.value || "",
        lang
    };

    try {
        const res = await fetch("/api/quote", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        let data = null;
        try { data = await res.json(); } catch { data = null; }

        if (!res.ok || !data?.ok) {
            throw new Error(data?.error || `Request failed (${res.status})`);
        }

        try { localStorage.removeItem("bigBrosLead"); } catch { /* ignore */ }
        showQuoteConfirmation(data.summary || summary, phoneVal);
    } catch {
        showQuoteError("quote.errorTitle", "quote.errorBody", true);
        openSmsModal({ message: msg, triggerEl: submitBtn });
    } finally {
        if (submitBtn) {
            submitBtn.disabled = originalDisabled;
            submitBtn.removeAttribute("aria-busy");
            submitBtn.textContent = t("quote.send", "Send request");
        }
    }
});

// -----------------------------
// Language toggle
// -----------------------------
function toggleLanguage() {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    validateZip();
    if (step === 4) buildSummary();
    if (lastSubmittedQuote) renderConfirmBody();
}

document.getElementById('langBtn')?.addEventListener('click', toggleLanguage);
document.getElementById('langBtnMobile')?.addEventListener('click', toggleLanguage);

// -----------------------------
// Unified Accessible SMS Modal
// -----------------------------
let smsModalTrigger = null;
let currentSmsMessage = "";

function isSmsModalOpen() {
    const smsModal = _qS("#smsModal");
    return Boolean(smsModal && !smsModal.classList.contains("hidden"));
}

function getFocusableElements(container) {
    if (!container) return [];
    return _qSA(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        container
    ).filter(el => !el.classList.contains("hidden") && el.offsetParent !== null);
}

function openSmsModal({ message, triggerEl } = {}) {
    const smsModal = _qS("#smsModal");
    if (!smsModal) return;

    // Close quote jump modal if open so dialogs never stack
    if (quoteModal && !quoteModal.classList.contains("hidden")) {
        closeModal();
    }

    smsModalTrigger = triggerEl || document.activeElement;
    currentSmsMessage = (message && String(message).trim()) || getDefaultSmsMessage();

    const previewEl = _qS("#smsMessagePreview", smsModal);
    if (previewEl) {
        previewEl.textContent = currentSmsMessage;
    }

    const emailFallback = _qS("#smsEmailFallback", smsModal);
    if (emailFallback) {
        emailFallback.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent("Dumpster Quote Request")}&body=${encodeURIComponent(currentSmsMessage)}`;
    }

    const qrImage = _qS("#smsQrCode", smsModal);
    const qrWrap = _qS("#smsQrWrap", smsModal);
    const qrFallback = _qS("#smsQrFallback", smsModal);

    if (qrFallback) qrFallback.classList.add("hidden");
    if (qrWrap) qrWrap.classList.remove("hidden");

    if (qrImage) {
        qrImage.onload = () => {
            if (qrImage.naturalWidth > 0) {
                qrImage.classList.remove("hidden");
                qrWrap?.classList.remove("hidden");
                qrFallback?.classList.add("hidden");
            }
        };
        qrImage.onerror = () => {
            qrImage.classList.add("hidden");
            qrWrap?.classList.add("hidden");
            qrFallback?.classList.remove("hidden");
        };
        const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${currentSmsMessage}`);
        qrImage.classList.remove("hidden");
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
    }

    smsModal.classList.remove("hidden");
    const closeBtn = _qS("#closeSmsModal", smsModal);
    (closeBtn || getFocusableElements(smsModal)[0])?.focus?.();
}

function closeSmsModal() {
    const smsModal = _qS("#smsModal");
    if (!smsModal || smsModal.classList.contains("hidden")) return;
    smsModal.classList.add("hidden");
    if (smsModalTrigger && smsModalTrigger.isConnected && typeof smsModalTrigger.focus === "function") {
        smsModalTrigger.focus();
    }
    smsModalTrigger = null;
}

function setupSmsFeature() {
    const smsModal = _qS("#smsModal");
    const closeBtn = _qS("#closeSmsModal");
    const copyMsgBtn = _qS("#copySmsMessageBtn");
    const copyNumBtn = _qS("#copySmsNumberBtn");

    // Delegated interception for every sms: link across the page on desktop
    document.addEventListener("click", (e) => {
        const link = e.target?.closest?.('a[href^="sms:"]');
        if (!link) return;
        if (isMobileUserAgent()) return; // preserve native mobile sms: launch
        e.preventDefault();
        const message = extractSmsBody(link.getAttribute("href") || "");
        openSmsModal({ message, triggerEl: link });
    });

    closeBtn?.addEventListener("click", closeSmsModal);
    smsModal?.addEventListener("click", (e) => {
        if (e.target === smsModal) closeSmsModal();
    });

    // Focus trap inside #smsModal while open
    smsModal?.addEventListener("keydown", (e) => {
        if (e.key !== "Tab" || !isSmsModalOpen()) return;
        const focusables = getFocusableElements(smsModal);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    });

    copyMsgBtn?.addEventListener("click", async () => {
        const text = _qS("#smsMessagePreview", smsModal)?.textContent?.trim() || currentSmsMessage;
        try {
            await copyTextToClipboard(text);
            flashButtonLabel(copyMsgBtn, true);
        } catch {
            flashButtonLabel(copyMsgBtn, false);
        }
    });

    copyNumBtn?.addEventListener("click", async () => {
        try {
            await copyTextToClipboard(BUSINESS.phoneDisplay);
            flashButtonLabel(copyNumBtn, true);
        } catch {
            flashButtonLabel(copyNumBtn, false);
        }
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

    if (!calendarDays || !bookNowBtn) return; // Exit if no calendar on page

    let displayedMonth = new Date();
    let selectedDate = null;
    let selectedTimeSlot = null;
    let selectedSize = null;
    let selectedDebris = bookingDebrisSelect?.value || "Household Junk";
    let currentBookingMsg = "";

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
            currentBookingMsg = "";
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

        currentBookingMsg = msg;
        const smsHref = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        
        if (isMobileUserAgent()) {
            bookNowBtn.href = smsHref;
            bookNowBtn.removeAttribute('target');
        } else {
            bookNowBtn.href = "#";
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

        if (!isMobileUserAgent()) {
            e.preventDefault();
            openSmsModal({ message: currentBookingMsg, triggerEl: bookNowBtn });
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
showStep(1);
setBusinessLinks();
loadProgress();
setupSmsFeature();
setupCalendar();
setupScrollReveal();

