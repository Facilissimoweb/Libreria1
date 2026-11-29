import { Book, PersonalNote } from './types';

export const INITIAL_BOOKS: Book[] = [
  // Favoriti
  {
    id: 'fav-1',
    title: 'Cime Tempestose',
    author: 'Emily Brontë',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCTof2g5AepIAd9phh_RggnGADHk9rEB-OdCrlUN0n_3CxG1t4db5oelVbK-mWdRr1-0U35AtAUC8meYiNn8GVSaqV3X8wPpZG-F6mxP3So3RbdKapPZ-GQvj8SUOA_uYhbs_p2wHNsY3cT_hZFInRD7AviPO4RF4PAAYpWG6GBEi00MHJYhN8et0E3DfJvjVF9GPKLlN-Uh6N7hdRPMjO-iJAzgqfxAzMyTmYTqhLxYm4GCmvaPy_3_8VKwzqYhjnh9lb3XIQNrlfw',
    category: 'Classici',
    description: 'La tragica e appassionata storia d\'amore tra Heathcliff e Catherine, ambientata nelle nebbiose brughiere dello Yorkshire. Un poema in prosa di insuperata potenza drammatica.',
    status: 'Preferiti'
  },
  {
    id: 'fav-2',
    title: 'Il Piccolo Principe',
    author: 'Antoine de Saint-Exupéry',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuC8e-wzZfSKEigPrVEuBZpP2EYQ6zFHfXcvDugJtcCLz7SjK6kPt0Npbn89CWctFQ6_J2iEz_6wG4EWk42NLXteKnlYSA5VuR1pAaBm9i5WaUPSEBqP0IoavwI4lkNndBbEF4-HcrsrUzYjKRRSnT7EMpEr2W1fzL22klpnUwan204z_HPTCFuVFViaWnSJkAiT3bqQGQfAj-mq_gQylnf0br9Ho-j4jXVCXVrrR68CzlGpVR6vk6jLO0AgEl9DK6qJy0UB-Z-Z3-wB',
    category: 'Classici',
    description: 'Un incontro straordinario nel deserto del Sahara tra un pilota e un piccolo bambino arrivato da un asteroide lontano. Una parabola sulla purezza dell\'infanzia e l\'essenza dell\'amore.',
    status: 'Preferiti'
  },
  {
    id: 'fav-3',
    title: 'L\'Elogio dell\'Ombra',
    author: 'Jun\'ichiro Tanizaki',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCbIwoHuYs5tp7dctc75Po66HfxMIr94pA6hMS9olURMxssAF4bMFglT-Vlgwn3Egm7Lwp1D0zcvzaPlHsV9IXU_NdeBBsR1y0gLiWafRuvAwja1UVotOR8otTwdUWqFTM5t3WslE5VUVOx81ppnscxNgBG9qy4rA0-hFc3AawIDVL2Xtz7qWc7s6x25xTdEuU9ARqRKYMao0WPC84A7LARvzBwKLDiknYB9Tnify99OQpQeTCRIgnIIU2V4ccqUBMhSqfftCGsMPCB',
    category: 'Filosofia',
    description: 'Un saggio straordinario che celebra la penombra, la patina del tempo e la delicata bellezza delle tonalità discrete tipiche dell\'estetica tradizionale giapponese.',
    status: 'Preferiti'
  },
  {
    id: 'fav-4',
    title: 'Siddharta',
    author: 'Hermann Hesse',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCrYau1uDJpXJzsVGo83yMqZEHRa6yNb5I4V7UtJ1KiNwA8itQBb00WxaDl_Ze-K7Ctatbv6Pl_SnOC0g5pr8m8HwmunVFsgwwYLtB_F8CQ1nnTBZkVSYydTMsjqRJcA0QpGS8yxRXPk8y9fdioyLr1-8Rzo2tPg6v56sF5fqFKuPdWWE3FpxXMW38hK8SdfJhnBu4P2WWOMlCsKsAt1hJ0UvZs9lVxWc6uL-92oIbUFI1V3C4-HFA6pBJf4Nr1LoeMarwahkw-atR3',
    category: 'Romanzi',
    description: 'Il cammino spirituale di un giovane indiano alla ricerca di se stesso, dell\'essenza della vita e della pace interiore attraverso l\'esperienza diretta e l\'ascolto del fiume.',
    status: 'Preferiti'
  },

  // Da Leggere
  {
    id: 'dl-1',
    title: 'Kafka sulla spiaggia',
    author: 'Haruki Murakami',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBIHJp1LyQRf3dRxZMD_Hgh2f1-lrX5m1TMpAbkDIwL0xV-k_cfOZyunO2Pkjr_ExHxYwpJTH8ZUjDvjAE6GRpqujXNQwDKFAlfqvPNU8f8MsopB11cyhbXuq0nVitP2p8z1UuWNAKtwBiU52WnImNV-TCQFoWnL9iDm3rfFSCpgXJZ9JijrPDRRVQg8lUnCAijvnkfjT2FiP9FBC4qGFEsvFpKCFC4XLovdFpK787wtwaD_vmJiiF6Z3WS1LmyrDc-JbinxbY4JuOs',
    category: 'Romanzi',
    description: 'Un quindicenne fugge da casa diretto a sud, incrociando i destini di un anziano signore sensibile che parla con i gatti.',
    status: 'Da Leggere',
    extraLabel: 'GENNAIO 2024'
  },
  {
    id: 'dl-2',
    title: 'Stoner',
    author: 'John Williams',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDx685mS7hYTV2KbLTA84jdxi42fmxZmaU-hxCRDMW7HekmHyQDkINFSVaeb37OmUUx2m_L-h70xJhTaFEr7ULfaJH1CAhH55zztjijnTug67VW0EfuKU8-GMQrndlFpSyPY72ffvF9MGPxH86iHUizoLxO773BncgzsDqqqS5nsPPD3eV_jSj-qKjK-B8ASxsDad2dPFaZTsuo6i4PEJ5GO3Zpi9AcpcqZl_pPXPb3cw-qghbmOgRbbTgf2OYo07D7OftSKt6ku-TS',
    category: 'Classici',
    description: 'La vita apparentemente grigia e insignificante di un professore universitario di letteratura inglese, percorsa in realtà da una passione silenziosa ed eroica.',
    status: 'Da Leggere',
    extraLabel: 'FEBBRAIO 2024'
  },
  {
    id: 'dl-3',
    title: 'La vegetariana',
    author: 'Han Kang',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDWKlj5K-PUA-5Gc5aWqMfwRJKcnhQtxmGAAWeWaPlmuoMde95fse6zYxy2h9rfRlqK_m9FVcf5oJZqdJBE9dJLf345416d17WOwkljrKkOVVgeVi7bYVW9aSbXSIWKTHx0F8HGQg1k2Bn_oWW8qra2RT7jzIPXGbJvp-0uAptFjf8UwwP-m2lEX-80smK9WU3io3-5F7dgA7lgEbFcaa9T2q1yH5D5VYcVjTo6PVKue_E-1DCVCejlQ-QJ6nR96dwVai3xcynmNWe3',
    category: 'Romanzi',
    description: 'La radicale decisione di una donna di smettere di consumare carne si trasforma in una bizzarra metamorfosi e attira violenza e incomprensioni familiari.',
    status: 'Da Leggere',
    extraLabel: 'MARZO 2024'
  },

  // Letti
  {
    id: 'l-1',
    title: 'Nausea',
    author: 'Jean-Paul Sartre',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDEit_UnxqqtnntBag8Z0W03WUG7RMkqXEQer8T-lhkVjN2qmDXOGe8ogjJe106Z3d__yw8dzg9zfMpp5WqUS31KjOr4XEXqTL7u8hhcep5_wh0j8ek0YngphO1lCElZtXkZF9Et5u-GA528eo2bYSsj7jcR5UJx3AY3jJtmZlrIMxGDVUv-U-t2CQuSCHHlyz5NinFIrk5z77yd2_vKB5i0ikSlOghts5Nkd4yGvrnElu6uQ3RZYEYTaU8jgXEu5oWz51s06Q8ZSJv',
    category: 'Filosofia',
    description: 'Il diario intimo di Antoine Roquentin, che scopre con profondo sgomento l\'insensatezza radicale di ogni essere, provando un forte senso di nausea esistenziale.',
    status: 'Letti'
  },
  {
    id: 'l-2',
    title: '1984',
    author: 'George Orwell',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBkEJmTZOER_DS-Bt5UlWnyTMLt6uElnp6ibueDbN76ibKTCZy_w_JXs50DH6sfJMxvndctNMDytuMZeWM9sZ9Eb1DeYiPMtdBqPC7W_chn-V5IfQ4tr3vMpGCil02xdbgVy_AiJlsI4dXisF5HptRUbW3MQDLJBfp3OnkGy2o1gcU7smVQUAy8PvwgPm1RGu5c-1n7YfaQVKSky4NaKrhKOuTgsFrnVDlOCSgimuoZlzaDAdhE2_A0Tvv-jg1HLVXOpQcpSj2PKnWU',
    category: 'Classici',
    description: 'La celebre distopia totalitaria di Orwell sul potere supremo del Grande Fratello, la falsificazione della realtà e la ribellione clandestina di Winston Smith.',
    status: 'Letti'
  },
  {
    id: 'l-3',
    title: 'Norwegian Wood',
    author: 'Haruki Murakami',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuArbAsJW2HBPq1mstZu7HunlV-Y7eF4og6aXORlfuKJDDJAdXcupBNk1iEm07kp7CH1goWCw495HAcIyb1K2j7OjmXK52bPghv379w0CqcdJZYzitT7dZg9hRRdsQG5kPS6JK7thipOAD03WNd2KRl-pskYuv5xW3sj1E-Gg8C4UWzeNtjA72kxuhR4vO2GDWA1pcQLDc0lER68Q5oLbfrRIJb-GQAmF2rhB2aipWnrPig02aavcXvSyf7C1V2D_p1-hdEmYaJIisFj',
    category: 'Romanzi',
    description: 'Un romanzo malinconico e nostalgico sulla giovinezza, la perdita, la sessualità e i complessi grovigli sentimentali ambientato nella Tokyo anni \'60.',
    status: 'Letti'
  },
  {
    id: 'l-4',
    title: 'Anna Karenina',
    author: 'Lev Tolstoj',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBcU4L9E4SzGxQpYFOWMFQCUqWyVnTGJTOjwPrsG-QGeu8lj7U9n0imAaD-AFwDzec5CXz55xzPBUhUHsyjoSt1Toiwx-v8Cu2oDglaJOmzZ9qUrPVkvzVxTyzZtFScsp8aXUt7-5RxZsLwxnzV0KgMpVeolANbQ53eXRY6-bGa4W3lgmF76jiuT7SVXzoiGfsm0kf33MsXXAzF02BIkBkKlh5NV-CjemTB7Wxu-XLpDPzR4HvSFZe0ZyJfuUKpsr6QfdJL1xHWTvLv',
    category: 'Classici',
    description: 'Il tragico destino di Anna, vittima delle ipocrisie aristocratiche dell\'alta società russa, in contrapposizione al percorso spirituale del possidente Levin.',
    status: 'Letti'
  },
  {
    id: 'l-5',
    title: 'La peste',
    author: 'Albert Camus',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCKYsJXViEKxMZA90GrzbHW67MKeWEESC6F3mK6-ErddRxUrHrgh5o2fIPgbSgdwE71ZmcOH9W0LbFjiaQY4-JFpr9gPG2bsY-q1qFWG3o5SFMWRd6RXOtG_CWH59Ml_Whbk9TURLJF7ctf46aqek72aPYdmFehoW5SVHhgJJM09_atTOjCHfcAEmgTQa0GlTP34fJrOCYDAN84LSS-9y1XRkqHxY8ptv_edCH2MZLN4tkDz5j3L38dGMvj_CWoIm73iOiev7tYQSb9',
    category: 'Filosofia',
    description: 'La cronaca di un\'epidemia improvvisa a Orano si trasforma in una maestosa allegoria della solidarietà umana, del dovere morale e della ribellione contro l\'assurdo.',
    status: 'Letti'
  },
  {
    id: 'l-6',
    title: 'L\'idiota',
    author: 'Fëdor Dostoevskij',
    coverUrl: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDCwbwciwVbO6hpsBO7V4X9bc1zEXnqU94235fk0uEmmKIDx3LUJgWpgSDuBVfxLIm_NeA8SaGzMSrAinFw-9RMcDQaKcfEMXqUvrWYu27AqeAUJqHFcU-k5rqfGAvauGZSd7yoCksG1iR59WpF_OSVcfJ79SQZSxb552bVJOpxHtarjWsaLQfLkFrfNfhtjfTu1vxBKjgpE77aQohm5LgrloSiMfAGEw2FyP_OQFItXSaUr4QBviCKdr1cO-IiWx3ggE3D_3uWsMbp',
    category: 'Classici',
    description: 'La figura messianica del principe Myškin, incarnazione di assoluta bontà e comprensione spirituale, che si scontra dolorosamente con le passioni oscure della nobiltà.',
    status: 'Letti'
  },

];

