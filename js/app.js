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
// Quote form & live summary
// -----------------------------
const form = _qS("#quoteForm");

// Service ZIP hints (not exhaustive)
const coreZips = new Set([
    // Fresno
    "93701", "93702", "93703", "93704", "93705", "93706", "93710", "93711", "93720", "93721", "93722", "93723", "93725", "93726", "93727", "93728", "93730",
    // Clovis
    "93611", "93612", "93619"
]);

function t(key, fallback) {
    return (typeof i18n !== "undefined" && i18n[lang]?.[key]) || fallback;
}

function getTodayLocalISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function setFieldError(errorId, targetEl, messageKey, isGroup = false) {
    const errorEl = document.getElementById(errorId);
    if (errorEl) {
        if (messageKey) {
            errorEl.dataset.errKey = messageKey;
            errorEl.textContent = t(messageKey, "");
            errorEl.classList.remove("hidden");
        } else {
            delete errorEl.dataset.errKey;
            errorEl.textContent = "";
            errorEl.classList.add("hidden");
        }
    }
    if (targetEl) {
        const cls = isGroup ? "group-error" : "input-error";
        targetEl.classList.toggle(cls, Boolean(messageKey));
        if (!isGroup) {
            if (messageKey) targetEl.setAttribute("aria-invalid", "true");
            else targetEl.removeAttribute("aria-invalid");
        }
    }
}

function refreshVisibleErrors() {
    _qSA(".field-error[data-err-key]").forEach(el => {
        const key = el.dataset.errKey;
        if (key && !el.classList.contains("hidden")) {
            el.textContent = t(key, el.textContent);
        }
    });
}

function validateZip() {
    const zipEl = _qS("#zip");
    const status = _qS("#zipStatus");
    if (!zipEl) return true;

    const clean = String(zipEl.value || "").replace(/\D/g, "").slice(0, 5);
    if (zipEl.value !== clean) zipEl.value = clean;

    if (!status) return /^\d{5}$/.test(clean);

    if (clean.length === 0) {
        status.classList.add("hidden");
        status.textContent = "";
        return false;
    }

    if (!/^\d{5}$/.test(clean)) {
        status.classList.remove("hidden");
        status.className = "mt-2 rounded-lg border p-2.5 text-xs zip-err";
        status.textContent = t("quote.zipShort", "Enter a 5-digit ZIP code.");
        return false;
    }

    const isCore = coreZips.has(clean);
    status.classList.remove("hidden");
    status.className = isCore
        ? "mt-2 rounded-lg border p-2.5 text-xs zip-ok"
        : "mt-2 rounded-lg border p-2.5 text-xs zip-out";

    status.textContent = isCore
        ? t("quote.zipCore", "Within core service area (Fresno/Clovis).")
        : t("quote.zipOut", "Outside core area — we'll confirm availability by text/call.");

    setFieldError("zipError", zipEl, null);
    return true;
}

function setSummaryState(el, state) {
    if (!el) return;
    el.classList.remove("summary-value--missing", "summary-value--muted", "summary-value--ready");
    el.classList.add(`summary-value--${state}`);
}

function updateSummary() {
    const zip = _qS("#zip")?.value?.trim() || "";
    const size = _qS("#size")?.value || "";
    const debris = _qS("#debris")?.value || "";
    const date = _qS("#date")?.value || "";
    const placementEl = _qS("#placement");

    const summarySize = _qS("#summarySize");
    if (summarySize) {
        if (size === "14") {
            summarySize.textContent = t("quote.size14Flat", "14 yard ($399 flat)");
            setSummaryState(summarySize, "ready");
        } else if (size === "20") {
            summarySize.textContent = t("quote.size20Flat", "20 yard ($499 flat)");
            setSummaryState(summarySize, "ready");
        } else {
            summarySize.textContent = t("quote.summaryChoose", "Choose one");
            setSummaryState(summarySize, "muted");
        }
    }

    const summaryZip = _qS("#summaryZip");
    if (summaryZip) {
        if (/^\d{5}$/.test(zip)) {
            summaryZip.textContent = zip;
            setSummaryState(summaryZip, "ready");
        } else {
            summaryZip.textContent = t("quote.summaryNeeded", "Needed");
            setSummaryState(summaryZip, "missing");
        }
    }

    const summaryDebris = _qS("#summaryDebris");
    if (summaryDebris) {
        if (debris) {
            const activeDebrisBtn = _qS(`.debrisBtn[data-value="${CSS.escape(debris)}"]`);
            summaryDebris.textContent = activeDebrisBtn ? activeDebrisBtn.textContent.trim() : debris;
            setSummaryState(summaryDebris, "ready");
        } else {
            summaryDebris.textContent = t("quote.summaryChoose", "Choose one");
            setSummaryState(summaryDebris, "muted");
        }
    }

    const summaryWhen = _qS("#summaryWhen");
    if (summaryWhen) {
        summaryWhen.textContent = date || t("quote.summaryAsap", "ASAP");
        setSummaryState(summaryWhen, "ready");
    }

    const summaryPlacement = _qS("#summaryPlacement");
    if (summaryPlacement && placementEl) {
        const opt = placementEl.options[placementEl.selectedIndex];
        summaryPlacement.textContent = opt ? opt.textContent.trim() : (placementEl.value || "");
        setSummaryState(summaryPlacement, "ready");
    }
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

    const sizeDisplay = size === "14"
        ? "14 yard ($399 flat)"
        : (size === "20" ? "20 yard ($499 flat)" : (size ? `${size} yard` : ""));

    const lines = [
        `ZIP: ${zip}`,
        `Size: ${sizeDisplay}`,
        `Debris: ${debris}`,
        `Needed: ${date || "ASAP"}`,
        `Placement: ${placement}`,
        `Name: ${name}`,
        `Phone: ${phone}`,
        notes ? `Notes: ${notes}` : ""
    ].filter(Boolean);

    updateSummary();
    return lines.join("\n");
}

