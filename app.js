(function () {
  const $ = s => document.querySelector(s), { el, dinheiro, hora } = U;
  let D = null, cat = "Tudo", loja = 0, lista = {};
  try { lista = JSON.parse(localStorage.getItem("delci-lista")) || {}; } catch (e) { lista = {}; }
  const foto = (p, preguica) => { const u = U.imagem(p.foto); return el("div", { class: "foto" }, u ? el("img", { src: u, alt: p.nome || p.titulo || "", loading: preguica ? "lazy" : null }) : el("div", { class: "sem-foto", "aria-hidden": "true" }, (p.nome || "D").charAt(0))); };
  const etiqueta = p => {
    const v = U.preco(p); if (v === null || v === undefined || v === "") return null;
    const antes = v !== p.preco && p.preco !== null && Number(p.preco) > Number(v);
    return el("span", { class: "etiqueta" }, antes ? el("s", { "aria-label": "antes " + dinheiro(p.preco) }, dinheiro(p.preco)) : null, dinheiro(v), p.unidade && p.unidade !== "unidade" ? el("small", {}, (/^(garrafa|fatia|dúzia)$/.test(p.unidade) ? "a " : "o ") + p.unidade) : null);
  };
  const pedir = (p, classe) => p.encomenda && (p.loja1 || p.loja2) ? el("button", { type: "button", class: classe, "aria-label": "Encomendar " + p.nome, onclick: () => soma(p.id, 1, true) }, "Encomendar") : null;
  const visivel = p => p.loja1 || p.loja2;

  function desenha() {
    const a = D.ajustes[0] || {}, hoje = U.agora().data;
    $("#aviso").hidden = !(a.aviso_ativo && a.aviso); $("#aviso").textContent = a.aviso || "";
    $("#agora").replaceChildren(...D.lojas.map(l => { const s = U.aberta(l, a); return el("li", {}, el("i", { class: "ponto" + (s.sim ? " sim" : "") }), el("span", {}, el("b", {}, l.nome.split(",")[0] + ": "), s.texto)); }));
    const des = D.produtos.filter(p => visivel(p) && U.emDestaque(p, hoje));
    $("#vitrine").className = "vitrine" + (des.length === 1 ? " so-um" : "");
    $("#vitrine").replaceChildren(...des.map((p, i) => el("article", { class: "peca" + (i ? "" : " principal") + (p.disponivel ? "" : " acabou") }, foto(p, i > 0),
      el("div", { class: "corpo" }, el("h3", {}, p.nome), p.destaque_texto ? el("p", {}, p.destaque_texto) : null, etiqueta(p), el("span", { class: "onde" }, U.onde(p)), i ? null : pedir(p, "botao")))));
    $("#semana").hidden = !des.length;
    const fins = des.map(p => p.destaque_fim); $("#semana-ate").textContent = fins.length && fins.every(Boolean) ? "Até " + U.data(fins.sort()[fins.length - 1]) + ", ou enquanto durar" : "";
    const cats = ["Tudo", ...new Set(D.produtos.filter(visivel).map(p => p.categoria))]; if (!cats.includes(cat)) cat = "Tudo";
    $("#categorias").replaceChildren(...cats.map(c => el("button", { type: "button", "aria-pressed": String(c === cat), onclick: () => { cat = c; grade(); } }, c)));
    $("#filtro-loja").replaceChildren(...[[0, "As duas lojas"], ...D.lojas.map(l => [l.id, l.nome.split(",").pop().trim()])].map(([n, t]) => el("button", { type: "button", "data-n": n, "aria-pressed": String(n === loja), onclick: () => { loja = n; grade(); } }, t)));
    grade();
    $("#lista-lojas").replaceChildren(...D.lojas.map(l => {
      const s = U.aberta(l, a), h = l.horarios || {}, t = x => x && x.length ? x.map(y => hora(y[0]) + " às " + hora(y[1])).join(" e ") : "Fechada", w = zap(l.whatsapp, "Oi! Vim pelo site da Delci.");
      const extra = (a.fechados || []).filter(f => f.data >= hoje).sort((x, y) => x.data < y.data ? -1 : 1);
      return el("article", { class: "loja" }, el("h3", {}, l.nome), el("p", { class: "situacao" }, el("i", { class: "ponto" + (s.sim ? " sim" : "") }), s.texto), el("p", {}, l.endereco), el("p", {}, l.cidade),
        el("dl", {}, el("dt", {}, "Segunda a sexta"), el("dd", {}, t(h.semana)), el("dt", {}, "Sábado"), el("dd", {}, t(h.sabado)), el("dt", {}, "Domingo"), el("dd", {}, t(h.domingo)), extra.map(f => [el("dt", {}, U.data(f.data)), el("dd", {}, "Fechada" + (f.motivo ? ", " + f.motivo : ""))])),
        el("div", { class: "acoes" }, U.link(l.mapa) ? el("a", { class: "botao", href: U.link(l.mapa), target: "_blank", rel: "noopener" }, "Como chegar") : null, l.whatsapp ? el("a", { class: "botao vazado", href: w, target: "_blank", rel: "noopener" }, "WhatsApp") : null));
    }));
    $("#sobre-titulo").textContent = a.sobre_titulo || ""; $("#sobre-texto").textContent = a.sobre_texto || "";
    $("#delci-foto").replaceChildren(el("img", { src: U.imagem(a.sobre_foto) || "img/cena-celular.webp", alt: a.sobre_foto ? "Família da Delci" : "Placa da Delci na parede de tijolo", loading: "lazy" }));
    $("#festas").hidden = !D.eventos.length;
    $("#lista-festas").replaceChildren(...D.eventos.slice().sort((x, y) => (x.data >= hoje) !== (y.data >= hoje) ? (x.data >= hoje ? -1 : 1) : x.data >= hoje ? (x.data < y.data ? -1 : 1) : (x.data > y.data ? -1 : 1)).slice(0, 6).map(e => el("article", { class: "festa" }, el("time", { datetime: e.data }, U.data(e.data), el("span", {}, e.data > hoje ? "Vem aí" : e.data === hoje ? "É hoje" : "Já aconteceu")), el("div", {}, el("h3", {}, e.titulo), el("p", {}, e.texto), U.imagem(e.foto) ? el("img", { src: U.imagem(e.foto), alt: "", loading: "lazy" }) : null))));
    const sel = $("#p-loja"), antes = sel.value; sel.replaceChildren(el("option", { value: "" }, "Escolha"), ...D.lojas.map(l => el("option", { value: l.id }, l.nome))); sel.value = antes;
    $("#p-dia").min = hoje; linhas();
  }
  function grade() {
    document.querySelectorAll("#categorias button").forEach(b => b.setAttribute("aria-pressed", String(b.textContent === cat)));
    document.querySelectorAll("#filtro-loja button").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.n === loja)));
    const v = D.produtos.filter(p => visivel(p) && (cat === "Tudo" || p.categoria === cat) && (!loja || p["loja" + loja]));
    $("#grade").replaceChildren(...v.map(p => el("article", { class: "item" + (p.disponivel ? "" : " acabou") }, foto(p, true), el("div", {}, el("h3", {}, p.nome), p.descricao ? el("p", {}, p.descricao) : null, el("div", { class: "linha" }, etiqueta(p), el("span", { class: "onde" }, U.onde(p))), pedir(p, "pedir")))));
    $("#vazio").hidden = v.length > 0;
  }
  $("#limpar").onclick = () => { cat = "Tudo"; loja = 0; grade(); };

  // ---------- encomenda ----------
  const zap = (n, t) => "https://wa.me/" + String(n || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(t);
  const achados = () => Object.keys(lista).map(id => ({ p: D.produtos.find(x => x.id === id && x.encomenda && visivel(x)), q: lista[id] })).filter(x => x.p);
  let relogio;
  function torrada(t) { const e = $("#torrada"); e.textContent = t; e.classList.add("sobe"); clearTimeout(relogio); relogio = setTimeout(() => e.classList.remove("sobe"), 2600); }
  function soma(id, n, avisa) {
    lista[id] = Math.min(30, (lista[id] || 0) + n); if (lista[id] < 1) delete lista[id];
    try { localStorage.setItem("delci-lista", JSON.stringify(lista)); } catch (e) { /* segue só nesta página */ }
    linhas(); if (avisa) torrada("Entrou na sua encomenda");
  }
  function linhas() {
    const v = achados(), n = v.reduce((s, x) => s + x.q, 0), sem = v.some(x => U.preco(x.p) === null);
    $("#qtd").hidden = !n; $("#qtd").textContent = n; $("#lista-vazia").hidden = !!n; $("#pedido").hidden = !n;
    $("#total").textContent = sem ? "A combinar" : dinheiro(v.reduce((s, x) => s + x.q * Number(U.preco(x.p)), 0));
    $("#linhas").replaceChildren(...v.map(({ p, q }) => el("li", {}, el("span", {}, el("strong", {}, p.nome), el("br"), U.preco(p) === null ? "Preço a combinar" : dinheiro(U.preco(p)) + (p.unidade && p.unidade !== "unidade" ? " " + (/^(garrafa|fatia|dúzia)$/.test(p.unidade) ? "a " : "o ") + p.unidade : "")), el("span", { class: "contas" }, el("button", { type: "button", "aria-label": "Tirar um: " + p.nome, onclick: () => soma(p.id, -1) }, "−"), el("b", {}, q), el("button", { type: "button", "aria-label": "Mais um: " + p.nome, onclick: () => soma(p.id, 1) }, "+")))));
  }
  const dlg = $("#lista");
  $("#abrir-lista").onclick = () => { dlg.showModal(); document.documentElement.style.overflow = "hidden"; };
  $("#fechar-lista").onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  dlg.addEventListener("close", () => { document.documentElement.style.overflow = ""; });
  $("#pedido").onsubmit = e => {
    e.preventDefault();
    const n = $("#p-nome"), l = $("#p-loja"), d = $("#p-dia"), a = D.ajustes[0] || {}, L = D.lojas.find(x => String(x.id) === l.value);
    const falta = L && achados().filter(x => !x.p["loja" + L.id]).map(x => x.p.nome);
    const ag = U.agora(), acabou = achados().filter(x => !x.p.disponivel).map(x => x.p.nome);
    const hojeNao = !L || d.value !== ag.data ? "" : U.turnos(L, a, ag.data).every(t => t[1] <= ag.hora) ? "A loja já fechou hoje. Escolha outro dia." : acabou.length ? "Acabou por hoje: " + acabou.join(", ") + ". Escolha outro dia ou tire da encomenda." : "";
    const er = !n.value.trim() ? [n, "Escreva seu nome."] : !L ? [l, "Escolha a loja para retirar."] : falta.length ? [l, "Esta loja não tem: " + falta.join(", ") + ". Escolha a outra ou tire da encomenda."] : !d.value || d.value < U.agora().data ? [d, "Escolha um dia a partir de hoje."] : !U.turnos(L, a, d.value).length ? [d, "A loja está fechada nesse dia. Escolha outro."] : hojeNao ? [d, hojeNao] : null;
    [n, l, d].forEach(x => x.setAttribute("aria-invalid", String(!!er && er[0] === x)));
    $("#erro").textContent = er ? er[1] : ""; if (er) { er[0].focus(); return; }
    const obs = $("#p-obs").value.trim();
    const t = ["Oi! Quero fazer uma encomenda pelo site da Delci.", "", ...achados().map(x => "• " + x.q + (x.p.unidade === "kg" ? " kg de " : "x ") + x.p.nome + (U.preco(x.p) === null ? "" : " (" + dinheiro(U.preco(x.p) * x.q) + ")")), "", "*Total previsto:* " + $("#total").textContent, "*Nome:* " + n.value.trim(), "*Retirar:* " + L.nome, "*Dia:* " + U.data(d.value), ...(obs ? ["*Recado:* " + obs] : [])].join("\n").replace(/\u00a0/g, " ");
    open(zap(L.whatsapp, t), "_blank", "noopener");
  };

  async function carrega() {
    const f = $("#falha");
    try { D = await Banco.ler(); f.hidden = true; }
    catch (e) { const c = D || Banco.copia(); f.hidden = false; f.textContent = c ? "Mostrando as últimas informações salvas. Confirme preços e horários na loja." : "Não consegui carregar as informações agora. Atualize a página daqui a pouco."; D = c || { produtos: [], lojas: [], eventos: [], ajustes: [{}] }; }
    if (Banco.real && !DELCI_CONFIG.demonstracao) document.querySelector(".demo").hidden = true;
    desenha();
  }
  Banco.aoMudar(carrega); carrega(); setInterval(() => D && desenhaStatus(), 60000);
  function desenhaStatus() { const a = D.ajustes[0] || {}; document.querySelectorAll("#agora li").forEach((li, i) => { const s = U.aberta(D.lojas[i], a); li.firstChild.className = "ponto" + (s.sim ? " sim" : ""); li.lastChild.lastChild.textContent = s.texto; }); }
})();