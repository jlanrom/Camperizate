/* Precios orientativos (rupias, 2025-26) y consejos de viaje.
   Los precios suben con el tiempo y cambian según la temporada: sirven para saber si te piden algo razonable.
   Las entradas oficiales cambian a veces: el precio vale el de la taquilla o la web oficial del monumento. */
window.PRICES = {
  india: [
    { item: "Chai en la calle (vaso pequeño)", lo: 10, hi: 30 },
    { item: "Botella de agua 1 L", lo: 20, hi: 25, note: "Lleva impreso el precio máximo (MRP). Nadie puede cobrarte más, salvo dentro de restaurantes." },
    { item: "Samosa (unidad)", lo: 15, hi: 30 },
    { item: "Thali en restaurante local", lo: 150, hi: 400 },
    { item: "Thali en restaurante para turistas", lo: 400, hi: 900 },
    { item: "Lassi", lo: 50, hi: 120 },
    { item: "Cerveza grande (650 ml) en tienda", lo: 150, hi: 250, note: "En bar o restaurante, el doble o más." },
    { item: "SIM con datos para 28 días", lo: 300, hi: 800, note: "En los kioscos del aeropuerto suelen cobrar bastante más. Lleva el pasaporte y una foto." },
    { item: "Auto-rickshaw, trayecto corto (2-3 km)", lo: 50, hi: 120, note: "Mira lo que marca Uber, Ola o Rapido para ese trayecto y úsalo como referencia." },
    { item: "Uber u Ola en coche (≈10 km)", lo: 200, hi: 400 },
    { item: "Coche con conductor, un día en ciudad (8 h)", lo: 2500, hi: 4000 },
    { item: "Kurta de algodón", lo: 400, hi: 1200 },
    { item: "Pañuelo o estola de algodón", lo: 200, hi: 600 },
    { item: "Lavado de ropa en el hotel (por prenda)", lo: 30, hi: 80 }
  ],
  delhi: [
    { item: "Metro, un trayecto", lo: 11, hi: 64 },
    { item: "Airport Express hasta Nueva Delhi", lo: 50, hi: 75 },
    { item: "Taxi prepago aeropuerto → Connaught Place", lo: 450, hi: 700, note: "Usa el mostrador de taxi prepago oficial dentro de la terminal, o Uber." },
    { item: "Entrada Fuerte Rojo, Qutub o Humayun (extranjeros)", lo: 500, hi: 600, note: "Para indios cuesta unas 35-50 ₹. Comprando online suele ser algo más barato." },
    { item: "Ciclorickshaw por Chandni Chowk (recorrido)", lo: 100, hi: 300 },
    { item: "Paratha en Paranthe Wali Gali", lo: 70, hi: 150 },
    { item: "Estola de pashmina auténtica", lo: 4000, hi: 20000, note: "Si te la dejan en 500 ₹, no es pashmina." },
    { item: "Guía oficial, medio día", lo: 1000, hi: 2000 }
  ],
  agra: [
    { item: "Entrada Taj Mahal (extranjeros, con mausoleo)", lo: 1300, hi: 1300, note: "1.100 ₹ + 200 ₹ para entrar al mausoleo principal. Incluye fundas para los zapatos y agua." },
    { item: "Entrada Fuerte de Agra (extranjeros)", lo: 600, hi: 650 },
    { item: "Entrada Fatehpur Sikri (extranjeros)", lo: 600, hi: 650 },
    { item: "Auto del Taj al Fuerte de Agra", lo: 80, hi: 150 },
    { item: "Vehículo eléctrico del parking a la puerta del Taj", lo: 0, hi: 20 },
    { item: "Petha (1 kg)", lo: 150, hi: 400 },
    { item: "Posavasos de mármol con incrustaciones (unidad)", lo: 300, hi: 1000 },
    { item: "Caja pequeña de mármol con incrustaciones", lo: 800, hi: 3000, note: "Si la uña la raya, es esteatita, no mármol: debería costar mucho menos." },
    { item: "Guía oficial del Taj (grupo pequeño)", lo: 1000, hi: 1800 }
  ],
  jodhpur: [
    { item: "Entrada Mehrangarh (extranjeros, con audioguía)", lo: 600, hi: 1000 },
    { item: "Entrada Jaswant Thada", lo: 50, hi: 150 },
    { item: "Makhaniya lassi", lo: 50, hi: 100 },
    { item: "Mirchi vada (pimiento rebozado)", lo: 20, hi: 40 },
    { item: "Especias (100 g)", lo: 50, hi: 250 },
    { item: "Pantalón tipo harem o jodhpur", lo: 400, hi: 1200 },
    { item: "Dupatta bandhani de algodón", lo: 300, hi: 1000 },
    { item: "Auto dentro de la ciudad", lo: 50, hi: 150 },
    { item: "Excursión a aldeas bishnoi (medio día, jeep)", lo: 1500, hi: 3500 }
  ],
  ranakpur: [
    { item: "Entrada al templo de Ranakpur", lo: 0, hi: 200, note: "La entrada es barata o gratuita. Móvil o cámara se pagan aparte: mira el cartel de la taquilla del templo." },
    { item: "Comida en el comedor del templo (thali jainista)", lo: 100, hi: 200 },
    { item: "Entrada fuerte de Kumbhalgarh (extranjeros)", lo: 200, hi: 300 },
    { item: "Coche Jodhpur → Ranakpur → Udaipur (un día)", lo: 4000, hi: 7000, note: "Pacta antes si incluye peajes, aparcamientos y las paradas." }
  ],
  udaipur: [
    { item: "Entrada City Palace (adultos)", lo: 300, hi: 400, note: "La cámara se paga aparte." },
    { item: "Barca por el Pichola (≈1 h)", lo: 400, hi: 1000, note: "Al atardecer es más caro." },
    { item: "Espectáculo Dharohar en Bagore ki Haveli", lo: 150, hi: 300 },
    { item: "Teleférico de Karni Mata (ida y vuelta)", lo: 100, hi: 200 },
    { item: "Miniatura pintada a mano (pequeña)", lo: 500, hi: 3000, note: "Mírala de cerca: si ves puntitos de impresión, es una lámina." },
    { item: "Cena con vistas al lago (por persona)", lo: 500, hi: 1500 },
    { item: "Auto por la ciudad vieja", lo: 50, hi: 150 }
  ],
  jaipur: [
    { item: "Entrada Fuerte de Amber (extranjeros)", lo: 500, hi: 550 },
    { item: "Entrada combinada de monumentos (extranjeros, 2 días)", lo: 1000, hi: 1100 },
    { item: "Jeep a la entrada de Amber", lo: 300, hi: 600 },
    { item: "Colcha estampada a mano de Sanganer (doble)", lo: 1500, hi: 4000 }
  ],
  varanasi: [
    { item: "Barca privada al amanecer (≈1 h)", lo: 300, hi: 800 },
    { item: "Barca compartida", lo: 100, hi: 250 },
    { item: "Ganga Aarti", lo: 0, hi: 0, note: "Es gratis. Puedes verla desde los ghats o desde una barca." },
    { item: "Pañuelo de seda de Benarés", lo: 500, hi: 3000 }
  ],
  amritsar: [
    { item: "Templo Dorado y langar", lo: 0, hi: 0, note: "Son gratis. Se agradece un donativo, pero nadie te lo exige." },
    { item: "Taxi compartido a Wagah (por persona)", lo: 150, hi: 300 },
    { item: "Kulcha con chana", lo: 80, hi: 180 }
  ]
};

