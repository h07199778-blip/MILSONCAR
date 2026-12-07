"use strict";

/* CONFIGURAÇÃO DO SITE:
   Preencha com dados reais antes de publicar.
   WhatsApp: somente números, com código do país e DDD. Ex.: 5511999999999
*/
const MILSONCAR_CONFIG = {
  email: "",
  whatsapp: "",
  publicUrl: "https://milsoncar.com.br"
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const toast = $("#toast");

function notify(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.style.display = "block";
  window.clearTimeout(notify.timer);
  notify.timer = window.setTimeout(() => { toast.style.display = "none"; }, 3800);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const field = document.createElement("textarea");
      field.value = text;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand("copy");
      field.remove();
      if (!ok) throw new Error("Cópia não disponível");
    }
    notify("Mensagem copiada. Agora você pode colar no seu canal de atendimento.");
  } catch (error) {
    window.prompt("Copie a mensagem abaixo:", text);
  }
}

function sendOrCopy(message, subject = "Contato Milsoncar") {
  if (MILSONCAR_CONFIG.whatsapp.trim()) {
    const number = MILSONCAR_CONFIG.whatsapp.replace(/\D/g, "");
    window.open("https://wa.me/" + number + "?text=" + encodeURIComponent(message), "_blank", "noopener");
    return;
  }
  if (MILSONCAR_CONFIG.email.trim()) {
    window.location.href = "mailto:" + encodeURIComponent(MILSONCAR_CONFIG.email) +
      "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(message);
    return;
  }
  copyText(message + "\n\nConfigure o WhatsApp ou e-mail oficial da Milsoncar para ativar o envio direto.");
}

function interest(item) {
  const message = "Olá, tenho interesse em " + item + ". Poderiam enviar disponibilidade, condições e uma cotação?";
  sendOrCopy(message, "Interesse — " + item);
}

function contactTeam() {
  sendOrCopy("Olá, gostaria de falar com a equipe da Milsoncar. Poderiam me atender?", "Contato Milsoncar");
}

function showDetails(message) { notify(message); }

/* Menu mobile */
const menuButton = $("#menuBtn");
const navLinks = $("#navlinks");
if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.textContent = isOpen ? "×" : "☰";
  });
  $$("#navlinks a").forEach(link => link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.textContent = "☰";
  }));
}

/* Filtros + busca */
let activeCategory = "todos";
const searchInput = $("#catalogSearch");
function filterCatalog() {
  const term = (searchInput?.value || "").trim().toLocaleLowerCase("pt-BR");
  $$(".product-card").forEach(card => {
    const categoryMatch = activeCategory === "todos" || card.dataset.category === activeCategory;
    const textMatch = card.textContent.toLocaleLowerCase("pt-BR").includes(term);
    card.hidden = !(categoryMatch && textMatch);
  });
}
$$(".filter").forEach(button => button.addEventListener("click", () => {
  $$(".filter").forEach(item => item.classList.remove("active"));
  button.classList.add("active");
  activeCategory = button.dataset.filter || "todos";
  filterCatalog();
}));
searchInput?.addEventListener("input", filterCatalog);

/* Cotação: valida e prepara mensagem para WhatsApp/e-mail configurado ou cópia */
const quoteForm = $("#quoteForm");
quoteForm?.addEventListener("submit", event => {
  event.preventDefault();
  if (!quoteForm.reportValidity()) return;
  const data = new FormData(quoteForm);
  const value = id => $("#" + id)?.value?.trim() || "";
  const message = [
    "SOLICITAÇÃO DE COTAÇÃO INTERNACIONAL — MILSONCAR",
    "Nome/Empresa: " + value("qname"),
    "E-mail: " + value("qemail"),
    "País de destino: " + value("qcountry"),
    "Produto: " + value("qproduct"),
    "Detalhes: " + value("qdetails")
  ].join("\n");
  sendOrCopy(message, "Cotação internacional — Milsoncar");
});

/* Avaliações: demonstrações iniciais não são avaliações reais.
   Novos comentários ficam armazenados apenas no navegador do visitante. */
