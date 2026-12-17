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
document.getElementById('langBtn')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    validateZip();
    if (step === 4) buildSummary();
});

document.getElementById('langBtnMobile')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en';
    applyLang();
    validateZip();
    if (step === 4) buildSummary();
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
// Pickup, Swap-Out & Extension Form (/pickup)
// -----------------------------
function setupPickupForm() {
    const pickupForm = _qS("#pickupForm");
    if (!pickupForm) return;

    const modeBtns = _qSA("[data-pickup-mode]", pickupForm);
    const modeInput = _qS("#pickupModeInput");
    const sizeBtns = _qSA("[data-current-size]", pickupForm);
    const sizeInput = _qS("#pickupCurrentSize");
    const swapSizeBtns = _qSA("[data-replacement-size]", pickupForm);
    const swapSizeInput = _qS("#swapReplacementSize");
    const windowPills = _qSA("[data-window]", pickupForm);
    const windowInput = _qS("#pickupTimeWindow");

    const swapFields = _qS("#swapFields");
    const extendFields = _qS("#extendFields");
    const pickupDateGroup = _qS("#pickupDateGroup");
    const pickupWindowGroup = _qS("#pickupWindowGroup");
    const readinessFields = _qS("#readinessFields");

    const addressEl = _qS("#pickupAddress");
    const zipEl = _qS("#pickupZip");
    const zipStatusEl = _qS("#pickupZipStatus");
    const nameEl = _qS("#pickupName");
    const phoneEl = _qS("#pickupPhone");
    const dateEl = _qS("#pickupDate");
    const extendDateEl = _qS("#extendDate");
    const swapContactEl = _qS("#swapContact");
    const readinessLevelEl = _qS("#readinessLevel");
    const readinessClearEl = _qS("#readinessClear");
    const notesEl = _qS("#pickupNotes");
    const websiteEl = _qS("#pickupWebsite");

    const submitBtn = _qS("#pickupSubmitBtn");
    const errorBanner = _qS("#pickupErrorBanner");
    const confirmationCard = _qS("#pickupConfirmation");
    const refCodeEl = _qS("#pickupRefCode");
    const confirmSummaryEl = _qS("#pickupConfirmSummary");
    const resetBtn = _qS("#pickupResetBtn");

    const fallbackBox = _qS("#pickupFallback");
    const fallbackSummaryEl = _qS("#pickupFallbackSummary");
    const fallbackSmsEl = _qS("#pickupFallbackSms");
    const fallbackCopyEl = _qS("#pickupFallbackCopy");
    const fallbackEmailEl = _qS("#pickupFallbackEmail");
    const fallbackRetryEl = _qS("#pickupFallbackRetry");

    const t = (key) => (i18n[lang] && i18n[lang][key]) || (i18n.en && i18n.en[key]) || key;

    let currentMode = "pickup";
    let lastConfirmedData = null;
    let isSubmitting = false;

    function formatIsoLocal(dateObj) {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, "0");
        const d = String(dateObj.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    // Set sensible default dates (today min, tomorrow default; +4 days default for extension)
    const today = new Date();
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const plusFour = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 4);
    if (dateEl) {
        dateEl.min = formatIsoLocal(today);
        if (!dateEl.value) dateEl.value = formatIsoLocal(tomorrow);
    }
    if (extendDateEl) {
        extendDateEl.min = formatIsoLocal(tomorrow);
        if (!extendDateEl.value) extendDateEl.value = formatIsoLocal(plusFour);
    }

    function updateSubmitLabel() {
        if (!submitBtn) return;
        if (isSubmitting) {
            submitBtn.textContent = t("pickup.submit.sending");
            return;
        }
        const key = `pickup.submit.${currentMode}`;
        submitBtn.setAttribute("data-i18n", key);
        submitBtn.textContent = t(key);
    }

    function clearErrors() {
        errorBanner?.classList.add("hidden");
        _qSA(".input-error", pickupForm).forEach((el) => {
            el.classList.remove("input-error");
            el.removeAttribute("aria-invalid");
        });
        _qSA(".field-error", pickupForm).forEach((el) => {
            el.textContent = "";
            el.classList.add("hidden");
        });
    }

    function setFieldError(inputEl, errorId, msgKey) {
        if (inputEl) {
            inputEl.classList.add("input-error");
            inputEl.setAttribute("aria-invalid", "true");
        }
        const errEl = document.getElementById(errorId);
        if (errEl) {
            errEl.textContent = t(msgKey);
            errEl.setAttribute("data-err-key", msgKey);
            errEl.classList.remove("hidden");
        }
    }

    function refreshVisibleErrors() {
        _qSA(".field-error:not(.hidden)", pickupForm).forEach((el) => {
            const key = el.getAttribute("data-err-key");
            if (key) el.textContent = t(key);
        });
    }

    function validatePickupZipLive() {
        if (!zipEl || !zipStatusEl) return;
        const zip = zipEl.value.trim();
        if (!zip) {
            zipStatusEl.classList.add("hidden");
            zipStatusEl.textContent = "";
            return;
        }
        if (!/^\d{5}$/.test(zip)) {
            zipStatusEl.classList.remove("hidden");
            zipStatusEl.className = "sm:col-span-12 rounded-lg border p-3 text-sm zip-err";
            zipStatusEl.textContent = lang === "es" ? "Ingresa un ZIP de 5 dígitos." : "Enter a 5-digit ZIP.";
            return;
        }
        const isCore = coreZips.has(zip);
        zipStatusEl.classList.remove("hidden");
        zipStatusEl.className = isCore
            ? "sm:col-span-12 rounded-lg border p-3 text-sm zip-ok"
            : "sm:col-span-12 rounded-lg border p-3 text-sm zip-out";
        zipStatusEl.textContent = isCore
            ? (lang === "es" ? "Dentro de zona principal (Fresno/Clovis)." : "Within core service area (Fresno/Clovis).")
            : (lang === "es" ? "Fuera de zona principal — confirmamos disponibilidad por texto/llamada." : "Outside core area — we'll confirm availability by text/call.");
    }

    function setMode(mode) {
        if (!["pickup", "swap", "extend"].includes(mode)) mode = "pickup";
        currentMode = mode;
        if (modeInput) modeInput.value = mode;

        modeBtns.forEach((btn) => {
            const active = btn.getAttribute("data-pickup-mode") === mode;
            btn.classList.toggle("is-selected", active);
            btn.setAttribute("aria-checked", active ? "true" : "false");
        });

        swapFields?.classList.toggle("hidden", mode !== "swap");
        extendFields?.classList.toggle("hidden", mode !== "extend");
        readinessFields?.classList.toggle("hidden", mode === "extend");
        pickupDateGroup?.classList.toggle("hidden", mode === "extend");

        if (pickupWindowGroup) {
            pickupWindowGroup.classList.toggle("sm:col-span-12", mode === "extend");
            pickupWindowGroup.classList.toggle("sm:col-span-8", mode !== "extend");
        }

        clearErrors();
        fallbackBox?.classList.add("hidden");
        updateSubmitLabel();
    }

    modeBtns.forEach((btn) => {
        btn.addEventListener("click", () => setMode(btn.getAttribute("data-pickup-mode")));
    });

    sizeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-current-size") || "14";
            if (sizeInput) sizeInput.value = val;
            sizeBtns.forEach((b) => {
                const active = b === btn;
                b.classList.toggle("is-selected", active);
                b.setAttribute("aria-checked", active ? "true" : "false");
            });
        });
    });

    swapSizeBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-replacement-size") || "14";
            if (swapSizeInput) swapSizeInput.value = val;
            swapSizeBtns.forEach((b) => {
                const active = b === btn;
                b.classList.toggle("is-selected", active);
                b.setAttribute("aria-checked", active ? "true" : "false");
            });
        });
    });

    windowPills.forEach((pill) => {
        pill.addEventListener("click", () => {
            const val = pill.getAttribute("data-window") || "Morning 7-11am";
            if (windowInput) windowInput.value = val;
            windowPills.forEach((p) => {
                const active = p === pill;
                p.classList.toggle("is-selected", active);
                p.setAttribute("aria-checked", active ? "true" : "false");
            });
        });
    });

    zipEl?.addEventListener("input", validatePickupZipLive);

    function collectPayload() {
        return {
            mode: currentMode,
            address: (addressEl?.value || "").trim(),
            zip: (zipEl?.value || "").trim(),
            name: (nameEl?.value || "").trim(),
            phone: (phoneEl?.value || "").trim(),
            currentSize: sizeInput?.value || "14",
            replacementSize: currentMode === "swap" ? (swapSizeInput?.value || "14") : "",
            jobsiteContact: currentMode === "swap" ? (swapContactEl?.value || "").trim() : "",
            preferredDate: currentMode === "extend" ? "" : (dateEl?.value || "").trim(),
            newPickupDate: currentMode === "extend" ? (extendDateEl?.value || "").trim() : "",
            timeWindow: windowInput?.value || "Morning 7-11am",
            readinessLevel: currentMode === "extend" ? false : Boolean(readinessLevelEl?.checked),
            readinessClear: currentMode === "extend" ? false : Boolean(readinessClearEl?.checked),
            notes: (notesEl?.value || "").trim(),
            website: (websiteEl?.value || "").trim(),
            lang
        };
    }

    function validateClient(payload) {
        clearErrors();
        let firstInvalid = null;
        const mark = (el, errId, key) => {
            setFieldError(el, errId, key);
            if (!firstInvalid && el) firstInvalid = el;
        };

        if (payload.address.length < 4) {
            mark(addressEl, "err-pickupAddress", "pickup.err.address");
        }
        if (!/^\d{5}$/.test(payload.zip)) {
            mark(zipEl, "err-pickupZip", "pickup.err.zip");
        }
        if (payload.name.length < 2) {
            mark(nameEl, "err-pickupName", "pickup.err.name");
        }
        if (payload.phone.replace(/\D/g, "").length < 10) {
            mark(phoneEl, "err-pickupPhone", "pickup.err.phone");
        }
        if (payload.mode === "extend") {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.newPickupDate)) {
                mark(extendDateEl, "err-extendDate", "pickup.err.newDate");
            }
        } else {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(payload.preferredDate)) {
                mark(dateEl, "err-pickupDate", "pickup.err.date");
            }
            if (!payload.timeWindow) {
                mark(null, "err-pickupTimeWindow", "pickup.err.window");
            }
            if (!payload.readinessLevel || !payload.readinessClear) {
                mark(readinessLevelEl, "err-readiness", "pickup.err.readiness");
            }
        }

        if (firstInvalid || _qS(".field-error:not(.hidden)", pickupForm)) {
            errorBanner?.classList.remove("hidden");
            firstInvalid?.focus();
            return false;
        }
        return true;
    }

    function modeDisplayLabel(mode) {
        return t(`pickup.mode.${mode}.title`);
    }

    function sizeDisplayLabel(sz) {
        const clean = String(sz || "").replace("-yard", "");
        return clean === "20" ? t("pickup.size20") : t("pickup.size14");
    }

    function windowDisplayLabel(win) {
        if (win === "Afternoon 11am-3pm") return t("pickup.window.afternoon");
        if (win === "Evening 3-7pm") return t("pickup.window.evening");
        return t("pickup.window.morning");
    }

    function buildSummaryRows(payload) {
        const rows = [
            [t("pickup.summary.type"), modeDisplayLabel(payload.mode)],
            [t("pickup.summary.address"), `${payload.address}, ${payload.zip}`],
            [t("pickup.summary.customer"), `${payload.name} · ${payload.phone}`],
            [t("pickup.summary.currentSize"), sizeDisplayLabel(payload.currentSize)]
        ];
        if (payload.mode === "swap") {
            rows.push([t("pickup.summary.replacementSize"), sizeDisplayLabel(payload.replacementSize)]);
            if (payload.jobsiteContact) {
                rows.push([t("pickup.summary.jobsiteContact"), payload.jobsiteContact]);
            }
        }
        if (payload.mode === "extend") {
            rows.push([t("pickup.summary.newDate"), payload.newPickupDate]);
        } else {
            rows.push([t("pickup.summary.date"), payload.preferredDate]);
        }
        if (payload.timeWindow) {
            rows.push([t("pickup.summary.window"), windowDisplayLabel(payload.timeWindow)]);
        }
        if (payload.notes) {
            rows.push([t("pickup.summary.notes"), payload.notes]);
        }
        return rows;
    }

    function buildPlainSummary(payload) {
        const header = `Big Bros ${modeDisplayLabel(payload.mode)}`;
        const lines = buildSummaryRows(payload).map(([k, v]) => `${k}: ${v}`);
        return `${header}\n${lines.join("\n")}`;
    }

    function renderConfirmation(refCode, payload) {
        lastConfirmedData = { refCode, payload };
        if (refCodeEl) refCodeEl.textContent = refCode;
        if (confirmSummaryEl) {
            confirmSummaryEl.innerHTML = "";
            buildSummaryRows(payload).forEach(([label, value]) => {
                const row = document.createElement("div");
                row.className = "py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1";
                const dt = document.createElement("dt");
                dt.className = "text-stone";
                dt.textContent = label;
                const dd = document.createElement("dd");
                dd.className = "font-medium text-ink sm:text-right";
                dd.textContent = value;
                row.appendChild(dt);
                row.appendChild(dd);
                confirmSummaryEl.appendChild(row);
            });
        }
        pickupForm.classList.add("hidden");
        confirmationCard?.classList.remove("hidden");
        confirmationCard?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function showFallback(payload) {
        const plain = buildPlainSummary(payload);
        const smsHref = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(plain)}`;
        const emailHref = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(`Big Bros ${modeDisplayLabel(payload.mode)} - ${payload.zip}`)}&body=${encodeURIComponent(plain)}`;

        if (fallbackSummaryEl) fallbackSummaryEl.textContent = plain;
        if (fallbackSmsEl) fallbackSmsEl.href = smsHref;
        if (fallbackEmailEl) fallbackEmailEl.href = emailHref;
        fallbackBox?.classList.remove("hidden");
        fallbackBox?.scrollIntoView({ behavior: "smooth", block: "nearest" });

        // On mobile devices, also trigger the pre-filled SMS handoff automatically
        const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (isMobile) {
            window.location.href = smsHref;
        }
    }

    fallbackCopyEl?.addEventListener("click", async () => {
        const text = fallbackSummaryEl?.textContent || buildPlainSummary(collectPayload());
        try {
            await navigator.clipboard.writeText(text);
            fallbackCopyEl.textContent = t("pickup.fallback.copied");
            setTimeout(() => { fallbackCopyEl.textContent = t("pickup.fallback.copy"); }, 1400);
        } catch (e) {
            fallbackCopyEl.textContent = lang === "es" ? "Error al copiar" : "Copy failed";
            setTimeout(() => { fallbackCopyEl.textContent = t("pickup.fallback.copy"); }, 1400);
        }
    });

    fallbackRetryEl?.addEventListener("click", () => {
        fallbackBox?.classList.add("hidden");
        pickupForm.requestSubmit?.();
    });

    resetBtn?.addEventListener("click", () => {
        lastConfirmedData = null;
        confirmationCard?.classList.add("hidden");
        pickupForm.classList.remove("hidden");
        pickupForm.reset();
        if (dateEl) dateEl.value = formatIsoLocal(tomorrow);
        if (extendDateEl) extendDateEl.value = formatIsoLocal(plusFour);
        if (readinessLevelEl) readinessLevelEl.checked = true;
        if (readinessClearEl) readinessClearEl.checked = true;
        setMode(currentMode);
        validatePickupZipLive();
        addressEl?.focus();
    });

    pickupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (isSubmitting) return;

        const payload = collectPayload();
        if (!validateClient(payload)) return;

        isSubmitting = true;
        if (submitBtn) submitBtn.disabled = true;
        updateSubmitLabel();
        fallbackBox?.classList.add("hidden");

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        try {
            const resp = await fetch("/api/pickup-request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (resp.status === 400) {
                const errData = await resp.json().catch(() => ({}));
                if (errData.fields) {
                    const fieldMap = {
                        address: [addressEl, "err-pickupAddress", "pickup.err.address"],
                        zip: [zipEl, "err-pickupZip", "pickup.err.zip"],
                        name: [nameEl, "err-pickupName", "pickup.err.name"],
                        phone: [phoneEl, "err-pickupPhone", "pickup.err.phone"],
                        preferredDate: [dateEl, "err-pickupDate", "pickup.err.date"],
                        newPickupDate: [extendDateEl, "err-extendDate", "pickup.err.newDate"],
                        timeWindow: [null, "err-pickupTimeWindow", "pickup.err.window"],
                        readinessLevel: [readinessLevelEl, "err-readiness", "pickup.err.readiness"],
                        readinessClear: [readinessClearEl, "err-readiness", "pickup.err.readiness"]
                    };
                    Object.keys(errData.fields).forEach((k) => {
                        if (fieldMap[k]) setFieldError(...fieldMap[k]);
                    });
                    errorBanner?.classList.remove("hidden");
                    return;
                }
                showFallback(payload);
                return;
            }

            if (!resp.ok) {
                showFallback(payload);
                return;
            }

            const data = await resp.json();
            if (!data || !data.ok || !data.referenceCode) {
                showFallback(payload);
                return;
            }

            renderConfirmation(data.referenceCode, payload);
        } catch (err) {
            clearTimeout(timeoutId);
            showFallback(payload);
        } finally {
            isSubmitting = false;
            if (submitBtn) submitBtn.disabled = false;
            updateSubmitLabel();
        }
    });

    // Re-render dynamic text when EN / ES is toggled
    document.addEventListener("bigbros:langchange", () => {
        updateSubmitLabel();
        validatePickupZipLive();
        refreshVisibleErrors();
        if (lastConfirmedData && !confirmationCard?.classList.contains("hidden")) {
            renderConfirmation(lastConfirmedData.refCode, lastConfirmedData.payload);
        }
        if (fallbackBox && !fallbackBox.classList.contains("hidden")) {
            const plain = buildPlainSummary(collectPayload());
            if (fallbackSummaryEl) fallbackSummaryEl.textContent = plain;
        }
    });

    // Pre-select mode from ?mode=swap or ?mode=extend query string
    const params = new URLSearchParams(window.location.search);
    const initialMode = (params.get("mode") || "pickup").toLowerCase();
    setMode(initialMode);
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
setupPickupForm();
setupScrollReveal();

