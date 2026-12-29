/* ===========================================
   ARCA IMOBILIÁRIA - SCRIPT
   Arquivo: script.js
   -------------------------------------------
   IMÓVEIS(imoveis.json):
   Campos de cada imóvel:
     id          -> número único
     titulo      -> nome do imóvel
     tipo        -> "casa" | "apartamento" | "comercial" | "terreno"
     negocio     -> "venda" | "aluguel"
     bairro      -> bairro / região
     cidade      -> cidade
     preco       -> texto do preço (ex.: "R$ 350.000" ou "Sob consulta")
     quartos     -> número (use 0 se não se aplica)
     banheiros   -> número (use 0 se não se aplica)
     area        -> texto (ex.: "120 m²" ou "" se não tiver)
     imagem      -> URL da foto (ou caminho relativo, ex.: "assets/casa.jpg")
     descricao   -> texto curto
     ativo       -> true (aparece no site) ou false (fica oculto)

   =========================================== */
const WHATSAPP_NUMERO = "5543999750895";

// Limite de caracteres na URL do WhatsApp (evita URLs longas demais para o navegador)
const LIMITE_URL_WHATSAPP = 1800;

let imoveis = [];

// Validações auxiliares
// Garante texto limpo e com tamanho previsível (nunca injeta HTML)
function textoSeguro(valor, limite = 300) {
  return String(valor ?? "").trim().slice(0, limite);
}

// Garante número inteiro não negativo
function numeroSeguro(valor, limite = 99) {
  const numero = Number(valor);
  return Number.isFinite(numero) && numero > 0 ? Math.min(Math.floor(numero), limite) : 0;
}

// Aceita apenas URLs http/https ou caminhos relativos (bloqueia javascript:, data:, etc.)
function urlImagemSegura(valor) {
  if (typeof valor !== "string" || !valor.trim()) return "";
  try {
    const url = new URL(valor.trim(), window.location.href);
    if (url.protocol !== "https:" && url.protocol !== "http:") return "";
    return url.href;
  } catch {
    return "";
  }
}

// Normaliza um item do JSON antes de usar
function sanitizarImovel(item) {
  return {
    id: numeroSeguro(item?.id, 999999),
    titulo: textoSeguro(item?.titulo, 120),
    tipo: textoSeguro(item?.tipo, 40).toLowerCase(),
    negocio: textoSeguro(item?.negocio, 40).toLowerCase(),
    bairro: textoSeguro(item?.bairro, 80),
    cidade: textoSeguro(item?.cidade, 80),
    preco: textoSeguro(item?.preco, 60),
    quartos: numeroSeguro(item?.quartos, 20),
    banheiros: numeroSeguro(item?.banheiros, 20),
    area: textoSeguro(item?.area, 40),
    imagem: urlImagemSegura(item?.imagem),
    descricao: textoSeguro(item?.descricao, 400),
    ativo: item?.ativo === true
  };
}

// Atalho para criar elementos com texto seguro (sem innerHTML)
function criarElemento(tag, classe, texto) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (texto !== undefined) elemento.textContent = texto;
  return elemento;
}

// Formata o tipo para exibição (primeira letra maiúscula)
function formatarTipo(tipo) {
  const nomes = {
    casa: "Casa",
    apartamento: "Apartamento",
    comercial: "Comercial",
    terreno: "Terreno"
  };
  return nomes[tipo] || (tipo ? tipo.charAt(0).toUpperCase() + tipo.slice(1) : "Imóvel");
}

// Formata o tipo de negócio
function formatarNegocio(negocio) {
  return negocio === "aluguel" ? "Aluguel" : "Venda";
}

// Monta a lista de características (quartos, banheiros, área)
// Só mostra o que existir (ex.: terreno não mostra quartos)
function montarCaracteristicas(imovel) {
  const itens = [];

  if (imovel.quartos > 0) {
    const label = imovel.quartos === 1 ? "quarto" : "quartos";
    itens.push(`${imovel.quartos} ${label}`);
  }

  if (imovel.banheiros > 0) {
    const label = imovel.banheiros === 1 ? "banheiro" : "banheiros";
    itens.push(`${imovel.banheiros} ${label}`);
  }

  if (imovel.area) {
    itens.push(imovel.area);
  }

  return itens;
}

