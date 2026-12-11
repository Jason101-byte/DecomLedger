"use strict";

const flow = document.body.dataset.step;
const get = id => document.getElementById(id);
const sampleEmail = "reviewer@decomledger.example";

const landingToggle = document.querySelector(".landing-menu-toggle");
const landingNavigation = get("landing-navigation");
if (landingToggle && landingNavigation) {
  const setMenuOpen = open => {
    landingToggle.setAttribute("aria-expanded", String(open));
    landingToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
  };
  landingToggle.hidden = false;
  landingToggle.addEventListener("click", () => setMenuOpen(landingToggle.getAttribute("aria-expanded") !== "true"));
  landingNavigation.addEventListener("click", event => {
    if (event.target.closest("a")) setMenuOpen(false);
  });
  landingToggle.closest("header").addEventListener("keydown", event => {
    if (event.key === "Escape" && landingToggle.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      setMenuOpen(false);
      landingToggle.focus();
    }
  });
}

for (const button of document.querySelectorAll("[data-password]")) {
  button.addEventListener("click", () => {
    const field = get(button.dataset.password);
    const reveal = field.type === "password";
    const label = document.querySelector('label[for="' + field.id + '"]').textContent;
    field.type = reveal ? "text" : "password";
    button.textContent = reveal ? "Hide" : "Show";
    button.setAttribute("aria-pressed", String(reveal));
    button.setAttribute("aria-label", (reveal ? "Hide " : "Show ") + label.toLowerCase());
  });
}

const detail = document.querySelector("[data-demo-detail]");
if (detail) {
  detail.textContent = flow === "workspace-ready"
    ? sessionStorage.getItem("decom-pitch-workspace") || "Field A-01 Assurance"
    : sessionStorage.getItem("decom-pitch-email") || sampleEmail;
}
if (flow === "link-expired" && new URLSearchParams(location.search).get("flow") === "reset") {
  document.querySelector("main .button-primary").href = "forgot-password.html";
}

const form = document.querySelector("form[data-next]");
if (form) {
  const error = form.querySelector("[role=alert]");
  form.addEventListener("input", () => { error.hidden = true; });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const email = get("email");
    const password = get("password");
    const confirm = get("confirm-password");
    const workspace = get("workspace-name");
    const name = get("full-name");
    if (name && !name.value.trim()) {
      fail(name, "Enter your name.");
      return;
    }
    if (confirm && confirm.value !== password.value) {
      fail(confirm, "The passwords must match.");
      return;
    }
    if (workspace && !workspace.value.trim()) {
      fail(workspace, "Enter a workspace name.");
      return;
    }
    if (email && (flow === "register" || flow === "forgot-password")) {
      // Keep only reserved example addresses in the pitch demo.
      const address = email.value.trim().toLowerCase();
      const domain = address.split("@").at(-1);
      const example = domain.endsWith(".example") || ["example.com", "example.org", "example.net"].includes(domain);
      sessionStorage.setItem("decom-pitch-email", example ? address : sampleEmail);
    }
    if (workspace) sessionStorage.setItem("decom-pitch-workspace", workspace.value.trim().slice(0, 80));
    location.href = form.dataset.next;
  });
  function fail(field, message) {
    error.textContent = message;
    error.hidden = false;
    field.focus();
  }
}
