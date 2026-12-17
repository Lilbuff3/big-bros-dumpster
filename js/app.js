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
    const pricingEl = document.getElementById('pricing');
    if (pricingEl) {
        pricingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => document.getElementById('zip')?.focus(), 450);
    } else {
        window.location.href = '/#pricing';
    }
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
        if (saved) {
            const data = JSON.parse(saved);
            const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
            if (Date.now() - (data.savedAt || 0) > EXPIRY_MS) {
                localStorage.removeItem('bigBrosLead');
            } else {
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
            }
        }
        const params = new URLSearchParams(window.location.search);
        const debrisParam = params.get('debris');
        if (debrisParam && _qS('#debris')) {
            setDebris(debrisParam);
        }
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
function handleLangToggle() {
    lang = (lang === 'en') ? 'es' : 'en'; // Relies on 'lang' from i18n.js
    applyLang(); // Relies on 'applyLang' from i18n.js
    validateZip();
    if (step === 4) buildSummary();
    if (typeof renderDisposalGuide === 'function') renderDisposalGuide();
}

document.getElementById('langBtn')?.addEventListener('click', handleLangToggle);
document.getElementById('langBtnMobile')?.addEventListener('click', handleLangToggle);

// -----------------------------
// SMS Feature Logic
// -----------------------------
function setupSmsFeature() {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const smsLinks = _qSA("#textCtaHero, #fabSms, #textSticky, #textCta, #textSide, #disposalEmptySms, #disposalPromptSms");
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
// Disposal Guide Live Lookup
// -----------------------------
const DISPOSAL_ITEMS = [
    {
        id: "refrigerators",
        status: "special",
        en: {
            title: "Refrigerators & freezers",
            note: "Accepted in the flat rate when you mention it at booking so we handle Freon recovery properly.",
            badge: "Note Freon at booking"
        },
        es: {
            title: "Refrigeradores y congeladores",
            note: "Incluidos en el precio fijo si lo avisa al reservar para manejar el freón correctamente.",
            badge: "Avisar freón al reservar"
        },
        keywords: "fridge refrigerator freezer deep freeze mini fridge freon refrigerant cooling appliance refrigerador congelador nevera refri freon"
    },
    {
        id: "mattresses",
        status: "included",
        en: {
            title: "Mattresses & box springs",
            note: "No per-item mattress surcharges in 14-yard or 20-yard bins — rides free in your flat rate.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Colchones y somieres",
            note: "Sin recargos por colchón en contenedores de 14 o 20 yardas — van incluidos en el precio fijo.",
            badge: "Incluido · $0 extra"
        },
        keywords: "mattress mattresses box spring bed frame crib futon foam colchon colchones somier cama"
    },
    {
        id: "washers-dryers",
        status: "included",
        en: {
            title: "Washers, dryers & stoves",
            note: "Standard non-Freon appliances — washers, dryers, ovens, dishwashers, and microwaves — ride at no extra charge.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Lavadoras, secadoras y estufas",
            note: "Electrodomésticos estándar sin freón (lavadoras, secadoras, hornos, lavavajillas, microondas) van sin costo extra.",
            badge: "Incluido · $0 extra"
        },
        keywords: "washer dryer stove oven range dishwasher microwave water heater appliance lavadora secadora estufa horno microondas electrodomesticos"
    },
    {
        id: "tires",
        status: "prohibited",
        en: {
            title: "Car & truck tires",
            note: "Not allowed in Fresno County roll-off bins. Drop off at permitted local tire recyclers or Fresno County tire amnesty events — text us for nearby sites.",
            badge: "Prohibited"
        },
        es: {
            title: "Llantas de auto y camioneta",
            note: "No permitidas en contenedores del Condado de Fresno. Llévelas a recicladores autorizados o eventos de llantas del condado — envíenos un texto para sitios cercanos.",
            badge: "Prohibido"
        },
        keywords: "tire tires wheel wheels rubber car tire truck tire rim llanta llantas neumaticos ruedas"
    },
    {
        id: "furniture",
        status: "included",
        en: {
            title: "Couches, sofas & household furniture",
            note: "Sectionals, dressers, tables, chairs, desks, and bookshelves ride free. Usable items are set aside for local donation when possible.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Sofás y muebles del hogar",
            note: "Sofás, cómodas, mesas, sillas, escritorios y libreros van incluidos. Los muebles en buen estado se apartan para donación cuando es posible.",
            badge: "Incluido · $0 extra"
        },
        keywords: "couch sofa sectional recliner chair table dresser desk bookshelf cabinet furniture mueble muebles sillon sillones comedor"
    },
    {
        id: "ac-units",
        status: "special",
        en: {
            title: "Air conditioners & dehumidifiers",
            note: "Window AC units, portable ACs, and dehumidifiers are accepted in the flat rate when you note Freon at booking.",
            badge: "Note Freon at booking"
        },
        es: {
            title: "Aires acondicionados y deshumidificadores",
            note: "Unidades de ventana, portátiles y deshumidificadores van incluidos en el precio fijo si avisa del freón al reservar.",
            badge: "Avisar freón al reservar"
        },
        keywords: "ac air conditioner window unit dehumidifier mini split hvac freon aire acondicionado clima enfriador"
    },
    {
        id: "drywall",
        status: "included",
        en: {
            title: "Drywall & sheetrock",
            note: "Included up to your 1-ton allowance (~25–30 half-inch 4×8 sheets). Over 1 ton is $75/ton prorated by scale ticket.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Drywall y paneles de yeso",
            note: "Incluido hasta su límite de 1 tonelada (~25–30 hojas de ½\" 4×8). El excedente cuesta $75/ton prorrateado.",
            badge: "Incluido · $0 extra"
        },
        keywords: "drywall sheetrock gypsum wallboard plaster remodel tablaroca yeso paneles pared"
    },
    {
        id: "carpet",
        status: "included",
        en: {
            title: "Carpet, rugs & padding",
            note: "Roll up carpet and foam padding to save bin space. Included in your flat rate with no per-roll fees.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Alfombras, tapetes y bajoalfombra",
            note: "Enrolle la alfombra y el relleno para aprovechar el espacio. Incluido en el precio fijo sin cargos extra.",
            badge: "Incluido · $0 extra"
        },
        keywords: "carpet rug padding underlayment flooring alfombra tapete relleno piso"
    },
    {
        id: "household-junk",
        status: "included",
        en: {
            title: "Household junk, boxes & clothing",
            note: "Garage clutter, moving boxes, toys, books, clothes, and general cleanout debris fit easily under 1 ton.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Basura doméstica, cajas y ropa",
            note: "Cosas de garaje, cajas, juguetes, libros, ropa y limpieza general caben fácilmente debajo de 1 tonelada.",
            badge: "Incluido · $0 extra"
        },
        keywords: "household junk trash clutter boxes cardboard clothes clothing toys books garage attic cleanout basura cajas ropa juguetes garaje"
    },
    {
        id: "yard-waste",
        status: "included",
        en: {
            title: "Yard waste, branches & brush",
            note: "Tree trimmings, bushes, leaves, palm fronds, and bagged yard waste are accepted. Keep dirt and stumps separate.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Residuos de jardín, ramas y maleza",
            note: "Poda de árboles, arbustos, hojas y ramas aceptados. Mantenga la tierra y troncos pesados aparte.",
            badge: "Incluido · $0 extra"
        },
        keywords: "yard waste green waste branches brush leaves trimmings palm fronds landscaping tree limbs jardin ramas hojas poda maleza"
    },
    {
        id: "wood-cabinets",
        status: "included",
        en: {
            title: "Cabinets, wood & lumber",
            note: "Kitchen cabinets, framing lumber, plywood, fencing, and deck boards ride in the flat rate. Keep debris level with the top rail.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Gabinetes, madera y tablas",
            note: "Gabinetes de cocina, madera de construcción, triplay, cercas y terrazas van incluidos. Mantenga la carga al nivel del borde.",
            badge: "Incluido · $0 extra"
        },
        keywords: "wood lumber cabinets plywood framing fence deck trim pallets madera gabinetes tablas cerca tarimas"
    },
    {
        id: "flooring-tile",
        status: "included",
        en: {
            title: "Flooring, laminate & tile",
            note: "Hardwood, vinyl plank, laminate, and small-batch ceramic tile are included up to 1 ton. For large heavy tile demo, ask us first.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Pisos, laminado y loseta",
            note: "Madera, vinilo, laminado y loseta cerámica en cantidades normales van incluidos hasta 1 ton. Para demoliciones grandes de loseta, pregunte primero.",
            badge: "Incluido · $0 extra"
        },
        keywords: "flooring laminate vinyl hardwood tile ceramic porcelain demo pisos laminado vinilo loseta ceramica"
    },
    {
        id: "plumbing-fixtures",
        status: "included",
        en: {
            title: "Sinks, toilets & bathtubs",
            note: "Bathroom and kitchen remodel fixtures — vanities, porcelain sinks, toilets, and fiberglass tubs — ride at no extra fee.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Lavabos, inodoros y tinas",
            note: "Accesorios de remodelación de baño y cocina (muebles de baño, lavabos, inodoros, tinas) van sin costo extra.",
            badge: "Incluido · $0 extra"
        },
        keywords: "sink toilet bathtub shower vanity plumbing fixture bathroom remodel lavabo inodoro tina bano"
    },
    {
        id: "doors-windows",
        status: "included",
        en: {
            title: "Doors, windows & mirrors",
            note: "Interior/exterior doors, sliding glass doors, window frames, and household mirrors are accepted in standard loads.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Puertas, ventanas y espejos",
            note: "Puertas interiores/exteriores, ventanas y espejos domésticos se aceptan en cargas estándar.",
            badge: "Incluido · $0 extra"
        },
        keywords: "door doors window windows glass mirror screen sliding door puerta puertas ventana ventanas espejo vidrio"
    },
    {
        id: "scrap-metal",
        status: "included",
        en: {
            title: "Scrap metal, bikes & grills",
            note: "Bicycles, charcoal/gas grills (remove propane tank first), patio frames, and household scrap metal are included.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Chatarra metálica, bicicletas y asadores",
            note: "Bicicletas, asadores (retire primero el tanque de propano), marcos y chatarra del hogar van incluidos.",
            badge: "Incluido · $0 extra"
        },
        keywords: "scrap metal steel aluminum bike bicycle grill bbq fencing pipes chatarra metal bicicleta asador parrilla"
    },
    {
        id: "patio-playsets",
        status: "included",
        en: {
            title: "Patio furniture & swing sets",
            note: "Disassembled trampolines, playsets, patio tables, umbrellas, and lawn furniture go right in.",
            badge: "Included · $0 extra"
        },
        es: {
            title: "Muebles de patio y columpios",
            note: "Trampolines desarmados, juegos infantiles, mesas de patio y muebles exteriores entran sin problema.",
            badge: "Incluido · $0 extra"
        },
        keywords: "patio outdoor furniture swing set trampoline playset gazebo umbrella muebles patio columpio trampolin"
    },
    {
        id: "roofing-shingles",
        status: "special",
        en: {
            title: "Roofing shingles",
            note: "Heavy material (~10–12 squares per ton). Mention roofing at booking so we quote the weight up front and confirm safe load height.",
            badge: "Ask first · heavy"
        },
        es: {
            title: "Tejas de techo (shingles)",
            note: "Material pesado (~10–12 cuadros por tonelada). Avísenos al reservar para cotizar el peso por adelantado y confirmar el nivel seguro.",
            badge: "Preguntar · pesado"
        },
        keywords: "roofing shingles asphalt roof tear off felt underlayment techo tejas shingles cubierta"
    },
    {
        id: "concrete-brick",
        status: "special",
        en: {
            title: "Concrete, brick & asphalt",
            note: "Very dense material — quoted up front as a dedicated heavy load to stay within California highway axle limits.",
            badge: "Ask first · heavy"
        },
        es: {
            title: "Concreto, ladrillo y asfalto",
            note: "Material muy denso — se cotiza por adelantado como carga pesada dedicada para cumplir límites de peso en carretera.",
            badge: "Preguntar · pesado"
        },
        keywords: "concrete cement brick pavers block cinderblock asphalt stone patio slab concreto cemento ladrillo adoquines asfalto"
    },
    {
        id: "dirt-soil",
        status: "special",
        en: {
            title: "Dirt, soil & gravel",
            note: "Clean fill dirt, sod, rock, and gravel are quoted up front with heavy-load placement and fill-line guidance.",
            badge: "Ask first · heavy"
        },
        es: {
            title: "Tierra, césped y grava",
            note: "Tierra limpia, pasto, piedra y grava se cotizan por adelantado con guía de nivel seguro de carga.",
            badge: "Preguntar · pesado"
        },
        keywords: "dirt soil sod gravel rock sand fill dirt landscaping heavy tierra suelo pasto grava piedra arena"
    },
    {
        id: "hot-tubs-pianos",
        status: "special",
        en: {
            title: "Hot tubs, pianos & oversized items",
            note: "Usually accepted when cut down or loaded safely. Text us a quick photo so we recommend the 14-yard or 20-yard bin.",
            badge: "Ask first"
        },
        es: {
            title: "Jacuzzis, pianos y artículos muy grandes",
            note: "Normalmente aceptados si se desarman o cargan con seguridad. Envíenos una foto para recomendar 14 o 20 yardas.",
            badge: "Preguntar primero"
        },
        keywords: "hot tub spa jacuzzi piano pool table safe oversized heavy jacuzzi piano mesa de billar caja fuerte"
    },
    {
        id: "paint-solvents",
        status: "prohibited",
        en: {
            title: "Liquid paint, stains & solvents",
            note: "Liquid paint is hazardous waste. Drop off free at PaintCare retailers or the Fresno County HHW Regional Facility (American Ave). Completely dried latex paint cans with lids off are OK.",
            badge: "Prohibited"
        },
        es: {
            title: "Pintura líquida, barnices y solventes",
            note: "La pintura líquida es residuo peligroso. Llévela gratis a puntos PaintCare o al centro HHW del Condado de Fresno (American Ave). Latas de látex totalmente secas sin tapa sí se aceptan.",
            badge: "Prohibido"
        },
        keywords: "paint liquid paint primer stain varnish lacquer thinner solvent aerosol spray paint pintura barniz solvente aerosol"
    },
    {
        id: "chemicals",
        status: "prohibited",
        en: {
            title: "Chemicals, pesticides & motor oil",
            note: "Household chemicals, pool chlorine, herbicides, motor oil, and antifreeze cannot go in roll-offs. Take to the Fresno County HHW Regional Facility (American Ave).",
            badge: "Prohibited"
        },
        es: {
            title: "Químicos, pesticidas y aceite de motor",
            note: "Químicos domésticos, cloro de alberca, pesticidas, aceite y anticongelante no entran en contenedores. Llévelos al centro HHW del Condado de Fresno (American Ave).",
            badge: "Prohibido"
        },
        keywords: "chemical chemicals pesticide herbicide bleach chlorine pool supplies motor oil antifreeze hazmat hazardous quimico quimicos pesticida cloro aceite"
    },
    {
        id: "batteries",
        status: "prohibited",
        en: {
            title: "Car & lithium batteries",
            note: "Fire hazard in waste trucks. Drop car batteries at local auto parts stores, and lithium/power-tool batteries at retail drop-offs or Fresno County HHW.",
            badge: "Prohibited"
        },
        es: {
            title: "Baterías de auto y de litio",
            note: "Riesgo de incendio en camiones. Entregue baterías de auto en refaccionarias y baterías de litio en tiendas participantes o en el centro HHW del Condado de Fresno.",
            badge: "Prohibido"
        },
        keywords: "battery batteries car battery auto battery lithium e-bike power tool rechargeable bateria baterias pila pilas litio"
    },
    {
        id: "electronics",
        status: "prohibited",
        en: {
            title: "Electronics & TVs (e-waste)",
            note: "California law bans TVs, monitors, computers, and printers from landfill bins. Drop off free at certified Fresno or Clovis e-waste recyclers.",
            badge: "Prohibited"
        },
        es: {
            title: "Electrónicos y televisores (e-waste)",
            note: "La ley de California prohíbe televisores, monitores, computadoras e impresoras en contenedores. Entréguelos gratis en centros certificados de e-waste en Fresno o Clovis.",
            badge: "Prohibido"
        },
        keywords: "tv television monitor computer laptop desktop printer electronics e-waste ewaste stereo electronics televisor tele pantalla computadora impresora electronicos"
    },
    {
        id: "medical-waste",
        status: "prohibited",
        en: {
            title: "Medical waste & sharps",
            note: "Biohazard materials, needles, syringes, and prescriptions are prohibited. Use Fresno County approved sharps kiosks or pharmacy take-back programs.",
            badge: "Prohibited"
        },
        es: {
            title: "Residuos médicos y punzocortantes",
            note: "Materiales biopeligrosos, agujas, jeringas y medicamentos están prohibidos. Use los kioscos aprobados del Condado de Fresno o programas de farmacias.",
            badge: "Prohibido"
        },
        keywords: "medical waste sharps needles syringes biohazard medication pharmaceuticals residuos medicos agujas jeringas medicamentos"
    },
    {
        id: "asbestos",
        status: "prohibited",
        en: {
            title: "Asbestos-containing material",
            note: "Popcorn ceilings, transite siding, or insulation containing asbestos must be removed and hauled by a California-licensed abatement contractor.",
            badge: "Prohibited"
        },
        es: {
            title: "Materiales con asbesto",
            note: "Techos de palomita, revestimientos o aislantes con asbesto deben ser retirados por un contratista con licencia de California.",
            badge: "Prohibido"
        },
        keywords: "asbestos popcorn ceiling transite siding insulation hazmat asbesto amianto"
    },
    {
        id: "propane-tanks",
        status: "prohibited",
        en: {
            title: "Propane tanks & fuel cylinders",
            note: "Pressurized cylinders, BBQ propane tanks, helium tanks, and gasoline cans cannot go in dumpsters. Return to a propane exchange or Fresno County HHW.",
            badge: "Prohibited"
        },
        es: {
            title: "Tanques de propano y combustible",
            note: "Cilindros a presión, tanques de gas propano, helio y bidones de gasolina no entran. Devuélvalos en centros de intercambio o en Fresno County HHW.",
            badge: "Prohibido"
        },
        keywords: "propane tank gas cylinder helium fuel gasoline kerosene pressurized tanque propano gas gasolina cilindro"
    },
    {
        id: "fluorescent-bulbs",
        status: "prohibited",
        en: {
            title: "Fluorescent tubes & mercury thermostats",
            note: "Classified as California universal waste because of mercury. Drop off at participating Fresno/Clovis hardware stores or Fresno County HHW.",
            badge: "Prohibited"
        },
        es: {
            title: "Tubos fluorescentes y termostatos de mercurio",
            note: "Residuo universal en California por contener mercurio. Llévelos a ferreterías participantes en Fresno/Clovis o al centro HHW del Condado de Fresno.",
            badge: "Prohibido"
        },
        keywords: "fluorescent bulb cfl tube light bulb mercury thermostat universal waste foco focos fluorescente mercurio termostato"
    }
];

function normalizeSearchText(str) {
    return String(str || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
}

let renderDisposalGuide = null;

function setupDisposalGuide() {
    const searchInput = _qS("#disposalSearch");
    const listEl = _qS("#disposalItemList");
    const emptyEl = _qS("#disposalEmptyState");
    const countEl = _qS("#disposalResultCount");
    const resetBtn = _qS("#disposalResetBtn");
    const emptySms = _qS("#disposalEmptySms");
    const filterChips = _qSA(".filter-chip");

    if (!searchInput || !listEl) return;

    let activeFilter = "all";

    function updateActiveChip() {
        filterChips.forEach(chip => {
            const isSelected = chip.dataset.filter === activeFilter;
            chip.classList.toggle("is-selected", isSelected);
            chip.setAttribute("aria-pressed", isSelected ? "true" : "false");
        });
    }

    function createCheckIcon() {
        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("class", "w-4 h-4 shrink-0");
        svg.setAttribute("viewBox", "0 0 20 20");
        svg.setAttribute("fill", "currentColor");
        svg.setAttribute("aria-hidden", "true");
        const path = document.createElementNS(svgNS, "path");
        path.setAttribute("fill-rule", "evenodd");
        path.setAttribute("clip-rule", "evenodd");
        path.setAttribute("d", "M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z");
        svg.appendChild(path);
        return svg;
    }

    function render() {
        const rawQuery = searchInput.value.trim();
        const query = normalizeSearchText(rawQuery);
        const curLang = lang === "es" ? "es" : "en";

        const filtered = DISPOSAL_ITEMS.filter(item => {
            const matchesFilter = activeFilter === "all" || item.status === activeFilter;
            if (!matchesFilter) return false;
            if (!query) return true;
            const haystack = normalizeSearchText(
                `${item.en.title} ${item.en.note} ${item.en.badge} ${item.es.title} ${item.es.note} ${item.es.badge} ${item.keywords}`
            );
            return query.split(/\s+/).every(token => haystack.includes(token));
        });

        listEl.innerHTML = "";

        filtered.forEach(item => {
            const copy = item[curLang];
            const card = document.createElement("article");
            card.className = "card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4";
            card.dataset.category = item.status;

            const textWrap = document.createElement("div");
            textWrap.className = "space-y-1.5";

            const title = document.createElement("h2");
            title.className = "font-display text-lg sm:text-xl font-semibold text-ink";
            title.textContent = copy.title;

            const note = document.createElement("p");
            note.className = "text-sm text-stone leading-relaxed";
            note.textContent = copy.note;

            textWrap.appendChild(title);
            textWrap.appendChild(note);

            const badgeWrap = document.createElement("div");
            badgeWrap.className = "shrink-0";

            const badge = document.createElement("span");
            badge.className = `status-badge status-badge--${item.status}`;
            if (item.status === "included") {
                badge.appendChild(createCheckIcon());
            }
            const badgeText = document.createElement("span");
            badgeText.textContent = copy.badge;
            badge.appendChild(badgeText);

            badgeWrap.appendChild(badge);
            card.appendChild(textWrap);
            card.appendChild(badgeWrap);
            listEl.appendChild(card);
        });

        if (emptyEl) {
            emptyEl.classList.toggle("hidden", filtered.length > 0);
        }

        if (emptySms && rawQuery) {
            const msg = curLang === "es"
                ? `Hola Big Bros — ¿puedo tirar "${rawQuery}" en el contenedor?`
                : `Hi Big Bros — can I toss "${rawQuery}" in a dumpster?`;
            emptySms.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        }

        if (countEl) {
            countEl.textContent = curLang === "es"
                ? `Mostrando ${filtered.length} de ${DISPOSAL_ITEMS.length} artículos`
                : `Showing ${filtered.length} of ${DISPOSAL_ITEMS.length} items`;
        }
    }

    filterChips.forEach(chip => {
        chip.addEventListener("click", () => {
            activeFilter = chip.dataset.filter || "all";
            updateActiveChip();
            render();
        });
    });

    searchInput.addEventListener("input", render);

    resetBtn?.addEventListener("click", () => {
        searchInput.value = "";
        activeFilter = "all";
        updateActiveChip();
        render();
        searchInput.focus();
    });

    renderDisposalGuide = render;
    updateActiveChip();
    render();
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
setupDisposalGuide();
setupScrollReveal();

