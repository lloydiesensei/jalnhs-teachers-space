// Playful & Colorful Themes (Canva / Kahoot inspired)
window.SECTION_THEMES = [
  {
    id: 'purple',
    name: 'Kahoot Purple',
    gradient: 'linear-gradient(135deg, #6C3CE9 0%, #9B51E0 100%)',
    accent: '#6C3CE9',
    light: '#F3EEFF',
    border: '#D6C4FF',
    icon: '🚀'
  },
  {
    id: 'teal',
    name: 'Canva Teal',
    gradient: 'linear-gradient(135deg, #00C4CC 0%, #0099B8 100%)',
    accent: '#00A3B4',
    light: '#E6FAFC',
    border: '#AEEFF5',
    icon: '🎨'
  },
  {
    id: 'coral',
    name: 'Coral Fiesta',
    gradient: 'linear-gradient(135deg, #FF5A5F 0%, #FF8A65 100%)',
    accent: '#E0484D',
    light: '#FFF0F0',
    border: '#FFC5C7',
    icon: '🔥'
  },
  {
    id: 'emerald',
    name: 'Emerald Pop',
    gradient: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    accent: '#059669',
    light: '#E8FBF3',
    border: '#A7F3D0',
    icon: '🌱'
  },
  {
    id: 'sunshine',
    name: 'Sunshine Gold',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #F97316 100%)',
    accent: '#D97706',
    light: '#FFFBEB',
    border: '#FDE68A',
    icon: '⭐'
  },
  {
    id: 'royalblue',
    name: 'Ocean Blue',
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)',
    accent: '#2563EB',
    light: '#EFF6FF',
    border: '#BFDBFE',
    icon: '🌊'
  }
];

window.LEARNER_AVATARS = [
  '🦊', '🐼', '🦁', '🐨', '🐯', '🐸', '🦄', '🐙',
  '🦋', '🐬', '🦉', '🐢', '🐝', '🦖', '🐧', '🐰',
  '🌟', '🎨', '🚀', '⚡', '🎵', '🏆', '🏀', '📚'
];

// Official DepEd Key Stages 1 to 4 (Elementary Kinder-G6, JHS G7-G10, SHS G11-G12)
window.KEY_STAGES = {
  all: {
    id: 'all',
    label: '🌈 All Key Stages (K–12)',
    shortLabel: 'All K–12',
    badge: 'K–12',
    desc: 'Showing all Elementary, Junior High, and Senior High workspaces',
    grades: [
      'Kinder', 'Grade 1', 'Grade 2', 'Grade 3',
      'Grade 4', 'Grade 5', 'Grade 6',
      'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10',
      'Grade 11', 'Grade 12'
    ]
  },
  ks1: {
    id: 'ks1',
    label: '🌱 Key Stage 1 (Kinder – Grade 3)',
    shortLabel: 'Key Stage 1 (K–G3)',
    badge: 'KS1 • K–G3',
    desc: 'Elementary Lower Primary (Kinder to Grade 3) • Uses DepEd SF1 & SF2',
    grades: ['Kinder', 'Grade 1', 'Grade 2', 'Grade 3']
  },
  ks2: {
    id: 'ks2',
    label: '🌿 Key Stage 2 (Grades 4 – 6)',
    shortLabel: 'Key Stage 2 (G4–G6)',
    badge: 'KS2 • G4–G6',
    desc: 'Elementary Upper Primary (Grades 4 to 6) • Uses DepEd SF1 & SF2',
    grades: ['Grade 4', 'Grade 5', 'Grade 6']
  },
  ks3: {
    id: 'ks3',
    label: '🌳 Key Stage 3 (JHS Grades 7 – 10)',
    shortLabel: 'Key Stage 3 (JHS G7–G10)',
    badge: 'KS3 • JHS',
    desc: 'Junior High School (Grades 7 to 10) • Uses DepEd SF1 & SF2',
    grades: ['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10']
  },
  ks4: {
    id: 'ks4',
    label: '🎓 Key Stage 4 (SHS Grades 11 – 12)',
    shortLabel: 'Key Stage 4 (SHS G11–G12)',
    badge: 'KS4 • SHS',
    desc: 'Senior High School (Grades 11 to 12) • Uses Official SF1-SHS (with Semester, Track & Strand) & SF2',
    grades: ['Grade 11', 'Grade 12']
  }
};

window.getKeyStageFromGrade = function (gradeLevel) {
  const g = String(gradeLevel || '').trim();
  if (['Kinder', 'Grade 1', 'Grade 2', 'Grade 3'].includes(g)) return 'ks1';
  if (['Grade 4', 'Grade 5', 'Grade 6'].includes(g)) return 'ks2';
  if (['Grade 7', 'Grade 8', 'Grade 9', 'Grade 10'].includes(g)) return 'ks3';
  if (['Grade 11', 'Grade 12'].includes(g)) return 'ks4';
  return 'ks3';
};

