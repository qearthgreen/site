(function () {
  "use strict";

  var PRODUCT = "Compostable Garbage Bags";
  var PACKS = [
    { id: "single", label: "Single pack", note: "1 pack", packs: 1, price: 299 },
    { id: "family", label: "Family pack", note: "3 packs, save ₹48", packs: 3, price: 849 },
    { id: "bulk", label: "Bulk pack", note: "6 packs, save ₹145", packs: 6, price: 1649 }
  ];
  var STORE_KEY = "ecobin-enquiry";

  var state = { pack: "single", qty: 1, items: [] };

  function $(id) { return document.getElementById(id); }
  function rupees(n) { return "₹" + n.toLocaleString("en-IN"); }

  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.items)) state.items = data.items;
      }
    } catch (e) { /* storage unavailable: keep in memory */ }
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ items: state.items })); } catch (e) {}
  }

  function currentPack() {
    for (var i = 0; i < PACKS.length; i++) if (PACKS[i].id === state.pack) return PACKS[i];
    return PACKS[0];
  }

  // Pack options
  function renderOptions() {
    var wrap = $("options");
    wrap.innerHTML = "";
    PACKS.forEach(function (p) {
      var div = document.createElement("div");
      div.className = "option";
      div.innerHTML =
        '<input type="radio" name="pack" id="pack-' + p.id + '" value="' + p.id + '"' + (p.id === state.pack ? " checked" : "") + ">" +
        '<label for="pack-' + p.id + '"><span>' + p.label + "<small>" + p.note + "</small></span>" +
        '<span class="price">' + rupees(p.price) + "</span></label>";
      wrap.appendChild(div);
    });
  }

  function updateTotal() {
    $("qty").textContent = String(state.qty);
    $("total").textContent = rupees(currentPack().price * state.qty);
    $("dec").disabled = state.qty <= 1;
    $("inc").disabled = state.qty >= 20;
  }

  // Enquiry list
  function enquiryTotal() {
    return state.items.reduce(function (sum, it) { return sum + it.price * it.qty; }, 0);
  }

  function renderEnquiry() {
    var list = $("enqList");
    list.innerHTML = "";
    state.items.forEach(function (it, idx) {
      var li = document.createElement("li");
      var name = document.createElement("span");
      name.textContent = it.qty + " × " + it.label + " (" + rupees(it.price * it.qty) + ")";
      var rm = document.createElement("button");
      rm.type = "button";
      rm.textContent = "Remove";
      rm.setAttribute("aria-label", "Remove " + it.label);
      rm.addEventListener("click", function () {
        state.items.splice(idx, 1);
        save();
        renderEnquiry();
      });
      li.appendChild(name);
      li.appendChild(rm);
      list.appendChild(li);
    });
    var has = state.items.length > 0;
    $("enqEmpty").hidden = has;
    $("enqTotal").textContent = rupees(enquiryTotal());
    $("copyBtn").disabled = !has;
    $("clearBtn").disabled = !has;
  }

  function enquiryText() {
    var lines = ["Enquiry for " + PRODUCT + ":"];
    state.items.forEach(function (it) {
      lines.push("- " + it.qty + " × " + it.label + " = " + rupees(it.price * it.qty));
    });
    lines.push("Estimated total: " + rupees(enquiryTotal()));
    return lines.join("\n");
  }

  // Events: pack and quantity
  $("options").addEventListener("change", function (e) {
    if (e.target && e.target.name === "pack") {
      state.pack = e.target.value;
      updateTotal();
    }
  });
  $("inc").addEventListener("click", function () { if (state.qty < 20) { state.qty++; updateTotal(); } });
  $("dec").addEventListener("click", function () { if (state.qty > 1) { state.qty--; updateTotal(); } });

  // Add to enquiry
  $("orderForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var p = currentPack();
    var existing = null;
    for (var i = 0; i < state.items.length; i++) {
      if (state.items[i].id === p.id) { existing = state.items[i]; break; }
    }
    if (existing) {
      existing.qty += state.qty;
    } else {
      state.items.push({ id: p.id, label: p.label, price: p.price, qty: state.qty });
    }
    save();
    renderEnquiry();
    $("addStatus").textContent = "Added " + state.qty + " × " + p.label + ". See your enquiry below.";
  });

  // Copy enquiry
  $("copyBtn").addEventListener("click", function () {
    var text = enquiryText();
    var status = $("copyStatus");
    function done(ok) {
      status.textContent = ok ? "Enquiry copied. Paste it into your message." : "Copy was blocked. Select the text above and copy it manually.";
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    } else {
      done(false);
    }
  });

  $("clearBtn").addEventListener("click", function () {
    state.items = [];
    save();
    renderEnquiry();
    $("copyStatus").textContent = "";
  });

  // Contact form validation
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function setError(input, errId, msg) {
    $(errId).textContent = msg;
    input.setAttribute("aria-invalid", msg ? "true" : "false");
  }
  function validate() {
    var name = $("name"), email = $("email"), msg = $("message");
    var ok = true, first = null;
    if (!name.value.trim()) { setError(name, "nameErr", "Please enter your name."); ok = false; first = first || name; }
    else setError(name, "nameErr", "");
    if (!EMAIL_RE.test(email.value.trim())) { setError(email, "emailErr", "Enter an email like name@example.com."); ok = false; first = first || email; }
    else setError(email, "emailErr", "");
    if (msg.value.trim().length < 10) { setError(msg, "msgErr", "Write at least 10 characters so we know what you need."); ok = false; first = first || msg; }
    else setError(msg, "msgErr", "");
    if (first) first.focus();
    return ok;
  }
  ["name", "email", "message"].forEach(function (id) {
    $(id).addEventListener("input", function () {
      if ($(id).getAttribute("aria-invalid") === "true") validate();
    });
  });

  $("contactForm").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;
    var name = $("name").value.trim();
    var email = $("email").value.trim();
    $("successName").textContent = name;
    $("successEmail").textContent = email;
    $("successBox").hidden = false;
    $("successBox").focus();
    $("contactForm").reset();
    ["name", "email", "message"].forEach(function (id) { $(id).removeAttribute("aria-invalid"); });
    state.items = [];
    save();
    renderEnquiry();
    $("successBox").scrollIntoView({ block: "nearest" });
  });

  // Mobile menu
  $("menuBtn").addEventListener("click", function () {
    var nav = $("siteNav");
    var open = nav.classList.toggle("open");
    this.setAttribute("aria-expanded", String(open));
  });
  document.querySelectorAll("#siteNav a").forEach(function (a) {
    a.addEventListener("click", function () {
      $("siteNav").classList.remove("open");
      $("menuBtn").setAttribute("aria-expanded", "false");
    });
  });

  $("year").textContent = String(new Date().getFullYear());

  load();
  renderOptions();
  updateTotal();
  renderEnquiry();
})();