let chosenRating = 0;
const starElements = $$("#starPicker [data-star]");
function paintStars() {
  starElements.forEach(star => {
    const selected = Number(star.dataset.star) <= chosenRating;
    star.classList.toggle("selected", selected);
    star.setAttribute("aria-label", Number(star.dataset.star) + " estrelas");
  });
}
starElements.forEach(star => star.addEventListener("click", () => {
  chosenRating = Number(star.dataset.star);
  paintStars();
}));

const reviewList = $("#reviewList");
const reviewForm = $("#reviewForm");
const REVIEW_STORAGE_KEY = "milsoncar_reviews_v1";

function addReviewCard(review, isLocal = false) {
  const card = document.createElement("article");
  card.className = "review";
  const starsLine = document.createElement("div");
  starsLine.className = "stars";
  starsLine.textContent = "★".repeat(review.rating) + "☆".repeat(5 - review.rating);
  const paragraph = document.createElement("p");
  paragraph.textContent = "“" + review.text + "”";
  const name = document.createElement("b");
  name.textContent = review.name;
  const line = document.createElement("br");
  const note = document.createElement("small");
  note.textContent = isLocal ? "Comentário salvo neste navegador" : "Comentário fictício • demonstração";
  card.append(starsLine, paragraph, name, line, note);
  reviewList?.prepend(card);
}
try {
  const savedReviews = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || "[]");
  if (Array.isArray(savedReviews)) savedReviews.forEach(review => {
    if (review && Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5 &&
        typeof review.name === "string" && typeof review.text === "string") addReviewCard(review, true);
  });
} catch (error) {
  console.warn("Não foi possível carregar avaliações locais.", error);
}

reviewForm?.addEventListener("submit", event => {
  event.preventDefault();
  if (!reviewForm.reportValidity()) return;
  if (chosenRating < 1 || chosenRating > 5) {
    notify("Selecione uma nota de 1 a 5 estrelas.");
    return;
  }
  const review = {
    rating: chosenRating,
    name: ($("#reviewName")?.value || "").trim(),
    text: ($("#reviewText")?.value || "").trim()
  };
  if (!review.name || !review.text) {
    notify("Preencha seu nome e comentário.");
    return;
  }
  addReviewCard(review, true);
  try {
    const current = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || "[]");
    const safeCurrent = Array.isArray(current) ? current : [];
    safeCurrent.push(review);
    localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(safeCurrent.slice(-30)));
  } catch (error) {
    notify("Comentário exibido, mas o navegador não permitiu salvá-lo.");
  }
  reviewForm.reset();
  chosenRating = 0;
  paintStars();
  notify("Comentário adicionado neste navegador. Ele não é publicado para outros visitantes.");
});

/* Imagens externas: se o provedor não responder, mostrar aviso visual sem quebrar o layout. */
$$("img").forEach(img => {
  img.addEventListener("error", () => {
    img.classList.add("image-failed");
    img.alt = "Imagem indisponível — verifique a conexão com a internet";
  }, { once: true });
});