/** Homepage showcase: editorial suggestions resolved against real catalogs on open. */
export const CURATED_HOME_BOOKS: Book[] = [
  {
    id: 'dc-1',
    title: 'La formula del professore',
    author: 'Yōko Ogawa',
    coverUrl: '/covers/formula.jpg',
    category: 'Romanzi',
    description: 'Dopo un incidente, un professore di matematica conserva ricordi di soli ottanta minuti. Tra lui, la governante e suo figlio nasce un legame delicato, fatto di numeri, piccoli gesti e cura.',
    sourceType: 'external',
  },
  {
    id: 'dc-2',
    title: 'Blu quasi trasparente',
    author: 'Ryū Murakami',
    coverUrl: '/covers/blu.jpg',
    category: 'Romanzi',
    description: 'Un romanzo urbano e volutamente crudo, che attraversa la disillusione e l’inquietudine di un gruppo di giovani nel Giappone degli anni Settanta. Una lettura intensa, dai temi adulti.',
    sourceType: 'external',
  },
  {
    id: 'dc-3',
    title: 'Non lasciarmi',
    author: 'Kazuo Ishiguro',
    coverUrl: '/covers/nonlasciarmi.jpg',
    category: 'Romanzi',
    description: 'In un collegio inglese, Kathy ripercorre l’amicizia, l’amore e le scelte che hanno segnato la vita di tre compagni. Un racconto malinconico sulla memoria e su ciò che ci rende umani.',
    sourceType: 'external',
  },
  {
    id: 'dc-4',
    title: 'Seni e uova',
    author: 'Mieko Kawakami',
    coverUrl: '/covers/seni.jpg',
    category: 'Romanzi',
    description: 'Due sorelle, una figlia e il desiderio di scegliere per sé: un romanzo contemporaneo che esplora corpo, maternità e legami familiari nella Tokyo di oggi.',
    sourceType: 'external',
  },
  {
    id: 'dc-5',
    title: 'La donna dalla gonna viola',
    author: 'Natsuko Imamura',
    coverUrl: '/covers/viola.jpg',
    category: 'Romanzi',
    description: 'A Tokyo, una narratrice osserva da lontano una donna solitaria. Un racconto originale sull’isolamento, le apparenze e il desiderio di essere viste.',
    sourceType: 'external',
  },
  {
    id: 'dc-6',
    title: 'Le ricette della signora Toku',
    author: 'Durian Sukegawa',
    coverUrl: '/covers/toku.jpg',
    category: 'Romanzi',
    description: 'L’incontro tra Sentaro, che prepara dorayaki, e l’anziana Tokue trasforma una piccola bottega in un luogo di ascolto, cura e nuove possibilità.',
    sourceType: 'external',
  },
];

