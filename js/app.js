// -----------------------------
// Config (replace with real values)
// -----------------------------
const BUSINESS = {
    phoneDisplay: "(559) 495-8034",
    phoneDisplayNbsp: "(559) 495\u20118034",
    phoneTel: "+15594958034",
    smsNumber: "+15594958034",
    email: "will@bigbrosdumpster.com",
    quoteEndpoint: "/api/quote",
    googleReviewUrl: "https://g.page/r/CXZ1QsLG5e_dEBM/review"
};

function t(key, fallback = "") {
    if (typeof i18n !== "undefined" && typeof lang !== "undefined") {
        return i18n[lang]?.[key] || i18n.en?.[key] || fallback;
    }
    return fallback;
}

function escapeHtml(str) {
    return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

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
let activeConfirmation = null;
let hasSubmitError = false;
let isSubmitting = false;

const DEBRIS_KEYS = {
    "Household junk": "debris.household",
    "Construction debris": "debris.construction",
    "Yard waste": "debris.yard",
    "Concrete / dirt (heavy)": "debris.heavy"
};

const PLACEMENT_KEYS = {
    "Driveway": "place.driveway",
    "Street (may require permit)": "place.street",
    "Jobsite": "place.jobsite"
};

// Service ZIP hints (not exhaustive)
const coreZips = new Set([
    // Fresno
    "93701", "93702", "93703", "93704", "93705", "93706", "93710", "93711", "93720", "93721", "93722", "93723", "93725", "93726", "93727", "93728", "93730",
    // Clovis
    "93611", "93612", "93619"
]);

function getStepName(n) {
    const fallback = { 1: "Location", 2: "Size", 3: "Details", 4: "Send" }[n] || "";
    return t(`quote.step${n}`, fallback);
}

function showStep(n) {
    step = n;
    steps.forEach(s => s.classList.toggle('hidden', Number(s.dataset.step) !== step));
    if (stepNum) stepNum.textContent = String(step);
    if (stepLabel) {
        stepLabel.textContent = getStepName(step);
        stepLabel.classList.remove('step-label--confirmed');
    }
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

function setFieldError(id, msgKey) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("input--error");
    el.setAttribute("aria-invalid", "true");

    const container = el.closest("label") || el.parentElement;
    if (!container) return;

    let errEl = container.querySelector(`[data-field-error="${id}"]`);
    if (!errEl) {
        errEl = document.createElement("span");
        errEl.className = "field-error";
        errEl.setAttribute("data-field-error", id);
        errEl.setAttribute("role", "alert");
        container.appendChild(errEl);
    }
    errEl.setAttribute("data-error-key", msgKey);
    errEl.textContent = t(msgKey);
}

function clearFieldError(id) {
    const el = document.getElementById(id);
    if (el) {
        el.classList.remove("input--error");
        el.removeAttribute("aria-invalid");
    }
    document.querySelectorAll(`[data-field-error="${id}"]`).forEach(node => node.remove());
}

function refreshFieldErrors() {
    _qSA("[data-field-error][data-error-key]").forEach(el => {
        const key = el.getAttribute("data-error-key");
        if (key) el.textContent = t(key);
    });
}

function requireField(id) {
    const el = document.getElementById(id);
    if (!el) return false;
    const val = (el.value || "").trim();
    if (!val) {
        el.classList.add("input--error");
        setTimeout(() => el.classList.remove("input--error"), 700);
        el.focus?.();
        return false;
    }
    return true;
}

function getQuoteData() {
    const hpInput = form?.querySelector('input[name="website"]');
    return {
        zip: _qS("#zip")?.value?.trim() || "",
        size: _qS("#size")?.value?.trim() || "",
        debris: _qS("#debris")?.value?.trim() || "",
        date: _qS("#date")?.value?.trim() || "",
        placement: _qS("#placement")?.value?.trim() || "Driveway",
        name: _qS("#name")?.value?.trim() || "",
        phone: _qS("#phone")?.value?.trim() || "",
        notes: _qS("#notes")?.value?.trim() || "",
        lang: typeof lang !== "undefined" ? lang : "en",
        page: window.location.pathname || "/",
        website: hpInput?.value || ""
    };
}

function formatLocalizedDebris(val) {
    const key = DEBRIS_KEYS[val];
    return key ? t(key, val) : val;
}

function formatLocalizedPlacement(val) {
    const key = PLACEMENT_KEYS[val];
    return key ? t(key, val) : val;
}

function formatLocalizedDate(dateVal) {
    if (!dateVal || dateVal === "ASAP") return t("quote.asap", "ASAP");
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateVal);
    if (!match) return dateVal;
    const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    const tomorrow = new Date();
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (target.getTime() === tomorrow.getTime()) {
        return t("quote.tomorrow", "Tomorrow");
    }
    return target.toLocaleDateString(lang === "es" ? "es-US" : "en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

function buildConfirmationCopyText(data) {
    const rate = data.size === "20" ? "$499" : "$399";
    const zipLine = coreZips.has(data.zip) ? `${data.zip} (${t("quote.areaCore", "Fresno/Clovis")})` : data.zip;
    const lines = [
        `${t("quote.refLabel", "Reference ID")}: ${data.referenceId}`,
        `${t("quote.sumZip", "ZIP")}: ${zipLine}`,
        `${t("quote.sumSize", "Size")}: ${data.size} ${t("quote.yardUnit", "yard")} · ${rate} ${t("pricing.flat", "flat")}`,
        `${t("quote.sumDebris", "Debris")}: ${formatLocalizedDebris(data.debris)}`,
        `${t("quote.sumDelivery", "Delivery")}: ${formatLocalizedDate(data.date)} · ${formatLocalizedPlacement(data.placement)}`,
        `${t("quote.sumContact", "Contact")}: ${data.name} · ${data.phone}`,
        data.notes ? `${t("quote.sumNotes", "Notes")}: ${data.notes}` : ""
    ].filter(Boolean);
    return lines.join("\n");
}

function buildSummary() {
    const data = getQuoteData();
    const lines = [
        `${t("quote.sumZip", "ZIP")}: ${data.zip}`,
        `${t("quote.sumSize", "Size")}: ${data.size ? data.size + ' ' + t("quote.yardUnit", "yard") : ''}`,
        `${t("quote.sumDebris", "Debris")}: ${formatLocalizedDebris(data.debris)}`,
        `${t("quote.sumDelivery", "Delivery")}: ${formatLocalizedDate(data.date)} · ${formatLocalizedPlacement(data.placement)}`,
        `${t("quote.sumContact", "Contact")}: ${[data.name, data.phone].filter(Boolean).join(" · ")}`,
        data.notes ? `${t("quote.sumNotes", "Notes")}: ${data.notes}` : ""
    ].filter(Boolean);

    const summaryText = lines.join("\n");
    const summaryEl = _qS("#summary");
    if (summaryEl) summaryEl.textContent = summaryText;
    updateMobileSmsLink();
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
            clearFieldError(id);
            if (step === 4) buildSummary();
            saveProgress();
        });
    });
});