/* Idiomas PT/EN: troca de textos sem alterar a estrutura do site. */
const translations = {
  "Início":"Home","Veículos":"Vehicles","Autopeças":"Auto parts","A empresa":"Company","Exportação":"Export","Avaliações":"Reviews","Fale com a equipe":"Contact our team",
  "Mobilidade • confiança • conexão global":"Mobility • trust • global connection","Seu próximo destino começa aqui.":"Your next destination starts here.",
  "Veículos selecionados e autopeças para quem exige qualidade. Conectamos oportunidades no mercado brasileiro a soluções para clientes internacionais.":"Selected vehicles and auto parts for those who demand quality. We connect opportunities in Brazil with solutions for international customers.",
  "Explorar veículos":"Explore vehicles","Solicitar cotação internacional":"Request an international quote","Novos e seminovos":"New and pre-owned","Marcas e referências":"Brands and part numbers","Brasil + Mundo":"Brazil + Worldwide","Atendimento sob consulta":"Service upon request",
  "Veículos em destaque":"Featured vehicles","Encontre o modelo ideal para sua próxima jornada.":"Find the right model for your next journey.","Buscar por modelo, marca ou categoria":"Search by model, make or category","Todas as categorias":"All categories","Picapes":"Pickup trucks","Hatches":"Hatchbacks","SUVs":"SUVs","Híbridos":"Hybrids",
  "Tenho interesse":"I'm interested","Detalhes":"Details","Compactos sob encomenda":"Compact cars on request","Consultar modelos":"Browse models",
  "Componentes e manutenção":"Parts and maintenance","Autopeças em destaque":"Featured auto parts","Referências técnicas para facilitar a identificação. A compatibilidade depende do veículo, ano, motor e aplicação da peça.":"Technical references to help identify parts. Compatibility depends on the vehicle, year, engine and application.","Consultar peça":"Request this part","Peças sob encomenda":"Special-order parts","Consultar catálogo":"Browse catalog",
  "Nossa história":"Our story","Uma conexão entre mobilidade e oportunidade.":"Connecting mobility and opportunity.","Exportação":"Export","Solicite uma cotação internacional":"Request an international quote",
  "Experiência de atendimento":"Customer experience","O que dizem sobre a Milsoncar":"What people say about Milsoncar","Deixe sua avaliação demonstrativa":"Leave a sample review","Escolha uma nota:":"Choose a rating:","Seu nome":"Your name","Conte como foi sua experiência":"Tell us about your experience","Publicar comentário de demonstração":"Post sample comment",
  "Transparência documental":"Document transparency","Modelo demonstrativo de documento":"Sample document template","Vamos conversar":"Let's talk","Fale com a Milsoncar":"Contact Milsoncar","Atendimento comercial":"Sales support","Preparar contato":"Prepare message","Conheça nosso endereço digital":"Our online address",
  "Mensagem copiada. Agora você pode colar no seu canal de atendimento.":"Message copied. You can now paste it into your preferred contact channel.","Selecione uma nota de 1 a 5 estrelas.":"Choose a rating from 1 to 5 stars.","Preencha seu nome e comentário.":"Enter your name and comment.","Comentário adicionado neste navegador. Ele não é publicado para outros visitantes.":"Comment added in this browser. It is not published for other visitors."
,
"Seleção Milsoncar":"Milsoncar selection","Encontre seu próximo carro":"Find your next car","Consulte disponibilidade, versão, documentação e condições comerciais. Valores nacionais são referências públicas e podem variar conforme ano, estado e condição.":"Check availability, trim, documentation and commercial terms. Domestic prices are public references and may vary by year, state and condition.","Todos":"All","PICAPE • FLEX":"PICKUP • FLEX","HATCH • FLEX":"HATCHBACK • FLEX","HATCH • TURBO":"HATCHBACK • TURBO","SUV • TURBO FLEX":"SUV • TURBO FLEX","HÍBRIDO • FLEX":"HYBRID • FLEX","Motor 1.3 Flex • cabine dupla":"1.3 Flex engine • double cab","Motor 1.0 Flex • até 1.000 cm³":"1.0 Flex engine • up to 1,000 cc","Motor 999 cm³ turbo":"999 cc turbo engine","Motor 1.3 Turbo Flex":"1.3 Turbo Flex engine","Motor híbrido 1.8 Flex":"1.8 Flex hybrid engine","Exportação: cotação individual em USD":"Export: individual quote in USD","Sob consulta":"On request","Brasil e mercados internacionais":"Brazil and international markets","Consulte versões disponíveis":"Ask about available trims","Consulte aplicação e disponibilidade":"Check fitment and availability","Solicite cotação":"Request a quote","Nossa trajetória":"Our journey","Uma marca criada para aproximar caminhos.":"A brand created to bring people and opportunities closer.","Negócios além das fronteiras":"Business beyond borders","Exportação com informação em cada etapa.":"Informed export at every step.","Solicite uma cotação internacional informando veículo ou peça, país de destino e quantidade. A equipe poderá avaliar disponibilidade, classificação fiscal, documentação, Incoterm, frete, seguro, tributos e requisitos de importação do destino.":"Request an international quote with the vehicle or part, destination country and quantity. The team can assess availability, tariff classification, documentation, Incoterms, freight, insurance, taxes and destination import requirements.","Importante:":"Important:","preço internacional não é fixo. A cotação final depende da moeda, câmbio, Incoterm, logística, tributos, homologações e documentação. Não publicamos um valor em USD sem proposta comercial validada.":"international prices are not fixed. The final quote depends on currency, exchange rate, Incoterms, logistics, taxes, approvals and documentation. We do not publish a USD price without a validated commercial proposal.","Nome / Empresa":"Name / Company","E-mail":"Email","País de destino":"Destination country","Produto de interesse":"Product of interest","Veículo":"Vehicle","Veículo + autopeças":"Vehicle + auto parts","Detalhes da solicitação":"Request details","Preparar solicitação":"Prepare request","A solicitação será preparada para copiar. Para envio automático, configure seu WhatsApp ou e-mail comercial no início do JavaScript.":"Your request will be prepared for copying. To send it automatically, configure your WhatsApp or business email at the beginning of script.js.","Classificação e rastreabilidade":"Classification and traceability","Informações técnicas":"Technical information","Os códigos abaixo foram organizados a partir das referências fornecidas. A classificação final deve ser confirmada por despachante aduaneiro/contador conforme produto e operação.":"The codes below are organized from the supplied references. Final classification must be confirmed by a customs broker/accountant for each product and transaction.","Veículos — NCM / SH":"Vehicles — NCM / HS","Aplicação resumida":"Summary","CEST informado":"CEST reference","Produto":"Product","Referência":"Reference","Filtro de óleo":"Oil filter","Pastilha de freio":"Brake pads","Amortecedor":"Shock absorber","Vela de ignição":"Spark plug","Bateria chumbo-ácido":"Lead-acid battery","SH corresponde aos seis primeiros dígitos da NCM. Prefixos VIN e códigos FIPE variam conforme fabricante, modelo e versão; valide antes de emitir documentos ou publicar anúncios.":"HS corresponds to the first six digits of the NCM. VIN prefixes and FIPE codes vary by manufacturer, model and trim; validate them before issuing documents or publishing listings.","Os comentários abaixo são exemplos fictícios para demonstrar o layout. Não são avaliações reais de clientes.":"The comments below are fictional examples to demonstrate the layout. They are not real customer reviews.","Avaliações demonstrativas":"Sample reviews","Comentário fictício • demonstração":"Fictional comment • sample","As avaliações enviadas neste navegador ficam salvas localmente neste dispositivo. As avaliações iniciais são fictícias e estão identificadas como demonstração.":"Reviews submitted in this browser are stored locally on this device. Initial reviews are fictional and marked as samples.","Área de exemplo para apresentar quais documentos uma operação regular pode exigir.":"Example area showing which documents a compliant transaction may require.","FICTÍCIO • SEM VALIDADE":"FICTIONAL • NOT VALID","DECLARAÇÃO INSTITUCIONAL — MODELO ILUSTRATIVO":"INSTITUTIONAL STATEMENT — SAMPLE ONLY","Empresa:":"Company:","MILSONCAR — cadastro demonstrativo, dados empresariais não informados.":"MILSONCAR — sample registration; company details not provided.","Finalidade:":"Purpose:","Exemplo visual de uma declaração de apresentação institucional para um projeto de website.":"Visual example of an institutional introduction statement for a website project.","Documentos que devem ser obtidos e validados antes de uma operação real:":"Documents to obtain and validate before a real transaction:","Comprovante de inscrição e situação cadastral no CNPJ;":"Company registration and status certificate (CNPJ);","Habilitação aplicável para operar no comércio exterior (quando exigida);":"Applicable authorization to operate in foreign trade (when required);","Licenças e anuências específicas do produto e do país de destino;":"Product- and destination-specific licenses and approvals;","Nota fiscal, fatura comercial, packing list e documentos de transporte;":"Invoice, commercial invoice, packing list and transport documents;","Declaração aduaneira e demais documentos conforme a operação e o Incoterm.":"Customs declaration and other documents according to the transaction and Incoterm.","Status:":"Status:","Vamos conversar":"Let's talk","Use os canais abaixo como modelo. Substitua e-mail, telefone e endereço pelos dados oficiais da empresa antes de colocar o site no ar.":"Use the channels below as a template. Replace the email, phone and address with the company's official details before publishing the website.","Veículos • Autopeças • Exportação":"Vehicles • Auto parts • Export","cadastrar e-mail comercial oficial":"add official business email","cadastrar número oficial com DDI e DDD":"add official number with country and area codes","Escaneie para acessar":"Scan to access","QR Code configurado para o domínio proposto:":"QR code configured for the proposed domain:","O endereço só abrirá o site depois que o domínio for registrado e o site for publicado nessa URL.":"This address will only open the website after the domain is registered and the site is published at this URL.","Navegação":"Navigation","Nossa história":"Our story","Atendimento":"Support","Contato":"Contact","© 2026 Milsoncar — Protótipo de website. Preços e avaliações devem ser validados antes da publicação comercial.":"© 2026 Milsoncar — Website prototype. Prices and reviews must be validated before commercial publication." ,"Veículos e autopeças. Informação clara para negócios no Brasil e além das fronteiras.":"Vehicles and auto parts. Clear information for business in Brazil and beyond."
};

