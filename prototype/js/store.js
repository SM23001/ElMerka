(function () {
  const ElMerka = window.ElMerka;

  ElMerka.KEYS = {
    listings: "elmerka.listings",
    bids: "elmerka.bids",
    orders: "elmerka.orders",
  };

  ElMerka.read = function (key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  };

  ElMerka.getListings = function () {
    const extra = ElMerka.read(ElMerka.KEYS.listings, []);
    const bids = ElMerka.read(ElMerka.KEYS.bids, {});
    return extra.concat(ElMerka.seed).map(function (item) {
      const copy = Object.assign({}, item);
      if (bids[item.id] != null) copy.bid = Number(bids[item.id]);
      return copy;
    });
  };

  ElMerka.getListing = function (id) {
    return ElMerka.getListings().find(function (item) {
      return item.id === id;
    }) || null;
  };

  ElMerka.filterListings = function (list, filters) {
    const q = (filters.q || "").trim().toLowerCase();
    return list.filter(function (item) {
      if (q) {
        const blob = (item.title + " " + item.description + " " + item.seller.name).toLowerCase();
        if (blob.indexOf(q) === -1) return false;
      }
      if (filters.categoria && item.category !== filters.categoria) return false;
      if (filters.departamento && item.department !== filters.departamento) return false;
      if (filters.modalidad && item.modality !== filters.modalidad) return false;
      return true;
    });
  };

  ElMerka.addListing = function (listing) {
    const extra = ElMerka.read(ElMerka.KEYS.listings, []);
    extra.unshift(listing);
    localStorage.setItem(ElMerka.KEYS.listings, JSON.stringify(extra));
  };

  ElMerka.placeBid = function (id, amount) {
    const bids = ElMerka.read(ElMerka.KEYS.bids, {});
    bids[id] = Number(amount);
    localStorage.setItem(ElMerka.KEYS.bids, JSON.stringify(bids));
  };

  ElMerka.createOrder = function (listing) {
    const orders = ElMerka.read(ElMerka.KEYS.orders, []);
    const price = listing.modality === "subasta" ? Number(listing.bid) : Number(listing.price);
    const order = {
      id: "ped-" + Date.now().toString(36),
      listingId: listing.id,
      title: listing.title,
      price: price,
      sellerName: listing.seller.name,
      department: listing.department,
      category: listing.category,
      tracking: "EM-" + String(10000 + Math.floor(Math.random() * 90000)),
      status: "en_camino",
      rating: null,
      createdAt: Date.now(),
    };
    orders.unshift(order);
    localStorage.setItem(ElMerka.KEYS.orders, JSON.stringify(orders));
    return order;
  };

  ElMerka.getOrder = function (id) {
    return ElMerka.read(ElMerka.KEYS.orders, []).find(function (order) {
      return order.id === id;
    }) || null;
  };

  ElMerka.updateOrder = function (id, patch) {
    const orders = ElMerka.read(ElMerka.KEYS.orders, []);
    const index = orders.findIndex(function (order) {
      return order.id === id;
    });
    if (index < 0) return null;
    orders[index] = Object.assign({}, orders[index], patch);
    localStorage.setItem(ElMerka.KEYS.orders, JSON.stringify(orders));
    return orders[index];
  };

  ElMerka.resetDemo = function () {
    Object.keys(ElMerka.KEYS).forEach(function (name) {
      localStorage.removeItem(ElMerka.KEYS[name]);
    });
  };
})();
