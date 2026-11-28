(function () {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  let notice = "";

  ElMerka.mount("");

  function sellerBlock(seller) {
    const verified = seller.verified ? '<span class="badge badge-ok">Verificado</span>' : "";
    return (
      '<div class="seller">' +
      '<span class="avatar" aria-hidden="true">' +
      ElMerka.escape(ElMerka.initials(seller.name)) +
      "</span>" +
      "<div>" +
      '<p class="seller-name">' +
      ElMerka.escape(seller.name) +
      verified +
      "</p>" +
      '<p class="meta stars-inline" aria-label="' +
      Number(seller.rating).toFixed(1) +
      ' de 5">' +
      ElMerka.stars(seller.rating) +
      " <span>" +
      Number(seller.rating).toFixed(1) +
      " · " +
      seller.sales +
      " ventas</span></p>" +
      "</div></div>"
    );
  }

  function render() {
    const main = document.getElementById("main");
    const listing = ElMerka.getListing(id);
    if (!listing) {
      document.title = "Anuncio no encontrado — ElMerka";
      main.innerHTML =
        '<div class="wrap page"><p class="back"><a href="catalogo.html">Explorar</a></p>' +
        "<h1>No encontramos ese anuncio</h1>" +
        '<p><a class="btn btn-primary" href="catalogo.html">Volver al catálogo</a></p></div>';
      return;
    }

    document.title = listing.title + " — ElMerka";
    const seller = listing.seller;
    const badges = [
      '<span class="badge' +
        (listing.modality === "subasta" ? " badge-auction" : "") +
        '">' +
        ElMerka.escape(ElMerka.modalityLabel(listing.modality)) +
        "</span>",
      '<span class="badge">' + ElMerka.escape(ElMerka.conditionLabel(listing.condition)) + "</span>",
    ];
    if (listing.userCreated) badges.push('<span class="badge">Tu anuncio</span>');
    if (seller.verified) badges.push('<span class="badge badge-ok">Verificado</span>');

    let buy = "";
    if (listing.modality === "subasta") {
      const minRaise = listing.minRaise || 1;
      const min = Number(listing.bid) + minRaise;
      buy =
        '<form id="bid-form" class="bid-form" novalidate>' +
        '<p class="kicker">Puja actual</p>' +
        '<p class="price-lg">' +
        ElMerka.money(listing.bid) +
        "</p>" +
        '<p class="meta">Mínima ' +
        ElMerka.money(min) +
        " · Termina en " +
        ElMerka.escape(listing.endsIn || "2 días") +
        "</p>" +
        sellerBlock(seller) +
        "<label>Tu puja (USD)" +
        '<input name="amount" type="number" min="' +
        min +
        '" step="0.01" inputmode="decimal" required>' +
        "</label>" +
        '<button class="btn btn-primary" type="submit">Pujar</button>' +
        (notice ? '<p class="ok-note" role="status">' + ElMerka.escape(notice) + "</p>" : "") +
        '<p id="bid-error" class="form-error" role="alert"></p>' +
        '<p class="hint">La puja solo se guarda en este navegador. No se cobra.</p>' +
        "</form>";
    } else {
      buy =
        '<p class="kicker">Precio fijo</p>' +
        '<p class="price-lg">' +
        ElMerka.money(listing.price) +
        "</p>" +
        '<p class="meta">Envío a domicilio en los 14 departamentos</p>' +
        sellerBlock(seller) +
        '<button class="btn btn-primary" type="button" id="buy-now">Compra ya</button>' +
        '<p class="hint">El pago queda retenido hasta que confirmes la entrega. En este prototipo no se cobra.</p>';
    }

    main.innerHTML =
      '<div class="wrap page">' +
      '<p class="back"><a href="catalogo.html">Explorar</a></p>' +
      '<article class="product">' +
      '<div class="gallery">' +
      ElMerka.media(listing, listing.title) +
      "</div>" +
      "<div>" +
      '<div class="buybox">' +
      '<p class="card-badges">' +
      badges.join("") +
      "</p>" +
      "<h1>" +
      ElMerka.escape(listing.title) +
      "</h1>" +
      '<p class="meta">' +
      ElMerka.escape(ElMerka.categoryName(listing.category)) +
      " · " +
      ElMerka.escape(listing.department) +
      "</p>" +
      buy +
      "</div>" +
      '<div class="product-copy">' +
      "<h2>Descripción</h2>" +
      '<p class="description">' +
      ElMerka.escape(listing.description) +
      "</p>" +
      '<p class="hint">El vendedor prepara el paquete. ElMerka coordina la guía y el mensajero.</p>' +
      "</div></div></article></div>";

    const buyNow = document.getElementById("buy-now");
    if (buyNow) {
      buyNow.addEventListener("click", function () {
        openConfirm(listing);
      });
    }

    const bidForm = document.getElementById("bid-form");
    if (bidForm) {
      bidForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const amount = Number(bidForm.amount.value);
        const min = Number(listing.bid) + (listing.minRaise || 1);
        const error = document.getElementById("bid-error");
        if (!Number.isFinite(amount) || amount < min) {
          error.textContent = "La puja mínima es " + ElMerka.money(min) + ".";
          return;
        }
        ElMerka.placeBid(listing.id, amount);
        notice = "Puja registrada en este navegador.";
        render();
      });
    }
  }

  function openConfirm(listing) {
    const dialog = document.getElementById("confirm-dialog");
    dialog.innerHTML =
      '<h2 id="confirm-title">Confirmar Pago Seguro</h2>' +
      "<p>Vas a pagar <strong>" +
      ElMerka.money(listing.price) +
      "</strong> por <strong>" +
      ElMerka.escape(listing.title) +
      "</strong>. El dinero queda retenido hasta que confirmes la recepción.</p>" +
      '<p class="hint">Esto es un prototipo. No se cobra nada y no hay un envío real.</p>' +
      '<p id="pay-error" class="form-error" role="alert"></p>' +
      '<div class="actions">' +
      '<button type="button" class="btn btn-primary" id="do-pay">Pagar y retener</button>' +
      '<button type="button" class="btn btn-ghost" id="cancel-pay">Cancelar</button>' +
      "</div>";
    dialog.showModal();
    dialog.querySelector("#cancel-pay").addEventListener("click", function () {
      dialog.close();
    });
    dialog.querySelector("#do-pay").addEventListener("click", function () {
      try {
        const order = ElMerka.createOrder(listing);
        location.href = "pedido.html?id=" + encodeURIComponent(order.id);
      } catch (err) {
        document.getElementById("pay-error").textContent =
          "No se pudo guardar el pedido en este navegador.";
      }
    });
    dialog.onclick = function (event) {
      if (event.target === dialog) dialog.close();
    };
  }

  render();
})();