// Monta o link do WhatsApp com mensagem sobre um imóvel específico
function linkWhatsAppImovel(imovel) {
  const mensagem = `Olá! Tenho interesse no imóvel: ${imovel.titulo} (${formatarNegocio(imovel.negocio)}) em ${imovel.cidade}. Pode me passar mais informações?`;
  return montarUrlWhatsApp(mensagem).url;
}

// Monta URL do WhatsApp respeitando o limite de tamanho (A4)
function montarUrlWhatsApp(texto) {
  const base = `https://wa.me/${WHATSAPP_NUMERO}?text=`;
  const sufixo = "…";
  let mensagem = texto;

  while (
    mensagem.length > 0 &&
    base.length + encodeURIComponent(mensagem + sufixo).length > LIMITE_URL_WHATSAPP
  ) {
    mensagem = mensagem.slice(0, -20);
  }

  const encurtada = mensagem !== texto;
  if (encurtada) mensagem = mensagem.trimEnd() + sufixo;

  return { url: base + encodeURIComponent(mensagem), encurtada };
}


// Renderização dos imóveis
const gridImoveis = document.getElementById("property-grid");
const contadorResultados = document.getElementById("results-count");
const estadoVazio = document.getElementById("empty-state");
const textoVazio = document.getElementById("empty-state-text");
const botaoLimpar = document.getElementById("clear-filters");

function criarCardImovel(imovel) {
  const card = criarElemento("article", "property-card");

  // Área da imagem
  const media = criarElemento("div", "property-media");
  if (imovel.imagem) {
    const img = criarElemento("img", "property-image");
    img.src = imovel.imagem;
    const local = [imovel.bairro, imovel.cidade].filter(Boolean).join(", ");
    img.alt = local ? `${imovel.titulo} em ${local}` : imovel.titulo;
    img.loading = "lazy";
    img.decoding = "async";
    img.width = 900;
    img.height = 680;
    img.referrerPolicy = "no-referrer";
    media.appendChild(img);
  }

  const badges = criarElemento("div", "property-badges");
  badges.appendChild(criarElemento("span", "badge badge-negocio", formatarNegocio(imovel.negocio)));
  badges.appendChild(criarElemento("span", "badge badge-tipo", formatarTipo(imovel.tipo)));
  media.appendChild(badges);
  card.appendChild(media);

  // Corpo do card
  const body = criarElemento("div", "property-body");
  body.appendChild(criarElemento("p", "property-price", imovel.preco));
  body.appendChild(criarElemento("h3", "property-title", imovel.titulo));
  body.appendChild(
    criarElemento("p", "property-location", [imovel.bairro, imovel.cidade].filter(Boolean).join(", "))
  );

  const meta = criarElemento("div", "property-meta");
  montarCaracteristicas(imovel).forEach((item) => {
    meta.appendChild(criarElemento("span", "meta-item", item));
  });
  body.appendChild(meta);

  const actions = criarElemento("div", "property-actions");
  const botao = criarElemento("a", "btn btn-primary btn-small", "Tenho interesse");
  botao.href = linkWhatsAppImovel(imovel);
  botao.target = "_blank";
  botao.rel = "noopener";
  actions.appendChild(botao);
  body.appendChild(actions);

  card.appendChild(body);
  return card;
}

function renderizarImoveis(lista) {
  gridImoveis.replaceChildren(...lista.map(criarCardImovel));

  const total = lista.length;
  contadorResultados.textContent = total === 1 ? "1 imóvel" : `${total} imóveis`;
  estadoVazio.hidden = total !== 0;
  textoVazio.textContent = "Nenhum imóvel encontrado com esses filtros.";
  botaoLimpar.hidden = false;
}

// Carrega os dados a partir do arquivo JSON externo
async function carregarImoveis() {
  try {
    const resposta = await fetch("imoveis.json", { cache: "no-cache" });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);

    const dados = await resposta.json();
    if (!Array.isArray(dados)) throw new Error("O arquivo imoveis.json deve conter uma lista.");

    imoveis = dados.map(sanitizarImovel);
    aplicarFiltros();
  } catch (erro) {
    console.error("Não foi possível carregar imoveis.json:", erro);
    gridImoveis.replaceChildren();
    contadorResultados.textContent = "";
    textoVazio.textContent =
      "Não foi possível carregar os imóveis. Se você abriu o site direto do computador, use um servidor local (ex.: python3 -m http.server 8000).";
    botaoLimpar.hidden = true;
    estadoVazio.hidden = false;
  }
}