window.getSectionKeyStage = function (sec) {
  if (!sec) return 'ks3';
  if (sec.keyStage && window.KEY_STAGES[sec.keyStage] && sec.keyStage !== 'all') {
    return sec.keyStage;
  }
  return window.getKeyStageFromGrade(sec.gradeLevel);
};

// Official DepEd K-12 Transmutation Table (DepEd Order No. 8, s. 2015)
window.transmuteDepEdGrade = function (initialGrade) {
  if (initialGrade === null || initialGrade === undefined || isNaN(initialGrade)) return null;
  const g = Number(initialGrade);
  if (g >= 100) return 100;
  if (g >= 98.40) return 99;
  if (g >= 96.80) return 98;
  if (g >= 95.20) return 97;
  if (g >= 93.60) return 96;
  if (g >= 92.00) return 95;
  if (g >= 90.40) return 94;
  if (g >= 88.80) return 93;
  if (g >= 87.20) return 92;
  if (g >= 85.60) return 91;
  if (g >= 84.00) return 90;
  if (g >= 82.40) return 89;
  if (g >= 80.80) return 88;
  if (g >= 79.20) return 87;
  if (g >= 77.60) return 86;
  if (g >= 76.00) return 85;
  if (g >= 74.40) return 84;
  if (g >= 72.80) return 83;
  if (g >= 71.20) return 82;
  if (g >= 69.60) return 81;
  if (g >= 68.00) return 80;
  if (g >= 66.40) return 79;
  if (g >= 64.80) return 78;
  if (g >= 63.20) return 77;
  if (g >= 61.60) return 76;
  if (g >= 60.00) return 75;
  if (g >= 56.00) return 74;
  if (g >= 52.00) return 73;
  if (g >= 48.00) return 72;
  if (g >= 44.00) return 71;
  if (g >= 40.00) return 70;
  if (g >= 36.00) return 69;
  if (g >= 32.00) return 68;
  if (g >= 28.00) return 67;
  if (g >= 24.00) return 66;
  if (g >= 20.00) return 65;
  if (g >= 16.00) return 64;
  if (g >= 12.00) return 63;
  if (g >= 8.00) return 62;
  if (g >= 4.00) return 61;
  return 60;
};

// Official Strengthened SHS / Trimester E-Class Record Transmutation Table (70 = 75, Helper CQ1:CR41)
window.transmuteSshsTrimesterGrade = function (initialGrade) {
  if (initialGrade === null || initialGrade === undefined || isNaN(initialGrade)) return null;
  const g = Number(initialGrade);
  const table = [
    [99.5, 100], [97.5, 99], [96, 98], [95, 97], [94, 96], [93, 95],
    [92, 94], [91, 93], [90, 92], [89, 91], [88, 90], [87, 89],
    [86, 88], [85, 87], [84, 86], [83, 85], [82, 84], [81, 83],
    [80, 82], [79, 81], [78, 80], [77, 79], [76, 78], [75, 77],
    [73, 76], [70, 75], [68, 74], [66, 73], [64, 72], [62, 71],
    [60, 70], [58, 69], [56, 68], [54, 67], [52, 66], [50, 65],
    [48, 64], [46, 63], [43, 62], [40, 61], [0, 60]
  ];
  for (const [minVal, trans] of table) {
    if (g >= minVal) return trans;
  }
  return 60;
};

// Official Strengthened SHS / Trimester Letter Grade & Descriptive Rating (TERM AB & AVE AC)
window.getEcrLetterAndDescriptor = function (grade) {
  if (grade === null || grade === undefined || isNaN(grade)) {
    return { letter: '', descriptor: '' };
  }
  const g = Number(grade);
  if (g >= 90) return { letter: 'A', descriptor: 'Advancing' };
  if (g >= 80) return { letter: 'B', descriptor: 'Benchmarking' };
  if (g >= 75) return { letter: 'C', descriptor: 'Connecting' };
  if (g >= 65) return { letter: 'D', descriptor: 'Developing' };
  return { letter: 'E', descriptor: 'Emerging' };
};

// Official Trimester E-Class Record Subject Types & Component Weights (Helper CH2:CN6)
window.ECR_SUBJECT_TYPES = [
  {
    id: 'Core Subject (All Tracks)',
    label: 'Core Subject (All Tracks) — 20% WW / 50% PT / 30% ST+TE',
    weights: { ww: 20, pt: 50, st: 15, te: 15 }
  },
  {
    id: 'Academic Elective (All Other Electives)',
    label: 'Academic Elective (All Other Electives) — 20% WW / 50% PT / 30% ST+TE',
    weights: { ww: 20, pt: 50, st: 15, te: 15 }
  },
  {
    id: 'Academic Elective (Field Experience / Exposure, and Sports and Arts)',
    label: 'Academic Elective (Field Exp / Sports & Arts) — 15% WW / 70% PT / 15% ST+TE',
    weights: { ww: 15, pt: 70, st: 10, te: 5 }
  },
  {
    id: 'TechPro Elective (All Other Electives)',
    label: 'TechPro Elective (All Other Electives) — 15% WW / 65% PT / 20% ST+TE',
    weights: { ww: 15, pt: 65, st: 10, te: 10 }
  },
  {
    id: 'TechPro Elective (Work Immersion)',
    label: 'TechPro Elective (Work Immersion) — 20% WW / 80% PT / 0% ST+TE',
    weights: { ww: 20, pt: 80, st: 0, te: 0 }
  }
];

