// ACHADOS DIGITAIS — Etapa 2: renderiza produtos reais + animações leves.
(function () {
  "use strict";
  var grade = document.getElementById("grade-produtos");
  var produtos = window.PRODUTOS || [];
  var reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var temMouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  var ligarCard = function () {};
  // ----- Etapa 4: pesquisa, filtros, ordenação (sem recarregar) -----
  var estado = { busca: "", categoria: "Todas", formato: "Todos", ordem: "relevancia" };
  var FORMATOS = ["Todos", "Cursos", "Ebooks", "Receitas", "Ferramentas digitais"];

  function escapar(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function linkSeguro(u) {
    return /^https:\/\/(pay\.kiwify\.com\.br|kiwify\.app)\//.test(u || "") ? u : "#";
  }
  function normalizar(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function grupoFormato(p) {
    var f = normalizar(p.formato);
    if (f.indexOf("curso") === 0) return "Cursos";
    if (f.indexOf("ebook") === 0) return "Ebooks";
    if (f.indexOf("receita") === 0) return "Receitas";
    return "Ferramentas digitais";
  }
  function precoNumero(p) {
    var m = /([0-9]+(?:\.[0-9]{3})*),([0-9]{2})/.exec(p.preco || "");
    return m ? parseFloat(m[1].replace(/\./g, "") + "." + m[2]) : null;
  }
  function ativos() { return produtos.filter(function (p) { return p.ativo !== false; }); }
  function categorias() {
    var vistas = [];
    ativos().forEach(function (p) { if (vistas.indexOf(p.categoria) < 0) vistas.push(p.categoria); });
    return ["Todas"].concat(vistas);
  }
  function contar(campo, valor) {
    if (valor === "Todas" || valor === "Todos") return ativos().length;
    return ativos().filter(function (p) {
      return campo === "categoria" ? p.categoria === valor : grupoFormato(p) === valor;
    }).length;
  }

  function criarCard(p, indice) {
    var card = document.createElement("article");
    card.className = "card entrando";
    card.style.animationDelay = (indice * 0.07) + "s";
    var textoSelo = p.destaque ? "★ Destaque" : p.selo;
    var seloExtra = textoSelo ? '<span class="selo-extra">' + escapar(textoSelo) + "</span>" : "";
    var nota = p.notaPreco ? '<p class="card-nota">' + escapar(p.notaPreco) + "</p>" : "";
    card.innerHTML =
      '<div class="card-capa"><img src="' + escapar(p.imagem) + '" alt="' + escapar(p.alt) + '" loading="lazy" width="800" height="800">' +
      '<span class="selo-formato">' + escapar(p.formato) + "</span>" + seloExtra + "</div>" +
      '<div class="card-corpo">' +
      '<p class="card-cat">' + escapar(p.categoria) + "</p>" +
      "<h3>" + escapar(p.nome) + "</h3>" +
      '<p class="card-desc">' + escapar(p.descricao) + "</p>" +
      '<p class="card-preco">' + escapar(p.preco) + "</p>" + nota +
      '<a class="card-botao" href="' + escapar(linkSeguro(p.link)) + '" target="_blank" rel="noopener sponsored">Ver na página oficial</a>' +
      "</div>";
    return card;
  }

  function filtrar() {
    var termo = normalizar(estado.busca.trim());
    var lista = ativos().filter(function (p) {
      if (estado.categoria !== "Todas" && p.categoria !== estado.categoria) return false;
      if (estado.formato !== "Todos" && grupoFormato(p) !== estado.formato) return false;
      if (termo) {
        var texto = normalizar(p.nome + " " + escapar(p.descricao) + " " + escapar(p.categoria) + " " + p.formato);
        if (texto.indexOf(termo) < 0) return false;
      }
      return true;
    });
    if (estado.ordem === "menor-preco" || estado.ordem === "maior-preco") {
      var sinal = estado.ordem === "menor-preco" ? 1 : -1;
      lista = lista.slice().sort(function (a, b) {
        var pa = precoNumero(a), pb = precoNumero(b);
        if (pa === null) return 1;
        if (pb === null) return -1;
        return (pa - pb) * sinal;
      });
    } else if (estado.ordem === "relevancia") {
      lista = lista.slice().sort(function (a, b) {
        return (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0);
      });
    } else if (estado.ordem === "nome") {
      lista = lista.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
    }
    return lista;
  }

  function renderizar() {
    var lista = filtrar();
    grade.innerHTML = "";
    lista.forEach(function (p, i) {
      var card = criarCard(p, i);
      grade.appendChild(card);
      ligarCard(card);
    });
    document.getElementById("sem-resultados").hidden = lista.length > 0;
    var contagem = document.getElementById("contagem-resultados");
    contagem.innerHTML = lista.length === 1
      ? "<strong>1</strong> produto encontrado"
      : "<strong>" + lista.length + "</strong> produtos encontrados";
    var filtrando = estado.busca.trim() || estado.categoria !== "Todas" ||
      estado.formato !== "Todos" || estado.ordem !== "relevancia";
    document.getElementById("limpar-filtros").hidden = !filtrando;
    document.querySelectorAll("#chips-categoria .chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.dataset.valor === estado.categoria ? "true" : "false");
    });
    document.querySelectorAll("#chips-formato .chip").forEach(function (chip) {
      chip.setAttribute("aria-pressed", chip.dataset.valor === estado.formato ? "true" : "false");
    });
  }

  function montarChips(id, valores, campo) {
    var caixa = document.getElementById(id);
    valores.forEach(function (valor) {
      var chip = document.createElement("button");
      chip.type = "button";
      chip.className = "chip";
      chip.dataset.valor = valor;
      var total = contar(campo, valor);
      chip.innerHTML = escapar(valor) + '<span class="contador">' + total + "</span>";
      if (total === 0) {
        chip.disabled = true;
        chip.title = "Ainda sem produto real neste formato";
      }
      chip.addEventListener("click", function () {
        estado[campo] = valor;
        renderizar();
      });
      caixa.appendChild(chip);
    });
  }
  montarChips("chips-categoria", categorias(), "categoria");
  montarChips("chips-formato", FORMATOS, "formato");

  document.getElementById("busca").addEventListener("input", function (ev) {
    estado.busca = ev.target.value;
    renderizar();
  });
  document.getElementById("ordenar").addEventListener("change", function (ev) {
    estado.ordem = ev.target.value;
    renderizar();
  });
  function limpar() {
    estado = { busca: "", categoria: "Todas", formato: "Todos", ordem: "relevancia" };
    document.getElementById("busca").value = "";
    document.getElementById("ordenar").value = "relevancia";
    renderizar();
  }
  document.getElementById("limpar-filtros").addEventListener("click", limpar);
  document.getElementById("vazio-limpar").addEventListener("click", limpar);

  // Seção de categorias derivada dos dados: só categoria com produto ativo.
  (function montarSecaoCategorias() {
    var gradeCat = document.getElementById("categorias-grade");
    if (!gradeCat) return;
    var icones = { "Beleza e Estética": "✿", "Culinária": "♨", "Artesanato": "✂",
      "Inteligência Artificial": "✦", "Marketing Digital": "▲", "Educação e Carreira": "▤",
      "Saúde e Bem-estar": "♥", "Finanças e Negócios": "◆", "Tecnologia": "⬢",
      "Outros produtos digitais": "●" };
    gradeCat.innerHTML = "";
    categorias().slice(1).forEach(function (nome) {
      var total = contar("categoria", nome);
      var a = document.createElement("a");
      a.className = "categoria revelar visivel";
      a.href = "#produtos";
      a.dataset.cat = nome;
      a.innerHTML = '<span class="cat-icone" aria-hidden="true">' + escapar(icones[nome] || "◆") +
        "</span><strong>" + nome + "</strong><small>" + total +
        (total === 1 ? " produto" : " produtos") + "</small>";
      gradeCat.appendChild(a);
    });
  })();

  // Cartões de categoria da seção superior aplicam o filtro de verdade.
  document.querySelectorAll(".categoria").forEach(function (el) {
    el.addEventListener("click", function () {
      estado.categoria = el.dataset.cat;
      renderizar();
    });
  });


  // Entrada suave ao rolar (celular e computador). Também revela o que já
  // ficou acima da tela num salto rápido, para nada ficar invisível.
  var alvos = Array.prototype.slice.call(document.querySelectorAll(".revelar"));
  if (reduzMovimento) {
    alvos.forEach(function (el) { el.classList.add("visivel"); });
  } else {
    var verificar = function () {
      var limite = window.innerHeight * 0.94;
      alvos = alvos.filter(function (el) {
        if (el.getBoundingClientRect().top < limite) {
          el.classList.add("visivel");
          return false;
        }
        return true;
      });
      if (!alvos.length) window.removeEventListener("scroll", verificar);
    };
    window.addEventListener("scroll", verificar, { passive: true });
    window.addEventListener("resize", verificar);
    verificar();
  }

  // Cabeçalho ganha sombra ao rolar (só classe, sem custo de animação).
  var topo = document.querySelector(".topo");
  window.addEventListener("scroll", function () {
    topo.classList.toggle("rolou", window.scrollY > 24);
  }, { passive: true });

  if (!reduzMovimento) {
    // Hero: paralaxe em camadas seguindo o mouse, suavizada por quadro.
    var hero = document.querySelector(".hero");
    if (temMouse && hero) {
      var alvoX = 0, alvoY = 0, atualX = 0, atualY = 0, quadro = null;
      var suavizar = function () {
        atualX += (alvoX - atualX) * 0.08;
        atualY += (alvoY - atualY) * 0.08;
        hero.style.setProperty("--mx", atualX.toFixed(3));
        hero.style.setProperty("--my", atualY.toFixed(3));
        if (Math.abs(alvoX - atualX) > 0.001 || Math.abs(alvoY - atualY) > 0.001) {
          quadro = requestAnimationFrame(suavizar);
        } else { quadro = null; }
      };
      var pedirQuadro = function () { if (!quadro) quadro = requestAnimationFrame(suavizar); };
      hero.addEventListener("pointermove", function (ev) {
        var r = hero.getBoundingClientRect();
        alvoX = ((ev.clientX - r.left) / r.width - 0.5) * 2;
        alvoY = ((ev.clientY - r.top) / r.height - 0.5) * 2;
        pedirQuadro();
      });
      hero.addEventListener("pointerleave", function () { alvoX = 0; alvoY = 0; pedirQuadro(); });
    }

    // Pausa a flutuação quando o hero sai da tela ou a aba fica oculta:
    // economia real de bateria/processador em celular simples.
    if (hero && "IntersectionObserver" in window) {
      new IntersectionObserver(function (entradas) {
        hero.classList.toggle("pausado", !entradas[0].isIntersecting || document.hidden);
      }).observe(hero);
      document.addEventListener("visibilitychange", function () {
        hero.classList.toggle("pausado", document.hidden);
      });
    }

    // Cards: inclinação 3D + brilho seguindo o ponteiro, com suavização.
    ligarCard = function (card) {
      var tx = 0, ty = 0, cx = 0, cy = 0, raf = null, dentro = false;
      var aplicar = function () {
        cx += (tx - cx) * 0.14;
        cy += (ty - cy) * 0.14;
        var elevacao = dentro ? -7 : 0;
        card.style.transform =
          "translateY(" + elevacao + "px) rotateX(" + (-cy * 7).toFixed(2) +
          "deg) rotateY(" + (cx * 9).toFixed(2) + "deg)";
        card.style.setProperty("--tilt-x", cx.toFixed(3));
        card.style.setProperty("--tilt-y", cy.toFixed(3));
        if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
          raf = requestAnimationFrame(aplicar);
        } else {
          raf = null;
          if (!dentro) card.style.transform = "";
        }
      };
      var pedir = function () { if (!raf) raf = requestAnimationFrame(aplicar); };
      var mover = function (clientX, clientY) {
        var r = card.getBoundingClientRect();
        var px = (clientX - r.left) / r.width;
        var py = (clientY - r.top) / r.height;
        tx = px - 0.5; ty = py - 0.5;
        card.style.setProperty("--brilho-x", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--brilho-y", (py * 100).toFixed(1) + "%");
        pedir();
      };
      if (temMouse) {
        card.addEventListener("pointerenter", function (ev) {
          if (ev.pointerType === "touch") return;
          dentro = true;
          card.classList.add("ativo");
          card.style.transition = "box-shadow .35s ease, border-color .35s ease";
        });
        card.addEventListener("pointermove", function (ev) {
          if (ev.pointerType !== "touch") mover(ev.clientX, ev.clientY);
        });
        card.addEventListener("pointerleave", function (ev) {
          if (ev.pointerType === "touch") return;
          dentro = false; tx = 0; ty = 0;
          card.classList.remove("ativo");
          pedir();
        });
      }
      {
        // Toque: acende o brilho onde o dedo encostou e eleva o
        // card, sem travar a rolagem (listeners passivos).
        card.addEventListener("touchstart", function (ev) {
          dentro = true;
          card.classList.add("ativo");
          card.style.transition = "box-shadow .35s ease, border-color .35s ease";
          var t = ev.touches[0];
          mover(t.clientX, t.clientY);
        }, { passive: true });
        ["touchend", "touchcancel"].forEach(function (tipo) {
          card.addEventListener(tipo, function () {
            dentro = false; tx = 0; ty = 0;
            card.classList.remove("ativo");
            pedir();
          }, { passive: true });
        });
      }
    };
  }

  renderizar();
})();
