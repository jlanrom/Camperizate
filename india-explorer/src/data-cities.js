/* Ciudades y lugares fuera de la ruta principal (o cerca de ella). Población: censo 2011. */
(function () {
  const c = (o) => Object.assign({ level: "ciudad", zoom: 12 }, o);
  Object.assign(window.PLACES, {
    jaipur: c({ name: "Jaipur", local: "जयपुर · Ciudad Rosa", ll: [26.9124, 75.7873],
      tagline: "La capital rosa de Rajastán, una ciudad planificada con astronomía.",
      facts: [["Estado", "Rajastán (capital)"], ["Población (2011)", "3,0 M"], ["Fundación", "1727"], ["Desde Agra", "≈240 km"]],
      sections: {
        geo: ["En una llanura semiárida rodeada de colinas Aravalli coronadas de fuertes (Nahargarh, Jaigarh, Amber)."],
        hist: ["La fundó en 1727 Sawai Jai Singh II, rey kachwaha, astrónomo y matemático, con trazado en cuadrícula según el Vastu Shastra y el arquitecto Vidyadhar Bhattacharya.", "Se pintó de rosa (color de hospitalidad) para la visita del príncipe de Gales en 1876."],
        stats: ["La ciudad amurallada es Patrimonio Mundial (2019). También lo son el Jantar Mantar (2010) y el fuerte de Amber (2013)."],
        eco: ["Gemas (uno de los mayores centros de tallado de esmeraldas del mundo), joyería, textiles estampados de Sanganer y Bagru, y cerámica azul."],
        pol: ["Capital de Rajastán y sede de su asamblea."],
        nat: ["Lago Man Sagar, con el palacio Jal Mahal semihundido."],
        fauna: ["En Jhalana, dentro de la ciudad, hay un bosque con leopardos."],
        rel: ["Templo de Govind Dev Ji (Krishna) junto al palacio, y templo de Galta, con monos y estanques."],
        events: ["Festival de Literatura de Jaipur (enero), uno de los mayores del mundo.", "Teej y Gangaur con procesiones reales."]
      },
      quiz: [
        { q: "¿Por qué Jaipur es rosa?", a: ["Por la arena", "Se pintó en 1876 para recibir al príncipe de Gales", "Por una ley mogola", "Por el atardecer"], c: 1, why: "El rosa simboliza la hospitalidad." },
        { q: "¿Qué hay en el Jantar Mantar?", a: ["Un mercado", "Instrumentos astronómicos gigantes", "Un templo jainista", "Tumbas"], c: 1, why: "Es un observatorio de Jai Singh II, con un reloj de sol de 27 m." },
        { q: "¿En qué piedras está especializada Jaipur?", a: ["Diamantes", "Esmeraldas y otras gemas de color", "Perlas", "Ámbar"], c: 1, why: "Es uno de los mayores centros de tallado de esmeraldas." }
      ] }),
    pushkar: c({ name: "Pushkar y Ajmer", local: "पुष्कर · अजमेर", ll: [26.49, 74.62], zoom: 12, level: "lugar",
      tagline: "Una ciudad santa hindú y un gran santuario sufí, separados por una colina.",
      facts: [["Estado", "Rajastán"], ["Distancia entre ellas", "≈15 km"], ["Lago sagrado", "Pushkar Sarovar"], ["Feria", "Octubre-noviembre"]],
      sections: {
        geo: ["Pushkar rodea un lago sagrado al otro lado del monte Nag, junto a las dunas del Thar. Ajmer está en un valle de los Aravalli, con el lago Ana Sagar (s. XII)."],
        hist: ["Ajmer fue capital de los Chauhan (Prithviraj) y una base mogola. Allí recibió Jahangir en 1616 al embajador inglés Thomas Roe."],
        rel: ["Pushkar tiene uno de los poquísimos templos dedicados a Brahma. Hay 52 ghats alrededor del lago. Está prohibida la carne, el alcohol y los huevos.", "Ajmer Sharif: la dargah de Moinuddin Chishti (m. 1236), visitada por personas de todas las religiones. Akbar peregrinó a pie hasta aquí."],
        events: ["Feria de Pushkar (Kartik Purnima): cientos de miles de personas, camellos y ganado.", "El Urs de Ajmer: aniversario del santo, con qawwali día y noche."],
        eco: ["Turismo, comercio de rosas (pétalos para ofrendas) y comercio ganadero."]
      },
      quiz: [
        { q: "¿A qué dios está dedicado el templo más famoso de Pushkar?", a: ["Shiva", "Brahma", "Ganesha", "Hanuman"], c: 1, why: "Es uno de los pocos templos de Brahma." },
        { q: "¿Quién está enterrado en Ajmer Sharif?", a: ["Akbar", "Moinuddin Chishti", "Nizamuddin Auliya", "Salim Chishti"], c: 1, why: "El fundador de la orden chishti en India." },
        { q: "¿Qué animal protagoniza la feria de Pushkar?", a: ["Elefante", "Camello", "Tigre", "Caballo"], c: 1, why: "Es una de las mayores ferias de camellos del mundo." }
      ] }),
    jaisalmer: c({ name: "Jaisalmer", local: "जैसलमेर · Ciudad Dorada", ll: [26.9157, 70.9083],
      tagline: "Una fortaleza de arenisca dorada viva en mitad del Thar.",
      facts: [["Estado", "Rajastán"], ["Población (2011)", "0,09 M"], ["Fundación", "1156"], ["Desde Jodhpur", "≈285 km"]],
      sections: {
        geo: ["En pleno desierto de Thar, a unos 100 km de Pakistán. Dunas de Sam y Khuri."],
        hist: ["Fundada en 1156 por Rawal Jaisal, del clan Bhati. Se enriqueció con las caravanas de la Ruta de la Seda hacia Persia y Arabia.", "Los mercaderes levantaron havelis tallados como encaje (Patwon ki Haveli)."],
        stats: ["Es uno de los pocos fuertes «vivos» del mundo: unas 3.000 personas viven dentro de sus murallas. Es Patrimonio Mundial (2013)."],
        nat: ["El Parque Nacional del Desierto protege los últimos hábitats de la avutarda india."],
        eco: ["Turismo de desierto (safaris en camello), piedra amarilla y energía eólica y solar."],
        events: ["Festival del Desierto (enero-febrero), con concursos de bigotes y carreras de camellos."],
        rel: ["Templos jainistas de los siglos XII-XV dentro del fuerte, con bibliotecas de manuscritos."]
      },
      quiz: [
        { q: "¿Qué hace especial al fuerte de Jaisalmer?", a: ["Es de mármol", "Hay gente viviendo dentro", "Está bajo tierra", "Flota en un lago"], c: 1, why: "Es un «fuerte vivo» habitado." },
        { q: "¿De qué se enriqueció Jaisalmer?", a: ["Del petróleo", "De las caravanas comerciales", "De la pesca", "Del té"], c: 1, why: "Era una escala de caravanas hacia Asia central y Persia." }
      ] }),
    chittorgarh: c({ name: "Chittorgarh", local: "चित्तौड़गढ़", ll: [24.8865, 74.6453], level: "lugar",
      tagline: "La mayor fortaleza de India y la leyenda trágica de la reina Padmini.",
      facts: [["Estado", "Rajastán"], ["Superficie del fuerte", "≈280 ha"], ["Desde Udaipur", "≈115 km"], ["UNESCO", "2013"]],
      sections: {
        hist: ["Capital de Mewar hasta 1568. Sufrió tres grandes asedios: Alauddin Khilji (1303), Bahadur Shah de Gujarat (1535) y Akbar (1567-1568).", "Tras cada derrota, según la tradición, las mujeres cometieron jauhar (suicidio colectivo en el fuego) y los hombres salieron a morir."],
        stats: ["Es uno de los mayores fuertes de India: una meseta de unos 3 km de largo con 65 edificios históricos."],
        rel: ["Templo de Meera Bai, la princesa poeta devota de Krishna (s. XVI)."],
        events: ["La Torre de la Victoria (Vijay Stambha, 1448) conmemora una victoria de Rana Kumbha sobre Malwa."]
      },
      quiz: [
        { q: "¿Qué emperador mogol tomó Chittorgarh en 1568?", a: ["Babur", "Akbar", "Aurangzeb", "Shah Jahan"], c: 1, why: "Akbar. Udai Singh ya había fundado Udaipur." }
      ] }),
    mountabu: c({ name: "Monte Abu", local: "माउंट आबू", ll: [24.5926, 72.7156], level: "lugar",
      tagline: "El único hill station de Rajastán, con templos jainistas de mármol increíbles.",
      facts: [["Altitud", "≈1.220 m"], ["Pico", "Guru Shikhar, 1.722 m"], ["Estado", "Rajastán"], ["Templos", "Dilwara, s. XI-XIII"]],
      sections: {
        geo: ["Una meseta aislada en el extremo sur de los Aravalli, más fresca y verde que el desierto. Lago Nakki."],
        rel: ["Templos de Dilwara (1031-1582): la talla de mármol más fina de India. El Vimal Vasahi está dedicado a Adinath.", "Guru Shikhar: templo de Dattatreya en la cima."],
        fauna: ["Es un santuario de fauna con osos bezudos, leopardos y el endémico Dicliptera abuensis, una planta."]
      } }),
    mathura: c({ name: "Mathura y Vrindavan", local: "मथुरा · वृन्दावन", ll: [27.5530, 77.6730], level: "lugar",
      tagline: "La tierra de la infancia de Krishna, entre Delhi y Agra.",
      facts: [["Estado", "Uttar Pradesh"], ["Desde Agra", "≈55 km"], ["Templos en Vrindavan", "Miles"], ["Región", "Braj"]],
      sections: {
        hist: ["Mathura fue capital kushana y gran centro de escultura (s. I-III): aquí se hicieron algunas de las primeras imágenes de Buda."],
        rel: ["Según la tradición, Krishna nació en Mathura (Krishna Janmabhoomi) y pasó su juventud en Vrindavan entre pastoras (gopis).", "Vrindavan acoge a miles de viudas que viven del canto devocional, y la sede del movimiento Hare Krishna (ISKCON)."],
        events: ["Holi de Braj: dura semanas. En Lathmar Holi (Barsana) las mujeres «golpean» a los hombres con palos.", "Janmashtami (agosto): nacimiento de Krishna a medianoche."]
      },
      quiz: [
        { q: "¿De qué dios es la tierra de Mathura y Vrindavan?", a: ["Rama", "Krishna", "Shiva", "Ganesha"], c: 1, why: "Krishna nació en Mathura según la tradición." }
      ] }),
    varanasi: c({ name: "Varanasi", local: "वाराणसी · Kashi · Benarés", ll: [25.3176, 82.9739],
      tagline: "Una de las ciudades habitadas más antiguas del mundo, a orillas del Ganges.",
      facts: [["Estado", "Uttar Pradesh"], ["Población (2011)", "1,2 M"], ["Ghats", "≈84"], ["Desde Agra", "≈600 km"]],
      sections: {
        geo: ["En la orilla oeste del Ganges, donde el río gira hacia el norte. La orilla este se deja casi vacía."],
        hist: ["Habitada desde hace unos 3.000 años. Mark Twain escribió que es «más antigua que la historia»."],
        rel: ["Morir y ser incinerado aquí da moksha, la liberación del ciclo de renacimientos. En Manikarnika las piras arden día y noche.", "Templo de Kashi Vishwanath, uno de los 12 jyotirlingas.", "Sarnath, a 10 km, es el lugar del primer sermón de Buda."],
        eco: ["Seda y brocados de Benarés, alfombras, música (escuela de Benarés: Ravi Shankar, Bismillah Khan) y turismo religioso."],
        pol: ["Es la circunscripción del primer ministro Narendra Modi desde 2014."],
        fauna: ["En el Ganges viven delfines de río, ciegos, que se orientan por ecolocalización."],
        events: ["Ganga Aarti cada atardecer en Dashashwamedh Ghat.", "Dev Deepawali (noviembre): millones de lámparas en los ghats."]
      },
      quiz: [
        { q: "¿Por qué muchos hindúes desean morir en Varanasi?", a: ["Por el clima", "Para alcanzar moksha, la liberación", "Por los hospitales", "Por tradición militar"], c: 1, why: "Se cree que libera del ciclo de renacimientos." },
        { q: "¿Qué pasa cada atardecer en Dashashwamedh Ghat?", a: ["Un mercado", "La Ganga Aarti", "Carreras de barcas", "Nada"], c: 1, why: "Es una ceremonia de luces y cánticos al río." },
        { q: "¿Qué lugar budista está a 10 km?", a: ["Bodh Gaya", "Sarnath", "Lumbini", "Sanchi"], c: 1, why: "Sarnath, donde Buda dio su primer sermón." }
      ] }),
    amritsar: c({ name: "Amritsar", local: "ਅੰਮ੍ਰਿਤਸਰ", ll: [31.6340, 74.8723],
      tagline: "El Templo Dorado, el langar más grande del mundo y la frontera de Wagah.",
      facts: [["Estado", "Punyab"], ["Población (2011)", "1,1 M"], ["Fundación", "1577"], ["A la frontera", "≈30 km"]],
      sections: {
        hist: ["El cuarto gurú, Ram Das, fundó la ciudad y excavó el estanque sagrado (amrit sarovar, «estanque del néctar»).", "13 de abril de 1919: masacre de Jallianwala Bagh. Las tropas del general Dyer dispararon contra una multitud desarmada y murieron cientos de personas.", "1984: la Operación Estrella Azul del ejército en el Templo Dorado y, en represalia, el asesinato de Indira Gandhi."],
        rel: ["Harmandir Sahib (Templo Dorado): tiene cuatro puertas, abiertas a todas las castas y religiones. El Guru Granth Sahib se lee sin interrupción.", "Su langar sirve comida gratis a entre 50.000 y 100.000 personas al día."],
        events: ["Ceremonia de bajada de banderas en Attari-Wagah, cada tarde, con soldados indios y pakistaníes en un desfile teatral."],
        eco: ["Comercio, turismo religioso y gastronomía: kulcha de Amritsar, lassi y pescado frito."]
      },
      quiz: [
        { q: "¿Cuántas personas come a diario en el langar del Templo Dorado?", a: ["Unas 500", "Unas 5.000", "Entre 50.000 y 100.000", "Un millón"], c: 2, why: "Es uno de los comedores gratuitos más grandes del mundo." },
        { q: "¿Qué ocurrió en Jallianwala Bagh en 1919?", a: ["Una boda real", "Una masacre colonial", "Un terremoto", "Una victoria sij"], c: 1, why: "Las tropas británicas dispararon contra una multitud desarmada." }
      ] }),
    rishikesh: c({ name: "Rishikesh y Haridwar", local: "ऋषिकेश · हरिद्वार", ll: [30.0869, 78.2676], level: "lugar",
      tagline: "Donde el Ganges sale del Himalaya: yoga, ashrams y peregrinos.",
      facts: [["Estado", "Uttarakhand"], ["Altitud", "≈370 m"], ["Entre ambas", "≈25 km"], ["Fama", "Capital mundial del yoga"]],
      sections: {
        geo: ["El Ganges, todavía verde y frío, sale de las montañas en Rishikesh y entra en la llanura en Haridwar."],
        hist: ["En 1968 los Beatles pasaron semanas en el ashram de Maharishi Mahesh Yogi y escribieron muchas de las canciones del Álbum Blanco."],
        rel: ["Haridwar es una de las cuatro sedes del Kumbh Mela. La Ganga Aarti de Har Ki Pauri es multitudinaria.", "En Rishikesh están prohibidos la carne y el alcohol."],
        eco: ["Turismo de yoga y rafting en el Ganges."]
      } }),
    leh: c({ name: "Leh", local: "སླེ", ll: [34.1526, 77.5771],
      tagline: "Capital de Ladakh a 3.500 m: palacio, monasterios y pasos de montaña.",
      facts: [["Altitud", "≈3.500 m"], ["Territorio", "Ladakh"], ["Población (2011)", "≈31.000"], ["Clima", "Desierto frío"]],
      sections: {
        geo: ["En el valle del Indo. Hay que aclimatarse al menos dos días por el mal de altura."],
        hist: ["El palacio de Leh (s. XVII), de nueve pisos, recuerda al Potala de Lhasa."],
        rel: ["Shanti Stupa (1991) y monasterios cercanos: Thiksey, Hemis y Spituk."],
        events: ["Las carreteras de Manali y Srinagar solo abren de mayo-junio a octubre."]
      } }),
    mumbai: c({ name: "Mumbai", local: "मुंबई · Bombay", ll: [18.9388, 72.8354], zoom: 11,
      tagline: "La ciudad de los sueños: finanzas, Bollywood y siete islas unidas.",
      facts: [["Estado", "Maharashtra (capital)"], ["Población (2011)", "12,4 M"], ["Área urbana", ">20 M"], ["Islas originales", "7"]],
      sections: {
        geo: ["Siete islas unidas por rellenos (siglos XVIII-XIX) en una península del mar Arábigo."],
        hist: ["Portugal se la cedió a Inglaterra en 1661 como dote de Catalina de Braganza.", "La Puerta de la India (1924) conmemora la visita de Jorge V. En 1948 salieron por ella las últimas tropas británicas."],
        eco: ["Es la capital financiera: bolsa (BSE, la más antigua de Asia, de 1875), Banco de la Reserva y sedes de Tata y Reliance.", "Bollywood produce cientos de películas en hindi al año."],
        demo: ["Dharavi es uno de los mayores barrios informales de Asia, con una economía de miles de pequeños talleres.", "Los dabbawalas reparten unas 200.000 fiambreras al día con un sistema casi sin errores."],
        events: ["26 de noviembre de 2008: atentados terroristas en el hotel Taj, la estación CST y otros lugares.", "Ganesh Chaturthi: la ciudad entera sale a la calle."],
        rel: ["Siddhivinayak (Ganesha), la mezquita Haji Ali sobre el mar y templos parsis del fuego."],
        nat: ["El Parque Nacional Sanjay Gandhi, dentro de la ciudad, tiene leopardos."]
      },
      quiz: [
        { q: "¿Cómo llegó Bombay a manos inglesas?", a: ["Por guerra", "Como dote de Catalina de Braganza", "Comprada a los mogoles", "Por un tratado con Francia"], c: 1, why: "En 1661, al casarse con Carlos II." },
        { q: "¿Qué hacen los dabbawalas?", a: ["Venden té", "Reparten fiambreras de comida", "Conducen taxis", "Limpian playas"], c: 1, why: "Unas 200.000 al día, con un código de colores." }
      ] }),
    kolkata: c({ name: "Calcuta", local: "কলকাতা · Kolkata", ll: [22.5726, 88.3639], zoom: 11,
      tagline: "La antigua capital del Raj, ciudad de poetas, Nobel y Durga Puja.",
      facts: [["Estado", "Bengala Occidental"], ["Población (2011)", "4,5 M"], ["Área urbana", ">14 M"], ["Fundación británica", "1690"]],
      sections: {
        geo: ["Sobre el río Hugli, brazo del Ganges, a unos 150 km del mar."],
        hist: ["Job Charnock fundó el puesto comercial británico en 1690. Fue capital de la India británica hasta 1911.", "Victoria Memorial (1921), en mármol de Makrana como el Taj."],
        demo: ["Cuna de cuatro premios Nobel: Tagore, Ronald Ross, Madre Teresa y Amartya Sen."],
        rel: ["Templo de Kalighat (Kali), Dakshineswar y la casa madre de las Misioneras de la Caridad."],
        eco: ["Puerto, yute y té. Los tranvías de Calcuta son de los más antiguos de Asia."],
        events: ["Durga Puja: Patrimonio Inmaterial de la UNESCO."]
      } }),
    bengaluru: c({ name: "Bengaluru", local: "ಬೆಂಗಳೂರು · Bangalore", ll: [12.9716, 77.5946], zoom: 11,
      tagline: "El Silicon Valley de India, a 900 m de altitud.",
      facts: [["Estado", "Karnataka (capital)"], ["Población (2011)", "8,4 M"], ["Altitud", "≈920 m"], ["Apodo", "Ciudad jardín"]],
      sections: {
        geo: ["En la meseta del Decán, con clima suave todo el año. Antes tenía cientos de lagos."],
        hist: ["Fundada por Kempe Gowda en 1537. Fue acantonamiento británico."],
        eco: ["Capital de la informática y las startups de India (Infosys, Wipro, Flipkart). También sede de la agencia espacial ISRO, que llevó una sonda al polo sur lunar en 2023 (Chandrayaan-3)."],
        nat: ["Jardines botánicos de Lalbagh (s. XVIII) y Cubbon Park."]
      } }),
    chennai: c({ name: "Chennai", local: "சென்னை · Madrás", ll: [13.0827, 80.2707], zoom: 11,
      tagline: "La puerta del sur, con la segunda playa urbana más larga del mundo.",
      facts: [["Estado", "Tamil Nadu (capital)"], ["Población (2011)", "4,6 M"], ["Fundación británica", "1639"], ["Playa", "Marina, ≈13 km"]],
      sections: {
        hist: ["El fuerte St. George (1644) fue el primer gran asentamiento inglés en India."],
        eco: ["Automoción (Hyundai, Ford, Renault-Nissan), sanidad e informática. Industria del cine tamil (Kollywood)."],
        rel: ["Templo de Kapaleeshwarar (Shiva) y basílica de Santo Tomé, donde la tradición sitúa la tumba del apóstol Tomás."],
        events: ["Temporada de música carnática de diciembre: cientos de conciertos."]
      } }),
    hyderabad: c({ name: "Hyderabad", local: "హైదరాబాద్ · حیدرآباد", ll: [17.3850, 78.4867], zoom: 11,
      tagline: "La ciudad de los nizams: Charminar, perlas, biryani y tecnología.",
      facts: [["Estado", "Telangana (capital)"], ["Población (2011)", "6,8 M"], ["Fundación", "1591"], ["Monumento", "Charminar"]],
      sections: {
        hist: ["Fundada en 1591 por Muhammad Quli Qutb Shah. El Charminar marca su centro.", "Los nizams gobernaron un estado del tamaño de Francia hasta 1948."],
        eco: ["Industria farmacéutica y tecnológica (HITEC City). Ramoji Film City es uno de los mayores estudios de cine del mundo."],
        demo: ["Ciudad hindú-musulmana con su propio dialecto, el dakhini urdu."]
      } }),
    kochi: c({ name: "Kochi", local: "കൊച്ചി · Cochín", ll: [9.9658, 76.2421], zoom: 12,
      tagline: "El puerto de las especias: redes chinas, sinagoga e iglesia portuguesa.",
      facts: [["Estado", "Kerala"], ["Población (2011)", "0,6 M (ciudad)"], ["Fundación portuguesa", "1503"], ["Bienal", "Kochi-Muziris"]],
      sections: {
        hist: ["Puerto de la pimienta. Los portugueses construyeron aquí en 1503 su primer fuerte en India.", "Vasco da Gama fue enterrado en la iglesia de San Francisco antes de que sus restos se trasladaran a Lisboa."],
        rel: ["La sinagoga Paradesi (1568) de Mattancherry está en el barrio de Jew Town."],
        geo: ["Las redes de pesca chinas de Fort Kochi, posiblemente llegadas con comerciantes de la corte de Kublai Kan."],
        events: ["Bienal de arte Kochi-Muziris (diciembre-marzo)."]
      } }),
    darjeeling: c({ name: "Darjeeling", local: "দার্জিলিং", ll: [27.0410, 88.2663], zoom: 13,
      tagline: "Té de altura, un tren de juguete y el Kangchenjunga al amanecer.",
      facts: [["Estado", "Bengala Occidental"], ["Altitud", "≈2.040 m"], ["Té", "Denominación protegida"], ["Tren", "Desde 1881"]],
      sections: {
        hist: ["Estación de montaña británica, comprada a Sikkim en 1835."],
        eco: ["El té de Darjeeling fue el primer producto indio con indicación geográfica protegida (2004)."],
        events: ["El Darjeeling Himalayan Railway (1881), «toy train», es Patrimonio Mundial. El bucle de Batasia rodea un memorial."],
        nat: ["Desde Tiger Hill, al amanecer, se ven el Kangchenjunga y a veces el Everest."]
      } }),
    khajuraho: c({ name: "Khajuraho", local: "खजुराहो", ll: [24.8318, 79.9199], level: "lugar", zoom: 14,
      tagline: "Templos chandela famosos por sus esculturas, también eróticas.",
      facts: [["Estado", "Madhya Pradesh"], ["Construcción", "950-1050"], ["Templos conservados", "≈25 de 85"], ["UNESCO", "1986"]],
      sections: {
        hist: ["Los construyó la dinastía Chandela. Quedaron ocultos por la selva hasta que un ingeniero británico los «redescubrió» en 1838."],
        rel: ["Hay templos hindúes y jainistas. Las escenas eróticas son menos del 10% de las esculturas: la mayoría muestran dioses, músicos y vida cotidiana."],
        events: ["Festival de Danza de Khajuraho (febrero), con los templos de fondo."]
      } }),
    hampi: c({ name: "Hampi", local: "ಹಂಪಿ", ll: [15.3350, 76.4600], level: "lugar", zoom: 13,
      tagline: "Las ruinas de Vijayanagara entre rocas de granito gigantes.",
      facts: [["Estado", "Karnataka"], ["Capital imperial", "1336-1565"], ["Superficie", "≈4.100 ha"], ["UNESCO", "1986"]],
      sections: {
        hist: ["Capital del Imperio Vijayanagara. Viajeros portugueses la compararon con Roma. Fue saqueada durante meses tras la batalla de Talikota (1565)."],
        geo: ["Paisaje de rocas graníticas redondeadas junto al río Tungabhadra."],
        rel: ["Templo de Virupaksha, todavía en uso, y el carro de piedra del templo de Vittala, con columnas musicales que suenan al golpearlas."]
      } })
  });
})();
