/* Dossier Michelin : jeu CEJM, BTS GPME, thème 5 (chapitres 7 à 12).
 * Contenu public. Les réponses, explications, mots mystères et réponses des gages sont dans js/secret.js (brouillés).
 * Faits Michelin vérifiés le 30 novembre 2026 (sources en bas de chaque document).
 */
(function () {
  var U = "?auto=format&fit=crop&w=1200&h=440&q=70";
  var ref = "?utm_source=bf_conseil_ateliers&utm_medium=referral";
  function photo(id, nom, pseudo, alt) {
    return { src: "https://images.unsplash.com/" + id + U, nom: nom, lien: "https://unsplash.com/@" + pseudo + ref, alt: alt };
  }

  window.MIC = {
    prefixe: "mich1:",
    duree_totale: 180,
    email: "belel.hanachi@esara-lyon.fr",
    logo: "https://cdn.brandfetch.io/domain/michelin.com/h/160/theme/dark/fallback/404/type/logo?c=1idDD5c2Jt3Qs3CL95u",
    mention: "Les marques et logos cités appartiennent à leurs titulaires. Usage d'illustration pédagogique, sans lien avec l'entreprise citée. Les photos sont des illustrations libres de droits (Unsplash), sans lien avec Michelin.",

    bareme: {
      depart: 20000,
      bonne: 500,       // bonne réponse à une question auto-corrigée
      code: 2000,       // mot mystère trouvé
      erreur: -300,     // mot mystère faux (à chaque essai)
      indice: -500,     // une notion révélée
      cle: -4000,       // le mot mystère est donné
      gage_ok: 0,       // gage réussi du premier coup
      gage_ko: -1500,   // gage raté (le mot est donné quand même)
      breaking: 500,    // réponse rédigée à une Breaking news
      verdict_max: 3000 // bonus du formateur pour le verdict
    },

    une: {
      date: "5 novembre 2024",
      titre: "Michelin va fermer ses usines de Cholet et de Vannes",
      texte: "Le groupe annonce aux 1 254 salariés des deux sites son intention d'arrêter la production, au plus tard début 2026. Commence alors une longue négociation sur l'accompagnement des salariés.",
      source: "Source : Michelin, communiqué du 5 novembre 2024.",
      photo: photo("photo-1477823986828-5aff156284aa", "Imthaz Ahamed", "imthaz", "Une pile de pneus, en noir et blanc"),
    },

    lettre: "Vous êtes un cabinet de conseil en ressources humaines. La direction et les représentants des salariés de Michelin vous demandent d'y voir clair, en six missions : que vont devenir les salariés, ce que l'État apporte, ce que vaut l'accord signé, ce que l'employeur peut imposer, comment le droit protège les salariés, et comment donner envie de rester à ceux qui restent. Chaque mission se ferme par un coffre : pour l'ouvrir, retrouvez des notions vues depuis le début de l'année. À la fin, vous rendez votre verdict au DRH.",

    respect: "Derrière les chiffres, il y a des salariés et leurs familles. On analyse des décisions et des règles, avec respect.",

    plan: [
      { id: "lancement", nom: "Lancement", duree: 10 },
      { id: 1, duree: 20 }, { id: 2, duree: 20 }, { id: 3, duree: 25 }, { id: 4, duree: 25 },
      { id: 5, duree: 30 }, { id: 6, duree: 30 },
      { id: "verdict", nom: "Le verdict", duree: 15 },
      { id: "palmares", nom: "Palmarès", duree: 5 },
    ],

    breaking: {
      2: { n: 1, titre: "Le chômage à 8,2 %", logo: false,
        texte: "Au troisième trimestre 2026, le taux de chômage au sens du BIT est de 8,2 % de la population active, en hausse de 0,4 point sur un an. Il atteint 21 % chez les 15-24 ans, contre 5,6 % chez les 50 ans et plus. Le chômage de longue durée, à 2,1 %, est à son plus haut niveau depuis 2022.",
        source: "Insee, Informations rapides, 10 novembre 2026",
        question: "Quel public est le plus touché ? Quelle politique active de l'emploi proposeriez-vous pour lui ?" },
      5: { n: 2, titre: "Cholet et Vannes, un an après", logo: true,
        texte: "Un an après l'annonce, environ 47 % des 1 246 salariés de Cholet et de Vannes ont trouvé une solution durable. Michelin consacre 6,8 millions d'euros à Cholet et 2,1 millions à Vannes pour aider à créer des emplois sur place.",
        source: "Michelin, bilan publié le 4 novembre 2025",
        question: "Et les autres salariés ? Que prévoient pour eux le droit (le reclassement) et l'État (les politiques de l'emploi) ?" },
      6: { n: 3, titre: "Michelin : jusqu'à 1 500 départs volontaires", logo: true,
        texte: "Le 28 mai 2026, Michelin annonce jusqu'à 1 500 suppressions de postes en France sur trois ans, uniquement par des départs volontaires. Les deux tiers concernent des fonctions tertiaires, sans fermeture de site. Le plan s'appuie sur un accord de GEPP, complété par des accords de rupture conventionnelle collective.",
        source: "Michelin, communiqué du 28 mai 2026 ; Journal de l'Automobile",
        question: "Pourquoi passer par des départs volontaires plutôt que par des licenciements ? Quel est le lien avec la GEPP ?" },
    },

    missions: [
      /* ============================================================ 1 */
      { id: 1, titre: "Que vont devenir les 1 254 ?", chap: "Chapitre 7 · Les évolutions du marché du travail",
        photo: photo("photo-1582036683005-b95da0de191b", "Museums Victoria", "museumsvictoria", "Apprentis dans un atelier industriel, photo d'archives de 1948"),
        doc: "<p>Le 5 novembre 2024, Michelin annonce aux <b>1 254 salariés</b> de ses usines de Cholet et de Vannes l'arrêt de la production, au plus tard début 2026. Les salariés vont devoir retrouver un emploi, ici ou ailleurs.</p><p class=\"src\">Source : Michelin, communiqué du 5 novembre 2024.</p>",
        cours: "<p><b>Chômeur au sens du BIT : 3 conditions en même temps.</b> Être sans emploi (pas une heure de travail dans la semaine), être disponible (dans les 15 jours), chercher activement (des démarches dans le mois). Sinon, on est actif occupé (on a un emploi) ou inactif (ni emploi, ni recherche).</p><p><b>Un marché segmenté.</b> Marché primaire : emplois stables (CDI), qualifiés, bien payés. Marché secondaire : CDD, intérim, temps partiel, salaires plus faibles.</p>",
        blocs: [
          { titre: "Actif occupé, chômeur ou inactif ?", consigne: "Pour chaque personne, appliquez les 3 conditions du BIT.",
            items: [
              { id: "m1a", enonce: "Karim, 45 ans, opérateur à Cholet. L'usine a fermé il y a deux mois. Il envoie des candidatures chaque semaine et peut commencer tout de suite.", options: ["Actif occupé", "Chômeur au sens du BIT", "Inactif"] },
              { id: "m1b", enonce: "Sophie, 61 ans, ne cherche plus d'emploi : elle attend sa retraite et ne fait aucune démarche.", options: ["Actif occupé", "Chômeur au sens du BIT", "Inactif"] },
              { id: "m1c", enonce: "Mehdi, 31 ans, a trouvé un CDD de 6 mois à temps partiel chez un sous-traitant. Il est inscrit à France Travail pour trouver un temps plein.", options: ["Actif occupé", "Chômeur au sens du BIT", "Inactif"] },
              { id: "m1d", enonce: "Julie, 26 ans, ancienne intérimaire du site, suit une formation à plein temps pendant 8 mois. Elle ne cherche pas d'emploi en attendant.", options: ["Actif occupé", "Chômeur au sens du BIT", "Inactif"] },
            ] },
          { titre: "Marché primaire ou secondaire ?", consigne: "Placez chaque emploi sur le bon segment du marché du travail.",
            items: [
              { id: "m1e", enonce: "Un CDI d'opérateur qualifié chez Michelin, avec primes et intéressement.", options: ["Marché primaire", "Marché secondaire"] },
              { id: "m1f", enonce: "Une mission d'intérim de trois semaines sur une ligne de production.", options: ["Marché primaire", "Marché secondaire"] },
            ] },
        ],
        redaction: { k: "r1", label: "En 3 lignes : pourquoi la fermeture de deux usines pèse-t-elle sur le marché du travail local ? Parlez d'offre et de demande de travail." },
        coffre: { ouvre: "la mission 2 (les politiques de l'emploi)", defs: [
          { def: "Une usine pollue une rivière et les habitants en subissent les conséquences. Elle ne les indemnise pas. Comment appelle-t-on cet effet sur les autres, non voulu et non payé ?", indice: "11 lettres · thème 1, les dysfonctionnements du marché" },
          { def: "Quel est le nom du taux auquel la BCE prête de l'argent aux banques ?", indice: "2 mots (4 + 9 lettres) · thème 2, l'influence des politiques économiques" },
          { def: "Une entreprise utilise ses propres bénéfices pour investir, au lieu d'emprunter. Quel est le nom de ce mode de financement ?", indice: "15 lettres · thème 3, le financement de l'entreprise" },
          { def: "Quel ingénieur est à l'origine de l'organisation scientifique du travail ? Il a aussi inspiré la structure fonctionnelle, où chaque salarié a plusieurs chefs spécialistes.", indice: "6 lettres, un nom propre · thème 3, l'organisation des ressources" },
        ] } },

      /* ============================================================ 2 */
      { id: 2, titre: "Ce que l'État apporte", chap: "Chapitre 8 · Les politiques de l'emploi",
        photo: photo("photo-1529243856184-fd5465488984", "Hayden Walker", "haydenwalker", "Une main posée sur un journal"),
        doc: "<p>Les salariés qui ne retrouvent pas tout de suite un emploi ne sont pas seuls : l'État agit, de deux façons. Il aide à retrouver un emploi, et il aide à vivre en attendant.</p>",
        cours: "<p><b>Politique active : objectif, l'emploi.</b> Rapprocher chômeurs et entreprises (France Travail), former (CPF, alternance), cibler des publics (contrat d'engagement jeune, aide à l'apprentissage), baisser le coût du travail.</p><p><b>Politique passive : objectif, le revenu.</b> Indemniser le chômage (assurance chômage), permettre de quitter plus tôt la vie active (préretraite). Elle ne crée pas d'emploi.</p>",
        blocs: [
          { titre: "Politique active ou passive ?", consigne: "Pour chaque mesure, demandez-vous : elle vise l'emploi, ou le revenu ?",
            items: [
              { id: "m2a", enonce: "France Travail accompagne Karim dans sa recherche et lui propose des offres d'emploi.", options: ["Politique active", "Politique passive"] },
              { id: "m2b", enonce: "Karim touche l'allocation chômage en attendant de retrouver un emploi.", options: ["Politique active", "Politique passive"] },
              { id: "m2c", enonce: "Julie utilise son CPF pour se former au métier de technicienne de maintenance.", options: ["Politique active", "Politique passive"] },
              { id: "m2d", enonce: "Un salarié de 60 ans quitte la vie active plus tôt grâce à une préretraite.", options: ["Politique active", "Politique passive"] },
              { id: "m2e", enonce: "Une PME de la région embauche un apprenti et touche une aide à l'apprentissage.", options: ["Politique active", "Politique passive"] },
              { id: "m2f", enonce: "Lucas, 19 ans, sans emploi ni formation, signe un contrat d'engagement jeune : un accompagnement intensif, avec une allocation.", options: ["Politique active", "Politique passive"] },
            ] },
        ],
        redaction: { k: "r2", label: "Quelle mesure proposeriez-vous à un salarié de 55 ans ? Et à un salarié de 28 ans ? Justifiez en 3 à 4 lignes." },
        coffre: { ouvre: "la mission 3 (l'accord collectif)", defs: [
          { def: "Un vendeur de voiture d'occasion connaît mieux le véhicule que l'acheteur. Comment appelle-t-on ce déséquilibre d'information ?", indice: "2 mots (9 lettres, d', 11 lettres) · thème 1, les dysfonctionnements du marché" },
          { def: "Le chef décide seul, mais seulement après avoir demandé l'avis de son équipe. Quel est ce style de management selon Likert ?", indice: "11 lettres · thème 3, les styles de management" },
          { def: "Quelle autorité française vérifie que les entreprises respectent les règles sur les données personnelles ?", indice: "4 lettres, un sigle · thème 4, la protection des personnes dans l'univers numérique" },
          { def: "Quel est le nom d'un marché où seuls quelques gros vendeurs se partagent presque tout ?", indice: "9 lettres · thème 1, les dysfonctionnements du marché" },
          { def: "Quelle est l'abréviation du règlement européen qui protège les données personnelles ?", indice: "4 lettres, un sigle · thème 4, la protection des personnes dans l'univers numérique" },
          { def: "Pour Schumpeter, les nouvelles innovations font disparaître les anciennes activités. Comment appelle-t-il ce phénomène ?", indice: "2 mots (11 + 9 lettres) · thème 2, l'environnement de l'entreprise" },
        ] } },

      /* ============================================================ 3 */
      { id: 3, titre: "L'accord du 24 mars 2025", chap: "Chapitre 9 · Le droit négocié et les partenaires sociaux",
        photo: photo("photo-1560422540-f91765ed6238", "Bahador", "_bahador", "Quatre personnes autour d'une table de négociation"),
        doc: "<p>Le 24 mars 2025, les syndicats <b>CFE-CGC, CFDT et Sud</b>, majoritaires chez Michelin, valident l'accord sur les mesures d'accompagnement des salariés de Cholet et de Vannes. <b>La CGT ne signe pas.</b> L'accord prévoit notamment un congé de reclassement de 12 mois, prolongé de 3 mois pour les salariés de plus de 50 ans et les personnes en situation de handicap, et jusqu'à 24 mois en cas de reconversion.</p><p class=\"src\">Sources : Le Journal des entreprises et Journal de l'Automobile, mars 2025 ; Michelin, bilan des négociations.</p>",
        cours: "<p><b>La hiérarchie des sources.</b> Constitution, lois, décrets, puis conventions de branche, accords d'entreprise, usages, règlement intérieur, contrat. <b>Principe de faveur</b> : en général, la règle la plus favorable au salarié s'applique.</p><p><b>Pour négocier</b>, un syndicat doit être représentatif : au moins 10 % des voix dans l'entreprise. <b>Pour être valable</b>, un accord doit être signé par des syndicats qui pèsent plus de 50 % des voix ; entre 30 % et 50 %, il faut un référendum des salariés.</p>",
        blocs: [
          { titre: "Les règles du jeu", consigne: "Appliquez la hiérarchie des sources et le principe de faveur.",
            items: [
              { id: "m3a", enonce: "Entre la loi, la convention collective de branche et l'accord d'entreprise Michelin, quel texte est placé le plus haut ?", options: ["La loi", "La convention de branche", "L'accord d'entreprise"] },
              { id: "m3b", enonce: "L'accord Michelin prévoit pour les salariés une mesure plus favorable que ce que prévoit la loi. Laquelle s'applique ?", options: ["La loi, car elle est plus haute", "L'accord, car il est plus favorable au salarié", "Aucune des deux"] },
            ] },
          { titre: "Qui signe, et est-ce valable ?", consigne: "Appliquez la représentativité et le principe majoritaire.",
            items: [
              { id: "m3c", enonce: "Un syndicat a obtenu 7 % des voix aux élections dans l'entreprise. Peut-il signer l'accord ?", options: ["Oui", "Non"] },
              { id: "m3d", enonce: "Les syndicats signataires pèsent plus de 50 % des voix. La CGT refuse de signer. L'accord est-il valable ?", options: ["Oui, pour tous les salariés", "Oui, mais seulement pour les adhérents des syndicats signataires", "Non, il faut l'unanimité"] },
              { id: "m3e", enonce: "Et si les signataires n'avaient pesé que 40 % des voix ?", options: ["L'accord serait valable", "L'accord serait nul", "Il faudrait un référendum des salariés"] },
            ] },
        ],
        redaction: { k: "r3", label: "En 3 lignes : quel argument un syndicat qui refuse de signer peut-il avancer ? Et pourquoi l'accord s'applique-t-il quand même ?" },
        coffre: { ouvre: "la mission 4 (la mobilité)", defs: [
          { def: "Un seul vendeur est présent sur un marché, sans concurrent. De quelle situation s'agit-il ?", indice: "8 lettres · thème 1, les dysfonctionnements du marché" },
          { def: "Une personne propose un contrat avec les éléments essentiels et veut être engagée si l'autre accepte. Quel est le nom de cette proposition ?", indice: "5 lettres · thème 1, la formation du contrat" },
          { def: "Quel titre protège une invention pendant 20 ans ?", indice: "6 lettres · thème 2, la régulation par le droit" },
          { def: "Les prix augmentent de façon générale et durable. Quel est le nom de ce phénomène ?", indice: "9 lettres · thème 2, le carré magique de Kaldor" },
          { def: "Pour qu'un contrat soit valable, son contenu doit être certain et conforme à la loi. Comment dit-on « conforme à la loi » ?", indice: "6 lettres · thème 1, les conditions de validité d'un contrat" },
          { def: "Plus un service a d'utilisateurs, plus il est utile (WhatsApp, par exemple). Quel est le nom de cet effet ?", indice: "3 mots (5 + 2 + 6 lettres) · thème 4, la révolution numérique" },
        ] } },

      /* ============================================================ 4 */
      { id: 4, titre: "Partir ou bouger ?", chap: "Chapitre 10 · Le contrat de travail et son évolution",
        photo: photo("photo-1650968413052-7f8a5e7ab934", "Jhunelle Francis Sardido", "iamjhunelle", "Des bagages posés sur une table"),
        doc: "<p>Pour éviter des départs, Michelin propose à ses salariés des postes dans ses autres sites en France : c'est la mobilité interne. Mais accepter un poste à plusieurs centaines de kilomètres, c'est déménager, changer la vie de toute une famille.</p><p class=\"src\">Sources : Michelin, bilan des négociations ; L'Usine Nouvelle, 2025.</p>",
        cours: "<p><b>L'employeur décide seul d'un changement des conditions de travail</b> : nouveaux horaires dans la journée, nouvelles tâches de même qualification, nouveau lieu dans le même secteur. <b>Il lui faut l'accord du salarié pour modifier le contrat</b> : la rémunération, la durée du travail, la qualification, le lieu s'il change de secteur géographique.</p><p><b>Vente ou fusion</b> : les contrats sont transférés au nouvel employeur. <b>Le contrat de travail</b> réunit un travail, une rémunération et un lien de subordination.</p>",
        blocs: [
          { titre: "Conditions de travail ou contrat ?", consigne: "Pour chaque situation : l'employeur peut-il l'imposer, ou faut-il l'accord du salarié ?",
            items: [
              { id: "m4a", enonce: "On propose à un opérateur de Cholet un poste à l'usine de Clermont-Ferrand, à plusieurs centaines de kilomètres.", options: ["Changement des conditions de travail", "Modification du contrat"] },
              { id: "m4b", enonce: "Sur le site, son équipe passe de 6 h - 14 h à 7 h - 15 h.", options: ["Changement des conditions de travail", "Modification du contrat"] },
              { id: "m4c", enonce: "Pendant ses derniers mois, on lui confie d'autres tâches, de même qualification, sur une autre ligne.", options: ["Changement des conditions de travail", "Modification du contrat"] },
              { id: "m4d", enonce: "On lui propose de garder son poste, avec un salaire réduit de 10 %.", options: ["Changement des conditions de travail", "Modification du contrat"] },
            ] },
          { titre: "Le contrat dans tous ses états", consigne: "Deux situations à trancher.",
            items: [
              { id: "m4e", enonce: "Un repreneur rachète un site avec son activité. Que deviennent les contrats de travail ?", options: ["Ils prennent fin", "Ils sont transférés au nouvel employeur", "Les salariés doivent démissionner"] },
              { id: "m4f", enonce: "Un ancien opérateur crée son activité de réparation de vélos : il fixe ses prix, choisit ses clients et ses horaires, personne ne lui donne d'ordres. Son statut ?", options: ["Salarié", "Indépendant"] },
            ] },
        ],
        redaction: { k: "r4", label: "Un salarié refuse le poste à Clermont-Ferrand. Commet-il une faute ? Que peut faire l'employeur ensuite ? (3 lignes)" },
        coffre: { ouvre: "la mission 5 (la protection du salarié)", defs: [
          { def: "Nom, adresse, numéro de téléphone, photo : comment appelle-t-on les informations qui permettent d'identifier une personne ?", indice: "2 mots (7 + 12 lettres) · thème 4, la protection des personnes dans l'univers numérique" },
          { def: "Quelle fonction de l'État consiste à fixer des règles pour encadrer l'activité économique ?", indice: "10 lettres · thème 2, le rôle de l'État" },
          { def: "Un changement de l'environnement peut profiter à l'entreprise. Dans une analyse SWOT, comment l'appelle-t-on ?", indice: "11 lettres · thème 2, l'environnement de l'entreprise" },
          { def: "Quel organisme français permet de déposer un brevet ou une marque ?", indice: "4 lettres, un sigle · thème 2, la régulation par le droit" },
          { def: "Les ressources matérielles d'une entreprise, comme les machines, les locaux ou le stock, sont dites comment ?", indice: "9 lettres · thème 3, l'organisation des ressources" },
        ] } },

      /* ============================================================ 5 */
      { id: 5, titre: "Protéger les salariés", chap: "Chapitre 11 · La protection du salarié", decouverte: true,
        photo: photo("photo-1649326609138-09de2b661544", "Lukas Kaufmann", "lukaskaufmann", "Deux mains qui se tiennent"),
        doc: "<p>La fermeture des sites entraîne des licenciements pour motif économique. Michelin a bâti un plan avec les syndicats : un congé de reclassement de 12 mois, prolongé de 3 mois pour les salariés de plus de 50 ans et les personnes en situation de handicap, et jusqu'à 24 mois en cas de reconversion.</p><p class=\"src\">Source : Michelin, bilan des négociations, 2025.</p>",
        cours: "<p><b>Fiche découverte : ce chapitre est nouveau, lisez-la d'abord.</b></p><p><b>Trois façons de rompre un CDI.</b> La <b>démission</b> : le salarié décide, avec une volonté claire, réfléchie et libre ; pas d'indemnité, pas de chômage (sauf cas prévus). Le <b>licenciement</b> : l'employeur décide, il faut une cause réelle et sérieuse ; motif personnel (lié au salarié) ou motif économique (lié à l'entreprise : difficultés, mutations technologiques, réorganisation, cessation d'activité). La <b>rupture conventionnelle</b> : d'un commun accord, avec une indemnité et une homologation par l'administration.</p><p><b>Licenciement économique : des garanties en plus.</b> Avant : chercher à reclasser le salarié. Dès 10 licenciements en 30 jours dans une entreprise d'au moins 50 salariés : un plan de sauvegarde de l'emploi (PSE). Après : un an de priorité de réembauche.</p><p><b>Pendant le contrat.</b> Pas de discrimination sur un critère interdit (âge, handicap, origine, adresse…). L'employeur a une obligation de sécurité et doit adapter ses salariés à l'évolution de leur poste (formation).</p>",
        blocs: [
          { titre: "Quel mode de rupture ?", consigne: "Qualifiez chaque situation.",
            items: [
              { id: "m5a", enonce: "La fermeture définitive d'une usine entraîne des licenciements. Quel motif ?", options: ["Motif personnel", "Motif économique"] },
              { id: "m5b", enonce: "Michelin supprime plus de 10 postes en 30 jours. Que doit-il bâtir ?", options: ["Un règlement intérieur", "Un plan de sauvegarde de l'emploi (PSE)", "Rien de particulier"] },
              { id: "m5c", enonce: "Avant de licencier pour motif économique, l'employeur doit d'abord…", options: ["chercher à reclasser le salarié", "verser six mois de salaire", "obtenir l'accord du maire"] },
              { id: "m5d", enonce: "Un salarié part d'un commun accord avec son employeur, avec une convention homologuée par l'administration. C'est…", options: ["une démission", "un licenciement", "une rupture conventionnelle"] },
              { id: "m5e", enonce: "Furieux, un salarié lance « je m'en vais ! » et quitte l'atelier. A-t-il démissionné ?", options: ["Oui, forcément", "Pas forcément : la démission doit être claire, réfléchie et libre"] },
            ] },
          { titre: "Discrimination ou protection ?", consigne: "Appliquez la règle de non-discrimination.",
            items: [
              { id: "m5f", enonce: "Le congé de reclassement est plus long de 3 mois pour les plus de 50 ans et les personnes handicapées. Est-ce une discrimination ?", options: ["Oui : l'âge et le handicap sont des critères interdits", "Non : c'est une mesure qui protège des salariés plus exposés au chômage"] },
            ] },
        ],
        redaction: { k: "r5", label: "Pendant le contrat, l'employeur a une obligation de sécurité et une obligation de formation. Donnez un exemple concret de chacune dans une usine de pneus. (3 à 4 lignes)" },
        coffre: { ouvre: "la mission 6 (la motivation)", defs: [
          { def: "Pour Schumpeter, qui est la personne qui innove et accepte de prendre des risques ?", indice: "12 lettres · thème 1, de la création à la pérennité de l'entreprise" },
          { def: "Un contrat ne respecte pas une condition de validité. Quelle sanction peut-on demander ?", indice: "7 lettres · thème 1, les conditions de validité d'un contrat" },
          { def: "Quel est le nom de l'activité qui consiste à surveiller son environnement (concurrents, lois, technologies) pour anticiper ?", indice: "6 lettres · thème 2, l'environnement de l'entreprise" },
          { def: "La marque, le savoir-faire et la réputation ne se touchent pas. Comment appelle-t-on ces ressources ?", indice: "11 lettres · thème 3, l'organisation des ressources" },
          { def: "Chez Apple, l'iPhone, la montre et les services sont liés, ce qui incite le client à rester. Comment appelle-t-on cet ensemble ?", indice: "10 lettres · thème 4, l'adaptation des entreprises au numérique" },
        ] } },

      /* ============================================================ 6 */
      { id: 6, titre: "Donner envie de rester", chap: "Chapitre 12 · Les mutations du travail : emploi et conditions de travail", decouverte: true,
        photo: photo("photo-1650147880598-7729c1b10a4f", "Roberto Vincenzo Minasi", "otacon_minasi", "Un homme travaille sur un ordinateur portable"),
        doc: "<p>Michelin applique depuis le 1er janvier 2024 un <b>« salaire décent »</b> à tous ses salariés dans le monde. Il varie selon le coût de la vie : à Clermont-Ferrand, il se situe autour de 20 % au-dessus du Smic ; à Paris, il en représente environ le double. Michelin a aussi signé avec les syndicats un <b>accord d'intéressement</b> et un <b>accord de GEPP</b> (gestion des emplois et des parcours professionnels).</p><p class=\"src\">Sources : Le Journal des entreprises, 2024 ; Assemblée nationale, compte rendu de la commission des affaires économiques ; Michelin, communiqués sur les accords d'intéressement et de GEPP.</p>",
        cours: "<p><b>Fiche découverte : ce chapitre est nouveau, lisez-la d'abord.</b></p><p><b>La GEPP</b> compare les besoins de demain (combien de salariés, quelles compétences) aux salariés d'aujourd'hui. Face à l'écart : recruter, former, muter, ou organiser des départs volontaires. À partir de 300 salariés, elle se négocie avec les syndicats.</p><p><b>Les leviers de motivation.</b> Monétaires : la rémunération, l'épargne salariale (intéressement, participation). Non monétaires : la stabilité de l'emploi, le temps de travail (télétravail), la carrière.</p><p><b>Adams (l'équité)</b> : le salarié compare ce qu'il donne et ce qu'il reçoit, et se compare aux autres. <b>Herzberg</b> : les facteurs d'hygiène (salaire, conditions de travail, relations, sécurité de l'emploi) évitent le mécontentement sans motiver ; seuls les facteurs de motivation (reconnaissance, responsabilités, intérêt du travail, évolution) donnent envie de s'investir.</p>",
        blocs: [
          { titre: "Hygiène ou motivation, selon Herzberg ?", consigne: "Classez chaque levier.",
            items: [
              { id: "m6a", enonce: "Le salaire décent.", options: ["Facteur d'hygiène", "Facteur de motivation"] },
              { id: "m6b", enonce: "Confier de nouvelles responsabilités à un technicien.", options: ["Facteur d'hygiène", "Facteur de motivation"] },
              { id: "m6c", enonce: "De bonnes conditions de travail à l'atelier.", options: ["Facteur d'hygiène", "Facteur de motivation"] },
              { id: "m6d", enonce: "La reconnaissance du travail bien fait.", options: ["Facteur d'hygiène", "Facteur de motivation"] },
            ] },
          { titre: "Équité, épargne salariale, GEPP", consigne: "Trois questions pour finir.",
            items: [
              { id: "m6e", enonce: "Selon Adams, quand un salarié se sent-il traité avec équité ?", options: ["Quand ce qu'il donne et ce qu'il reçoit s'équilibrent", "Dès qu'il gagne plus que le Smic", "Quand il ne se compare à personne"] },
              { id: "m6f", enonce: "L'intéressement versé aux salariés de Michelin relève de quel levier ?", options: ["L'épargne salariale", "La stabilité de l'emploi", "Le temps de travail"] },
              { id: "m6g", enonce: "Michelin a trop de salariés dans certaines fonctions et propose des départs volontaires, sans licenciement. Quelle démarche ?", options: ["La GEPP : agir sur un écart entre besoins et ressources", "Un licenciement pour faute", "Une politique passive de l'emploi"] },
            ] },
        ],
        redaction: { k: "r6", label: "Quel levier retiendrait le mieux un jeune technicien de 25 ans chez Michelin ? Appuyez-vous sur Herzberg ou Maslow. (3 lignes)" },
        coffre: { ouvre: "le verdict", defs: [
          { def: "Comment appelle-t-on les données très volumineuses, en anglais, collectées et analysées par les entreprises ?", indice: "2 mots (3 + 4 lettres) · thème 4, la révolution numérique" },
          { def: "Selon Schumpeter, qu'est-ce qui fait avancer l'économie ?", indice: "10 lettres · thème 2, l'environnement de l'entreprise" },
          { def: "Quel auteur a défini 4 styles de management ?", indice: "6 lettres, un nom propre · thème 3, les styles de management" },
          { def: "Quelqu'un répond « oui » à une offre, sans rien changer. Comment appelle-t-on ce « oui » ?", indice: "11 lettres · thème 1, la formation du contrat" },
          { def: "Quelle est l'adresse d'un site internet (par exemple « monsite.fr »), qu'il faut réserver avant le lancement du projet ?", indice: "3 mots (3 + 2 + 7 lettres) · thème 4, le numérique" },
        ] } },
    ],

    verdict: {
      titre: "Le verdict au DRH",
      consigne: "Vous êtes le cabinet RH. En 5 lignes, votre recommandation au DRH de Michelin : comment accompagner les salariés qui partent, et donner envie de rester à ceux qui restent. Appuyez-vous sur 2 preuves tirées des missions.",
    },

    // Les gages : contenus publics (les réponses sont dans secret.js)
    gages_types: {
      tabou: { nom: "Le mot interdit", duree: 90, regle: "Un seul membre regarde l'écran (les autres se retournent). Il fait deviner la notion à voix basse, sans dire les 3 mots interdits. L'équipe tape la réponse." },
      dessin: { nom: "Le dessin muet", duree: 90, regle: "Un seul membre regarde l'écran (les autres se retournent). Il dessine la notion sur une feuille, sans parler, sans écrire de lettres ni de chiffres. L'équipe tape la réponse." },
      anagramme: { nom: "L'anagramme", duree: 60, regle: "Remettez les lettres dans l'ordre pour retrouver une notion du thème 5." },
      vrac: { nom: "La définition en vrac", duree: 90, regle: "Cliquez les mots dans le bon ordre pour reconstituer la phrase du cours." },
      intrus: { nom: "L'intrus", duree: 60, regle: "Dans chaque série, trouvez la notion qui n'a rien à faire là. Il faut les 3 bonnes réponses." },
      sprint: { nom: "Le sprint", duree: 60, regle: "5 « vrai ou faux » sur le thème 5. Il faut au moins 4 bonnes réponses." },
    },
  };
})();
