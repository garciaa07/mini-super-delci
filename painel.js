(function () {
  const $ = s => document.querySelector(s), { el, dinheiro } = U;
  const CATS = ["Cucas", "Padaria", "Bolos e tortas", "Armazém", "Frutas e verduras", "Bebidas"], UNID = ["unidade", "kg", "fatia", "dúzia", "pacote", "pote", "garrafa"];
  let D = null, aba = "Semana", volta = null, relogio, busca = "";
  const copia = o => JSON.parse(JSON.stringify(o)), novoId = () => "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- entrar e sair ----------
  $("#login-demo").hidden = Banco.real; $("#login-campos").hidden = !Banco.real;
  $("#login").onsubmit = async e => {
    e.preventDefault(); const b = e.submitter || $("#login .botao"), er = $("#login-erro"); er.textContent = "";
    if (Banco.real && (!$("#email").value.trim() || !$("#senha").value)) { er.textContent = "Preencha o e-mail e a senha."; return; }
    b.disabled = true;
    try { await Banco.entrar($("#email").value.trim(), $("#senha").value); $("#senha").value = ""; await abre(); } catch (x) { er.textContent = x.amigavel ? x.message : "Não consegui entrar agora."; }
    b.disabled = false;
  };
  $("#sair").onclick = async () => { await Banco.sair(); location.reload(); };
  async function abre() {
    const dentro = await Banco.entrou(); $("#entrada").hidden = dentro; $("#painel").hidden = !dentro; if (!dentro) return;
    try { D = await Banco.ler(); mostra(); } catch (x) { $("#tela").replaceChildren(el("p", { class: "erro" }, x.message), el("button", { class: "botao", onclick: abre }, "Tentar de novo")); }
  }

  // ---------- gravar, avisar e desfazer ----------
  function avisa(t, desfaz, ruim) {
    volta = desfaz || null; const a = $("#aviso"); $("#aviso-texto").textContent = t; $("#desfazer").hidden = !desfaz; a.className = "sobe" + (ruim ? " ruim" : "");
    clearTimeout(relogio); relogio = setTimeout(() => { a.className = ""; }, desfaz ? 9000 : 5000);
  }
  $("#desfazer").onclick = async () => { const v = volta; volta = null; $("#aviso").className = ""; if (v) try { await v(); D = await Banco.ler(); mostra(); avisa("Voltou como estava"); } catch (x) { falhou(x); } };
  function falhou(x) { avisa(x.amigavel ? x.message : "Não deu certo. Tente de novo.", null, true); if (x.status === 401) { Banco.sair().then(abre); } }
  async function grava(tab, novo, texto) {
    const antes = D[tab].find(x => x.id === novo.id), velho = antes && copia(antes);
    await Banco.salvar(tab, novo); D = await Banco.ler(); mostra();
    avisa(texto || "Publicado no site", () => velho ? Banco.salvar(tab, velho) : Banco.apagar(tab, novo.id));
  }
  const muda = async (tab, o, mud, texto, b) => { if (b) b.disabled = true; try { await grava(tab, Object.assign(copia(o), mud), texto); } catch (x) { falhou(x); mostra(); } };

  // ---------- telas ----------
  const ABAS = { Semana: semana, Produtos: produtos, Avisos: avisos, Lojas: lojas, Festas: festas };
  function mostra() {
    $("#abas").replaceChildren(...Object.keys(ABAS).map(n => el("button", { type: "button", "aria-current": n === aba ? "page" : null, onclick: () => { aba = n; mostra(); scrollTo(0, 0); } }, n)));
    const y = scrollY; $("#tela").replaceChildren(...ABAS[aba]().filter(Boolean)); scrollTo(0, y);
  }
  const titulo = (t, dica, botao) => el("div", { class: "topo-tela" }, el("div", {}, el("h1", {}, t), dica ? el("p", { class: "dica" }, dica) : null), botao);
  const mini = p => U.imagem(p.foto) ? el("img", { src: U.imagem(p.foto), alt: "", loading: "lazy" }) : el("span", { class: "letra", "aria-hidden": "true" }, (p.nome || p.titulo).charAt(0));
  function linha(p, story) {
    const v = U.preco(p), hoje = U.agora().data;
    const prazo = !p.destaque ? "" : p.destaque_fim && p.destaque_fim < hoje ? ". Destaque venceu" : p.destaque_inicio && p.destaque_inicio > hoje ? ". Destaque começa em " + U.data(p.destaque_inicio) : p.destaque_fim ? ". Destaque até " + U.data(p.destaque_fim) : ". Em destaque";
    return el("article", { class: "linha", "data-id": p.id }, mini(p), el("div", {}, el("h3", {}, p.nome), el("span", { class: "preco" }, v === null ? "Sem preço" : dinheiro(v)), el("small", {}, (p.loja1 && p.loja2 ? "Nas duas lojas" : U.onde(Object.assign({}, p, { disponivel: true }))) + prazo)),
      el("div", { class: "acoes" }, el("button", { type: "button", class: p.disponivel ? "tem" : "nao", "aria-label": p.nome + (p.disponivel ? ": tem hoje. Tocar para marcar que acabou" : ": acabou. Tocar para marcar que tem"), onclick: e => muda("produtos", p, { disponivel: !p.disponivel }, p.disponivel ? "Marcado: acabou por hoje" : "Marcado: tem hoje", e.currentTarget) }, p.disponivel ? "Tem hoje" : "Acabou"),
        story ? el("button", { type: "button", class: "story", onclick: () => arte(p) }, "Fazer story") : el("button", { type: "button", class: "estrela", "aria-pressed": String(U.emDestaque(p)), onclick: e => { const s = U.emDestaque(p); muda("produtos", p, s ? { destaque: false } : { destaque: true, destaque_inicio: null, destaque_fim: U.somaDia(hoje, 6) }, s ? "Saiu dos destaques" : "Em destaque por 7 dias", e.currentTarget); } }, U.emDestaque(p) ? "Em destaque" : "Destacar"),
        el("button", { type: "button", class: "editar", "aria-label": "Mudar " + p.nome, onclick: () => ficha(p) }, "Mudar")));
  }
  function semana() {
    const v = D.produtos.filter(p => p.destaque), ok = v.filter(p => U.emDestaque(p)), fora = v.filter(p => !U.emDestaque(p));
    return [titulo("Destaques da semana", "O primeiro aparece maior no site."), ...ok.map(p => linha(p, true)), ok.length ? null : el("p", { class: "caixa" }, "Nenhum destaque no ar. Vá em Produtos e toque em Destacar."),
      fora.length ? el("h2", {}, "Fora do ar") : null, ...fora.map(p => linha(p, true)), el("button", { type: "button", class: "botao claro", onclick: () => { aba = "Produtos"; mostra(); scrollTo(0, 0); } }, "Escolher outro produto")];
  }
  function produtos() {
    const b = el("input", { type: "search", placeholder: "Procurar produto", "aria-label": "Procurar produto", id: "procurar" }); b.value = busca;
    const caixa = el("div", { style: "display:grid;gap:12px" }), limpo = t => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const enche = () => { const v = D.produtos.filter(p => limpo(p.nome + " " + p.categoria).includes(limpo(busca))); caixa.replaceChildren(...(v.length ? v.map(p => linha(p)) : [el("p", { class: "caixa" }, "Nenhum produto com esse nome.")])); };
    b.oninput = () => { busca = b.value; enche(); }; enche();
    return [titulo("Produtos", D.produtos.length + " cadastrados", el("button", { type: "button", class: "botao", id: "novo", onclick: () => ficha(null) }, "Novo produto")), b, caixa];
  }
  function avisos() {
    const a = D.ajustes[0], f = el("form", { class: "caixa", novalidate: true });
    f.append(...campo("aviso", "Faixa de aviso na página inicial", a.aviso, { max: 140 }), chave("aviso_ativo", "Mostrar a faixa no site", a.aviso_ativo), el("button", { class: "botao", type: "submit" }, "Salvar aviso"));
    f.onsubmit = e => { e.preventDefault(); muda("ajustes", a, { aviso: f.aviso.value.trim(), aviso_ativo: f.aviso_ativo.checked }, "Aviso publicado"); };
    const g = el("form", { class: "caixa", novalidate: true }), er = el("p", { class: "erro", role: "alert" }), hoje = U.agora().data;
    g.append(...campo("dia", "Dia em que as lojas não abrem", "", { type: "date", min: hoje }), ...campo("motivo", "Motivo (opcional)", "", { max: 40 }), er, el("button", { class: "botao", type: "submit" }, "Incluir dia fechado"));
    g.onsubmit = e => { e.preventDefault(); const d = g.dia.value; if (!d || d < hoje) { er.textContent = "Escolha um dia a partir de hoje."; return; } muda("ajustes", a, { fechados: [...a.fechados.filter(x => x.data !== d && x.data >= hoje), { data: d, motivo: g.motivo.value.trim() }] }, "Dia fechado publicado"); };
    const s = el("form", { class: "caixa", novalidate: true }), foto = campoFoto(a.sobre_foto);
    s.append(...campo("t", "Título", a.sobre_titulo, { max: 80 }), ...campo("x", "História", a.sobre_texto, { area: 6, max: 900 }), ...foto.nos, el("button", { class: "botao", type: "submit" }, "Salvar história"));
    s.onsubmit = async e => { e.preventDefault(); try { await foto.pronto(); await muda("ajustes", a, { sobre_titulo: s.t.value.trim(), sobre_texto: s.x.value.trim(), sobre_foto: foto.valor() }, "História publicada"); } catch (x) { falhou(x); } };
    return [titulo("Avisos"), f, el("h2", {}, "Feriados e dias fechados"), ...a.fechados.filter(x => x.data >= hoje).map(x => el("div", { class: "caixa topo-tela" }, el("strong", {}, U.data(x.data) + (x.motivo ? ", " + x.motivo : "")), el("button", { type: "button", class: "link", "aria-label": "Tirar " + U.data(x.data), onclick: () => muda("ajustes", a, { fechados: a.fechados.filter(y => y !== x) }, "Dia retirado") }, "Tirar"))), g, el("h2", {}, "A história da loja"), s,
      Banco.real ? null : el("button", { type: "button", class: "link", id: "zerar", onclick: () => pergunta("Apagar as mudanças de teste e voltar aos exemplos?", async () => { Banco.zerar(); D = await Banco.ler(); mostra(); avisa("Exemplos de volta"); }) }, "Voltar aos dados de exemplo")];
  }
  function lojas() {
    return [titulo("Lojas"), ...D.lojas.map(l => {
      const f = el("form", { class: "caixa", novalidate: true }), er = el("p", { class: "erro", role: "alert" });
      const dia = (k, n) => {
        const t = (l.horarios || {})[k] || [], h = (i, j, r) => el("input", { type: "time", name: k + i + j, value: (t[i] || [])[j] || null, "aria-label": n + ", " + r });
        const cx = el("div", { hidden: !t.length }, el("div", { class: "turnos" }, h(0, 0, "abre"), "às", h(0, 1, "fecha")), el("div", { class: "turnos" }, h(1, 0, "abre de tarde"), "às", h(1, 1, "fecha de tarde")));
        const c = chave(k, n + ": abre", !!t.length); c.querySelector("input").onchange = e => { cx.hidden = !e.target.checked; }; return [c, cx];
      };
      f.append(el("h2", {}, l.nome), ...campo("nome", "Nome da loja", l.nome, { max: 60 }), ...campo("endereco", "Endereço", l.endereco, { max: 100 }), ...campo("whatsapp", "WhatsApp com DDD", l.whatsapp, { type: "tel", max: 20, dica: Banco.real ? null : "Vazio na demonstração, para não mandar pedido de teste à loja." }), el("span", { class: "rotulo" }, "Horários (deixe o segundo turno vazio se não fechar ao meio-dia)"), ...dia("semana", "Segunda a sexta"), ...dia("sabado", "Sábado"), ...dia("domingo", "Domingo"), er, el("button", { class: "botao", type: "submit" }, "Salvar loja"));
      f.onsubmit = e => {
        e.preventDefault(); const horarios = {}; let ruim = "";
        for (const k of ["semana", "sabado", "domingo"]) {
          horarios[k] = []; if (!f[k].checked) continue;
          for (const i of [0, 1]) { const a = f[k + i + 0].value, b = f[k + i + 1].value; if (!a && !b) continue; const ant = horarios[k][horarios[k].length - 1]; if (!a || !b || a >= b || (ant && ant[1] > a)) ruim = "Confira os horários: a loja precisa abrir antes de fechar."; horarios[k].push([a, b]); }
          if (!horarios[k].length) ruim = "Preencha o horário ou desmarque o dia.";
        }
        let w = f.whatsapp.value.replace(/\D/g, ""); if (w.length === 10 || w.length === 11) w = "55" + w;
        if (w && !/^55\d{10,11}$/.test(w)) ruim = "Escreva o WhatsApp com DDD, por exemplo 51 90000-0000."; if (!f.nome.value.trim()) ruim = "Escreva o nome da loja.";
        er.textContent = ruim; if (!ruim) muda("lojas", l, { nome: f.nome.value.trim(), endereco: f.endereco.value.trim(), whatsapp: w, horarios }, "Loja publicada");
      };
      return f;
    })];
  }
  function festas() {
    return [titulo("Festas e novidades", null, el("button", { type: "button", class: "botao", id: "nova-festa", onclick: () => fichaFesta(null) }, "Nova festa")), ...D.eventos.map(e => el("article", { class: "linha" }, mini(e), el("div", {}, el("h3", {}, e.titulo), el("small", {}, U.data(e.data))), el("div", { class: "acoes" }, el("button", { type: "button", "aria-label": "Mudar " + e.titulo, onclick: () => fichaFesta(e) }, "Mudar"))))];
  }

  // ---------- campos ----------
  let nc = 0;
  function campo(nome, rot, valor, o = {}) {
    const id = "c" + ++nc, i = el(o.area ? "textarea" : o.lista ? "select" : "input", { id, name: nome, type: o.area || o.lista ? null : o.type || "text", rows: o.area || null, maxlength: o.max || null, min: o.min || null, inputmode: o.modo || null });
    if (o.lista) i.append(...[...new Set([...o.lista, valor].filter(Boolean))].map(x => el("option", {}, x)));
    i.value = valor === null || valor === undefined ? "" : valor; return [el("label", { for: id }, rot), i, o.dica ? el("small", { class: "dica" }, o.dica) : null].filter(Boolean);
  }
  const chave = (nome, rot, v) => { const i = el("input", { type: "checkbox", name: nome }); i.checked = !!v; return el("label", { class: "chave" }, i, rot); };
  async function encolhe(arq) {
    if (!/^image\//.test(arq.type)) throw Object.assign(new Error("Escolha uma foto."), { amigavel: true });
    let b; try { b = await createImageBitmap(arq, { imageOrientation: "from-image" }); } catch (e) { throw Object.assign(new Error("Não consegui abrir essa foto. Tente outra em JPG ou PNG."), { amigavel: true }); }
    const k = Math.min(1, 1100 / Math.max(b.width, b.height)), c = el("canvas", { width: Math.round(b.width * k), height: Math.round(b.height * k) }); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
    const vira = t => new Promise(r => c.toBlob(r, t, .82)); let s = await vira("image/webp"); if (!s || s.type !== "image/webp") s = await vira("image/jpeg"); return s;
  }
  function campoFoto(atual) {
    let v = atual || "", tarefa = null; const im = el("img", { class: "previa", alt: "Foto escolhida", src: U.imagem(v) || null, hidden: !U.imagem(v) }), st = el("p", { class: "erro", role: "alert" }), id = "c" + ++nc, i = el("input", { type: "file", accept: "image/*", id }), t = el("button", { type: "button", class: "link", hidden: !v, onclick: () => { v = ""; tarefa = null; i.value = ""; im.hidden = t.hidden = true; } }, "Tirar a foto");
    i.onchange = () => { if (!i.files[0]) return; st.textContent = ""; const a = i.files[0]; const minha = tarefa = (async () => { const b = await encolhe(a); if (tarefa !== minha && tarefa) return; im.src = URL.createObjectURL(b); im.hidden = t.hidden = false; const u = await Banco.foto(b); if (tarefa === minha) v = u; })(); minha.catch(x => { st.textContent = x.amigavel ? x.message : "Não consegui usar essa foto."; }); };
    return { nos: [el("label", { for: id }, "Foto"), im, i, st, t], valor: () => v, pronto: () => tarefa || Promise.resolve() };
  }
  const numero = t => { t = t.trim().replace(/^R\$\s*/, ""); if (!t) return null; if (!/^\d{1,3}(\.\d{3})+(,\d{1,2})?$|^\d{1,6}([.,]\d{1,2})?$/.test(t)) return NaN; return Number(/,/.test(t) || /^\d{1,3}(\.\d{3})+$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t); };
  const mostraNum = v => v === null || v === undefined ? "" : Number(v).toFixed(2).replace(".", ",");

  // ---------- fichas ----------
  const dl = $("#ficha"), F = $("#form"); let aoSalvar, inicial = "";
  const retrato = () => [...F.querySelectorAll("input,select,textarea")].map(i => i.type === "checkbox" ? i.checked : i.value).join("|");
  function abreFicha(t, nos, salva, apaga, botao) { $("#salvar").textContent = botao || "Salvar e publicar"; $("#ficha-titulo").textContent = t; $("#campos").replaceChildren(...nos.flat()); $("#form-erro").textContent = ""; $("#apagar").hidden = !apaga; $("#apagar").onclick = apaga; aoSalvar = salva; dl.showModal(); dl.scrollTop = 0; inicial = retrato(); }
  const fecha = () => retrato() === inicial ? dl.close() : pergunta("Fechar sem salvar as mudanças?", () => dl.close(), "Sim, fechar");
  $("#fechar").onclick = fecha; dl.addEventListener("cancel", e => { e.preventDefault(); fecha(); });
  F.onsubmit = async e => { e.preventDefault(); const er = $("#form-erro"), b = $("#salvar"); er.textContent = ""; F.querySelectorAll("[aria-invalid]").forEach(i => i.removeAttribute("aria-invalid")); b.disabled = true; try { await aoSalvar(); dl.close(); } catch (x) { er.textContent = x.amigavel ? x.message : "Não consegui salvar. Tente de novo."; if (x.campo) { x.campo.setAttribute("aria-invalid", "true"); x.campo.focus(); } } b.disabled = false; };
  const recusa = (t, c) => { throw Object.assign(new Error(t), { amigavel: true, campo: c }); };
  function pergunta(t, faz, sim) { $("#confirma-texto").textContent = t; $("#sim").textContent = sim || "Sim, apagar"; $("#sim").onclick = () => { $("#confirma").close(); faz(); }; $("#nao").onclick = () => $("#confirma").close(); $("#confirma").showModal(); }
  const apagador = (tab, o, nome) => () => pergunta("Apagar " + nome + "?", async () => { try { const v = copia(o); await Banco.apagar(tab, o.id); dl.close(); D = await Banco.ler(); mostra(); avisa("Apagado", () => Banco.salvar(tab, v)); } catch (x) { falhou(x); } });

  function ficha(p) {
    const o = p ? copia(p) : { id: novoId(), categoria: "Cucas", unidade: "unidade", loja1: true, loja2: true, disponivel: true, encomenda: false, destaque: false, preco: null, preco_destaque: null, destaque_texto: "", destaque_inicio: null, destaque_fim: null, foto: "", descricao: "", nome: "", ordem: Math.max(0, ...D.produtos.map(x => x.ordem)) + 1 };
    const foto = campoFoto(o.foto), d = chave("destaque", "Colocar nos destaques da semana", o.destaque), cx = el("div", { class: "caixa", hidden: !o.destaque }, ...campo("destaque_texto", "Frase curta", o.destaque_texto, { max: 60 }), ...campo("preco_destaque", "Preço especial (opcional)", mostraNum(o.preco_destaque), { modo: "decimal", max: 10 }), el("div", { class: "dois" }, el("div", {}, campo("destaque_inicio", "Começa em", o.destaque_inicio, { type: "date" })), el("div", {}, campo("destaque_fim", "Termina em", o.destaque_fim, { type: "date" }))));
    d.querySelector("input").onchange = e => { cx.hidden = !e.target.checked; if (e.target.checked && !F.destaque_fim.value) F.destaque_fim.value = U.somaDia(U.agora().data, 6); };
    abreFicha(p ? "Mudar produto" : "Novo produto", [foto.nos, campo("nome", "Nome", o.nome, { max: 80 }), el("div", { class: "dois" }, el("div", {}, campo("preco", "Preço", mostraNum(o.preco), { modo: "decimal", max: 10 })), el("div", {}, campo("unidade", "Por", o.unidade, { lista: UNID }))), campo("categoria", "Tipo", o.categoria, { lista: CATS }), campo("descricao", "Descrição curta (opcional)", o.descricao, { area: 2, max: 140 }), el("span", { class: "rotulo" }, "Onde tem?"), chave("loja1", D.lojas[0].nome, o.loja1), chave("loja2", D.lojas[1].nome, o.loja2), chave("disponivel", "Tem hoje", o.disponivel), chave("encomenda", "Aceita encomenda pelo site", o.encomenda), d, cx], async () => {
      const n = { nome: F.nome.value.trim(), preco: numero(F.preco.value), unidade: F.unidade.value, categoria: F.categoria.value, descricao: F.descricao.value.trim(), destaque_texto: F.destaque_texto.value.trim(), preco_destaque: numero(F.preco_destaque.value), destaque_inicio: F.destaque_inicio.value || null, destaque_fim: F.destaque_fim.value || null };
      for (const k of ["loja1", "loja2", "disponivel", "encomenda", "destaque"]) n[k] = F[k].checked;
      if (!n.nome) recusa("Escreva o nome do produto.", F.nome); if (Number.isNaN(n.preco)) recusa("Escreva o preço assim: 25,00.", F.preco); if (Number.isNaN(n.preco_destaque)) recusa("Escreva o preço especial assim: 25,00.", F.preco_destaque); if (n.destaque && n.preco !== null && n.preco_destaque !== null && n.preco_destaque >= n.preco) recusa("O preço especial precisa ser menor que o preço normal.", F.preco_destaque);
      if (!n.loja1 && !n.loja2) recusa("Marque pelo menos uma loja. Se acabou, desmarque “Tem hoje”.", F.loja1); if (n.destaque && n.destaque_inicio && n.destaque_fim && n.destaque_fim < n.destaque_inicio) recusa("O destaque precisa terminar depois de começar.", F.destaque_fim);
      await foto.pronto(); await grava("produtos", Object.assign(o, n, { foto: foto.valor() }));
    }, p && apagador("produtos", p, p.nome));
  }
  function fichaFesta(p) {
    const o = p ? copia(p) : { id: novoId(), titulo: "", data: U.agora().data, texto: "", foto: "" }, foto = campoFoto(o.foto);
    abreFicha(p ? "Mudar festa" : "Nova festa", [campo("titulo", "Nome", o.titulo, { max: 80 }), campo("data", "Dia", o.data, { type: "date" }), campo("texto", "O que vai ter", o.texto, { area: 4, max: 400 }), foto.nos], async () => {
      if (!F.titulo.value.trim()) recusa("Escreva o nome da festa.", F.titulo); if (!F.data.value) recusa("Escolha o dia.", F.data);
      await foto.pronto(); await grava("eventos", Object.assign(o, { titulo: F.titulo.value.trim(), data: F.data.value, texto: F.texto.value.trim(), foto: foto.valor() }));
    }, p && apagador("eventos", p, p.titulo));
  }

  // ---------- trocar a senha ----------
  const botaoSenha = $("#trocar-senha") || el("button"); botaoSenha.hidden = !Banco.trocarSenha;
  botaoSenha.onclick = () => {
    const c = (nome, rot, auto, dica) => { const r = campo(nome, rot, "", { type: "password", max: 72, dica }); r[1].autocomplete = auto; return r; };
    abreFicha("Trocar minha senha", [c("atual", "Senha atual", "current-password"), c("nova", "Nova senha", "new-password", "Pelo menos 8 letras ou números."), c("repete", "Repita a nova senha", "new-password")], async () => {
      const a = F.atual.value, n = F.nova.value;
      if (!a) recusa("Escreva a senha atual.", F.atual); if (n.length < 8) recusa("A nova senha precisa ter pelo menos 8 letras ou números.", F.nova);
      if (n !== F.repete.value) recusa("As duas senhas novas estão diferentes.", F.repete); if (n === a) recusa("A nova senha precisa ser diferente da atual.", F.nova);
      let fora; try { fora = await Banco.trocarSenha(a, n); } catch (x) { if (x.qual) x.campo = F[x.qual]; throw x; }
      avisa(fora ? "Senha trocada. Os outros aparelhos vão precisar entrar de novo." : "Senha trocada");
    }, null, "Trocar senha");
  };
  dl.addEventListener("close", () => { F.querySelectorAll("[type=password]").forEach(i => { i.value = ""; }); });

  // ---------- imagem para o story ----------
  async function arte(p) {
    const c = $("#tela-arte"), x = c.getContext("2d"), T = "\"Bebas Neue\", Impact, sans-serif", S = '"Hanken Grotesk", sans-serif';
    await Promise.all(['400 100px "Bebas Neue"', '800 60px "Hanken Grotesk"', '600 40px "Hanken Grotesk"'].map(f => document.fonts.load(f).catch(() => 0)));
    x.fillStyle = "#c22a1b"; x.fillRect(0, 0, 1080, 1920);
    const im = U.imagem(p.foto) ? await new Promise(r => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => r(i); i.onerror = () => r(null); i.src = p.foto; }) : null;
    x.fillStyle = "#ecd9b4"; x.fillRect(0, 0, 1080, 1020);
    if (im) { const k = Math.max(1080 / im.width, 1020 / im.height); x.save(); x.beginPath(); x.rect(0, 0, 1080, 1020); x.clip(); x.drawImage(im, (1080 - im.width * k) / 2, (1020 - im.height * k) / 2, im.width * k, im.height * k); x.restore(); }
    x.fillStyle = "#1b1513"; x.beginPath(); x.ellipse(540, 190, 210, 112, 0, 0, 7); x.fill(); x.strokeStyle = "#fbf3e2"; x.lineWidth = 4; x.beginPath(); x.ellipse(540, 190, 194, 96, 0, 0, 7); x.stroke();
    x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = "#fbf3e2"; const cheia = (t, y, tam) => { x.font = "400 " + tam + "px " + T; x.fillText(t, 540, y); }; cheia("Padaria", 196, 128);
    x.font = "600 42px " + S; x.fillText("Destaque da semana", 540, 1105);
    const quebra = (t, f, larg) => { x.font = f; const l = []; let a = ""; for (const w of t.split(" ")) { if (a && x.measureText(a + " " + w).width > larg) { l.push(a); a = w; } else a = a ? a + " " + w : w; } l.push(a); return l; };
    let tam = 140, l; do { l = quebra(p.nome, "400 " + tam + "px " + T, 940); tam -= 8; } while ((l.length > 2 || l.some(t => x.measureText(t).width > 940)) && tam > 48); tam += 8;
    let y = 1230; l.forEach(t => { cheia(t, y, tam); y += tam * .98; });
    if (p.destaque_texto) { x.font = "600 44px " + S; x.fillText(p.destaque_texto, 540, y - 10, 960); }
    const v = U.preco(p); if (v !== null) { const t = dinheiro(v); x.font = "800 128px " + S; const w = x.measureText(t).width, a = 540 - w / 2 - 80, b = 540 + w / 2 + 50; x.fillStyle = "#ffcf3f"; x.beginPath(); x.moveTo(a, 1605); x.lineTo(a + 50, 1515); x.lineTo(b, 1515); x.lineTo(b, 1695); x.lineTo(a + 50, 1695); x.closePath(); x.fill(); x.fillStyle = "#1b1513"; x.fillText(t, 552, 1610); }
    x.fillStyle = "#fff"; x.font = "600 42px " + S; x.fillText(U.onde(p), 540, 1775);
    $("#baixar").href = c.toDataURL("image/png"); $("#baixar").download = "loja-" + p.id + ".png"; $("#arte").showModal();
  }
  $("#arte-fechar").onclick = () => $("#arte").close();
  abre();
})();