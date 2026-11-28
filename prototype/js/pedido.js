(function () {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");

  ElMerka.mount("");

  function statusBadge(status) {
    if (status === "liberado") return '<span class="badge badge-done">Pago liberado</span>';
    if (status === "reclamo") return '<span class="badge badge-hold">Reclamo en revisión</span>';
    return '<span class="badge badge-hold">Pago retenido</span>';
  }

  function stars(order) {
    let html = '<div class="stars" role="group" aria-label="Calificación">';
    for (let value = 1; value <= 5; value += 1) {
      const pressed = order.rating != null && value <= order.rating;
      html +=
        '<button type="button" data-star="' +
        value +
        '" aria-pressed="' +
        pressed +
        '" aria-label="' +
        value +
        ' de 5">' +
        (pressed ? "★" : "☆") +
        "</button>";
    }
    html += "</div>";
    return html;
  }

  function render() {
    const main = document.getElementById("main");
    const order = ElMerka.getOrder(id);
    if (!order) {
      document.title = "Pedido — ElMerka";
      main.innerHTML =
        '<div class="wrap page"><h1>No hay un pedido para mostrar</h1>' +
        "<p>El Pago Seguro aparece cuando confirmas una compra de demostración.</p>" +
        '<p><a class="btn btn-primary" href="catalogo.html">Ver anuncios</a></p></div>';
      return;
    }

    document.title = order.title + " — Pedido ElMerka";
    const steps = [
      {
        state: "done",
        title: "Pago retenido",
        text:
          "Pagaste " +
          ElMerka.money(order.price) +
          ". El dinero queda en custodia y todavía no es del vendedor.",
      },
      {
        state: "done",
        title: "Guía " + order.tracking,
        text: "Guía de demostración. En el producto real, el mensajero recogería el paquete en casa del vendedor.",
      },
      {
        state: order.status === "en_camino" ? "current" : "done",
        title: "En camino",
        text:
          order.status === "en_camino"
            ? "El envío figura en camino hacia tu dirección."
            : "El paquete figura como entregado para cerrar la operación.",
      },
    ];

    if (order.status === "liberado") {
      steps.push({
        state: "done",
        title: "Pago liberado",
        text: "Confirmaste la recepción. El vendedor recibe el dinero, menos la comisión.",
      });
    }
    if (order.status === "reclamo") {
      steps.push({
        state: "current",
        title: "Reclamo en revisión",
        text: "Reportaste que el producto no es conforme. Soporte lo revisa dentro de 48 horas y el pago sigue retenido.",
      });
    }

    const timeline = steps
      .map(function (step) {
        return (
          '<li class="' +
          step.state +
          '"><h3>' +
          ElMerka.escape(step.title) +
          "</h3><p>" +
          ElMerka.escape(step.text) +
          "</p></li>"
        );
      })
      .join("");

    let aside = "";
    if (order.status === "en_camino") {
      aside =
        '<div class="panel">' +
        "<h2>¿Llegó como se anunció?</h2>" +
        "<p>Tienes 48 horas después de la entrega para reclamar si el artículo no coincide.</p>" +
        '<div class="actions">' +
        '<button type="button" class="btn btn-primary" id="confirm-receipt">Confirmar recepción</button>' +
        '<button type="button" class="btn btn-ghost" id="open-claim">Presentar reclamo</button>' +
        "</div></div>";
    } else if (order.status === "liberado") {
      const commission = order.price * ElMerka.LAUNCH_RATE;
      const net = order.price - commission;
      aside =
        '<div class="commission">' +
        "<h2>Venta completada</h2>" +
        "<dl>" +
        "<dt>Precio de la venta</dt><dd>" +
        ElMerka.money(order.price) +
        "</dd>" +
        "<dt>Comisión de lanzamiento (5 %)</dt><dd>" +
        ElMerka.money(commission) +
        "</dd>" +
        "<dt>El vendedor recibe</dt><dd>" +
        ElMerka.money(net) +
        "</dd>" +
        "</dl>" +
        '<p class="hint">Después de 90 días la comisión general es 10 %.</p>' +
        "</div>" +
        '<div class="panel">' +
        "<h2>Califica al vendedor</h2>" +
        "<p>La reputación se basa en transacciones cerradas.</p>" +
        stars(order) +
        (order.rating != null
          ? '<p class="ok-note">Tu calificación: ' + order.rating + " de 5.</p>"
          : "") +
        "</div>";
    } else {
      aside =
        '<div class="claim">' +
        "<h2>Reclamo recibido</h2>" +
        "<p>Soporte lo revisa dentro de 48 horas. El pago sigue retenido y no se libera al vendedor.</p>" +
        "</div>";
    }

    const listing = ElMerka.getListing(order.listingId);
    const mediaItem = listing || { category: order.category, title: order.title };

    main.innerHTML =
      '<div class="wrap page">' +
      '<p class="back"><a href="producto.html?id=' +
      encodeURIComponent(order.listingId) +
      '">Volver al anuncio</a></p>' +
      '<div class="order-layout">' +
      "<div>" +
      statusBadge(order.status) +
      "<h1>" +
      ElMerka.escape(order.title) +
      "</h1>" +
      '<p class="meta">' +
      ElMerka.escape(order.sellerName) +
      " · " +
      ElMerka.escape(order.department) +
      " · " +
      ElMerka.money(order.price) +
      "</p>" +
      '<ol class="timeline">' +
      timeline +
      "</ol></div>" +
      '<div class="order-block">' +
      '<div class="order-media">' +
      ElMerka.media(mediaItem, order.title) +
      "</div>" +
      aside +
      "</div></div></div>";

    const confirmBtn = document.getElementById("confirm-receipt");
    if (confirmBtn) {
      confirmBtn.addEventListener("click", function () {
        ElMerka.updateOrder(order.id, { status: "liberado" });
        render();
      });
    }
    const claimBtn = document.getElementById("open-claim");
    if (claimBtn) {
      claimBtn.addEventListener("click", function () {
        ElMerka.updateOrder(order.id, { status: "reclamo" });
        render();
      });
    }
    document.querySelectorAll("[data-star]").forEach(function (button) {
      button.addEventListener("click", function () {
        ElMerka.updateOrder(order.id, { rating: Number(button.getAttribute("data-star")) });
        render();
      });
    });
  }

  render();
})();
