/**
 * Catalogue des secteurs d'activité.
 *
 * Chaque secteur relie :
 *  - des codes NAF rév. 2 (nomenclature utilisée par le registre SIRENE jusqu'au passage à la NAF 2025),
 *  - des sélecteurs OpenStreetMap (étiquettes clé=valeur, syntaxe Overpass),
 *  - des mots-clés pour la recherche libre,
 *  - un « angle » commercial utilisé par le générateur de messages.
 *
 * Les sélecteurs Overpass proviennent uniquement de ce fichier (jamais d'une saisie utilisateur).
 */

export type SectorAngle =
  | "restaurant"
  | "coiffure"
  | "beaute"
  | "artisan_batiment"
  | "menuiserie"
  | "garage"
  | "immobilier"
  | "commerce_alimentaire"
  | "commerce"
  | "hebergement"
  | "sante"
  | "profession_liberale"
  | "services_entreprises"
  | "sport_loisirs"
  | "industrie"
  | "transport"
  | "services_personne"
  | "generique";

export type Category = {
  slug: string;
  label: string;
  group: string;
  naf: readonly string[];
  osm: readonly string[];
  keywords: readonly string[];
  angle: SectorAngle;
  /** Activité où les réseaux sociaux pèsent davantage dans la visibilité (B2C visuel). */
  visual?: boolean;
};

export const CATEGORY_GROUPS = [
  "Restauration",
  "Commerce alimentaire",
  "Beauté & bien-être",
  "Bâtiment & artisans",
  "Automobile",
  "Commerce",
  "Hébergement & tourisme",
  "Immobilier",
  "Santé",
  "Professions libérales",
  "Services aux entreprises",
  "Services à la personne",
  "Sport & loisirs",
  "Transport & logistique",
  "Industrie & production",
] as const;

