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
    ["textCta", "textSide", "textSticky", "modalText", "textCta2"].forEach(id => {
        const el = document.getElementById(id);
        if (el && (!el.getAttribute("href") || el.getAttribute("href") === "#")) {
            el.href = sms;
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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
_qS("#modalGo")?.addEventListener("click", () => {
    closeModal();
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => (_qS('#zip') || _qS('#contractorCompany'))?.focus(), 450);
});

// Scroll quote
_qS("#scrollQuote")?.addEventListener("click", () => {
    document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => (_qS('#zip') || _qS('#contractorCompany'))?.focus(), 450);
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
const isCommercialIntake = form?.dataset.commercialIntake === "true";
let commercialMode = "quote";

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

function getCommercialJobsites() {
    return _qSA("#jobsitesContainer .jobsite-row").map((row, idx) => {
        const zip = (_qS(".jobsite-zip", row)?.value || "").trim();
        const bin14 = parseInt(_qS('.stepper-val[data-bin="14"]', row)?.textContent || "0", 10) || 0;
        const bin20 = parseInt(_qS('.stepper-val[data-bin="20"]', row)?.textContent || "0", 10) || 0;
        return { index: idx + 1, zip, bin14, bin20 };
    });
}

function updateSmsQrFromMessage(msg) {
    const qrImage = _qS("#smsQrCode");
    if (!qrImage || !msg) return;
    qrImage.dataset.customSms = "true";
    const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${msg}`);
    qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
    qrImage.classList.remove("hidden");
}

function buildCommercialSummary() {
    const isEs = lang === "es";
    const company = (_qS("#contractorCompany")?.value || "").trim();
    const tradeEl = _qS("#contractorTrade");
    const trade = tradeEl?.options?.[tradeEl.selectedIndex]?.textContent?.trim() || tradeEl?.value || "";
    const billing = _qS("#billingPref")?.value || "Consolidated monthly invoice";
    const billingLabel = isEs
        ? (billing === "Per-job invoice" ? "Factura por trabajo" : "Factura mensual consolidada")
        : billing;
    const name = (_qS("#name")?.value || "").trim();
    const phone = (_qS("#phone")?.value || "").trim();
    const notes = (_qS("#notes")?.value || "").trim();

    const lines = [];

    if (commercialMode === "account") {
        const vol = _qS("#monthlyVolume")?.value || "3-5";
        const email = (_qS("#contractorEmail")?.value || "").trim();
        lines.push(isEs ? "Solicitud: Cuenta de contratista" : "Request: Contractor account application");
        if (company) lines.push(`${isEs ? "Empresa" : "Company"}: ${company}`);
        if (trade) lines.push(`${isEs ? "Oficio" : "Trade"}: ${trade}`);
        lines.push(`${isEs ? "Volumen mensual" : "Monthly volume"}: ${vol} ${isEs ? "trabajos/mes" : "jobs/month"}`);
        lines.push(`${isEs ? "Facturación" : "Billing"}: ${billingLabel}`);
        if (name) lines.push(`${isEs ? "Contacto" : "Contact"}: ${name}`);
        if (phone) lines.push(`${isEs ? "Teléfono" : "Phone"}: ${phone}`);
        if (email) lines.push(`${isEs ? "Correo" : "Email"}: ${email}`);
        if (notes) lines.push(`${isEs ? "Notas" : "Notes"}: ${notes}`);
    } else {
        const sites = getCommercialJobsites();
        let total14 = 0;
        let total20 = 0;
        const siteLines = sites.map(s => {
            total14 += s.bin14;
            total20 += s.bin20;
            const parts = [];
            if (s.bin14 > 0) parts.push(`${s.bin14}x 14-yd ($399)`);
            if (s.bin20 > 0) parts.push(`${s.bin20}x 20-yd ($499)`);
            const countsText = parts.length ? parts.join(", ") : (isEs ? "0 contenedores" : "0 bins");
            const zipText = s.zip || (isEs ? "pendiente" : "TBD");
            return `- ${isEs ? "Obra" : "Site"} ${s.index} (ZIP ${zipText}): ${countsText}`;
        });
        const debris = _qS("#debris")?.value || "Construction debris";
        const date = _qS("#date")?.value || (isEs ? "Lo antes posible" : "ASAP");
        const swapEl = _qS("#swapCadence");
        const swap = swapEl?.options?.[swapEl.selectedIndex]?.textContent?.trim() || swapEl?.value || "";
        const placeEl = _qS("#placement");
        const placement = placeEl?.options?.[placeEl.selectedIndex]?.textContent?.trim() || placeEl?.value || "";

        lines.push(isEs ? "Solicitud: Cotización comercial multi-contenedor" : "Request: Multi-bin commercial quote");
        if (company) lines.push(`${isEs ? "Empresa" : "Company"}: ${company}`);
        if (trade) lines.push(`${isEs ? "Oficio" : "Trade"}: ${trade}`);
        lines.push(isEs ? "Obras:" : "Jobsites:");
        siteLines.forEach(l => lines.push(l));
        const totalParts = [];
        if (total14 > 0) totalParts.push(`${total14}x 14-yd`);
        if (total20 > 0) totalParts.push(`${total20}x 20-yd`);
        lines.push(`${isEs ? "Total" : "Total bins"}: ${totalParts.length ? totalParts.join(", ") : "0"}`);
        lines.push(`${isEs ? "Escombro" : "Debris"}: ${debris}`);
        lines.push(`${isEs ? "Entrega" : "Delivery"}: ${date}`);
        if (swap) lines.push(`${isEs ? "Cambios" : "Swap-out"}: ${swap}`);
        if (placement) lines.push(`${isEs ? "Colocación" : "Placement"}: ${placement}`);
        lines.push(`${isEs ? "Facturación" : "Billing"}: ${billingLabel}`);
        if (name) lines.push(`${isEs ? "Contacto" : "Contact"}: ${name}`);
        if (phone) lines.push(`${isEs ? "Teléfono" : "Phone"}: ${phone}`);
        if (notes) lines.push(`${isEs ? "Notas" : "Notes"}: ${notes}`);
    }

    const summaryText = lines.join("\n");
    const summaryEl = _qS("#summary");
    if (summaryEl) summaryEl.textContent = summaryText;
    updateSmsQrFromMessage(`Big Bros Commercial Request\n${summaryText}`);
    return summaryText;
}

function buildSummary() {
    if (isCommercialIntake) {
        return buildCommercialSummary();
    }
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
        if (isCommercialIntake) {
            setCommercialMode("quote");
            const firstRow = _qS("#jobsitesContainer .jobsite-row");
            if (firstRow) {
                const valEl = _qS(`.stepper-val[data-bin="${val}"]`, firstRow);
                if (valEl && (parseInt(valEl.textContent, 10) || 0) < 1) {
                    valEl.textContent = "1";
                }
            }
            buildSummary();
            return;
        }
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
    if (isCommercialIntake) {
        setCommercialMode("quote");
        const firstRow = _qS("#jobsitesContainer .jobsite-row");
        if (firstRow) {
            const valEl = _qS(`.stepper-val[data-bin="${val}"]`, firstRow);
            if (valEl && (parseInt(valEl.textContent, 10) || 0) < 1) {
                valEl.textContent = "1";
            }
        }
        buildSummary();
        return;
    }
    showStep(2);
    const sizeEl = _qS("#size");
    if (sizeEl) sizeEl.value = val;
    showStep(3);
});

// Commercial intake helpers & persistence (contractors.html)
function showCommercialError(msg, focusEl) {
    const errEl = _qS("#commercialFormError");
    if (errEl) {
        errEl.textContent = msg;
        errEl.classList.remove("hidden");
    }
    if (focusEl) {
        focusEl.classList.add("input-error");
        setTimeout(() => focusEl.classList.remove("input-error"), 1200);
        focusEl.focus?.();
    }
}

function clearCommercialError() {
    const errEl = _qS("#commercialFormError");
    if (errEl) {
        errEl.textContent = "";
        errEl.classList.add("hidden");
    }
}

function setCommercialMode(mode) {
    if (!isCommercialIntake) return;
    commercialMode = mode === "account" ? "account" : "quote";
    const tabQuote = _qS("#tabQuote");
    const tabAccount = _qS("#tabAccount");
    const quoteFields = _qS("#quoteModeFields");
    const accountFields = _qS("#accountModeFields");
    const submitBtn = _qS("#commercialSubmitBtn");

    if (tabQuote && tabAccount) {
        const isQuote = commercialMode === "quote";
        tabQuote.classList.toggle("is-selected", isQuote);
        tabQuote.setAttribute("aria-selected", isQuote ? "true" : "false");
        tabAccount.classList.toggle("is-selected", !isQuote);
        tabAccount.setAttribute("aria-selected", !isQuote ? "true" : "false");
    }
    quoteFields?.classList.toggle("hidden", commercialMode !== "quote");
    accountFields?.classList.toggle("hidden", commercialMode !== "account");

    if (submitBtn) {
        const key = commercialMode === "account" ? "contractors.intake.submitAccount" : "contractors.intake.submitQuote";
        submitBtn.setAttribute("data-i18n", key);
        const translated = (typeof i18n !== "undefined" && i18n[lang]?.[key]) || submitBtn.textContent;
        submitBtn.textContent = translated;
    }
    clearCommercialError();
    buildSummary();
}

function updateRemoveButtons() {
    const rows = _qSA("#jobsitesContainer .jobsite-row");
    rows.forEach(row => {
        const btn = _qS(".remove-jobsite-btn", row);
        if (btn) btn.classList.toggle("hidden", rows.length <= 1);
    });
}

function bindJobsiteRow(row) {
    const zipInput = _qS(".jobsite-zip", row);
    zipInput?.addEventListener("input", () => {
        clearCommercialError();
        buildSummary();
    });
    _qSA(".stepper-btn", row).forEach(btn => {
        btn.addEventListener("click", () => {
            const bin = btn.getAttribute("data-bin");
            const delta = parseInt(btn.getAttribute("data-delta") || "0", 10);
            const valEl = _qS(`.stepper-val[data-bin="${bin}"]`, row);
            if (!valEl) return;
            const next = Math.max(0, (parseInt(valEl.textContent, 10) || 0) + delta);
            valEl.textContent = String(next);
            clearCommercialError();
            buildSummary();
        });
    });
    _qS(".remove-jobsite-btn", row)?.addEventListener("click", () => {
        row.remove();
        updateRemoveButtons();
        buildSummary();
    });
}

function addJobsiteRow(initialZip = "", count14 = 0, count20 = 1) {
    const container = _qS("#jobsitesContainer");
    if (!container) return;
    const row = document.createElement("div");
    row.className = "jobsite-row rounded-xl border border-hairline bg-card p-3 flex flex-wrap items-center justify-between gap-3";
    row.innerHTML = `
        <div class="flex items-center gap-2">
            <span class="text-xs font-semibold text-stone" data-i18n="contractors.intake.zip">ZIP</span>
            <input type="text" inputmode="numeric" maxlength="5" placeholder="93720" class="jobsite-zip" aria-label="Jobsite ZIP code" />
        </div>
        <div class="flex flex-wrap items-center gap-4">
            <div class="flex items-center gap-2">
                <span class="text-sm text-ink"><span data-i18n="contractors.intake.bin14">14 Yard</span> <span class="price text-xs text-stone">($399)</span></span>
                <div class="stepper">
                    <button type="button" class="stepper-btn" data-bin="14" data-delta="-1" aria-label="Decrease 14 yard count">-</button>
                    <span class="stepper-val" data-bin="14">${count14}</span>
                    <button type="button" class="stepper-btn" data-bin="14" data-delta="1" aria-label="Increase 14 yard count">+</button>
                </div>
            </div>
            <div class="flex items-center gap-2">
                <span class="text-sm text-ink"><span data-i18n="contractors.intake.bin20">20 Yard</span> <span class="price text-xs text-stone">($499)</span></span>
                <div class="stepper">
                    <button type="button" class="stepper-btn" data-bin="20" data-delta="-1" aria-label="Decrease 20 yard count">-</button>
                    <span class="stepper-val" data-bin="20">${count20}</span>
                    <button type="button" class="stepper-btn" data-bin="20" data-delta="1" aria-label="Increase 20 yard count">+</button>
                </div>
            </div>
            <button type="button" class="remove-jobsite-btn text-xs font-semibold text-stone hover:text-orange-deep px-2 py-1" data-i18n="contractors.intake.removeSite">Remove</button>
        </div>
    `;
    const zipEl = _qS(".jobsite-zip", row);
    if (zipEl && initialZip) zipEl.value = initialZip;
    container.appendChild(row);
    bindJobsiteRow(row);
    updateRemoveButtons();
    if (typeof applyLang === "function") applyLang();
    buildSummary();
    zipEl?.focus();
}

function saveContractorLead() {
    if (!isCommercialIntake) return;
    try {
        const data = {
            company: _qS("#contractorCompany")?.value || "",
            trade: _qS("#contractorTrade")?.value || "",
            name: _qS("#name")?.value || "",
            phone: _qS("#phone")?.value || "",
            email: _qS("#contractorEmail")?.value || "",
            billingPref: _qS("#billingPref")?.value || "Consolidated monthly invoice",
            monthlyVolume: _qS("#monthlyVolume")?.value || "3-5",
            savedAt: Date.now()
        };
        localStorage.setItem("bigBrosContractorLead", JSON.stringify(data));
    } catch (e) { console.warn("Contractor persistence failed", e); }
}

function loadContractorLead() {
    if (!isCommercialIntake) return;
    try {
        const saved = localStorage.getItem("bigBrosContractorLead");
        if (!saved) return;
        const data = JSON.parse(saved);
        const EXPIRY_MS = 7 * 24 * 60 * 60 * 1000;
        if (Date.now() - (data.savedAt || 0) > EXPIRY_MS) {
            localStorage.removeItem("bigBrosContractorLead");
            return;
        }
        const set = (sel, val) => { const el = _qS(sel); if (el && val) el.value = val; };
        set("#contractorCompany", data.company);
        set("#contractorTrade", data.trade);
        set("#name", data.name);
        set("#phone", data.phone);
        set("#contractorEmail", data.email);
        if (data.billingPref) {
            set("#billingPref", data.billingPref);
            _qSA(".billing-btn").forEach(b => {
                b.classList.toggle("is-selected", b.getAttribute("data-billing") === data.billingPref);
            });
        }
        if (data.monthlyVolume) {
            set("#monthlyVolume", data.monthlyVolume);
            _qSA(".volumeBtn").forEach(b => {
                b.classList.toggle("is-selected", b.getAttribute("data-volume") === data.monthlyVolume);
            });
        }
    } catch (e) { console.warn("Contractor load failed", e); }
}

function setupCommercialIntake() {
    if (!isCommercialIntake) return;

    // Mode tabs
    _qSA("[data-intake-mode]").forEach(tab => {
        tab.addEventListener("click", () => {
            setCommercialMode(tab.getAttribute("data-intake-mode"));
        });
    });

    // External CTAs that jump directly to the Contractor account tab
    _qSA("[data-open-account-tab]").forEach(cta => {
        cta.addEventListener("click", (e) => {
            e.preventDefault();
            setCommercialMode("account");
            document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
            setTimeout(() => _qS("#contractorCompany")?.focus(), 450);
        });
    });

    // Bind initial jobsite row(s) and add-row button
    _qSA("#jobsitesContainer .jobsite-row").forEach(bindJobsiteRow);
    updateRemoveButtons();
    _qS("#addJobsiteBtn")?.addEventListener("click", () => addJobsiteRow("", 0, 1));

    // Debris buttons
    _qSA(".commercialDebrisBtn").forEach(btn => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-value") || "";
            const hidden = _qS("#debris");
            if (hidden) hidden.value = val;
            _qSA(".commercialDebrisBtn").forEach(b => b.classList.remove("is-selected"));
            btn.classList.add("is-selected");
            clearCommercialError();
            buildSummary();
        });
    });

    // Monthly volume buttons
    _qSA(".volumeBtn").forEach(btn => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-volume") || "3-5";
            const hidden = _qS("#monthlyVolume");
            if (hidden) hidden.value = val;
            _qSA(".volumeBtn").forEach(b => b.classList.remove("is-selected"));
            btn.classList.add("is-selected");
            saveContractorLead();
            buildSummary();
        });
    });

    // Billing preference toggle
    _qSA(".billing-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-billing") || "Consolidated monthly invoice";
            const hidden = _qS("#billingPref");
            if (hidden) hidden.value = val;
            _qSA(".billing-btn").forEach(b => b.classList.remove("is-selected"));
            btn.classList.add("is-selected");
            saveContractorLead();
            buildSummary();
        });
    });

    // Keep live summary & persistence synced on all inputs
    ["contractorCompany", "contractorTrade", "date", "swapCadence", "placement", "name", "phone", "contractorEmail", "notes"].forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        ["input", "change"].forEach(evt => {
            el.addEventListener(evt, () => {
                clearCommercialError();
                saveContractorLead();
                buildSummary();
            });
        });
    });

    loadContractorLead();
    setCommercialMode("quote");
}

// Lead persistence (save to localStorage)
function saveProgress() {
    if (isCommercialIntake) {
        saveContractorLead();
        return;
    }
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
    if (isCommercialIntake) return;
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
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isCommercialIntake) {
        clearCommercialError();
        const companyEl = _qS("#contractorCompany");
        if (!companyEl?.value?.trim()) {
            showCommercialError(
                lang === "es" ? "Ingresa el nombre de tu empresa." : "Please enter your company name.",
                companyEl
            );
            return;
        }
        if (commercialMode === "quote") {
            const sites = getCommercialJobsites();
            const totalBins = sites.reduce((acc, s) => acc + s.bin14 + s.bin20, 0);
            if (totalBins < 1) {
                showCommercialError(
                    lang === "es" ? "Agrega al menos 1 contenedor en una obra." : "Please select at least 1 dumpster across your jobsites.",
                    _qS("#jobsitesContainer .stepper-btn[data-delta='1']")
                );
                return;
            }
            const firstZipEl = _qS("#jobsitesContainer .jobsite-zip");
            if (firstZipEl && firstZipEl.value.trim() && !/^\d{5}$/.test(firstZipEl.value.trim())) {
                showCommercialError(
                    lang === "es" ? "Ingresa un código postal válido de 5 dígitos." : "Please enter a valid 5-digit ZIP code.",
                    firstZipEl
                );
                return;
            }
        } else {
            const nameEl = _qS("#name");
            const phoneEl = _qS("#phone");
            const emailEl = _qS("#contractorEmail");
            if (!nameEl?.value?.trim()) {
                showCommercialError(
                    lang === "es" ? "Ingresa el nombre del contacto principal." : "Please enter a primary contact name.",
                    nameEl
                );
                return;
            }
            if (!phoneEl?.value?.trim() && !emailEl?.value?.trim()) {
                showCommercialError(
                    lang === "es" ? "Ingresa un teléfono o correo laboral." : "Please enter a phone number or work email.",
                    phoneEl
                );
                return;
            }
        }

        saveContractorLead();
        const summary = buildSummary();
        const subject = commercialMode === "account"
            ? "Commercial Contractor Account Application"
            : "Multi-Bin Commercial Dumpster Quote Request";
        const msg = `Big Bros ${subject}\n${summary}`;
        updateSmsQrFromMessage(msg);

        if (isMobile) {
            window.location.href = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(msg)}`;
        } else {
            window.location.href = `mailto:${BUSINESS.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(msg)}`;
        }
        return;
    }

    if (!requireField('zip') || !requireField('size') || !requireField('debris')) {
        showStep(1);
        return;
    }
    const summary = buildSummary();
    const msg = `Big Bros Dumpster Quote Request\n${summary}`;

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
    if (isCommercialIntake || step === 4) buildSummary();
});

