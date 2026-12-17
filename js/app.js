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

function evaluateZipStatus(zip) {
    const cleaned = String(zip || "").trim();
    if (cleaned.length === 0) {
        return { valid: false, empty: true, stateClass: "", message: "" };
    }
    if (!/^\d{5}$/.test(cleaned)) {
        return {
            valid: false,
            empty: false,
            stateClass: "zip-err",
            message: lang === 'es' ? "Ingresa un ZIP de 5 dígitos." : "Enter a 5-digit ZIP."
        };
    }
    const isCore = coreZips.has(cleaned);
    return {
        valid: true,
        empty: false,
        isCore,
        stateClass: isCore ? "zip-ok" : "zip-out",
        message: isCore
            ? (lang === 'es' ? "Dentro de zona principal (Fresno/Clovis)." : "Within core service area (Fresno/Clovis).")
            : (lang === 'es' ? "Fuera de zona principal — confirmamos disponibilidad por texto/llamada." : "Outside core area — we’ll confirm availability by text/call.")
    };
}

function applyZipStatus(inputEl, statusEl) {
    if (!statusEl) return true;
    const result = evaluateZipStatus(inputEl?.value || "");
    if (result.empty) {
        statusEl.classList.add('hidden');
        statusEl.textContent = "";
        return false;
    }
    statusEl.classList.remove('hidden');
    statusEl.className = `mt-2 rounded-lg border p-3 text-sm ${result.stateClass}`;
    statusEl.textContent = result.message;
    return result.valid;
}