// Create a pre-populated Section & Classroom from the user's uploaded SHS E-CLASS RECORD OFFICIAL.xlsx
window.createUploadedSheldonShsData = function () {
  const maleNames = [
    ['Alatraca', 'James Sathur', 'A', 19, 11],
    ['Bernales', 'Hari Ard', 'B', 24, 11],
    ['Estubo', 'Angelo', 'B', 20, 13],
    ['Griar', 'John Kert', 'B', 22, 24],
    ['Iligan', 'Mark Dave', 'C', 21, 9],
    ['Jariol', 'Ezekiel', 'A', 25, 21],
    ['Libot', 'Erjay', 'G', 20, 12],
    ['Maslog', 'Jhonsord', 'A', 21, 11],
    ['Mongcal', 'Sam', 'M', 20, 8],
    ['Sabangan', 'Marvin', 'L', 15, 9],
    ['Torres', 'Roniel John', '', 20, 8],
    ['Balacuit', 'Jaymark', '', 20, 18],
    ['Allierta', 'Learner', '', null, null]
  ];
  const femaleNames = [
    ['Basco', 'Precious Mae', 'O', 23, 16],
    ['Bulala', 'Nicole', 'R', 21, 16],
    ['Costillas', 'Faith Allyson', 'A', 25, 28],
    ['Genite', 'Imariane Kate', 'M', 24, 28],
    ['Jamilo', 'Janissafe', 'E', 21, 16],
    ['Malazaga', 'Charlene', 'R', 17, 17],
    ['Ochavillo', 'Ivah May', 'R', 20, 21]
  ];

  const avatars = window.LEARNER_AVATARS || ['🦁', '🚀', '🌟', '🐼', '🦊', '🦋'];
  const learners = [];
  const t1Scores = {};

  maleNames.forEach(([last, first, mi, sa1, sa2], idx) => {
    const id = `lrn-sheldon-m${idx + 1}`;
    learners.push({
      id,
      lrn: `136458304${String(101 + idx)}`,
      lastName: last,
      firstName: first,
      middleName: mi,
      middleInitial: mi,
      nameExt: '',
      gender: 'Male',
      birthDate: '05/14/2009',
      age: 17,
      religion: 'Roman Catholic',
      addressStreet: 'Poblacion',
      addressBrgy: 'Jaliobong',
      addressCity: 'Kitcharao',
      addressProvince: 'Agusan del Norte',
      fatherName: '',
      motherName: '',
      guardianName: '',
      guardianRelation: 'Parent',
      contactNumber: '',
      learningModality: 'Face to Face',
      sf1Remarks: '',
      avatar: avatars[idx % avatars.length],
      status: 'Active'
    });
    t1Scores[id] = {};
    if (sa1 !== null) t1Scores[id].st1 = sa1;
    if (sa2 !== null) t1Scores[id].st2 = sa2;
  });

  femaleNames.forEach(([last, first, mi, sa1, sa2], idx) => {
    const id = `lrn-sheldon-f${idx + 1}`;
    learners.push({
      id,
      lrn: `136458304${String(201 + idx)}`,
      lastName: last,
      firstName: first,
      middleName: mi,
      middleInitial: mi,
      nameExt: '',
      gender: 'Female',
      birthDate: '08/20/2009',
      age: 17,
      religion: 'Roman Catholic',
      addressStreet: 'Poblacion',
      addressBrgy: 'Jaliobong',
      addressCity: 'Kitcharao',
      addressProvince: 'Agusan del Norte',
      fatherName: '',
      motherName: '',
      guardianName: '',
      guardianRelation: 'Parent',
      contactNumber: '',
      learningModality: 'Face to Face',
      sf1Remarks: '',
      avatar: avatars[(idx + 6) % avatars.length],
      status: 'Active'
    });
    t1Scores[id] = {};
    if (sa1 !== null) t1Scores[id].st1 = sa1;
    if (sa2 !== null) t1Scores[id].st2 = sa2;
  });

  const makeEcrTerm = (isTerm1 = false) => ({
    ww: {
      items: [
        { id: 'ww1', label: 'WW 1', hps: 20 },
        { id: 'ww2', label: 'WW 2', hps: 20 },
        { id: 'ww3', label: 'WW 3', hps: 20 },
        { id: 'ww4', label: 'WW 4', hps: 20 },
        { id: 'ww5', label: 'WW 5', hps: 20 }
      ]
    },
    pt: {
      items: [
        { id: 'pt1', label: 'PT 1', hps: 30 },
        { id: 'pt2', label: 'PT 2', hps: 30 },
        { id: 'pt3', label: 'PT 3', hps: 30 }
      ]
    },
    st: {
      items: [
        { id: 'st1', label: 'SA 1', hps: 30, hasExplicitHps: isTerm1 },
        { id: 'st2', label: 'SA 2', hps: 30, hasExplicitHps: isTerm1 }
      ]
    },
    te: {
      items: [
        { id: 'te1', label: 'TE', hps: 50 }
      ]
    },
    scores: isTerm1 ? t1Scores : {}
  });

  const section = {
    id: 'sec-sheldon-11',
    name: 'Grade 11 - SHELDON',
    keyStage: 'ks4',
    gradeLevel: 'Grade 11',
    schoolYear: '2026-2027',
    semester: 'First Semester',
    trackStrand: 'Academic Track',
    tvlCourse: '',
    room: 'SHS Room 11',
    adviserNote: 'Imported from Official SHS Trimester E-Class Record • Jaliobong NHS',
    themeId: 'purple',
    createdAt: '2026-11-09T10:30:00.000Z',
    learners
  };

  const classroom = {
    id: 'cls-genmath-sheldon-11',
    subjectName: 'GENERAL MATHEMATICS',
    ecrSubjectType: 'Core Subject (All Tracks)',
    sectionId: section.id,
    schedule: 'Trimester 1–3 • Core Subject (All Tracks)',
    themeId: 'teal',
    useTransmutation: true,
    transmutationMode: 'sshs_trimester',
    combineStTe: true,
    weights: { ww: 20, pt: 50, st: 15, te: 15 },
    terms: {
      1: makeEcrTerm(true),
      2: makeEcrTerm(false),
      3: makeEcrTerm(false)
    },
    createdAt: '2026-11-09T10:30:00.000Z'
  };

  return { section, classroom };
};

