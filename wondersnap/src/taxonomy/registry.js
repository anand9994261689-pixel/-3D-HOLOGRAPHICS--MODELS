// Universal Category Taxonomy & Hierarchical Knowledge Registry
// Covers all 20 sectors, subcategories, models, components, verified metadata, licenses, and search.

export const SECTORS = [
  {
    id: 'space',
    name: 'Space & Astronomy',
    icon: '🪐',
    description: 'Celestial bodies, planetary systems, space exploration, and orbital astrophysics.',
    subcategories: [
      'Solar System', 'Planets', 'Dwarf Planets', 'Natural Satellites', 'Asteroids', 'Comets',
      'Stars', 'Galaxies', 'Nebulae', 'Black Holes', 'Exoplanets', 'Space Stations',
      'Satellites', 'Space Telescopes', 'Rockets', 'Spacecraft', 'Planetary Interiors', 'Space Exploration'
    ]
  },
  {
    id: 'computing',
    name: 'Computer Hardware & Computing',
    icon: '💻',
    description: 'Silicon microarchitecture, processors, memory, interconnects, server racks, and quantum computing.',
    subcategories: [
      'Desktop Computers', 'Laptops', 'Servers', 'Workstations', 'CPUs', 'GPUs',
      'Motherboards', 'RAM', 'Storage', 'Cooling Systems', 'Power Supplies', 'Computer Architecture', 'Quantum Computing'
    ]
  },
  {
    id: 'mobile',
    name: 'Mobile & Consumer Electronics',
    icon: '📱',
    description: 'Smartphones, wearables, optical camera modules, battery technology, and displays.',
    subcategories: [
      'Smartphones', 'Feature Phones', 'Foldable Phones', 'Tablets', 'Smartwatches', 'Cameras',
      'Displays', 'Batteries', 'Sensors', 'Audio Devices', 'Charging Systems', 'Wearable Technology'
    ]
  },
  {
    id: 'architecture',
    name: 'Architecture & Buildings',
    icon: '🏛️',
    description: 'Structural engineering, monuments, skyscrapers, civil structures, and historical architecture.',
    subcategories: [
      'Residential Buildings', 'Commercial Buildings', 'Skyscrapers', 'Historical Architecture',
      'Religious Architecture', 'Industrial Buildings', 'Public Infrastructure', 'Interior Architecture', 'Structural Engineering'
    ]
  },
  {
    id: 'mechanical',
    name: 'Mechanical Engineering & Machinery',
    icon: '⚙️',
    description: 'Internal combustion engines, turbomachinery, fluid power, gear assemblies, and automation.',
    subcategories: [
      'Engines', 'Turbines', 'Gearboxes', 'Pumps', 'Compressors', 'Manufacturing Machines',
      'CNC Equipment', 'Hydraulics', 'Pneumatics', 'Industrial Automation', 'Mechanical Assemblies'
    ]
  },
  {
    id: 'electrical',
    name: 'Electrical Engineering & Power Systems',
    icon: '⚡',
    description: 'Power generation, high-voltage transmission, transformers, AC/DC motors, and renewable energy.',
    subcategories: [
      'Electrical Machines', 'Generators', 'Transformers', 'Electric Motors', 'Power Generation',
      'Power Distribution', 'Renewable Energy', 'Transmission Systems', 'Electrical Protection'
    ]
  },
  {
    id: 'electronics',
    name: 'Electronics, Embedded Systems & IoT',
    icon: '🔌',
    description: 'Microcontrollers, integrated circuits, PCB layouts, sensors, and IoT edge hardware.',
    subcategories: [
      'Microcontrollers', 'Microprocessors', 'Development Boards', 'Sensors', 'Communication Modules',
      'PCBs', 'Integrated Circuits', 'IoT Devices', 'Embedded Systems'
    ]
  },
  {
    id: 'robotics',
    name: 'Robotics & AI Hardware',
    icon: '🤖',
    description: 'Articulated industrial arms, humanoid robotics, autonomous mobile robots, actuators, and LiDAR.',
    subcategories: [
      'Humanoid Robots', 'Robotic Arms', 'Six-Axis Robotic Arm', 'Quadruped Robot',
      'Autonomous Mobile Robot', 'Drones', 'Actuators', 'Robot Sensors', 'AI Computing Hardware'
    ]
  },
  {
    id: 'automotive',
    name: 'Automotive & Transportation',
    icon: '🏎️',
    description: 'Passenger vehicles, electric powertrains, aeronautics, locomotives, and maritime vessels.',
    subcategories: [
      'Cars', 'Motorcycles', 'Trucks', 'Buses', 'Trains', 'Aircraft', 'Ships', 'Submarines',
      'Electric Vehicles', 'Autonomous Vehicles'
    ]
  },
  {
    id: 'anatomy',
    name: 'Human Anatomy & Medicine',
    icon: '🫀',
    description: 'Complete human body, 13 anatomical systems, organs, osteology, vascular networks, and medical imaging.',
    subcategories: [
      'Human Body', 'Skeletal System', 'Muscular System', 'Nervous System', 'Cardiovascular System',
      'Respiratory System', 'Digestive System', 'Urinary System', 'Endocrine System', 'Lymphatic & Immune System',
      'Reproductive System', 'Integumentary System', 'Head & Sensory Anatomy', 'Dental Anatomy', 'Histology', 'Medical Imaging'
    ]
  },
  {
    id: 'biology',
    name: 'Biology & Biotechnology',
    icon: '🧬',
    description: 'Cell biology, genetics, molecular structures, microbiology, and organelle physiology.',
    subcategories: [
      'Cell Biology', 'Molecular Biology', 'Genetics', 'Microbiology', 'Virology', 'Plant Biology', 'Animal Biology', 'Biotechnology'
    ]
  },
  {
    id: 'chemistry',
    name: 'Chemistry & Material Science',
    icon: '🧪',
    description: 'Atomic orbitals, crystal lattices, chemical synthesis, polymer chemistry, and laboratory setups.',
    subcategories: [
      'Atomic Models', 'Molecular Structures', 'Chemical Bonding', 'Organic Chemistry',
      'Inorganic Chemistry', 'Crystal Structures', 'Polymers', 'Metals', 'Nanotechnology', 'Laboratory Equipment'
    ]
  },
  {
    id: 'physics',
    name: 'Physics & Applied Science',
    icon: '⚛️',
    description: 'Classical mechanics, optics, thermodynamics, electromagnetic fields, and nuclear science.',
    subcategories: [
      'Classical Mechanics', 'Electromagnetism', 'Optics', 'Thermodynamics', 'Fluid Mechanics',
      'Quantum Physics', 'Nuclear Physics', 'Acoustics', 'Waves', 'Scientific Instruments'
    ]
  },
  {
    id: 'agriculture',
    name: 'Agriculture & Food Technology',
    icon: '🌾',
    description: 'Agricultural equipment, precision irrigation, hydroponics, and soil/crop science.',
    subcategories: [
      'Farm Machinery', 'Irrigation', 'Soil Science', 'Plant Anatomy', 'Greenhouses',
      'Precision Agriculture', 'Food Processing', 'Agricultural Robotics'
    ]
  },
  {
    id: 'civil',
    name: 'Civil Engineering & Construction',
    icon: '🏗️',
    description: 'Bridge spans, foundation systems, steel trusses, dams, and heavy construction equipment.',
    subcategories: [
      'Structural Engineering', 'Concrete Structures', 'Steel Structures', 'Foundation Systems',
      'Bridges', 'Dams', 'Roads', 'Tunnels', 'Surveying', 'Construction Equipment'
    ]
  },
  {
    id: 'marine',
    name: 'Marine Engineering & Ocean Science',
    icon: '⚓',
    description: 'Naval propulsion, submersibles, offshore platforms, bathymetry, and benthic ecosystems.',
    subcategories: [
      'Marine Engines', 'Ships', 'Submarines', 'Propulsion Systems', 'Offshore Platforms', 'Oceanography', 'Underwater Robotics'
    ]
  },
  {
    id: 'aerospace',
    name: 'Defence & Aerospace',
    icon: '🚀',
    description: 'Aeronautical airframes, propulsion, radar detection, navigation, and defense systems.',
    subcategories: [
      'Aerospace Structures', 'Aircraft Systems', 'Radar', 'Communication Systems',
      'Navigation', 'Military Vehicles', 'Naval Systems', 'Protective Equipment'
    ]
  },
  {
    id: 'earth-science',
    name: 'Earth Science & Environment',
    icon: '🌍',
    description: 'Plate tectonics, geology, meteorology, vulcanology, and global atmospheric dynamics.',
    subcategories: [
      'Geology', 'Geography', "Earth's Structure", 'Climate Science', 'Ocean Systems',
      'Atmospheric Science', 'Ecology', 'Environmental Engineering', 'Natural Disasters'
    ]
  },
  {
    id: 'networking',
    name: 'Networking & Telecommunications',
    icon: '📡',
    description: 'Data centres, fiber-optic distribution, 5G wireless networks, routing, and satellites.',
    subcategories: [
      'Computer Networks', 'Network Devices', 'Wireless Communication', 'Fibre Optics',
      'Cellular Networks', 'Data Centres', 'Internet Infrastructure'
    ]
  },
  {
    id: 'history',
    name: 'History, Culture & Artefacts',
    icon: '🏺',
    description: 'Archaeological discoveries, ancient civilizations, classical architecture, and historic instruments.',
    subcategories: [
      'Ancient Civilizations', 'Historical Buildings', 'Archaeological Objects',
      'Museum Artefacts', 'Ancient Machines', 'Sculptures', 'Cultural Heritage'
    ]
  }
];

