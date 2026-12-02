(() => {
  // Mobile navigation toggle
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("mainNav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Contact form: submits to Netlify Forms (this form is statically detectable
  // via data-netlify="true" + the hidden form-name field), with a topic hint
  // and a mailto fallback for anyone previewing this off of Netlify.
  const form = document.getElementById("contactForm");
  const topicSel = document.getElementById("contactTopic");
  const routeHint = document.getElementById("routeHint");
  const statusBox = document.getElementById("formStatus");

  const ROUTES = {
    general: { email: "taamu026@gmail.com", label: "Ta’amu General Inbox (taamu026@gmail.com)" },
    classes: { email: "taamu026@gmail.com", label: "Ta’amu Classes & Programs (taamu026@gmail.com)" },
    retreat: { email: "shabbostaamu@gmail.com", label: "Couples Retreat Team (shabbostaamu@gmail.com)" },
    giving: { email: "taamu026@gmail.com", label: "Giving & Sponsorships (taamu026@gmail.com)" },
    order: { email: "taamu026@gmail.com", label: "Order Via Taamu (taamu026@gmail.com)" },
  };

  function updateRouteHint() {
    if (!topicSel || !routeHint) return;
    const r = ROUTES[topicSel.value] || ROUTES.general;
    routeHint.textContent = `Typically handled by: ${r.label}`;
  }

  if (topicSel) {
    topicSel.addEventListener("change", updateRouteHint);
    updateRouteHint();
  }

  function encodeFormData(data) {
    return Object.keys(data)
      .map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(data[k]))
      .join("&");
  }

  function buildMailto(route, topicText, name, email, msg) {
    const subject = encodeURIComponent(`[Ta'amu Website — ${topicText}] Message from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${topicText}\n\n${msg}`);
    return `mailto:${route.email}?subject=${subject}&body=${body}`;
  }

  function showStatus(kind, message, mailtoHref, mailtoLabel) {
    if (!statusBox) return;
    statusBox.className = `form-status show ${kind}`;
    statusBox.innerHTML = "";
    const p = document.createElement("div");
    p.textContent = message;
    statusBox.appendChild(p);
    if (mailtoHref) {
      const link = document.createElement("a");
      link.href = mailtoHref;
      link.className = "btn btn-primary btn-sm mailto-btn";
      link.textContent = mailtoLabel;
      statusBox.appendChild(link);
    }
  }

  if (form && statusBox) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (form.querySelector("#contactName")?.value || "").trim();
      const email = (form.querySelector("#contactEmail")?.value || "").trim();
      const msg = (form.querySelector("#contactMessage")?.value || "").trim();
      const key = topicSel?.value || "general";
      const route = ROUTES[key] || ROUTES.general;
      const topicText = topicSel?.options[topicSel.selectedIndex]?.text || "General Inquiry";

      if (!name || !email || !msg) {
        showStatus("error", "Please fill in your name, email address, and message before continuing.");
        return;
      }

      const mailtoHref = buildMailto(route, topicText, name, email, msg);
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const payload = {
        _subject: `[Ta'amu Website — ${topicText}] Message from ${name}`,
        _template: "table",
        _replyto: email,
        name,
        email,
        topic: topicText,
        message: msg,
      };

      fetch("https://formsubmit.co/ajax/taamu026@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (submitBtn) submitBtn.disabled = false;
          if (res.ok) {
            form.reset();
            updateRouteHint();
            showStatus(
              "success",
              `Thank you, ${name}! Your message has been sent — our team will follow up by email shortly.`
            );
          } else {
            throw new Error(`Form endpoint responded ${res.status}`);
          }
        })
        .catch(() => {
          if (submitBtn) submitBtn.disabled = false;
          // Preview environments (and anywhere without a Netlify Forms backend
          // behind "/") won't accept the POST above — fall back to mailto so
          // the message is never lost.
          showStatus(
            "info",
            `Couldn’t reach the online form right now — tap below to send your message directly by email:`,
            mailtoHref,
            `Open Email to ${route.email}`
          );
        });
    });
  }

  // Miles & Points Pledge form: submits to Netlify Forms (name="miles-pledge"),
  // emailing taamu026@gmail.com automatically via the site-wide email hook,
  // with a clean mailto fallback if previewed outside Netlify.
  document.querySelectorAll('form[data-miles-form]').forEach((mForm) => {
    const mStatus = mForm.querySelector('[data-miles-status]');
    if (!mStatus) return;

    function showMilesStatus(kind, message, mailtoHref, mailtoLabel) {
      mStatus.className = `form-status show ${kind}`;
      mStatus.innerHTML = "";
      const p = document.createElement("div");
      p.textContent = message;
      mStatus.appendChild(p);
      if (mailtoHref) {
        const link = document.createElement("a");
        link.href = mailtoHref;
        link.className = "btn btn-primary btn-sm mailto-btn";
        link.textContent = mailtoLabel;
        mStatus.appendChild(link);
      }
    }

    mForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (mForm.querySelector('[name="name"]')?.value || "").trim();
      const contact = (mForm.querySelector('[name="contact"]')?.value || "").trim();
      const programSel = mForm.querySelector('[name="program"]');
      const program = programSel ? (programSel.value || "").trim() : "";
      const amount = (mForm.querySelector('[name="amount"]')?.value || "").trim();
      const notes = (mForm.querySelector('[name="notes"]')?.value || "").trim();

      if (!name || !contact) {
        showMilesStatus("error", "Please enter your name and an email or phone number so we can follow up.");
        return;
      }

      const subject = encodeURIComponent(`[Ta'amu Miles & Points Pledge] ${name}`);
      const body = encodeURIComponent(
        `Name: ${name}\nEmail / Phone: ${contact}\nAirline / Points Program: ${program || "Not specified"}\nApprox. Miles / Points: ${amount || "Not specified"}\nNotes: ${notes || "None"}`
      );
      const mailtoHref = `mailto:taamu026@gmail.com?subject=${subject}&body=${body}`;

      const submitBtn = mForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      const payload = {
        _subject: `[Ta'amu Miles & Points Pledge] ${name}`,
        _template: "table",
        name,
        contact,
        program: program || "Not specified",
        amount: amount || "Not specified",
        notes: notes || "None",
      };

      fetch("https://formsubmit.co/ajax/taamu026@gmail.com", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload),
      })
        .then((res) => {
          if (submitBtn) submitBtn.disabled = false;
          if (res.ok) {
            mForm.reset();
            showMilesStatus(
              "success",
              `Thank you, ${name}! Your miles & points pledge has been sent to our team — we’ll reach out personally to coordinate.`
            );
          } else {
            throw new Error(`Form endpoint responded ${res.status}`);
          }
        })
        .catch(() => {
          if (submitBtn) submitBtn.disabled = false;
          showMilesStatus(
            "info",
            "Couldn’t reach the online form right now — tap below to send your pledge directly by email:",
            mailtoHref,
            "Email Pledge to taamu026@gmail.com"
          );
        });
    });
  });
})();
