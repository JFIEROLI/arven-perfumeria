// Configuración general de la tienda
const STORE_CONFIG = {
  name: "Arven Perfumería",
  whatsappNumber: "5493510000000", // Reemplazar con el número real (código país + área + número)
  freeShippingThreshold: 120000
};

// Catálogo base de muestra (en producción se alimenta desde panel admin o Google Sheets)
const PERFUMES_DATA = [
  {
    id: "khamrah-lattafa",
    name: "Khamrah",
    house: "Lattafa",
    category: "Árabe",
    family: "Dulce",
    concentration: "Eau de Parfum",
    stock: 6,
    bottleColor: "#8B4513",
    notes: {
      top: "Canela, Nuez moscada, Bergamota",
      heart: "Dátiles, Praliné, Nardos",
      base: "Vainilla, Haba tonka, Benjuí, Mirra"
    },
    prices: {
      "Decant 5ml": 9500,
      "50ml": 48000,
      "100ml": 72000
    },
    description: "Una fragancia especiada, cálida y envolvente con notas licorosas de dátiles, canela y vainilla."
  },
  {
    id: "bleu-de-chanel",
    name: "Bleu Parfum",
    house: "Chanel",
    category: "Masculino",
    family: "Amaderado",
    concentration: "Parfum",
    stock: 3,
    bottleColor: "#1B2A4A",
    notes: {
      top: "Ralladura de limón, Bergamota, Menta",
      heart: "Lavanda, Geranio, Piña",
      base: "Sándalo de Nueva Caledonia, Cedro, Ámbar"
    },
    prices: {
      "Decant 5ml": 18500,
      "50ml": 165000,
      "100ml": 225000
    },
    description: "Elegancia atemporal. Frescura cítrica limpia sobre una base cremosa de sándalo y cedro."
  },
  {
    id: "libre-intense",
    name: "Libre Intense",
    house: "Yves Saint Laurent",
    category: "Femenino",
    family: "Floral",
    concentration: "Eau de Parfum Intense",
    stock: 4,
    bottleColor: "#B87A3D",
    notes: {
      top: "Mandarina, Bergamota, Lavanda francesa",
      heart: "Flor de azahar del naranjo, Jazmín Sambac, Orquídea",
      base: "Vainilla de Madagascar, Haba tonka, Ámbar gris"
    },
    prices: {
      "Decant 5ml": 16500,
      "50ml": 148000,
      "100ml": 198000
    },
    description: "Floral sensual y magnético que equilibra la lavanda aromática con vainilla cálida."
  },
  {
    id: "club-de-nuit-intense",
    name: "Club de Nuit Intense Man",
    house: "Armaf",
    category: "Masculino",
    family: "Cítrico",
    concentration: "Limited Edition Parfum",
    stock: 8,
    bottleColor: "#1C1C1C",
    notes: {
      top: "Limón, Piña, Bergamota, Grosellas negras",
      heart: "Abedul, Jazmín, Rosa",
      base: "Almizcle, Ámbar gris, Pachulí, Vainilla"
    },
    prices: {
      "Decant 5ml": 9000,
      "50ml": 52000,
      "100ml": 76000
    },
    description: "Salida cítrica vibrante con un secado ahumado y amaderado de altísima proyección."
  },
  {
    id: "baccarat-rouge-540",
    name: "Baccarat Rouge 540",
    house: "Maison Francis Kurkdjian",
    category: "Unisex",
    family: "Dulce",
    concentration: "Extrait de Parfum",
    stock: 2,
    bottleColor: "#8E1B24",
    notes: {
      top: "Azafrán, Almendra amarga",
      heart: "Jazmín egipcio, Cedro",
      base: "Ámbar gris, Notas amaderadas, Almizcle"
    },
    prices: {
      "Decant 5ml": 29000,
      "50ml": 310000,
      "100ml": 440000
    },
    description: "Alquimia luminosa y cristalina de azafrán, maderas ambaradas y dulzor etéreo."
  },
  {
    id: "yara-lattafa",
    name: "Yara",
    house: "Lattafa",
    category: "Femenino",
    family: "Floral",
    concentration: "Eau de Parfum",
    stock: 5,
    bottleColor: "#D99B9E",
    notes: {
      top: "Orquídea, Heliotropo, Mandarina",
      heart: "Acorde gourmand, Frutas tropicales",
      base: "Vainilla, Almizcle, Sándalo"
    },
    prices: {
      "Decant 5ml": 8500,
      "50ml": 44000,
      "100ml": 64000
    },
    description: "Cremoso, femenino y delicado con un aura atalcada de vainilla y frutas suaves."
  },
  {
    id: "acqua-di-gio-profondo",
    name: "Acqua di Giò Profondo",
    house: "Giorgio Armani",
    category: "Masculino",
    family: "Cítrico",
    concentration: "Eau de Parfum",
    stock: 0,
    bottleColor: "#183642",
    notes: {
      top: "Notas marinas, Aquozone, Bergamota, Mandarina verde",
      heart: "Romero, Ciprés, Lavanda",
      base: "Notas minerales, Almizcle, Pachulí, Ámbar"
    },
    prices: {
      "Decant 5ml": 15500,
      "50ml": 139000,
      "100ml": 185000
    },
    description: "Frescura marina profunda con matices aromáticos y minerales ideal para uso diario."
  },
  {
    id: "oud-for-greatness",
    name: "Oud for Greatness",
    house: "Initio Parfums",
    category: "Unisex",
    family: "Amaderado",
    concentration: "Eau de Parfum",
    stock: 2,
    bottleColor: "#2B2623",
    notes: {
      top: "Azafrán, Nuez moscada, Lavanda",
      heart: "Madera de Oud natural",
      base: "Pachulí, Almizcle"
    },
    prices: {
      "Decant 5ml": 26000,
      "50ml": 285000,
      "100ml": 390000
    },
    description: "Oud majestuoso suavizado por lavanda fresca y especias nobles."
  }
];