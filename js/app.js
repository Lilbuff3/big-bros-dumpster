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
    refreshPickupDrawerCopy();
});

document.getElementById('langBtnMobile')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en';
    applyLang();
    validateZip();
    if (step === 4) buildSummary();
    refreshPickupDrawerCopy();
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
// Sitewide Slide-Over Pickup / Swap / Extend Drawer
// -----------------------------
let refreshPickupDrawerCopy = () => {};

function setupPickupDrawer() {
    if (document.getElementById('pickupDrawer')) return;

    const STORAGE_KEY = 'bigBrosPickupDraft';
    const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
    const isMobileDevice = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const t = (key, fallback = '') => (typeof i18n !== 'undefined' && i18n[lang]?.[key]) || fallback;

    const getLocalIsoDate = (offsetDays = 0) => {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };

    const todayIso = getLocalIsoDate(0);
    const tomorrowIso = getLocalIsoDate(1);

    const state = {
        tab: 'pickup',
        size: '20-yard',
        window: '',
        resultVisible: false,
        hasValidationError: false
    };

    const drawer = document.createElement('div');
    drawer.id = 'pickupDrawer';
    drawer.className = 'pickup-drawer hidden';
    drawer.innerHTML = `
      <div id="pickupBackdrop" class="pickup-backdrop" aria-hidden="true"></div>
      <aside id="pickupPanel" class="pickup-panel" role="dialog" aria-modal="true" aria-labelledby="pickupDrawerTitle">
        <div id="pickupBody" class="pickup-body">
          <div class="flex items-start justify-between gap-4">
            <div class="space-y-1">
              <div class="kicker" data-i18n="pickup.kicker">Active rental</div>
              <h2 id="pickupDrawerTitle" class="font-display text-2xl font-semibold text-ink leading-tight" data-i18n="pickup.title">Request pickup or swap</h2>
              <p class="text-sm text-stone" data-i18n="pickup.sub">Stay on this page. We'll confirm your window fast.</p>
            </div>
            <button id="pickupCloseBtn" type="button" class="pickup-close-btn focus-ring" aria-label="Close drawer" data-i18n-aria-label="pickup.close">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"></path>
              </svg>
            </button>
          </div>

          <div class="mt-5 pickup-tablist" role="tablist" aria-label="Request type" data-i18n-aria-label="pickup.tablistLabel">
            <button type="button" role="tab" id="pickupTabPickup" class="pickup-tab pickup-tab--active focus-ring" data-pickup-tab="pickup" aria-selected="true" data-i18n="pickup.tabPickup">Pickup</button>
            <button type="button" role="tab" id="pickupTabSwap" class="pickup-tab focus-ring" data-pickup-tab="swap" aria-selected="false" data-i18n="pickup.tabSwap">Swap-out</button>
            <button type="button" role="tab" id="pickupTabExtend" class="pickup-tab focus-ring" data-pickup-tab="extend" aria-selected="false" data-i18n="pickup.tabExtend">Extend</button>
          </div>

          <form id="pickupForm" class="mt-5 space-y-4" novalidate>
            <div id="pickupErrorBanner" class="pickup-error-banner hidden" role="alert"></div>

            <div class="grid grid-cols-12 gap-3">
              <div class="col-span-8">
                <label id="pickupAddressLabel" for="pickupAddress" class="block text-sm font-medium text-ink mb-1" data-i18n="pickup.addressLabel">Street address</label>
                <input id="pickupAddress" name="address" type="text" autocomplete="street-address" class="input pickup-input" placeholder="1420 N Willow Ave" data-i18n-placeholder="pickup.addressPlaceholder" required />
                <p id="pickupAddressErr" class="pickup-field-error hidden"></p>
              </div>
              <div class="col-span-4">
                <label for="pickupZip" class="block text-sm font-medium text-ink mb-1" data-i18n="pickup.zipLabel">ZIP</label>
                <input id="pickupZip" name="zip" type="text" inputmode="numeric" maxlength="5" autocomplete="postal-code" class="input pickup-input" placeholder="93619" data-i18n-placeholder="pickup.zipPlaceholder" />
                <p id="pickupZipErr" class="pickup-field-error hidden"></p>
              </div>
            </div>

            <div class="grid grid-cols-12 gap-3">
              <div class="col-span-6">
                <label for="pickupName" class="block text-sm font-medium text-ink mb-1" data-i18n="pickup.nameLabel">Name</label>
                <input id="pickupName" name="name" type="text" autocomplete="name" class="input pickup-input" placeholder="Jordan Miller" data-i18n-placeholder="pickup.namePlaceholder" />
              </div>
              <div class="col-span-6">
                <label for="pickupPhone" class="block text-sm font-medium text-ink mb-1" data-i18n="pickup.phoneLabel">Mobile phone</label>
                <input id="pickupPhone" name="phone" type="tel" autocomplete="tel" class="input pickup-input" placeholder="(559) 555-0148" data-i18n-placeholder="pickup.phonePlaceholder" required />
                <p id="pickupPhoneErr" class="pickup-field-error hidden"></p>
              </div>
            </div>

            <div id="pickupSizeGroup" class="hidden">
              <span class="block text-sm font-medium text-ink mb-1.5" data-i18n="pickup.sizeLabel">Replacement size</span>
              <div class="grid grid-cols-2 gap-2.5">
                <button type="button" class="pickup-pill focus-ring" data-pickup-size="14-yard" aria-pressed="false" data-i18n="pickup.size14">14-yard</button>
                <button type="button" class="pickup-pill is-selected focus-ring" data-pickup-size="20-yard" aria-pressed="true" data-i18n="pickup.size20">20-yard</button>
              </div>
            </div>

            <div class="space-y-2.5">
              <div>
                <label id="pickupDateLabel" for="pickupDate" class="block text-sm font-medium text-ink mb-1" data-i18n="pickup.dateLabel">Preferred date</label>
                <input id="pickupDate" name="date" type="date" min="${todayIso}" value="${tomorrowIso}" class="input pickup-input" />
                <p id="pickupDateErr" class="pickup-field-error hidden"></p>
              </div>

              <div>
                <span class="block text-sm font-medium text-ink mb-1.5" data-i18n="pickup.windowLabel">Preferred window</span>
                <div id="pickupWindowGroup" class="grid grid-cols-3 gap-2">
                  <button type="button" class="pickup-pill focus-ring" data-pickup-window="Morning" aria-pressed="false" data-i18n="pickup.windowMorning">Morning</button>
                  <button type="button" class="pickup-pill focus-ring" data-pickup-window="Afternoon" aria-pressed="false" data-i18n="pickup.windowAfternoon">Afternoon</button>
                  <button type="button" class="pickup-pill focus-ring" data-pickup-window="Evening" aria-pressed="false" data-i18n="pickup.windowEvening">Evening</button>
                </div>
                <p id="pickupWindowErr" class="pickup-field-error hidden"></p>
              </div>
            </div>

            <div>
              <label for="pickupNotes" class="block text-sm font-medium text-ink mb-1" data-i18n="pickup.notesLabel">Gate or access notes</label>
              <input id="pickupNotes" name="notes" type="text" class="input pickup-input" placeholder="Side gate code #4420, clear driveway" data-i18n-placeholder="pickup.notesPlaceholder" />
            </div>
          </form>

          <div id="pickupDesktopResult" class="pickup-result-card hidden" aria-live="polite">
            <div class="space-y-3">
              <div>
                <h3 class="font-display text-base font-semibold text-ink" data-i18n="pickup.resultTitle">Ready to send to dispatch</h3>
                <p class="text-xs text-stone mt-0.5" data-i18n="pickup.resultSub">Scan with your phone to text dispatch with everything pre-filled, or use Copy summary / Email dispatch below.</p>
              </div>
              <pre id="pickupSummaryPreview" class="pickup-summary-pre"></pre>
              <div class="flex justify-center pt-1">
                <div class="pickup-qr-wrap">
                  <img id="pickupQrImg" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" alt="Scan to text Big Bros dispatch" width="160" height="160" class="w-40 h-40" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="pickup-footer space-y-3">
          <button id="pickupSubmitBtn" type="submit" form="pickupForm" class="btn-primary pickup-submit focus-ring" data-i18n="pickup.submitPickup">Prepare pickup request</button>
          <div class="flex items-center justify-between gap-2">
            <button id="pickupCopyBtn" type="button" class="pickup-secondary-btn focus-ring">
              <svg class="w-4 h-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              <span id="pickupCopyLabel" data-i18n="pickup.copy">Copy summary</span>
            </button>
            <span class="text-hairline" aria-hidden="true">·</span>
            <a id="pickupEmailBtn" href="mailto:${BUSINESS.email}" class="pickup-secondary-btn focus-ring">
              <svg class="w-4 h-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2"></rect>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"></path>
              </svg>
              <span data-i18n="pickup.email">Email dispatch</span>
            </a>
          </div>
          <div class="text-center text-xs text-stone pt-0.5">
            <span data-i18n="pickup.callPrefix">Prefer to call?</span>
            <a href="tel:${BUSINESS.phoneTel}" class="price text-ink hover:text-orange-deep ml-1">(559) 495&#8209;8034</a>
            <span aria-hidden="true"> · </span>
            <span data-i18n="pickup.replyPromise">Reply in ~15 min</span>
          </div>
        </div>
      </aside>
    `;

    document.body.appendChild(drawer);

    const backdrop = _qS('#pickupBackdrop', drawer);
    const panel = _qS('#pickupPanel', drawer);
    const bodyEl = _qS('#pickupBody', drawer);
    const closeBtn = _qS('#pickupCloseBtn', drawer);
    const formEl = _qS('#pickupForm', drawer);
    const tabBtns = _qSA('[data-pickup-tab]', drawer);
    const sizeGroup = _qS('#pickupSizeGroup', drawer);
    const sizeBtns = _qSA('[data-pickup-size]', drawer);
    const windowBtns = _qSA('[data-pickup-window]', drawer);
    const addressLabel = _qS('#pickupAddressLabel', drawer);
    const dateLabel = _qS('#pickupDateLabel', drawer);
    const addressInput = _qS('#pickupAddress', drawer);
    const zipInput = _qS('#pickupZip', drawer);
    const nameInput = _qS('#pickupName', drawer);
    const phoneInput = _qS('#pickupPhone', drawer);
    const dateInput = _qS('#pickupDate', drawer);
    const notesInput = _qS('#pickupNotes', drawer);
    const submitBtn = _qS('#pickupSubmitBtn', drawer);
    const copyBtn = _qS('#pickupCopyBtn', drawer);
    const copyLabel = _qS('#pickupCopyLabel', drawer);
    const emailBtn = _qS('#pickupEmailBtn', drawer);
    const desktopResult = _qS('#pickupDesktopResult', drawer);
    const summaryPre = _qS('#pickupSummaryPreview', drawer);
    const qrImg = _qS('#pickupQrImg', drawer);
    const errorBanner = _qS('#pickupErrorBanner', drawer);
    const addressErr = _qS('#pickupAddressErr', drawer);
    const zipErr = _qS('#pickupZipErr', drawer);
    const phoneErr = _qS('#pickupPhoneErr', drawer);
    const dateErr = _qS('#pickupDateErr', drawer);
    const windowErr = _qS('#pickupWindowErr', drawer);

    let lastTriggerEl = null;
    let copyTimer = null;

    const getRequestTypeLabel = () => {
        if (state.tab === 'swap') return 'Swap-out';
        if (state.tab === 'extend') return 'Extend rental';
        return 'Pickup';
    };

    const getDynamicCopy = () => {
        const mobile = isMobileDevice();
        const submitKeyMap = {
            pickup: mobile ? 'pickup.submitPickupMobile' : 'pickup.submitPickup',
            swap: mobile ? 'pickup.submitSwapMobile' : 'pickup.submitSwap',
            extend: mobile ? 'pickup.submitExtendMobile' : 'pickup.submitExtend'
        };
        const submitKey = submitKeyMap[state.tab] || submitKeyMap.pickup;
        submitBtn.setAttribute('data-i18n', submitKey);
        submitBtn.textContent = t(submitKey, submitBtn.textContent);

        const addrKey = state.tab === 'swap' ? 'pickup.addressLabelSwap' : 'pickup.addressLabel';
        addressLabel.setAttribute('data-i18n', addrKey);
        addressLabel.textContent = t(addrKey, state.tab === 'swap' ? 'Jobsite street address' : 'Street address');

        const dateKey = state.tab === 'extend' ? 'pickup.dateLabelExtend' : 'pickup.dateLabel';
        dateLabel.setAttribute('data-i18n', dateKey);
        dateLabel.textContent = t(dateKey, state.tab === 'extend' ? 'New pickup date' : 'Preferred date');

        qrImg.alt = t('pickup.qrAlt', 'Scan to text Big Bros dispatch');
    };

    const buildPickupMessage = () => {
        const typeLabel = getRequestTypeLabel();
        const address = addressInput.value.trim();
        const zip = zipInput.value.trim();
        const name = nameInput.value.trim();
        const phone = phoneInput.value.trim();
        const dateVal = dateInput.value.trim();
        const notes = notesInput.value.trim();

        const lines = [
            `Big Bros ${typeLabel} Request`,
            `Type: ${typeLabel}`,
            address ? `Address: ${address}` : '',
            zip ? `ZIP: ${zip}` : '',
            state.tab === 'swap' ? `Replacement size: ${state.size}` : '',
            dateVal ? `${state.tab === 'extend' ? 'New pickup date' : 'Preferred date'}: ${dateVal}` : '',
            state.window ? `Preferred window: ${state.window}` : '',
            name ? `Name: ${name}` : '',
            phone ? `Phone: ${phone}` : '',
            notes ? `Notes: ${notes}` : ''
        ].filter(Boolean);

        return lines.join('\n');
    };

    const updateMailtoHref = (msg) => {
        const subject = `Big Bros ${getRequestTypeLabel()} Request`;
        const href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
        emailBtn.href = href;
        drawer.dataset.lastMailtoHref = href;
        return href;
    };

    const updateDesktopResult = () => {
        const msg = buildPickupMessage();
        summaryPre.textContent = msg;
        const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${msg}`);
        qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
        updateMailtoHref(msg);
    };

    const saveDraft = () => {
        try {
            const payload = {
                tab: state.tab,
                address: addressInput.value || '',
                zip: zipInput.value || '',
                name: nameInput.value || '',
                phone: phoneInput.value || '',
                size: state.size,
                date: dateInput.value || '',
                window: state.window,
                notes: notesInput.value || '',
                savedAt: Date.now()
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch (e) { /* private mode */ }
    };

    const loadDraft = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const data = JSON.parse(raw);
            if (Date.now() - (data.savedAt || 0) > EXPIRY_MS) {
                localStorage.removeItem(STORAGE_KEY);
                return;
            }
            if (data.address) addressInput.value = data.address;
            if (data.zip) zipInput.value = data.zip;
            if (data.name) nameInput.value = data.name;
            if (data.phone) phoneInput.value = data.phone;
            if (data.date && data.date >= todayIso) dateInput.value = data.date;
            if (data.notes) notesInput.value = data.notes;
            if (data.size === '14-yard' || data.size === '20-yard') {
                setSize(data.size, false);
            }
            if (data.window === 'Morning' || data.window === 'Afternoon' || data.window === 'Evening') {
                setWindow(data.window, false);
            }
        } catch (e) { /* ignore corrupt draft */ }
    };

    const clearFieldError = (inputEl, errEl) => {
        if (inputEl) {
            inputEl.classList.remove('input--invalid');
            inputEl.removeAttribute('aria-invalid');
        }
        if (errEl) {
            errEl.textContent = '';
            errEl.classList.add('hidden');
        }
    };

    const clearAllErrors = () => {
        state.hasValidationError = false;
        errorBanner.textContent = '';
        errorBanner.classList.add('hidden');
        clearFieldError(addressInput, addressErr);
        clearFieldError(zipInput, zipErr);
        clearFieldError(phoneInput, phoneErr);
        clearFieldError(dateInput, dateErr);
        clearFieldError(null, windowErr);
    };

    const setFieldError = (inputEl, errEl, key, fallback) => {
        if (inputEl) {
            inputEl.classList.add('input--invalid');
            inputEl.setAttribute('aria-invalid', 'true');
        }
        if (errEl) {
            errEl.textContent = t(key, fallback);
            errEl.classList.remove('hidden');
        }
    };

    const validateForm = (focusFirst = true) => {
        clearAllErrors();
        let firstInvalid = null;

        const address = addressInput.value.trim();
        const zip = zipInput.value.trim();
        const phone = phoneInput.value.trim();
        const phoneDigits = phone.replace(/\D/g, '');
        const dateVal = dateInput.value.trim();

        if (!address) {
            setFieldError(addressInput, addressErr, 'pickup.errAddress', 'Enter the street address where the dumpster is located.');
            firstInvalid = firstInvalid || addressInput;
        }
        if (zip && !/^\d{5}$/.test(zip)) {
            setFieldError(zipInput, zipErr, 'pickup.errZip', 'Enter a 5-digit ZIP code.');
            firstInvalid = firstInvalid || zipInput;
        }
        if (phoneDigits.length < 7) {
            setFieldError(phoneInput, phoneErr, 'pickup.errPhone', 'Enter a valid mobile phone number.');
            firstInvalid = firstInvalid || phoneInput;
        }
        if (state.tab === 'extend' && !dateVal) {
            setFieldError(dateInput, dateErr, 'pickup.errDate', 'Choose a new pickup date.');
            firstInvalid = firstInvalid || dateInput;
        }
        if (!state.window) {
            setFieldError(null, windowErr, 'pickup.errWindow', 'Choose a preferred time window.');
            firstInvalid = firstInvalid || windowBtns[0];
        }

        if (firstInvalid) {
            state.hasValidationError = true;
            errorBanner.textContent = t('pickup.errBanner', 'Please fix the highlighted fields before sending.');
            errorBanner.classList.remove('hidden');
            if (focusFirst) firstInvalid.focus?.();
            return false;
        }
        return true;
    };

    const setTab = (tabName, shouldPersist = true) => {
        const validTabs = ['pickup', 'swap', 'extend'];
        state.tab = validTabs.includes(tabName) ? tabName : 'pickup';

        tabBtns.forEach(btn => {
            const active = btn.dataset.pickupTab === state.tab;
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
            btn.classList.toggle('pickup-tab--active', active);
        });

        sizeGroup.classList.toggle('hidden', state.tab !== 'swap');
        getDynamicCopy();

        if (state.resultVisible) updateDesktopResult();
        if (state.hasValidationError) validateForm(false);
        if (shouldPersist) saveDraft();
    };

    const setSize = (sizeVal, shouldPersist = true) => {
        state.size = sizeVal;
        sizeBtns.forEach(btn => {
            const active = btn.dataset.pickupSize === sizeVal;
            btn.classList.toggle('is-selected', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        if (state.resultVisible) updateDesktopResult();
        if (shouldPersist) saveDraft();
    };

    const setWindow = (winVal, shouldPersist = true) => {
        state.window = winVal;
        windowBtns.forEach(btn => {
            const active = btn.dataset.pickupWindow === winVal;
            btn.classList.toggle('is-selected', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        clearFieldError(null, windowErr);
        if (state.resultVisible) updateDesktopResult();
        if (shouldPersist) saveDraft();
    };

    const isOpen = () => !drawer.classList.contains('hidden');

    const getFocusableElements = () => _qSA(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        panel
    ).filter(el => el.offsetParent !== null);

    const openDrawer = (tabName = 'pickup', triggerEl = null) => {
        lastTriggerEl = triggerEl || document.activeElement;
        setTab(tabName, false);
        clearAllErrors();
        state.resultVisible = false;
        desktopResult.classList.add('hidden');
        updateMailtoHref(buildPickupMessage());

        drawer.classList.remove('hidden');
        document.body.classList.add('drawer-open');
        requestAnimationFrame(() => {
            drawer.classList.add('is-open');
        });

        const activeTabBtn = _qS(`[data-pickup-tab="${state.tab}"]`, drawer);
        setTimeout(() => {
            (activeTabBtn || closeBtn)?.focus();
        }, 40);
    };

    const closeDrawer = () => {
        if (!isOpen()) return;
        drawer.classList.remove('is-open');
        drawer.classList.add('hidden');
        document.body.classList.remove('drawer-open');
        if (lastTriggerEl && typeof lastTriggerEl.focus === 'function') {
            lastTriggerEl.focus();
        }
        lastTriggerEl = null;
    };

    // Tab clicks & keyboard arrows
    tabBtns.forEach((btn, idx) => {
        btn.addEventListener('click', () => setTab(btn.dataset.pickupTab));
        btn.addEventListener('keydown', (e) => {
            let nextIdx = null;
            if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabBtns.length;
            else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabBtns.length) % tabBtns.length;
            else if (e.key === 'Home') nextIdx = 0;
            else if (e.key === 'End') nextIdx = tabBtns.length - 1;
            if (nextIdx !== null) {
                e.preventDefault();
                setTab(tabBtns[nextIdx].dataset.pickupTab);
                tabBtns[nextIdx].focus();
            }
        });
    });

    sizeBtns.forEach(btn => btn.addEventListener('click', () => setSize(btn.dataset.pickupSize)));
    windowBtns.forEach(btn => btn.addEventListener('click', () => setWindow(btn.dataset.pickupWindow)));

    [addressInput, zipInput, nameInput, phoneInput, dateInput, notesInput].forEach(el => {
        ['input', 'change'].forEach(evt => {
            el.addEventListener(evt, () => {
                saveDraft();
                if (el === addressInput) clearFieldError(addressInput, addressErr);
                if (el === zipInput) clearFieldError(zipInput, zipErr);
                if (el === phoneInput) clearFieldError(phoneInput, phoneErr);
                if (el === dateInput) clearFieldError(dateInput, dateErr);
                if (state.resultVisible) updateDesktopResult();
                else updateMailtoHref(buildPickupMessage());
            });
        });
    });

    // Form submit: mobile SMS vs desktop summary + QR handoff
    formEl.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!validateForm(true)) return;

        saveDraft();
        const msg = buildPickupMessage();
        if (isMobileDevice()) {
            const smsHref = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
            drawer.dataset.lastSmsHref = smsHref;
            window.location.href = smsHref;
        } else {
            state.resultVisible = true;
            updateDesktopResult();
            desktopResult.classList.remove('hidden');
            bodyEl.scrollTo({ top: bodyEl.scrollHeight, behavior: 'smooth' });
        }
    });

    // Copy summary button
    copyBtn.addEventListener('click', async () => {
        const text = buildPickupMessage();
        let ok = false;
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(text);
                ok = true;
            }
        } catch (e) { ok = false; }

        if (!ok) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                ok = document.execCommand('copy');
                document.body.removeChild(ta);
            } catch (e) { ok = false; }
        }

        clearTimeout(copyTimer);
        copyLabel.textContent = ok
            ? t('pickup.copied', 'Copied')
            : t('pickup.copyFailed', 'Copy failed');
        copyTimer = setTimeout(() => {
            copyLabel.textContent = t('pickup.copy', 'Copy summary');
        }, 1600);
    });

    // Email dispatch button
    emailBtn.addEventListener('click', (e) => {
        if (!validateForm(true)) {
            e.preventDefault();
            return;
        }
        saveDraft();
        updateMailtoHref(buildPickupMessage());
    });

    // Close triggers
    closeBtn.addEventListener('click', closeDrawer);
    backdrop.addEventListener('click', closeDrawer);

    // Focus trap & Escape dismissal
    document.addEventListener('keydown', (e) => {
        if (!isOpen()) return;
        if (e.key === 'Escape') {
            e.preventDefault();
            closeDrawer();
            return;
        }
        if (e.key === 'Tab') {
            const focusables = getFocusableElements();
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
                e.preventDefault();
                first.focus();
            }
        }
    });

    // Bind all sitewide triggers
    _qSA('[data-open-pickup]').forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            const tab = trigger.getAttribute('data-open-pickup') || 'pickup';
            openDrawer(tab, trigger);
        });
    });

    // Live EN/ES refresh hook
    refreshPickupDrawerCopy = () => {
        getDynamicCopy();
        if (state.hasValidationError) validateForm(false);
        if (state.resultVisible) updateDesktopResult();
    };

    loadDraft();
    setTab(state.tab, false);
}

// -----------------------------
// Final Init
// -----------------------------
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();
setupPickupDrawer();
applyLang();
refreshPickupDrawerCopy();
showStep(1);
setBusinessLinks();
loadProgress();
setupSmsFeature();
setupCalendar();
setupScrollReveal();