async function copyTextWithFeedback(text, btn, labelEl) {
    const target = labelEl || btn;
    if (!target) return;
    const oldText = target.textContent;
    try {
        await navigator.clipboard.writeText(text);
        target.textContent = t("quote.copied", "Copied");
        setTimeout(() => { target.textContent = oldText; }, 1600);
    } catch (e) {
        target.textContent = t("quote.copyFailed", "Copy failed");
        btn?.classList.add("is-error-text");
        setTimeout(() => {
            target.textContent = oldText;
            btn?.classList.remove("is-error-text");
        }, 1600);
    }
}

// Copy summary
_qS("#copyBtn")?.addEventListener('click', () => {
    const text = buildSummary();
    copyTextWithFeedback(text, _qS("#copyBtn"));
});

function getQuoteSmsHref() {
    const msg = `Big Bros Dumpster Quote Request\n${buildSummary()}`;
    return `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
}

function updateMobileSmsLink() {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (!isMobile || !form) return;
    const step4 = _qS('.step[data-step="4"]', form);
    const sendNote = step4?.querySelector('[data-i18n="quote.sendNote"]');
    if (!step4 || !sendNote) return;

    let wrap = _qS("#quoteMobileSms", step4);
    if (!wrap) {
        wrap = document.createElement("p");
        wrap.id = "quoteMobileSms";
        wrap.className = "quote-mobile-sms";
        sendNote.insertAdjacentElement("afterend", wrap);
    }
    wrap.innerHTML = `<a href="${escapeHtml(getQuoteSmsHref())}">${escapeHtml(t("quote.orTextMobile", "Or text us directly"))}</a>`;
}

function openSmsFallback() {
    const msg = `Big Bros Dumpster Quote Request\n${buildSummary()}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile) {
        window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        return;
    }
    const smsModal = _qS("#smsModal");
    const qrImage = _qS("#smsQrCode");
    if (qrImage) {
        qrImage.dataset.customSms = "true";
        const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${msg}`);
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
        qrImage.classList.remove("hidden");
    }
    smsModal?.classList.remove("hidden");
}

function clearErrorBanner() {
    hasSubmitError = false;
    _qS("#quoteError")?.remove();
}

function renderErrorBanner() {
    if (!form) return;
    const step4 = _qS('.step[data-step="4"]', form);
    if (!step4) return;

    hasSubmitError = true;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    let banner = _qS("#quoteError", step4);
    if (!banner) {
        banner = document.createElement("div");
        banner.id = "quoteError";
        banner.className = "quote-error-banner";
        banner.setAttribute("role", "alert");
        step4.appendChild(banner);
    }

    banner.innerHTML = `
        <p class="quote-error-banner__title">${escapeHtml(t("quote.errTitle", "We couldn't send your request right now"))}</p>
        <p class="quote-error-banner__body">${escapeHtml(t("quote.errBody", "Your details are still saved here. Try again, or reach the brothers directly below."))}</p>
        <div class="quote-error-banner__actions">
            <button type="button" id="quoteRetryBtn" class="btn-primary">${escapeHtml(t("quote.retry", "Retry"))}</button>
            <button type="button" id="quoteErrCopyBtn" class="btn-ghost">${escapeHtml(t("quote.copy", "Copy details"))}</button>
            <button type="button" id="quoteErrSmsBtn" class="btn-ghost">${escapeHtml(isMobile ? t("quote.textMobile", "Text us") : t("quote.textQr", "Text via QR"))}</button>
            <a href="tel:${escapeHtml(BUSINESS.phoneTel)}" class="btn-ghost price">${escapeHtml(t("quote.callNow", `Call ${BUSINESS.phoneDisplayNbsp}`))}</a>
        </div>
    `;

    _qS("#quoteRetryBtn", banner)?.addEventListener("click", () => {
        submitQuoteForm();
    });
    _qS("#quoteErrCopyBtn", banner)?.addEventListener("click", () => {
        copyTextWithFeedback(buildSummary(), _qS("#quoteErrCopyBtn", banner));
    });
    _qS("#quoteErrSmsBtn", banner)?.addEventListener("click", () => {
        openSmsFallback();
    });

    banner.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function resetQuoteFlow() {
    try { localStorage.removeItem("bigBrosLead"); } catch (e) { /* private mode */ }
    activeConfirmation = null;
    clearErrorBanner();
    _qS("#quoteConfirmation")?.remove();

    ["zip", "size", "debris", "date", "name", "phone", "notes"].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = "";
        clearFieldError(id);
    });
    const placementEl = _qS("#placement");
    if (placementEl) placementEl.selectedIndex = 0;

    _qSA(".sizeBtn, .debrisBtn").forEach(b => b.classList.remove("is-selected"));
    const zipStatus = _qS("#zipStatus");
    if (zipStatus) {
        zipStatus.classList.add("hidden");
        zipStatus.textContent = "";
    }

    form?.classList.remove("hidden");
    showStep(1);
    document.getElementById("zip")?.focus();
}

function renderConfirmationCard(data) {
    if (!form) return;
    activeConfirmation = data;
    clearErrorBanner();

    if (stepNum) stepNum.textContent = "4";
    if (stepLabel) {
        stepLabel.textContent = t("quote.stepConfirmed", "Confirmed");
        stepLabel.classList.add("step-label--confirmed");
    }
    if (progress) progress.style.width = "100%";

    form.classList.add("hidden");

    const rate = data.size === "20" ? "$499" : "$399";
    const zipText = coreZips.has(data.zip)
        ? `${data.zip} (${t("quote.areaCore", "Fresno/Clovis")})`
        : data.zip;
    const deliveryText = `${formatLocalizedDate(data.date)} · ${formatLocalizedPlacement(data.placement)}`;

    let card = _qS("#quoteConfirmation");
    if (!card) {
        card = document.createElement("div");
        card.id = "quoteConfirmation";
        card.className = "quote-confirm";
        card.setAttribute("role", "status");
        card.setAttribute("aria-live", "polite");
        form.insertAdjacentElement("afterend", card);
    }

    card.innerHTML = `
        <div class="quote-confirm__badges">
            <span class="chip chip--green">
                <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M16.5 5.5L8.25 13.75L4 9.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
                <span>${escapeHtml(t("quote.confirmBadge", "Request received"))}</span>
            </span>
            <span class="pill-promise">${escapeHtml(t("promise.reply", "Reply in ~15 min"))}</span>
        </div>

        <div>
            <h3 class="font-display text-2xl font-semibold text-ink">${escapeHtml(t("quote.confirmTitle", "We've got your quote request"))}</h3>
            <p class="mt-1.5 text-sm sm:text-base text-stone">
                ${escapeHtml(t("quote.confirmBodyPrefix", "One of the brothers will text or call"))}
                <span class="price text-ink">${escapeHtml(data.phone)}</span>
                ${escapeHtml(t("quote.confirmBodySuffix", "shortly with your exact flat-rate quote and delivery window."))}
            </p>
        </div>

        <div class="quote-ref-row">
            <span class="mono text-sm font-semibold">${escapeHtml(t("quote.refLabel", "Reference ID"))}: ${escapeHtml(data.referenceId)}</span>
            <svg class="quote-ref-row__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3zm3 5h6m-6 4h6m-6 4h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </div>

        <dl class="quote-summary-grid">
            <div>
                <dt>${escapeHtml(t("quote.sumZip", "ZIP"))}</dt>
                <dd>${escapeHtml(zipText)}</dd>
            </div>
            <div>
                <dt>${escapeHtml(t("quote.sumSize", "Size"))}</dt>
                <dd>${escapeHtml(data.size)} ${escapeHtml(t("quote.yardUnit", "yard"))} · <span class="price">${escapeHtml(rate)}</span> ${escapeHtml(t("pricing.flat", "flat"))}</dd>
            </div>
            <div>
                <dt>${escapeHtml(t("quote.sumDebris", "Debris"))}</dt>
                <dd>${escapeHtml(formatLocalizedDebris(data.debris))}</dd>
            </div>
            <div>
                <dt>${escapeHtml(t("quote.sumDelivery", "Delivery"))}</dt>
                <dd>${escapeHtml(deliveryText)}</dd>
            </div>
            <div class="quote-summary-grid__full">
                <dt>${escapeHtml(t("quote.sumContact", "Contact"))}</dt>
                <dd>${escapeHtml(data.name)} · <span class="price">${escapeHtml(data.phone)}</span></dd>
            </div>
            ${data.notes ? `
            <div class="quote-summary-grid__full">
                <dt>${escapeHtml(t("quote.sumNotes", "Notes"))}</dt>
                <dd>${escapeHtml(data.notes)}</dd>
            </div>` : ""}
        </dl>

        <div class="quote-confirm-actions">
            <div class="quote-confirm-actions__btns">
                <button type="button" id="confirmCopyBtn" class="btn-ghost">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" stroke-width="1.8"/>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="1.8"/>
                    </svg>
                    <span id="confirmCopyLabel">${escapeHtml(t("quote.copy", "Copy details"))}</span>
                </button>
                <button type="button" id="startAnotherBtn" class="btn-ghost">${escapeHtml(t("quote.startAnother", "Start another quote"))}</button>
            </div>
            <p class="quote-confirm-call">
                ${escapeHtml(t("quote.needSooner", "Need it sooner? Call"))}
                <a href="tel:${escapeHtml(BUSINESS.phoneTel)}" class="price">${escapeHtml(BUSINESS.phoneDisplayNbsp)}</a>
            </p>
        </div>
    `;

    _qS("#confirmCopyBtn", card)?.addEventListener("click", () => {
        copyTextWithFeedback(
            buildConfirmationCopyText(data),
            _qS("#confirmCopyBtn", card),
            _qS("#confirmCopyLabel", card)
        );
    });
    _qS("#startAnotherBtn", card)?.addEventListener("click", resetQuoteFlow);
}

function setSubmittingState(loading) {
    isSubmitting = loading;
    const submitBtn = form?.querySelector('button[type="submit"]');
    if (!submitBtn) return;
    submitBtn.disabled = loading;
    submitBtn.classList.toggle("is-loading", loading);
    submitBtn.setAttribute("aria-busy", loading ? "true" : "false");
    submitBtn.textContent = loading
        ? t("quote.sending", "Sending request…")
        : t("quote.send", "Send request");
}

function validateBeforeSubmit(data) {
    if (!/^\d{5}$/.test(data.zip)) {
        showStep(1);
        validateZip();
        setFieldError("zip", "quote.errZip");
        document.getElementById("zip")?.focus();
        return false;
    }
    if (data.size !== "14" && data.size !== "20") {
        showStep(2);
        return false;
    }
    if (!data.debris) {
        showStep(3);
        return false;
    }

    let validStep4 = true;
    let firstInvalid = null;

    if (!data.name) {
        setFieldError("name", "quote.errName");
        validStep4 = false;
        firstInvalid = firstInvalid || document.getElementById("name");
    } else {
        clearFieldError("name");
    }

    const phoneDigits = data.phone.replace(/\D/g, "");
    if (!data.phone || phoneDigits.length < 7 || phoneDigits.length > 15) {
        setFieldError("phone", "quote.errPhone");
        validStep4 = false;
        firstInvalid = firstInvalid || document.getElementById("phone");
    } else {
        clearFieldError("phone");
    }

    if (!validStep4) {
        showStep(4);
        firstInvalid?.focus();
    }
    return validStep4;
}

async function submitQuoteForm() {
    if (!form || isSubmitting) return;
    const data = getQuoteData();
    if (!validateBeforeSubmit(data)) return;

    clearErrorBanner();
    setSubmittingState(true);

    try {
        const response = await fetch(BUSINESS.quoteEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.ok) {
            if (response.status === 400 && result.fields) {
                if (result.fields.name) setFieldError("name", "quote.errName");
                if (result.fields.phone) setFieldError("phone", "quote.errPhone");
                if (result.fields.zip) {
                    showStep(1);
                    setFieldError("zip", "quote.errZip");
                }
                return;
            }
            renderErrorBanner();
            return;
        }

        renderConfirmationCard({
            ...data,
            referenceId: result.referenceId || `BB-${data.zip}-000`
        });
    } catch (err) {
        renderErrorBanner();
    } finally {
        setSubmittingState(false);
    }
}

// Submit -> POST to Vercel serverless /api/quote (no desktop mailto redirect)
form?.addEventListener('submit', (e) => {
    e.preventDefault();
    submitQuoteForm();
});

function onLanguageChanged() {
    applyLang();
    validateZip();
    refreshFieldErrors();
    if (activeConfirmation) {
        renderConfirmationCard(activeConfirmation);
    } else {
        if (stepLabel) stepLabel.textContent = getStepName(step);
        if (step === 4) buildSummary();
        if (hasSubmitError) renderErrorBanner();
        if (isSubmitting) setSubmittingState(true);
    }
}

// -----------------------------
// Language toggle
// -----------------------------
document.getElementById('langBtn')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    onLanguageChanged();
});

document.getElementById('langBtnMobile')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en';
    onLanguageChanged();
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
showStep(1);
setBusinessLinks();
loadProgress();
setupSmsFeature();
setupCalendar();
setupScrollReveal();