Object.assign(translations, {
  "Encontre seu próximo carro":"Find your next car",
  "Consulte disponibilidade, versão, documentação e condições comerciais. Valores nacionais são referências públicas e podem variar conforme ano, estado e condição.":"Check availability, trim, documentation and commercial terms. Domestic prices are public references and may vary by year, state and condition.",
  "Todos":"All","Picapes":"Pickup trucks","Hatches":"Hatchbacks","SUVs":"SUVs","Híbridos":"Hybrids",
  "Fiat Strada Volcano 1.3 CD CVT":"Fiat Strada Volcano 1.3 CD CVT","Hyundai HB20 Comfort 1.0":"Hyundai HB20 Comfort 1.0","Volkswagen Polo Comfortline 1.0 TSI":"Volkswagen Polo Comfortline 1.0 TSI","Jeep Compass Longitude T270 1.3":"Jeep Compass Longitude T270 1.3","Toyota Corolla Altis Hybrid 1.8":"Toyota Corolla Altis Hybrid 1.8",
  "Motor 1.3 Flex • cabine dupla":"1.3 Flex engine • double cab","Motor 1.0 Flex • até 1.000 cm³":"1.0 Flex engine • up to 1,000 cc","Motor 999 cm³ turbo":"999 cc turbo engine","Motor 1.3 Turbo Flex":"1.3 Turbo Flex engine","Motor híbrido 1.8 Flex":"1.8 Flex hybrid engine",
  "FIPE de referência: 001549-0 (2026)":"FIPE reference: 001549-0 (2026)","FIPE informado: 015214-5":"FIPE reference: 015214-5","FIPE: 005535-2":"FIPE: 005535-2","FIPE Longitude: 017071-2 (o código 017072-0 informado corresponde a outra versão)":"FIPE Longitude: 017071-2 (code 017072-0 refers to another trim)","FIPE informado: 002182-2":"FIPE reference: 002182-2",
  "R$ 123.782*":"BRL 123,782*","R$ 96.510*":"BRL 96,510*","R$ 95.740*":"BRL 95,740*","R$ 138.930*":"BRL 138,930*","R$ 199.990*":"BRL 199,990*","R$ 23,99*":"BRL 23.99*","R$ 129,20*":"BRL 129.20*","R$ 494,95*":"BRL 494.95*",
  "Detalhes":"Details","Autopeças em destaque":"Featured auto parts","Referências técnicas para facilitar a identificação. A compatibilidade depende do veículo, ano, motor e aplicação da peça.":"Technical references to help identify parts. Compatibility depends on vehicle, year, engine and application.",
  "Filtros • freios • suspensão • elétrica":"Filters • brakes • suspension • electrical","Consulte aplicação e disponibilidade":"Check fitment and availability","Solicite cotação":"Request a quote","Consultar catálogo":"Browse catalog",
  "A Milsoncar nasceu de uma ideia simples: tornar a busca por veículos e componentes automotivos mais clara, acessível e confiável. O projeto começou com a paixão pelo universo automotivo e evoluiu para uma proposta que conecta compradores, fornecedores e oportunidades em diferentes mercados.":"Milsoncar was born from a simple idea: make the search for vehicles and automotive components clearer, easier and more reliable. The project began with a passion for the automotive world and evolved into a proposal connecting buyers, suppliers and opportunities across markets.",
  "Com foco no atendimento transparente, a empresa organiza informações de veículos, peças e documentação para apoiar negociações no Brasil e consultas de exportação. Cada operação deve ser confirmada conforme disponibilidade, legislação e exigências do país envolvido.":"With a focus on transparent service, the company organizes vehicle, parts and documentation information to support negotiations in Brazil and export inquiries. Each transaction must be confirmed according to availability, laws and the requirements of the destination country.",
  "Transparência":"Transparency","Conexão global":"Global connection","Compromisso":"Commitment",
  "Os comentários abaixo são exemplos fictícios para demonstrar o layout. Não são avaliações reais de clientes.":"The comments below are fictional layout examples. They are not real customer reviews.",
  "Este documento não certifica a existência de licenças, autorizações, habilitações no Siscomex, registros, certificações ou poderes para realizar comércio exterior. Nenhuma autorização governamental está sendo alegada por meio deste modelo.":"This document does not certify the existence of licenses, authorizations, Siscomex permissions, registrations, certifications or authority to conduct foreign trade. This sample makes no claim of government authorization.",
  "DOCUMENTO DE DEMONSTRAÇÃO — NÃO É CERTIFICADO, LICENÇA OU COMPROVANTE LEGAL.":"SAMPLE DOCUMENT — NOT A CERTIFICATE, LICENSE OR LEGAL RECORD.",
  "Use os canais abaixo como modelo. Substitua e-mail, telefone e endereço pelos dados oficiais da empresa antes de colocar o site no ar.":"Use the channels below as a template. Replace the email, phone and address with the company's official details before publishing.",
  "O endereço só abrirá o site depois que o domínio for registrado e o site for publicado nessa URL.":"This address will only open the website after the domain is registered and the site is published at this URL.",
  "© 2026 Milsoncar — Protótipo de website. Preços e avaliações devem ser validados antes da publicação comercial.":"© 2026 Milsoncar — Website prototype. Prices and reviews must be validated before commercial publication."
});

