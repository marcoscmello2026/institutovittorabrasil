/* Página de doação — escolha do valor e abertura do checkout Kiwify */

const estado = { tipo: "unico", valor: 50 };

if (window.fbq) fbq("track", "ViewContent", { content_name: "Página de doação" });

const abas = [...document.querySelectorAll(".aba")];
const chips = [...document.querySelectorAll(".valor")];
const btnDoar = $("#btn-doar");
const nota = $("#nota-doacao");

function atualizarBotao(){
  if (!btnDoar) return;
  const valor = reais(estado.valor);
  btnDoar.textContent = estado.tipo === "mensal" ? "Doar " + valor + " por mês" : "Doar " + valor;
  nota.textContent = estado.tipo === "mensal"
    ? "Assinatura mensal pela Kiwify · cancele quando quiser."
    : "Pagamento seguro pela Kiwify · cartão, PIX ou boleto.";
}

abas.forEach(aba => aba.addEventListener("click", () => {
  estado.tipo = aba.dataset.tipo;
  abas.forEach(x => x.setAttribute("aria-selected", String(x === aba)));
  atualizarBotao();
}));

chips.forEach(chip => chip.addEventListener("click", () => {
  estado.valor = Number(chip.dataset.valor);
  chips.forEach(x => x.setAttribute("aria-pressed", String(x === chip)));
  atualizarBotao();
}));

if (btnDoar) btnDoar.addEventListener("click", () => {
  const doTipo = DOACAO.links[estado.tipo] || {};
  const link = doTipo[estado.valor];
  if (!link){
    avisar("Esse valor ainda não está disponível. Escolha um dos valores acima. 🐾");
    return;
  }
  if (window.fbq) fbq("track", "InitiateCheckout", {
    value: estado.valor,
    currency: "BRL",
    content_name: estado.tipo === "mensal" ? "Doação mensal" : "Doação única",
    content_type: "product"
  });
  window.open(link, "_blank", "noopener");
});

atualizarBotao();

/* ---------- PIX de qualquer valor (código sem valor definido) ---------- */
function campoPix(id, valor){
  return id + String(valor.length).padStart(2, "0") + valor;
}

function crc16(texto){
  let crc = 0xFFFF;
  for (let i = 0; i < texto.length; i++){
    crc ^= texto.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++){
      crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      crc &= 0xFFFF;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function gerarCodigoPix(){
  const semAcento = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  const chave = DOACAO.pix.chave.replace(/\D/g, "");
  const conta = campoPix("00", "BR.GOV.BCB.PIX") + campoPix("01", chave);
  const corpo = [
    campoPix("00", "01"),
    campoPix("26", conta),
    campoPix("52", "0000"),
    campoPix("53", "986"),
    campoPix("58", "BR"),
    campoPix("59", semAcento(DOACAO.pix.nome).slice(0, 25)),
    campoPix("60", semAcento(DOACAO.pix.cidade).slice(0, 15)),
    campoPix("62", campoPix("05", "***")),
    "6304"
  ].join("");
  return corpo + crc16(corpo);
}

const btnPix = $("#copiar-pix");
const areaPix = $("#pix-codigo");

if (btnPix) btnPix.addEventListener("click", async () => {
  const codigo = gerarCodigoPix();
  if (areaPix) areaPix.value = codigo;

  try {
    await navigator.clipboard.writeText(codigo);
    if (areaPix) areaPix.hidden = true;
    btnPix.textContent = "Código copiado ✓";
    setTimeout(() => { btnPix.textContent = "Copiar código PIX"; }, 4000);
    avisar("Código PIX copiado! Cole no app do banco e informe o valor. 🐾");
  } catch (erro) {
    if (areaPix){
      areaPix.hidden = false;
      areaPix.focus();
      areaPix.select();
    }
    avisar("Selecione o código abaixo e copie (Ctrl+C).");
  }
});