// Create a blank Term Record structure
window.createDefaultTermRecord = function (populateHps = true) {
  return {
    ww: {
      items: [
        { id: 'ww1', label: 'WW 1', hps: populateHps ? 20 : 20 },
        { id: 'ww2', label: 'WW 2', hps: populateHps ? 25 : 20 },
        { id: 'ww3', label: 'WW 3', hps: populateHps ? 30 : 20 }
      ]
    },
    pt: {
      items: [
        { id: 'pt1', label: 'PT 1', hps: populateHps ? 30 : 25 },
        { id: 'pt2', label: 'PT 2', hps: populateHps ? 40 : 25 },
        { id: 'pt3', label: 'PT 3', hps: populateHps ? 30 : 25 }
      ]
    },
    st: {
      items: [
        { id: 'st1', label: 'ST 1', hps: populateHps ? 25 : 25 },
        { id: 'st2', label: 'ST 2', hps: populateHps ? 25 : 25 }
      ]
    },
    te: {
      items: [
        { id: 'te1', label: 'Term Exam', hps: populateHps ? 50 : 50 }
      ]
    },
    scores: {}
  };
};

// Helper to create a pre-populated sample Classroom linked to a Section
window.createSampleClassroom = function (section, customOpts = {}) {
  const secId = section ? section.id : 'sec-rizal-7';
  const learners = section && section.learners ? section.learners : [];

  const term1 = window.createDefaultTermRecord(true);
  const term2 = window.createDefaultTermRecord(true);
  const term3 = window.createDefaultTermRecord(true);

  const perfProfiles = [0.96, 0.88, 0.79, 0.92, 0.56, 0.95, 0.85, 0.91, 0.76, 0.98];

  learners.forEach((l, idx) => {
    const baseRate = perfProfiles[idx % perfProfiles.length];
    [term1, term2, term3].forEach((termRec, tIdx) => {
      const termBoost = (tIdx - 1) * 0.02;
      const rate = Math.min(1, Math.max(0.45, baseRate + termBoost));
      termRec.scores[l.id] = {};
      ['ww', 'pt', 'st', 'te'].forEach((compKey, cIdx) => {
        termRec[compKey].items.forEach((item, iIdx) => {
          const variance = ((idx + iIdx + cIdx + tIdx) % 3 - 1) * 0.03;
          const raw = Math.round(item.hps * Math.min(1, Math.max(0.4, rate + variance)));
          termRec.scores[l.id][item.id] = raw;
        });
      });
    });
  });

  return {
    id: customOpts.id || 'cls-math-7',
    subjectName: customOpts.subjectName || 'Mathematics 7',
    termScope: customOpts.termScope || 'all',
    sectionId: secId,
    schedule: customOpts.schedule || 'Mon–Fri • 8:00 AM – 9:00 AM',
    themeId: customOpts.themeId || 'teal',
    useTransmutation: true,
    weights: customOpts.weights || {
      ww: 25,
      pt: 40,
      st: 20,
      te: 15
    },
    terms: {
      1: term1,
      2: term2,
      3: term3
    },
    createdAt: '2026-11-08T08:30:00.000Z'
  };
};