const originalTextNodes = new Map();
function setLanguage(lang){
  document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while((node = walker.nextNode())){
    if(!originalTextNodes.has(node)) originalTextNodes.set(node,node.nodeValue);
    const original = originalTextNodes.get(node).trim();
    if(!original) continue;
    const translated = translations[original];
    if(lang === 'en' && translated) node.nodeValue = node.nodeValue.replace(original,translated);
    else if(lang === 'pt') node.nodeValue = originalTextNodes.get(node);
  }
  const placeholders = {catalogSearch:['Buscar por modelo, marca ou categoria','Search by model, make or category'],qdetails:['Modelo, quantidade, ano, código da peça...','Model, quantity, year, part number...'],reviewName:['Seu nome','Your name'],reviewText:['Conte como foi sua experiência','Tell us about your experience']};
  Object.entries(placeholders).forEach(([id,values])=>{const el=document.getElementById(id);if(el)el.placeholder=values[lang==='en'?1:0]});
  document.querySelectorAll('.lang-btn').forEach(btn=>btn.classList.toggle('active',btn.dataset.lang===lang));
  try { localStorage.setItem('milsoncar_language',lang); } catch (error) { /* idioma continua funcional sem armazenamento */ }
}
document.querySelectorAll('.lang-btn').forEach(btn=>btn.addEventListener('click',()=>setLanguage(btn.dataset.lang)));
let savedLanguage = 'pt';
try { savedLanguage = localStorage.getItem('milsoncar_language') === 'en' ? 'en' : 'pt'; } catch (error) {}
setLanguage(savedLanguage);

/* Animação suave de entrada conforme as seções aparecem na tela. */
if('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const revealTargets=document.querySelectorAll('section .container, .product-card, .part-card, .story-photo');
  revealTargets.forEach(el=>el.classList.add('reveal'));
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}}),{threshold:.12});
  revealTargets.forEach(el=>observer.observe(el));
}