// Filtros de busca
const formBusca = document.getElementById("search-form");
const campoNegocio = document.getElementById("filter-negocio");
const campoTipo = document.getElementById("filter-tipo");
const campoBusca = document.getElementById("filter-busca");
const botoesCategoria = document.querySelectorAll(".category-card");

function obterImoveisAtivos() {
  return imoveis.filter((imovel) => imovel.ativo);
}

function aplicarFiltros() {
  const negocio = campoNegocio.value;
  const tipo = campoTipo.value;
  const termo = campoBusca.value.trim().toLowerCase();

  const filtrados = obterImoveisAtivos().filter((imovel) => {
    const confereNegocio = negocio === "todos" || imovel.negocio === negocio;
    const confereTipo = tipo === "todos" || imovel.tipo === tipo;

    const textoDoImovel =
      `${imovel.titulo} ${imovel.bairro} ${imovel.cidade} ${imovel.tipo} ${imovel.descricao}`.toLowerCase();
    const confereTexto = termo === "" || textoDoImovel.includes(termo);

    return confereNegocio && confereTipo && confereTexto;
  });

  renderizarImoveis(filtrados);
  sincronizarCategoriasAtivas();
}

// Marca visualmente o card de categoria que está selecionado
function sincronizarCategoriasAtivas() {
  const tipoSelecionado = campoTipo.value;
  botoesCategoria.forEach((botao) => {
    const categoria = botao.getAttribute("data-category");
    botao.classList.toggle("is-active", categoria === tipoSelecionado);
  });
}

// Ao enviar o formulário, aplica o filtro (sem recarregar a página)
formBusca.addEventListener("submit", function (evento) {
  evento.preventDefault();
  aplicarFiltros();
});

// Filtra em tempo real ao mudar os selects
campoNegocio.addEventListener("change", aplicarFiltros);
campoTipo.addEventListener("change", aplicarFiltros);

// Clique nos cards de categoria: define o tipo e filtra
botoesCategoria.forEach((botao) => {
  botao.addEventListener("click", function () {
    const categoria = botao.getAttribute("data-category");

    if (campoTipo.value === categoria) {
      campoTipo.value = "todos";
    } else {
      campoTipo.value = categoria;
    }

    aplicarFiltros();

    document.getElementById("imoveis").scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// Botão "Limpar filtros"
botaoLimpar.addEventListener("click", function () {
  campoNegocio.value = "todos";
  campoTipo.value = "todos";
  campoBusca.value = "";
  aplicarFiltros();
});


// Menu mobile
const botaoMenu = document.getElementById("menu-toggle");
const navegacao = document.getElementById("main-nav");

function abrirMenu() {
  botaoMenu.classList.add("is-open");
  navegacao.classList.add("is-open");
  botaoMenu.setAttribute("aria-expanded", "true");
  botaoMenu.setAttribute("aria-label", "Fechar menu");
}

function fecharMenu() {
  botaoMenu.classList.remove("is-open");
  navegacao.classList.remove("is-open");
  botaoMenu.setAttribute("aria-expanded", "false");
  botaoMenu.setAttribute("aria-label", "Abrir menu");
}

botaoMenu.addEventListener("click", function () {
  if (navegacao.classList.contains("is-open")) {
    fecharMenu();
  } else {
    abrirMenu();
  }
});

navegacao.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", fecharMenu);
});


// Contato
const formContato = document.getElementById("contact-form");
const feedbackForm = document.getElementById("form-feedback");

formContato.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const nome = document.getElementById("nome").value.trim();
  const telefone = document.getElementById("telefone").value.trim();
  const email = document.getElementById("email").value.trim();
  const interesse = document.getElementById("interesse").value;
  const mensagem = document.getElementById("mensagem").value.trim();

  let texto = `Olá! Meu nome é ${nome}.`;
  texto += `\nInteresse: ${interesse}.`;
  if (telefone) texto += `\nTelefone: ${telefone}.`;
  if (email) texto += `\nE-mail: ${email}.`;
  texto += `\n\nMensagem: ${mensagem}`;

  const { url, encurtada } = montarUrlWhatsApp(texto);

  feedbackForm.textContent = encurtada
    ? "Abrindo o WhatsApp (a mensagem foi encurtada para caber no link)..."
    : "Abrindo o WhatsApp com sua mensagem...";
  feedbackForm.className = "form-feedback is-success";

  formContato.reset();
});

// Ano atual
document.getElementById("current-year").textContent = new Date().getFullYear();

// Inicialização
carregarImoveis();
