/* =========================================================
   YS CODE | contact.js
   Validação e envio do formulário de contato.
   Ordem de envio: endpoint de formulário, WhatsApp, e-mail.
   Configure os canais em assets/js/config.js.
   ========================================================= */
(() => {
  "use strict";

  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const cfg = window.YS_CONFIG || {};
  const status = form.querySelector("[data-status]");
  const fields = {
    nome: form.elements.nome,
    email: form.elements.email,
    mensagem: form.elements.mensagem
  };

  const MESSAGES = {
    nome: "Informe seu nome.",
    email: "Informe um e-mail válido.",
    mensagem: "Conte um pouco sobre o projeto, com pelo menos 10 caracteres."
  };

  const rules = {
    nome: (v) => v.trim().length >= 2,
    email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    mensagem: (v) => v.trim().length >= 10
  };

  function setError(name, on) {
    const input = fields[name];
    const out = form.querySelector('[data-error-for="' + name + '"]');
    input.setAttribute("aria-invalid", on ? "true" : "false");
    if (out) out.textContent = on ? MESSAGES[name] : "";
  }

  function validate() {
    let first = null;
    Object.keys(rules).forEach((name) => {
      const bad = !rules[name](fields[name].value);
      setError(name, bad);
      if (bad && !first) first = fields[name];
    });
    if (first) first.focus();
    return !first;
  }

  Object.keys(fields).forEach((name) => {
    fields[name].addEventListener("input", () => {
      if (fields[name].getAttribute("aria-invalid") === "true" && rules[name](fields[name].value)) setError(name, false);
    });
  });

  function say(text, kind) {
    status.textContent = text;
    status.className = "form__status" + (kind ? " is-" + kind : "");
  }

  function compose(data) {
    return [
      "Olá, meu nome é " + data.nome + ".",
      data.projeto ? "Tipo de projeto: " + data.projeto + "." : "",
      "",
      data.mensagem,
      "",
      "E-mail para resposta: " + data.email
    ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    say("");
    if (!validate()) return;

    // campo isca: robôs preenchem, pessoas não
    if (form.elements.empresa && form.elements.empresa.value) {
      say("Mensagem enviada.", "ok");
      form.reset();
      return;
    }

    const data = {
      nome: fields.nome.value.trim(),
      email: fields.email.value.trim(),
      projeto: (form.querySelector('input[name="projeto"]:checked') || {}).value || "",
      mensagem: fields.mensagem.value.trim()
    };

    const wa = String(cfg.whatsapp || "").replace(/\D/g, "");
    const mail = String(cfg.email || "").trim();

    const extra = cfg.formExtra || {};
    const endpointReady = cfg.formEndpoint && (!("access_key" in extra) || extra.access_key);

    if (endpointReady) {
      form.classList.add("is-sending");
      say("Enviando...");
      try {
        const res = await fetch(cfg.formEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(Object.assign({}, extra, data))
        });
        if (!res.ok) throw new Error("status " + res.status);
        say("Mensagem enviada. A resposta chega no e-mail informado.", "ok");
        form.reset();
      } catch (err) {
        say("Não foi possível enviar agora. Tente de novo em instantes" + (wa ? " ou chame no WhatsApp." : "."), "error");
      } finally {
        form.classList.remove("is-sending");
      }
      return;
    }

    if (wa) {
      const url = "https://wa.me/" + wa + "?text=" + encodeURIComponent(compose(data));
      window.open(url, "_blank", "noopener");
      say("Abrimos o WhatsApp com a sua mensagem pronta. É só enviar.", "ok");
      return;
    }

    if (mail) {
      const subject = "Novo projeto: " + (data.projeto || "contato pelo site");
      location.href = "mailto:" + mail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(compose(data));
      say("Abrimos o seu programa de e-mail com a mensagem pronta.", "ok");
      return;
    }

    say("O envio ainda não está configurado neste site.", "error");
  });
})();