export const CATEGORIES: readonly Category[] = [
  // ─── Restauration ───────────────────────────────────────────────────────────
  { slug: "restaurant", label: "Restaurants", group: "Restauration", naf: ["56.10A"], osm: ['["amenity"="restaurant"]'], keywords: ["restaurant", "brasserie", "bistrot", "pizzeria", "crêperie", "gastronomique"], angle: "restaurant", visual: true },
  { slug: "restauration_rapide", label: "Restauration rapide", group: "Restauration", naf: ["56.10C"], osm: ['["amenity"="fast_food"]'], keywords: ["fast food", "snack", "kebab", "burger", "sandwicherie", "food truck", "pizza à emporter"], angle: "restaurant", visual: true },
  { slug: "cafe_bar", label: "Cafés & bars", group: "Restauration", naf: ["56.30Z"], osm: ['["amenity"="bar"]', '["amenity"="pub"]', '["amenity"="cafe"]'], keywords: ["bar", "café", "pub", "salon de thé", "bar à vin"], angle: "restaurant", visual: true },
  { slug: "traiteur", label: "Traiteurs", group: "Restauration", naf: ["56.21Z"], osm: ['["craft"="caterer"]', '["shop"="deli"]'], keywords: ["traiteur", "réception", "événementiel culinaire"], angle: "restaurant", visual: true },
  { slug: "cafeteria", label: "Cafétérias & cantines", group: "Restauration", naf: ["56.10B", "56.29A", "56.29B"], osm: ['["amenity"="canteen"]'], keywords: ["cafétéria", "cantine", "restauration collective"], angle: "restaurant" },

  // ─── Commerce alimentaire ───────────────────────────────────────────────────
  { slug: "boulangerie", label: "Boulangeries-pâtisseries", group: "Commerce alimentaire", naf: ["10.71C", "10.71D", "47.24Z"], osm: ['["shop"="bakery"]', '["shop"="pastry"]'], keywords: ["boulangerie", "pâtisserie", "boulanger", "viennoiserie"], angle: "commerce_alimentaire", visual: true },
  { slug: "boucherie", label: "Boucheries-charcuteries", group: "Commerce alimentaire", naf: ["47.22Z", "10.13B"], osm: ['["shop"="butcher"]'], keywords: ["boucherie", "charcuterie", "boucher", "volailler"], angle: "commerce_alimentaire" },
  { slug: "poissonnerie", label: "Poissonneries", group: "Commerce alimentaire", naf: ["47.23Z"], osm: ['["shop"="seafood"]'], keywords: ["poissonnerie", "poissonnier", "fruits de mer"], angle: "commerce_alimentaire" },
  { slug: "primeur", label: "Primeurs", group: "Commerce alimentaire", naf: ["47.21Z"], osm: ['["shop"="greengrocer"]'], keywords: ["primeur", "fruits et légumes"], angle: "commerce_alimentaire" },
  { slug: "fromagerie", label: "Fromageries & épiceries fines", group: "Commerce alimentaire", naf: ["47.29Z"], osm: ['["shop"="cheese"]', '["shop"="deli"]'], keywords: ["fromagerie", "épicerie fine", "crèmerie"], angle: "commerce_alimentaire" },
  { slug: "caviste", label: "Cavistes", group: "Commerce alimentaire", naf: ["47.25Z"], osm: ['["shop"="wine"]', '["shop"="alcohol"]'], keywords: ["cave", "caviste", "vins", "spiritueux", "bières"], angle: "commerce_alimentaire" },
  { slug: "chocolatier", label: "Chocolatiers & confiseurs", group: "Commerce alimentaire", naf: ["10.82Z"], osm: ['["shop"="chocolate"]', '["shop"="confectionery"]'], keywords: ["chocolatier", "confiserie", "chocolat"], angle: "commerce_alimentaire", visual: true },
  { slug: "epicerie", label: "Épiceries & supérettes", group: "Commerce alimentaire", naf: ["47.11B", "47.11C"], osm: ['["shop"="convenience"]', '["shop"="supermarket"]'], keywords: ["épicerie", "supérette", "alimentation générale"], angle: "commerce_alimentaire" },
  { slug: "producteur", label: "Producteurs & vente à la ferme", group: "Commerce alimentaire", naf: ["01.13Z", "01.21Z", "01.41Z", "01.50Z"], osm: ['["shop"="farm"]', '["craft"="winery"]'], keywords: ["producteur", "ferme", "vente directe", "viticulteur", "domaine"], angle: "commerce_alimentaire", visual: true },

  // ─── Beauté & bien-être ─────────────────────────────────────────────────────
  { slug: "coiffeur", label: "Coiffeurs & barbiers", group: "Beauté & bien-être", naf: ["96.02A"], osm: ['["shop"="hairdresser"]'], keywords: ["coiffeur", "coiffure", "salon de coiffure", "barbier", "barber"], angle: "coiffure", visual: true },
  { slug: "institut_beaute", label: "Instituts de beauté", group: "Beauté & bien-être", naf: ["96.02B"], osm: ['["shop"="beauty"]', '["shop"="cosmetics"]'], keywords: ["institut", "esthétique", "esthéticienne", "onglerie", "manucure", "soins du visage"], angle: "beaute", visual: true },
  { slug: "spa_massage", label: "Spas & massages", group: "Beauté & bien-être", naf: ["96.04Z"], osm: ['["shop"="massage"]', '["leisure"="sauna"]', '["amenity"="spa"]'], keywords: ["spa", "massage", "bien-être", "hammam", "sauna"], angle: "beaute", visual: true },
  { slug: "tatouage", label: "Tatoueurs", group: "Beauté & bien-être", naf: ["96.09Z"], osm: ['["shop"="tattoo"]'], keywords: ["tatouage", "tatoueur", "piercing"], angle: "beaute", visual: true },

  // ─── Bâtiment & artisans ────────────────────────────────────────────────────
  { slug: "menuisier", label: "Menuisiers", group: "Bâtiment & artisans", naf: ["43.32A", "16.23Z"], osm: ['["craft"="carpenter"]', '["craft"="joiner"]', '["craft"="window_construction"]'], keywords: ["menuisier", "menuiserie", "fenêtres", "portes", "agencement"], angle: "menuiserie", visual: true },
  { slug: "charpentier", label: "Charpentiers", group: "Bâtiment & artisans", naf: ["43.91A"], osm: ['["craft"="carpenter"]'], keywords: ["charpente", "charpentier", "ossature bois"], angle: "artisan_batiment", visual: true },
  { slug: "couvreur", label: "Couvreurs", group: "Bâtiment & artisans", naf: ["43.91B"], osm: ['["craft"="roofer"]'], keywords: ["couvreur", "couverture", "toiture", "zinguerie"], angle: "artisan_batiment" },
  { slug: "plombier", label: "Plombiers & chauffagistes", group: "Bâtiment & artisans", naf: ["43.22A", "43.22B"], osm: ['["craft"="plumber"]', '["craft"="hvac"]', '["craft"="heating_engineer"]'], keywords: ["plombier", "plomberie", "chauffagiste", "chauffage", "climatisation", "pompe à chaleur"], angle: "artisan_batiment" },
  { slug: "electricien", label: "Électriciens", group: "Bâtiment & artisans", naf: ["43.21A"], osm: ['["craft"="electrician"]'], keywords: ["électricien", "électricité", "domotique"], angle: "artisan_batiment" },
  { slug: "peintre", label: "Peintres en bâtiment", group: "Bâtiment & artisans", naf: ["43.34Z"], osm: ['["craft"="painter"]'], keywords: ["peintre", "peinture", "décoration", "ravalement"], angle: "artisan_batiment", visual: true },
  { slug: "macon", label: "Maçons & gros œuvre", group: "Bâtiment & artisans", naf: ["43.99C", "41.20A", "41.20B"], osm: ['["craft"="builder"]', '["craft"="stonemason"]'], keywords: ["maçon", "maçonnerie", "gros œuvre", "construction"], angle: "artisan_batiment" },
  { slug: "renovation", label: "Rénovation & second œuvre", group: "Bâtiment & artisans", naf: ["43.39Z", "43.31Z", "43.33Z", "43.29A", "43.29B"], osm: ['["craft"="plasterer"]', '["craft"="tiler"]', '["craft"="floorer"]', '["craft"="insulation"]'], keywords: ["rénovation", "plâtrier", "carreleur", "carrelage", "isolation", "parquet", "plaquiste"], angle: "artisan_batiment", visual: true },
  { slug: "serrurier", label: "Serruriers & métalliers", group: "Bâtiment & artisans", naf: ["43.32B", "25.11Z", "25.12Z"], osm: ['["craft"="locksmith"]', '["shop"="locksmith"]', '["craft"="metal_construction"]'], keywords: ["serrurier", "serrurerie", "métallier", "ferronnerie"], angle: "artisan_batiment" },
  { slug: "paysagiste", label: "Paysagistes & jardiniers", group: "Bâtiment & artisans", naf: ["81.30Z"], osm: ['["craft"="gardener"]'], keywords: ["paysagiste", "jardinier", "espaces verts", "élagage"], angle: "artisan_batiment", visual: true },
  { slug: "cuisiniste", label: "Cuisinistes & salles de bains", group: "Bâtiment & artisans", naf: ["47.59A", "43.32C"], osm: ['["shop"="kitchen"]', '["shop"="bathroom_furnishing"]'], keywords: ["cuisiniste", "cuisine", "salle de bain", "agencement"], angle: "menuiserie", visual: true },
  { slug: "ebeniste", label: "Ébénistes & artisans d'art", group: "Bâtiment & artisans", naf: ["31.09B", "32.12Z", "23.41Z"], osm: ['["craft"="cabinet_maker"]', '["craft"="jeweller"]', '["craft"="pottery"]'], keywords: ["ébéniste", "artisan d'art", "potier", "céramiste", "bijoutier créateur"], angle: "menuiserie", visual: true },

  // ─── Automobile ─────────────────────────────────────────────────────────────
  { slug: "garage", label: "Garages & mécanique", group: "Automobile", naf: ["45.20A", "45.20B"], osm: ['["shop"="car_repair"]'], keywords: ["garage", "mécanique", "carrosserie", "entretien auto", "pneus"], angle: "garage" },
  { slug: "concession_auto", label: "Vente de véhicules", group: "Automobile", naf: ["45.11Z", "45.19Z"], osm: ['["shop"="car"]'], keywords: ["concession", "vente voiture", "véhicules d'occasion", "automobiles"], angle: "garage", visual: true },
  { slug: "moto", label: "Motos & deux-roues", group: "Automobile", naf: ["45.40Z"], osm: ['["shop"="motorcycle"]', '["shop"="motorcycle_repair"]', '["shop"="bicycle"]'], keywords: ["moto", "scooter", "deux-roues", "vélo", "cycles"], angle: "garage", visual: true },
  { slug: "controle_technique", label: "Contrôle technique", group: "Automobile", naf: ["71.20A"], osm: ['["amenity"="vehicle_inspection"]'], keywords: ["contrôle technique"], angle: "garage" },
  { slug: "auto_ecole", label: "Auto-écoles", group: "Automobile", naf: ["85.53Z"], osm: ['["amenity"="driving_school"]'], keywords: ["auto-école", "permis de conduire", "moto-école"], angle: "services_personne" },
  { slug: "location_vehicules", label: "Location de véhicules", group: "Automobile", naf: ["77.11A", "77.12Z"], osm: ['["amenity"="car_rental"]'], keywords: ["location voiture", "location utilitaire"], angle: "garage" },
  { slug: "lavage_auto", label: "Lavage auto", group: "Automobile", naf: ["45.20B"], osm: ['["amenity"="car_wash"]'], keywords: ["lavage auto", "nettoyage véhicule", "detailing"], angle: "garage", visual: true },

  // ─── Commerce ───────────────────────────────────────────────────────────────
  { slug: "fleuriste", label: "Fleuristes", group: "Commerce", naf: ["47.76Z"], osm: ['["shop"="florist"]'], keywords: ["fleuriste", "fleurs", "compositions florales"], angle: "commerce", visual: true },
  { slug: "vetements", label: "Prêt-à-porter", group: "Commerce", naf: ["47.71Z"], osm: ['["shop"="clothes"]', '["shop"="boutique"]'], keywords: ["vêtements", "prêt-à-porter", "boutique", "mode"], angle: "commerce", visual: true },
  { slug: "chaussures", label: "Chaussures & maroquinerie", group: "Commerce", naf: ["47.72A", "47.72B"], osm: ['["shop"="shoes"]', '["shop"="bag"]'], keywords: ["chaussures", "maroquinerie"], angle: "commerce", visual: true },
  { slug: "bijouterie", label: "Bijouteries & horlogeries", group: "Commerce", naf: ["47.77Z"], osm: ['["shop"="jewelry"]', '["shop"="watches"]'], keywords: ["bijouterie", "horlogerie", "bijoux"], angle: "commerce", visual: true },
  { slug: "opticien", label: "Opticiens", group: "Commerce", naf: ["47.78A"], osm: ['["shop"="optician"]'], keywords: ["opticien", "lunettes", "optique"], angle: "commerce" },
  { slug: "decoration", label: "Décoration & cadeaux", group: "Commerce", naf: ["47.78C", "47.59B"], osm: ['["shop"="gift"]', '["shop"="interior_decoration"]', '["shop"="houseware"]'], keywords: ["décoration", "cadeaux", "concept store", "art de la table"], angle: "commerce", visual: true },
  { slug: "meubles", label: "Meubles & literie", group: "Commerce", naf: ["47.59A"], osm: ['["shop"="furniture"]', '["shop"="bed"]'], keywords: ["meubles", "ameublement", "literie"], angle: "commerce", visual: true },
  { slug: "bricolage", label: "Bricolage & matériaux", group: "Commerce", naf: ["47.52A", "47.52B", "46.73A"], osm: ['["shop"="doityourself"]', '["shop"="hardware"]', '["shop"="trade"]'], keywords: ["bricolage", "quincaillerie", "matériaux"], angle: "commerce" },
  { slug: "jardinerie", label: "Jardineries & animaleries", group: "Commerce", naf: ["47.76Z"], osm: ['["shop"="garden_centre"]', '["shop"="pet"]'], keywords: ["jardinerie", "pépinière", "animalerie"], angle: "commerce", visual: true },
  { slug: "librairie", label: "Librairies & papeteries", group: "Commerce", naf: ["47.61Z", "47.62Z"], osm: ['["shop"="books"]', '["shop"="stationery"]'], keywords: ["librairie", "papeterie", "presse"], angle: "commerce" },
  { slug: "sport_magasin", label: "Articles de sport", group: "Commerce", naf: ["47.64Z"], osm: ['["shop"="sports"]', '["shop"="outdoor"]'], keywords: ["magasin de sport", "articles de sport"], angle: "commerce" },
  { slug: "informatique_telephonie", label: "Informatique & téléphonie", group: "Commerce", naf: ["47.41Z", "47.42Z", "95.11Z", "95.12Z"], osm: ['["shop"="computer"]', '["shop"="mobile_phone"]', '["shop"="electronics"]'], keywords: ["informatique", "téléphonie", "réparation smartphone", "dépannage informatique"], angle: "commerce" },
  { slug: "cordonnerie", label: "Cordonniers & retouches", group: "Commerce", naf: ["95.23Z", "95.29Z"], osm: ['["craft"="shoemaker"]', '["shop"="shoe_repair"]', '["shop"="tailor"]', '["craft"="tailor"]'], keywords: ["cordonnier", "cordonnerie", "retouches", "couturière"], angle: "commerce" },

  // ─── Hébergement & tourisme ─────────────────────────────────────────────────
  { slug: "hotel", label: "Hôtels", group: "Hébergement & tourisme", naf: ["55.10Z"], osm: ['["tourism"="hotel"]', '["tourism"="motel"]'], keywords: ["hôtel", "hôtellerie"], angle: "hebergement", visual: true },
  { slug: "camping", label: "Campings", group: "Hébergement & tourisme", naf: ["55.30Z"], osm: ['["tourism"="camp_site"]', '["tourism"="caravan_site"]'], keywords: ["camping", "mobil-home", "aire de camping-car"], angle: "hebergement", visual: true },
  { slug: "gite", label: "Gîtes & chambres d'hôtes", group: "Hébergement & tourisme", naf: ["55.20Z"], osm: ['["tourism"="guest_house"]', '["tourism"="chalet"]', '["tourism"="apartment"]'], keywords: ["gîte", "chambre d'hôtes", "location saisonnière", "meublé de tourisme"], angle: "hebergement", visual: true },
  { slug: "agence_voyage", label: "Agences de voyages", group: "Hébergement & tourisme", naf: ["79.11Z", "79.12Z"], osm: ['["shop"="travel_agency"]'], keywords: ["agence de voyage", "voyagiste"], angle: "commerce", visual: true },

  // ─── Immobilier ─────────────────────────────────────────────────────────────
  { slug: "agence_immobiliere", label: "Agences immobilières", group: "Immobilier", naf: ["68.31Z"], osm: ['["office"="estate_agent"]'], keywords: ["agence immobilière", "immobilier", "transaction", "gestion locative"], angle: "immobilier", visual: true },
  { slug: "promoteur", label: "Promotion immobilière", group: "Immobilier", naf: ["41.10A", "41.10B", "41.10C"], osm: [], keywords: ["promoteur", "promotion immobilière", "programme neuf"], angle: "immobilier" },
  { slug: "diagnostic_immobilier", label: "Diagnostics & géomètres", group: "Immobilier", naf: ["71.12A", "71.20B"], osm: ['["office"="surveyor"]'], keywords: ["diagnostic immobilier", "géomètre", "expert"], angle: "services_entreprises" },

  // ─── Santé ──────────────────────────────────────────────────────────────────
  { slug: "dentiste", label: "Dentistes", group: "Santé", naf: ["86.23Z"], osm: ['["amenity"="dentist"]', '["healthcare"="dentist"]'], keywords: ["dentiste", "chirurgien-dentiste", "orthodontiste"], angle: "sante" },
  { slug: "kinesitherapeute", label: "Kinésithérapeutes & paramédical", group: "Santé", naf: ["86.90E"], osm: ['["healthcare"="physiotherapist"]', '["healthcare"="podiatrist"]'], keywords: ["kinésithérapeute", "kiné", "podologue", "orthophoniste"], angle: "sante" },
  { slug: "osteopathe", label: "Ostéopathes & thérapeutes", group: "Santé", naf: ["86.90F"], osm: ['["healthcare"="osteopath"]', '["healthcare"="psychotherapist"]', '["healthcare"="alternative"]'], keywords: ["ostéopathe", "naturopathe", "sophrologue", "psychologue"], angle: "sante" },
  { slug: "veterinaire", label: "Vétérinaires & toiletteurs", group: "Santé", naf: ["75.00Z", "96.09Z"], osm: ['["amenity"="veterinary"]', '["shop"="pet_grooming"]'], keywords: ["vétérinaire", "toiletteur", "toilettage"], angle: "sante", visual: true },
  { slug: "pharmacie", label: "Pharmacies & audioprothésistes", group: "Santé", naf: ["47.73Z", "47.74Z"], osm: ['["amenity"="pharmacy"]', '["shop"="hearing_aids"]', '["shop"="medical_supply"]'], keywords: ["pharmacie", "audioprothésiste", "matériel médical"], angle: "sante" },

  // ─── Professions libérales ──────────────────────────────────────────────────
  { slug: "avocat", label: "Avocats & notaires", group: "Professions libérales", naf: ["69.10Z"], osm: ['["office"="lawyer"]', '["office"="notary"]'], keywords: ["avocat", "notaire", "cabinet juridique", "huissier"], angle: "profession_liberale" },
  { slug: "expert_comptable", label: "Experts-comptables", group: "Professions libérales", naf: ["69.20Z"], osm: ['["office"="accountant"]', '["office"="tax_advisor"]'], keywords: ["expert-comptable", "comptabilité", "cabinet comptable"], angle: "profession_liberale" },
  { slug: "architecte", label: "Architectes & décorateurs", group: "Professions libérales", naf: ["71.11Z", "74.10Z"], osm: ['["office"="architect"]', '["craft"="interior_decorator"]'], keywords: ["architecte", "architecte d'intérieur", "design"], angle: "profession_liberale", visual: true },
  { slug: "assurance", label: "Assurances & courtiers", group: "Professions libérales", naf: ["66.22Z", "66.19B"], osm: ['["office"="insurance"]', '["office"="financial_advisor"]'], keywords: ["assurance", "courtier", "agent général", "conseiller financier"], angle: "profession_liberale" },
  { slug: "photographe", label: "Photographes & vidéastes", group: "Professions libérales", naf: ["74.20Z", "59.11B"], osm: ['["craft"="photographer"]', '["shop"="photo"]', '["office"="photographer"]'], keywords: ["photographe", "studio photo", "vidéaste", "mariage"], angle: "profession_liberale", visual: true },

  // ─── Services aux entreprises ───────────────────────────────────────────────
  { slug: "nettoyage", label: "Nettoyage & propreté", group: "Services aux entreprises", naf: ["81.21Z", "81.22Z", "81.29A"], osm: ['["office"="cleaning"]'], keywords: ["nettoyage", "propreté", "entretien de locaux", "vitrerie"], angle: "services_entreprises" },
  { slug: "conseil", label: "Conseil & formation", group: "Services aux entreprises", naf: ["70.22Z", "85.59A", "85.59B", "78.10Z"], osm: ['["office"="consulting"]', '["office"="employment_agency"]'], keywords: ["conseil", "consultant", "formation", "recrutement", "coaching"], angle: "services_entreprises" },
  { slug: "informatique_services", label: "Services informatiques", group: "Services aux entreprises", naf: ["62.01Z", "62.02A", "62.03Z", "62.09Z"], osm: ['["office"="it"]'], keywords: ["informatique", "infogérance", "développement", "logiciel"], angle: "services_entreprises" },
  { slug: "imprimerie", label: "Imprimeries & signalétique", group: "Services aux entreprises", naf: ["18.12Z", "18.13Z", "73.11Z"], osm: ['["craft"="printer"]', '["shop"="copyshop"]', '["craft"="signmaker"]'], keywords: ["imprimerie", "imprimeur", "signalétique", "enseigne", "marquage"], angle: "services_entreprises" },
  { slug: "securite", label: "Sécurité & gardiennage", group: "Services aux entreprises", naf: ["80.10Z", "80.20Z"], osm: [], keywords: ["sécurité", "gardiennage", "alarme", "vidéosurveillance"], angle: "services_entreprises" },
  { slug: "evenementiel", label: "Événementiel", group: "Services aux entreprises", naf: ["82.30Z", "90.01Z", "77.29Z"], osm: [], keywords: ["événementiel", "wedding planner", "location de salle", "dj", "animation"], angle: "services_entreprises", visual: true },

  // ─── Services à la personne ─────────────────────────────────────────────────
  { slug: "services_domicile", label: "Services à domicile", group: "Services à la personne", naf: ["88.10A", "97.00Z", "81.21Z"], osm: [], keywords: ["aide à domicile", "ménage", "repassage", "services à la personne"], angle: "services_personne" },
  { slug: "garde_enfants", label: "Crèches & soutien scolaire", group: "Services à la personne", naf: ["88.91A", "88.91B", "85.59B"], osm: ['["amenity"="childcare"]', '["amenity"="kindergarten"]'], keywords: ["crèche", "micro-crèche", "soutien scolaire", "garde d'enfants"], angle: "services_personne" },
  { slug: "pressing", label: "Pressings & laveries", group: "Services à la personne", naf: ["96.01A", "96.01B"], osm: ['["shop"="dry_cleaning"]', '["shop"="laundry"]'], keywords: ["pressing", "laverie", "blanchisserie"], angle: "services_personne" },
  { slug: "pompes_funebres", label: "Pompes funèbres", group: "Services à la personne", naf: ["96.03Z"], osm: ['["shop"="funeral_directors"]'], keywords: ["pompes funèbres", "obsèques", "marbrerie funéraire"], angle: "services_personne" },
  { slug: "demenagement", label: "Déménagement", group: "Transport & logistique", naf: ["49.42Z"], osm: [], keywords: ["déménagement", "déménageur", "garde-meubles"], angle: "transport" },

  // ─── Sport & loisirs ────────────────────────────────────────────────────────
  { slug: "salle_sport", label: "Salles de sport & coachs", group: "Sport & loisirs", naf: ["93.13Z", "93.12Z", "85.51Z"], osm: ['["leisure"="fitness_centre"]', '["leisure"="sports_centre"]'], keywords: ["salle de sport", "fitness", "crossfit", "coach sportif", "yoga", "pilates"], angle: "sport_loisirs", visual: true },
  { slug: "ecole_danse_musique", label: "Écoles de danse & musique", group: "Sport & loisirs", naf: ["85.52Z"], osm: ['["leisure"="dance"]', '["amenity"="music_school"]'], keywords: ["école de danse", "école de musique", "cours"], angle: "sport_loisirs", visual: true },
  { slug: "loisirs", label: "Loisirs & activités", group: "Sport & loisirs", naf: ["93.21Z", "93.29Z", "93.11Z"], osm: ['["leisure"="escape_game"]', '["leisure"="bowling_alley"]', '["leisure"="amusement_arcade"]', '["leisure"="miniature_golf"]'], keywords: ["escape game", "bowling", "laser game", "parc de loisirs", "karting"], angle: "sport_loisirs", visual: true },

  // ─── Transport & logistique ─────────────────────────────────────────────────
  { slug: "transport_marchandises", label: "Transport de marchandises", group: "Transport & logistique", naf: ["49.41A", "49.41B", "49.41C", "52.29A"], osm: [], keywords: ["transport", "transporteur", "logistique", "messagerie", "fret"], angle: "transport" },
  { slug: "taxi_vtc", label: "Taxis, VTC & ambulances", group: "Transport & logistique", naf: ["49.32Z", "49.39B", "86.90A"], osm: ['["amenity"="taxi"]'], keywords: ["taxi", "vtc", "ambulance", "transport de personnes"], angle: "transport" },

  // ─── Industrie & production ─────────────────────────────────────────────────
  { slug: "industrie_metal", label: "Mécanique & métallurgie", group: "Industrie & production", naf: ["25.62A", "25.62B", "28.99B", "33.12Z"], osm: [], keywords: ["usinage", "mécanique industrielle", "chaudronnerie", "métallurgie"], angle: "industrie" },
  { slug: "industrie_bois", label: "Industrie du bois", group: "Industrie & production", naf: ["16.10A", "16.10B", "16.29Z", "31.01Z", "31.02Z"], osm: ['["craft"="sawmill"]'], keywords: ["scierie", "fabrication de meubles", "bois"], angle: "industrie" },
  { slug: "agroalimentaire", label: "Agroalimentaire", group: "Industrie & production", naf: ["10.13A", "10.51C", "10.89Z", "11.05Z", "11.02B"], osm: ['["craft"="brewery"]', '["craft"="distillery"]'], keywords: ["agroalimentaire", "brasserie artisanale", "fromagerie industrielle", "distillerie"], angle: "industrie", visual: true },
  { slug: "plasturgie_chimie", label: "Plasturgie & chimie", group: "Industrie & production", naf: ["22.22Z", "22.29A", "22.29B", "20.59Z"], osm: [], keywords: ["plasturgie", "injection plastique", "chimie"], angle: "industrie" },
];

const BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));

export function getCategory(slug: string): Category | undefined {
  return BY_SLUG.get(slug);
}

export function categoriesBySlugs(slugs: readonly string[]): Category[] {
  return slugs.map((s) => BY_SLUG.get(s)).filter((c): c is Category => Boolean(c));
}

const fold = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").trim();

/** Recherche libre dans le catalogue (libellé + mots-clés), sans accents ni casse. */
export function searchCategories(query: string): Category[] {
  const q = fold(query);
  if (!q) return [...CATEGORIES];
  const words = q.split(/\s+/);
  return CATEGORIES.map((c) => {
    const hay = fold([c.label, c.group, ...c.keywords].join(" "));
    const hits = words.filter((w) => hay.includes(w)).length;
    const exact = fold(c.label).startsWith(q) ? 2 : 0;
    return { c, score: hits + exact };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}

/** Codes NAF couverts par une liste de secteurs, moins ceux des secteurs exclus. */
export function nafCodesFor(slugs: readonly string[], excluded: readonly string[] = []): string[] {
  const excludedCodes = new Set(categoriesBySlugs(excluded).flatMap((c) => c.naf));
  return [...new Set(categoriesBySlugs(slugs).flatMap((c) => c.naf))].filter((n) => !excludedCodes.has(n));
}

export function osmSelectorsFor(slugs: readonly string[], excluded: readonly string[] = []): string[] {
  const excludedSel = new Set(categoriesBySlugs(excluded).flatMap((c) => c.osm));
  return [...new Set(categoriesBySlugs(slugs).flatMap((c) => c.osm))].filter((s) => !excludedSel.has(s));
}

/** Index NAF → secteur, limité aux codes qui n'appartiennent qu'à un seul secteur (pas d'étiquette devinée). */
const NAF_INDEX = (() => {
  const all = new Map<string, Category[]>();
  for (const c of CATEGORIES) for (const n of c.naf) all.set(n, [...(all.get(n) ?? []), c]);
  const m = new Map<string, Category>();
  for (const [n, cats] of all) if (cats.length === 1) m.set(n, cats[0]!);
  return m;
})();

/**
 * Secteur correspondant à un code NAF. Si des secteurs ont été demandés, celui qui contient le code est
 * préféré ; sinon seul un code non ambigu donne un secteur (ex. 96.09Z couvre tatoueurs et toiletteurs).
 */
export function categoryForNaf(naf: string | null | undefined, preferred: readonly string[] = []): Category | undefined {
  if (!naf) return undefined;
  for (const slug of preferred) {
    const c = BY_SLUG.get(slug);
    if (c?.naf.includes(naf)) return c;
  }
  return NAF_INDEX.get(naf);
}

/** Secteur correspondant à des étiquettes OSM (clé=valeur). */
export function categoryForOsmTags(tags: Record<string, string>, preferred: readonly string[] = []): Category | undefined {
  const ordered = [...categoriesBySlugs(preferred), ...CATEGORIES];
  for (const c of ordered) {
    for (const sel of c.osm) {
      const m = sel.match(/^\["([^"]+)"="([^"]+)"\]$/);
      if (m && tags[m[1]!] === m[2]) return c;
    }
  }
  return undefined;
}

/** Libellés de quelques codes NAF fréquents (le registre SIRENE ne renvoie que le code). */
export const NAF_LABELS: Record<string, string> = {
  "56.10A": "Restauration traditionnelle",
  "56.10B": "Cafétérias et autres libres-services",
  "56.10C": "Restauration de type rapide",
  "56.21Z": "Services des traiteurs",
  "56.29A": "Restauration collective sous contrat",
  "56.29B": "Autres services de restauration",
  "56.30Z": "Débits de boissons",
  "10.71C": "Boulangerie et boulangerie-pâtisserie",
  "10.71D": "Pâtisserie",
  "47.24Z": "Commerce de détail de pain, pâtisserie et confiserie",
  "47.22Z": "Commerce de détail de viandes",
  "10.13B": "Charcuterie",
  "47.23Z": "Commerce de détail de poissons",
  "47.21Z": "Commerce de détail de fruits et légumes",
  "47.29Z": "Autres commerces de détail alimentaires",
  "47.25Z": "Commerce de détail de boissons",
  "10.82Z": "Fabrication de cacao, chocolat et confiseries",
  "47.11B": "Commerce d'alimentation générale",
  "47.11C": "Supérettes",
  "96.02A": "Coiffure",
  "96.02B": "Soins de beauté",
  "96.04Z": "Entretien corporel",
  "96.09Z": "Autres services personnels",
  "43.32A": "Travaux de menuiserie bois et PVC",
  "43.32B": "Travaux de menuiserie métallique et serrurerie",
  "43.32C": "Agencement de lieux de vente",
  "16.23Z": "Fabrication de charpentes et menuiseries",
  "43.91A": "Travaux de charpente",
  "43.91B": "Travaux de couverture",
  "43.22A": "Travaux d'installation d'eau et de gaz",
  "43.22B": "Travaux d'installation thermique et climatisation",
  "43.21A": "Travaux d'installation électrique",
  "43.34Z": "Travaux de peinture et vitrerie",
  "43.99C": "Maçonnerie générale et gros œuvre",
  "41.20A": "Construction de maisons individuelles",
  "41.20B": "Construction d'autres bâtiments",
  "43.39Z": "Autres travaux de finition",
  "43.31Z": "Travaux de plâtrerie",
  "43.33Z": "Revêtement des sols et des murs",
  "43.29A": "Travaux d'isolation",
  "43.29B": "Autres travaux d'installation",
  "81.30Z": "Services d'aménagement paysager",
  "45.20A": "Entretien et réparation de véhicules légers",
  "45.20B": "Entretien et réparation d'autres véhicules",
  "45.11Z": "Commerce de voitures et véhicules légers",
  "45.40Z": "Commerce et réparation de motocycles",
  "71.20A": "Contrôle technique automobile",
  "85.53Z": "Enseignement de la conduite",
  "47.76Z": "Commerce de détail de fleurs, plantes et animaux",
  "47.71Z": "Commerce de détail d'habillement",
  "47.77Z": "Commerce de détail d'horlogerie et bijouterie",
  "47.78A": "Commerces de détail d'optique",
  "55.10Z": "Hôtels et hébergement similaire",
  "55.20Z": "Hébergement touristique et de courte durée",
  "55.30Z": "Terrains de camping",
  "68.31Z": "Agences immobilières",
  "74.20Z": "Activités photographiques",
  "86.23Z": "Pratique dentaire",
  "86.90E": "Activités des professionnels de la rééducation",
  "86.90F": "Activités de santé humaine non classées ailleurs",
  "75.00Z": "Activités vétérinaires",
  "69.10Z": "Activités juridiques",
  "69.20Z": "Activités comptables",
  "71.11Z": "Activités d'architecture",
  "81.21Z": "Nettoyage courant des bâtiments",
  "93.13Z": "Activités des centres de culture physique",
  "49.41A": "Transports routiers de fret interurbains",
  "49.41B": "Transports routiers de fret de proximité",
  "49.32Z": "Transports de voyageurs par taxis",
  "49.42Z": "Services de déménagement",
};

export function nafLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  return NAF_LABELS[code] ?? null;
}
