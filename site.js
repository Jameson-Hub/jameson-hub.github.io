// Main portfolio page: nav state, scroll reveal, contact form.
document.querySelectorAll(".year").forEach((el) => (el.textContent = new Date().getFullYear()));

// Sticky nav border + mobile menu
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav-toggle");
const onScroll = () => {
  nav.classList.toggle("scrolled", scrollY > 8);
  const max = document.documentElement.scrollHeight - innerHeight;
  nav.style.setProperty("--p", max > 0 ? Math.min(scrollY / max, 1) : 0);
};
addEventListener("scroll", onScroll, { passive: true });
onScroll();
const setMenu = (open) => {
  nav.classList.toggle("open", open);
  document.body.classList.toggle("menu-open", open);
  toggle.setAttribute("aria-expanded", open);
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
};
toggle.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
nav.querySelector(".nav-scrim").addEventListener("click", () => setMenu(false));
nav.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// Highlight the nav link for the section in view
const links = new Map([...nav.querySelectorAll(".nav-links a[href^='#']")].map((a) => [a.hash.slice(1), a]));
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.remove("active"));
      links.get(e.target.id)?.classList.add("active");
    }
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });

// Index list children so they cascade in one after another
document.querySelectorAll(".stagger").forEach((list) =>
  [...list.children].forEach((el, i) => el.style.setProperty("--i", i))
);

// Count numbers up from zero
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll("[data-count]").forEach((el) => {
  if (reduced) return;
  const target = +el.dataset.count, start = performance.now() + 500, dur = 1200;
  const tick = (now) => {
    const t = Math.min(Math.max((now - start) / dur, 0), 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(tick);
  };
  el.textContent = "0";
  requestAnimationFrame(tick);
});

// Dot indicators for the swipeable project rows (phones only)
document.querySelectorAll(".carousel").forEach((row) => {
  const cards = [...row.children];
  if (cards.length < 2) return;
  const dots = document.createElement("div");
  dots.className = "dots";
  cards.forEach((card, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Show card ${i + 1} of ${cards.length}`);
    b.addEventListener("click", () => row.scrollTo({ left: card.offsetLeft - row.offsetLeft - 20, behavior: "smooth" }));
    dots.append(b);
  });
  row.after(dots);
  const sync = () => {
    const step = cards[1].offsetLeft - cards[0].offsetLeft;
    const i = Math.min(Math.round(row.scrollLeft / step), cards.length - 1);
    [...dots.children].forEach((d, j) => d.classList.toggle("on", j === i));
  };
  row.addEventListener("scroll", sync, { passive: true });
  sync();
});

// Fade sections in on first view
const reveal = new IntersectionObserver(
  (entries) => entries.forEach((e) => { if (e.isIntersecting) {
    e.target.classList.add("in");
    setTimeout(() => e.target.classList.add("done"), 1800);
    reveal.unobserve(e.target);
  } }),
  { threshold: 0.08 }
);
document.querySelectorAll(".reveal").forEach((el) => reveal.observe(el));

// ---------- Contact form ----------
// Delivered via Web3Forms (no backend). On failure, fall back to the visitor's mail app.
const TO = "bagainjameson@gmail.com";
// Web3Forms access key for TO — public by design, it only allows sending to that inbox
const FORM_KEY = "10f5f206-e061-4375-8e41-0fc81cf15b71";
const form = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");
const sendBtn = form.querySelector("button");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = new FormData(form);
  sendBtn.disabled = true;
  formStatus.textContent = "Sending…";
  formStatus.className = "form-status";
  try {
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        access_key: FORM_KEY,
        name: f.get("name"),
        email: f.get("email"),
        message: f.get("message"),
        subject: `Portfolio message from ${f.get("name")}`,
        from_name: "Portfolio contact form",
        botcheck: f.get("botcheck"),
      }),
    });
    const data = await res.json();
    if (!res.ok || String(data.success) !== "true") throw new Error(data.message || res.status);
    form.reset();
    formStatus.textContent = "Thanks — your message is on its way. I'll reply within 24 hours.";
    formStatus.className = "form-status ok";
    try { window.umami?.track("contact-sent"); } catch {}
  } catch {
    formStatus.textContent = "Couldn't send — opening your mail app instead…";
    formStatus.className = "form-status err";
    const subject = encodeURIComponent(`Portfolio message from ${f.get("name")}`);
    const body = encodeURIComponent(`${f.get("message")}\n\n— ${f.get("name")} (${f.get("email")})`);
    location.href = `mailto:${TO}?subject=${subject}&body=${body}`;
  } finally {
    sendBtn.disabled = false;
  }
});