window.TIPS = {
  india: [
    "Paga en rupias pequeñas. Lleva billetes de 10, 20, 50 y 100: «no tengo cambio» es la respuesta habitual a un billete de 500.",
    "Antes de subir a un auto-rickshaw, pacta el precio. Para saber qué es razonable, mira cuánto marcaría Uber u Ola.",
    "Si te dicen que el monumento está cerrado, que tu hotel se quemó o que la «oficina de turismo oficial» está a la vuelta, es un gancho para llevarte a una tienda.",
    "Si te llevan gratis o muy barato a una tienda, el conductor cobra comisión de lo que compres. Lo pagas tú en el precio.",
    "Regatea en mercados: ofrece entre un tercio y la mitad de lo que te pidan y ve subiendo. En tiendas de precio fijo no se regatea. Si te vas sonriendo y te vuelven a llamar, había margen.",
    "Bebe solo agua embotellada con el precinto intacto o filtrada. Evita el hielo en puestos callejeros. La comida de calle, donde haya mucha gente y se cocine delante de ti.",
    "Si te pones malo del estómago, en cualquier farmacia venden sales de rehidratación (ORS) por muy poco.",
    "Come y da dinero con la mano derecha. La izquierda se considera impura.",
    "En los templos, descálzate y cubre hombros y rodillas. Pregunta antes de hacer fotos y no señales a nadie con los pies.",
    "El movimiento de cabeza de lado a lado suele significar «sí», «vale» o «te entiendo», no «no».",
    "Pide permiso antes de fotografiar a alguien. Algunos sadhus vestidos para la foto te pedirán dinero después.",
    "Para cruzar la calle, hazlo con paso constante y sin correr, mejor junto a gente del lugar. Los conductores calculan por dónde vas a pasar.",
    "Reserva los trenes con antelación. Hay cupo para turistas extranjeros. Las clases 1A, 2A y 3A tienen aire acondicionado.",
    "Saca dinero en cajeros que estén dentro de bancos. Cada retirada puede costar 200-500 ₹ de comisión, así que saca cantidades grandes.",
    "Propinas: un 10% en restaurantes si no está incluido, 50-100 ₹ a los porteadores y 200-500 ₹ al día al conductor.",
    "Las vacas tienen prioridad. No te pongas justo detrás de una.",
    "Teléfono de emergencias: 112. En Rajastán y Agra hay policía turística en las zonas monumentales."
  ],
  delhi: [
    "En la estación de Nueva Delhi te dirán que tu billete no vale o que la oficina para extranjeros ha cerrado. Es falso: la oficina está dentro, en la primera planta.",
    "En el metro, el primer vagón es solo para mujeres. Hay control de seguridad en cada estación, como en un aeropuerto.",
    "El Fuerte Rojo cierra los lunes. La Jama Masjid no deja entrar a turistas en horas de oración.",
    "En invierno (noviembre-febrero) mira el índice de calidad del aire. Si pasa de 300, lleva una mascarilla FFP2.",
    "Ve a Chandni Chowk por la mañana, antes de las 11, o recórrelo en ciclorickshaw para evitar el atasco de gente."
  ],
  agra: [
    "El Taj cierra los viernes. Ve al amanecer: hay menos gente y la luz es mejor.",
    "Los «guías» que te abordan en el parking no son oficiales. Los oficiales llevan una acreditación colgada.",
    "No puedes entrar con comida, trípode ni mechero. En la entrada hay consigna gratuita.",
    "Para distinguir mármol de esteatita: el mármol está frío al tacto y deja pasar la luz. Si la uña lo raya, es esteatita.",
    "Para ver el Taj al atardecer sin multitudes, ve a Mehtab Bagh, en la otra orilla."
  ],
  jodhpur: [
    "En Mehrangarh coge la audioguía: es de las mejores de India.",
    "Varias tiendas de especias copian el nombre de una famosa. No importa cuál sea «la original»: compra donde te guste el producto y el precio.",
    "Sube al fuerte a pie por las calles azules de Brahmpuri. Son casas de gente: respeta su intimidad.",
    "Desde la Torre del Reloj al fuerte son unos 15-20 minutos cuesta arriba. Si coges un auto, pacta el precio antes."
  ],
  ranakpur: [
    "Los no jainistas suelen poder entrar a partir del mediodía (12:00) y hasta las 17:00. Llega pronto en ese horario.",
    "No lleves nada de cuero: cinturón, cartera ni correa de reloj. Según las normas del templo, las mujeres con la menstruación no deben entrar.",
    "Contrata un coche Jodhpur → Ranakpur → Udaipur. Si sales temprano, puedes parar también en Kumbhalgarh.",
    "Hay monos langures: no lleves comida a la vista."
  ],
  udaipur: [
    "Las barcas oficiales salen del embarcadero del City Palace (Rameshwar Ghat). Pregunta si incluyen parada en Jag Mandir.",
    "Las «escuelas de arte» que venden «obras de estudiantes» suelen ser tiendas normales. Mira la pintura de cerca antes de pagar como si fuera original.",
    "Para ver el atardecer: Ambrai Ghat, frente al City Palace, o el Palacio del Monzón (Sajjangarh).",
    "Las callejuelas tienen mucho tráfico de motos. Camina por el lateral y mira de vez en cuando hacia atrás."
  ],
  jaipur: [
    "El timo de las gemas: nadie de fiar te pedirá que compres joyas para revenderlas en tu país.",
    "Mucha gente evita subir a Amber en elefante por el bienestar de los animales. Se sube andando en unos 15 minutos o en jeep.",
    "La entrada combinada cubre varios monumentos durante dos días. Compensa si vas a ver más de dos."
  ],
  varanasi: [
    "No hagas fotos de las cremaciones.",
    "En Manikarnika te pedirán un donativo para «leña para los pobres»: es un timo muy conocido.",
    "El mejor momento es al amanecer, en barca."
  ],
  amritsar: [
    "En el Templo Dorado, cúbrete la cabeza (en la entrada dan pañuelos gratis) y descálzate. Puedes ayudar en la cocina del langar.",
    "Para la ceremonia de Wagah, llega con unas dos horas de antelación."
  ]
};
