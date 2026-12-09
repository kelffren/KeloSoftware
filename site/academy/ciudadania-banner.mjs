const link = document.createElement("a");
link.href = "./ciudadania/";
link.textContent = "Ciudadanía · 128 preguntas";
link.setAttribute(
  "style",
  "position:fixed;right:12px;bottom:calc(76px + env(safe-area-inset-bottom));z-index:50;background:#e0c27a;color:#1a1408;text-decoration:none;border-radius:999px;padding:12px 16px;font:600 14px/1.2 Georgia,serif;box-shadow:0 8px 24px rgba(0,0,0,.35)",
);
document.body.append(link);
