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

// Cards select -> prefill and jump to booking (if on page) or quote
_qSA("[data-size-pick]").forEach(btn => {
    btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-size-pick');
        const bookingSection = document.getElementById('booking');
        if (bookingSection) {
            const targetSizeBtn = _qS(`.bookingSizeBtn[data-size="${val}"]`);
            if (targetSizeBtn) targetSizeBtn.click();
            bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }
        document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showStep(1);
        setTimeout(() => {
            showStep(2);
            const sizeEl = _qS("#size");
            if (sizeEl) sizeEl.value = val;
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
        btn.classList.add("border-red-600", "text-red-600");
        setTimeout(() => { btn.textContent = old; btn.classList.remove("border-red-600", "text-red-600"); }, 1500);
    }
});

// Submit -> prefer SMS (mobile) else email
form?.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!requireField('zip') || !requireField('size') || !requireField('debris')) {
        showStep(1);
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
let onLangChangeCallbacks = [];

function handleLangToggle() {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    validateZip();
    if (step === 4) buildSummary();
    onLangChangeCallbacks.forEach(fn => { try { fn(); } catch (_) {} });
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
// Booking Calendar & Stripe Checkout Interactivity
// -----------------------------
const BOOKING_STATE_KEY = 'bigBrosBookingState';
const BOOKING_PRICES = { '14': 399, '20': 499 };
const HEAVY_DEBRIS_RE = /\b(dirt|soil|concrete|asphalt|brick|masonry|roofing|shingles?|heavy)\b/i;

function formatLocalISO(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function parseLocalISO(isoStr) {
    if (!isoStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return null;
    const [y, m, d] = isoStr.split('-').map(Number);
    return new Date(y, m - 1, d);
}

function setupCalendar() {
    const calendarMonth = _qS("#calendarMonth");
    const calendarDays = _qS("#calendarDays");
    const prevMonthBtn = _qS("#prevMonth");
    const nextMonthBtn = _qS("#nextMonth");
    const selectedDateLabel = _qS("#selectedDate");
    const timeSlots = _qSA("#booking .timeSlot");
    const bookingSizeBtns = _qSA(".bookingSizeBtn");
    const bookingDebrisSelect = _qS("#bookingDebris");
    const bookingZipInput = _qS("#bookingZip");
    const bookingZipStatus = _qS("#bookingZipStatus");
    const bookingAddressInput = _qS("#bookingAddress");
    const bookingQuoteNotice = _qS("#bookingQuoteNotice");
    const bookingError = _qS("#bookingError");
    const bookingCanceledNotice = _qS("#bookingCanceledNotice");
    const bookingCtaPrice = _qS("#bookingCtaPrice");
    const bookNowBtn = _qS("#bookNowBtn");
    const bookingSmsBtn = _qS("#bookingSmsBtn");
    const bookingSmsLabel = _qS("#bookingSmsLabel");
    const smsModal = _qS("#smsModal");
    const qrImage = _qS("#smsQrCode");

    if (!calendarDays || !bookNowBtn) return; // Exit if no calendar on page

    let displayedMonth = new Date();
    displayedMonth.setDate(1);
    let selectedDate = null;
    let selectedTimeSlot = null;
    let selectedTimeLabel = null;
    let selectedSize = "14";
    let selectedDebris = bookingDebrisSelect?.value || "Household Junk";
    let isSubmitting = false;

    function getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    function saveBookingState() {
        try {
            const payload = {
                date: selectedDate ? formatLocalISO(selectedDate) : "",
                timeSlot: selectedTimeSlot || "",
                timeLabel: selectedTimeLabel || "",
                size: selectedSize || "14",
                debris: selectedDebris || "Household Junk",
                zip: (bookingZipInput?.value || "").trim(),
                address: (bookingAddressInput?.value || "").trim(),
                savedAt: Date.now()
            };
            localStorage.setItem(BOOKING_STATE_KEY, JSON.stringify(payload));
            sessionStorage.setItem(BOOKING_STATE_KEY, JSON.stringify(payload));
        } catch (_) {}
    }

    function restoreBookingState() {
        const params = new URLSearchParams(window.location.search);
        const paramSize = params.get("size");
        const isCanceled = params.get("order") === "canceled";

        try {
            const raw = sessionStorage.getItem(BOOKING_STATE_KEY) || localStorage.getItem(BOOKING_STATE_KEY);
            if (raw) {
                const saved = JSON.parse(raw);
                const maxAge = 24 * 60 * 60 * 1000;
                if (Date.now() - (saved.savedAt || 0) <= maxAge) {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const parsedDate = parseLocalISO(saved.date);
                    if (parsedDate && parsedDate >= today) {
                        selectedDate = parsedDate;
                        displayedMonth = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
                    }
                    if (saved.timeSlot) {
                        const slotBtn = timeSlots.find(s => s.getAttribute("data-time") === saved.timeSlot);
                        if (slotBtn) {
                            timeSlots.forEach(s => s.classList.remove("is-selected"));
                            slotBtn.classList.add("is-selected");
                            selectedTimeSlot = saved.timeSlot;
                            selectedTimeLabel = slotBtn.textContent.trim();
                            const parentDetails = slotBtn.closest("details");
                            if (parentDetails) parentDetails.open = true;
                        }
                    }
                    if (saved.size === "14" || saved.size === "20") {
                        selectedSize = saved.size;
                    }
                    if (saved.debris && bookingDebrisSelect) {
                        const match = Array.from(bookingDebrisSelect.options).find(o => o.value === saved.debris);
                        if (match) {
                            bookingDebrisSelect.value = saved.debris;
                            selectedDebris = saved.debris;
                        }
                    }
                    if (saved.zip && bookingZipInput) bookingZipInput.value = saved.zip;
                    if (saved.address && bookingAddressInput) bookingAddressInput.value = saved.address;
                }
            }
        } catch (_) {}

        if (paramSize === "14" || paramSize === "20") {
            selectedSize = paramSize;
        }

        if (isCanceled && bookingCanceledNotice) {
            bookingCanceledNotice.classList.remove("hidden");
            setTimeout(() => {
                document.getElementById("booking")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 120);
        }
    }

    function showBookingError(msg) {
        if (!bookingError) return;
        if (!msg) {
            bookingError.textContent = "";
            bookingError.classList.add("hidden");
            return;
        }
        bookingError.textContent = msg;
        bookingError.classList.remove("hidden");
    }

    function applySizeSelection(size) {
        selectedSize = size === "20" ? "20" : "14";
        bookingSizeBtns.forEach(b => {
            const active = b.getAttribute("data-size") === selectedSize;
            b.classList.toggle("is-selected", active);
            b.setAttribute("aria-pressed", active ? "true" : "false");
        });
        if (bookingCtaPrice) {
            bookingCtaPrice.textContent = `$${BOOKING_PRICES[selectedSize]}`;
        }
    }

    function evaluateQuoteRequirement() {
        const zip = (bookingZipInput?.value || "").trim();
        const isFiveDigitZip = /^\d{5}$/.test(zip);
        const isOutOfArea = isFiveDigitZip && !coreZips.has(zip);
        const isInArea = isFiveDigitZip && coreZips.has(zip);
        const isHeavy = HEAVY_DEBRIS_RE.test(selectedDebris);

        // Update ZIP inline status
        if (bookingZipStatus) {
            if (!zip) {
                bookingZipStatus.textContent = "";
                bookingZipStatus.className = "mt-1.5 text-xs hidden";
            } else if (!isFiveDigitZip) {
                bookingZipStatus.textContent = lang === 'es' ? "Ingrese 5 dígitos" : "Enter a 5-digit ZIP";
                bookingZipStatus.className = "mt-1.5 text-xs text-stone";
            } else if (isInArea) {
                bookingZipStatus.textContent = lang === 'es' ? "✓ En área de servicio (Fresno/Clovis)" : "✓ In service area (Fresno/Clovis)";
                bookingZipStatus.className = "mt-1.5 text-xs font-medium text-green";
            } else {
                bookingZipStatus.textContent = lang === 'es' ? "Fuera de tarifa fija — cotización por texto" : "Outside flat-rate zone — custom quote";
                bookingZipStatus.className = "mt-1.5 text-xs font-medium text-orange-deep";
            }
        }

        const needsCustomQuote = isHeavy || isOutOfArea;

        if (bookingQuoteNotice) {
            if (needsCustomQuote) {
                let noticeMsg = "";
                if (isHeavy && isOutOfArea) {
                    noticeMsg = lang === 'es'
                        ? "Tierra, concreto, techos y códigos postales fuera de Fresno/Clovis requieren cotización previa. Envíenos un texto con sus detalles para un precio exacto."
                        : "Dirt, concrete, roofing, and ZIP codes outside Fresno & Clovis require an upfront quote. Text us your prefilled details below for an exact price.";
                } else if (isHeavy) {
                    noticeMsg = lang === 'es'
                        ? "Tierra, concreto y techos se cotizan por adelantado para evitar cargos por sobrepeso. Envíenos un texto con sus detalles abajo."
                        : "Dirt, concrete, and roofing are quoted up front so you never get hit with overweight fees. Text us your prefilled details below.";
                } else {
                    noticeMsg = lang === 'es'
                        ? `El código postal ${zip} está fuera de nuestra zona fija de Fresno y Clovis. Envíenos un texto para confirmar disponibilidad y precio.`
                        : `ZIP ${zip} is outside our flat-rate Fresno & Clovis zone. Text us your details below and we'll confirm availability and an upfront price.`;
                }
                bookingQuoteNotice.textContent = noticeMsg;
                bookingQuoteNotice.classList.remove("hidden");
            } else {
                bookingQuoteNotice.textContent = "";
                bookingQuoteNotice.classList.add("hidden");
            }
        }

        if (!isSubmitting) {
            bookNowBtn.disabled = needsCustomQuote;
            bookNowBtn.setAttribute("aria-disabled", needsCustomQuote ? "true" : "false");
        }

        if (bookingSmsBtn) {
            bookingSmsBtn.classList.toggle("btn-ghost--highlight", needsCustomQuote);
        }
        if (bookingSmsLabel) {
            const key = needsCustomQuote ? "booking.smsCustomQuote" : "booking.smsFallback";
            bookingSmsLabel.setAttribute("data-i18n", key);
            if (typeof i18n !== "undefined" && i18n[lang]?.[key]) {
                bookingSmsLabel.textContent = i18n[lang][key];
            }
        }

        return { needsCustomQuote, isHeavy, isOutOfArea, isInArea, isFiveDigitZip };
    }

    function renderCalendar() {
        const year = displayedMonth.getFullYear();
        const month = displayedMonth.getMonth();
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (calendarMonth) {
            calendarMonth.textContent = displayedMonth.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', {
                month: 'long',
                year: 'numeric'
            });
        }

        if (prevMonthBtn) {
            const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
            prevMonthBtn.disabled = isCurrentMonth;
            prevMonthBtn.style.opacity = isCurrentMonth ? "0.4" : "1";
            prevMonthBtn.style.cursor = isCurrentMonth ? "not-allowed" : "pointer";
        }

        calendarDays.innerHTML = "";
        const firstDayIndex = new Date(year, month, 1).getDay();
        const daysInMonth = getDaysInMonth(year, month);

        for (let i = 0; i < firstDayIndex; i++) {
            const emptyCell = document.createElement("div");
            emptyCell.className = "cal-cell--empty";
            calendarDays.appendChild(emptyCell);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const cellDate = new Date(year, month, day);
            const isPast = cellDate < today;
            const isSelected = selectedDate && cellDate.toDateString() === selectedDate.toDateString();

            const cell = document.createElement("button");
            cell.type = "button";
            cell.textContent = String(day);
            cell.dataset.date = formatLocalISO(cellDate);
            cell.className = "cal-cell font-semibold select-none";

            if (isPast) {
                cell.className = "cal-cell cal-cell--past select-none";
                cell.disabled = true;
            } else if (isSelected) {
                cell.className = "cal-cell cal-cell--selected font-bold select-none";
                cell.setAttribute("aria-pressed", "true");
            } else {
                cell.addEventListener("click", () => {
                    selectedDate = cellDate;
                    showBookingError("");
                    renderCalendar();
                    updateSelectedDateLabel();
                    updateSmsLink();
                    saveBookingState();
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
                day: 'numeric'
            });
            selectedDateLabel.classList.remove('text-stone');
            selectedDateLabel.classList.add('text-ink', 'font-medium');
        } else {
            selectedDateLabel.textContent = lang === 'es' ? "Seleccione una fecha" : "Select a date";
            selectedDateLabel.classList.remove('text-ink', 'font-medium');
            selectedDateLabel.classList.add('text-stone');
        }
    }

    function buildSmsMessage() {
        const dateStr = selectedDate
            ? selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : "(choose date)";
        const timeStr = selectedTimeLabel || selectedTimeSlot || "(choose time)";
        const sizeStr = selectedSize ? `${selectedSize}-yard` : "(choose size)";
        const zipStr = (bookingZipInput?.value || "").trim() || "(ZIP)";
        const addrStr = (bookingAddressInput?.value || "").trim();

        const isQuote = HEAVY_DEBRIS_RE.test(selectedDebris) || (/^\d{5}$/.test(zipStr) && !coreZips.has(zipStr));
        let msg = isQuote
            ? `Hi Big Bros — I need a custom quote for a dumpster drop-off:\n`
            : `Hi Big Bros — I want to check availability for a dumpster drop-off:\n`;
        msg += `Date: ${dateStr}\n`;
        msg += `Time window: ${timeStr}\n`;
        msg += `Size: ${sizeStr}\n`;
        msg += `Debris: ${selectedDebris}\n`;
        msg += `ZIP: ${zipStr}`;
        if (addrStr) msg += `\nAddress: ${addrStr}`;
        return msg;
    }

    function updateSmsLink() {
        if (!bookingSmsBtn) return;
        const msg = buildSmsMessage();
        const smsHref = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        bookingSmsBtn.href = smsHref;
    }

    // Month Navigation Listeners
    prevMonthBtn?.addEventListener("click", () => {
        displayedMonth.setMonth(displayedMonth.getMonth() - 1);
        renderCalendar();
    });

    nextMonthBtn?.addEventListener("click", () => {
        displayedMonth.setMonth(displayedMonth.getMonth() + 1);
        renderCalendar();
    });

    // Time Slot Click Listeners
    timeSlots.forEach(slot => {
        slot.addEventListener("click", () => {
            timeSlots.forEach(s => {
                s.classList.remove("is-selected");
                s.setAttribute("aria-pressed", "false");
            });
            slot.classList.add("is-selected");
            slot.setAttribute("aria-pressed", "true");
            selectedTimeSlot = slot.getAttribute("data-time") || slot.textContent.trim();
            selectedTimeLabel = slot.textContent.trim();
            showBookingError("");
            updateSmsLink();
            saveBookingState();
        });
    });

    // Dumpster Size Buttons
    bookingSizeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            applySizeSelection(btn.getAttribute("data-size"));
            showBookingError("");
            updateSmsLink();
            saveBookingState();
        });
    });

    // Debris Select
    bookingDebrisSelect?.addEventListener("change", (e) => {
        selectedDebris = e.target.value;
        showBookingError("");
        evaluateQuoteRequirement();
        updateSmsLink();
        saveBookingState();
    });

    // ZIP & Address Inputs
    bookingZipInput?.addEventListener("input", () => {
        showBookingError("");
        evaluateQuoteRequirement();
        updateSmsLink();
        saveBookingState();
    });

    bookingAddressInput?.addEventListener("input", () => {
        showBookingError("");
        updateSmsLink();
        saveBookingState();
    });

    // Secondary SMS Fallback Button
    bookingSmsBtn?.addEventListener("click", (e) => {
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        const msg = buildSmsMessage();
        if (!isMobile && smsModal) {
            e.preventDefault();
            if (qrImage) {
                qrImage.dataset.customSms = "true";
                const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${msg}`);
                qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
                qrImage.classList.remove('hidden');
            }
            smsModal.classList.remove('hidden');
        }
    });

    // Primary Online Checkout Click
    bookNowBtn.addEventListener("click", async () => {
        if (isSubmitting) return;
        showBookingError("");

        const { needsCustomQuote, isFiveDigitZip } = evaluateQuoteRequirement();
        if (needsCustomQuote) {
            bookingSmsBtn?.focus();
            return;
        }

        if (!selectedDate) {
            showBookingError(lang === 'es' ? "Por favor, seleccione una fecha de entrega en el calendario." : "Please select a delivery date on the calendar.");
            calendarDays.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        if (!selectedTimeSlot) {
            showBookingError(lang === 'es' ? "Por favor, elija una ventana de entrega de 1 hora." : "Please choose a 1-hour delivery window.");
            _qS("#timeSlots")?.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        const zip = (bookingZipInput?.value || "").trim();
        if (!isFiveDigitZip) {
            showBookingError(lang === 'es' ? "Por favor, ingrese un código postal de 5 dígitos (Fresno o Clovis)." : "Please enter a 5-digit Fresno or Clovis ZIP code.");
            bookingZipInput?.focus();
            return;
        }

        const address = (bookingAddressInput?.value || "").trim();
        if (address.length < 5) {
            showBookingError(lang === 'es' ? "Por favor, ingrese la dirección de entrega." : "Please enter your delivery street address.");
            bookingAddressInput?.focus();
            return;
        }

        saveBookingState();
        isSubmitting = true;
        bookNowBtn.disabled = true;
        bookNowBtn.setAttribute("aria-busy", "true");
        const priceEl = bookingCtaPrice;
        const labelEl = bookNowBtn.querySelector('[data-i18n="booking.bookPay"]');
        const prevLabel = labelEl ? labelEl.textContent : "";
        if (labelEl) {
            labelEl.textContent = lang === 'es' ? "Abriendo pago seguro..." : "Opening secure checkout...";
        }
        if (priceEl) priceEl.classList.add("hidden");

        try {
            const response = await fetch("/api/create-checkout-session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    size: selectedSize,
                    date: formatLocalISO(selectedDate),
                    timeSlot: selectedTimeSlot,
                    debris: selectedDebris,
                    zip,
                    address,
                    lang,
                    returnPath: window.location.pathname || "/fresno"
                })
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok || !data.url) {
                throw new Error(data.error || (lang === 'es'
                    ? "No pudimos iniciar el pago en línea. Intente de nuevo o envíenos un texto al (559) 495-8034."
                    : "Unable to start online checkout right now. Please try again or text (559) 495-8034."));
            }

            window.location.assign(data.url);
        } catch (err) {
            isSubmitting = false;
            bookNowBtn.disabled = false;
            bookNowBtn.removeAttribute("aria-busy");
            if (labelEl) labelEl.textContent = prevLabel;
            if (priceEl) priceEl.classList.remove("hidden");
            showBookingError(err?.message || (lang === 'es'
                ? "Error de conexión. Por favor envíenos un texto al (559) 495-8034."
                : "Connection error. Please try again or text (559) 495-8034."));
        }
    });

    // React to EN/ES toggle
    onLangChangeCallbacks.push(() => {
        renderCalendar();
        updateSelectedDateLabel();
        evaluateQuoteRequirement();
    });

    // Initial render
    restoreBookingState();
    applySizeSelection(selectedSize);
    renderCalendar();
    updateSelectedDateLabel();
    evaluateQuoteRequirement();
    updateSmsLink();
}

// -----------------------------
// Order Confirmed Page Renderer
// -----------------------------
function setupOrderConfirmed() {
    const container = _qS("#orderConfirmed");
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    let saved = {};
    try {
        const raw = sessionStorage.getItem(BOOKING_STATE_KEY) || localStorage.getItem(BOOKING_STATE_KEY);
        if (raw) saved = JSON.parse(raw);
    } catch (_) {}

    const size = params.get("size") || saved.size || "14";
    const price = BOOKING_PRICES[size] || 399;
    const dateISO = params.get("date") || saved.date || "";
    const timeLabel = params.get("time") || saved.timeLabel || saved.timeSlot || "";
    const debris = params.get("debris") || saved.debris || "";
    const zip = params.get("zip") || saved.zip || "";
    const address = saved.address || "";
    const sessionId = params.get("session_id") || "";

    function renderConfirmedText() {
        const sizeEl = _qS("#confirmedSize");
        const priceEl = _qS("#confirmedPrice");
        const dateEl = _qS("#confirmedDate");
        const timeEl = _qS("#confirmedTime");
        const debrisEl = _qS("#confirmedDebris");
        const addressEl = _qS("#confirmedAddress");
        const refRow = _qS("#confirmedRefRow");
        const refEl = _qS("#confirmedRef");
        const textBtn = _qS("#confirmedTextBtn");

        if (sizeEl) {
            sizeEl.textContent = lang === 'es'
                ? `${size} yardas · precio fijo (7 días)`
                : `${size}-yard flat rate (7-day rental)`;
        }
        if (priceEl) priceEl.textContent = `$${price}`;

        if (dateEl) {
            const parsed = parseLocalISO(dateISO);
            dateEl.textContent = parsed
                ? parsed.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
                    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
                })
                : (dateISO || "—");
        }

        if (timeEl) timeEl.textContent = timeLabel || "—";
        if (debrisEl) debrisEl.textContent = debris || "—";
        if (addressEl) {
            const loc = [address, zip ? `ZIP ${zip}` : ""].filter(Boolean).join(" · ");
            addressEl.textContent = loc || "—";
        }
        if (sessionId && refRow && refEl) {
            refEl.textContent = sessionId;
            refRow.classList.remove("hidden");
        }
        if (textBtn) {
            const smsMsg = `Hi Big Bros — I just booked a ${size}-yard dumpster online for ${dateISO || "delivery"} (${timeLabel || "TBD"}), ZIP ${zip || ""}.`;
            textBtn.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(smsMsg)}`;
        }
    }

    onLangChangeCallbacks.push(renderConfirmedText);
    renderConfirmedText();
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
setupOrderConfirmed();
setupScrollReveal();

