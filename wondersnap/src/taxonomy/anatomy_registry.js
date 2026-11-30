// Complete Human Anatomy & Medical 3D Knowledge Library Registry
// Terminologia Anatomica nomenclature, verified medical functions, relationships, and educational references.

export const ANATOMICAL_SYSTEMS = [
  {
    id: 'skeletal',
    name: 'Skeletal System',
    latin: 'Systema skeletale',
    icon: '🦴',
    color: '#F5F5F0',
    description: 'The internal rigid framework of 206 bones that protects vital organs, anchors skeletal muscles, and stores calcium and phosphorus.',
    substructures: [
      'Cranial Bones (Neurocranium)', 'Facial Skeleton (Viscerocranium)', 'Vertebral Column (Spine)',
      'Thoracic Cage (Ribs & Sternum)', 'Pectoral Girdle (Clavicle & Scapula)', 'Upper Limb Bones (Humerus, Radius, Ulna)',
      'Hand Skeleton (Carpals, Metacarpals, Phalanges)', 'Pelvic Girdle (Os Coxae, Sacrum)',
      'Lower Limb Bones (Femur, Patella, Tibia, Fibula)', 'Foot Skeleton (Tarsals, Metatarsals, Phalanges)',
      'Articular Cartilage & Synovial Joints', 'Ligamentous Attachments'
    ]
  },
  {
    id: 'muscular',
    name: 'Muscular System',
    latin: 'Systema musculare',
    icon: '💪',
    color: '#D50000',
    description: 'Over 600 skeletal muscles responsible for voluntary locomotion, posture maintenance, facial expression, and thermogenesis.',
    substructures: [
      'Craniofacial & Masticatory Muscles', 'Cervical & Neck Muscles', 'Pectoral & Anterolateral Thoracic Muscles',
      'Abdominal Wall & Core Musculature', 'Dorsal & Erector Spinae Muscle Groups', 'Deltoid & Rotator Cuff Musculature',
      'Brachial & Forearm Flexors/Extensors', 'Intrinsic Hand Musculature', 'Gluteal & Pelvic Floor Muscle Groups',
      'Thigh Musculature (Quadriceps & Hamstrings)', 'Leg & Calf Musculature (Gastrocnemius & Tibialis)',
      'Tendinous Insertions & Aponeuroses'
    ]
  },
  {
    id: 'cardiovascular',
    name: 'Cardiovascular System',
    latin: 'Systema cardiovasculare',
    icon: '❤️',
    color: '#FF1744',
    description: 'Closed circulatory loop comprising the heart, systemic arteries, systemic veins, and microvascular capillary beds.',
    substructures: [
      'Myocardium & Cardiac Wall', 'Right Atrium & Left Atrium', 'Right Ventricle & Left Ventricle',
      'Atrioventricular Valves (Tricuspid & Mitral)', 'Semilunar Valves (Aortic & Pulmonary)',
      'Ascending Aorta & Aortic Arch', 'Coronary Arteries (LAD, RCA, Circumflex)', 'Pulmonary Arterial Trunk & Veins',
      'Superior & Inferior Vena Cava', 'Systemic Arterial Network', 'Deep & Superficial Venous Return'
    ]
  },
  {
    id: 'nervous',
    name: 'Nervous System',
    latin: 'Systema nervosum',
    icon: '🧠',
    color: '#E040FB',
    description: 'Master electro-chemical communication and processing network, spanning the central nervous system (CNS) and peripheral nervous system (PNS).',
    substructures: [
      'Cerebral Cortex (Frontal, Parietal, Temporal, Occipital)', 'Corpus Callosum & White Matter Tracts',
      'Basal Ganglia & Limbic System (Hippocampus, Amygdala)', 'Diencephalon (Thalamus & Hypothalamus)',
      'Brainstem (Midbrain, Pons, Medulla Oblongata)', 'Cerebellar Hemispheres & Vermis',
      'Spinal Cord & Conus Medullaris', 'Cranial Nerves (I through XII)', 'Spinal Nerve Roots & Plexuses',
      'Autonomic Sympathetic & Parasympathetic Trunks'
    ]
  },
  {
    id: 'respiratory',
    name: 'Respiratory System',
    latin: 'Systema respiratorium',
    icon: '🫁',
    color: '#40C4FF',
    description: 'Conducting airways and respiratory zones responsible for pulmonary ventilation, alveolar gas exchange, and acid-base blood regulation.',
    substructures: [
      'Nasal Cavity & Paranasal Sinuses', 'Pharynx (Nasopharynx, Oropharynx, Laryngopharynx)',
      'Larynx & Vocal Cords', 'Trachea & Cartilaginous Rings', 'Mainstem & Lobar Bronchi',
      'Bronchial Tree & Terminal Bronchioles', 'Right Lung (Superior, Middle, Inferior Lobes)',
      'Left Lung (Superior, Inferior Lobes & Cardiac Notch)', 'Alveolar Sacs & Pulmonary Capillaries',
      'Thoracoabdominal Diaphragm'
    ]
  },
  {
    id: 'digestive',
    name: 'Digestive System',
    latin: 'Systema digestorium',
    icon: '🥪',
    color: '#FF8A65',
    description: 'Gastrointestinal tract and accessory organs responsible for mechanical mastication, enzymatic breakdown, nutrient absorption, and waste excretion.',
    substructures: [
      'Oral Cavity, Tongue & Salivary Glands', 'Pharynx & Muscular Esophagus', 'Stomach (Cardia, Fundus, Body, Pylorus)',
      'Duodenum, Jejunum & Ileum', 'Cecum & Vermiform Appendix', 'Ascending, Transverse, Descending & Sigmoid Colon',
      'Rectum & Anal Canal', 'Liver (Right, Left, Caudate, Quadrate Lobes)', 'Gallbladder & Biliary Duct System',
      'Pancreas (Head, Body, Tail & Islets of Langerhans)'
    ]
  },
  {
    id: 'urinary',
    name: 'Urinary System',
    latin: 'Systema urinarium',
    icon: '💧',
    color: '#FFA726',
    description: 'Renal filtration, osmolar regulation, blood pressure endocrine control, and excretion of urine via bilateral kidneys, ureters, bladder, and urethra.',
    substructures: [
      'Renal Fibrous Capsule', 'Renal Cortex', 'Renal Medulla & Renal Pyramids', 'Renal Columns of Bertin',
      'Minor & Major Calyces', 'Renal Pelvis', 'Renal Artery & Segmental Branches', 'Renal Vein',
      'Bilateral Ureters', 'Urinary Bladder & Detrusor Muscle', 'Urethra (Prostatic, Membranous, Spongy / Female)'
    ]
  },
  {
    id: 'endocrine',
    name: 'Endocrine System',
    latin: 'Systema endocrinum',
    icon: '⚖️',
    color: '#AB47BC',
    description: 'Ductless glandular system secreting targeted peptide and steroid hormones directly into systemic circulation.',
    substructures: [
      'Hypothalamus', 'Pituitary Gland (Adenohypophysis & Neurohypophysis)', 'Pineal Gland',
      'Thyroid Gland (Follicular & Parafollicular Cells)', 'Parathyroid Glands (Chief Cells)',
      'Adrenal Cortex (Zona Glomerulosa, Fasciculata, Reticularis)', 'Adrenal Medulla (Chromaffin Cells)',
      'Endocrine Pancreas (Alpha, Beta, Delta Cells)', 'Gonads (Testes / Ovaries)'
    ]
  },
  {
    id: 'lymphatic',
    name: 'Lymphatic & Immune System',
    latin: 'Systema lymphoideum',
    icon: '🛡️',
    color: '#00E676',
    description: 'Lymphatic vascular network and lymphoid organs responsible for interstitial fluid reabsorption, fatty acid transport, and antigen immune response.',
    substructures: [
      'Superficial & Deep Lymphatic Vessels', 'Cervical, Axillary & Inguinal Lymph Nodes',
      'Spleen (Red Pulp & White Pulp)', 'Thymus (Cortex & Medulla)', 'Palatine & Pharyngeal Tonsils',
      'Thoracic Duct & Right Lymphatic Duct', 'Peyer Patches (GALT)', 'Bone Marrow (Hematopoietic Stem Cells)'
    ]
  },
  {
    id: 'male-reproductive',
    name: 'Male Reproductive System',
    latin: 'Systema genitale masculinum',
    icon: '♂️',
    color: '#42A5F5',
    description: 'Internal and external male generative anatomy responsible for spermatogenesis, androgen synthesis, and copulation.',
    substructures: [
      'Testes (Seminiferous Tubules)', 'Epididymis (Head, Body, Tail)', 'Ductus (Vas) Deferens',
      'Seminal Vesicles', 'Prostate Gland', 'Bulbourethral (Cowper) Glands', 'Corpus Cavernosum & Spongiosum', 'Scrotum'
    ]
  },
  {
    id: 'female-reproductive',
    name: 'Female Reproductive System',
    latin: 'Systema genitale femininum',
    icon: '♀️',
    color: '#F06292',
    description: 'Internal and external female generative anatomy responsible for oogenesis, hormone secretion, fertilization, and embryonic gestation.',
    substructures: [
      'Ovaries (Ovarian Follicles & Stroma)', 'Uterine (Fallopian) Tubes (Infundibulum, Ampulla, Isthmus)',
      'Uterus (Endometrium, Myometrium, Perimetrium)', 'Uterine Cervix', 'Vagina & Rugae', 'Vulva & Clitoris', 'Mammary Glands'
    ]
  },
  {
    id: 'integumentary',
    name: 'Integumentary System',
    latin: 'Integumentum commune',
    icon: '🧴',
    color: '#FFB74D',
    description: 'The body\'s primary outer barrier consisting of skin, subcutaneous fascia, pilosebaceous units, sudoriferous glands, and nails.',
    substructures: [
      'Epidermis (Stratum Corneum, Lucidum, Granulosum, Spinosum, Basale)',
      'Dermis (Papillary & Reticular Dermal Layers)', 'Hypodermis (Subcutaneous Adipose Tissue)',
      'Hair Follicles & Arrector Pili Muscles', 'Sebaceous Glands', 'Eccrine & Apocrine Sweat Glands',
      'Cutaneous Thermoreceptors & Mechanoreceptors (Meissner, Pacinian)', 'Unguis (Nail Plate & Matrix)'
    ]
  },
  {
    id: 'histology',
    name: 'Histology & Microscopic Anatomy',
    latin: 'Histologia & Structura microscopica',
    icon: '🔬',
    color: '#26C6DA',
    description: 'Educational high-magnification cellular and tissue ultrastructure, from renal nephrons and alveoli to multipolar neurons and myofibrils.',
    substructures: [
      'Renal Nephron & Bowman Capsule', 'Renal Glomerulus & Podocyte Filtration Slits',
      'Pulmonary Alveolar Type I & Type II Pneumocytes', 'Multipolar Cortical Motor Neuron & Synaptic Terminal',
      'Cardiac Myocyte & Intercalated Discs', 'Skeletal Muscle Sarcomere (Actin & Myosin Cross-Bridges)',
      'Intestinal Microvilli & Enterocytes', 'Osteon (Haversian Canal & Concentric Lamellae)'
    ]
  }
];

