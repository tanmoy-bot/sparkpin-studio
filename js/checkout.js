/* ==========================================================
   checkout.js — three-step checkout: shipping → payment → review
   This is a DEMO: no payment is processed and card details are
   validated in the browser only, never stored or sent anywhere.
   ========================================================== */

const Checkout = (() => {
  const { money } = Store;

  const INDIAN_STATES = [
    "Assam", "Arunachal Pradesh", "Bihar", "Delhi", "Gujarat", "Karnataka", "Kerala",
    "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
    "Punjab", "Rajasthan", "Tamil Nadu", "Telangana", "Uttar Pradesh", "West Bengal",
  ];

  let step = 1;
  let data = freshData();

  function freshData() {
    return {
      name: "", email: "", phone: "", address: "", city: "", pin: "", state: "Assam",
      method: "upi", upi: "", cardName: "", cardNo: "", cardExp: "", cardCvv: "",
    };
  }

  /* ---------- validators ---------- */
  const rules = {
    name:    (v) => v.trim().length >= 2 || "Please enter your full name",
    email:   (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || "Enter a valid email address",
    phone:   (v) => /^[6-9]\d{9}$/.test(v.replace(/\s|-/g, "")) || "Enter a 10-digit Indian mobile number",
    address: (v) => v.trim().length >= 6 || "Enter your street address",
    city:    (v) => v.trim().length >= 2 || "Enter your city",
    pin:     (v) => /^\d{6}$/.test(v.trim()) || "PIN code must be 6 digits",
    upi:     (v) => /^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(v.trim()) || "Enter a valid UPI ID, like name@bank",
    cardName:(v) => v.trim().length >= 2 || "Enter the name on the card",
    cardNo:  (v) => luhn(v.replace(/\s/g, "")) || "Enter a valid card number",
    cardExp: (v) => validExpiry(v) || "Use a future date as MM/YY",
    cardCvv: (v) => /^\d{3,4}$/.test(v) || "3 or 4 digits",
  };

  function luhn(num) {
    if (!/^\d{13,19}$/.test(num)) return false;
    let sum = 0;
    let alt = false;
    for (let i = num.length - 1; i >= 0; i--) {
      let n = Number(num[i]);
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function validExpiry(v) {
    const m = /^(\d{2})\/(\d{2})$/.exec(v.trim());
    if (!m) return false;
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    if (month < 1 || month > 12) return false;
    const now = new Date();
    return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
  }

  /* validate a list of field names; mark UI; return true if all good */
  function validate(names) {
    let ok = true;
    names.forEach((n) => {
      const input = $("#co_" + n);
      if (!input) return;
      const res = rules[n](input.value);
      const wrap = input.closest(".field");
      const err = wrap.querySelector(".err");
      if (res === true) {
        wrap.classList.remove("invalid");
        err.textContent = "";
      } else {
        wrap.classList.add("invalid");
        err.textContent = res;
        ok = false;
      }
    });
    return ok;
  }

  function readFields() {
    $$("#coContent [data-field]").forEach((el) => {
      data[el.dataset.field] = el.type === "radio" ? data[el.dataset.field] : el.value;
    });
    const picked = $('#coContent input[name="method"]:checked');
    if (picked) data.method = picked.value;
  }

  /* ---------- field builder ---------- */
  function field(name, label, opts = {}) {
    const { type = "text", placeholder = "", maxlength = "", inputmode = "", autocomplete = "" } = opts;
    return `
      <div class="field">
        <label for="co_${name}">${label}</label>
        <input id="co_${name}" data-field="${name}" type="${type}" value="${esc(data[name])}"
          placeholder="${placeholder}" ${maxlength ? `maxlength="${maxlength}"` : ""}
          ${inputmode ? `inputmode="${inputmode}"` : ""} ${autocomplete ? `autocomplete="${autocomplete}"` : ""}>
        <span class="err" role="alert"></span>
      </div>`;
  }

  /* ---------- shell ---------- */
  function stepper() {
    const labels = ["Shipping", "Payment", "Review"];
    return `<div class="steps">${labels.map((l, i) => {
      const n = i + 1;
      const cls = n === step ? "active" : n < step ? "done" : "";
      return `<div class="step-dot ${cls}"><i>${n < step ? "✓" : n}</i>${l}</div>${n < 3 ? '<div class="step-line"></div>' : ""}`;
    }).join("")}</div>`;
  }

  function sidebar() {
    const t = Store.totals();
    return `
      <aside class="co-side">
        <h3 style="margin-bottom:14px">Order summary</h3>
        ${t.lines.map((l) => `
          <div class="side-item">
            <div class="s-thumb" style="${UI.tileStyle(l.product)}">${l.product.emoji}</div>
            <span>${esc(l.product.name)}</span>
            <span class="s-qty">×${l.qty}</span>
          </div>`).join("")}
        <div style="margin-top:14px">
          <div class="sum-row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
          ${t.discount ? `<div class="sum-row"><span>Discount</span><span class="disc">−${money(t.discount)}</span></div>` : ""}
          <div class="sum-row"><span>GST</span><span>${money(t.tax)}</span></div>
          <div class="sum-row"><span>Shipping</span><span>${t.shipping ? money(t.shipping) : "Free"}</span></div>
          <div class="sum-row total"><span>Total</span><span>${money(t.total)}</span></div>
        </div>
        <p style="margin-top:14px;font-size:.78rem;color:var(--text-soft)">
          🔒 Demo store — no real payment is taken.
        </p>
      </aside>`;
  }

  /* ---------- step views ---------- */
  function viewShipping() {
    return `
      <h2 style="margin-bottom:16px">Where should we send it?</h2>
      ${field("name", "Full name", { autocomplete: "name", placeholder: "Tanmoy Das" })}
      <div class="row-2">
        ${field("email", "Email", { type: "email", autocomplete: "email", placeholder: "you@example.com" })}
        ${field("phone", "Mobile number", { type: "tel", inputmode: "numeric", maxlength: 10, placeholder: "9876543210" })}
      </div>
      ${field("address", "Street address", { autocomplete: "street-address", placeholder: "House no., street, area" })}
      <div class="row-2">
        ${field("city", "City", { autocomplete: "address-level2" })}
        ${field("pin", "PIN code", { inputmode: "numeric", maxlength: 6, placeholder: "782001" })}
      </div>
      <div class="field">
        <label for="co_state">State</label>
        <select id="co_state" data-field="state">
          ${INDIAN_STATES.map((s) => `<option ${s === data.state ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </div>
      <div class="co-actions">
        <button class="btn btn-ghost" data-co="cancel">Back to cart</button>
        <button class="btn btn-primary" data-co="next">Continue to payment →</button>
      </div>`;
  }

  function viewPayment() {
    const m = data.method;
    return `
      <h2 style="margin-bottom:16px">How would you like to pay?</h2>
      <div class="pay-options">
        <label class="pay-opt"><input type="radio" name="method" value="upi" ${m === "upi" ? "checked" : ""}>
          <span>📱 <b>UPI</b><br><small>Pay with any UPI app</small></span></label>
        <label class="pay-opt"><input type="radio" name="method" value="cod" ${m === "cod" ? "checked" : ""}>
          <span>💵 <b>Cash on delivery</b><br><small>Pay when it arrives</small></span></label>
      </div>
      <div id="payFields">${payFields(m)}</div>
      <div class="co-actions">
        <button class="btn btn-ghost" data-co="back">← Back</button>
        <button class="btn btn-primary" data-co="next">Review order →</button>
      </div>`;
  }

  function payFields(m) {
    if (m === "upi") {
      return field("upi", "UPI ID", { placeholder: "name@bank", autocomplete: "off" });
    }
    if (m === "card") {
      return `
        ${field("cardName", "Name on card", { autocomplete: "cc-name" })}
        ${field("cardNo", "Card number", { inputmode: "numeric", maxlength: 23, placeholder: "4242 4242 4242 4242", autocomplete: "cc-number" })}
        <div class="row-2">
          ${field("cardExp", "Expiry (MM/YY)", { maxlength: 5, placeholder: "08/29", autocomplete: "cc-exp" })}
          ${field("cardCvv", "CVV", { type: "password", inputmode: "numeric", maxlength: 4, autocomplete: "cc-csc" })}
        </div>`;
    }
    return `<p style="color:var(--text-soft);margin-bottom:16px">
      Keep the exact amount ready. Our delivery partner will collect it at your door.</p>`;
  }

  function viewReview() {
    const methodLabel = { upi: `UPI — ${esc(data.upi)}`, card: `Card ending ${esc(data.cardNo.replace(/\s/g, "").slice(-4))}`, cod: "Cash on delivery" }[data.method];
    return `
      <h2 style="margin-bottom:16px">Review and place order</h2>
      <div class="review-box"><b>Ship to</b>
        ${esc(data.name)}<br>${esc(data.address)}, ${esc(data.city)}, ${esc(data.state)} ${esc(data.pin)}<br>
        ${esc(data.email)} · ${esc(data.phone)}
      </div>
      <div class="review-box"><b>Payment</b>${methodLabel}</div>
      <label class="check" style="margin:10px 0 16px">
        <input type="checkbox" id="co_terms"> <span>I agree to the terms and the return policy</span>
      </label>
      <div class="co-actions">
        <button class="btn btn-ghost" data-co="back">← Back</button>
        <button class="btn btn-primary" data-co="place">Place order · ${money(Store.totals().total)}</button>
      </div>`;
  }

  function viewSuccess(order) {
    return `
      <div class="success" style="grid-column:1/-1">
        <div class="check-ring">✓</div>
        <h2>Thank you, ${esc(order.details.name.split(" ")[0])}!</h2>
        <p style="color:var(--text-soft)">Your order has been placed. A confirmation was sent to ${esc(order.details.email)}.</p>
        <div class="order-id">${order.id}</div>
        <p style="margin-bottom:6px">Total paid: <b>${money(order.totals.total)}</b></p>
        <p style="color:var(--text-soft);margin-bottom:22px">Estimated delivery: ${etaText()}</p>
        <button class="btn btn-primary" data-co="done">Continue shopping</button>
      </div>`;
  }

  function etaText() {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  }

  /* ---------- render ---------- */
  function render() {
    const view = step === 1 ? viewShipping() : step === 2 ? viewPayment() : viewReview();
    $("#coContent").innerHTML = `
      <div class="checkout">
        <div class="co-main">${stepper()}${view}</div>
        ${sidebar()}
      </div>`;
    bindFormatting();
    const first = $("#coContent input:not([type=radio]):not([type=checkbox]), #coContent select");
    if (first) first.focus({ preventScroll: true });
  }

  /* live formatting for card number and expiry, plus radio switching */
  function bindFormatting() {
    const no = $("#co_cardNo");
    if (no) {
      no.addEventListener("input", () => {
        const digits = no.value.replace(/\D/g, "").slice(0, 19);
        no.value = digits.replace(/(.{4})/g, "$1 ").trim();
      });
    }
    const exp = $("#co_cardExp");
    if (exp) {
      exp.addEventListener("input", () => {
        let v = exp.value.replace(/\D/g, "").slice(0, 4);
        if (v.length > 2) v = v.slice(0, 2) + "/" + v.slice(2);
        exp.value = v;
      });
    }
    $$('#coContent input[name="method"]').forEach((r) => {
      r.addEventListener("change", () => {
        readFields();
        data.method = r.value;
        $("#payFields").innerHTML = payFields(r.value);
        bindFormatting();
      });
    });
  }

  /* ---------- actions ---------- */
  function next() {
    readFields();
    if (step === 1) {
      if (!validate(["name", "email", "phone", "address", "city", "pin"])) return;
      step = 2;
    } else if (step === 2) {
      const need = data.method === "upi" ? ["upi"]
        : data.method === "card" ? ["cardName", "cardNo", "cardExp", "cardCvv"] : [];
      if (!validate(need)) return;
      step = 3;
    }
    render();
  }

  function back() {
    readFields();
    step = Math.max(1, step - 1);
    render();
  }

  function place() {
    if (!$("#co_terms").checked) {
      UI.toast("Please accept the terms to continue", "error", "⚠️");
      return;
    }
    const details = {
      name: data.name.trim(), email: data.email.trim(), phone: data.phone.trim(),
      address: `${data.address.trim()}, ${data.city.trim()}, ${data.state} ${data.pin.trim()}`,
      method: data.method,
    };
    const order = Store.placeOrder(details);   // card data is deliberately NOT stored
    $("#coContent").innerHTML = `<div class="checkout">${viewSuccess(order)}</div>`;
    UI.confetti();
    data = freshData();
  }

  function open() {
    if (!Store.cartCount()) {
      UI.toast("Your cart is empty", "error", "🛒");
      return;
    }
    step = 1;
    UI.closeDrawer();
    render();
    UI.openModal("checkoutModal");
  }

  function handleClick(action) {
    if (action === "next") next();
    else if (action === "back") back();
    else if (action === "place") place();
    else if (action === "cancel") { UI.closeModals(); UI.openDrawer("cartDrawer"); }
    else if (action === "done") UI.closeModals();
  }

  return { open, handleClick };
})();