// Helper to create a sample SHS Section (Key Stage 4) so SHS teachers can immediately test SF1-SHS
window.createSampleShsSection = function () {
  return {
    id: 'sec-stem-11',
    name: 'Grade 11 - STEM Einstein',
    keyStage: 'ks4',
    gradeLevel: 'Grade 11',
    schoolYear: '2026-2027',
    semester: 'First Semester',
    trackStrand: 'Academic Track - STEM',
    tvlCourse: '',
    room: 'SHS Bldg Rm 302',
    adviserNote: 'SHS Advisory • Academic Track - STEM',
    themeId: 'royalblue',
    createdAt: '2026-11-08T09:00:00.000Z',
    learners: [
      {
        id: 'lrn-shs-m1',
        lrn: '136458100101',
        lastName: 'Alvarez',
        firstName: 'Kurt Daniel',
        middleName: 'Ramos',
        middleInitial: 'R',
        gender: 'Male',
        birthDate: '03/14/2009',
        age: 17,
        religion: 'Roman Catholic',
        addressStreet: 'Blk 4 Lot 12 Sampaguita St.',
        addressBrgy: 'Commonwealth',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Alvarez, Danielito Perez',
        motherName: 'Ramos, Lorna Mae',
        guardianName: '',
        guardianRelation: 'Parent',
        contactNumber: '0917-555-0101',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🚀',
        status: 'Active'
      },
      {
        id: 'lrn-shs-m2',
        lrn: '136458100102',
        lastName: 'Dizon',
        firstName: 'Mark Andrei',
        middleName: 'Soriano',
        middleInitial: 'S',
        gender: 'Male',
        birthDate: '08/22/2009',
        age: 17,
        religion: 'Roman Catholic',
        addressStreet: '45 JP Rizal Ave.',
        addressBrgy: 'Batasan Hills',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Dizon, Marco Antonio',
        motherName: 'Soriano, Evelyn Cruz',
        guardianName: '',
        guardianRelation: 'Parent',
        contactNumber: '0918-555-0102',
        learningModality: 'Face to Face',
        sf1Remarks: 'CCT',
        avatar: '🦁',
        status: 'Active'
      },
      {
        id: 'lrn-shs-m3',
        lrn: '136458100103',
        lastName: 'Fernandez',
        firstName: 'Joaquin',
        middleName: 'Lim',
        middleInitial: 'L',
        gender: 'Male',
        birthDate: '11/05/2009',
        age: 16,
        religion: 'Christian',
        addressStreet: '18 Mabini St.',
        addressBrgy: 'Holy Spirit',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Fernandez, Noel',
        motherName: 'Lim, Catherine',
        guardianName: '',
        guardianRelation: 'Parent',
        contactNumber: '0919-555-0103',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '⚡',
        status: 'Active'
      },
      {
        id: 'lrn-shs-f1',
        lrn: '136458100104',
        lastName: 'Evangelista',
        firstName: 'Bea Therese',
        middleName: 'Navarro',
        middleInitial: 'N',
        gender: 'Female',
        birthDate: '01/19/2009',
        age: 17,
        religion: 'Roman Catholic',
        addressStreet: '92 Dahlia Ave.',
        addressBrgy: 'Fairview',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Evangelista, Carlo',
        motherName: 'Navarro, Teresa',
        guardianName: '',
        guardianRelation: 'Parent',
        contactNumber: '0920-555-0104',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🌟',
        status: 'Active'
      },
      {
        id: 'lrn-shs-f2',
        lrn: '136458100105',
        lastName: 'Macapagal',
        firstName: 'Katrina Mae',
        middleName: 'Ocampo',
        middleInitial: 'O',
        gender: 'Female',
        birthDate: '05/30/2009',
        age: 17,
        religion: 'Iglesia ni Cristo',
        addressStreet: '11 Kalayaan Rd.',
        addressBrgy: 'Bagong Silangan',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Macapagal, Ruben',
        motherName: 'Ocampo, Maricel',
        guardianName: '',
        guardianRelation: 'Parent',
        contactNumber: '0921-555-0105',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦋',
        status: 'Active'
      },
      {
        id: 'lrn-shs-f3',
        lrn: '136458100106',
        lastName: 'Vergara',
        firstName: 'Patricia Anne',
        middleName: 'Bautista',
        middleInitial: 'B',
        gender: 'Female',
        birthDate: '09/12/2009',
        age: 17,
        religion: 'Roman Catholic',
        addressStreet: '77 Katipunan Ext.',
        addressBrgy: 'Loyola Heights',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Vergara, Allan',
        motherName: 'Bautista, Rowena',
        guardianName: '',
        guardianRelation: 'Parent',
        contactNumber: '0922-555-0106',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦄',
        status: 'Active'
      }
    ]
  };
};