document.getElementById('langBtnMobile')?.addEventListener('click', () => {
    lang = (lang === 'en') ? 'es' : 'en';
    applyLang();
    validateZip();
    if (isCommercialIntake || step === 4) buildSummary();
});

// -----------------------------
// SMS Feature Logic
// -----------------------------
function setupSmsFeature() {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const smsLinks = _qSA("#textCtaHero, #fabSms, #textSticky, #textCta, #textSide, #textCta2, #modalText");
    const smsModal = _qS("#smsModal");
    const closeBtn = _qS("#closeSmsModal");
    const qrImage = _qS("#smsQrCode");

    const defaultBody = isCommercialIntake
        ? "Hi Big Bros, I'm a contractor and need a commercial dumpster quote or account."
        : "Hi Big Bros, I need a dumpster quote. ZIP: ";
    const smsHref = `sms:${BUSINESS.smsNumber}?&body=${encodeURIComponent(defaultBody)}`;

    // Set QR code (using api.qrserver.com)
    if (qrImage && !qrImage.dataset.customSms) {
        const qrContent = encodeURIComponent(`SMSTO:${BUSINESS.smsNumber}:${defaultBody}`);
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrContent}`;
        qrImage.classList.remove('hidden');
    }

    smsLinks.forEach(link => {
        if (!link) return;

        if (isMobile) {
            if (!link.getAttribute("href") || link.getAttribute("href") === "#") {
                link.href = smsHref;
            }
        } else {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                if (isCommercialIntake && link.id === "textSide") {
                    buildSummary();
                }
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
if (isCommercialIntake) {
    setupCommercialIntake();
} else {
    showStep(1);
    loadProgress();
}
setBusinessLinks();
setupSmsFeature();
setupCalendar();
setupScrollReveal();

