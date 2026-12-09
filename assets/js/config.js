/* =========================================================
   YS CODE | config.js
   Único arquivo que você precisa editar para ligar os canais de contato.
   Campos vazios fazem o botão ou link correspondente permanecer oculto.
   ========================================================= */
window.YS_CONFIG = {
  siteUrl: "https://yscode.pages.dev",

  // WhatsApp com código do país e DDD, só números. Exemplo: "5548999999999"
  whatsapp: "",
  whatsappMessage: "Olá, quero iniciar um projeto com a YS CODE.",

  // E-mail que recebe as mensagens quando não houver endpoint nem WhatsApp.
  email: "",

  // Web3Forms: cole a sua Access Key abaixo. Enquanto estiver vazia, o
  // formulário usa o WhatsApp ou o e-mail (se configurados) como alternativa.
  formEndpoint: "https://api.web3forms.com/submit",
  formExtra: {
    access_key: "fdec5a8e-d535-46d7-8846-99e65d14ac1a",
    subject: "Novo contato pelo site da YS CODE",
    from_name: "Site YS CODE"
  },

  // URLs completas. Deixe vazio para ocultar.
  socials: {
    instagram: "https://instagram.com/yscode.dev",
    linkedin: "",
    github: "https://github.com/Yuriiie",
    youtube: ""
  }
};