window.createDefaultTeacherData = function () {
  const defaultSection = {
    id: 'sec-rizal-7',
    name: 'Grade 7 - Rizal',
    keyStage: 'ks3',
    gradeLevel: 'Grade 7',
    schoolYear: '2026-2027',
    semester: 'First Semester',
    trackStrand: 'MATATAG / K to 12 Basic Education',
    tvlCourse: '',
    room: 'Room 204',
    adviserNote: 'Advisory Class • Morning Shift (7:30 AM - 12:00 PM)',
    themeId: 'purple',
    createdAt: '2026-11-08T08:00:00.000Z',
    learners: [
      // 5 MALE LEARNERS
      {
        id: 'lrn-m-1',
        lrn: '136458120001',
        lastName: 'Bautista',
        firstName: 'Mateo',
        middleName: 'Castro',
        middleInitial: 'C',
        gender: 'Male',
        birthDate: '04/12/2013',
        age: 13,
        religion: 'Roman Catholic',
        addressStreet: '12 Mabini St.',
        addressBrgy: 'San Isidro',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Bautista, Ricardo',
        motherName: 'Castro, Elena',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4501',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦁',
        status: 'Active'
      },
      {
        id: 'lrn-m-2',
        lrn: '136458120002',
        lastName: 'Dela Cruz',
        firstName: 'Juan Miguel',
        middleName: 'Reyes',
        middleInitial: 'R',
        gender: 'Male',
        birthDate: '07/24/2013',
        age: 13,
        religion: 'Roman Catholic',
        addressStreet: '48 Rizal Ave.',
        addressBrgy: 'Poblacion',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Dela Cruz, Roberto',
        motherName: 'Reyes, Juana',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4502',
        learningModality: 'Face to Face',
        sf1Remarks: 'CCT',
        avatar: '🚀',
        status: 'Active'
      },
      {
        id: 'lrn-m-3',
        lrn: '136458120003',
        lastName: 'Gonzales',
        firstName: 'Lucas',
        middleName: 'Mendoza',
        middleInitial: 'M',
        gender: 'Male',
        birthDate: '01/19/2013',
        age: 13,
        religion: 'Roman Catholic',
        addressStreet: 'Blk 2 Lot 8 Malaya St.',
        addressBrgy: 'San Jose',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Gonzales, Ernesto',
        motherName: 'Mendoza, Luisa',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4503',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🐯',
        status: 'Active'
      },
      {
        id: 'lrn-m-4',
        lrn: '136458120004',
        lastName: 'Mendoza',
        firstName: 'Gabriel',
        middleName: 'Santos',
        middleInitial: 'S',
        gender: 'Male',
        birthDate: '09/05/2013',
        age: 13,
        religion: 'Iglesia ni Cristo',
        addressStreet: '33 Bonifacio St.',
        addressBrgy: 'Bagong Pag-asa',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Mendoza, Danilo',
        motherName: 'Santos, Rosalinda',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4504',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦖',
        status: 'Active'
      },
      {
        id: 'lrn-m-5',
        lrn: '136458120005',
        lastName: 'Villanueva',
        firstName: 'Ethan',
        middleName: 'Pascual',
        middleInitial: 'P',
        gender: 'Male',
        birthDate: '11/18/2013',
        age: 12,
        religion: 'Roman Catholic',
        addressStreet: '90 Del Pilar St.',
        addressBrgy: 'Santa Cruz',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Villanueva, Arnel',
        motherName: 'Pascual, Jocelyn',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4505',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦊',
        status: 'Active'
      },
      // 5 FEMALE LEARNERS
      {
        id: 'lrn-f-1',
        lrn: '136458120006',
        lastName: 'Aquino',
        firstName: 'Sofia Isabel',
        middleName: 'Diaz',
        middleInitial: 'D',
        gender: 'Female',
        birthDate: '02/14/2013',
        age: 13,
        religion: 'Roman Catholic',
        addressStreet: '15 Sampaguita Rd.',
        addressBrgy: 'San Isidro',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Aquino, Benigno',
        motherName: 'Diaz, Marites',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4506',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦄',
        status: 'Active'
      },
      {
        id: 'lrn-f-2',
        lrn: '136458120007',
        lastName: 'Castro',
        firstName: 'Althea Mae',
        middleName: 'Lopez',
        middleInitial: 'L',
        gender: 'Female',
        birthDate: '06/08/2013',
        age: 13,
        religion: 'Roman Catholic',
        addressStreet: '21 Narra St.',
        addressBrgy: 'Poblacion',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Castro, Ferdinand',
        motherName: 'Lopez, Gloria',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4507',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🦋',
        status: 'Active'
      },
      {
        id: 'lrn-f-3',
        lrn: '136458120008',
        lastName: 'Pascual',
        firstName: 'Chloe',
        middleName: 'Bautista',
        middleInitial: 'B',
        gender: 'Female',
        birthDate: '08/29/2013',
        age: 13,
        religion: 'Christian',
        addressStreet: '74 Molave St.',
        addressBrgy: 'San Jose',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Pascual,Gerardo',
        motherName: 'Bautista, Celia',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4508',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🐼',
        status: 'Active'
      },
      {
        id: 'lrn-f-4',
        lrn: '136458120009',
        lastName: 'Reyes',
        firstName: 'Hannah Grace',
        middleName: 'Torres',
        middleInitial: 'T',
        gender: 'Female',
        birthDate: '10/11/2013',
        age: 13,
        religion: 'Roman Catholic',
        addressStreet: '62 Acacia Lane',
        addressBrgy: 'Bagong Pag-asa',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Reyes, Edgardo',
        motherName: 'Torres, Norma',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4509',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🐨',
        status: 'Active'
      },
      {
        id: 'lrn-f-5',
        lrn: '136458120010',
        lastName: 'Santos',
        firstName: 'Samantha',
        middleName: 'Gomez',
        middleInitial: 'G',
        gender: 'Female',
        birthDate: '12/03/2013',
        age: 12,
        religion: 'Roman Catholic',
        addressStreet: '5 Ilang-Ilang St.',
        addressBrgy: 'Santa Cruz',
        addressCity: 'Quezon City',
        addressProvince: 'Metro Manila',
        fatherName: 'Santos, Rodrigo',
        motherName: 'Gomez, Nelia',
        guardianRelation: 'Parent',
        contactNumber: '0917-123-4510',
        learningModality: 'Face to Face',
        sf1Remarks: '',
        avatar: '🌟',
        status: 'Active'
      }
    ]
  };

  const shsSection = window.createSampleShsSection();

  return {
    version: 3,
    lastUpdated: new Date().toISOString(),
    teacherProfile: {
      name: 'Teacher Alex',
      schoolName: 'Mabini National High School',
      schoolId: '305412',
      district: 'District I',
      division: 'Schools Division of Quezon City',
      region: 'NCR',
      schoolHead: 'Dr. Roberto M. Santos, Principal IV',
      schoolYear: '2026-2027',
      avatar: '👩‍🏫'
    },
    sections: [defaultSection, shsSection],
    classrooms: [
      window.createSampleClassroom(defaultSection, {
        id: 'cls-math-7',
        subjectName: 'Mathematics 7 (JHS)',
        schedule: 'Mon–Fri • 8:00 AM – 9:00 AM',
        themeId: 'teal'
      }),
      window.createSampleClassroom(shsSection, {
        id: 'cls-genmath-11',
        subjectName: 'General Mathematics 11 (SHS Core)',
        schedule: 'Mon–Fri • 10:00 AM – 11:00 AM',
        themeId: 'royalblue',
        weights: { ww: 25, pt: 50, st: 10, te: 15 }
      })
    ],
    attendance: {},
    seatPlans: {},
    behaviorLogs: []
  };
};

