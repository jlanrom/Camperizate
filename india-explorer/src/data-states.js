/* Fichas de estados y territorios. Población: censo 2011. Superficie: cifras oficiales indias. */
(function () {
  const st = (o) => Object.assign({ level: "estado", zoom: 6 }, o);
  const ut = (o) => Object.assign({ level: "territorio de la unión", zoom: 7 }, o);
  Object.assign(window.PLACES, {
    andhra: st({ name: "Andhra Pradesh", local: "ఆంధ్ర ప్రదేశ్", ll: [15.9, 79.7],
      tagline: "Costa larga en el golfo de Bengala, arroz y uno de los templos más ricos del mundo.",
      facts: [["Capital", "Amaravati"], ["Población (2011)", "49,4 M"], ["Superficie", "162.975 km²"], ["Lengua", "Telugu"]],
      sections: {
        geo: ["Tiene unos 970 km de costa, la segunda más larga de India, y los deltas del Godavari y el Krishna.", "Al oeste, la meseta del Decán. Al este, los Ghats orientales."],
        demo: ["Es tierra telugu, la cuarta lengua más hablada de India."],
        hist: ["Los Satavahana (s. II a.C.-II d.C.) y el budismo de Amaravati y Nagarjunakonda.", "En 1953 fue el primer estado creado por criterio lingüístico. En 2014 se separó Telangana, con Hyderabad."],
        eco: ["Gran productor de arroz, chile de Guntur, acuicultura de gambas y tabaco.", "El puerto de Visakhapatnam acoge astilleros y el mando oriental de la Armada."],
        pol: ["Tras perder Hyderabad en 2014 decidió construir una capital nueva, Amaravati, a orillas del Krishna. Las obras han tenido muchos parones."],
        rel: ["El templo de Tirumala-Tirupati (Venkateswara) recibe decenas de millones de peregrinos al año y es de los más ricos del mundo. Muchos devotos ofrecen su pelo."],
        events: ["Sankranti (enero): el gran festival de la cosecha, con cometas y rangoli."]
      } }),
    arunachal: st({ name: "Arunachal Pradesh", local: "«Tierra de las montañas iluminadas por el alba»", ll: [28.0, 94.6],
      tagline: "El primer lugar de India donde sale el sol: bosques, monasterios y 26 tribus principales.",
      facts: [["Capital", "Itanagar"], ["Población (2011)", "1,38 M"], ["Superficie", "83.743 km²"], ["Lengua oficial", "Inglés"]],
      sections: {
        geo: ["Del pie del Himalaya oriental a picos de más de 7.000 m (Kangto). Es el estado más grande del noreste.", "El Brahmaputra entra en India por aquí con el nombre de Siang."],
        demo: ["Es uno de los estados menos densos: unas 17 personas por km².", "Tiene más de 26 tribus principales y decenas de lenguas. Por eso el inglés funciona como lengua común."],
        hist: ["Escenario de la guerra chino-india de 1962. China reclama gran parte del estado como «Tíbet del Sur»."],
        eco: ["Gran potencial hidroeléctrico, naranjas, kiwi y turismo de montaña.", "Para entrar hace falta un permiso especial (Inner Line Permit), también para los indios de otros estados."],
        nat: ["Namdapha es uno de los parques más biodiversos de India: tiene cuatro especies de grandes felinos (tigre, leopardo, pantera nebulosa y leopardo de las nieves)."],
        fauna: ["Animal estatal: el mithun, un bóvido semidoméstico de gran valor ceremonial.", "Cálaos, pandas rojos y gibones hoolock."],
        rel: ["El monasterio de Tawang (s. XVII) es el mayor monasterio budista de India. Cerca nació el VI Dalái Lama.", "Muchas tribus siguen la fe Donyi-Polo, que venera al Sol y la Luna."]
      } }),
    assam: st({ name: "Assam", local: "অসম", ll: [26.3, 92.8],
      tagline: "El valle del Brahmaputra: té, rinocerontes y la isla fluvial más grande del mundo.",
      facts: [["Capital", "Dispur"], ["Población (2011)", "31,2 M"], ["Superficie", "78.438 km²"], ["Lengua", "Asamés, bengalí"]],
      sections: {
        geo: ["Lo cruza el Brahmaputra, que se desborda casi cada monzón.", "Majuli, en mitad del río, es de las mayores islas fluviales del mundo, y la erosión la está encogiendo."],
        hist: ["El reino Ahom resistió a los mogoles durante casi 600 años (1228-1826). En la batalla de Saraighat (1671) los derrotó en el río."],
        stats: ["Produce más de la mitad del té de India."],
        eco: ["Té de Assam, petróleo (Digboi tiene una de las refinerías más antiguas del mundo, de 1901) y seda muga dorada, que solo se produce aquí."],
        nat: ["Kaziranga y Manas son Patrimonio Mundial."],
        fauna: ["Kaziranga alberga unos dos tercios de los rinocerontes indios de un cuerno del mundo.", "Elefantes, búfalos salvajes y delfines del Ganges en el Brahmaputra."],
        rel: ["Templo de Kamakhya (Guwahati): uno de los grandes santuarios tántricos de la diosa.", "En Majuli están los satras, monasterios vaishnavas fundados por Srimanta Sankardev (s. XV-XVI)."],
        events: ["Bihu, en tres momentos del año. El de abril (Rongali) es el año nuevo asamés."]
      } }),
    bihar: st({ name: "Bihar", local: "बिहार", ll: [25.6, 85.6],
      tagline: "Cuna de imperios y de dos religiones: aquí Buda alcanzó la iluminación.",
      facts: [["Capital", "Patna"], ["Población (2011)", "104,1 M"], ["Superficie", "94.163 km²"], ["Lengua", "Hindi, maithili, bhojpuri"]],
      sections: {
        geo: ["Llanura del Ganges muy fértil y muy expuesta a inundaciones, sobre todo por el Kosi, el «río de las penas»."],
        demo: ["Es el estado más densamente poblado de los grandes: más de 1.100 personas por km².", "Tiene la población más joven y la alfabetización más baja de India (61,8% en 2011). Muchos de sus habitantes emigran a trabajar a otros estados."],
        hist: ["Magadha fue el corazón de los imperios Maurya y Gupta. Su capital, Pataliputra, es hoy Patna.", "Nalanda (s. V-XII) fue una de las primeras universidades con residencia del mundo. Atraía a estudiantes de China y Corea."],
        eco: ["Agricultura (arroz, maíz, litchis de Muzaffarpur, makhana, la semilla de loto).", "Tiene una de las rentas per cápita más bajas de India."],
        rel: ["Bodh Gaya: bajo el árbol Bodhi, Siddhartha se convirtió en Buda. El templo Mahabodhi es Patrimonio Mundial.", "Mahavira, el gran maestro del jainismo, nació y murió en Bihar.", "Patna Sahib es el lugar de nacimiento del décimo gurú sij, Gobind Singh."],
        events: ["Chhath Puja (octubre-noviembre): ofrendas al Sol en los ríos al amanecer y al atardecer."]
      } }),
    chhattisgarh: st({ name: "Chhattisgarh", local: "छत्तीसगढ़ · «36 fortalezas»", ll: [21.3, 82.0],
      tagline: "Bosques, minerales y culturas adivasi en el corazón de India.",
      facts: [["Capital", "Raipur (Nava Raipur)"], ["Población (2011)", "25,5 M"], ["Superficie", "135.192 km²"], ["Lengua", "Chhattisgarhi, hindi"]],
      sections: {
        geo: ["Más del 40% de su territorio es bosque.", "Las cataratas de Chitrakote, en el Indravati, son las más anchas de India y se las llama el «Niágara indio»."],
        demo: ["Alrededor de un tercio de la población es adivasi (gond, halba, oraon...)."],
        hist: ["Se separó de Madhya Pradesh en el año 2000."],
        eco: ["Carbón, hierro (Bailadila) y acero (Bhilai). También se le llama el «granero de arroz» de India central."],
        pol: ["El sur (Bastar) ha sufrido durante décadas la insurgencia maoísta (naxalita)."],
        events: ["Bastar Dussehra: dura unos 75 días y está dedicado a la diosa local Danteshwari, no a Rama."]
      } }),
    goa: st({ name: "Goa", local: "गोंय", ll: [15.35, 74.05], zoom: 9,
      tagline: "El estado más pequeño: playas, iglesias barrocas y 450 años de Portugal.",
      facts: [["Capital", "Panaji"], ["Población (2011)", "1,46 M"], ["Superficie", "3.702 km²"], ["Lengua", "Konkani"]],
      sections: {
        geo: ["Unos 100 km de costa entre los Ghats occidentales y el mar Arábigo, con ríos (Mandovi, Zuari) y manglares."],
        hist: ["Portugal la conquistó en 1510 (Afonso de Albuquerque) y la gobernó hasta 1961, cuando India la recuperó con una operación militar.", "Se convirtió en estado en 1987."],
        demo: ["Tiene una de las rentas per cápita más altas de India.", "Alrededor de una cuarta parte de la población es católica."],
        eco: ["Turismo, minería de hierro (muy discutida) y feni, licor de anacardo o coco."],
        rel: ["La basílica del Bom Jesus (Velha Goa) guarda el cuerpo de san Francisco Javier. Las iglesias de Velha Goa son Patrimonio Mundial."],
        events: ["Carnaval (febrero) y la Shigmo hindú de primavera.", "La exposición del cuerpo de san Francisco Javier se celebra cada unos diez años."]
      } }),
    gujarat: st({ name: "Gujarat", local: "ગુજરાત", ll: [22.6, 71.5],
      tagline: "Comerciantes, Gandhi, el desierto de sal y los últimos leones de Asia.",
      facts: [["Capital", "Gandhinagar"], ["Población (2011)", "60,4 M"], ["Superficie", "196.024 km²"], ["Lengua", "Guyaratí"]],
      sections: {
        geo: ["Tiene la costa más larga de India (unos 1.600 km), con los golfos de Kutch y Khambhat.", "El Rann de Kutch es un desierto de sal blanco que se inunda en el monzón."],
        hist: ["Lothal y Dholavira fueron ciudades de la civilización del Indo. Lothal tenía un muelle.", "Aquí nacieron Gandhi (Porbandar, 1869) y Sardar Patel. En 1930 Gandhi salió de Ahmedabad en la Marcha de la Sal."],
        eco: ["Industria: petroquímica (Jamnagar tiene la mayor refinería del mundo, de Reliance), puertos y tallado de diamantes en Surat, donde se pule la mayoría de los diamantes del mundo."],
        pol: ["Narendra Modi fue jefe de gobierno de Gujarat entre 2001 y 2014, antes de ser primer ministro.", "Es estado «seco»: está prohibido vender alcohol."],
        fauna: ["El bosque de Gir y sus alrededores son el último hogar del león asiático: unos 890 ejemplares en 2025, el doble que hace veinte años.", "En el Rann pequeño viven los últimos asnos salvajes indios (khur)."],
        rel: ["Somnath, uno de los 12 jyotirlingas de Shiva, reconstruido muchas veces.", "Palitana: un monte con unos 900 templos jainistas."],
        events: ["Navratri: nueve noches de danzas garba y dandiya.", "Uttarayan (14 de enero): todo el estado vuela cometas."]
      } }),
    haryana: st({ name: "Haryana", local: "हरियाणा", ll: [29.2, 76.1],
      tagline: "El campo de batalla de India y hoy su gran suburbio industrial.",
      facts: [["Capital", "Chandigarh"], ["Población (2011)", "25,4 M"], ["Superficie", "44.212 km²"], ["Lengua", "Hindi, haryanvi"]],
      sections: {
        geo: ["Rodea Delhi por tres lados. Es llano y agrícola, con los últimos Aravalli al sur."],
        hist: ["Kurukshetra es el campo de la guerra del Mahabharata y de la Bhagavad Gita.", "En Panipat se libraron tres batallas decisivas (1526, 1556 y 1761)."],
        eco: ["Agricultura de la Revolución Verde (trigo, arroz) y la ciudad de Gurugram: multinacionales, automoción y servicios.", "Una gran parte de los coches de India se fabrica aquí (Maruti Suzuki)."],
        demo: ["Durante mucho tiempo ha tenido una de las proporciones de mujeres por hombre más bajas de India, aunque está mejorando."],
        events: ["Medallas olímpicas: una gran parte de los luchadores y boxeadores olímpicos indios son de Haryana. Neeraj Chopra, oro en jabalina en 2020, es de aquí."]
      } }),
    himachal: st({ name: "Himachal Pradesh", local: "हिमाचल प्रदेश · «Tierra de las nieves»", ll: [31.9, 77.2],
      tagline: "Valles del Himalaya, manzanas, templos de madera y el Dalái Lama.",
      facts: [["Capital", "Shimla"], ["Población (2011)", "6,86 M"], ["Superficie", "55.673 km²"], ["Lengua", "Hindi, pahari"]],
      sections: {
        geo: ["Montañas de 350 a casi 7.000 m. Lo cruzan el Sutlej, el Beas, el Ravi y el Chenab.", "Lahaul y Spiti son desiertos fríos de altura, como Ladakh."],
        hist: ["Shimla fue la capital de verano del Raj británico. El tren de vía estrecha Kalka-Shimla (1903) es Patrimonio Mundial."],
        eco: ["Manzanas (introducidas por el estadounidense Samuel Stokes hacia 1916), energía hidroeléctrica y turismo."],
        stats: ["Tiene de los mejores indicadores sociales de India: alfabetización superior al 82% en 2011 y casi todos los hogares con electricidad."],
        rel: ["Se la llama Dev Bhoomi, «tierra de los dioses»: cada aldea tiene su devta.", "Desde 1960 el Dalái Lama y el Gobierno tibetano en el exilio viven en McLeod Ganj (Dharamshala)."],
        events: ["Dussehra de Kullu: cientos de dioses de las aldeas llegan en palanquín."]
      } }),
    jharkhand: st({ name: "Jharkhand", local: "झारखंड · «Tierra de bosques»", ll: [23.6, 85.5],
      tagline: "Bajo sus bosques hay casi el 40% de los minerales de India.",
      facts: [["Capital", "Ranchi"], ["Población (2011)", "33,0 M"], ["Superficie", "79.716 km²"], ["Lengua", "Hindi, santali"]],
      sections: {
        geo: ["La meseta de Chota Nagpur, con cascadas como Hundru y Dassam."],
        hist: ["Birsa Munda dirigió la rebelión munda contra los británicos (1899-1900) y es héroe nacional.", "Se separó de Bihar en el año 2000."],
        demo: ["Alrededor de un 26% de la población es adivasi (santal, munda, oraon, ho)."],
        eco: ["Carbón, hierro, cobre y uranio. Jamshedpur, fundada por Tata Steel en 1907-1919, fue la primera ciudad industrial planificada de India.", "Mahendra Singh Dhoni, excapitán de críquet, es de Ranchi."],
        fauna: ["El Parque Nacional de Betla (Palamau) fue de las primeras reservas del Proyecto Tigre (1973)."],
        events: ["Sarhul y Karma: fiestas adivasis de primavera y de los árboles."]
      } }),
    karnataka: st({ name: "Karnataka", local: "ಕರ್ನಾಟಕ", ll: [14.7, 75.9],
      tagline: "Silicon Valley, palacios de Mysore, ruinas de Hampi y café.",
      facts: [["Capital", "Bengaluru"], ["Población (2011)", "61,1 M"], ["Superficie", "191.791 km²"], ["Lengua", "Canarés"]],
      sections: {
        geo: ["Costa de Karnataka, Ghats occidentales (Kodagu, Chikmagalur) y meseta del Decán.", "Las cataratas de Jog, en el Sharavathi, caen 253 m."],
        hist: ["Hampi fue la capital del Imperio Vijayanagara (1336-1565), una de las ciudades más ricas del mundo en su época.", "Tipu Sultan, el «tigre de Mysore», luchó contra los británicos hasta morir en 1799."],
        eco: ["Bengaluru concentra la industria informática y las startups: Infosys, Wipro y miles de empresas.", "Es el mayor productor de café de India (Kodagu, Chikmagalur) y produce seda de Mysore y sándalo."],
        nat: ["Ghats occidentales: bosques lluviosos, Patrimonio Mundial."],
        fauna: ["Tiene una de las mayores poblaciones de tigres (Nagarhole, Bandipur) y de elefantes asiáticos del país."],
        rel: ["Shravanabelagola: estatua monolítica jainista de Bahubali (s. X), de 17 m. Cada 12 años se baña con leche y azafrán.", "Udupi (Krishna) y la tradición lingayat de Basava (s. XII)."],
        events: ["Dasara de Mysore (septiembre-octubre): el palacio se ilumina con unas 100.000 bombillas y hay desfile de elefantes."]
      } }),
    kerala: st({ name: "Kerala", local: "കേരളം · «El país de Dios»", ll: [10.4, 76.4],
      tagline: "Lagunas, especias y los mejores indicadores sociales de India.",
      facts: [["Capital", "Thiruvananthapuram"], ["Población (2011)", "33,4 M"], ["Superficie", "38.863 km²"], ["Lengua", "Malayalam"]],
      sections: {
        geo: ["Una franja entre el mar Arábigo y los Ghats occidentales. Los backwaters son una red de lagunas y canales de cientos de kilómetros.", "En Kerala entra el monzón en India, hacia el 1 de junio."],
        demo: ["Alfabetización del 94% (2011), la mayor de India, y esperanza de vida de unos 75 años.", "Hay más mujeres que hombres, y mucha emigración al Golfo Pérsico."],
        hist: ["Las especias (pimienta, cardamomo) atrajeron a romanos, árabes, chinos y portugueses. Vasco da Gama llegó a Kozhikode (Calicut) en 1498."],
        pol: ["En 1957 eligió uno de los primeros gobiernos comunistas del mundo salidos de las urnas.", "La política se alterna entre el frente de izquierdas (LDF) y el del Congreso (UDF)."],
        eco: ["Remesas de emigrantes, turismo, especias, caucho y coco."],
        rel: ["Unos 55% hindúes, 27% musulmanes y 18% cristianos (2011).", "Hay cristianos siro-malabares que atribuyen su origen al apóstol Tomás, y una sinagoga de 1568 en Kochi.", "Sabarimala recibe millones de peregrinos de Ayyappa."],
        events: ["Onam (agosto-septiembre): banquete sadya sobre hoja de plátano y carreras de barcas serpiente.", "Teyyam y Kathakali, formas de teatro y danza ritual."]
      } }),
    madhyapradesh: st({ name: "Madhya Pradesh", local: "मध्य प्रदेश · «Provincia central»", ll: [23.5, 78.3],
      tagline: "El corazón de India: tigres, Khajuraho y estupas de Sanchi.",
      facts: [["Capital", "Bhopal"], ["Población (2011)", "72,6 M"], ["Superficie", "308.252 km²"], ["Lengua", "Hindi"]],
      sections: {
        geo: ["Es el segundo estado más grande. Lo atraviesan las cordilleras Vindhya y Satpura, entre las que corre el Narmada hacia el oeste."],
        hist: ["En Bhimbetka hay abrigos rocosos con pinturas de hace más de 10.000 años (Patrimonio Mundial).", "Sanchi conserva la gran estupa encargada por Ashoka. Khajuraho, templos chandela (s. X-XI)."],
        events: ["1984: el desastre de Bhopal. Una fuga de gas de la fábrica de Union Carbide mató a miles de personas. Es el peor accidente industrial de la historia."],
        nat: ["Lo llaman el «estado del tigre»: en 2022 tenía la mayor población de tigres de India, unos 785."],
        fauna: ["Kanha (barasinga), Bandhavgarh (de las mayores densidades de tigres), Pench (la reserva del Libro de la selva) y Kuno, donde se reintrodujeron guepardos africanos desde 2022."],
        rel: ["Ujjain: Mahakaleshwar (jyotirlinga) y sede del Kumbh Mela.", "Omkareshwar, isla con forma de «Om» en el Narmada."],
        eco: ["Soja, trigo, legumbres y diamantes de Panna, la única mina de diamantes activa de India."]
      } }),
    maharashtra: st({ name: "Maharashtra", local: "महाराष्ट्र", ll: [19.4, 76.2],
      tagline: "Mumbai, cuevas de Ajanta y Ellora, y el imperio maratha.",
      facts: [["Capital", "Mumbai"], ["Población (2011)", "112,4 M"], ["Superficie", "307.713 km²"], ["Lengua", "Maratí"]],
      sections: {
        geo: ["Costa del Konkan, Ghats occidentales (Sahyadri) y meseta del Decán basáltica, formada por coladas de lava de hace unos 66 millones de años."],
        hist: ["Chhatrapati Shivaji fundó el Imperio maratha en el siglo XVII. Sus fortalezas de colina están en la lista del Patrimonio Mundial (2025).", "Ajanta (pinturas budistas, s. II a.C.-VI d.C.) y Ellora (templos budistas, hindúes y jainistas excavados en la roca)."],
        eco: ["Es la mayor economía estatal de India. Mumbai es la capital financiera (bolsa, Banco de la Reserva de India, Bollywood).", "Pune: automoción e informática. Nagpur: naranjas."],
        stats: ["Es el segundo estado más poblado."],
        rel: ["Pandharpur (Vithoba) y la peregrinación a pie del wari.", "Shirdi (Sai Baba) y la tradición de los santos poetas, como Tukaram y Dnyaneshwar."],
        events: ["Ganesh Chaturthi (agosto-septiembre): diez días de fiesta y estatuas de Ganesha sumergidas en el mar.", "Gudi Padwa: el año nuevo maratí."]
      } }),
    manipur: st({ name: "Manipur", local: "ꯃꯅꯤꯄꯨꯔ", ll: [24.7, 93.9],
      tagline: "Un valle rodeado de colinas, con el único parque nacional flotante del mundo.",
      facts: [["Capital", "Imphal"], ["Población (2011)", "2,86 M"], ["Superficie", "22.327 km²"], ["Lengua", "Meitei (manipurí)"]],
      sections: {
        geo: ["El lago Loktak tiene islas flotantes de vegetación (phumdis). Allí está Keibul Lamjao, el único parque nacional flotante del mundo."],
        hist: ["Batalla de Imphal-Kohima (1944): los Aliados frenaron aquí la invasión japonesa de India."],
        pol: ["Desde 2023 sufre un grave conflicto entre las comunidades meitei y kuki-zo, con cientos de muertos y miles de desplazados."],
        fauna: ["El sangai, ciervo de las cejas, solo vive en Keibul Lamjao."],
        events: ["En Manipur nació el polo moderno (sagol kangjei). El campo de Imphal es de los más antiguos del mundo.", "Danza clásica manipurí y el arte marcial thang-ta."]
      } }),
    meghalaya: st({ name: "Meghalaya", local: "«Morada de las nubes»", ll: [25.5, 91.3],
      tagline: "Uno de los lugares más lluviosos del planeta, con puentes de raíces vivas.",
      facts: [["Capital", "Shillong"], ["Población (2011)", "2,97 M"], ["Superficie", "22.429 km²"], ["Lengua", "Khasi, garo, inglés"]],
      sections: {
        geo: ["Mawsynram y Cherrapunji compiten por el récord de lugar más lluvioso del mundo: más de 11.000 mm al año.", "Tiene algunas de las cuevas más largas de Asia del Sur."],
        demo: ["Las sociedades khasi y garo son matrilineales: el apellido y la herencia pasan por la madre. La hija menor suele heredar la casa."],
        nat: ["Los puentes de raíces vivas se tejen guiando raíces de higueras durante décadas (Nongriat)."],
        rel: ["Mayoría cristiana (alrededor del 75%), además de la fe tradicional Niam Khasi."],
        events: ["Shad Suk Mynsiem, la danza khasi de primavera."]
      } }),
    mizoram: st({ name: "Mizoram", local: "«Tierra de los montañeses»", ll: [23.3, 92.8],
      tagline: "Colinas de bambú, ciudades en ladera y alfabetización altísima.",
      facts: [["Capital", "Aizawl"], ["Población (2011)", "1,10 M"], ["Superficie", "21.081 km²"], ["Lengua", "Mizo"]],
      sections: {
        geo: ["Colinas cubiertas de bambú. La floración del bambú cada unos 48 años (mautam) desata plagas de ratas y hambrunas."],
        demo: ["Su alfabetización es de las mayores de India: más del 91% en 2011."],
        hist: ["La insurgencia del Frente Nacional Mizo terminó con el Acuerdo de Paz de 1986, uno de los más duraderos de India."],
        rel: ["Mayoría cristiana presbiteriana (alrededor del 87%)."],
        events: ["Chapchar Kut: fiesta de primavera con la danza de bambú cheraw."]
      } }),
    nagaland: st({ name: "Nagaland", local: "«Tierra de los naga»", ll: [26.1, 94.4],
      tagline: "Dieciséis tribus naga, antiguos cazadores de cabezas y el Festival del Cálao.",
      facts: [["Capital", "Kohima"], ["Población (2011)", "1,98 M"], ["Superficie", "16.579 km²"], ["Lengua oficial", "Inglés"]],
      sections: {
        geo: ["Montañoso. El monte Saramati (3.826 m) está en la frontera con Myanmar."],
        hist: ["En Kohima (1944), la batalla en la pista de tenis del comisario británico frenó el avance japonés. Desde 1963 es estado.", "Hasta el siglo XX, varias tribus practicaban la caza de cabezas."],
        rel: ["Es uno de los estados con mayor proporción de bautistas del mundo: alrededor del 88% de la población es cristiana."],
        events: ["Festival del Cálao (Hornbill), del 1 al 10 de diciembre, en Kisama: todas las tribus en un mismo lugar."],
        fauna: ["El tragopán de Blyth es el ave estatal. Pangti es famosa por proteger a los halcones del Amur, que antes se cazaban en masa."]
      } }),
    odisha: st({ name: "Odisha", local: "ଓଡ଼ିଶା", ll: [20.5, 84.4],
      tagline: "Templos del Sol y de Jagannath, tortugas y la tradición de danza odissi.",
      facts: [["Capital", "Bhubaneswar"], ["Población (2011)", "42,0 M"], ["Superficie", "155.707 km²"], ["Lengua", "Odia"]],
      sections: {
        geo: ["Unos 480 km de costa en el golfo de Bengala, el delta del Mahanadi y el lago Chilika, una de las mayores lagunas costeras de Asia."],
        hist: ["La guerra de Kalinga (hacia 261 a.C.) fue tan sangrienta que Ashoka se convirtió al budismo.", "El templo del Sol de Konark (s. XIII) es un carro de piedra con 24 ruedas. Es Patrimonio Mundial."],
        eco: ["Bauxita, hierro y acero. Es uno de los mayores estados mineros."],
        nat: ["Ha pasado de sufrir enormes muertes por ciclones (1999) a ser un modelo mundial de evacuación preventiva."],
        fauna: ["En Gahirmatha y Rushikulya desovan cientos de miles de tortugas golfinas a la vez (arribadas).", "Delfines del Irawadi en Chilika y cocodrilos marinos en Bhitarkanika."],
        rel: ["Puri: el templo de Jagannath, una de las cuatro moradas sagradas (Char Dham)."],
        events: ["Rath Yatra de Puri (junio-julio): enormes carros arrastrados por la multitud. De aquí viene la palabra inglesa «juggernaut»."]
      } }),
    punjab: st({ name: "Punyab", local: "ਪੰਜਾਬ · «Cinco aguas»", ll: [30.9, 75.4],
      tagline: "La tierra de los sijs, el Templo Dorado y la Revolución Verde.",
      facts: [["Capital", "Chandigarh"], ["Población (2011)", "27,7 M"], ["Superficie", "50.362 km²"], ["Lengua", "Panyabí"]],
      sections: {
        geo: ["El nombre significa «cinco ríos». Tras la Partición, a India le quedaron el Sutlej, el Beas y el Ravi."],
        hist: ["En 1947 la Partición dividió el Punyab entre India y Pakistán, con millones de desplazados y cientos de miles de muertos.", "Ranjit Singh fundó el Imperio sij (1799-1849) con capital en Lahore."],
        demo: ["Es el único estado de mayoría sij (alrededor del 58%).", "Tiene una gran diáspora en Canadá, Reino Unido, Australia y Estados Unidos."],
        eco: ["Con la Revolución Verde de los años 60 se convirtió en el granero de India: trigo y arroz. Hoy sufre un fuerte descenso del agua subterránea."],
        rel: ["Amritsar: el Templo Dorado (Harmandir Sahib), corazón del sijismo."],
        events: ["Vaisakhi (13-14 de abril): año nuevo agrícola y aniversario de la fundación de la Khalsa en 1699.", "Ceremonia de cierre de la frontera en Attari-Wagah, cada tarde."]
      } }),
    sikkim: st({ name: "Sikkim", local: "སི་ཀིམ", ll: [27.6, 88.5], zoom: 8,
      tagline: "Un antiguo reino budista a los pies del Kangchenjunga, primer estado 100% ecológico.",
      facts: [["Capital", "Gangtok"], ["Población (2011)", "0,61 M"], ["Superficie", "7.096 km²"], ["Lengua", "Nepalí"]],
      sections: {
        geo: ["De 280 a 8.586 m en menos de 100 km. Lo domina el Kangchenjunga, el pico más alto de India."],
        hist: ["Fue reino de la dinastía Namgyal desde 1642. En 1975, tras un referéndum, se unió a India como estado número 22."],
        stats: ["En 2016 se convirtió en el primer estado de India con agricultura totalmente ecológica."],
        nat: ["El Parque Nacional de Khangchendzonga es Patrimonio Mundial mixto, natural y cultural (2016)."],
        fauna: ["Panda rojo (animal estatal), leopardo de las nieves y más de 500 especies de aves."],
        rel: ["Budismo vajrayana (Rumtek, Pemayangtse) junto al hinduismo nepalí."],
        events: ["Losar (año nuevo tibetano) y Pang Lhabsol, dedicado al dios del Kangchenjunga."]
      } }),
    tamilnadu: st({ name: "Tamil Nadu", local: "தமிழ்நாடு", ll: [11.1, 78.4],
      tagline: "Templos-ciudad, una lengua clásica viva y la industria del sur.",
      facts: [["Capital", "Chennai"], ["Población (2011)", "72,1 M"], ["Superficie", "130.058 km²"], ["Lengua", "Tamil"]],
      sections: {
        geo: ["Costa de Coromandel, delta del Kaveri, montes Nilgiri y Kanyakumari, el extremo sur de India continental, donde se unen tres mares."],
        hist: ["Los Chola (s. IX-XIII) llevaron su flota hasta el sudeste asiático. El gran templo de Thanjavur (1010) es Patrimonio Mundial.", "Mamallapuram: templos pallava tallados junto al mar (s. VII-VIII)."],
        demo: ["El tamil es una de las lenguas clásicas vivas más antiguas, con más de 2.000 años de literatura (Sangam)."],
        eco: ["Es uno de los estados más industrializados: automoción en Chennai (el «Detroit de Asia»), textil en Tiruppur, fábricas de electrónica."],
        pol: ["Los partidos dravídicos (DMK y AIADMK) gobiernan desde 1967. Muchos líderes vienen del cine."],
        rel: ["Madurai (Meenakshi), Srirangam (uno de los mayores templos en uso del mundo) y Rameswaram."],
        events: ["Pongal (enero): cosecha y arroz hervido con leche hasta que rebosa.", "Jallikattu: el toro bravo tradicional, muy debatido."]
      } }),
    telangana: st({ name: "Telangana", local: "తెలంగాణ", ll: [17.9, 79.0],
      tagline: "El estado más joven de India, con Hyderabad, perlas y biryani.",
      facts: [["Capital", "Hyderabad"], ["Población (2011)", "35,0 M"], ["Superficie", "112.077 km²"], ["Lengua", "Telugu, urdu"]],
      sections: {
        geo: ["Meseta del Decán, con rocas graníticas en equilibrio y los ríos Godavari y Krishna."],
        hist: ["Golconda (diamantes como el Koh-i-Noor salieron de sus minas) y la dinastía Qutb Shahi.", "Los nizams de Hyderabad estuvieron entre los hombres más ricos del mundo. En 1948 India anexionó el estado (Operación Polo).", "Se separó de Andhra Pradesh el 2 de junio de 2014."],
        eco: ["Hyderabad es un gran polo tecnológico (HITEC City) y farmacéutico: se la llama la «capital mundial de las vacunas» (Bharat Biotech)."],
        events: ["Bathukamma: fiesta de las mujeres con torres de flores (septiembre-octubre)."]
      } }),
    tripura: st({ name: "Tripura", local: "ত্রিপুরা", ll: [23.8, 91.7], zoom: 8,
      tagline: "Un antiguo reino rodeado casi por completo por Bangladés.",
      facts: [["Capital", "Agartala"], ["Población (2011)", "3,67 M"], ["Superficie", "10.486 km²"], ["Lengua", "Bengalí, kokborok"]],
      sections: {
        hist: ["La dinastía Manikya reinó durante siglos hasta unirse a India en 1949."],
        geo: ["El 84% de su frontera es con Bangladés."],
        eco: ["Caucho, bambú y gas natural."],
        rel: ["Unakoti: relieves gigantes de Shiva tallados en la roca (s. VII-IX)."]
      } }),
    uttarakhand: st({ name: "Uttarakhand", local: "उत्तराखंड", ll: [30.1, 79.2],
      tagline: "Donde nacen el Ganges y el Yamuna: la tierra de los dioses.",
      facts: [["Capital", "Dehradun"], ["Población (2011)", "10,1 M"], ["Superficie", "53.483 km²"], ["Lengua", "Hindi, garhwali, kumaoni"]],
      sections: {
        geo: ["El Ganges nace en el glaciar de Gangotri (Gaumukh) y el Yamuna, en Yamunotri. Nanda Devi (7.816 m) es el pico más alto completamente dentro de India."],
        hist: ["El movimiento Chipko (1973) nació aquí: mujeres de aldeas abrazaban árboles para impedir la tala.", "Se separó de Uttar Pradesh en el año 2000."],
        nat: ["Valle de las Flores y Nanda Devi son Patrimonio Mundial.", "Desastres recientes: la riada de Kedarnath (2013) y el hundimiento de Joshimath (2023)."],
        fauna: ["El parque Jim Corbett (1936) es el más antiguo de India y fue la cuna del Proyecto Tigre (1973)."],
        rel: ["Char Dham: Yamunotri, Gangotri, Kedarnath y Badrinath.", "Haridwar y Rishikesh, a orillas del Ganges."],
        events: ["Kumbh Mela de Haridwar, cada 12 años."]
      } }),
    westbengal: st({ name: "Bengala Occidental", local: "পশ্চিমবঙ্গ", ll: [23.6, 87.9],
      tagline: "Del Himalaya de Darjeeling a los manglares de los Sundarbans.",
      facts: [["Capital", "Calcuta (Kolkata)"], ["Población (2011)", "91,3 M"], ["Superficie", "88.752 km²"], ["Lengua", "Bengalí"]],
      sections: {
        geo: ["Va del Himalaya (Darjeeling, Kangchenjunga a la vista) al delta del Ganges y los Sundarbans.", "Es el estado más densamente poblado después de Bihar."],
        hist: ["Calcuta fue la capital de la India británica hasta 1911.", "El Renacimiento bengalí (s. XIX-XX): Rabindranath Tagore fue el primer Nobel de Literatura no europeo (1913)."],
        pol: ["Gobernado por el Partido Comunista entre 1977 y 2011, uno de los gobiernos comunistas elegidos más largos del mundo. Desde 2011 gobierna el TMC de Mamata Banerjee."],
        eco: ["Té de Darjeeling, arroz, yute y pescado."],
        nat: ["Los Sundarbans son el mayor manglar del mundo, compartido con Bangladés, y Patrimonio Mundial."],
        fauna: ["Los tigres de los Sundarbans nadan entre islas y beben agua salobre."],
        events: ["Durga Puja (septiembre-octubre): miles de pandales artísticos. Es Patrimonio Inmaterial de la UNESCO (2021)."]
      } }),
    jk: ut({ name: "Jammu y Cachemira", local: "جموں و کشمیر · जम्मू और कश्मीर", ll: [33.6, 75.0], zoom: 7,
      tagline: "El valle de Cachemira: lagos, chinares, pashmina y una historia disputada.",
      facts: [["Capital", "Srinagar (verano) / Jammu (invierno)"], ["Población (2011)", "≈12,3 M"], ["Estatus", "Territorio desde 2019"], ["Lenguas", "Cachemir, dogri, urdu"]],
      sections: {
        geo: ["El valle de Cachemira está a unos 1.600 m, rodeado por el Pir Panjal y el Gran Himalaya. Lo cruza el Jhelum."],
        hist: ["En 1947 el maharajá Hari Singh se adhirió a India tras la invasión de milicias desde Pakistán. Desde entonces la región está dividida y disputada entre India, Pakistán y China.", "El mapa muestra las fronteras de Natural Earth. India reclama todo el antiguo estado."],
        pol: ["En 2019 India derogó el estatus especial del artículo 370 y dividió el estado en dos territorios: Jammu y Cachemira, y Ladakh. En 2024 volvió a haber elecciones a la asamblea."],
        eco: ["Turismo (las casas-barco del lago Dal), manzanas, nueces, azafrán de Pampore y chales pashmina."],
        rel: ["Mayoría musulmana. Hay santuarios sufíes (Hazratbal), el templo de Vaishno Devi (millones de peregrinos al año) y la cueva de Amarnath."],
        events: ["Floración de los tulipanes en Srinagar (abril)."]
      } }),
    ladakh: ut({ name: "Ladakh", local: "ལ་དྭགས · «Tierra de los altos pasos»", ll: [34.2, 77.6], zoom: 7,
      tagline: "Desierto de altura a más de 3.000 m, monasterios y cielos limpísimos.",
      facts: [["Capital", "Leh"], ["Población (2011)", "0,27 M"], ["Altitud de Leh", "≈3.500 m"], ["Lengua", "Ladakhi, purgi"]],
      sections: {
        geo: ["Entre el Himalaya y el Karakórum. Lo cruza el Indo. Hay lagos de altura como Pangong Tso (unos 4.250 m, compartido con China)."],
        hist: ["Fue un reino del Himalaya en las rutas de caravanas entre el Tíbet, Cachemira y Asia central.", "Es territorio de la unión, separado de Jammu y Cachemira, desde 2019."],
        demo: ["Mitad budista (Leh) y mitad musulmana (Kargil)."],
        nat: ["Precipitación de menos de 100 mm al año. Se cultiva cebada y albaricoque en los oasis de ríos glaciares.", "Los «stupas de hielo» (glaciares artificiales de Sonam Wangchuk) guardan agua para la primavera."],
        fauna: ["El leopardo de las nieves (Hemis), el yak, la grulla de cuello negro y el kiang, un asno salvaje tibetano."],
        rel: ["Monasterios de Hemis, Thiksey, Diskit y Lamayuru."],
        events: ["Festival de Hemis (junio-julio), con danzas de máscaras cham."]
      } }),
    chandigarh: ut({ name: "Chandigarh", local: "ਚੰਡੀਗੜ੍ਹ", ll: [30.73, 76.78], zoom: 12,
      tagline: "La ciudad modernista de Le Corbusier, capital de dos estados.",
      facts: [["Superficie", "114 km²"], ["Población (2011)", "1,06 M"], ["Diseño", "Le Corbusier, años 50"], ["Capital de", "Punyab y Haryana"]],
      sections: {
        hist: ["Nehru la encargó tras la Partición, porque Lahore había quedado en Pakistán. El Complejo del Capitolio de Le Corbusier es Patrimonio Mundial (2016)."],
        geo: ["Tiene una cuadrícula de sectores numerados (no hay sector 13) al pie de los Shivalik."],
        stats: ["Tiene una de las rentas per cápita más altas de India."],
        nat: ["El Rock Garden de Nek Chand: miles de esculturas hechas con desechos, construidas en secreto desde 1957."]
      } }),
    puducherry: ut({ name: "Puducherry", local: "புதுச்சேரி · Pondichéry", ll: [11.93, 79.83], zoom: 12,
      tagline: "El antiguo enclave francés del sur.",
      facts: [["Superficie", "479 km²"], ["Población (2011)", "1,25 M"], ["Francesa hasta", "1954"], ["Lenguas", "Tamil, francés (histórica)"]],
      sections: {
        hist: ["Capital de la India francesa hasta 1954. Se integró formalmente en India en 1962. Tiene cuatro enclaves separados: Puducherry, Karaikal, Mahé y Yanam."],
        rel: ["El ashram de Sri Aurobindo y Auroville (1968), una ciudad internacional experimental."],
        geo: ["El barrio francés (Ville Blanche) tiene calles con nombres franceses y policías con quepis rojo."]
      } }),
    andaman: ut({ name: "Islas Andamán y Nicobar", local: "Andaman & Nicobar", ll: [11.7, 92.7], zoom: 6,
      tagline: "Unas 570 islas en el mar de Andamán, más cerca de Myanmar que de India continental.",
      facts: [["Capital", "Sri Vijaya Puram"], ["Población (2011)", "0,38 M"], ["Superficie", "8.249 km²"], ["Islas", "≈570"]],
      sections: {
        hist: ["La Cárcel Celular (1906) fue la prisión británica de los presos políticos indios («Kala Pani»).", "En 2024 la capital, Port Blair, se renombró Sri Vijaya Puram."],
        demo: ["En North Sentinel vive el pueblo sentinelés, uno de los últimos sin contacto del mundo. Está prohibido acercarse.", "Otros pueblos nativos: jarawa, onge, gran andamanés y shompen."],
        nat: ["Arrecifes de coral y playas como Radhanagar (Havelock). Barren Island es el único volcán activo de Asia del Sur."],
        events: ["El tsunami de 2004 golpeó con fuerza las Nicobar."]
      } }),
    lakshadweep: ut({ name: "Laquedivas", local: "Lakshadweep · «Cien mil islas»", ll: [10.57, 72.64], zoom: 8,
      tagline: "36 islas de coral en el mar Arábigo, el territorio más pequeño de India.",
      facts: [["Capital", "Kavaratti"], ["Población (2011)", "64.473"], ["Superficie", "32 km²"], ["Lengua", "Malayalam, jeseri"]],
      sections: {
        geo: ["Atolones de coral sobre una cordillera submarina que continúa hacia las Maldivas."],
        demo: ["Más del 90% de la población es musulmana y pertenece a tribus reconocidas.", "Hace falta un permiso para visitarlas."],
        eco: ["Pesca de atún bonito y fibra de coco."]
      } }),
    dnhdd: ut({ name: "Dadra y Nagar Haveli y Damán y Diu", local: "", ll: [20.4, 72.85], zoom: 9,
      tagline: "Antiguos enclaves portugueses unidos en un solo territorio en 2020.",
      facts: [["Capital", "Damán"], ["Población (2011)", "≈0,59 M"], ["Superficie", "603 km²"], ["Portugués hasta", "1954 / 1961"]],
      sections: {
        hist: ["Damán y Diu fueron portugueses hasta 1961. Dadra y Nagar Haveli se liberó en 1954.", "Las fortalezas portuguesas de Diu y Damán se conservan junto al mar."],
        eco: ["Industria favorecida por impuestos bajos."]
      } })
  });
  Object.assign(window.STATE_KEY, {
    "Andhra Pradesh": "andhra", "Arunachal Pradesh": "arunachal", "Assam": "assam", "Bihar": "bihar", "Chhattisgarh": "chhattisgarh",
    "Goa": "goa", "Gujarat": "gujarat", "Haryana": "haryana", "Himachal Pradesh": "himachal", "Jharkhand": "jharkhand",
    "Karnataka": "karnataka", "Kerala": "kerala", "Madhya Pradesh": "madhyapradesh", "Maharashtra": "maharashtra", "Manipur": "manipur",
    "Meghalaya": "meghalaya", "Mizoram": "mizoram", "Nagaland": "nagaland", "Odisha": "odisha", "Punjab": "punjab", "Sikkim": "sikkim",
    "Tamil Nadu": "tamilnadu", "Telangana": "telangana", "Tripura": "tripura", "Uttarakhand": "uttarakhand", "West Bengal": "westbengal",
    "Jammu and Kashmir": "jk", "Ladakh": "ladakh", "Chandigarh": "chandigarh", "Puducherry": "puducherry",
    "Andaman and Nicobar": "andaman", "Lakshadweep": "lakshadweep", "Dadra and Nagar Haveli and Daman and Diu": "dnhdd"
  });
})();
