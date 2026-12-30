// Dados de exemplo da demonstração. Preços fictícios.
// Endereços e horários vieram do Instagram e do Google em dezembro de 2026; confirmar com a loja.
window.DELCI_EXEMPLO = function () {
  const dia = n => new Date(Date.now() + n * 864e5).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const p = (id, categoria, nome, preco, unidade, descricao, foto, mais) => Object.assign({
    id, categoria, nome, preco, unidade, descricao, foto: foto ? "img/" + foto + ".webp" : "", loja1: true, loja2: true,
    disponivel: true, encomenda: false, destaque: false, preco_destaque: null, destaque_texto: "", destaque_inicio: null, destaque_fim: null, ordem: 0
  }, mais);
  const produtos = [
    p("cuca-linguica", "Cucas", "Cuca de linguiça", 28, "unidade", "Massa macia, linguiça e farofa por cima.", "linguica", { encomenda: true, destaque: true, preco_destaque: 25, destaque_texto: "Doce com salgado, do jeito daqui", destaque_fim: dia(5) }),
    p("cuca-uva", "Cucas", "Cuca de uva", 26, "unidade", "Uva inteira e farofa crocante.", "uva", { encomenda: true, destaque: true, destaque_texto: "Boa para o café da tarde", destaque_fim: dia(5) }),
    p("cuca-banana", "Cucas", "Cuca de banana", 24, "unidade", "Banana, canela e farofa.", "banana", { encomenda: true }),
    p("cuca-chocolate", "Cucas", "Cuca de chocolate", 27, "unidade", "Recheio e farofa de chocolate.", "chocolate", { encomenda: true, loja2: false }),
    p("cuca-doce", "Cucas", "Cuca de doce de leite com coco", 28, "unidade", "Doce de leite cremoso e coco.", "doce", { encomenda: true, disponivel: false }),
    p("panetone", "Padaria", "Panetone da casa", 32, "unidade", "Frutas cristalizadas e uva-passa.", "panetone", { encomenda: true, destaque: true, preco_destaque: 27.9, destaque_texto: "Últimas fornadas da temporada", destaque_fim: dia(3) }),
    p("pao-caseiro", "Padaria", "Pão caseiro", 14, "unidade", "Casca dourada e miolo macio.", "pao", { destaque: true, destaque_texto: "Leve um para o café", destaque_fim: dia(5) }),
    p("pao-frances", "Padaria", "Pão francês", 16.9, "kg", "Várias fornadas por dia.", ""),
    p("sonho", "Padaria", "Sonho", 7, "unidade", "Recheado e passado no açúcar.", "", { loja2: false }),
    p("bolo-chocolate", "Bolos e tortas", "Bolo de chocolate", 38, "unidade", "Calda de chocolate e granulado.", "bolo", { encomenda: true }),
    p("torta-morango", "Bolos e tortas", "Torta de morango", 89, "unidade", "Creme e morangos. Peça com antecedência.", "torta", { encomenda: true }),
    p("chimia", "Armazém", "Chimia colonial", 15, "pote", "Para passar no pão.", ""),
    p("erva-mate", "Armazém", "Erva-mate", 18, "kg", "Para o chima de todo dia.", ""),
    p("refrigerante", "Armazém", "Refrigerante 2 litros", 11, "garrafa", "Gelado.", "")
  ];
  produtos.forEach((x, i) => { x.ordem = i + 1; });
  const semana = [["08:00", "13:00"], ["15:00", "20:00"]], semana2 = [["08:00", "13:00"], ["14:30", "20:00"]];
  return {
    produtos,
    lojas: [
      { id: 1, nome: "Loja 1, Amaral Ribeiro", endereco: "Rua Visconde do Cairu, 363", cidade: "Sapiranga, RS", whatsapp: "", mapa: "https://www.google.com/maps/search/?api=1&query=Mini+Super+Delci+Rua+Visconde+do+Cairu+363+Sapiranga", horarios: { semana, sabado: semana, domingo: [] } },
      { id: 2, nome: "Loja 2, General Osório", endereco: "Rua General Osório, 103, sala 3", cidade: "Sapiranga, RS", whatsapp: "", mapa: "https://www.google.com/maps/search/?api=1&query=Mini+Super+Delci+02+Rua+General+Osorio+103+Sapiranga", horarios: { semana: semana2, sabado: semana2, domingo: [] } }
    ],
    eventos: [
      { id: "festa-rua", titulo: "Festa na rua da Delci", data: "2026-11-28", texto: "A Visconde do Cairu fechou de uma quadra a outra para receber os amigos e clientes.", foto: "" },
      { id: "halloween", titulo: "Halloween da padaria", data: "2026-10-31", texto: "Festa à fantasia na frente da loja, a partir das 16h.", foto: "" }
    ],
    ajustes: [{
      id: 1, aviso: "Encomende sua cuca e retire na loja que preferir.", aviso_ativo: true, fechados: [],
      sobre_titulo: "O nome na placa é de uma pessoa de verdade",
      sobre_texto: "A Delci tem padaria, armazém, uma Kombi e até uma banda com o nome dela. Este espaço é para a história da família, contada por quem está atrás do balcão.",
      sobre_foto: ""
    }]
  };
};