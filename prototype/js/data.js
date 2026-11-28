(function () {
  const ElMerka = (window.ElMerka = window.ElMerka || {});

  ElMerka.LAUNCH_RATE = 0.05;
  ElMerka.REGULAR_RATE = 0.1;

  ElMerka.categories = [
    { id: "tecnologia", name: "Tecnología y celulares", short: "Tecnología" },
    { id: "moda", name: "Moda y calzado", short: "Moda" },
    { id: "hogar", name: "Hogar", short: "Hogar" },
    { id: "vehiculos", name: "Vehículos y repuestos", short: "Repuestos" },
    { id: "coleccionables", name: "Coleccionables y arte", short: "Colección" },
  ];

  ElMerka.departments = [
    "Ahuachapán",
    "Santa Ana",
    "Sonsonate",
    "Chalatenango",
    "La Libertad",
    "San Salvador",
    "Cuscatlán",
    "La Paz",
    "Cabañas",
    "San Vicente",
    "Usulután",
    "San Miguel",
    "Morazán",
    "La Unión",
  ];

  ElMerka.seed = [
    {
      id: "lm-iphone12",
      title: "iPhone 12 128 GB, negro",
      category: "tecnologia",
      condition: "usado",
      department: "San Salvador",
      description:
        "Batería al 87 %. Incluye caja y cargador. Sin cuenta de iCloud. El mensajero lo recoge en San Salvador y el pago queda retenido hasta que confirmes que llegó.",
      modality: "fijo",
      price: 285,
      seller: { name: "Ana Morales", rating: 4.9, sales: 41, verified: true },
      featured: true,
    },
    {
      id: "lm-sony",
      title: "Audífonos Sony WH-CH720N",
      category: "tecnologia",
      condition: "nuevo",
      department: "La Libertad",
      description:
        "Sellados, con cancelación de ruido. La puja más alta al cierre se paga con Pago Seguro: el dinero no se libera hasta la entrega.",
      modality: "subasta",
      bid: 35,
      minRaise: 2,
      endsIn: "1 día",
      seller: { name: "Carlos Herrera", rating: 4.6, sales: 12, verified: false },
      featured: true,
    },
    {
      id: "lm-vestido",
      title: "Vestido típico bordado a mano",
      category: "moda",
      condition: "nuevo",
      department: "San Miguel",
      description:
        "Talla M, algodón bordado en San Miguel. Se envía doblado, listo para que el mensajero lo recoja en casa.",
      modality: "fijo",
      price: 48,
      seller: { name: "Rosa Elena Díaz", rating: 5, sales: 9, verified: true },
      featured: true,
    },
    {
      id: "lm-tenis",
      title: "Tenis Nike Revolution 6, talla 41",
      category: "moda",
      condition: "usado",
      department: "Santa Ana",
      description:
        "Dos meses de uso, color gris, suela limpia. Entrega a domicilio desde Santa Ana.",
      modality: "fijo",
      price: 32,
      seller: { name: "Luis Gómez", rating: 4.3, sales: 6, verified: false },
      featured: false,
    },
    {
      id: "lm-ollas",
      title: "Juego de ollas Tramontina, 5 piezas",
      category: "hogar",
      condition: "usado",
      department: "Sonsonate",
      description:
        "Incluye tapas. El antiadherente no está pelado. El vendedor empaca el juego para la recolección.",
      modality: "fijo",
      price: 55,
      seller: { name: "Marta Ruiz", rating: 4.8, sales: 18, verified: true },
      featured: false,
    },
    {
      id: "lm-lampara",
      title: "Lámpara de mesa de cerámica",
      category: "hogar",
      condition: "nuevo",
      department: "San Salvador",
      description:
        "Base color arena y pantalla de lino. La subasta define el precio; el pago se retiene hasta que la recibas.",
      modality: "subasta",
      bid: 12,
      minRaise: 1,
      endsIn: "3 días",
      seller: { name: "Pedro Alvarado", rating: 4.1, sales: 3, verified: false },
      featured: false,
    },
    {
      id: "lm-farol",
      title: "Farol delantero derecho, Corolla 2014",
      category: "vehiculos",
      condition: "usado",
      department: "Santa Ana",
      description:
        "Original, sin quebraduras. Encaja en Corolla 2014 a 2016. Se coordina la recolección en el taller.",
      modality: "fijo",
      price: 65,
      seller: { name: "Taller Bravo", rating: 4.7, sales: 27, verified: true },
      featured: false,
    },
    {
      id: "lm-moneda",
      title: "Moneda de un colón, 1892",
      category: "coleccionables",
      condition: "usado",
      department: "San Salvador",
      description:
        "Plata, conservación muy buena. El mercado fija el precio en la subasta. El pago queda protegido hasta la entrega.",
      modality: "subasta",
      bid: 80,
      minRaise: 5,
      endsIn: "2 días",
      seller: { name: "Elena Vásquez", rating: 4.9, sales: 15, verified: true },
      featured: true,
    },
    {
      id: "lm-guitarra",
      title: "Guitarra acústica Yamaha F310",
      category: "coleccionables",
      condition: "usado",
      department: "Usulután",
      description:
        "Cuerdas nuevas y funda blanda. Se envía a cualquier departamento con mensajero aliado.",
      modality: "fijo",
      price: 120,
      seller: { name: "Javier Cruz", rating: 4.5, sales: 8, verified: false },
      featured: false,
    },
    {
      id: "lm-laptop",
      title: "Laptop HP 14, 8 GB RAM",
      category: "tecnologia",
      condition: "usado",
      department: "San Miguel",
      description:
        "Core i3, SSD de 256 GB y Windows 11. La batería dura unas cuatro horas. Revisión al recibirla: si no coincide, hay 48 horas para reclamar.",
      modality: "fijo",
      price: 220,
      seller: { name: "Sofía Navarro", rating: 4.7, sales: 11, verified: false },
      featured: false,
    },
  ];
})();