function validateZip() {
    return applyZipStatus(_qS("#zip"), _qS("#zipStatus"));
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
let refreshCalendarLang = () => {};

function handleLangToggle() {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    validateZip();
    if (step === 4) buildSummary();
    refreshCalendarLang();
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
// Booking Calendar Interactivity
// -----------------------------
function setupCalendar() {
    const calendarMonth = _qS("#calendarMonth");
    const calendarDays = _qS("#calendarDays");
    const calendarCard = _qS("#calendarCard");
    const prevMonthBtn = _qS("#prevMonth");
    const nextMonthBtn = _qS("#nextMonth");
    const selectedDateLabel = _qS("#selectedDate");
    const bookingZipInput = _qS("#bookingZip");
    const bookingZipStatus = _qS("#bookingZipStatus");
    const timeSlotsWrap = _qS("#timeSlotsCard");
    const timeSlots = _qSA("#timeSlots .timeSlot");
    const sizeCardsWrap = _qS("#sizeCardsWrap");
    const bookingSizeBtns = _qSA(".bookingSizeBtn");
    const bookingDebrisSelect = _qS("#bookingDebris");
    const bookingErrorEl = _qS("#bookingError");
    const bookNowBtn = _qS("#bookNowBtn");
    const bookingConfirmation = _qS("#bookingConfirmation");
    const bookingSummaryText = _qS("#bookingSummaryText");
    const bookingEmailBtn = _qS("#bookingEmailBtn");
    const bookingCopyBtn = _qS("#bookingCopyBtn");
    const bookingQrToggle = _qS("#bookingQrToggle");
    const bookingQrPanel = _qS("#bookingQrPanel");
    const bookingQrImg = _qS("#bookingQrImg");

    if (!calendarDays || !bookNowBtn) return; // Exit if no calendar on page

    let displayedMonth = new Date();
    let selectedDate = null;
    let selectedTimeSlot = null;
    let selectedTimeLabel = null;
    let selectedSize = null;
    let selectedDebris = bookingDebrisSelect?.value || "Household Junk";
    let activeErrorKey = null;
    let highlightedFieldEl = null;

    function t(key, fallback) {
        return (typeof i18n !== 'undefined' && i18n[lang]?.[key]) || fallback;
    }

    function getDaysInMonth(year, month) {
        return new Date(year, month + 1, 0).getDate();
    }

    function clearBookingError() {
        activeErrorKey = null;
        if (bookingErrorEl) {
            bookingErrorEl.classList.add("hidden");
            bookingErrorEl.textContent = "";
        }
        if (highlightedFieldEl) {
            highlightedFieldEl.classList.remove("booking-field-error");
            highlightedFieldEl = null;
        }
    }

    function showBookingError(errorKey, fallbackMsg, targetEl, focusEl) {
        clearBookingError();
        activeErrorKey = errorKey;
        if (bookingErrorEl) {
            bookingErrorEl.textContent = t(errorKey, fallbackMsg);
            bookingErrorEl.classList.remove("hidden");
        }
        if (targetEl) {
            targetEl.classList.add("booking-field-error");
            highlightedFieldEl = targetEl;
            targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        if (focusEl && typeof focusEl.focus === "function") {
            setTimeout(() => focusEl.focus({ preventScroll: true }), 250);
        }
    }

    function isBookingComplete() {
        const zipValid = evaluateZipStatus(bookingZipInput?.value || "").valid;
        return Boolean(zipValid && selectedDate && selectedTimeSlot && selectedSize);
    }

    function buildBookingMessage() {
        const zip = String(bookingZipInput?.value || "").trim();
        const dateStr = selectedDate
            ? selectedDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
            : "(choose date)";
        const timeStr = selectedTimeLabel || selectedTimeSlot || "(choose time)";
        const sizeStr = selectedSize ? `${selectedSize} yard ($${selectedSize === "20" ? "499" : "399"} flat)` : "(choose size)";

        return [
            `Hi Big Bros — I want to check availability for a dumpster drop-off:`,
            `ZIP: ${zip}`,
            `Date: ${dateStr}`,
            `Time window: ${timeStr}`,
            `Size: ${sizeStr}`,
            `Debris: ${selectedDebris}`
        ].join("\n");
    }

    function updateQrCode(msg) {
        if (!bookingQrImg) return;
        const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${msg}`);
        bookingQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
    }

    function syncConfirmationPanel() {
        if (!bookingConfirmation || bookingConfirmation.classList.contains("hidden")) return;
        if (!isBookingComplete()) {
            bookingConfirmation.classList.add("hidden");
            return;
        }
        const msg = buildBookingMessage();
        if (bookingSummaryText) bookingSummaryText.textContent = msg;
        if (bookingEmailBtn) {
            bookingEmailBtn.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent('Dumpster Delivery Availability Request')}&body=${encodeURIComponent(msg)}`;
        }
        if (bookingQrPanel && !bookingQrPanel.classList.contains("hidden")) {
            updateQrCode(msg);
        }
    }

    function parseSlotHour(dataTime) {
        const hour = parseInt(String(dataTime || "").split(":")[0], 10);
        if (Number.isNaN(hour)) return 24;
        // 00:00 (12:00 AM) represents midnight at the end of the day
        return hour === 0 ? 24 : hour;
    }

    function updateTimeSlotsForDate() {
        const now = new Date();
        const isToday = Boolean(selectedDate && selectedDate.toDateString() === now.toDateString());
        const currentHour = now.getHours();

        timeSlots.forEach(slot => {
            const slotHour = parseSlotHour(slot.getAttribute("data-time"));
            const isPastSlot = isToday && slotHour <= currentHour;

            if (isPastSlot) {
                slot.disabled = true;
                slot.classList.add("time-slot--past");
                slot.classList.remove("is-selected");
                slot.setAttribute("aria-disabled", "true");
                if (selectedTimeSlot && (slot.getAttribute("data-time") === selectedTimeSlot || slot.textContent.trim() === selectedTimeSlot)) {
                    selectedTimeSlot = null;
                    selectedTimeLabel = null;
                }
            } else {
                slot.disabled = false;
                slot.classList.remove("time-slot--past");
                slot.removeAttribute("aria-disabled");
            }
        });

        syncConfirmationPanel();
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
        }

        calendarDays.innerHTML = "";

        const firstDayIndex = new Date(year, month, 1).getDay();
        const daysInMonth = getDaysInMonth(year, month);

        for (let i = 0; i < firstDayIndex; i++) {
            const emptyCell = document.createElement("div");
            emptyCell.setAttribute("aria-hidden", "true");
            calendarDays.appendChild(emptyCell);
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const cellDate = new Date(year, month, day);
            const isPast = cellDate < today;
            const isSelected = selectedDate && cellDate.toDateString() === selectedDate.toDateString();

            const cell = document.createElement("button");
            cell.type = "button";
            cell.textContent = String(day);
            cell.dataset.date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

            if (isPast) {
                cell.className = "cal-cell cal-cell--past select-none";
                cell.disabled = true;
            } else if (isSelected) {
                cell.className = "cal-cell cal-cell--selected font-bold select-none";
                cell.setAttribute("aria-pressed", "true");
            } else {
                cell.className = "cal-cell font-semibold select-none";
                cell.setAttribute("aria-pressed", "false");
            }

            if (!isPast) {
                cell.addEventListener("click", () => {
                    selectedDate = cellDate;
                    if (activeErrorKey === "booking.errDate") clearBookingError();
                    renderCalendar();
                    updateSelectedDateLabel();
                    updateTimeSlotsForDate();
                    syncConfirmationPanel();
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
            selectedDateLabel.textContent = t("booking.selectDatePrompt", "Select a date");
            selectedDateLabel.classList.remove('text-ink');
            selectedDateLabel.classList.add('text-stone');
        }
    }

    function validateBookingZip() {
        const valid = applyZipStatus(bookingZipInput, bookingZipStatus);
        if (valid && activeErrorKey === "booking.errZip") {
            clearBookingError();
        }
        syncConfirmationPanel();
        return valid;
    }

    bookingZipInput?.addEventListener("input", validateBookingZip);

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

    timeSlots.forEach(slot => {
        slot.addEventListener("click", () => {
            if (slot.disabled) return;
            timeSlots.forEach(s => {
                s.classList.remove("is-selected");
                s.setAttribute("aria-pressed", "false");
            });
            slot.classList.add("is-selected");
            slot.setAttribute("aria-pressed", "true");
            selectedTimeSlot = slot.getAttribute("data-time") || slot.textContent.trim();
            selectedTimeLabel = slot.textContent.trim();
            if (activeErrorKey === "booking.errTime") clearBookingError();
            syncConfirmationPanel();
        });
    });

    bookingSizeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            bookingSizeBtns.forEach(b => {
                b.classList.remove("is-selected");
                b.setAttribute("aria-pressed", "false");
            });
            btn.classList.add("is-selected");
            btn.setAttribute("aria-pressed", "true");
            selectedSize = btn.getAttribute("data-size");
            if (activeErrorKey === "booking.errSize") clearBookingError();
            syncConfirmationPanel();
        });
    });

    if (bookingDebrisSelect) {
        bookingDebrisSelect.addEventListener("change", (e) => {
            selectedDebris = e.target.value;
            syncConfirmationPanel();
        });
    }

    bookNowBtn.addEventListener("click", (e) => {
        e.preventDefault();
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

        if (!validateBookingZip()) {
            showBookingError(
                "booking.errZip",
                "Please enter a valid 5-digit delivery ZIP code.",
                bookingZipInput,
                bookingZipInput
            );
            return;
        }

        if (!selectedDate) {
            const firstEnabledDay = calendarDays.querySelector("button:not(:disabled)");
            showBookingError(
                "booking.errDate",
                "Please select a delivery date on the calendar.",
                calendarCard || calendarDays,
                firstEnabledDay
            );
            return;
        }

        if (!selectedTimeSlot) {
            const firstEnabledSlot = timeSlots.find(s => !s.disabled);
            showBookingError(
                "booking.errTime",
                "Please choose an available 1-hour delivery window.",
                timeSlotsWrap || _qS("#timeSlots"),
                firstEnabledSlot
            );
            return;
        }

        if (!selectedSize) {
            showBookingError(
                "booking.errSize",
                "Please choose a dumpster size (14 or 20 yard).",
                sizeCardsWrap || bookingSizeBtns[0],
                bookingSizeBtns[0]
            );
            return;
        }

        clearBookingError();
        const msg = buildBookingMessage();

        if (isMobile) {
            window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
            return;
        }

        if (bookingConfirmation) {
            if (bookingSummaryText) bookingSummaryText.textContent = msg;
            if (bookingEmailBtn) {
                bookingEmailBtn.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent('Dumpster Delivery Availability Request')}&body=${encodeURIComponent(msg)}`;
            }
            if (bookingQrPanel && !bookingQrPanel.classList.contains("hidden")) {
                updateQrCode(msg);
            }
            bookingConfirmation.classList.remove("hidden");
            bookingConfirmation.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
    });

    bookingCopyBtn?.addEventListener("click", async () => {
        const text = buildBookingMessage();
        const defaultLabel = t("booking.copyDetails", "Copy summary");
        try {
            await navigator.clipboard.writeText(text);
            bookingCopyBtn.textContent = t("booking.copied", "Copied");
            setTimeout(() => { bookingCopyBtn.textContent = t("booking.copyDetails", defaultLabel); }, 1200);
        } catch (err) {
            bookingCopyBtn.textContent = t("booking.copyFailed", "Copy failed");
            setTimeout(() => { bookingCopyBtn.textContent = t("booking.copyDetails", defaultLabel); }, 1500);
        }
    });

    bookingQrToggle?.addEventListener("click", () => {
        if (!bookingQrPanel) return;
        const willShow = bookingQrPanel.classList.contains("hidden");
        bookingQrPanel.classList.toggle("hidden", !willShow);
        bookingQrToggle.setAttribute("aria-expanded", willShow ? "true" : "false");
        bookingQrToggle.textContent = willShow
            ? t("booking.qrHide", "Hide QR code")
            : t("booking.qrToggle", "Text from phone (QR)");
        if (willShow) {
            updateQrCode(buildBookingMessage());
        }
    });

    refreshCalendarLang = () => {
        renderCalendar();
        updateSelectedDateLabel();
        if (bookingZipInput?.value) validateBookingZip();
        if (activeErrorKey && bookingErrorEl && !bookingErrorEl.classList.contains("hidden")) {
            bookingErrorEl.textContent = t(activeErrorKey, bookingErrorEl.textContent);
        }
        if (bookingQrToggle && bookingQrPanel) {
            const isOpen = !bookingQrPanel.classList.contains("hidden");
            bookingQrToggle.textContent = isOpen
                ? t("booking.qrHide", "Hide QR code")
                : t("booking.qrToggle", "Text from phone (QR)");
        }
        syncConfirmationPanel();
    };

    // Initial render
    renderCalendar();
    updateSelectedDateLabel();
    updateTimeSlotsForDate();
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