// =========================================================================
// STANDARD SUBJECT SEEDERS FOR CONSOLIDATED SUMMARY OF GRADES
// =========================================================================

// Helper to seed standard SHS Core subjects (Oral Comm, Filipino, Earth & Life, ETech, PE, Personal Dev)
window.seedSampleShsCoreSubjects = function (sec, teacherData) {
  if (!sec || !teacherData) return 0;
  if (!teacherData.classrooms) teacherData.classrooms = [];

  const existingNames = (teacherData.classrooms || [])
    .filter(c => c.sectionId === sec.id)
    .map(c => (c.subjectName || '').trim().toLowerCase());

  const standardSubjects = [
    {
      name: 'Oral Communication in Context',
      themeId: 'purple',
      termScope: '1',
      weights: { ww: 25, pt: 50, st: 10, te: 15 },
      schedule: 'Mon–Thu • 7:30 AM – 8:30 AM'
    },
    {
      name: 'Komunikasyon at Pananaliksik sa Wika at Kulturang Pilipino',
      themeId: 'sunshine',
      termScope: '1',
      weights: { ww: 25, pt: 50, st: 10, te: 15 },
      schedule: 'Mon–Thu • 8:30 AM – 9:30 AM'
    },
    {
      name: 'General Mathematics',
      themeId: 'royalblue',
      termScope: '1',
      weights: { ww: 25, pt: 50, st: 10, te: 15 },
      schedule: 'Mon–Thu • 9:45 AM – 10:45 AM'
    },
    {
      name: 'Earth and Life Science',
      themeId: 'emerald',
      termScope: '2',
      weights: { ww: 25, pt: 45, st: 15, te: 15 },
      schedule: 'Mon–Thu • 1:00 PM – 2:00 PM'
    },
    {
      name: 'Empowerment Technologies (ETech)',
      themeId: 'teal',
      termScope: '2',
      weights: { ww: 20, pt: 60, st: 10, te: 10 },
      schedule: 'Mon–Thu • 2:00 PM – 3:00 PM'
    },
    {
      name: 'Physical Education and Health 1',
      themeId: 'coral',
      termScope: 'all',
      weights: { ww: 20, pt: 60, st: 10, te: 10 },
      schedule: 'Fri • 8:00 AM – 10:00 AM'
    },
    {
      name: 'Personal Development / Pansariling Kaunlaran',
      themeId: 'purple',
      termScope: '3',
      weights: { ww: 25, pt: 50, st: 10, te: 15 },
      schedule: 'Mon–Thu • 3:00 PM – 4:00 PM'
    }
  ];

  let addedCount = 0;
  standardSubjects.forEach((subj, idx) => {
    const isPresent = existingNames.some(
      n => n.includes(subj.name.toLowerCase().slice(0, 8)) || subj.name.toLowerCase().includes(n.slice(0, 8))
    );
    if (!isPresent) {
      const slug = subj.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
      const clsId = `cls-${slug}-${sec.id}-${Date.now() + idx}`;
      const newClassroom = window.createSampleClassroom(sec, {
        id: clsId,
        subjectName: subj.name,
        termScope: subj.termScope,
        themeId: subj.themeId,
        weights: subj.weights,
        schedule: subj.schedule
      });
      teacherData.classrooms.push(newClassroom);
      existingNames.push(subj.name.toLowerCase());
      addedCount++;
    }
  });

  return addedCount;
};