/**
 * Standard Educational Anatomical Color Convention Registry.
 */
export const ANATOMICAL_PALETTE = {
  artery: [1.0, 0.09, 0.27],        // #FF1744 - Oxygenated systemic arterial blood
  vein: [0.16, 0.47, 1.0],          // #2979FF - Deoxygenated systemic venous return
  nerve: [1.0, 0.92, 0.0],          // #FFEA00 - Peripheral nerves & spinal roots
  bone: [0.96, 0.96, 0.94],         // #F5F5F0 - Cortical osteology / ivory
  cartilage: [0.70, 0.90, 0.98],    // #B3E5FC - Hyaline / articular cartilage
  muscle: [0.83, 0.0, 0.0],         // #D50000 - Skeletal striated muscle tissue
  tendon: [0.90, 0.88, 0.82],       // #E6E0D2 - Dense regular connective collagen
  lymph: [0.0, 0.90, 0.46],         // #00E676 - Lymphatic channels & nodes
  fat: [1.0, 0.95, 0.60],           // #FFF59D - Adipose tissue
  organParenchyma: [0.94, 0.45, 0.35], // #EF735A - Visceral soft organ parenchyma
  cortex: [1.0, 0.57, 0.0],         // #FF9100 - Renal/adrenal cortex
  medulla: [0.85, 0.22, 0.15],      // #D83826 - Renal pyramids / medulla
  neuron: [0.88, 0.25, 0.98],       // #E040FB - Neural soma & axon dendrites
  bronchus: [0.25, 0.77, 1.0]       // #40C4FF - Respiratory conducting airways
};

