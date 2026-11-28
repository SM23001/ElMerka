(function () {
  const form = document.getElementById("publicar");
  const preview = document.getElementById("preview");
  const error = document.getElementById("publicar-error");
  const amountCaption = document.getElementById("amount-caption");
  let photo = "";

  ElMerka.mount("publicar");
  ElMerka.fillSelect(form.categoria, ElMerka.categories, "Elige una categoría");
  ElMerka.fillSelect(form.departamento, ElMerka.departments, "Elige un departamento");

  function draft() {
    const modality = form.modalidad.value === "subasta" ? "subasta" : "fijo";
    const amount = Number(form.amount.value);
    return {
      id: "preview",
      title: form.titulo.value.trim() || "Tu anuncio",
      category: form.categoria.value || "tecnologia",
      condition: form.condicion.value || "usado",
      department: form.departamento.value || "San Salvador",
      description: form.descripcion.value.trim(),
      modality: modality,
      price: modality === "fijo" ? amount || 0 : null,
      bid: modality === "subasta" ? amount || 0 : null,
      seller: { name: "Tú (prototipo)", rating: 5, sales: 0, verified: false },
      featured: form.destacar.checked,
      image: photo,
      userCreated: true,
    };
  }

  function syncLabel() {
    amountCaption.textContent = form.modalidad.value === "subasta" ? "Puja inicial (USD)" : "Precio (USD)";
  }

  function refresh() {
    syncLabel();
    preview.innerHTML = ElMerka.card(draft(), { link: false });
  }

  form.foto.addEventListener("change", function () {
    const file = form.foto.files && form.foto.files[0];
    error.textContent = "";
    if (!file) {
      photo = "";
      refresh();
      return;
    }
    if (!file.type.startsWith("image/")) {
      photo = "";
      error.textContent = "Elige una imagen.";
      refresh();
      return;
    }
    ElMerka.resizeImage(file)
      .then(function (dataUrl) {
        photo = dataUrl;
        refresh();
      })
      .catch(function () {
        photo = "";
        error.textContent = "No se pudo leer la foto. Puedes publicar sin imagen.";
        refresh();
      });
  });

  form.addEventListener("input", refresh);
  form.addEventListener("change", refresh);

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    error.textContent = "";
    const amount = Number(form.amount.value);
    if (!Number.isFinite(amount) || amount <= 0) {
      error.textContent = "Escribe un precio mayor que cero.";
      return;
    }
    const item = draft();
    const modality = item.modality;
    const listing = {
      id: "usr-" + Date.now().toString(36),
      title: form.titulo.value.trim(),
      category: form.categoria.value,
      condition: form.condicion.value,
      department: form.departamento.value,
      description: form.descripcion.value.trim(),
      modality: modality,
      price: modality === "fijo" ? amount : null,
      bid: modality === "subasta" ? amount : null,
      minRaise: modality === "subasta" ? Math.max(1, Math.round(amount * 0.05)) : null,
      endsIn: modality === "subasta" ? "2 días" : null,
      seller: { name: "Tú (prototipo)", rating: 5, sales: 0, verified: false },
      featured: form.destacar.checked,
      image: photo,
      userCreated: true,
    };
    try {
      ElMerka.addListing(listing);
    } catch (err) {
      error.textContent = "No se pudo guardar. Prueba sin foto o con una imagen más pequeña.";
      return;
    }
    location.href = "producto.html?id=" + encodeURIComponent(listing.id);
  });

  refresh();
})();