/** Mood → Search gallery book ids (INITIAL_BOOKS) for “Sintonizza la Lettura”. */
export const MOOD_READING_MAP: Record<
  string,
  { label: string; hint: string; bookIds: string[] }
> = {
  'v-silence': {
    label: 'Silenzio Rigenerante',
    hint: 'Letture quiete, fatte di cura e piccoli gesti.',
    bookIds: ['fav-3', 'dl-2', 'fav-2'],
  },
  'v-nostalgia': {
    label: 'Dolce Nostalgia',
    hint: 'Memoria, legami e ciò che resta quando il tempo passa.',
    bookIds: ['l-3', 'fav-1', 'l-4'],
  },
  'v-wisdom': {
    label: 'Fame di Saggezza',
    hint: 'Osservazione, solitudine e domande che restano aperte.',
    bookIds: ['fav-4', 'l-1', 'l-5'],
  },
  'v-creative': {
    label: 'Inquietudine Creativa',
    hint: 'Energia grezza, corpo e città che spingono oltre lo schema.',
    bookIds: ['dl-1', 'dl-3', 'l-2'],
  },
};

export const INITIAL_NOTES: PersonalNote[] = [
  {
    id: 'n-1',
    bookTitle: 'Il deserto dei Tartari',
    title: 'Riflessioni su\' Il deserto dei Tartari \'',
    content: 'La tensione dell\'attesa diventa quasi fisica. Buzzati riesce a trasmettere quella sensazione di tempo che scivola via tra le dita mentre aspettiamo qualcosa di grande che forse non accadrà mai...',
    date: 'Ieri',
    tags: ['CLASSICO', 'ESISTENZIALISMO']
  },
  {
    id: 'n-2',
    bookTitle: 'Memorie di Adriano',
    title: 'Citazioni da \' Memorie di Adriano \'',
    content: '"L\'uomo che legge, o che pensa, o che calcola, appartiene alla sua specie, non al suo sesso; nei suoi momenti migliori, sfugge persino all\'umano." Una frase che racchiude l\'intera essenza del leggere.',
    date: '12 Ottobre',
    tags: ['STORICO', 'FILOSOFIA']
  }
];