function setSize(val) {
    const sizeEl = _qS("#size");
    if (sizeEl) sizeEl.value = val || "";
    _qSA(".sizeBtn").forEach(b => {
        const selected = b.getAttribute("data-value") === val;
        b.classList.toggle("is-selected", selected);
        b.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    if (val) setFieldError("sizeError", _qS("#sizeGroup"), null, true);
    updateSummary();
    saveProgress();
}

function setDebris(val) {
    const debrisEl = _qS("#debris");
    if (debrisEl) debrisEl.value = val || "";
    _qSA(".debrisBtn").forEach(b => {
        const selected = b.getAttribute("data-value") === val;
        b.classList.toggle("is-selected", selected);
        b.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    if (val) setFieldError("debrisError", _qS("#debrisGroup"), null, true);
    updateSummary();
    saveProgress();
}

function isValidPhone(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 15;
}

function validateQuoteForm() {
    let firstInvalid = null;
    const markFirst = (el) => { if (!firstInvalid && el) firstInvalid = el; };

    // 1. ZIP
    const zipEl = _qS("#zip");
    const zipVal = String(zipEl?.value || "").trim();
    if (!/^\d{5}$/.test(zipVal)) {
        setFieldError("zipError", zipEl, "quote.errZip");
        markFirst(zipEl);
    } else {
        setFieldError("zipError", zipEl, null);
    }

    // 2. Size
    const sizeVal = _qS("#size")?.value || "";
    const sizeGroup = _qS("#sizeGroup");
    if (!sizeVal) {
        setFieldError("sizeError", sizeGroup, "quote.errSize", true);
        markFirst(_qS(".sizeBtn"));
    } else {
        setFieldError("sizeError", sizeGroup, null, true);
    }

    // 3. Debris
    const debrisVal = _qS("#debris")?.value || "";
    const debrisGroup = _qS("#debrisGroup");
    if (!debrisVal) {
        setFieldError("debrisError", debrisGroup, "quote.errDebris", true);
        markFirst(_qS(".debrisBtn"));
    } else {
        setFieldError("debrisError", debrisGroup, null, true);
    }

    // 4. Date (optional if blank, must not be in the past when provided)
    const dateEl = _qS("#date");
    const dateVal = String(dateEl?.value || "").trim();
    const todayISO = getTodayLocalISO();
    if (dateVal && dateVal < todayISO) {
        setFieldError("dateError", dateEl, "quote.errDate");
        markFirst(dateEl);
    } else {
        setFieldError("dateError", dateEl, null);
    }

    // 5. Name
    const nameEl = _qS("#name");
    const nameVal = String(nameEl?.value || "").trim();
    if (!nameVal) {
        setFieldError("nameError", nameEl, "quote.errName");
        markFirst(nameEl);
    } else {
        setFieldError("nameError", nameEl, null);
    }

    // 6. Phone
    const phoneEl = _qS("#phone");
    const phoneVal = String(phoneEl?.value || "").trim();
    if (!isValidPhone(phoneVal)) {
        setFieldError("phoneError", phoneEl, "quote.errPhone");
        markFirst(phoneEl);
    } else {
        setFieldError("phoneError", phoneEl, null);
    }

    if (firstInvalid) {
        firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
        firstInvalid.focus({ preventScroll: true });
        return false;
    }

    return true;
}

function handleSizeCardPick(val) {
    setSize(val);
    document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
    const zipEl = _qS("#zip");
    if (zipEl && !zipEl.value.trim()) {
        zipEl.focus({ preventScroll: true });
    }
}

// ZIP live check
_qS("#zip")?.addEventListener("input", () => {
    validateZip();
    updateSummary();
});

// Size buttons
_qSA(".sizeBtn").forEach(btn => {
    btn.addEventListener("click", () => {
        setSize(btn.getAttribute("data-value"));
    });
});

// Debris buttons
_qSA(".debrisBtn").forEach(btn => {
    btn.addEventListener("click", () => {
        setDebris(btn.getAttribute("data-value"));
    });
});

// Clear date / name / phone errors on user input
_qS("#date")?.addEventListener("change", () => {
    const dateEl = _qS("#date");
    const val = String(dateEl?.value || "").trim();
    if (!val || val >= getTodayLocalISO()) {
        setFieldError("dateError", dateEl, null);
    }
    updateSummary();
});

_qS("#name")?.addEventListener("input", () => {
    const nameEl = _qS("#name");
    if (String(nameEl?.value || "").trim()) {
        setFieldError("nameError", nameEl, null);
    }
});

_qS("#phone")?.addEventListener("input", () => {
    const phoneEl = _qS("#phone");
    if (isValidPhone(phoneEl?.value)) {
        setFieldError("phoneError", phoneEl, null);
    }
});

// Cards select -> select visible size toggle, save progress, refresh summary, focus ZIP if blank
_qSA("[data-size-pick]").forEach(btn => {
    btn.addEventListener("click", () => {
        handleSizeCardPick(btn.getAttribute("data-size-pick"));
    });
});

_qS("#select20")?.addEventListener("click", () => {
    const val = _qS("#select20")?.dataset.size || "14";
    handleSizeCardPick(val);
});

// Lead persistence (save to localStorage)
function saveProgress() {
    if (!form) return;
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
    try {
        localStorage.setItem("bigBrosLead", JSON.stringify(data));
    } catch (e) { /* private mode */ }
}

function loadProgress() {
    if (!form) return;
    try {
        const saved = localStorage.getItem("bigBrosLead");
        if (!saved) return;
        const data = JSON.parse(saved);
        const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - (data.savedAt || 0) > EXPIRY_MS) {
            localStorage.removeItem("bigBrosLead");
            return;
        }
        const set = (sel, val) => { const el = _qS(sel); if (el && val) el.value = val; };
        set("#zip", data.zip);
        if (data.size) setSize(data.size);
        if (data.debris) setDebris(data.debris);
        set("#date", data.date);
        set("#placement", data.placement);
        set("#name", data.name);
        set("#phone", data.phone);
        set("#notes", data.notes);
        validateZip();
        updateSummary();
    } catch (e) { console.warn("Persistence failed", e); }
}

// Keep summary updated and save progress
["zip", "size", "debris", "date", "placement", "name", "phone", "notes"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    ["input", "change"].forEach(evt => {
        el.addEventListener(evt, () => {
            updateSummary();
            saveProgress();
        });
    });
});

// Copy summary
_qS("#copyBtn")?.addEventListener("click", async () => {
    const text = buildSummary();
    const btn = _qS("#copyBtn");
    if (!btn) return;
    const old = btn.textContent;
    try {
        await navigator.clipboard.writeText(text);
        btn.textContent = t("quote.copied", "Copied");
        setTimeout(() => { btn.textContent = old; }, 900);
    } catch (e) {
        btn.textContent = t("quote.copyFailed", "Copy failed");
        btn.classList.add("btn-copy-error");
        setTimeout(() => {
            btn.textContent = old;
            btn.classList.remove("btn-copy-error");
        }, 1500);
    }
});

// Submit -> validate all visible controls in one pass, then prefer SMS (mobile) else email
form?.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!validateQuoteForm()) return;

    const summary = buildSummary();
    const msg = `Big Bros Dumpster Quote Request\n${summary}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
        window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
    } else {
        window.location.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent("Dumpster Quote Request")}&body=${encodeURIComponent(msg)}`;
    }
});

function initQuoteForm() {
    const dateEl = _qS("#date");
    if (dateEl) dateEl.min = getTodayLocalISO();
    updateSummary();
}

// -----------------------------
// Language toggle
// -----------------------------
function handleLangToggle() {
    lang = (lang === "en") ? "es" : "en"; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    validateZip();
    updateSummary();
    refreshVisibleErrors();
}

document.getElementById("langBtn")?.addEventListener("click", handleLangToggle);
document.getElementById("langBtnMobile")?.addEventListener("click", handleLangToggle);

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
initQuoteForm();
setBusinessLinks();
loadProgress();
setupSmsFeature();
setupCalendar();
setupScrollReveal();

