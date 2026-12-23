(function () {
  const cfg = window.CUANCEK_CONFIG || {};
  const STORAGE_PRO = "cuancek_pro_unlocked";
  const STORAGE_SAVED = "cuancek_saved_products";

  const PRESETS = {
    shopee: { name: "Shopee", admin: 8.0, service: 4.5, affiliate: 5.0 },
    tiktok: { name: "TikTok Shop", admin: 6.5, service: 4.0, affiliate: 8.0 },
    tokopedia: { name: "Tokopedia", admin: 6.0, service: 3.5, affiliate: 3.0 },
    wa: { name: "Jual WA / Offline", admin: 0.0, service: 0.0, affiliate: 0.0 }
  };

  let currentPlatform = "shopee";
  let isPro = localStorage.getItem(STORAGE_PRO) === "true";
  let invItems = [
    { name: "Hijab Pashmina Silk", qty: 2, price: 79000 },
    { name: "Inner Ciput Premium", qty: 1, price: 25000 }
  ];

  const $ = (id) => document.getElementById(id);
  const rp = (n) => "Rp " + Math.round(n || 0).toLocaleString("id-ID");

  // --- Tabs ---
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      $("tab-" + btn.dataset.tab).classList.add("active");
    });
  });

  // --- Pro State & Modal ---
  function refreshProUI() {
    const badge = $("planBadge");
    const openBtn = $("openProModalBtn");
    const compareTag = $("compareProTag");
    const invHint = $("invWatermarkHint");

    if (isPro) {
      badge.textContent = "PRO AKTIF";
      badge.classList.add("pro");
      openBtn.textContent = "⭐ Akun PRO";
      compareTag.textContent = "TERBUKA";
      invHint.textContent = "Tanpa Watermark (PRO)";
    } else {
      badge.textContent = "GRATIS";
      badge.classList.remove("pro");
      openBtn.textContent = "⚡ Upgrade Pro";
      compareTag.textContent = "PRO";
      invHint.textContent = "Watermark Gratis";
    }
    renderReverse();
    renderInvoiceCanvas();
  }

  function openProModal() {
    $("modalPriceText").textContent = cfg.proPriceText || "Rp 35.000";
    $("modalPricePeriod").textContent = cfg.proPricePeriod || "Sekali Bayar (Lifetime)";
    $("payLinkBtn").href = cfg.paymentUrl || "https://lynk.id/";
    const waNum = (cfg.whatsappNumber || "6281234567890").replace(/\D/g, "");
    const waText = encodeURIComponent("Halo kak, saya sudah transfer untuk CuanCek PRO (" + (cfg.proPriceText || "Rp 35.000") + "). Mohon kirim kode aktivasinya ya.");
    $("waConfirmBtn").href = `https://wa.me/${waNum}?text=${waText}`;
    $("proModal").hidden = false;
  }

  $("openProModalBtn").addEventListener("click", openProModal);
  $("closeProModalBtn").addEventListener("click", () => ($("proModal").hidden = true));
  $("proModal").addEventListener("click", (e) => {
    if (e.target === $("proModal")) $("proModal").hidden = true;
  });

  $("activateProBtn").addEventListener("click", () => {
    const code = $("proCodeInput").value.trim().toUpperCase();
    const validCodes = (cfg.validProCodes || ["CUANPRO2026"]).map((c) => c.toUpperCase());
    if (validCodes.includes(code)) {
      isPro = true;
      localStorage.setItem(STORAGE_PRO, "true");
      $("activateMsg").style.color = "#047857";
      $("activateMsg").textContent = "Berhasil! Semua fitur CuanCek PRO sudah aktif.";
      refreshProUI();
      setTimeout(() => ($("proModal").hidden = true), 900);
    } else {
      $("activateMsg").style.color = "#dc2626";
      $("activateMsg").textContent = "Kode tidak valid. Cek kembali atau hubungi WhatsApp admin.";
    }
  });

  // --- Tab 1: Profit Calculator ---
  document.querySelectorAll("#platformPills .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#platformPills .pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      currentPlatform = pill.dataset.platform;
      const preset = PRESETS[currentPlatform];
      $("adminPct").value = preset.admin;
      $("servicePct").value = preset.service;
      $("affiliatePct").value = preset.affiliate;
      calculateProfit();
    });
  });

  function getCalcData() {
    const hpp = Number($("hpp").value) || 0;
    const sellPrice = Number($("sellPrice").value) || 0;
    const adminPct = Number($("adminPct").value) || 0;
    const servicePct = Number($("servicePct").value) || 0;
    const affiliatePct = Number($("affiliatePct").value) || 0;
    const packingCost = Number($("packingCost").value) || 0;
    const promoDisc = Number($("promoDisc").value) || 0;
    const dailyGoal = Number($("dailyGoal").value) || 100000;

    const effectivePrice = Math.max(0, sellPrice - promoDisc);
    const adminFee = effectivePrice * (adminPct / 100);
    const serviceFee = effectivePrice * (servicePct / 100);
    const affiliateFee = effectivePrice * (affiliatePct / 100);
    const totalPlatformFee = adminFee + serviceFee + affiliateFee;
    const netProfit = effectivePrice - hpp - packingCost - totalPlatformFee;
    const netMargin = effectivePrice > 0 ? (netProfit / effectivePrice) * 100 : 0;

    return {
      name: $("prodName").value.trim() || "Produk Tanpa Nama",
      platform: PRESETS[currentPlatform].name,
      hpp, sellPrice, effectivePrice, promoDisc,
      adminFee, serviceFee, affiliateFee, totalPlatformFee,
      packingCost, netProfit, netMargin, dailyGoal
    };
  }

  function calculateProfit() {
    const d = getCalcData();
    const hero = document.querySelector("#tab-calc .profit-hero");
    const status = $("marginStatus");

    $("netProfitVal").textContent = rp(d.netProfit);
    $("netMarginPct").textContent = d.netMargin.toFixed(1) + "%";

    hero.classList.remove("loss", "thin");
    status.classList.remove("loss", "thin");

    if (d.netProfit <= 0) {
      hero.classList.add("loss");
      status.classList.add("loss");
      status.textContent = "BONCOS / RUGI";
    } else if (d.netMargin < 10) {
      hero.classList.add("thin");
      status.classList.add("thin");
      status.textContent = "MARGIN TIPIS";
    } else if (d.netMargin < 25) {
      status.textContent = "SEHAT";
    } else {
      status.textContent = "CUAN TEBAL";
    }

    if (d.netProfit > 0) {
      const pcsNeeded = Math.ceil(d.dailyGoal / d.netProfit);
      $("targetText").innerHTML = `Untuk capai target <strong>${rp(d.dailyGoal)}/hari</strong>, kamu perlu jual <strong>${pcsNeeded} pcs/hari</strong> (${pcsNeeded * 30} pcs/bulan).`;
    } else {
      $("targetText").innerHTML = `Produk ini sedang <strong>rugi ${rp(Math.abs(d.netProfit))}/pcs</strong>. Naikkan harga jual atau kurangi potongan promo.`;
    }

    const segments = [
      { label: "Modal (HPP)", val: d.hpp, color: "#64748b" },
      { label: "Admin + Layanan", val: d.adminFee + d.serviceFee, color: "#f59e0b" },
      { label: "Affiliate / Iklan", val: d.affiliateFee, color: "#8b5cf6" },
      { label: "Packing & Ops", val: d.packingCost, color: "#3b82f6" },
      { label: "Laba Bersih", val: Math.max(0, d.netProfit), color: "#059669" }
    ];

    const totalBase = segments.reduce((s, x) => s + x.val, 0) || 1;
    $("breakdownBar").innerHTML = segments
      .map((s) => `<div class="bar-seg" style="width:${(s.val / totalBase) * 100}%;background:${s.color}"></div>`)
      .join("");

    $("breakdownList").innerHTML = segments
      .map((s) => `<li><span><i class="dot" style="background:${s.color}"></i>${s.label}</span><strong>${rp(s.val)}</strong></li>`)
      .join("");
  }

  ["prodName", "hpp", "sellPrice", "adminPct", "servicePct", "affiliatePct", "packingCost", "promoDisc", "dailyGoal"]
    .forEach((id) => $(id).addEventListener("input", calculateProfit));

  $("resetCalcBtn").addEventListener("click", () => {
    $("prodName").value = "";
    $("hpp").value = 45000;
    $("sellPrice").value = 79000;
    $("packingCost").value = 2500;
    $("promoDisc").value = 0;
    $("dailyGoal").value = 100000;
    calculateProfit();
  });

  // --- Tab 2: Reverse Pricing ---
  function renderReverse() {
    const hpp = Number($("revHpp").value) || 0;
    const packing = Number($("revPacking").value) || 0;
    const targetProfit = Number($("revProfit").value) || 0;
    const feePct = Math.min(89, Number($("revFeePct").value) || 0);

    const divisor = 1 - feePct / 100;
    const minPrice = divisor > 0 ? (hpp + packing + targetProfit) / divisor : 0;

    $("revPriceVal").textContent = rp(minPrice);
    $("revCoret10").textContent = rp(minPrice / 0.9);
    $("revCoret20").textContent = rp(minPrice / 0.8);
    $("revCoret30").textContent = rp(minPrice / 0.7);

    const wrap = $("compareTableWrap");
    if (!isPro) {
      wrap.innerHTML = `
        <div class="locked-overlay">
          🔒 Bandingkan harga jual ideal di Shopee, TikTok Shop, Tokopedia, dan WA sekaligus.<br/><br/>
          <button type="button" class="btn-small" id="unlockCompareBtn">Buka dengan CuanCek PRO</button>
        </div>`;
      const btn = $("unlockCompareBtn");
      if (btn) btn.addEventListener("click", openProModal);
      return;
    }

    const rows = Object.values(PRESETS).map((p) => {
      const totalFee = p.admin + p.service + p.affiliate;
      const price = (hpp + packing + targetProfit) / (1 - totalFee / 100);
      return `<tr><td><strong>${p.name}</strong></td><td>${totalFee.toFixed(1)}%</td><td><strong>${rp(price)}</strong></td></tr>`;
    }).join("");

    wrap.innerHTML = `
      <table class="compare-table">
        <thead><tr><th>Platform</th><th>Est. Potongan</th><th>Harga Jual Ideal</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
  }

  ["revHpp", "revPacking", "revProfit", "revFeePct"].forEach((id) => $(id).addEventListener("input", renderReverse));

  // --- Tab 3: Invoice WA Generator ---
  function renderInvItemsEditor() {
    const list = $("invItemsList");
    list.innerHTML = invItems.map((item, idx) => `
      <div class="inv-item-row">
        <input type="text" value="${item.name}" data-idx="${idx}" data-field="name" placeholder="Nama barang" />
        <input type="number" value="${item.qty}" min="1" data-idx="${idx}" data-field="qty" />
        <input type="number" value="${item.price}" min="0" step="1000" data-idx="${idx}" data-field="price" />
        <button type="button" class="btn-remove" data-remove="${idx}" aria-label="Hapus item">✕</button>
      </div>
    `).join("");

    list.querySelectorAll("input").forEach((inp) => {
      inp.addEventListener("input", (e) => {
        const idx = Number(e.target.dataset.idx);
        const field = e.target.dataset.field;
        invItems[idx][field] = field === "name" ? e.target.value : Number(e.target.value) || 0;
        renderInvoiceCanvas();
      });
    });

    list.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (invItems.length <= 1) return;
        invItems.splice(Number(e.target.dataset.remove), 1);
        renderInvItemsEditor();
        renderInvoiceCanvas();
      });
    });
  }

  $("addInvItemBtn").addEventListener("click", () => {
    invItems.push({ name: "Produk Baru", qty: 1, price: 50000 });
    renderInvItemsEditor();
    renderInvoiceCanvas();
  });

  function getInvoiceTotals() {
    const subtotal = invItems.reduce((sum, it) => sum + it.qty * it.price, 0);
    const shipping = Number($("invShipping").value) || 0;
    const discount = Number($("invDiscount").value) || 0;
    const grandTotal = Math.max(0, subtotal + shipping - discount);
    return { subtotal, shipping, discount, grandTotal };
  }

  function renderInvoiceCanvas() {
    const canvas = $("invoiceCanvas");
    const ctx = canvas.getContext("2d");
    const store = $("invStore").value || "Nama Toko";
    const phone = $("invPhone").value || "-";
    const buyer = $("invBuyer").value || "Pelanggan";
    const status = $("invStatus").value;
    const totals = getInvoiceTotals();
    const today = new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header band
    ctx.fillStyle = "#059669";
    ctx.fillRect(0, 0, canvas.width, 130);

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 30px sans-serif";
    ctx.fillText(store, 40, 58);
    ctx.font = "500 18px sans-serif";
    ctx.fillText("WA: " + phone, 40, 92);

    ctx.textAlign = "right";
    ctx.font = "800 22px sans-serif";
    ctx.fillText("NOTA PESANAN", canvas.width - 40, 58);
    ctx.font = "500 16px sans-serif";
    ctx.fillText(today, canvas.width - 40, 92);
    ctx.textAlign = "left";

    // Buyer & status
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 18px sans-serif";
    ctx.fillText("Kepada: " + buyer, 40, 178);

    ctx.fillStyle = status === "LUNAS" ? "#059669" : "#d97706";
    ctx.font = "800 18px sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("STATUS: " + status, canvas.width - 40, 178);
    ctx.textAlign = "left";

    // Divider
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 205);
    ctx.lineTo(canvas.width - 40, 205);
    ctx.stroke();

    // Table headers
    ctx.fillStyle = "#64748b";
    ctx.font = "700 15px sans-serif";
    ctx.fillText("ITEM", 40, 238);
    ctx.textAlign = "right";
    ctx.fillText("QTY", 470, 238);
    ctx.fillText("SUBTOTAL", canvas.width - 40, 238);
    ctx.textAlign = "left";

    let y = 280;
    invItems.slice(0, 8).forEach((item) => {
      ctx.fillStyle = "#0f172a";
      ctx.font = "600 18px sans-serif";
      ctx.fillText(item.name.slice(0, 32), 40, y);
      ctx.textAlign = "right";
      ctx.fillText(String(item.qty), 470, y);
      ctx.fillText(rp(item.qty * item.price), canvas.width - 40, y);
      ctx.textAlign = "left";
      y += 44;
    });

    y = Math.max(y + 20, 560);
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(canvas.width - 40, y);
    ctx.stroke();

    y += 40;
    ctx.font = "500 18px sans-serif";
    ctx.fillStyle = "#475569";
    ctx.fillText("Subtotal Barang", 40, y);
    ctx.textAlign = "right";
    ctx.fillText(rp(totals.subtotal), canvas.width - 40, y);

    y += 34;
    ctx.textAlign = "left";
    ctx.fillText("Ongkos Kirim", 40, y);
    ctx.textAlign = "right";
    ctx.fillText(rp(totals.shipping), canvas.width - 40, y);

    if (totals.discount > 0) {
      y += 34;
      ctx.textAlign = "left";
      ctx.fillText("Diskon", 40, y);
      ctx.textAlign = "right";
      ctx.fillText("- " + rp(totals.discount), canvas.width - 40, y);
    }

    y += 48;
    ctx.fillStyle = "#ecfdf5";
    ctx.fillRect(40, y - 34, canvas.width - 80, 56);
    ctx.fillStyle = "#047857";
    ctx.font = "800 22px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("TOTAL BAYAR", 56, y);
    ctx.textAlign = "right";
    ctx.fillText(rp(totals.grandTotal), canvas.width - 56, y);

    ctx.textAlign = "center";
    ctx.fillStyle = "#64748b";
    ctx.font = "500 15px sans-serif";
    ctx.fillText("Terima kasih sudah berbelanja!", canvas.width / 2, canvas.height - 56);

    if (!isPro) {
      ctx.fillStyle = "#94a3b8";
      ctx.font = "600 13px sans-serif";
      ctx.fillText("Dibuat gratis dengan CuanCek • Upgrade PRO untuk hapus watermark", canvas.width / 2, canvas.height - 26);
    }
    ctx.textAlign = "left";
  }

  ["invStore", "invPhone", "invBuyer", "invStatus", "invShipping", "invDiscount"]
    .forEach((id) => $(id).addEventListener("input", renderInvoiceCanvas));

  $("downloadInvBtn").addEventListener("click", () => {
    const link = document.createElement("a");
    link.download = "nota-" + ($("invBuyer").value || "pesanan").toLowerCase().replace(/\s+/g, "-") + ".png";
    link.href = $("invoiceCanvas").toDataURL("image/png");
    link.click();
  });

  $("copyWaTextBtn").addEventListener("click", async () => {
    const totals = getInvoiceTotals();
    const lines = invItems.map((it) => `• ${it.name} (${it.qty}x) = ${rp(it.qty * it.price)}`).join("\n");
    const text =
      `*NOTA PESANAN - ${$("invStore").value}*\n` +
      `Kepada: ${$("invBuyer").value}\n` +
      `Status: *${$("invStatus").value}*\n\n` +
      `${lines}\n\n` +
      `Subtotal: ${rp(totals.subtotal)}\n` +
      `Ongkir: ${rp(totals.shipping)}\n` +
      (totals.discount > 0 ? `Diskon: -${rp(totals.discount)}\n` : "") +
      `*TOTAL: ${rp(totals.grandTotal)}*\n\nTerima kasih!`;

    try {
      await navigator.clipboard.writeText(text);
      $("copyFeedback").textContent = "✅ Teks nota berhasil disalin! Tinggal paste ke WhatsApp.";
    } catch {
      $("copyFeedback").textContent = "Gagal menyalin otomatis. Coba download gambar PNG.";
    }
    setTimeout(() => ($("copyFeedback").textContent = ""), 3500);
  });

  // --- Tab 4: Saved Products ---
  function getSaved() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_SAVED) || "[]");
    } catch {
      return [];
    }
  }

  function renderSaved() {
    const items = getSaved();
    $("savedCount").textContent = items.length;
    const list = $("savedList");

    if (items.length === 0) {
      list.innerHTML = `<p class="hint">Belum ada produk tersimpan. Klik "💾 Simpan Produk" di tab Hitung Profit.</p>`;
      return;
    }

    list.innerHTML = items.map((item, idx) => `
      <div class="saved-item">
        <div>
          <strong>${item.name}</strong> <span class="hint">(${item.platform})</span>
          <div class="saved-meta">Modal: ${rp(item.hpp)} • Jual: ${rp(item.sellPrice)} • Laba: <strong>${rp(item.netProfit)}</strong> (${item.netMargin.toFixed(1)}%)</div>
        </div>
        <button type="button" class="btn-remove" data-del-saved="${idx}" aria-label="Hapus">✕</button>
      </div>
    `).join("");

    list.querySelectorAll("[data-del-saved]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const arr = getSaved();
        arr.splice(Number(e.target.dataset.delSaved), 1);
        localStorage.setItem(STORAGE_SAVED, JSON.stringify(arr));
        renderSaved();
      });
    });
  }

  $("saveProdBtn").addEventListener("click", () => {
    const arr = getSaved();
    if (!isPro && arr.length >= 3) {
      openProModal();
      return;
    }
    const d = getCalcData();
    arr.unshift({
      name: d.name,
      platform: d.platform,
      hpp: d.hpp,
      sellPrice: d.sellPrice,
      netProfit: d.netProfit,
      netMargin: d.netMargin
    });
    localStorage.setItem(STORAGE_SAVED, JSON.stringify(arr));
    renderSaved();
    alert("Produk tersimpan di tab Produk!");
  });

  $("exportCsvBtn").addEventListener("click", () => {
    if (!isPro) {
      openProModal();
      return;
    }
    const arr = getSaved();
    if (!arr.length) return alert("Belum ada produk untuk diexport.");
    const header = "Nama Produk,Platform,Modal,Harga Jual,Laba Bersih,Margin %\n";
    const rows = arr.map((r) => `"${r.name}","${r.platform}",${r.hpp},${r.sellPrice},${Math.round(r.netProfit)},${r.netMargin.toFixed(1)}`).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "cuancek-produk.csv";
    link.click();
  });

  // Init
  calculateProfit();
  renderInvItemsEditor();
  renderSaved();
  refreshProUI();
})();