export const LICENSE_TYPES = {
  MIT: { name: 'MIT License', commercial: true, attribution: true, shareAlike: false },
  CC0: { name: 'Creative Commons Zero (Public Domain)', commercial: true, attribution: false, shareAlike: false },
  CC_BY: { name: 'Creative Commons Attribution 4.0', commercial: true, attribution: true, shareAlike: false },
  CC_BY_SA: { name: 'Creative Commons Attribution-ShareAlike 4.0', commercial: true, attribution: true, shareAlike: true },
  CC_BY_NC: { name: 'Creative Commons NonCommercial 4.0', commercial: false, attribution: true, shareAlike: false },
  PUBLIC_DOMAIN: { name: 'Public Domain', commercial: true, attribution: false, shareAlike: false },
};

/**
 * Maps the 33 existing procedural models to the Universal Category Taxonomy with rich metadata,
 * verified scientific facts, component hierarchies, and licensing info.
 */
export const MODEL_METADATA = [
  // --- Wonders (Architecture / History) ---
  {
    index: 0,
    name: 'Eiffel Tower',
    sector: 'architecture',
    subcategory: 'Historical Architecture',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Wrought-iron lattice tower on the Champ de Mars in Paris, France. Constructed 1887-1889 as the entrance to the 1889 World\'s Fair.',
    verifiedFact: 'Height: 330 m to the tip. Weighs approximately 10,100 tonnes with 18,038 metallic parts joined by 2.5 million rivets.',
    referenceUrl: 'https://www.toureiffel.paris/en/the-monument/history'
  },
  {
    index: 1,
    name: 'Great Pyramid',
    sector: 'history',
    subcategory: 'Ancient Civilizations',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'The oldest and largest of the pyramids in the Giza pyramid complex bordering present-day Giza in Greater Cairo, Egypt.',
    verifiedFact: 'Built as a tomb for Fourth Dynasty pharaoh Khufu over a 27-year period around 2560 BC. Original height was 146.6 metres.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Great_Pyramid_of_Giza'
  },
  {
    index: 2,
    name: 'Colosseum',
    sector: 'history',
    subcategory: 'Roman Architecture',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Elliptical amphitheatre in the centre of Rome, Italy. Built of travertine limestone, tuff, and brick-faced concrete.',
    verifiedFact: 'Construction began under emperor Vespasian in 72 AD and completed in 80 AD under Titus. Held an estimated 50,000 to 80,000 spectators.',
    referenceUrl: 'https://whc.unesco.org/en/list/91'
  },
  {
    index: 3,
    name: 'Leaning Tower of Pisa',
    sector: 'architecture',
    subcategory: 'Historical Architecture',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Freestanding bell tower of the cathedral of the Italian city of Pisa, known for its nearly four-degree lean due to an unstable foundation.',
    verifiedFact: 'Height is 55.86 m from ground on low side and 56.67 m on high side. Construction began in 1173 and took 199 years.',
    referenceUrl: 'https://opapisa.it/en/'
  },
  {
    index: 4,
    name: 'Taj Mahal',
    sector: 'architecture',
    subcategory: 'Historical Architecture',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Ivory-white marble mausoleum on the right bank of the Yamuna river in Agra, Uttar Pradesh, India.',
    verifiedFact: 'Commissioned in 1631 by fifth Mughal emperor Shah Jahan to house the tomb of his favourite wife, Mumtaz Mahal. Designated UNESCO World Heritage Site in 1983.',
    referenceUrl: 'https://whc.unesco.org/en/list/252'
  },
  {
    index: 5,
    name: 'Big Ben',
    sector: 'architecture',
    subcategory: 'Historical Architecture',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Elizabeth Tower clock tower at the north end of the Houses of Parliament in Westminster, London.',
    verifiedFact: 'The Great Bell inside weighs 13.7 tonnes. The tower stands 96 metres tall and the clock has four 7-metre dials.',
    referenceUrl: 'https://www.parliament.uk/about/living-heritage/building/places/big-ben/'
  },
  {
    index: 6,
    name: 'Statue of Liberty',
    sector: 'history',
    subcategory: 'Sculptures',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Colossal neoclassical copper sculpture on Liberty Island in New York Harbor, designed by Frédéric Auguste Bartholdi and built by Gustave Eiffel.',
    verifiedFact: 'A gift from the people of France to the United States, dedicated on October 28, 1886. Stands 93 m tall from ground to torch.',
    referenceUrl: 'https://www.nps.gov/stli/index.htm'
  },
  {
    index: 7,
    name: 'Burj Khalifa',
    sector: 'architecture',
    subcategory: 'Skyscrapers',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Skyscraper in Dubai, United Arab Emirates, and the world\'s tallest human-made structure since its completion in 2009.',
    verifiedFact: 'Total height: 829.8 m (2,722 ft). Features a Y-shaped tripartite floor geometry designed to optimize residential and hotel space.',
    referenceUrl: 'https://www.burjkhalifa.ae/'
  },
  {
    index: 8,
    name: 'Christ the Redeemer',
    sector: 'architecture',
    subcategory: 'Sculptures',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Art Deco statue of Jesus Christ in Rio de Janeiro, Brazil, created by French-Polish sculptor Paul Landowski and engineer Heitor da Silva Costa.',
    verifiedFact: 'Height: 30 m tall, not including its 8-metre pedestal. The arms stretch 28 m wide and weighs 635 metric tons.',
    referenceUrl: 'https://whc.unesco.org/en/list/1100'
  },
  {
    index: 9,
    name: 'Sydney Opera House',
    sector: 'architecture',
    subcategory: 'Public Infrastructure',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Multi-venue performing arts centre in Sydney, New South Wales, Australia, designed by Danish architect Jørn Utzon.',
    verifiedFact: 'Features a series of large precast concrete shells forming the roof. Formally opened on 20 October 1973.',
    referenceUrl: 'https://www.sydneyoperahouse.com/'
  },
  {
    index: 10,
    name: 'Turtle Tower',
    sector: 'architecture',
    subcategory: 'Historical Architecture',
    author: 'VISION Procedural Engine',
    license: 'MIT',
    description: 'Historic small stone pavilion located on an islet in the centre of Hoan Kiem Lake, Hanoi, Vietnam.',
    verifiedFact: 'Built in 1886 on Jade Island in homage to the legendary giant golden softshell turtle of Sword Lake.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Turtle_Tower'
  },

  // --- Anatomy (Human Anatomy & Medicine) ---
  {
    index: 11,
    name: 'Human Brain',
    sector: 'anatomy',
    subcategory: 'Nervous System',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'The central organ of the human nervous system. Comprises the cerebrum, brainstem, and cerebellum.',
    verifiedFact: 'Contains approximately 86 billion neurons and roughly the same number of non-neuronal glial cells. Consumes ~20% of the body\'s energy.',
    referenceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK234149/'
  },
  {
    index: 12,
    name: 'Human Heart',
    sector: 'anatomy',
    subcategory: 'Cardiovascular System',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Four-chambered muscular organ that pumps oxygenated blood through the systemic circulation and deoxygenated blood to the lungs.',
    verifiedFact: 'Beats ~100,000 times per day, pumping roughly 7,000 to 7,500 litres (2,000 gallons) of blood daily through 100,000 km of vessels.',
    referenceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK538424/'
  },
  {
    index: 13,
    name: 'Kidney',
    sector: 'anatomy',
    subcategory: 'Urinary System',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Two bean-shaped organs in the retroperitoneal space that filter metabolic waste products and excess fluid from blood to form urine.',
    verifiedFact: 'Each kidney contains roughly 1 million functional units called nephrons, filtering approximately 180 litres of blood per day.',
    referenceUrl: 'https://www.niddk.nih.gov/health-information/kidney-disease/how-kidneys-work'
  },
  {
    index: 14,
    name: 'Lungs',
    sector: 'anatomy',
    subcategory: 'Respiratory System',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Primary respiratory organs situated on either side of the mediastinum within the thoracic cavity.',
    verifiedFact: 'The human lungs contain approximately 300 to 500 million alveoli, providing a total gas-exchange surface area of roughly 70 square metres.',
    referenceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK538260/'
  },
  {
    index: 15,
    name: 'Human Eye',
    sector: 'anatomy',
    subcategory: 'Head & Sensory Anatomy',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Sensory organ that detects light and converts it into electrochemical impulses in neurons of the optic nerve.',
    verifiedFact: 'The retina contains about 120 million rod photoreceptor cells (night/motion vision) and 6 to 7 million cone cells (color/detail vision).',
    referenceUrl: 'https://www.nei.nih.gov/learn-about-eye-health/healthy-vision/how-eyes-work'
  },
  {
    index: 16,
    name: 'Human Ear',
    sector: 'anatomy',
    subcategory: 'Head & Sensory Anatomy',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Auditory and vestibular sensory organ responsible for hearing and balance. Divided into outer, middle, and inner ear.',
    verifiedFact: 'Contains the three smallest bones in the human body: malleus (hammer), incus (anvil), and stapes (stirrup).',
    referenceUrl: 'https://www.nidcd.nih.gov/health/how-do-we-hear'
  },
  {
    index: 17,
    name: 'Tooth (Molar)',
    sector: 'anatomy',
    subcategory: 'Dental Anatomy',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Large, flat posterior tooth adapted for grinding food during mastication. Features enamel, dentin, cementum, and dental pulp.',
    verifiedFact: 'Dental enamel is the hardest biological substance in the human body, composed of 96% hydroxyapatite mineral crystals.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Molar_(tooth)'
  },
  {
    index: 18,
    name: 'Skull',
    sector: 'anatomy',
    subcategory: 'Skeletal System',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Bony structure that forms the head in vertebrates, protecting the brain and supporting the facial skeleton.',
    verifiedFact: 'An adult human skull consists of 22 bones (8 cranial bones and 14 facial skeleton bones), excluding the middle ear ossicles.',
    referenceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK538249/'
  },
  {
    index: 19,
    name: 'Skeleton',
    sector: 'anatomy',
    subcategory: 'Skeletal System',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'The internal structural framework of the human body, supporting locomotion, organ protection, and calcium homeostasis.',
    verifiedFact: 'Composed of 206 individual bones in the adult human, joined by ligaments, tendons, muscles, and cartilage.',
    referenceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK537199/'
  },
  {
    index: 20,
    name: 'Human Body',
    sector: 'anatomy',
    subcategory: 'Human Body',
    author: 'VISION Medical Modeling',
    license: 'MIT',
    description: 'Full anatomical human body model exhibiting superficial skin, musculature, skeleton, vascular networks, and viscera.',
    verifiedFact: 'An adult human consists of roughly 37.2 trillion cells organized into 78 distinct organs and 13 major anatomical systems.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Human_body'
  },

  // --- Biology & Biotechnology ---
  {
    index: 21,
    name: 'DNA Double Helix',
    sector: 'biology',
    subcategory: 'Molecular Biology',
    author: 'VISION Bio Modeling',
    license: 'MIT',
    description: 'Deoxyribonucleic acid polymer composed of two polynucleotide chains that coil around each other forming a double helix.',
    verifiedFact: 'Carries genetic instructions for the development, functioning, growth and reproduction of all known organisms. Described by Watson and Crick in 1953.',
    referenceUrl: 'https://www.genome.gov/genetics-glossary/Double-Helix'
  },
  {
    index: 22,
    name: 'Animal Cell',
    sector: 'biology',
    subcategory: 'Cell Biology',
    author: 'VISION Bio Modeling',
    license: 'MIT',
    description: 'Eukaryotic cell structure containing membrane-bound organelles including the nucleus, mitochondria, endoplasmic reticulum, and Golgi apparatus.',
    verifiedFact: 'Mitochondria within animal cells generate the majority of cellular adenosine triphosphate (ATP) through oxidative phosphorylation.',
    referenceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK9839/'
  },

  // --- Mechanical & Industrial Engineering ---
  {
    index: 23,
    name: 'Inline-4 Engine',
    sector: 'mechanical',
    subcategory: 'Engines',
    author: 'VISION Engineering',
    license: 'MIT',
    description: 'Four-cylinder internal combustion engine with all cylinders arranged in a single row along a common crankshaft.',
    verifiedFact: 'Operates on the four-stroke Otto cycle: Intake, Compression, Power, and Exhaust. The most common automobile engine configuration.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Straight-four_engine'
  },
  {
    index: 24,
    name: 'Supercharged HEMI V8',
    sector: 'mechanical',
    subcategory: 'Engines',
    author: 'VISION Engineering',
    license: 'MIT',
    description: 'Eight-cylinder V-engine featuring hemispherical combustion chambers and positive-displacement supercharger induction.',
    verifiedFact: 'Hemispherical head design allows larger valves and a less obstructed combustion chamber, significantly improving intake and exhaust flow velocity.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Chrysler_Hemi_engine'
  },
  {
    index: 25,
    name: 'Turbofan Jet Engine',
    sector: 'aerospace',
    subcategory: 'Aircraft Systems',
    author: 'VISION Aerospace',
    license: 'MIT',
    description: 'Airbreathing jet engine widely used in aircraft propulsion, featuring a ducted fan that forces bypass air around the core.',
    verifiedFact: 'High-bypass turbofans generate up to 80-90% of their total thrust from bypass air, offering far superior fuel efficiency and lower noise than pure turbojets.',
    referenceUrl: 'https://www.grc.nasa.gov/www/k-12/airplane/aturbf.html'
  },
  {
    index: 26,
    name: 'Radial Aircraft Engine',
    sector: 'mechanical',
    subcategory: 'Engines',
    author: 'VISION Engineering',
    license: 'MIT',
    description: 'Reciprocating type internal combustion engine configuration in which the cylinders radiate outward from a central crankcase like the spokes of a wheel.',
    verifiedFact: 'Extensively powered aviation through World War II due to its high power-to-weight ratio and direct air-cooling simplicity.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Radial_engine'
  },

  // --- Automotive & Transportation ---
  {
    index: 27,
    name: 'Sports Car',
    sector: 'automotive',
    subcategory: 'Cars',
    author: 'VISION Automotive',
    license: 'MIT',
    description: 'High-performance automobile engineered for dynamic handling, aerodynamic efficiency, and high-speed stability.',
    verifiedFact: 'Features an independent double-wishbone suspension, mid-engine weight distribution, and functional aerodynamic diffusers.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Sports_car'
  },
  {
    index: 28,
    name: 'Motorcycle',
    sector: 'automotive',
    subcategory: 'Motorcycles',
    author: 'VISION Automotive',
    license: 'MIT',
    description: 'Two-wheeled motor vehicle with tubular steel trellis frame, telescopic front forks, swingarm rear monoshock, and chain final drive.',
    verifiedFact: 'Balances through counter-steering dynamics and gyroscopic stability from rotating wheels and crankshaft.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Bicycle_and_motorcycle_dynamics'
  },
  {
    index: 29,
    name: 'Airliner',
    sector: 'automotive',
    subcategory: 'Aircraft',
    author: 'VISION Aerospace',
    license: 'MIT',
    description: 'Commercial passenger jet aircraft engineered for intercontinental flight, with pressurized fuselage, swept wings, and fly-by-wire flight avionics.',
    verifiedFact: 'Modern airliners cruise between 30,000 and 42,000 feet (9,000–12,800 m) where air density is lower, significantly reducing aerodynamic drag.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Airliner'
  },
  {
    index: 30,
    name: 'Saturn V Rocket',
    sector: 'space',
    subcategory: 'Rockets',
    author: 'NASA / VISION Space',
    license: 'Public Domain / MIT',
    description: 'American super heavy-lift launch vehicle used by NASA between 1967 and 1973 to support the Apollo program for human exploration of the Moon.',
    verifiedFact: 'Height: 110.6 m (363 ft). Developed 34.5 million newtons (7.8 million lbf) of sea-level thrust from five F-1 engines in its S-IC first stage.',
    referenceUrl: 'https://www.nasa.gov/history/saturn-v/'
  },

  // --- Machines & Energy ---
  {
    index: 31,
    name: 'Mechanical Watch',
    sector: 'mechanical',
    subcategory: 'Mechanical Assemblies',
    author: 'VISION Horology',
    license: 'MIT',
    description: 'Horological mechanism that uses a mainspring clockwork drive regulated by a balance wheel and swiss lever escapement.',
    verifiedFact: 'The balance wheel oscillates typically at 28,800 vibrations per hour (4 Hz), dividing time into precise fractions of a second without electricity.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Mechanical_watch'
  },
  {
    index: 32,
    name: 'EV Battery Pack',
    sector: 'electrical',
    subcategory: 'Renewable Energy',
    author: 'VISION Energy',
    license: 'MIT',
    description: 'High-voltage electric vehicle traction battery pack with liquid cooling channels, battery management system (BMS), and cylindrical/prismatic cells.',
    verifiedFact: 'Typically operates between 400V and 800V DC bus architectures, utilizing lithium-ion chemistry (NMC or LFP) with active thermal management.',
    referenceUrl: 'https://en.wikipedia.org/wiki/Electric_vehicle_battery'
  }
];