export const SUGGESTIVE_PROFILES = [
  {
    title: "L'Orizzonte Invisibile",
    author: "Elena Valli",
    coverUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBdkuYQqwE42bhMaCrxQEGJO21qPLDamQODobpWZXIu_KKp93jMDC-bfl89o1nVK0c87FzbQhlqxjvj-J0skZHBTmEni0qgiQy-aqXCdeXVHqB4iYS6PT9tY9YoEE-kqV2eQGHijewqyh38kVie-tEPMJhluTOCn6KWmp9E8ISCbUY8LbatJtYQa4qhEcaEYysjSvOgsOSqx6JROtNGl-AqT9SuAknMVNe8xf9YrtqvMBd1gjVyaYsryhCP0OIW8iwj9tvOeRH4-U5u",
    ratingSymbols: 3
  },
  {
    title: "Sussurri d'Inverno",
    author: "Marco Polo", // Actually from image
    coverUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuB60Icjjz_kD5Z9E_whxbtzBIh3NC6FBcxqA0bm5ym1Uugq8hVBpWBha5FenVBDim4YFpRHT3Gl1wQvQGXuNTZaO12iH4hB_26MNxgjpHESk-I_itCk6GJHNBPJE7EmAa8IlVuWCRva_6i1yTdJUvqUTIFa5a_DJtq4p3LrfpDa_4N8QxUOt0LH6BdSH6KMsphsVIBRJoE_JDCjoJ8ft5_gvY362_XeXnfTdhHsN8vtQgbIZ7-4pv0yPDUCyWky-eqGutydIB-N0NC0",
    ratingSymbols: 2
  },
  {
    title: "L'Arte del Silenzio",
    author: "S. Moretti",
    coverUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCgGMy2sillD5zq2-3a-nZV7mxdkPpVrLQAFba2wxE9cQ_Hh3IgAJkC1aQat6CYwtkI66SC-lxHhA_BcbhAiJq_w06tnWsdmOB03ieJCC1PfNFJXI0sDBb9sz6ajkNeSyQpePWx_IZgpqKFZELfwck5ciEhDP7Q32ZPaNShEogqJ_pGuotW4-msDkS2aW6mv3vvfUYuuIlpqzSplY-TTKmSxyWfDBOGuobEqwN-RfVdqN3FOkiUFcZc91LL87YVIHjyQmLdxqlqSFCO",
    ratingSymbols: 3
  },
  {
    title: "Frammenti di Luce",
    author: "Luisa D'Amico",
    coverUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuC2JqOxCiFEDTVvUa202BQ9lplqmq2G8tThJ5ZYdoqZ3rLHr77yjdrgmPzUUeEArBATYugRSJdzTfNCHPrat17ZGkXv4GPDOpFMotQBDEq6pQIvKxcRb9IMly7Bgj1eU-aa_6za_AFI-62HCVjvDF_1rDc1F9dRl20S_kjoRpoZ2N0NLivuA9FOLA-TViWqwAwHaC_KtbKlrBPEnPsHp2kfPCOqrqS4wpJZsD4tOkD2meru2pfocBNP4HuG9qrUv9iG7xSQi6gDevwU",
    ratingSymbols: 1
  }
];