// Helper to seed standard JHS / Elementary Core subjects
window.seedSampleJhsSubjects = function (sec, teacherData) {
  if (!sec || !teacherData) return 0;
  if (!teacherData.classrooms) teacherData.classrooms = [];

  const existingNames = (teacherData.classrooms || [])
    .filter(c => c.sectionId === sec.id)
    .map(c => (c.subjectName || '').trim().toLowerCase());

  const standardSubjects = [
    { name: 'Mathematics', themeId: 'royalblue', weights: { ww: 25, pt: 50, st: 10, te: 15 }, schedule: 'Mon–Fri • 8:00 AM – 9:00 AM' },
    { name: 'Science', themeId: 'emerald', weights: { ww: 25, pt: 45, st: 15, te: 15 }, schedule: 'Mon–Fri • 9:00 AM – 10:00 AM' },
    { name: 'English', themeId: 'purple', weights: { ww: 25, pt: 50, st: 10, te: 15 }, schedule: 'Mon–Fri • 10:15 AM – 11:15 AM' },
    { name: 'Filipino', themeId: 'sunshine', weights: { ww: 25, pt: 50, st: 10, te: 15 }, schedule: 'Mon–Fri • 1:00 PM – 2:00 PM' },
    { name: 'Araling Panlipunan (AP)', themeId: 'coral', weights: { ww: 25, pt: 50, st: 10, te: 15 }, schedule: 'Mon–Fri • 2:00 PM – 3:00 PM' },
    { name: 'Edukasyon sa Pagpapakatao (EsP)', themeId: 'teal', weights: { ww: 20, pt: 60, st: 10, te: 10 }, schedule: 'Mon–Wed • 3:00 PM – 4:00 PM' },
    { name: 'MAPEH (Music, Arts, PE & Health)', themeId: 'coral', weights: { ww: 20, pt: 60, st: 10, te: 10 }, schedule: 'Thu–Fri • 3:00 PM – 4:30 PM' }
  ];

  let addedCount = 0;
  standardSubjects.forEach((subj, idx) => {
    const isPresent = existingNames.some(
      n => n.includes(subj.name.toLowerCase().slice(0, 6)) || subj.name.toLowerCase().includes(n.slice(0, 6))
    );
    if (!isPresent) {
      const slug = subj.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
      const clsId = `cls-${slug}-${sec.id}-${Date.now() + idx}`;
      const newClassroom = window.createSampleClassroom(sec, {
        id: clsId,
        subjectName: subj.name,
        themeId: subj.themeId,
        weights: subj.weights,
        schedule: subj.schedule
      });
      teacherData.classrooms.push(newClassroom);
      existingNames.push(subj.name.toLowerCase());
      addedCount++;
    }
  });

  return addedCount;
};

// Generic subject seeder that auto-detects SHS vs JHS/Elem
window.seedSampleSubjectsForSection = function (sec, teacherData) {
  if (!sec || !teacherData) return 0;
  const ks = window.getSectionKeyStage ? window.getSectionKeyStage(sec) : 'ks3';
  if (ks === 'ks4') {
    return window.seedSampleShsCoreSubjects(sec, teacherData);
  }
  return window.seedSampleJhsSubjects(sec, teacherData);
};