/**
 * Comprehensive anatomical structure metadata records covering major organs,
 * osteological regions, and educational microscopic structures.
 */
export const ANATOMICAL_RECORDS = {
  'heart': {
    name: 'Human Heart',
    latin: 'Cor humanum',
    system: 'cardiovascular',
    description: 'Four-chambered fibromuscular pump that maintains systemic and pulmonary blood circulation.',
    verifiedFacts: {
      mass: '250 - 350 grams (adult)',
      cardiacOutput: 'Approximately 5.0 L/min at rest',
      chambers: 'Right Atrium, Right Ventricle, Left Atrium, Left Ventricle',
      valves: 'Tricuspid, Pulmonary Semilunar, Mitral (Bicuspid), Aortic Semilunar',
      innervation: 'Vagus nerve (parasympathetic) and sympathetic cardiac nerves'
    },
    educationalSummary: 'The heart performs a continuous coordinated sequence of muscular contractions (systole) and relaxations (diastole), regulated by an intrinsic electrical conduction system starting at the Sinoatrial (SA) node.',
    reference: 'https://www.ncbi.nlm.nih.gov/books/NBK538424/'
  },
  'brain': {
    name: 'Human Brain',
    latin: 'Encephalon',
    system: 'nervous',
    description: 'The supreme command organ of the human central nervous system, controlling cognitive processing, sensory integration, and motor orchestration.',
    verifiedFacts: {
      mass: 'Approximately 1,300 - 1,400 grams',
      neuronCount: '~86 billion neurons and ~85 billion non-neuronal glial cells',
      perfusion: 'Receives 15-20% of resting cardiac output (750 mL/min)',
      lobes: 'Frontal (executive/motor), Parietal (somatosensory), Temporal (auditory/memory), Occipital (visual)'
    },
    educationalSummary: 'The cerebral cortex possesses deep convolutions (gyri and sulci) that triple its total surface area, permitting complex executive planning, language cognition, and sensory perception.',
    reference: 'https://www.ncbi.nlm.nih.gov/books/NBK234149/'
  },
  'kidney': {
    name: 'Kidney',
    latin: 'Ren',
    system: 'urinary',
    description: 'Paired retroperitoneal organs that filter metabolic wastes from blood, regulate electrolyte balance, control systemic blood pressure via renin, and stimulate erythropoiesis via erythropoietin.',
    verifiedFacts: {
      dimensions: 'Approximately 11 cm long, 6 cm wide, 3 cm thick',
      bloodFlow: 'Roughly 1.1 L/min (~20-25% of total cardiac output)',
      nephronCount: 'Roughly 1,000,000 to 1,200,000 nephrons per kidney',
      filtrationRate: 'Normal Glomerular Filtration Rate (GFR) is ~125 mL/min (180 L/day)'
    },
    educationalSummary: 'Blood enters via the renal artery, undergoes high-pressure ultrafiltration across fenestrated capillaries in the glomerulus into Bowman capsule, traverses the proximal tubule, Loop of Henle, distal tubule, and collecting ducts, before draining into the renal pelvis as urine.',
    reference: 'https://www.niddk.nih.gov/health-information/kidney-disease/how-kidneys-work'
  },
  'lungs': {
    name: 'Lungs',
    latin: 'Pulmones',
    system: 'respiratory',
    description: 'Paired thoracic organs responsible for external respiration, allowing oxygen diffusion into deoxygenated venous blood and carbon dioxide clearance.',
    verifiedFacts: {
      lobes: 'Right lung: 3 lobes (Superior, Middle, Inferior); Left lung: 2 lobes (Superior, Inferior)',
      alveoliCount: '300 to 500 million functional alveoli',
      surfaceArea: 'Approximately 70 to 100 square metres of gas-exchange surface',
      vitalCapacity: 'Roughly 3.5 to 5.0 litres in healthy adults'
    },
    educationalSummary: 'Contraction of the thoracoabdominal diaphragm flattens the muscle and expands the thoracic cavity, generating negative intrapleural pressure that draws atmospheric air through the bronchial tree down to the alveolar capillary membranes.',
    reference: 'https://www.ncbi.nlm.nih.gov/books/NBK538260/'
  },
  'nephron': {
    name: 'Renal Nephron',
    latin: 'Nephronum',
    system: 'histology',
    description: 'The fundamental functional microscopic unit of the kidney responsible for urine formation, selective reabsorption, and tubular secretion.',
    verifiedFacts: {
      components: 'Renal corpuscle (Glomerulus + Bowman capsule), Proximal Convoluted Tubule, Loop of Henle, Distal Convoluted Tubule, Collecting Duct',
      filtrationBarrier: 'Fenestrated capillary endothelium, glomerular basement membrane (GBM), and podocyte foot process slit diaphragms',
      reabsorption: 'Over 99% of filtered water and sodium chloride is reabsorbed back into peritubular capillaries'
    },
    educationalSummary: 'The countercurrent multiplier system in the Loop of Henle establishes an osmolar gradient in the renal medulla that allows antidiuretic hormone (ADH) to concentrate urine within the collecting ducts.',
    reference: 'https://www.ncbi.nlm.nih.gov/books/NBK545190/'
  }
};
