const WHATSAPP_NUMBER = "5493516848721";

// Conexión a Supabase (Arven Perfumería)
const SUPABASE_URL = "https://ebifmqzrphggwdgefhuw.supabase.co";
const SUPABASE_KEY = "sb_publishable_bCYRizoVBRc7PjG2zYs5iw_uuuqCT6D";

// Catálogo de respaldo (se usa solo si la base de datos está vacía o sin conexión)
const FALLBACK_PERFUMES = [
  {
    id: "baccarat-rouge-540",
    name: "Baccarat Rouge 540",
    house: "Maison Francis Kurkdjian",
    category: "Unisex",
    family: "Dulce",
    tag: "Nicho · Top Ventas",
    inStock: true,
    imageUrl: "",
    bottleColor: "#8E1B24",
    capColor: "#D4AF37",
    description: "Luminosa e intensa, una alquimia poética de azafrán, ámbar gris y maderas recién cortadas que deja una estela inconfundible.",
    notes: {
      top: "Azafrán, Jazmín de Egipto",
      heart: "Amberwood, Ámbar gris",
      base: "Resina de abeto, Cedro"
    },
    sizes: [
      { ml: "70 ml", price: 395000 },
      { ml: "200 ml", price: 680000 }
    ]
  },
  {
    id: "lattafa-khamrah",
    name: "Khamrah",
    house: "Lattafa",
    category: "Árabe",
    family: "Dulce",
    tag: "Árabe · Tendencia",
    inStock: true,
    imageUrl: "",
    bottleColor: "#8A4B16",
    capColor: "#D4AF37",
    description: "Gourmand especiado irresistible con canela, dátiles, praliné y vainilla tostada. Estela potente y cálida.",
    notes: {
      top: "Canela, Nuez moscada, Bergamota",
      heart: "Dátiles, Praliné, Nardos",
      base: "Vainilla, Haba tonka, Benjuí, Mirra"
    },
    sizes: [
      { ml: "100 ml", price: 78000 }
    ]
  }
];