/**
 * Search registry by text query. Searches sector, subcategory, model name, facts, and descriptions.
 * Returns sorted list of model records with matched indices.
 */
export function searchKnowledge(query) {
  if (!query || typeof query !== 'string') return MODEL_METADATA;
  const q = query.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);

  const scored = MODEL_METADATA.map((m) => {
    let score = 0;
    const name = m.name.toLowerCase();
    const sector = m.sector.toLowerCase();
    const subcat = m.subcategory.toLowerCase();
    const desc = (m.description || '').toLowerCase();
    const fact = (m.verifiedFact || '').toLowerCase();

    if (name === q) score += 100;
    else if (name.startsWith(q)) score += 50;
    else if (name.includes(q)) score += 30;

    for (const t of tokens) {
      if (name.includes(t)) score += 20;
      if (subcat.includes(t)) score += 15;
      if (sector.includes(t)) score += 10;
      if (desc.includes(t)) score += 5;
      if (fact.includes(t)) score += 5;
    }
    return { ...m, score };
  });

  return scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
}

/**
 * Filter models by sector identifier (e.g. 'space', 'anatomy', 'mechanical').
 */
export function getModelsBySector(sectorId) {
  return MODEL_METADATA.filter((m) => m.sector === sectorId);
}

/**
 * Filter models by subcategory.
 */
export function getModelsBySubcategory(subcategoryName) {
  return MODEL_METADATA.filter((m) => m.subcategory.toLowerCase() === subcategoryName.toLowerCase());
}

/**
 * Retrieve sector details by ID.
 */
export function getSector(sectorId) {
  return SECTORS.find((s) => s.id === sectorId) || null;
}
