// Guarda e busca as informações. Com config.js vazio, usa o navegador; preenchido, usa o Supabase.
(function () {
  const C = window.DELCI_CONFIG || {}, base = (C.url || "").trim().replace(/\/+$/, "").replace(/\/rest\/v1$/, ""), chave = (C.chave || "").trim();
  const real = !!(base && chave), TABELAS = ["produtos", "lojas", "eventos", "ajustes"];
  const guarda = {
    ler(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    por(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
    tirar(k) { localStorage.removeItem(k); }
  };
  const ouvintes = [], avisa = () => ouvintes.forEach(f => f());
  const erro = t => Object.assign(new Error(t), { amigavel: true });

  // ---------- demonstração ----------
  const DEMO = "delci-demo-1";
  const demo = {
    async ler() { return guarda.ler(DEMO) || window.DELCI_EXEMPLO(); },
    async salvar(tab, o) {
      const d = await this.ler(), i = d[tab].findIndex(x => x.id === o.id);
      if (i < 0) d[tab].push(o); else d[tab][i] = Object.assign({}, d[tab][i], o);
      this.gravar(d); return o;
    },
    async apagar(tab, id) { const d = await this.ler(); d[tab] = d[tab].filter(x => x.id !== id); this.gravar(d); },
    gravar(d) { try { guarda.por(DEMO, d); } catch (e) { throw erro("O navegador ficou sem espaço para as fotos da demonstração. Use uma foto menor."); } avisa(); },
    foto: blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(erro("Não consegui ler a foto.")); r.readAsDataURL(blob); }),
    async entrar() { guarda.por("delci-demo-entrou", true); },
    async sair() { guarda.tirar("delci-demo-entrou"); },
    async entrou() { return !!guarda.ler("delci-demo-entrou"); },
    zerar() { guarda.tirar(DEMO); avisa(); }
  };

  // ---------- Supabase ----------
  const SES = "delci-sessao", COPIA = "delci-copia";
  let renovando = null;
  async function pede(caminho, op = {}) {
    let r;
    try { r = await fetch(base + caminho, op); } catch (e) { throw erro("Sem conexão com o banco de dados. Confira a internet e tente de novo."); }
    const t = await r.text(); let j = null;
    try { j = t ? JSON.parse(t) : null; } catch (e) { /* resposta sem JSON */ }
    if (!r.ok) throw Object.assign(erro(r.status === 401 || r.status === 403 ? "Seu acesso venceu ou não tem permissão. Entre de novo." : "O banco de dados recusou a gravação. Tente de novo."), { status: r.status, detalhe: j });
    return j;
  }
  const guardaSessao = s => guarda.por(SES, { token: s.access_token, renova: s.refresh_token, vence: Date.now() + (s.expires_in || 3600) * 1000 });
  async function token() {
    const s = guarda.ler(SES);
    if (!s) throw Object.assign(erro("Entre de novo para continuar."), { status: 401 });
    if (s.vence - Date.now() > 60000) return s.token;
    renovando = renovando || pede("/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: chave, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: s.renova }) })
      .then(guardaSessao, e => { if (e.status) guarda.tirar(SES); throw e.status ? Object.assign(erro("Entre de novo para continuar."), { status: 401 }) : e; }).finally(() => { renovando = null; });
    await renovando;
    return guarda.ler(SES).token;
  }
  const comToken = async mais => Object.assign({ apikey: chave, Authorization: "Bearer " + await token() }, mais);
  const banco = {
    async ler() {
      const r = await Promise.all(TABELAS.map(t => pede("/rest/v1/" + t + "?select=*&order=" + (t === "produtos" ? "ordem" : t === "eventos" ? "data.desc" : "id"), { headers: { apikey: chave }, cache: "no-store" })));
      const d = {}; TABELAS.forEach((t, i) => { d[t] = r[i]; });
      try { guarda.por(COPIA, d); } catch (e) { /* sem espaço: segue sem cópia */ }
      return d;
    },
    async salvar(tab, o) {
      const r = await pede("/rest/v1/" + tab + "?on_conflict=id", { method: "POST", headers: await comToken({ "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=representation" }), body: JSON.stringify(o) });
      avisa(); return r[0];
    },
    async apagar(tab, id) {
      const r = await pede("/rest/v1/" + tab + "?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: await comToken({ Prefer: "return=representation" }) });
      if (!r || !r.length) throw erro("Não foi possível apagar. Entre de novo e tente outra vez.");
      avisa();
    },
    async foto(blob) {
      const nome = Date.now() + "-" + Math.random().toString(36).slice(2, 8) + (blob.type === "image/webp" ? ".webp" : ".jpg");
      await pede("/storage/v1/object/fotos/" + nome, { method: "POST", headers: await comToken({ "Content-Type": blob.type, "cache-control": "max-age=31536000" }), body: blob });
      return base + "/storage/v1/object/public/fotos/" + nome;
    },
    async entrar(email, senha) {
      try { guardaSessao(await pede("/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: chave, "Content-Type": "application/json" }, body: JSON.stringify({ email, password: senha }) })); }
      catch (e) { throw e.status === 400 ? erro("E-mail ou senha não conferem.") : e.status === 429 ? erro("Muitas tentativas. Espere um minuto.") : e.status ? erro("Não consegui entrar. Confira a chave em config.js.") : e; }
    },
    // confere a senha atual entrando de novo; depois troca e tira os outros aparelhos
    async trocarSenha(atual, nova) {
      const quem = await pede("/auth/v1/user", { headers: await comToken() });
      try { guardaSessao(await pede("/auth/v1/token?grant_type=password", { method: "POST", headers: { apikey: chave, "Content-Type": "application/json" }, body: JSON.stringify({ email: quem.email, password: atual }) })); }
      catch (e) { throw e.status === 400 ? Object.assign(erro("A senha atual não confere."), { qual: "atual" }) : e.status === 429 ? erro("Muitas tentativas. Espere um minuto.") : e; }
      try { await pede("/auth/v1/user", { method: "PUT", headers: await comToken({ "Content-Type": "application/json" }), body: JSON.stringify({ password: nova, current_password: atual }) }); }
      catch (e) { const c = (e.detalhe || {}).error_code; throw c === "same_password" ? Object.assign(erro("A nova senha precisa ser diferente da atual."), { qual: "nova" }) : c === "weak_password" ? Object.assign(erro("Essa senha é fácil de adivinhar. Use uma maior, com letras e números."), { qual: "nova" }) : e.status ? erro("Não consegui trocar a senha. Tente de novo.") : e; }
      try { await pede("/auth/v1/logout?scope=others", { method: "POST", headers: await comToken() }); return true; } catch (e) { return false; }
    },
    async sair() { try { await pede("/auth/v1/logout", { method: "POST", headers: await comToken() }); } catch (e) { /* sai daqui mesmo assim */ } guarda.tirar(SES); },
    async entrou() { if (!guarda.ler(SES)) return false; try { await token(); return true; } catch (e) { return !e.status; } },
    copia: () => guarda.ler(COPIA)
  };

  addEventListener("storage", e => { if (e.key === DEMO) avisa(); });
  const alvo = real ? banco : demo;
  window.Banco = {
    real, aoMudar: f => ouvintes.push(f), ler: () => alvo.ler(), salvar: (t, o) => alvo.salvar(t, o), apagar: (t, i) => alvo.apagar(t, i), foto: b => alvo.foto(b),
    entrar: (e, s) => alvo.entrar(e, s), sair: () => alvo.sair(), entrou: () => alvo.entrou(), trocarSenha: real ? (a, n) => banco.trocarSenha(a, n) : null, copia: () => real ? banco.copia() : null, zerar: () => demo.zerar()
  };

  // ---------- ajudas usadas no site, no painel e na TV ----------
  const FUSO = "America/Sao_Paulo";
  const agora = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: FUSO, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { data: p.year + "-" + p.month + "-" + p.day, hora: p.hour + ":" + p.minute };
  };
  const somaDia = (d, n) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const diaSemana = d => new Date(d + "T12:00:00Z").getUTCDay();
  const NOMES = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const hora = h => h.replace(/^0/, "").replace(":00", "h").replace(":", "h");
  const turnos = (loja, ajustes, d) => {
    if (((ajustes && ajustes.fechados) || []).some(f => f.data === d)) return [];
    const h = loja.horarios || {}, n = diaSemana(d);
    return (n === 0 ? h.domingo : n === 6 ? h.sabado : h.semana) || [];
  };
  window.U = {
    agora, somaDia, hora, turnos,
    dinheiro: v => v === null || v === undefined || v === "" ? "" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }),
    data: d => new Date(d + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC", day: "numeric", month: "long" }),
    emDestaque(p, hoje) { hoje = hoje || agora().data; return !!p.destaque && (!p.destaque_inicio || p.destaque_inicio <= hoje) && (!p.destaque_fim || p.destaque_fim >= hoje); },
    preco: p => window.U.emDestaque(p) && p.preco_destaque !== null && p.preco_destaque !== undefined && p.preco_destaque !== "" ? p.preco_destaque : p.preco,
    onde: p => !p.disponivel ? "Acabou por hoje" : p.loja1 && p.loja2 ? "Tem nas duas lojas" : p.loja1 ? "Só na loja 1" : p.loja2 ? "Só na loja 2" : "Fora das lojas",
    aberta(loja, ajustes) {
      const a = agora(), t = turnos(loja, ajustes, a.data), j = t.find(x => x[0] <= a.hora && a.hora < x[1]);
      if (j) return { sim: true, texto: "Aberta agora, até as " + hora(j[1]) };
      const p = t.find(x => x[0] > a.hora);
      if (p) return { sim: false, texto: "Fechada agora, abre às " + hora(p[0]) };
      for (let i = 1; i < 15; i++) { const d = somaDia(a.data, i), q = turnos(loja, ajustes, d); if (q.length) return { sim: false, texto: "Fechada, abre " + (i === 1 ? "amanhã" : i < 7 ? NOMES[diaSemana(d)] : "dia " + d.slice(8) + "/" + d.slice(5, 7)) + " às " + hora(q[0][0]) }; }
      return { sim: false, texto: "Fechada" };
    },
    imagem: u => /^(https:\/\/|data:image\/(webp|jpeg|png);|img\/)/.test(u || "") ? u : "",
    link: u => /^https:\/\//.test(u || "") ? u : "",
    el(tag, at, ...filhos) {
      const e = document.createElement(tag);
      for (const k in at || {}) { const v = at[k]; if (v === null || v === undefined || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "class") e.className = v; else e.setAttribute(k, v === true ? "" : v); }
      e.append(...filhos.flat(Infinity).filter(f => f !== null && f !== undefined && f !== false)); return e;
    }
  };
})();