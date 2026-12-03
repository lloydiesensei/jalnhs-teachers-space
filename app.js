// =========================================================================
// JalNHS Teachers' Space — Sections, Learners, 3-Term Class Record & Yes-Assess
// =========================================================================

const STORAGE_KEY = 'classcraft_ph_teacher_data_v1';

const COMP_META = {
  ww: { key: 'ww', name: 'Written Works', short: 'WW', icon: '📝', thClass: 'cr-th-ww' },
  pt: { key: 'pt', name: 'Performance Tasks', short: 'PT', icon: '🎨', thClass: 'cr-th-pt' },
  st: { key: 'st', name: 'Summative Tests', short: 'ST', icon: '🧪', thClass: 'cr-th-st' },
  te: { key: 'te', name: 'Term Exam', short: 'TE', icon: '🏆', thClass: 'cr-th-te' }
};

const app = {
  data: null,
  currentView: 'dashboard', // 'dashboard' | 'sections' | 'section-detail' | 'classrooms' | 'classroom-detail' | ...
  activeKeyStage: 'all', // 'all' | 'ks1' | 'ks2' | 'ks3' | 'ks4'
  activeSectionId: null,
  activeClassroomId: null,
  activeTerm: 1, // 1 | 2 | 3
  activeCompFilter: 'all', // 'all' | 'ww' | 'pt' | 'st' | 'te'
  summaryFilter: 'all', // 'all' | 'honors' | 'passed' | 'risk'
  consolidatedFilter: 'all', // 'all' | 'honors' | 'promoted' | 'at-risk'
  consolidatedSectionId: null,
  consolidatedTerm: '1', // '1' | '2' | '3' | 'final'
  attendanceDate: new Date().toISOString().slice(0, 10),
  attendanceViewMode: 'daily', // 'daily' | 'monthly'
  attendanceLayoutMode: (typeof window !== 'undefined' && window.innerWidth <= 768) ? 'list' : 'list', // Mobile-first default to List!
  attendanceFilter: 'all', // 'all' | 'absent' | 'late' | 'excused' | 'unmarked'
  attendanceSearchQuery: '',
  seatPlanSubTab: 'desks', // 'desks' | 'picker' | 'teams'
  selectedDeskIndex: null,
  pickerExcludePicked: true,
  pickedLearnerIds: [],
  currentPickedLearner: null,
  isSpinningPicker: false,
  teamCountInput: 3,
  generatedTeams: [],
  behaviorFilterType: 'all', // 'all' | 'positive' | 'warning'
  behaviorSelectedBadge: '🌟 Active Recitation',
  behaviorSelectedType: 'positive',
  rosterViewMode: 'cards', // 'cards' | 'table'
  rosterSearchQuery: '',
  selectedSectionTheme: 'purple',
  selectedClassroomTheme: 'teal',
  selectedLearnerAvatar: '🦁',
  selectedTeacherAvatar: '👩‍🏫',
  pendingSf1ImportData: null,
  selectedAppTheme: 'classic',
  initialThemeBeforeModal: 'classic',
  analyticsChartTab: 'attendance',
  globalSearchQuery: '',
  aquariumSectionId: null,
  aquariumClassroomId: 'all',
  aquariumTerm: 'all',
  aquariumFilter: 'all',
  aquariumAudioEnabled: false,
  aquariumAudioCtx: null,

  // YES-ASSESS & DEPED MPS SCANNER STATE
  scannerExamId: null,
  scannerSubTab: 'scan', // 'scan' | 'mps' | 'key' | 'sheets' | 'roster'
  scannerCameraStream: null,
  scannerVideoEl: null,
  scannerCanvasEl: null,
  scannerLastResult: null,
  scannerSelectedLearnerId: null,
  scannerCameraFacing: 'environment', // 'environment' | 'user'
  scannerIsScanning: false,

  // SIDEBAR, LESSON LOG & CLAMPED BEHAVIOR STATE
  sidebarCollapsed: false,
  classroomDetailTab: 'grades', // 'grades' | 'lessons'
  lessonFilterTerm: 'all', // 'all' | '1' | '2' | '3'
  lessonFilterStatus: 'all', // 'all' | 'pending' | 'done'
  editingLessonId: null,
  expandedBehaviorLearnerIds: {},

  // PWA INSTALL & LAPTOP <-> PHONE SYNC STATE
  deferredInstallPrompt: null,
  isAppInstalled: false,
  hasLocalServerApi: false,
  quotaWarned: false,
  syncModalTab: 'send', // 'send' | 'receive'
  syncChannelMode: 'auto', // 'auto' | 'lan' | 'cloud'
  syncLanInfo: null,
  syncLanAvailable: false,
  syncPairState: null,
  syncPendingIncoming: null,
  syncIsBusy: false,
  syncStatusMessage: '',
  syncQrVideoStream: null,
  syncQrScanTimer: null,
  syncIncludeImages: false,

  isLikelyLocalServerOrigin() {
    if (typeof window === 'undefined' || !window.location) return false;
    if (window.location.protocol === 'file:') return false;
    const h = (window.location.hostname || '').toLowerCase();
    return (
      h === 'localhost' ||
      h === '127.0.0.1' ||
      h === '[::1]' ||
      h.endsWith('.local') ||
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h)
    );
  },

  isSafeImageDataUrl(val) {
    return typeof val === 'string' && /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val);
  },

  idbOpen() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise(resolve => {
      try {
        const req = indexedDB.open('jalnhs_local_db', 2);
        req.onupgradeneeded = e => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains('scanImages')) db.createObjectStore('scanImages');
          if (!db.objectStoreNames.contains('kvBackup')) db.createObjectStore('kvBackup');
          if (!db.objectStoreNames.contains('driveUploadQueue')) db.createObjectStore('driveUploadQueue');
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  },

  async idbPut(storeName, key, val) {
    const db = await this.idbOpen();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  },

  async idbGet(storeName, key) {
    const db = await this.idbOpen();
    if (!db) return null;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  },

  async idbDelete(storeName, key) {
    const db = await this.idbOpen();
    if (!db) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  },

  async idbGetAllEntries(storeName) {
    const db = await this.idbOpen();
    if (!db) return [];
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const entries = [];
        const req = store.openCursor();
        req.onsuccess = e => {
          const cursor = e.target.result;
          if (cursor) {
            entries.push({ key: cursor.key, value: cursor.value });
            cursor.continue();
          } else {
            resolve(entries);
          }
        };
        req.onerror = () => resolve([]);
      } catch (_) {
        resolve([]);
      }
    });
  },

  async rehydrateScanImagesFromIdb() {
    if (!this.data || !Array.isArray(this.data.exams)) return;
    let restoredAny = false;
    for (const exam of this.data.exams) {
      if (!Array.isArray(exam.scans)) continue;
      for (const scan of exam.scans) {
        if (scan && scan.id && !scan.annotatedDataUrl && scan._idbImage) {
          const img = await this.idbGet('scanImages', scan.id);
          if (this.isSafeImageDataUrl(img)) {
            scan.annotatedDataUrl = img;
            restoredAny = true;
          }
        }
      }
    }
    if (restoredAny && this.currentView === 'scanner') {
      this.render();
    }
  },

  async init() {
    this.setupPwaInstall();
    await this.loadData();
    this.ensureBite2Data();
    this.ensureKeyStageAndSf1Data();
    this.ensureBite4Data();
    this.ensureBite5Data();
    this.ensureExamAndScannerData();
    this.ensureLessonLogData();
    if (this.ensureToolkitData) this.ensureToolkitData();
    try {
      this.sidebarCollapsed = localStorage.getItem('jalnhs_sidebar_collapsed') === 'true';
    } catch (_) {}
    this.applySidebarState();
    let migratedClean = null;
    try {
      if (!localStorage.getItem('jalnhs_clean_layout_default_v1')) {
        localStorage.setItem('jalnhs_clean_layout_default_v1', '1');
        localStorage.setItem('classcraft_app_theme', 'clean-layout');
        if (this.data && this.data.teacherProfile) {
          this.data.teacherProfile.appTheme = 'clean-layout';
        }
        migratedClean = 'clean-layout';
      }
    } catch (_) {}
    const initialTheme = this.normalizeAppTheme(
      migratedClean ||
      (() => { try { return localStorage.getItem('classcraft_app_theme'); } catch (_) { return null; } })() ||
      (this.data && this.data.teacherProfile && this.data.teacherProfile.appTheme) ||
      'clean-layout'
    );
    this.applyAppTheme(initialTheme);
    this.bindClassRecordScrollListeners();
    this.renderSidebarBadges();
    this.render();
    this.preWarmTemplateCache();
    await this.setupSyncAndQueryParams();
  },

  isMobileViewport() {
    return typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth <= 900;
  },

  openMobileDrawer() {
    this.mobileDrawerOpen = true;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('mobile-drawer-open');
    }
    this.syncMobileDrawerSelects();
    this.applySidebarState();
  },

  closeMobileDrawer() {
    this.mobileDrawerOpen = false;
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.remove('mobile-drawer-open');
    }
    this.applySidebarState();
  },

  toggleMobileDrawer() {
    if (this.mobileDrawerOpen) {
      this.closeMobileDrawer();
    } else {
      this.openMobileDrawer();
    }
  },

  syncMobileDrawerSelects() {
    if (typeof document === 'undefined') return;
    const topWs = document.getElementById('topbarKeyStageSelect');
    const mobWs = document.getElementById('mobileKeyStageSelect');
    if (topWs && mobWs) mobWs.value = topWs.value;

    const topTh = document.getElementById('topbarThemeSelect');
    const mobTh = document.getElementById('mobileThemeSelect');
    if (topTh && mobTh) mobTh.value = topTh.value;
  },

  toggleSidebar() {
    if (this.isMobileViewport()) {
      this.toggleMobileDrawer();
      return;
    }
    this.sidebarCollapsed = !this.sidebarCollapsed;
    try {
      localStorage.setItem('jalnhs_sidebar_collapsed', this.sidebarCollapsed ? 'true' : 'false');
    } catch (_) {}
    this.applySidebarState();
    setTimeout(() => this.initClassRecordStickyAndScroll(), 40);
  },

  applySidebarState() {
    if (typeof document === 'undefined' || !document.body) return;
    document.body.classList.toggle('sidebar-collapsed', !!this.sidebarCollapsed);
    const iconEl = document.getElementById('sidebarToggleIcon');
    const textEl = document.getElementById('sidebarToggleText');
    const btnEl = document.getElementById('sidebarToggleBtn');
    const isMob = this.isMobileViewport();
    if (isMob) {
      if (iconEl) iconEl.textContent = this.mobileDrawerOpen ? '✕' : '☰';
      if (textEl) textEl.textContent = this.mobileDrawerOpen ? 'Close' : 'Menu';
      if (btnEl) btnEl.setAttribute('title', this.mobileDrawerOpen ? 'Close Menu' : 'Open Navigation Menu');
    } else {
      if (iconEl) iconEl.textContent = this.sidebarCollapsed ? '☰' : '◀';
      if (textEl) textEl.textContent = this.sidebarCollapsed ? 'Show Menu' : 'Hide Menu';
      if (btnEl) {
        btnEl.setAttribute('title', this.sidebarCollapsed ? 'Show Side Menu Panel' : 'Hide Side Menu Panel');
      }
    }
    if (typeof window !== 'undefined' && !this._mobileResizeBound) {
      this._mobileResizeBound = true;
      window.addEventListener('resize', () => {
        if (!this.isMobileViewport() && this.mobileDrawerOpen) {
          this.closeMobileDrawer();
        } else {
          this.applySidebarState();
        }
      });
      window.addEventListener('keydown', e => {
        if (e && e.key === 'Escape' && this.mobileDrawerOpen) {
          this.closeMobileDrawer();
        }
      });
    }
  },

  ensureLessonLogData() {
    if (!this.data) return;
    if (!Array.isArray(this.data.dismissedAutoNotes)) {
      this.data.dismissedAutoNotes = [];
    }
    let changed = false;
    (this.data.classrooms || []).forEach(cls => {
      if (!Array.isArray(cls.lessonLogs)) {
        cls.lessonLogs = [
          {
            id: 'les-seed-1-' + cls.id,
            term: 1,
            targetDate: new Date(Date.now() - 86400000 * 6).toISOString().slice(0, 10),
            title: `Introduction & Core Foundations of ${cls.subjectName}`,
            competency: 'Week 1 • Foundational Competencies',
            notes: 'Diagnostic pre-assessment, orientation on grading system, and interactive concept mapping.',
            done: true,
            completedAt: new Date(Date.now() - 86400000 * 5).toISOString().slice(0, 10),
            createdAt: new Date(Date.now() - 86400000 * 7).toISOString()
          },
          {
            id: 'les-seed-2-' + cls.id,
            term: 1,
            targetDate: new Date(Date.now() - 86400000 * 3).toISOString().slice(0, 10),
            title: `Guided Practice & Problem-Solving in ${cls.subjectName}`,
            competency: 'Week 2 • Collaborative Seatwork',
            notes: 'Prepare Written Work #1 (10 items) and group worksheet activity.',
            done: true,
            completedAt: new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10),
            createdAt: new Date(Date.now() - 86400000 * 4).toISOString()
          },
          {
            id: 'les-seed-3-' + cls.id,
            term: 1,
            targetDate: new Date().toISOString().slice(0, 10),
            title: `Performance Task #1 Workshop & Mastery Check`,
            competency: 'Week 3 • Performance Task Output',
            notes: 'Remind students to bring rubric sheets; follow up on learners who missed Quiz #1.',
            done: false,
            completedAt: null,
            createdAt: new Date().toISOString()
          }
        ];
        changed = true;
      }
    });
    if (changed) {
      this.saveData(false);
    }
  },

  async preWarmTemplateCache() {
    if (typeof window !== 'undefined' && (window.__JAL_GAS_RUNTIME__ || window.__JAL_OFFLINE_STANDALONE__ || (typeof location !== 'undefined' && location.protocol === 'file:'))) {
      return;
    }
    if (window.DepEdTemplateExporter && typeof window.DepEdTemplateExporter.loadTemplateArrayBuffer === 'function') {
      await Promise.allSettled([
        window.DepEdTemplateExporter.loadTemplateArrayBuffer('templates/ECR_JHS_Official_Template.xlsx'),
        window.DepEdTemplateExporter.loadTemplateArrayBuffer('templates/ECR_SHS_Official_Template.xlsx'),
        window.DepEdTemplateExporter.loadTemplateArrayBuffer('templates/SF1_JHS_Official_Template.xlsx'),
        window.DepEdTemplateExporter.loadTemplateArrayBuffer('templates/SF1_Official_Template.xlsx')
      ]);
    }
  },

  async loadData() {
    // 1. Read browser localStorage first so we can compare timestamps and NEVER overwrite newer local edits with stale disk data
    let localParsed = null;
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.sections) localParsed = parsed;
      }
    } catch (_) {}

    // Also try IndexedDB backup if localStorage was empty
    if (!localParsed) {
      try {
        const idbBackup = await this.idbGet('kvBackup', 'teacherData');
        if (idbBackup && idbBackup.sections) localParsed = idbBackup;
      } catch (_) {}
    }

    const localTime = Date.parse((localParsed && localParsed.lastUpdated) || 0) || 0;

    // 2. Only probe local Node server disk API on localhost / LAN origins when online (fast 1.5s timeout so offline launch is instant)
    if (this.isLikelyLocalServerOrigin() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      let timerId = null;
      try {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        if (ctrl) timerId = setTimeout(() => ctrl.abort(), 1500);
        const res = await fetch('/api/data', { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
        if (timerId) clearTimeout(timerId);
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        if (ct.includes('application/json')) {
          this.hasLocalServerApi = true;
        }
        if (res.ok && ct.includes('application/json')) {
          const diskData = await res.json();
          if (diskData && diskData.sections) {
            const diskTime = Date.parse(diskData.lastUpdated || 0) || 0;
            if (!localParsed || diskTime >= localTime) {
              this.data = diskData;
              this.data.shsSampleSeeded = true;
              this.data.classroomSampleSeeded = true;
              this.persistToBrowserStorage(this.data);
              this.rehydrateScanImagesFromIdb();
              return;
            } else {
              // Browser localStorage is NEWER (e.g. user closed tab before async POST finished): keep local and push to disk!
              this.data = localParsed;
              this.data.shsSampleSeeded = true;
              this.data.classroomSampleSeeded = true;
              this.syncToServer();
              this.rehydrateScanImagesFromIdb();
              return;
            }
          }
        }
      } catch (e) {}
    }

    // 3. Use localStorage / IndexedDB data if available
    if (localParsed) {
      this.data = localParsed;
      this.data.shsSampleSeeded = true;
      this.data.classroomSampleSeeded = true;
      this.syncToServer();
      this.rehydrateScanImagesFromIdb();
      return;
    }

    // 4. Initialize with default sample data
    this.data = window.createDefaultTeacherData();
    this.data.shsSampleSeeded = true;
    this.data.classroomSampleSeeded = true;
    await this.saveData(false);
  },

  persistToBrowserStorage(dataObj) {
    if (!dataObj) return;
    // Deep-clone only to offload heavy OMR annotatedDataUrl images into IndexedDB so localStorage never overflows 5MB
    let compactClone = null;
    try {
      compactClone = JSON.parse(JSON.stringify(dataObj));
      if (Array.isArray(compactClone.exams)) {
        compactClone.exams.forEach(exam => {
          if (Array.isArray(exam.scans)) {
            exam.scans.forEach(scan => {
              if (scan && scan.id && scan.annotatedDataUrl) {
                this.idbPut('scanImages', scan.id, scan.annotatedDataUrl);
                scan._idbImage = true;
                delete scan.annotatedDataUrl;
              }
            });
          }
        });
      }
    } catch (_) {
      compactClone = dataObj;
    }

    // Mirror full backup to IndexedDB (virtually unlimited storage)
    this.idbPut('kvBackup', 'teacherData', compactClone);

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(compactClone));
    } catch (err) {
      if (!this.quotaWarned) {
        this.quotaWarned = true;
        this.toast('⚠️ Browser localStorage is full; your work is backed up in IndexedDB. Export a JSON Backup soon!');
      }
    }
  },

  // Automatically seed sample Classroom if upgrading from Bite 1
  ensureBite2Data() {
    if (!this.data) return;
    if (!Array.isArray(this.data.classrooms)) {
      this.data.classrooms = [];
    }
    if (
      !this.data.classroomSampleSeeded &&
      this.data.classrooms.length === 0 &&
      (this.data.sections || []).length > 0 &&
      window.createSampleClassroom
    ) {
      this.data.classrooms.push(window.createSampleClassroom(this.data.sections[0]));
      this.data.classroomSampleSeeded = true;
      this.saveData(false);
    }
    if (!this.activeSectionId && this.data.sections && this.data.sections[0]) {
      this.activeSectionId = this.data.sections[0].id;
    }
    if (!this.activeClassroomId && this.data.classrooms && this.data.classrooms[0]) {
      this.activeClassroomId = this.data.classrooms[0].id;
    }
  },

  // Upgrade existing profiles & sections with Key Stages 1-4 and Official SF1/SF2 defaults
  ensureKeyStageAndSf1Data() {
    if (!this.data) return;
    let changed = false;
    const prof = this.data.teacherProfile || {};
    if (!prof.schoolId) { prof.schoolId = '305412'; changed = true; }
    if (!prof.district) { prof.district = 'District I'; changed = true; }
    if (!prof.division) { prof.division = 'Schools Division of Quezon City'; changed = true; }
    if (!prof.region) { prof.region = 'NCR'; changed = true; }
    if (!prof.schoolHead) { prof.schoolHead = 'Dr. Roberto M. Santos, Principal IV'; changed = true; }
    const normalizedTheme = this.normalizeAppTheme(prof.appTheme);
    if (prof.appTheme !== normalizedTheme) { prof.appTheme = normalizedTheme; changed = true; }

    (this.data.sections || []).forEach(sec => {
      if (!sec.keyStage) {
        sec.keyStage = window.getKeyStageFromGrade ? window.getKeyStageFromGrade(sec.gradeLevel) : 'ks3';
        changed = true;
      }
      if (!sec.semester) {
        sec.semester = 'First Semester';
        changed = true;
      }
      if (!sec.trackStrand) {
        sec.trackStrand = sec.keyStage === 'ks4' ? 'Academic Track - STEM' : 'MATATAG / K to 12 Basic Education';
        changed = true;
      }
      (sec.learners || []).forEach((l, idx) => {
        if (!l.birthDate) {
          const yr = sec.keyStage === 'ks4' ? 2009 : sec.keyStage === 'ks3' ? 2013 : sec.keyStage === 'ks2' ? 2016 : 2019;
          const mo = String((idx % 12) + 1).padStart(2, '0');
          const dy = String(((idx * 3) % 27) + 1).padStart(2, '0');
          l.birthDate = `${mo}/${dy}/${yr}`;
          l.age = 2026 - yr;
          l.religion = l.religion || 'Roman Catholic';
          l.addressStreet = l.addressStreet || `${10 + idx} Mabini St.`;
          l.addressBrgy = l.addressBrgy || 'Poblacion';
          l.addressCity = l.addressCity || 'Quezon City';
          l.addressProvince = l.addressProvince || 'Metro Manila';
          l.fatherName = l.fatherName || `${l.lastName}, Roberto`;
          l.motherName = l.motherName || `Santos, Maria`;
          l.guardianRelation = l.guardianRelation || 'Parent';
          l.contactNumber = l.contactNumber || `0917-123-450${idx % 10}`;
          l.learningModality = l.learningModality || 'Face to Face';
          changed = true;
        }
      });
    });

    // If upgrading from v2 with only 1 JHS sample section, add the uploaded Sheldon SHS section ONCE
    // Never re-add if the teacher has already deleted or seeded it
    const hasShs = (this.data.sections || []).some(s => window.getSectionKeyStage(s) === 'ks4');
    if (!hasShs && !this.data.shsSampleSeeded) {
      if (this.data.sections && this.data.sections.length > 0 && window.createUploadedSheldonShsData) {
        const sheldonData = window.createUploadedSheldonShsData();
        this.data.sections.push(sheldonData.section);
        this.data.classrooms.push(sheldonData.classroom);
        this.seedSampleAttendanceForSection(sheldonData.section.id, false);
        this.data.shsSampleSeeded = true;
        changed = true;
      } else if (this.data.sections && this.data.sections.length > 0 && window.createSampleShsSection) {
        const shsSec = window.createSampleShsSection();
        this.data.sections.push(shsSec);
        this.data.classrooms.push(
          window.createSampleClassroom(shsSec, {
            id: 'cls-genmath-11',
            subjectName: 'General Mathematics 11 (SHS Core)',
            schedule: 'Mon–Fri • 10:00 AM – 11:00 AM',
            themeId: 'royalblue',
            weights: { ww: 25, pt: 50, st: 10, te: 15 }
          })
        );
        this.seedSampleAttendanceForSection(shsSec.id, false);
        this.data.shsSampleSeeded = true;
        changed = true;
      }
    } else {
      this.data.shsSampleSeeded = true;
    }

    if (changed) {
      this.saveData(false);
    }
  },

  // Automatically seed sample Attendance if upgrading from Bite 3
  ensureBite4Data() {
    if (!this.data) return;
    if (!this.data.attendance || typeof this.data.attendance !== 'object') {
      this.data.attendance = {};
    }
    (this.data.sections || []).forEach(sec => {
      if (!this.data.attendance[sec.id]) {
        this.seedSampleAttendanceForSection(sec.id, false);
      }
    });
  },

  seedSampleAttendanceForSection(secId, showMsg = true) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    if (!this.data.attendance) this.data.attendance = {};
    if (!this.data.attendance[secId]) this.data.attendance[secId] = {};

    // Generate 5 recent dates ending on this.attendanceDate
    const baseDate = new Date(this.attendanceDate + 'T12:00:00');
    for (let d = 4; d >= 0; d--) {
      const dt = new Date(baseDate);
      dt.setDate(dt.getDate() - d);
      const dateStr = dt.toISOString().slice(0, 10);
      this.data.attendance[secId][dateStr] = {};
      (sec.learners || []).forEach((l, idx) => {
        let status = 'Present';
        if (d === 0 && idx === 4) status = 'Absent';
        else if (d === 0 && idx === 7) status = 'Late';
        else if (d === 1 && idx === 4) status = 'Absent';
        else if (d === 2 && idx === 2) status = 'Excused';
        else if (d === 3 && idx === 4) status = 'Absent';
        this.data.attendance[secId][dateStr][l.id] = status;
      });
    }
    this.saveData(showMsg ? `🎲 Generated sample 5-day attendance for ${sec.name}!` : false);
  },

  // Automatically seed sample Seat Plan & Behavior Logs if upgrading from Bite 4
  ensureBite5Data() {
    if (!this.data) return;
    if (!this.data.seatPlans || typeof this.data.seatPlans !== 'object') {
      this.data.seatPlans = {};
    }
    if (!Array.isArray(this.data.behaviorLogs)) {
      this.data.behaviorLogs = [];
    }

    const firstSec = this.data.sections && this.data.sections[0];
    if (firstSec && !this.data.seatPlans[firstSec.id]) {
      this.autoAssignSeatPlan(firstSec.id, 'alpha', false);
    }

    if (this.data.behaviorLogs.length === 0 && firstSec && (firstSec.learners || []).length >= 4) {
      const lList = firstSec.learners;
      this.data.behaviorLogs = [
        {
          id: 'beh-sample-1',
          sectionId: firstSec.id,
          learnerId: lList[5]?.id || lList[0].id,
          type: 'positive',
          badge: '🌟 Active Recitation',
          note: 'Volunteered to solve the challenging fraction problem on the board and explained each step clearly.',
          date: this.attendanceDate
        },
        {
          id: 'beh-sample-2',
          sectionId: firstSec.id,
          learnerId: lList[0].id,
          type: 'positive',
          badge: '🤝 Helpful Classmate',
          note: 'Helped organize group activity materials and assisted seatmate during the lab task.',
          date: this.attendanceDate
        },
        {
          id: 'beh-sample-3',
          sectionId: firstSec.id,
          learnerId: lList[4]?.id || lList[1].id,
          type: 'warning',
          badge: '📝 Missing Homework',
          note: 'Did not submit Written Work #2 today. Reminded learner to submit tomorrow; follow-up with parent if repeated.',
          date: this.attendanceDate
        }
      ];
      this.saveData(false);
    }
  },

  async saveData(showToastMsg = false) {
    this.data.lastUpdated = new Date().toISOString();
    this.persistToBrowserStorage(this.data);
    this.syncToServer();
    if (typeof this.queueGoogleSheetAutoSync === 'function') {
      this.queueGoogleSheetAutoSync();
    }
    this.renderSidebarBadges();

    const pill = document.getElementById('saveStatusPill');
    if (pill) {
      pill.textContent = '✨ Saved Just Now';
      setTimeout(() => {
        pill.textContent = '✅ Auto-Saved';
      }, 1800);
    }

    if (showToastMsg) {
      this.toast(showToastMsg);
    }
  },

  async syncToServer() {
    if (!this.hasLocalServerApi || !this.data) return;
    try {
      const pair = this.syncPairState || (window.JalSyncEngine && window.JalSyncEngine.getSavedPair()) || {};
      const headers = { 'Content-Type': 'application/json' };
      if (pair.lanCode) headers['X-Pair-Code'] = pair.lanCode;
      // Strip heavy base64 scan overlays (stored in IndexedDB) so server saves stay tiny, instant, and keepalive-safe
      let payloadObj = this.data;
      try {
        payloadObj = JSON.parse(JSON.stringify(this.data));
        if (Array.isArray(payloadObj.exams)) {
          payloadObj.exams.forEach(ex => {
            if (Array.isArray(ex.scans)) {
              ex.scans.forEach(sc => {
                if (sc && sc.annotatedDataUrl) {
                  sc._idbImage = true;
                  delete sc.annotatedDataUrl;
                }
              });
            }
          });
        }
      } catch (_) {
        payloadObj = this.data;
      }
      const bodyStr = JSON.stringify(payloadObj);
      const fetchOpts = {
        method: 'POST',
        headers,
        body: bodyStr
      };
      if (bodyStr.length < 58000) fetchOpts.keepalive = true;
      await fetch('/api/data', fetchOpts);
    } catch (e) {}
  },

  renderSidebarBadges() {
    const secBadge = document.getElementById('badge-sections-count');
    if (secBadge && this.data) {
      secBadge.textContent = (this.data.sections || []).length;
    }
    const clsBadge = document.getElementById('badge-classrooms-count');
    if (clsBadge && this.data) {
      clsBadge.textContent = (this.data.classrooms || []).length;
    }
    const behBadge = document.getElementById('badge-behavior-count');
    if (behBadge && this.data) {
      const manualCount = (this.data.behaviorLogs || []).length;
      const autoCount = this.getAutoMissedAssessmentNotesForSection
        ? this.getAutoMissedAssessmentNotesForSection(this.activeSectionId || (this.data.sections?.[0]?.id)).length
        : 0;
      behBadge.textContent = manualCount + autoCount;
    }
    const aquaBadge = document.getElementById('badge-aquarium');
    if (aquaBadge && this.data) {
      const stats = this.getTotals();
      const totalLearners = (stats.totalMale || 0) + (stats.totalFemale || 0);
      aquaBadge.textContent = totalLearners ? `${totalLearners} 🐠` : 'Reef';
    }
    const scnBadge = document.getElementById('badge-scanner');
    if (scnBadge && this.data) {
      const count = (this.data.exams || []).length;
      scnBadge.textContent = count ? `${count} 📝` : 'OMR';
    }
  },

  navigate(view, idParam = null) {
    if (this.aquariumAnimId && view !== 'aquarium') {
      try { cancelAnimationFrame(this.aquariumAnimId); } catch (_) {}
      this.aquariumAnimId = null;
    }
    if (this.scannerCameraStream && view !== 'scanner') {
      this.stopScannerCamera();
    }
    this.currentView = view;
    if ((view === 'section-detail' || view === 'attendance' || view === 'seatplan' || view === 'behavior' || view === 'consolidated-grades' || view === 'deped-reports' || view === 'aquarium') && idParam) {
      this.activeSectionId = idParam;
      this.consolidatedSectionId = idParam;
      this.aquariumSectionId = idParam;
    }
    if ((view === 'classroom-detail' || view === 'summary') && idParam) {
      this.activeClassroomId = idParam;
    }
    if (view === 'scanner' && idParam) {
      const isCls = (this.data.classrooms || []).some(c => c.id === idParam);
      if (isCls) {
        this.scannerClassroomId = idParam;
        this.activeClassroomId = idParam;
        const exams = this.getFilteredExamsForClassroom ? this.getFilteredExamsForClassroom(idParam) : [];
        this.scannerExamId = exams.length ? exams[0].id : null;
      } else {
        this.scannerExamId = idParam;
      }
    }

    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    let navKey = view;
    if (view === 'section-detail') navKey = 'sections';
    if (view === 'classroom-detail') navKey = 'classrooms';
    const activeBtn = document.getElementById(`nav-${navKey}`);
    if (activeBtn) activeBtn.classList.add('active');

    // Update mobile bottom nav active highlight & auto-close slide-over drawer
    document.querySelectorAll('.mbnav-btn').forEach(btn => btn.classList.remove('active'));
    const directBottomTabs = ['dashboard', 'sections', 'classrooms', 'attendance'];
    const mbTargetId = directBottomTabs.includes(navKey) ? `mbnav-${navKey}` : 'mbnav-menu';
    const mbActiveBtn = document.getElementById(mbTargetId);
    if (mbActiveBtn) mbActiveBtn.classList.add('active');
    if (this.mobileDrawerOpen) this.closeMobileDrawer();

    this.render();
    const mainEl = document.getElementById('mainContent');
    if (mainEl && mainEl.scrollTo) {
      mainEl.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (typeof window !== 'undefined' && window.scrollTo) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  },

  getTheme(themeId) {
    return window.SECTION_THEMES.find(t => t.id === themeId) || window.SECTION_THEMES[0];
  },

  isPhotoAvatar(val) {
    return typeof val === 'string' && (val.startsWith('data:image/') || val.startsWith('http://') || val.startsWith('https://'));
  },

  renderAvatar(val, sizePx = 36, fallback = '🧒') {
    const v = val || fallback;
    if (this.isPhotoAvatar(v)) {
      return `<img src="${this.escape(v)}" alt="Avatar" style="width:${sizePx}px;height:${sizePx}px;border-radius:50%;object-fit:cover;display:inline-block;vertical-align:middle;flex-shrink:0;" />`;
    }
    return `<span>${this.escape(v)}</span>`;
  },

  getSortedLearners(learners = [], genderFilter = null) {
    const query = (this.rosterSearchQuery || '').trim().toLowerCase();
    return [...learners]
      .filter(l => {
        if (genderFilter && l.gender !== genderFilter) return false;
        if (!query) return true;
        const full = `${l.lastName} ${l.firstName} ${l.lrn || ''}`.toLowerCase();
        return full.includes(query);
      })
      .sort((a, b) => {
        const lastCmp = (a.lastName || '').localeCompare(b.lastName || '');
        if (lastCmp !== 0) return lastCmp;
        return (a.firstName || '').localeCompare(b.firstName || '');
      });
  },

  setKeyStageWorkspace(ksId) {
    this.activeKeyStage = ksId || 'all';
    const topSel = document.getElementById('topbarKeyStageSelect');
    if (topSel) topSel.value = this.activeKeyStage;

    const filteredSecs = this.getFilteredSections();
    if (filteredSecs.length && !filteredSecs.some(s => s.id === this.activeSectionId)) {
      this.activeSectionId = filteredSecs[0].id;
    }
    const filteredCls = this.getFilteredClassrooms();
    if (filteredCls.length && !filteredCls.some(c => c.id === this.activeClassroomId)) {
      this.activeClassroomId = filteredCls[0].id;
    }

    const ksMeta = (window.KEY_STAGES && window.KEY_STAGES[this.activeKeyStage]) || window.KEY_STAGES.all;
    this.toast(`🏛️ Switched workspace to ${ksMeta.shortLabel}!`);
    this.renderSidebarBadges();
    this.render();
  },

  getFilteredSections() {
    const allSecs = this.data?.sections || [];
    if (!this.activeKeyStage || this.activeKeyStage === 'all') return allSecs;
    return allSecs.filter(sec => window.getSectionKeyStage(sec) === this.activeKeyStage);
  },

  getFilteredClassrooms() {
    const allCls = this.data?.classrooms || [];
    if (!this.activeKeyStage || this.activeKeyStage === 'all') return allCls;
    const secIds = new Set(this.getFilteredSections().map(s => s.id));
    return allCls.filter(c => secIds.has(c.sectionId));
  },

  renderKeyStageWorkspaceBar() {
    const allSecs = this.data?.sections || [];
    const counts = { all: allSecs.length, ks1: 0, ks2: 0, ks3: 0, ks4: 0 };
    allSecs.forEach(s => {
      const ks = window.getSectionKeyStage(s);
      if (counts[ks] !== undefined) counts[ks]++;
    });
    const curMeta = (window.KEY_STAGES && window.KEY_STAGES[this.activeKeyStage]) || window.KEY_STAGES.all;

    return `
      <div class="comp-filter-bar no-print" style="margin-bottom:20px;background:#fff;border:2px solid #DDD6FE;">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;width:100%;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:12px;font-weight:800;color:#5B21B6;text-transform:uppercase;letter-spacing:0.04em;">
              🏛️ Key Stage Workspace:
            </span>
            ${['all', 'ks1', 'ks2', 'ks3', 'ks4']
              .map(k => {
                const m = window.KEY_STAGES[k];
                const isAct = this.activeKeyStage === k;
                return `
                  <button
                    type="button"
                    class="comp-pill ${isAct ? 'active-ww' : ''}"
                    onclick="app.setKeyStageWorkspace('${k}')"
                  >
                    ${m.shortLabel} (${counts[k]})
                  </button>
                `;
              })
              .join('')}
          </div>
          <div style="font-size:12px;color:#64748B;font-weight:700;">
            ${this.escape(curMeta.desc)}
          </div>
        </div>
      </div>
    `;
  },

  getTotals() {
    let totalLearners = 0;
    let totalMale = 0;
    let totalFemale = 0;
    const filteredSecs = this.getFilteredSections();
    const filteredCls = this.getFilteredClassrooms();
    filteredSecs.forEach(sec => {
      (sec.learners || []).forEach(l => {
        totalLearners++;
        if (l.gender === 'Male') totalMale++;
        else totalFemale++;
      });
    });
    return {
      totalSections: filteredSecs.length,
      totalClassrooms: filteredCls.length,
      totalLearners,
      totalMale,
      totalFemale
    };
  },

  // ==========================================================
  // MAIN RENDER ROUTER
  // ==========================================================
  render() {
    const main = document.getElementById('mainContent');
    if (!main || !this.data) return;

    const topSel = document.getElementById('topbarKeyStageSelect');
    if (topSel && topSel.value !== this.activeKeyStage) {
      topSel.value = this.activeKeyStage;
    }

    if (this.currentView === 'dashboard') {
      main.innerHTML = this.renderDashboardView();
    } else if (this.currentView === 'sections') {
      main.innerHTML = this.renderSectionsView();
    } else if (this.currentView === 'section-detail') {
      main.innerHTML = this.renderSectionDetailView();
    } else if (this.currentView === 'classrooms') {
      main.innerHTML = this.renderClassroomsView();
    } else if (this.currentView === 'classroom-detail') {
      main.innerHTML = this.renderClassroomDetailView();
      setTimeout(() => this.initClassRecordStickyAndScroll(), 0);
    } else if (this.currentView === 'summary') {
      main.innerHTML = this.renderSummaryView();
    } else if (this.currentView === 'consolidated-grades') {
      main.innerHTML = this.renderConsolidatedGradesView();
    } else if (this.currentView === 'deped-reports') {
      main.innerHTML = this.renderDepedReportsView ? this.renderDepedReportsView() : '';
    } else if (this.currentView === 'attendance') {
      main.innerHTML = this.renderAttendanceView();
    } else if (this.currentView === 'seatplan') {
      main.innerHTML = this.renderSeatPlanView();
      setTimeout(() => {
        if (this.initSeatPlanInteractiveCanvas) this.initSeatPlanInteractiveCanvas();
      }, 20);
    } else if (this.currentView === 'wheel-of-fortune') {
      main.innerHTML = this.renderWheelOfFortuneView ? this.renderWheelOfFortuneView() : '';
      setTimeout(() => {
        if (this.drawWheelOfFortuneCanvas) this.drawWheelOfFortuneCanvas();
      }, 20);
    } else if (this.currentView === 'behavior') {
      main.innerHTML = this.renderBehaviorView();
    } else if (this.currentView === 'aquarium') {
      main.innerHTML = this.renderAquariumView();
      setTimeout(() => this.initAquariumRoaming(), 20);
    } else if (this.currentView === 'scanner') {
      main.innerHTML = this.renderScannerView();
      setTimeout(() => this.initScannerView(), 20);
    } else {
      main.innerHTML = this.renderUpcomingBitePlaceholder(this.currentView);
    }

    if (this.applyCleanLayoutDomPass) {
      this.applyCleanLayoutDomPass();
    }
    if (this.updateGoogleSheetSyncBadges) {
      this.updateGoogleSheetSyncBadges();
    }
  },

  // ==========================================================
  // VIEW 1: EXECUTIVE DASHBOARD (WHOLE-APP KEY STAGE OVERVIEW + PROGRESS LINE GRAPH)
  // ==========================================================
  setDashboardChartSection(secId) {
    this.dashboardChartSectionId = secId || null;
    this.dashboardChartSubjectId = null;
    this.dashboardChartSelectedPointKey = null;
    this.render();
  },

  setDashboardChartSubject(subjId) {
    this.dashboardChartSubjectId = subjId || null;
    this.dashboardChartSelectedPointKey = null;
    this.render();
  },

  selectDashboardChartPoint(pointKey) {
    this.dashboardChartSelectedPointKey = pointKey;
    this.render();
  },

  openKeyStageFromDashboard(ksKey, targetView = 'sections') {
    this.activeKeyStage = ksKey || 'all';
    const topSelect = document.getElementById('topbarKeyStageSelect');
    if (topSelect) topSelect.value = this.activeKeyStage;
    this.navigate(targetView);
  },

  openClassroomTermFromDashboard(clsId, termNum = 1) {
    this.activeClassroomId = clsId;
    this.activeTerm = Number(termNum) || 1;
    this.classroomViewMode = 'classrecord';
    this.navigate('classroom-detail', clsId);
  },

  getWholeAppKeyStageStats() {
    const allSecs = this.data?.sections || [];
    const allCls = this.data?.classrooms || [];
    const ksKeys = ['ks1', 'ks2', 'ks3', 'ks4'];

    const byKeyStage = {};
    ksKeys.forEach(k => {
      const meta = (window.KEY_STAGES && window.KEY_STAGES[k]) || { id: k, shortLabel: k.toUpperCase(), label: k.toUpperCase(), desc: '' };
      byKeyStage[k] = {
        key: k,
        meta,
        sections: [],
        sectionsCount: 0,
        classroomsCount: 0,
        externalSubjectsCount: 0,
        learnersCount: 0,
        maleCount: 0,
        femaleCount: 0
      };
    });

    const secKsMap = {};
    let totalLearners = 0;
    let totalMale = 0;
    let totalFemale = 0;
    let totalExternalSubjects = 0;

    allSecs.forEach(sec => {
      const ks = window.getSectionKeyStage ? window.getSectionKeyStage(sec) : 'ks3';
      const bucket = byKeyStage[ks] || byKeyStage.ks3;
      secKsMap[sec.id] = bucket.key;
      bucket.sections.push(sec);
      bucket.sectionsCount++;

      const extCount = Array.isArray(sec.externalSubjects) ? sec.externalSubjects.length : 0;
      bucket.externalSubjectsCount += extCount;
      totalExternalSubjects += extCount;

      (sec.learners || []).forEach(l => {
        bucket.learnersCount++;
        totalLearners++;
        if ((l.gender || '').toLowerCase() === 'male') {
          bucket.maleCount++;
          totalMale++;
        } else {
          bucket.femaleCount++;
          totalFemale++;
        }
      });
    });

    allCls.forEach(cls => {
      const secKs = secKsMap[cls.sectionId] || 'ks3';
      const bucket = byKeyStage[secKs] || byKeyStage.ks3;
      bucket.classroomsCount++;
    });

    return {
      totalSections: allSecs.length,
      totalClassrooms: allCls.length,
      totalExternalSubjects,
      totalLearners,
      totalMale,
      totalFemale,
      byKeyStage: ksKeys.map(k => byKeyStage[k])
    };
  },

  computeSubjectProgressSeries(sec, subjObj) {
    if (!sec || !subjObj) return [];
    const scope = subjObj.termScope || 'all';
    const checkpoints = [
      { key: '1', label: 'Term 1', shortLabel: 'T1' },
      { key: '2', label: 'Term 2', shortLabel: 'T2' },
      { key: '3', label: 'Term 3', shortLabel: 'T3' },
      { key: 'final', label: 'Final Rating', shortLabel: 'Final' }
    ];

    let prevAvg = null;
    return checkpoints.map(cp => {
      const termApplicable = cp.key === 'final' || scope === 'all' || scope === cp.key;
      if (!termApplicable) {
        return {
          key: cp.key,
          label: cp.label,
          shortLabel: cp.shortLabel,
          applicable: false,
          avg: null,
          gradedCount: 0,
          totalLearners: (sec.learners || []).length,
          passCount: 0,
          failCount: 0,
          minGrade: null,
          maxGrade: null,
          delta: null
        };
      }

      const res = this.computeSectionConsolidatedGrades(sec, cp.key);
      const grades = (res.learnersSummary || [])
        .map(item => item.subjectGrades && item.subjectGrades[subjObj.id] ? item.subjectGrades[subjObj.id].finalGrade : null)
        .filter(g => typeof g === 'number' && !isNaN(g) && g > 0);

      if (!grades.length) {
        return {
          key: cp.key,
          label: cp.label,
          shortLabel: cp.shortLabel,
          applicable: true,
          avg: null,
          gradedCount: 0,
          totalLearners: (sec.learners || []).length,
          passCount: 0,
          failCount: 0,
          minGrade: null,
          maxGrade: null,
          delta: null
        };
      }

      const sum = grades.reduce((a, b) => a + b, 0);
      const avg = Number((sum / grades.length).toFixed(1));
      const passCount = grades.filter(g => g >= 75).length;
      const failCount = grades.length - passCount;
      const minGrade = Math.min(...grades);
      const maxGrade = Math.max(...grades);
      const delta = prevAvg !== null ? Number((avg - prevAvg).toFixed(1)) : null;
      prevAvg = avg;

      return {
        key: cp.key,
        label: cp.label,
        shortLabel: cp.shortLabel,
        applicable: true,
        avg,
        gradedCount: grades.length,
        totalLearners: (sec.learners || []).length,
        passCount,
        failCount,
        minGrade,
        maxGrade,
        delta
      };
    });
  },

  renderDashboardSubjectChartCard(allSecs) {
    if (!allSecs.length) {
      return `
        <div class="dash-chart-card">
          <div class="empty-state" style="border:none;background:transparent;padding:24px;">
            <div class="empty-state-icon">📈</div>
            <h3>No Sections or Subjects Yet</h3>
            <p style="margin:6px 0 14px;">Create a Section and Classroom (or import SF1 / E-Class Record) to see live student progress trends here.</p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" onclick="app.openSectionModal()">➕ Create Section</button>
              <button class="btn btn-teal btn-sm" onclick="app.openSectionModal(null, true)">📥 Import SF1</button>
            </div>
          </div>
        </div>
      `;
    }

    // Resolve active section for chart (fallback to first section that has classrooms or first section overall)
    let chartSec = allSecs.find(s => s.id === this.dashboardChartSectionId);
    if (!chartSec) {
      const allCls = this.data?.classrooms || [];
      chartSec = allSecs.find(s => allCls.some(c => c.sectionId === s.id)) || allSecs[0];
      this.dashboardChartSectionId = chartSec ? chartSec.id : null;
    }

    const ownedSubjects = (this.data?.classrooms || [])
      .filter(c => c.sectionId === chartSec.id)
      .map(c => Object.assign({}, c, { isExternal: false }));
    const externalSubjects = (chartSec.externalSubjects || [])
      .map(e => Object.assign({}, e, { isExternal: true }));
    const allSubjectsForSec = [...ownedSubjects, ...externalSubjects];

    if (!allSubjectsForSec.length) {
      return `
        <div class="dash-chart-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
            <div>
              <h3 style="margin:0;font-size:17px;">📈 Subject Progress Line Graph</h3>
              <p style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">Track section average grades across Terms 1–3 and Final Rating</p>
            </div>
            <select class="form-input" style="width:auto;min-width:210px;padding:7px 12px;font-weight:700;" onchange="app.setDashboardChartSection(this.value)">
              ${allSecs.map(s => `<option value="${this.escape(s.id)}" ${s.id === chartSec.id ? 'selected' : ''}>🏫 ${this.escape(s.name)} (${(s.learners || []).length} learners)</option>`).join('')}
            </select>
          </div>
          <div class="empty-state" style="margin-top:16px;padding:22px;">
            <div style="font-size:28px;margin-bottom:6px;">📚</div>
            <strong>No classrooms or subjects linked to ${this.escape(chartSec.name)} yet.</strong>
            <div style="font-size:12px;color:var(--text-muted);margin:6px 0 12px;">Create a classroom subject or add an external subject in Master Grades to plot progress here.</div>
            <button class="btn btn-teal btn-sm" onclick="app.openClassroomModal(null, '${this.escape(chartSec.id)}')">➕ Add Classroom Subject</button>
          </div>
        </div>
      `;
    }

    let chartSubj = allSubjectsForSec.find(c => c.id === this.dashboardChartSubjectId);
    if (!chartSubj) {
      // Prefer the first subject that has at least one graded checkpoint
      chartSubj = allSubjectsForSec.find(c =>
        this.computeSubjectProgressSeries(chartSec, c).some(p => p.avg !== null)
      ) || allSubjectsForSec[0];
      this.dashboardChartSubjectId = chartSubj.id;
    }

    const series = this.computeSubjectProgressSeries(chartSec, chartSubj);
    const plotted = series.filter(p => p.avg !== null);

    // Pick selected point cleanly (default to latest encoded checkpoint or Term 1)
    let selectedPt = series.find(p => p.key === this.dashboardChartSelectedPointKey);
    if (!selectedPt) {
      selectedPt = plotted.length ? plotted[plotted.length - 1] : series[0];
      this.dashboardChartSelectedPointKey = selectedPt.key;
    }

    // SVG Geometry
    const svgW = 660;
    const svgH = 228;
    const padL = 52;
    const padR = 36;
    const padT = 26;
    const padB = 38;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const minVal = 65;
    const maxVal = 100;
    const yForVal = v => {
      const clamped = Math.max(minVal, Math.min(maxVal, v));
      return padT + ((maxVal - clamped) / (maxVal - minVal)) * plotH;
    };
    const xCoords = series.map((_, idx) => padL + (idx * (plotW / Math.max(1, series.length - 1))));

    const validCoords = [];
    series.forEach((p, idx) => {
      if (p.avg !== null) {
        validCoords.push({ x: xCoords[idx], y: yForVal(p.avg), point: p });
      }
    });

    const linePath = validCoords.length >= 2
      ? validCoords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
      : '';
    const areaPath = validCoords.length >= 2
      ? `${linePath} L ${validCoords[validCoords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${validCoords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

    const isUnslop = this.selectedAppTheme === 'unslop';
    const yTicks = [100, 95, 90, 85, 80, 75, 70];
    const lineColor = isUnslop ? '#9A3412' : (chartSubj.isExternal ? '#0EA5E9' : 'var(--purple-main)');
    const fillHex = isUnslop ? '#9A3412' : (chartSubj.isExternal ? '#0EA5E9' : '#6C3CE9');
    const passRatePct = selectedPt && selectedPt.gradedCount > 0
      ? Math.round((selectedPt.passCount / selectedPt.gradedCount) * 100)
      : 0;

    return `
      <div class="dash-chart-card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div>
            <h3 style="margin:0;font-size:17px;display:flex;align-items:center;gap:8px;">
              <span>${isUnslop ? 'Section progress by term' : '📈 Section Progress Line Graph'}</span>
              <span style="font-size:11px;font-weight:${isUnslop ? '400' : '800'};padding:3px 9px;border-radius:${isUnslop ? '6px' : '999px'};background:rgba(148,163,184,0.16);color:var(--text-muted);">
                Click any checkpoint dot
              </span>
            </h3>
            <p style="font-size:12.5px;color:var(--text-muted);margin-top:3px;">
              Average grade progression for <strong>${this.escape(chartSec.name)}</strong> in <strong>${this.escape(chartSubj.subjectName)}</strong>${chartSubj.isExternal ? ' (External Subject)' : ''}
            </p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <select class="form-input" style="width:auto;min-width:190px;padding:7px 12px;font-weight:${isUnslop ? '500' : '700'};" aria-label="Select Section for Progress Graph" onchange="app.setDashboardChartSection(this.value)">
              ${allSecs.map(s => `<option value="${this.escape(s.id)}" ${s.id === chartSec.id ? 'selected' : ''}>${isUnslop ? '' : '🏫 '}${this.escape(s.name)}</option>`).join('')}
            </select>
            <select class="form-input" style="width:auto;min-width:185px;padding:7px 12px;font-weight:${isUnslop ? '500' : '700'};" aria-label="Select Subject for Progress Graph" onchange="app.setDashboardChartSubject(this.value)">
              ${allSubjectsForSec.map(c => `<option value="${this.escape(c.id)}" ${c.id === chartSubj.id ? 'selected' : ''}>${isUnslop ? '' : '📚 '}${this.escape(c.subjectName)}${c.isExternal ? ' (External)' : ''}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="dash-subj-chips">
          ${allSubjectsForSec.map(c => `
            <button
              type="button"
              class="dash-subj-pill ${c.id === chartSubj.id ? 'active' : ''}"
              onclick="app.setDashboardChartSubject('${this.escape(c.id)}')"
            >
              ${isUnslop ? '' : (c.isExternal ? '📝 ' : '📘 ')}${this.escape(c.subjectName)}
            </button>
          `).join('')}
        </div>

        <div class="dash-chart-layout">
          <div class="dash-chart-canvas-wrap">
            <svg viewBox="0 0 ${svgW} ${svgH}" class="dashboard-chart-svg" style="width:100%;min-width:440px;height:auto;display:block;" role="img" aria-label="Line graph of section average grades per term">
              <defs>
                <linearGradient id="dashChartFillGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="${fillHex}" stop-opacity="${isUnslop ? '0.16' : '0.28'}" />
                  <stop offset="100%" stop-color="${fillHex}" stop-opacity="0.01" />
                </linearGradient>
              </defs>

              ${yTicks.map(tick => {
                const y = yForVal(tick);
                const isPassingLine = tick === 75;
                return `
                  <line
                    x1="${padL}" y1="${y.toFixed(1)}" x2="${svgW - padR}" y2="${y.toFixed(1)}"
                    class="dashboard-chart-gridline"
                    stroke="${isPassingLine ? '#F59E0B' : '#CBD5E1'}"
                    stroke-width="${isPassingLine ? '1.4' : '1'}"
                    stroke-dasharray="${isPassingLine ? '5 4' : '3 3'}"
                    opacity="${isPassingLine ? '0.85' : '0.55'}"
                  />
                  <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="${isPassingLine ? '800' : '600'}" fill="${isPassingLine ? '#D97706' : '#64748B'}">
                    ${tick}${isPassingLine ? ' ✓' : ''}
                  </text>
                `;
              }).join('')}

              ${areaPath ? `<path d="${areaPath}" fill="url(#dashChartFillGrad)" />` : ''}
              ${linePath ? `<path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />` : ''}

              ${series.map((p, idx) => {
                const cx = xCoords[idx];
                const isSelected = selectedPt && selectedPt.key === p.key;
                const hasVal = p.avg !== null;
                const cy = hasVal ? yForVal(p.avg) : yForVal(72);
                const dotColor = !hasVal ? '#94A3B8' : (p.avg < 75 ? '#EF4444' : (chartSubj.isExternal ? '#0284C7' : 'var(--purple-main)'));

                return `
                  <g
                    class="dash-chart-point"
                    onclick="app.selectDashboardChartPoint('${p.key}')"
                    onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();app.selectDashboardChartPoint('${p.key}');}"
                    role="button"
                    tabindex="0"
                    aria-label="${p.label}: ${hasVal ? 'Average ' + p.avg : 'No grades recorded yet'}"
                  >
                    <line x1="${cx.toFixed(1)}" y1="${padT}" x2="${cx.toFixed(1)}" y2="${padT + plotH}" stroke="${isSelected ? dotColor : 'transparent'}" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.5" />
                    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="20" fill="transparent" />
                    ${isSelected ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12" fill="${dotColor}" opacity="0.22" />` : ''}
                    <circle
                      class="dash-pt-core"
                      cx="${cx.toFixed(1)}"
                      cy="${cy.toFixed(1)}"
                      r="${isSelected ? 7.5 : 6}"
                      fill="${hasVal ? dotColor : 'var(--bg-surface)'}"
                      stroke="${hasVal ? '#FFFFFF' : '#94A3B8'}"
                      stroke-width="2.5"
                    />
                    <text
                      x="${cx.toFixed(1)}"
                      y="${(cy - 13).toFixed(1)}"
                      text-anchor="middle"
                      font-size="12"
                      font-weight="800"
                      fill="${hasVal ? 'var(--text-main)' : '#94A3B8'}"
                    >
                      ${hasVal ? p.avg : (!p.applicable ? 'N/A' : '—')}
                    </text>
                    <text
                      x="${cx.toFixed(1)}"
                      y="${svgH - 12}"
                      text-anchor="middle"
                      font-size="11.5"
                      font-weight="${isSelected ? '800' : '700'}"
                      fill="${isSelected ? dotColor : 'var(--text-muted)'}"
                    >
                      ${p.label}
                    </text>
                  </g>
                `;
              }).join('')}
            </svg>
            ${!plotted.length ? `
              <div style="text-align:center;font-size:12px;color:var(--text-muted);padding:4px 0 8px;">
                No scores encoded yet for <strong>${this.escape(chartSubj.subjectName)}</strong> — encode scores to watch the progress line build automatically!
              </div>
            ` : ''}
          </div>

          <div class="dash-chart-detail-box">
            <div>
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                <span style="font-size:11.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted);">
                  Selected Checkpoint
                </span>
                <span style="font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(99,102,241,0.14);color:var(--purple-main);">
                  ${this.escape(selectedPt.label)}
                </span>
              </div>

              ${selectedPt.avg !== null ? `
                <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:10px;">
                  <div style="font-size:34px;font-weight:900;line-height:1;color:${selectedPt.avg < 75 ? '#EF4444' : 'var(--text-main)'};">
                    ${selectedPt.avg}
                  </div>
                  <div style="font-size:12px;font-weight:800;color:${selectedPt.delta === null ? 'var(--text-muted)' : (selectedPt.delta >= 0 ? '#10B981' : '#EF4444')};">
                    ${selectedPt.delta === null
                      ? 'Section Avg'
                      : `${selectedPt.delta >= 0 ? '▲ +' : '▼ '}${selectedPt.delta} vs prev`}
                  </div>
                </div>

                <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">
                  <div class="dash-ks-metric-box">
                    <div class="dash-ks-metric-num" style="font-size:16px;color:#10B981;">${passRatePct}%</div>
                    <div class="dash-ks-metric-lbl">${selectedPt.passCount}/${selectedPt.gradedCount} Passing (≥75)</div>
                  </div>
                  <div class="dash-ks-metric-box">
                    <div class="dash-ks-metric-num" style="font-size:16px;">${selectedPt.minGrade}–${selectedPt.maxGrade}</div>
                    <div class="dash-ks-metric-lbl">Lowest – Highest</div>
                  </div>
                  <div class="dash-ks-metric-box">
                    <div class="dash-ks-metric-num" style="font-size:16px;">${selectedPt.gradedCount} / ${selectedPt.totalLearners}</div>
                    <div class="dash-ks-metric-lbl">Learners Graded</div>
                  </div>
                  <div class="dash-ks-metric-box">
                    <div class="dash-ks-metric-num" style="font-size:16px;color:${selectedPt.failCount > 0 ? '#EF4444' : '#10B981'};">${selectedPt.failCount}</div>
                    <div class="dash-ks-metric-lbl">Needs Support (&lt;75)</div>
                  </div>
                </div>
              ` : `
                <div style="padding:18px 8px;text-align:center;color:var(--text-muted);font-size:13px;">
                  ${selectedPt.applicable
                    ? `No learner ratings recorded yet for <strong>${this.escape(selectedPt.label)}</strong>.`
                    : `${this.escape(chartSubj.subjectName)} is scoped outside ${this.escape(selectedPt.label)}.`}
                </div>
              `}
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${chartSubj.isExternal ? `
                <button type="button" class="btn btn-teal btn-sm" style="width:100%;" onclick="app.navigate('consolidated-grades', '${this.escape(chartSec.id)}')">
                  📑 Edit in Master Grades (All) →
                </button>
              ` : (selectedPt.key === 'final' ? `
                <button type="button" class="btn btn-primary btn-sm" style="width:100%;" onclick="app.navigate('summary', '${this.escape(chartSubj.id)}')">
                  🏆 Open Final Summary →
                </button>
              ` : `
                <button type="button" class="btn btn-primary btn-sm" style="width:100%;" onclick="app.openClassroomTermFromDashboard('${this.escape(chartSubj.id)}', ${Number(selectedPt.key) || 1})">
                  📊 Open ${this.escape(selectedPt.label)} Class Record →
                </button>
              `)}
            </div>
          </div>
        </div>
      </div>
    `;
  },

  renderDashboardView() {
    if (this.selectedAppTheme === 'clean-layout' && this.renderCleanLayoutDashboardView) {
      return this.renderCleanLayoutDashboardView();
    }
    if (this.selectedAppTheme === 'unslop' && this.renderUnslopDashboardView) {
      return this.renderUnslopDashboardView();
    }
    const prof = this.data.teacherProfile || {};
    const appStats = this.getWholeAppKeyStageStats();
    const allSecs = this.data?.sections || [];

    const ksAccentColors = {
      ks1: '#F59E0B',
      ks2: '#10B981',
      ks3: '#0EA5E9',
      ks4: '#6366F1'
    };

    const ksCardsHtml = appStats.byKeyStage.map(bucket => {
      const accent = ksAccentColors[bucket.key] || '#6366F1';
      const isActiveWs = this.activeKeyStage === bucket.key;
      const subjTotal = bucket.classroomsCount + bucket.externalSubjectsCount;

      return `
        <div class="dash-ks-card ${isActiveWs ? 'is-active' : ''}" style="border-top:4px solid ${accent};">
          <div class="dash-ks-card-head">
            <div>
              <div style="font-size:14.5px;font-weight:800;color:var(--text-main);">
                ${this.escape(bucket.meta.shortLabel)}
              </div>
              <div style="font-size:11.5px;color:var(--text-muted);font-weight:600;margin-top:2px;">
                ${this.escape(bucket.meta.desc || bucket.meta.label)}
              </div>
            </div>
            <span style="font-size:11px;font-weight:800;padding:3px 9px;border-radius:999px;background:rgba(148,163,184,0.14);color:var(--text-main);">
              ${bucket.key.toUpperCase()}
            </span>
          </div>

          <div class="dash-ks-metrics">
            <div class="dash-ks-metric-box">
              <div class="dash-ks-metric-num">${bucket.learnersCount}</div>
              <div class="dash-ks-metric-lbl">Learners</div>
            </div>
            <div class="dash-ks-metric-box">
              <div class="dash-ks-metric-num">${bucket.sectionsCount}</div>
              <div class="dash-ks-metric-lbl">Sections</div>
            </div>
            <div class="dash-ks-metric-box">
              <div class="dash-ks-metric-num">${bucket.classroomsCount}</div>
              <div class="dash-ks-metric-lbl">Classrooms${bucket.externalSubjectsCount ? ` (+${bucket.externalSubjectsCount})` : ''}</div>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--text-muted);font-weight:700;">
            <span>👦 ${bucket.maleCount} Male · 👧 ${bucket.femaleCount} Female</span>
            ${subjTotal > 0 ? `<span>📚 ${subjTotal} Subject${subjTotal === 1 ? '' : 's'}</span>` : ''}
          </div>

          <div style="display:flex;gap:6px;flex-wrap:wrap;min-height:24px;align-items:center;">
            ${bucket.sections.length
              ? bucket.sections.slice(0, 4).map(s => `
                  <button type="button" class="dash-subj-pill" style="padding:3px 9px;font-size:11px;" onclick="app.setDashboardChartSection('${this.escape(s.id)}')" title="Plot ${this.escape(s.name)} on the progress graph">
                    🏫 ${this.escape(s.name)}
                  </button>
                `).join('') + (bucket.sections.length > 4 ? `<span style="font-size:11px;color:var(--text-muted);font-weight:700;">+${bucket.sections.length - 4} more</span>` : '')
              : `<span style="font-size:11.5px;color:var(--text-muted);">No sections assigned yet</span>`}
          </div>

          <div style="display:flex;gap:8px;margin-top:auto;padding-top:6px;border-top:1px solid var(--border-soft);">
            <button type="button" class="btn btn-outline btn-xs" style="flex:1;" onclick="app.openKeyStageFromDashboard('${bucket.key}', 'sections')">
              🏫 Sections
            </button>
            <button type="button" class="btn btn-outline btn-xs" style="flex:1;" onclick="app.openKeyStageFromDashboard('${bucket.key}', 'classrooms')">
              📊 Classrooms
            </button>
          </div>
        </div>
      `;
    }).join('');

    return `
      <!-- HERO WELCOME BANNER -->
      <section class="hero-banner">
        <div class="hero-teacher-info">
          <div class="hero-avatar" style="overflow:hidden;">${this.renderAvatar(prof.avatar, 66, '👩‍🏫')}</div>
          <div>
            <div class="hero-greeting">${this.selectedAppTheme === 'unslop' ? `School Year ${this.escape(prof.schoolYear || '2026–2027')} · Overview` : `Welcome back, ${this.escape(prof.name)}! 👋`}</div>
            <div class="hero-meta">
              <span class="hero-pill">${this.selectedAppTheme === 'unslop' ? '' : '🏫 '}${this.escape(prof.schoolName)} (ID: ${this.escape(prof.schoolId || '305412')})</span>
              <span class="hero-pill">${this.selectedAppTheme === 'unslop' ? 'Adviser: ' + this.escape(prof.name) : '📅 S.Y. ' + this.escape(prof.schoolYear)}</span>
              <span class="hero-pill">${this.selectedAppTheme === 'unslop' ? 'K–12 Register' : '🌐 Whole-App K–12 Overview'}</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-outline" style="background:rgba(255,255,255,0.95);border:none;" onclick="app.openTeacherProfileModal()">
            🎨 Profile &amp; App Theme
          </button>
        </div>
      </section>

      <!-- WHOLE-APP TOTALS STRIP -->
      <div class="dash-summary-grid">
        <div class="stat-card">
          <div class="stat-icon">👩‍🎓</div>
          <div class="stat-body">
            <div class="stat-value">${appStats.totalLearners}</div>
            <div class="stat-label">Total Learners (Whole App)</div>
            <div class="stat-delta positive">👦 ${appStats.totalMale} Male · 👧 ${appStats.totalFemale} Female</div>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('all', 'sections')">
          <div class="stat-icon">🏫</div>
          <div class="stat-body">
            <div class="stat-value">${appStats.totalSections}</div>
            <div class="stat-label">Total Sections (K–12)</div>
            <div class="stat-delta positive">Across ${appStats.byKeyStage.filter(b => b.sectionsCount > 0).length} Active Key Stage(s) →</div>
          </div>
        </div>

        <div class="stat-card" style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('all', 'classrooms')">
          <div class="stat-icon">📚</div>
          <div class="stat-body">
            <div class="stat-value">${appStats.totalClassrooms}</div>
            <div class="stat-label">Classrooms / Subjects</div>
            <div class="stat-delta positive">${appStats.totalExternalSubjects ? `+ ${appStats.totalExternalSubjects} External in Master Grades →` : 'Manage in Classrooms tab →'}</div>
          </div>
        </div>
      </div>

      <!-- KEY STAGE BREAKDOWN (KS1–KS4) -->
      <div class="section-header-bar" style="margin-bottom:14px;">
        <div class="section-title-group">
          <h2>🏛️ Whole-App Breakdown by Key Stage</h2>
          <p>Learners, sections, and classrooms/subjects organized by DepEd Key Stages 1–4. Click a section pill to view its progress chart below.</p>
        </div>
      </div>

      <div class="dash-ks-grid">
        ${ksCardsHtml}
      </div>

      <!-- INTERACTIVE SUBJECT PROGRESS LINE GRAPH -->
      ${this.renderDashboardSubjectChartCard(allSecs)}
    `;
  },

  // ==========================================================
  // VIEW 2: ALL SECTIONS MANAGER
  // ==========================================================
  renderSectionsView() {
    if (this.selectedAppTheme === 'clean-layout' && this.renderCleanLayoutSectionsView) {
      return this.renderCleanLayoutSectionsView();
    }
    const visibleSections = this.getFilteredSections();
    const curKsMeta = (window.KEY_STAGES && window.KEY_STAGES[this.activeKeyStage]) || window.KEY_STAGES.all;

    const sectionCardsHtml = visibleSections.length
      ? visibleSections.map(sec => this.renderSectionCardComponent(sec)).join('')
      : `<div class="empty-state" style="grid-column:1/-1;background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">🏫</div>
          <h3>No Sections in ${this.escape(curKsMeta.shortLabel)}</h3>
          <p style="margin:6px 0 16px;">Create your first section for ${this.escape(curKsMeta.shortLabel)} to start adding learners and exporting SF1 & SF2.</p>
          <button class="btn btn-primary" onclick="app.openSectionModal()">➕ Create New Section</button>
        </div>`;

    return `
      <div class="section-header-bar">
        <div class="section-title-group">
          <h2>🏫 Sections, Master Rosters & Official DepEd SF1</h2>
          <p>Supports Key Stages 1–4 (Kinder to Grade 12). Import an existing SF1 (.xls/.xlsx) to create a section or click "🏛️ SF1 (.xlsx)" to export!</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-emerald btn-lg" onclick="app.openSectionModal(null, true)">
            📥 Import SF1 (.xls/.xlsx)
          </button>
          <button class="btn btn-primary btn-lg" onclick="app.openSectionModal()">
            ➕ Create New Section
          </button>
        </div>
      </div>

      ${this.renderKeyStageWorkspaceBar()}

      <div class="sections-grid">
        ${sectionCardsHtml}
      </div>
    `;
  },

  renderSectionCardComponent(sec) {
    const theme = this.getTheme(sec.themeId);
    const learners = sec.learners || [];
    const maleCount = learners.filter(l => l.gender === 'Male').length;
    const femaleCount = learners.filter(l => l.gender === 'Female').length;
    const linkedSubjects = (this.data.classrooms || []).filter(c => c.sectionId === sec.id);
    const ksKey = window.getSectionKeyStage(sec);
    const ksMeta = (window.KEY_STAGES && window.KEY_STAGES[ksKey]) || window.KEY_STAGES.ks3;

    return `
      <div class="section-card">
        <div class="section-card-banner" style="background:${theme.gradient};">
          <div>
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
              <span style="background:rgba(255,255,255,0.24);padding:2px 8px;border-radius:99px;font-size:10px;font-weight:800;letter-spacing:0.04em;">
                ${this.escape(ksMeta.badge)}
              </span>
              ${
                ksKey === 'ks4' && sec.semester
                  ? `<span style="background:rgba(255,255,255,0.24);padding:2px 8px;border-radius:99px;font-size:10px;font-weight:800;">${this.escape(sec.semester)}</span>`
                  : ''
              }
            </div>
            <div class="section-card-title">${this.escape(sec.name)}</div>
            <div class="section-card-sub">
              ${this.escape(sec.gradeLevel)} • S.Y. ${this.escape(sec.schoolYear)}
              ${sec.room ? ` • ${this.escape(sec.room)}` : ''}
            </div>
          </div>
          <div class="section-card-icon">${theme.icon}</div>
        </div>

        <div class="section-card-body">
          <div>
            ${
              ksKey === 'ks4' && sec.trackStrand
                ? `<p style="font-size:12px;color:#1E40AF;font-weight:800;margin-bottom:6px;">🎓 ${this.escape(sec.trackStrand)}${sec.tvlCourse ? ' • ' + this.escape(sec.tvlCourse) : ''}</p>`
                : ''
            }
            ${sec.adviserNote ? `<p style="font-size:13px;color:#475569;font-weight:600;margin-bottom:10px;">📌 ${this.escape(sec.adviserNote)}</p>` : ''}
            <div class="gender-pills" style="margin-bottom:10px;">
              <span class="gender-pill total">👥 ${learners.length} Total</span>
              <span class="gender-pill male">👦 ${maleCount} Male</span>
              <span class="gender-pill female">👧 ${femaleCount} Female</span>
            </div>
            <div style="font-size:12px;color:#64748B;font-weight:700;">
              📚 Linked Subjects: ${linkedSubjects.length ? linkedSubjects.map(c => this.escape(c.subjectName)).join(', ') : 'None yet'}
            </div>
          </div>

          <div class="section-card-actions">
            <div class="card-actions-row">
              <button class="btn btn-primary btn-sm" style="flex:1;" onclick="app.navigate('section-detail', '${sec.id}')">
                📂 Roster (${learners.length})
              </button>
              <button class="btn btn-emerald btn-sm" onclick="app.navigate('consolidated-grades', '${sec.id}')" title="View & Export Consolidated Master Grades across all subjects">
                📑 Master Grades
              </button>
              <button class="btn btn-teal btn-sm" onclick="app.exportOfficialSf1Excel('${sec.id}')" title="Download filled Official DepEd SF1 Excel (.xlsx) Template">
                🏛️ SF1 (.xlsx)
              </button>
              <button class="btn btn-outline btn-sm" onclick="app.navigate('attendance', '${sec.id}')" title="Open Daily Attendance & Official SF2">
                📅 SF2
              </button>
            </div>
            <div class="card-actions-row utility-row">
              <button class="btn btn-outline btn-sm" style="font-size:11px;padding:6px 11px;" title="Bulk Paste Learners" onclick="app.openBulkPasteModal('${sec.id}')">
                📋 Paste Learners
              </button>
              <button class="btn btn-outline btn-sm" style="font-size:11px;padding:6px 11px;" title="Edit Section & SF1 Header Info" onclick="app.openSectionModal('${sec.id}')">
                ✏️ Edit Section
              </button>
              <button class="btn btn-coral btn-sm" style="font-size:11px;padding:6px 11px;" title="Delete this Section and all records" onclick="app.deleteSection('${sec.id}')">
                🗑️ Delete Section
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // ==========================================================
  // VIEW 3: SECTION ROSTER DETAIL (MALE / FEMALE SPLIT)
  // ==========================================================
  renderSectionDetailView() {
    const sec = (this.data.sections || []).find(s => s.id === this.activeSectionId) || this.data.sections[0];
    if (!sec) {
      this.navigate('sections');
      return '';
    }
    this.activeSectionId = sec.id;
    const theme = this.getTheme(sec.themeId);
    const ksKey = window.getSectionKeyStage(sec);
    const ksMeta = (window.KEY_STAGES && window.KEY_STAGES[ksKey]) || window.KEY_STAGES.ks3;

    const males = this.getSortedLearners(sec.learners, 'Male');
    const females = this.getSortedLearners(sec.learners, 'Female');
    const totalCount = (sec.learners || []).length;

    return `
      <!-- TOP BACK BAR -->
      <div style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <button class="btn btn-outline btn-sm" onclick="app.navigate('sections')">
          ⬅️ Back to All Sections
        </button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-cyan btn-sm" style="background:#0284C7;color:#fff;" onclick="app.navigate('aquarium', '${sec.id}')" title="Explore learners as swimming fish in the Virtual Reef">
            🐠 Class Aquarium Reef
          </button>
          <button class="btn btn-emerald btn-sm" onclick="app.navigate('consolidated-grades', '${sec.id}')" title="View Consolidated Master Sheet of Grades">
            📑 Master Grades (All Subjects)
          </button>
          <button class="btn btn-teal btn-sm" onclick="app.exportOfficialSf1Excel('${sec.id}')">
            🏛️ Export Official DepEd SF1 (.xlsx)
          </button>
          <button class="btn btn-primary btn-sm" onclick="app.openClassroomModal(null, '${sec.id}')">
            ➕ Add Subject / Class Record
          </button>
          <button class="btn btn-outline btn-sm" onclick="app.openSectionModal('${sec.id}')">
            ✏️ Edit Section & SF1 Headers
          </button>
          <button class="btn btn-coral btn-sm" onclick="app.deleteSection('${sec.id}')" title="Delete this Section and all associated records">
            🗑️ Delete Section
          </button>
        </div>
      </div>

      <!-- SECTION COLORFUL HEADER -->
      <div class="hero-banner" style="background:${theme.gradient};margin-bottom:20px;padding:24px 28px;">
        <div class="hero-teacher-info">
          <div class="hero-avatar">${theme.icon}</div>
          <div>
            <div class="hero-greeting">${this.escape(sec.name)}</div>
            <div class="hero-meta">
              <span class="hero-pill">🏛️ ${this.escape(ksMeta.shortLabel)}</span>
              <span class="hero-pill">🎓 ${this.escape(sec.gradeLevel)}</span>
              <span class="hero-pill">📅 S.Y. ${this.escape(sec.schoolYear)}</span>
              ${ksKey === 'ks4' && sec.semester ? `<span class="hero-pill">📘 ${this.escape(sec.semester)}</span>` : ''}
              ${ksKey === 'ks4' && sec.trackStrand ? `<span class="hero-pill">🎯 ${this.escape(sec.trackStrand)}</span>` : ''}
              <span class="hero-pill">👥 ${totalCount} Learners (${males.length}M / ${females.length}F)</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-emerald" onclick="app.exportOfficialSf1Excel('${sec.id}')">
            🏛️ Download Official SF1 (.xlsx)
          </button>
          <button class="btn btn-teal" onclick="app.openSectionModal('${sec.id}', true)">
            📥 Import SF1 (.xls/.xlsx)
          </button>
          <button class="btn btn-amber" onclick="app.openLearnerModal(null, 'Male')">
            ➕ Add Learner
          </button>
          <button class="btn btn-outline" style="background:#fff;border:none;color:#1E1B4B;" onclick="app.openBulkPasteModal('${sec.id}')">
            📋 Bulk Paste from Excel/Word
          </button>
        </div>
      </div>

      <!-- ROSTER FILTER & VIEW MODE BAR -->
      <div class="roster-toolbar">
        <div class="search-box">
          <span class="search-box-icon">🔍</span>
          <input
            type="text"
            placeholder="Search learner by Last Name, First Name, or LRN..."
            value="${this.escape(this.rosterSearchQuery)}"
            oninput="app.handleRosterSearch(this.value)"
          />
        </div>

        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <div class="view-toggle">
            <button class="${this.rosterViewMode === 'cards' ? 'active' : ''}" onclick="app.setRosterViewMode('cards')">
              🃏 Playful Cards
            </button>
            <button class="${this.rosterViewMode === 'table' ? 'active' : ''}" onclick="app.setRosterViewMode('table')">
              📋 Official DepEd SF1 Table
            </button>
          </div>
        </div>
      </div>

      <!-- MALE LEARNERS GROUP -->
      <div class="gender-group-box">
        <div class="gender-group-header male-header">
          <span>👦 MALE LEARNERS (${males.length})</span>
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.22);color:#fff;" onclick="app.openLearnerModal(null, 'Male')">
            ➕ Add Male
          </button>
        </div>
        ${this.renderGenderGroupContent(males, 'Male')}
      </div>

      <!-- FEMALE LEARNERS GROUP -->
      <div class="gender-group-box">
        <div class="gender-group-header female-header">
          <span>👧 FEMALE LEARNERS (${females.length})</span>
          <button class="btn btn-sm" style="background:rgba(255,255,255,0.22);color:#fff;" onclick="app.openLearnerModal(null, 'Female')">
            ➕ Add Female
          </button>
        </div>
        ${this.renderGenderGroupContent(females, 'Female')}
      </div>
    `;
  },

  renderGenderGroupContent(learners, gender) {
    if (!learners.length) {
      return `
        <div class="empty-state">
          <p style="font-weight:700;margin-bottom:10px;">No ${gender} learners found in this view.</p>
          <button class="btn btn-outline btn-sm" onclick="app.openLearnerModal(null, '${gender}')">
            ➕ Add ${gender} Learner
          </button>
        </div>
      `;
    }

    if (this.rosterViewMode === 'table') {
      return `
        <div style="overflow-x:auto;">
          <table class="deped-table">
            <thead>
              <tr>
                <th style="width:45px;">No.</th>
                <th style="width:55px;">Photo</th>
                <th style="width:130px;">LRN</th>
                <th>Learner Name (Last, First, Middle)</th>
                <th style="width:105px;">Birth Date</th>
                <th style="width:55px;">Age</th>
                <th>Complete Address (Street, Brgy, City)</th>
                <th>Parents / Guardian & Contact</th>
                <th style="width:100px;">Modality</th>
                <th style="width:100px;text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${learners
                .map(
                  (l, idx) => `
                <tr>
                  <td style="font-weight:800;color:#64748B;">${idx + 1}.</td>
                  <td style="font-size:20px;">${this.renderAvatar(l.avatar, 32, '🧒')}</td>
                  <td style="font-family:monospace;font-weight:700;">${this.escape(l.lrn || '—')}</td>
                  <td style="font-weight:800;color:#1E1B4B;">
                    ${this.escape(l.lastName)}, ${this.escape(l.firstName)}${l.nameExt ? ` ${this.escape(l.nameExt)}` : ''}${l.middleName ? `, ${this.escape(l.middleName)}` : l.middleInitial ? ` ${this.escape(l.middleInitial)}.` : ''}
                  </td>
                  <td style="font-size:12px;font-weight:700;">${this.escape(l.birthDate || '—')}</td>
                  <td style="font-weight:800;text-align:center;">${this.escape(l.age ?? '—')}</td>
                  <td style="font-size:12px;color:#334155;">
                    ${this.escape([l.addressStreet, l.addressBrgy, l.addressCity].filter(Boolean).join(', ') || '—')}
                  </td>
                  <td style="font-size:12px;color:#334155;">
                    <div><strong>F:</strong> ${this.escape(l.fatherName || '—')} | <strong>M:</strong> ${this.escape(l.motherName || '—')}</div>
                    <div style="color:#64748B;font-weight:700;">📞 ${this.escape(l.contactNumber || '—')}</div>
                  </td>
                  <td>
                    <span class="gender-pill total" style="font-size:11px;">${this.escape(l.learningModality || 'Face to Face')}</span>
                  </td>
                  <td style="text-align:right;">
                    <button class="icon-btn" title="Edit Learner & SF1 Info" onclick="app.openLearnerModal('${l.id}')">✏️</button>
                    <button class="icon-btn danger" title="Remove Learner" onclick="app.deleteLearner('${l.id}')">🗑️</button>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    const bgClass = gender === 'Male' ? 'male-bg' : 'female-bg';
    return `
      <div class="learners-cards-grid">
        ${learners
          .map(
            (l, idx) => `
          <div class="learner-card">
            <div class="learner-card-left">
              <div class="learner-avatar ${bgClass}">
                <span class="learner-num-badge">${idx + 1}</span>
                ${this.renderAvatar(l.avatar, 42, '🧒')}
              </div>
              <div style="min-width:0;">
                <div class="learner-name" title="${this.escape(l.lastName)}, ${this.escape(l.firstName)}">
                  ${this.escape(l.lastName)}, ${this.escape(l.firstName)}${l.middleInitial ? ` ${this.escape(l.middleInitial)}.` : ''}
                </div>
                <div class="learner-lrn">LRN: ${this.escape(l.lrn || 'No LRN')}${l.birthDate ? ` • 🎂 ${this.escape(l.birthDate)}` : ''}</div>
              </div>
            </div>
            <div class="learner-actions">
              <button class="icon-btn" title="Edit Learner & Official SF1 Details" onclick="app.openLearnerModal('${l.id}')">✏️</button>
              <button class="icon-btn danger" title="Delete Learner" onclick="app.deleteLearner('${l.id}')">🗑️</button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  },

  // ==========================================================
  // VIEW 4: CLASSROOMS & CLASS RECORDS LIST (BITE 2)
  // ==========================================================
  renderClassroomsView() {
    if (this.selectedAppTheme === 'clean-layout' && this.renderCleanLayoutClassroomsView) {
      return this.renderCleanLayoutClassroomsView();
    }
    const visibleClassrooms = this.getFilteredClassrooms();
    const curKsMeta = (window.KEY_STAGES && window.KEY_STAGES[this.activeKeyStage]) || window.KEY_STAGES.all;

    const cardsHtml = visibleClassrooms.length
      ? visibleClassrooms.map(cls => this.renderClassroomCardComponent(cls)).join('')
      : `<div class="empty-state" style="grid-column:1/-1;background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">📊</div>
          <h3>No Classrooms in ${this.escape(curKsMeta.shortLabel)} Yet!</h3>
          <p style="margin:6px 0 16px;">Create your first Classroom/Subject linked to a Section to start encoding grades.</p>
          <button class="btn btn-teal" onclick="app.openClassroomModal()">➕ Create Classroom / Subject</button>
        </div>`;

    return `
      <div class="section-header-bar">
        <div class="section-title-group">
          <h2>📊 Classrooms & Official Trimester E-Class Records</h2>
          <p>Supports SHS (Key Stage 4) & JHS (Key Stage 3) Trimester format. Import or export your official DepEd E-Class Record (.xlsx) in 1 click!</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-emerald btn-lg" onclick="app.openClassroomModal(null, null, true)">
            📥 Import Official E-Class Record (.xlsx)
          </button>
          <button class="btn btn-teal btn-lg" onclick="app.openClassroomModal()">
            ➕ Create Classroom / Subject
          </button>
        </div>
      </div>

      ${this.renderKeyStageWorkspaceBar()}

      <div class="sections-grid">
        ${cardsHtml}
      </div>
    `;
  },

  renderClassroomCardComponent(cls) {
    const theme = this.getTheme(cls.themeId || 'teal');
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const learners = sec ? sec.learners || [] : [];
    const w = cls.weights || { ww: 25, pt: 40, st: 20, te: 15 };
    const ksKey = sec ? window.getSectionKeyStage(sec) : 'ks3';
    const ksMeta = (window.KEY_STAGES && window.KEY_STAGES[ksKey]) || window.KEY_STAGES.ks3;
    const lessons = Array.isArray(cls.lessonLogs) ? cls.lessonLogs : [];
    const doneLessons = lessons.filter(l => l.done).length;

    return `
      <div class="section-card">
        <div class="section-card-banner" style="background:${theme.gradient};">
          <div>
            <div style="margin-bottom:4px;display:flex;gap:4px;flex-wrap:wrap;">
              <span style="background:rgba(255,255,255,0.24);padding:2px 8px;border-radius:99px;font-size:10px;font-weight:800;">
                ${this.escape(ksMeta.badge)}
              </span>
              <span style="background:rgba(255,255,255,0.28);padding:2px 8px;border-radius:99px;font-size:10px;font-weight:800;">
                ⏱️ ${cls.termScope && cls.termScope !== 'all' ? `Term ${cls.termScope} Only` : 'All Terms'}
              </span>
            </div>
            <div class="section-card-title">${this.escape(cls.subjectName)}</div>
            <div class="section-card-sub">
              🏫 ${sec ? this.escape(sec.name) : 'Unlinked Section'}
              ${cls.schedule ? ` • ⏰ ${this.escape(cls.schedule)}` : ''}
            </div>
          </div>
          <div class="section-card-icon">📊</div>
        </div>

        <div class="section-card-body">
          <div>
            <div class="gender-pills" style="margin-bottom:10px;">
              <span class="gender-pill total">👥 ${learners.length} Learners</span>
              <span class="gender-pill" style="background:#EFF6FF;color:#1D4ED8;font-weight:800;">
                📖 Lessons: ${doneLessons}/${lessons.length} Done
              </span>
              <span class="gender-pill" style="background:#ECFDF5;color:#047857;">
                ${
                  cls.useTransmutation
                    ? cls.transmutationMode === 'sshs_trimester'
                      ? '✨ Trimester ECR (70=75 • A–E)'
                      : '✨ DepEd Transmuted (60=75)'
                    : '📏 Raw Weighted %'
                }
              </span>
            </div>

            <div style="background:#F8FAFC;border:1.5px solid #E2E8F0;border-radius:12px;padding:8px 10px;font-size:11px;font-weight:800;color:#475569;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">
              <span style="color:#6C3CE9;">📝 WW: ${w.ww}%</span>
              <span style="color:#00A3B4;">🎨 PT: ${w.pt}%</span>
              <span style="color:#D97706;">🧪 ST: ${w.st}%</span>
              <span style="color:#E11D48;">🏆 TE: ${w.te}%</span>
            </div>
          </div>

          <div class="section-card-actions">
            <div class="card-actions-row">
              <button class="btn btn-teal btn-sm" style="flex:1;" onclick="app.openClassroomTab('${cls.id}', 'grades')">
                📊 Class Record
              </button>
              <button class="btn btn-primary btn-sm" onclick="app.openClassroomTab('${cls.id}', 'lessons')" title="Open Lesson Log & Learning Tracker">
                📖 Lesson Log
              </button>
              <button class="btn btn-amber btn-sm" onclick="app.navigate('summary', '${cls.id}')" title="View Term 1-3 Summary, Honors & Export">
                🏆 Summary
              </button>
            </div>
            <div class="card-actions-row utility-row">
              <button class="btn btn-emerald btn-sm" style="font-size:11px;padding:6px 11px;" onclick="app.exportOfficialEcrExcel('${cls.id}')" title="Download filled Official DepEd Trimester E-Class Record (.xlsx)">
                🏛️ ECR (.xlsx)
              </button>
              <button class="btn btn-outline btn-sm" style="font-size:11px;padding:6px 11px;" title="Edit Subject & Weights" onclick="app.openClassroomModal('${cls.id}')">
                ⚙️ Edit Subject
              </button>
              <button class="btn btn-coral btn-sm" style="font-size:11px;padding:6px 11px;" title="Delete Classroom" onclick="app.deleteClassroom('${cls.id}')">
                🗑️ Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // ==========================================================
  // VIEW 5: INTERACTIVE 3-TERM CLASS RECORD TABLE (BITE 2)
  // ==========================================================
  getTermRecord(cls, termNum) {
    if (!cls.terms) cls.terms = {};
    if (!cls.terms[termNum]) {
      cls.terms[termNum] = window.createDefaultTermRecord(true);
    }
    return cls.terms[termNum];
  },

  computeLearnerTermStats(cls, termRec, learnerId) {
    const allScores = termRec.scores || {};
    const scores = allScores[learnerId] || {};
    const weights = cls.weights || { ww: 25, pt: 40, st: 20, te: 15 };
    const compResults = {};
    let initialGrade = 0;

    // Check which assessment items have at least one learner score in this term
    const itemHasAnyScore = itemId =>
      Object.values(allScores).some(sMap => {
        const v = sMap && sMap[itemId];
        return v !== '' && v !== undefined && v !== null && !isNaN(v);
      });

    ['ww', 'pt', 'st', 'te'].forEach(compKey => {
      const items = (termRec[compKey] && termRec[compKey].items) || [];
      const activeItems = items.filter(it => it.hasExplicitHps === true || itemHasAnyScore(it.id));
      const itemsToSumHps = activeItems.length > 0 ? activeItems : items;

      let totalHps = 0;
      let totalScore = 0;
      let scoredCount = 0;

      items.forEach(item => {
        const raw = scores[item.id];
        if (raw !== '' && raw !== undefined && raw !== null && !isNaN(raw)) {
          totalScore += Number(raw);
          scoredCount++;
        }
      });

      itemsToSumHps.forEach(item => {
        totalHps += Number(item.hps) || 0;
      });

      const ps = totalHps > 0 && scoredCount > 0 ? (totalScore / totalHps) * 100 : 0;
      const weight = Number(weights[compKey]) || 0;
      const ws = (ps * weight) / 100;

      compResults[compKey] = {
        totalScore,
        totalHps,
        ps,
        ws,
        weight,
        scoredCount
      };
    });

    // In Official Trimester E-Class Record mode, SA1+SA2 (st) and TE (te) share a combined 30% (or st+te) bucket (SUM(T:V)/SUM($T$11:$V$11))
    if (cls.combineStTe || (compResults.st.scoredCount > 0 && compResults.te.scoredCount === 0)) {
      const combinedWeight = (Number(weights.st) || 0) + (Number(weights.te) || 0);
      const stActive = compResults.st.scoredCount > 0;
      const teActive = compResults.te.scoredCount > 0;
      const combScore = (stActive ? compResults.st.totalScore : 0) + (teActive ? compResults.te.totalScore : 0);
      const combHps = (stActive ? compResults.st.totalHps : 0) + (teActive ? compResults.te.totalHps : 0);
      const combPs = combHps > 0 ? (combScore / combHps) * 100 : 0;
      const combWs = (combPs * combinedWeight) / 100;

      if (stActive && !teActive) {
        compResults.st.ps = combPs;
        compResults.st.ws = combWs;
        compResults.te.ws = 0;
      } else if (stActive && teActive && cls.combineStTe) {
        const stShare = compResults.st.totalHps / combHps;
        compResults.st.ws = combWs * stShare;
        compResults.te.ws = combWs * (1 - stShare);
      }
    }

    ['ww', 'pt', 'st', 'te'].forEach(compKey => {
      initialGrade += compResults[compKey].ws;
    });

    const transFn =
      cls.transmutationMode === 'sshs_trimester' && window.transmuteSshsTrimesterGrade
        ? window.transmuteSshsTrimesterGrade
        : window.transmuteDepEdGrade;

    const termGrade = cls.useTransmutation
      ? transFn(initialGrade)
      : Math.round(initialGrade);

    let badge = { label: '✅ Passed', cls: 'passed' };
    if (cls.transmutationMode === 'sshs_trimester' && window.getEcrLetterAndDescriptor) {
      const { letter, descriptor } = window.getEcrLetterAndDescriptor(termGrade);
      if (termGrade >= 90) badge = { label: `🏆 ${letter} • ${descriptor}`, cls: 'highest-honors' };
      else if (termGrade >= 80) badge = { label: `🥇 ${letter} • ${descriptor}`, cls: 'high-honors' };
      else if (termGrade >= 75) badge = { label: `✅ ${letter} • ${descriptor}`, cls: 'passed' };
      else badge = { label: `⚠️ ${letter} • ${descriptor}`, cls: 'at-risk' };
    } else {
      if (termGrade >= 98) badge = { label: '🏆 Highest Honors', cls: 'highest-honors' };
      else if (termGrade >= 95) badge = { label: '🥇 High Honors', cls: 'high-honors' };
      else if (termGrade >= 90) badge = { label: '🎖️ With Honors', cls: 'honors' };
      else if (termGrade < 75) badge = { label: '⚠️ At-Risk (<75)', cls: 'at-risk' };
    }

    return {
      comp: compResults,
      initialGrade,
      termGrade,
      badge
    };
  },

  setClassroomDetailTab(tab) {
    const allowedTabs = ['grades', 'rubric', 'lessons', 'schedule'];
    this.classroomDetailTab = allowedTabs.includes(tab) ? tab : 'grades';
    this.editingLessonId = null;
    this.render();
  },

  openClassroomTab(clsId, tab) {
    const allowedTabs = ['grades', 'rubric', 'lessons', 'schedule'];
    this.activeClassroomId = clsId;
    this.classroomDetailTab = allowedTabs.includes(tab) ? tab : 'grades';
    this.editingLessonId = null;
    this.navigate('classroom-detail', clsId);
  },

  setLessonFilterTerm(termVal) {
    this.lessonFilterTerm = termVal;
    this.render();
  },

  setLessonFilterStatus(statusVal) {
    this.lessonFilterStatus = statusVal;
    this.render();
  },

  saveLessonLogEntry(e, clsId) {
    e.preventDefault();
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls) return;
    if (!Array.isArray(cls.lessonLogs)) cls.lessonLogs = [];

    const titleEl = document.getElementById('lessonTitleInput');
    const termEl = document.getElementById('lessonTermInput');
    const dateEl = document.getElementById('lessonDateInput');
    const compEl = document.getElementById('lessonCompetencyInput');
    const notesEl = document.getElementById('lessonNotesInput');

    const title = titleEl ? titleEl.value.trim() : '';
    if (!title) {
      alert('Please enter a Lesson Title or Topic.');
      return;
    }

    const term = Number(termEl ? termEl.value : this.activeTerm) || 1;
    const targetDate = dateEl ? dateEl.value : this.attendanceDate;
    const competency = compEl ? compEl.value.trim() : '';
    const notes = notesEl ? notesEl.value.trim() : '';

    if (this.editingLessonId) {
      const existing = cls.lessonLogs.find(l => l.id === this.editingLessonId);
      if (existing) {
        existing.title = title;
        existing.term = term;
        existing.targetDate = targetDate;
        existing.competency = competency;
        existing.notes = notes;
      }
      this.editingLessonId = null;
      this.saveData('✏️ Updated lesson plan note!');
    } else {
      cls.lessonLogs.push({
        id: 'les-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        term,
        title,
        competency,
        notes,
        targetDate,
        done: false,
        completedAt: null
      });
      this.saveData('📖 Added new lesson note to tracker!');
    }
    this.render();
  },

  toggleLessonLogDone(clsId, lessonId) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls || !Array.isArray(cls.lessonLogs)) return;
    const item = cls.lessonLogs.find(l => l.id === lessonId);
    if (!item) return;
    item.done = !item.done;
    item.completedAt = item.done ? new Date().toISOString().slice(0, 10) : null;
    this.saveData(item.done ? `✅ Marked "${item.title}" as Done / Taught!` : `⏳ Reopened "${item.title}" as Pending.`);
    this.render();
  },

  editLessonLogEntry(clsId, lessonId) {
    this.editingLessonId = lessonId;
    this.render();
    setTimeout(() => {
      const el = document.getElementById('lessonTitleInput');
      if (el) el.focus();
    }, 50);
  },

  cancelEditLessonLog() {
    this.editingLessonId = null;
    this.render();
  },

  recordDeletionTombstone(category, ids) {
    if (!this.data || !category) return;
    if (!this.data.deletedIds || typeof this.data.deletedIds !== 'object') {
      this.data.deletedIds = {};
    }
    if (!this.data.deletedIds[category] || typeof this.data.deletedIds[category] !== 'object') {
      this.data.deletedIds[category] = {};
    }
    const list = Array.isArray(ids) ? ids : [ids];
    const nowIso = new Date().toISOString();
    list.forEach(id => {
      if (id != null && String(id).trim()) {
        this.data.deletedIds[category][String(id)] = nowIso;
      }
    });
  },

  deleteLessonLogEntry(clsId, lessonId) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls || !Array.isArray(cls.lessonLogs)) return;
    const item = cls.lessonLogs.find(l => l.id === lessonId);
    if (!confirm(`Delete lesson note "${item ? item.title : 'this lesson'}"?`)) return;
    cls.lessonLogs = cls.lessonLogs.filter(l => l.id !== lessonId);
    this.recordDeletionTombstone('lessonLogs', lessonId);
    if (this.editingLessonId === lessonId) this.editingLessonId = null;
    this.saveData('🗑️ Deleted lesson note.');
    this.render();
  },

  renderClassroomLessonLogSection(cls, sec) {
    if (!Array.isArray(cls.lessonLogs)) cls.lessonLogs = [];
    const allLessons = cls.lessonLogs;
    const totalCount = allLessons.length;
    const doneCount = allLessons.filter(l => l.done).length;
    const pendingCount = totalCount - doneCount;
    const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

    const editingItem = this.editingLessonId
      ? allLessons.find(l => l.id === this.editingLessonId)
      : null;

    const filteredLessons = allLessons.filter(l => {
      if (this.lessonFilterTerm !== 'all' && String(l.term || 1) !== String(this.lessonFilterTerm)) {
        return false;
      }
      if (this.lessonFilterStatus === 'done' && !l.done) return false;
      if (this.lessonFilterStatus === 'pending' && l.done) return false;
      return true;
    });

    return `
      <!-- LESSON PROGRESS OVERVIEW CARD -->
      <div class="lesson-log-progress-card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
          <div>
            <h3 style="font-size:20px;margin:0 0 4px;">📖 Lesson Log &amp; Learning Pacing Tracker</h3>
            <p style="font-size:13px;color:var(--text-muted);margin:0;">
              Plan your lessons for <strong>${this.escape(cls.subjectName)}</strong> (${sec ? this.escape(sec.name) : 'Section'}), add teaching notes, and check them off as taught!
            </p>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            <span class="gender-pill" style="background:#ECFDF5;color:#047857;font-weight:800;">
              ✅ Taught / Done: ${doneCount}
            </span>
            <span class="gender-pill" style="background:#FEF3C7;color:#B45309;font-weight:800;">
              ⏳ Upcoming / To Teach: ${pendingCount}
            </span>
            <span class="gender-pill total" style="font-weight:900;">
              📊 Completion: ${pct}% (${doneCount}/${totalCount})
            </span>
          </div>
        </div>
        <div class="lesson-progress-bar-outer">
          <div class="lesson-progress-bar-inner" style="width:${pct}%;"></div>
        </div>
      </div>

      <!-- ADD / EDIT LESSON LOG FORM -->
      <div class="gender-group-box no-print" style="padding:20px 24px;margin-bottom:20px;">
        <h3 style="font-size:18px;margin-bottom:12px;">
          ${editingItem ? '✏️ Edit Lesson Plan Note' : '➕ Add New Lesson / Topic to Teach'}
        </h3>
        <form onsubmit="app.saveLessonLogEntry(event, '${cls.id}')">
          <div class="form-grid" style="grid-template-columns:2fr 1fr 1fr;gap:12px;">
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Lesson Title / Topic *</label>
              <input
                type="text"
                id="lessonTitleInput"
                class="form-input"
                required
                placeholder="e.g., Lesson 4: Solving Quadratic Equations by Factoring"
                value="${editingItem ? this.escape(editingItem.title) : ''}"
              />
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Term / Quarter</label>
              <select id="lessonTermInput" class="form-select">
                <option value="1" ${(editingItem ? editingItem.term : this.activeTerm) === 1 ? 'selected' : ''}>📘 Term 1</option>
                <option value="2" ${(editingItem ? editingItem.term : this.activeTerm) === 2 ? 'selected' : ''}>📗 Term 2</option>
                <option value="3" ${(editingItem ? editingItem.term : this.activeTerm) === 3 ? 'selected' : ''}>📙 Term 3</option>
              </select>
            </div>
            <div class="form-group" style="margin-bottom:10px;">
              <label class="form-label">Target Teaching Date</label>
              <input
                type="date"
                id="lessonDateInput"
                class="form-input"
                value="${this.escape(editingItem ? editingItem.targetDate || this.attendanceDate : this.attendanceDate)}"
              />
            </div>
          </div>

          <div class="form-grid" style="grid-template-columns:1fr 2fr;gap:12px;">
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label">MELC / Learning Competency Code (Optional)</label>
              <input
                type="text"
                id="lessonCompetencyInput"
                class="form-input"
                placeholder="e.g., M9AL-Ia-b-1 / Week 3"
                value="${editingItem ? this.escape(editingItem.competency || '') : ''}"
              />
            </div>
            <div class="form-group" style="margin-bottom:12px;">
              <label class="form-label">Lesson Notes, Activities &amp; Reminders</label>
              <input
                type="text"
                id="lessonNotesInput"
                class="form-input"
                placeholder="e.g., Bring graphing paper, group board work, give 10-item formative quiz after discussion..."
                value="${editingItem ? this.escape(editingItem.notes || '') : ''}"
              />
            </div>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            ${
              editingItem
                ? `<button type="button" class="btn btn-outline btn-sm" onclick="app.cancelEditLessonLog()">Cancel Edit</button>`
                : ''
            }
            <button type="submit" class="btn btn-primary btn-sm">
              ${editingItem ? '💾 Update Lesson Note' : '➕ Add to Lesson Log'}
            </button>
          </div>
        </form>
      </div>

      <!-- FILTER BAR FOR LESSONS -->
      <div class="comp-filter-bar no-print" style="margin-bottom:16px;">
        <div class="comp-pills">
          <button class="comp-pill ${this.lessonFilterTerm === 'all' ? 'active-all' : ''}" onclick="app.setLessonFilterTerm('all')">
            🌈 All Terms (${allLessons.length})
          </button>
          <button class="comp-pill ${String(this.lessonFilterTerm) === '1' ? 'active-ww' : ''}" onclick="app.setLessonFilterTerm('1')">
            📘 Term 1 (${allLessons.filter(l => (l.term || 1) === 1).length})
          </button>
          <button class="comp-pill ${String(this.lessonFilterTerm) === '2' ? 'active-pt' : ''}" onclick="app.setLessonFilterTerm('2')">
            📗 Term 2 (${allLessons.filter(l => l.term === 2).length})
          </button>
          <button class="comp-pill ${String(this.lessonFilterTerm) === '3' ? 'active-st' : ''}" onclick="app.setLessonFilterTerm('3')">
            📙 Term 3 (${allLessons.filter(l => l.term === 3).length})
          </button>
        </div>

        <div class="comp-pills">
          <button class="comp-pill ${this.lessonFilterStatus === 'all' ? 'active-all' : ''}" onclick="app.setLessonFilterStatus('all')">
            📋 All Status
          </button>
          <button class="comp-pill ${this.lessonFilterStatus === 'pending' ? 'active-st' : ''}" onclick="app.setLessonFilterStatus('pending')">
            ⏳ To Teach (${pendingCount})
          </button>
          <button class="comp-pill ${this.lessonFilterStatus === 'done' ? 'active-pt' : ''}" onclick="app.setLessonFilterStatus('done')">
            ✅ Taught / Done (${doneCount})
          </button>
        </div>
      </div>

      <!-- LESSON CHECKLIST CARDS -->
      <div>
        ${
          filteredLessons.length
            ? filteredLessons
                .map(item => {
                  const isDone = !!item.done;
                  return `
                    <div class="lesson-item-card ${isDone ? 'is-done' : ''}">
                      <button
                        type="button"
                        class="lesson-check-btn ${isDone ? 'checked' : ''}"
                        title="${isDone ? 'Click to mark as Pending' : 'Click to mark as Taught / Done'}"
                        onclick="app.toggleLessonLogDone('${cls.id}', '${item.id}')"
                      >
                        ${isDone ? '✓' : ''}
                      </button>

                      <div style="flex:1;min-width:0;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                          <span class="lesson-title-text" style="font-weight:800;font-size:16px;color:var(--text-primary);">
                            ${this.escape(item.title)}
                          </span>
                          <span class="grade-badge ${isDone ? 'passed' : 'honors'}" style="font-size:11px;">
                            ${isDone ? `✅ Taught ${item.completedAt ? '(' + this.escape(item.completedAt) + ')' : ''}` : '⏳ To Teach'}
                          </span>
                          <span class="gender-pill" style="font-size:11px;padding:2px 8px;background:#EEF2FF;color:#3730A3;">
                            📘 Term ${item.term || 1}
                          </span>
                          ${
                            item.competency
                              ? `<span class="gender-pill" style="font-size:11px;padding:2px 8px;background:#F3E8FF;color:#6B21A8;">🎯 ${this.escape(item.competency)}</span>`
                              : ''
                          }
                          ${
                            item.targetDate
                              ? `<span style="font-size:12px;font-weight:700;color:var(--text-muted);">📅 Target: ${this.escape(item.targetDate)}</span>`
                              : ''
                          }
                        </div>
                        ${
                          item.notes
                            ? `<p style="font-size:13.5px;color:var(--text-secondary);margin:4px 0 0;line-height:1.45;">📝 ${this.escape(item.notes)}</p>`
                            : ''
                        }
                      </div>

                      <div class="no-print" style="display:flex;gap:6px;align-items:center;flex-shrink:0;">
                        <button
                          type="button"
                          class="btn btn-sm ${isDone ? 'btn-outline' : 'btn-emerald'}"
                          style="font-size:11.5px;padding:6px 10px;"
                          onclick="app.toggleLessonLogDone('${cls.id}', '${item.id}')"
                        >
                          ${isDone ? '↩️ Undo' : '✅ Mark Done'}
                        </button>
                        <button
                          type="button"
                          class="icon-btn"
                          title="Edit Lesson Note"
                          onclick="app.editLessonLogEntry('${cls.id}', '${item.id}')"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          class="icon-btn danger"
                          title="Delete Lesson Note"
                          onclick="app.deleteLessonLogEntry('${cls.id}', '${item.id}')"
                        >
                          🗑️
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('')
            : `<div class="empty-state" style="background:var(--bg-card);border-radius:20px;border:2px dashed var(--border-color);padding:36px;">
                <div class="empty-state-icon">📖</div>
                <h3>No Lesson Notes Found</h3>
                <p>Use the form above to add lessons, topics, and teaching reminders for ${this.escape(cls.subjectName)}!</p>
              </div>`
        }
      </div>
    `;
  },

  renderClassroomDetailView() {
    const cls =
      (this.data.classrooms || []).find(c => c.id === this.activeClassroomId) ||
      this.data.classrooms[0];
    if (!cls) {
      this.navigate('classrooms');
      return '';
    }
    this.activeClassroomId = cls.id;
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const theme = this.getTheme(cls.themeId || 'teal');
    const termRec = this.getTermRecord(cls, this.activeTerm);
    const weights = cls.weights || { ww: 25, pt: 40, st: 20, te: 15 };

    const allLearners = sec ? sec.learners || [] : [];
    const males = this.getSortedLearners(allLearners, 'Male');
    const females = this.getSortedLearners(allLearners, 'Female');

    const lessons = Array.isArray(cls.lessonLogs) ? cls.lessonLogs : [];
    const doneLessons = lessons.filter(l => l.done).length;

    // Compute class summary stats for active term
    let honorsCount = 0;
    let passedCount = 0;
    let atRiskCount = 0;
    let gradeSum = 0;
    allLearners.forEach(l => {
      const st = this.computeLearnerTermStats(cls, termRec, l.id);
      gradeSum += st.termGrade;
      if (st.termGrade >= 90) honorsCount++;
      if (st.termGrade >= 75) passedCount++;
      else atRiskCount++;
    });
    const classAvg = allLearners.length ? (gradeSum / allLearners.length).toFixed(1) : '—';

    return `
      <!-- TOP NAVIGATION BAR -->
      <div class="no-print" style="margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="app.navigate('classrooms')">
            ⬅️ All Classrooms
          </button>
          ${
            sec
              ? `<button class="btn btn-outline btn-sm" onclick="app.navigate('section-detail', '${sec.id}')">
                  👥 Manage ${this.escape(sec.name)} Roster (${allLearners.length})
                </button>`
              : ''
          }
          <button class="btn btn-amber btn-sm" onclick="app.navigate('summary', '${cls.id}')">
            🏆 View Term 1–3 Summary & Exports
          </button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-emerald btn-sm" onclick="app.exportOfficialEcrExcel('${cls.id}')" title="Export all 3 Terms into your Official DepEd Trimester E-Class Record (.xlsx) Template">
            🏛️ Export Official E-Class Record (.xlsx)
          </button>
          <button class="btn btn-pink btn-sm" style="background:#BE185D;color:#fff;border:none;font-weight:800;" onclick="app.navigate('scanner', '${cls.id}')" title="Scan bubble sheets &amp; calculate MPS for ${this.escape(cls.subjectName)}">
            📷 Yes-Assess
          </button>
          <button class="btn btn-teal btn-sm" onclick="app.openClassroomModal('${cls.id}', null, true)" title="Import scores & learners from an Official E-Class Record (.xlsx)">
            📥 Import Official ECR (.xlsx)
          </button>
          <button class="btn btn-outline btn-sm" onclick="app.exportTermRecordCsv('${cls.id}', ${this.activeTerm})">
            📥 Term ${this.activeTerm} CSV
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.print()">
            🖨️ Print Sheet
          </button>
          <button class="btn btn-outline btn-sm" onclick="app.fillSampleScoresForActiveTerm()">
            🎲 Auto-Fill Sample
          </button>
          <button class="btn btn-outline btn-sm" onclick="app.clearScoresForActiveTerm()">
            🧹 Clear Term ${this.activeTerm}
          </button>
          <button class="btn btn-primary btn-sm" onclick="app.openClassroomModal('${cls.id}')">
            ⚙️ Edit Weights
          </button>
        </div>
      </div>

      <!-- SUBJECT HERO BANNER -->
      <div class="hero-banner" style="background:${theme.gradient};margin-bottom:18px;padding:22px 26px;">
        <div class="hero-teacher-info">
          <div class="hero-avatar">📊</div>
          <div>
            <div class="hero-greeting">${this.escape(cls.subjectName)}</div>
            <div class="hero-meta">
              <span class="hero-pill">🏫 ${sec ? this.escape(sec.name) : 'No Section'}</span>
              ${cls.schedule ? `<span class="hero-pill">⏰ ${this.escape(cls.schedule)}</span>` : ''}
              <span class="hero-pill">⚖️ WW ${weights.ww}% • PT ${weights.pt}% • ST ${weights.st}% • TE ${weights.te}%</span>
              <span class="hero-pill" style="cursor:pointer;" onclick="app.toggleClassroomTransmutation('${cls.id}')" title="Click to toggle DepEd Transmutation ON/OFF">
                ${cls.useTransmutation ? '✨ DepEd Transmutation: ON (Click to Toggle)' : '📏 DepEd Transmutation: OFF (Click to Toggle)'}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- CLASSROOM MODE SWITCHER: E-CLASS RECORD VS LESSON LOG VS RUBRIC VS DLL SCHEDULE -->
      <div class="classroom-mode-switcher no-print">
        <div class="classroom-mode-tabs" style="flex-wrap:wrap;">
          <button
            type="button"
            class="classroom-mode-btn ${!['lessons', 'rubric', 'schedule'].includes(this.classroomDetailTab) ? 'active' : ''}"
            onclick="app.setClassroomDetailTab('grades')"
          >
            📊 E-Class Record &amp; Grading Sheet
          </button>
          <button
            type="button"
            class="classroom-mode-btn ${this.classroomDetailTab === 'rubric' ? 'active' : ''}"
            onclick="app.setClassroomDetailTab('rubric')"
          >
            📋 PT Rubric Builder &amp; Grader
          </button>
          <button
            type="button"
            class="classroom-mode-btn ${this.classroomDetailTab === 'lessons' ? 'active' : ''}"
            onclick="app.setClassroomDetailTab('lessons')"
          >
            📖 Lesson Log (${doneLessons}/${lessons.length} Done)
          </button>
          <button
            type="button"
            class="classroom-mode-btn ${this.classroomDetailTab === 'schedule' ? 'active' : ''}"
            onclick="app.setClassroomDetailTab('schedule')"
          >
            🗓️ DLL Weekly Schedule
          </button>
        </div>
        <div style="font-size:12px;font-weight:700;color:var(--text-muted);">
          ${
            this.classroomDetailTab === 'lessons'
              ? '✨ Check off lessons as you teach them to stay on track!'
              : this.classroomDetailTab === 'rubric'
              ? '🎯 Grade Performance Tasks by rubric criteria and push totals straight into the E-Class Record!'
              : this.classroomDetailTab === 'schedule'
              ? '🗓️ Manage your Mon–Fri DLL schedule and send competencies directly to your Lesson Log!'
              : '📌 Student names stay pinned on the left while scrolling scores horizontally.'
          }
        </div>
      </div>

      ${
        this.classroomDetailTab === 'lessons'
          ? this.renderClassroomLessonLogSection(cls, sec)
          : this.classroomDetailTab === 'rubric'
          ? (this.renderClassroomRubricSection ? this.renderClassroomRubricSection(cls, sec) : '')
          : this.classroomDetailTab === 'schedule'
          ? (this.renderClassroomDllScheduleSection ? this.renderClassroomDllScheduleSection(cls, sec) : '')
          : `
      <!-- TERM SWITCHER + LIVE TERM SUMMARY PILLS -->
      <div class="term-tabs-bar">
        <div class="term-pills">
          <button class="term-pill-btn ${this.activeTerm === 1 ? 'active' : ''}" onclick="app.setActiveTerm(1)">
            📘 Term 1
          </button>
          <button class="term-pill-btn ${this.activeTerm === 2 ? 'active' : ''}" onclick="app.setActiveTerm(2)">
            📗 Term 2
          </button>
          <button class="term-pill-btn ${this.activeTerm === 3 ? 'active' : ''}" onclick="app.setActiveTerm(3)">
            📙 Term 3
          </button>
        </div>

        <div class="gender-pills">
          <span class="gender-pill total" id="summary-avg-pill">📈 Term ${this.activeTerm} Avg: ${classAvg}</span>
          <span class="gender-pill" style="background:#FEF3C7;color:#92400E;" id="summary-honors-pill">🎖️ Honors (90+): ${honorsCount}</span>
          <span class="gender-pill" style="background:#DCFCE7;color:#166534;" id="summary-passed-pill">✅ Passing: ${passedCount}</span>
          <span class="gender-pill" style="background:#FEE2E2;color:#991B1B;" id="summary-risk-pill">⚠️ At-Risk (<75): ${atRiskCount}</span>
        </div>
      </div>

      <!-- COMPONENT FILTER PILLS -->
      <div class="comp-filter-bar">
        <div class="comp-pills">
          <button class="comp-pill ${this.activeCompFilter === 'all' ? 'active-all' : ''}" onclick="app.setCompFilter('all')">
            🌈 All Components (Full Record)
          </button>
          <button class="comp-pill ${this.activeCompFilter === 'ww' ? 'active-ww' : ''}" onclick="app.setCompFilter('ww')">
            📝 Written Works (${weights.ww}%)
          </button>
          <button class="comp-pill ${this.activeCompFilter === 'pt' ? 'active-pt' : ''}" onclick="app.setCompFilter('pt')">
            🎨 Performance Tasks (${weights.pt}%)
          </button>
          <button class="comp-pill ${this.activeCompFilter === 'st' ? 'active-st' : ''}" onclick="app.setCompFilter('st')">
            🧪 Summative Tests (${weights.st}%)
          </button>
          <button class="comp-pill ${this.activeCompFilter === 'te' ? 'active-te' : ''}" onclick="app.setCompFilter('te')">
            🏆 Term Exam (${weights.te}%)
          </button>
        </div>

        <div style="font-size:12px;color:#64748B;font-weight:700;">
          💡 Tip: Click <strong>+</strong> / <strong>−</strong> in any colored header to add/remove columns, or type scores to auto-compute!
        </div>
      </div>

      <!-- INTERACTIVE E-CLASS RECORD SPREADSHEET -->
      ${this.renderClassRecordSpreadsheet(cls, termRec, males, females)}
      `
      }
    `;
  },

  getVisibleCompKeys() {
    if (this.activeCompFilter === 'all') return ['ww', 'pt', 'st', 'te'];
    return [this.activeCompFilter];
  },

  bindClassRecordScrollListeners() {
    if (this._crScrollBound) return;
    this._crScrollBound = true;

    const mainEl = document.getElementById('mainContent');
    if (mainEl) {
      mainEl.addEventListener(
        'scroll',
        () => {
          if (this.currentView === 'classroom-detail') {
            this.updateClassRecordVerticalSticky();
          }
        },
        { passive: true }
      );
    }

    window.addEventListener(
      'scroll',
      () => {
        if (this.currentView === 'classroom-detail') {
          this.updateClassRecordVerticalSticky();
        }
      },
      { passive: true }
    );

    window.addEventListener(
      'resize',
      () => {
        if (this.currentView === 'classroom-detail') {
          this.initClassRecordStickyAndScroll();
        }
      },
      { passive: true }
    );
  },

  initClassRecordStickyAndScroll() {
    const scrollEl = document.getElementById('classRecordScrollContainer');
    const tableEl = document.getElementById('classRecordMainTable');
    if (!scrollEl || !tableEl) return;

    const viewWidth = scrollEl.clientWidth || 800;
    const totalScrollWidth = tableEl.scrollWidth || viewWidth;
    scrollEl.style.setProperty('--cr-viewport-width', `${viewWidth}px`);

    // Update inner width of the 2 horizontal scrollbars (above Male & above Female banners)
    document.querySelectorAll('.cr-sync-scrollbar-inner').forEach(innerEl => {
      innerEl.style.width = `${totalScrollWidth}px`;
    });

    // Restore or sync horizontal scroll position
    if (typeof this.lastCrScrollLeft === 'number' && this.lastCrScrollLeft > 0) {
      scrollEl.scrollLeft = this.lastCrScrollLeft;
    }

    document.querySelectorAll('.cr-sync-scrollbar').forEach(barEl => {
      if (Math.abs(barEl.scrollLeft - scrollEl.scrollLeft) > 1) {
        barEl.scrollLeft = scrollEl.scrollLeft;
      }
    });

    this.updateClassRecordVerticalSticky();
  },

  handleCrMainScroll(scrollEl) {
    if (!scrollEl || this._syncingCrScroll) return;
    this._syncingCrScroll = true;
    const left = scrollEl.scrollLeft;
    this.lastCrScrollLeft = left;

    document.querySelectorAll('.cr-sync-scrollbar').forEach(barEl => {
      if (Math.abs(barEl.scrollLeft - left) > 1) {
        barEl.scrollLeft = left;
      }
    });

    requestAnimationFrame(() => {
      this._syncingCrScroll = false;
    });
  },

  handleCrSyncScroll(barEl) {
    if (!barEl || this._syncingCrScroll) return;
    const scrollEl = document.getElementById('classRecordScrollContainer');
    if (!scrollEl) return;

    this._syncingCrScroll = true;
    const left = barEl.scrollLeft;
    this.lastCrScrollLeft = left;
    scrollEl.scrollLeft = left;

    document.querySelectorAll('.cr-sync-scrollbar').forEach(otherBar => {
      if (otherBar !== barEl && Math.abs(otherBar.scrollLeft - left) > 1) {
        otherBar.scrollLeft = left;
      }
    });

    requestAnimationFrame(() => {
      this._syncingCrScroll = false;
    });
  },

  scrollClassRecordBy(deltaX) {
    const scrollEl = document.getElementById('classRecordScrollContainer');
    if (!scrollEl) return;
    scrollEl.scrollBy({ left: deltaX, behavior: 'smooth' });
  },

  scrollClassRecordToComponent(compKey) {
    const scrollEl = document.getElementById('classRecordScrollContainer');
    const tableEl = document.getElementById('classRecordMainTable');
    if (!scrollEl || !tableEl) return;

    const targetTh = tableEl.querySelector(`th[data-comp-header="${compKey}"]`);
    const stickyCol = tableEl.querySelector('th.cr-sticky-col');
    if (!targetTh) return;

    const stickyWidth = stickyCol ? stickyCol.offsetWidth : 245;
    const targetLeft = Math.max(0, targetTh.offsetLeft - stickyWidth);
    scrollEl.scrollTo({ left: targetLeft, behavior: 'smooth' });
  },

  updateClassRecordVerticalSticky() {
    const tableEl = document.getElementById('classRecordMainTable');
    const mainEl = document.getElementById('mainContent');
    if (!tableEl) return;

    const theadEl = tableEl.querySelector('thead');
    const hpsRowEl = tableEl.querySelector('tr.cr-hps-row');
    if (!theadEl) return;

    let viewportTop = 0;
    if (window.innerWidth > 900 && mainEl) {
      viewportTop = mainEl.getBoundingClientRect().top;
    } else {
      const topbarEl = document.querySelector('.topbar');
      viewportTop = topbarEl ? topbarEl.getBoundingClientRect().bottom : 0;
    }

    const tableRect = tableEl.getBoundingClientRect();
    const headerHeight =
      (theadEl ? theadEl.offsetHeight : 76) + (hpsRowEl ? hpsRowEl.offsetHeight : 42);

    const rawOffset = viewportTop - tableRect.top;
    const maxOffset = Math.max(0, tableRect.height - headerHeight - 54);
    const offset = rawOffset > 0 ? Math.min(Math.round(rawOffset), maxOffset) : 0;
    const isStuck = offset > 0;

    const cellsToStick = tableEl.querySelectorAll('thead th, tr.cr-hps-row td');
    cellsToStick.forEach(cell => {
      if (isStuck) {
        cell.style.transform = `translateY(${offset}px)`;
        cell.classList.add('cr-stuck-top');
      } else {
        cell.style.transform = '';
        cell.classList.remove('cr-stuck-top');
      }
    });
  },

  renderInlineHorizNavRow(totalCols, positionKey, labelText, visibleComps) {
    return `
      <tr class="cr-horiz-nav-row no-print" data-nav-pos="${positionKey}">
        <td colspan="${totalCols}" class="cr-horiz-nav-cell">
          <div class="cr-inline-horiz-navbar">
            <div class="cr-horiz-nav-top">
              <div class="cr-horiz-nav-left">
                <span class="cr-horiz-nav-badge">↔️ ${this.escape(labelText)}</span>
                <div class="cr-horiz-btn-group">
                  <button type="button" class="cr-hnav-btn" onclick="app.scrollClassRecordBy(-9999)" title="Scroll to Far Left (Start)">
                    ⏮ Start
                  </button>
                  <button type="button" class="cr-hnav-btn" onclick="app.scrollClassRecordBy(-340)" title="Scroll Left">
                    ◀ Left
                  </button>
                  <button type="button" class="cr-hnav-btn" onclick="app.scrollClassRecordBy(340)" title="Scroll Right">
                    Right ▶
                  </button>
                  <button type="button" class="cr-hnav-btn" onclick="app.scrollClassRecordBy(9999)" title="Scroll to Far Right (Term Summary)">
                    End ⏭
                  </button>
                </div>
              </div>
              <div class="cr-horiz-jump-pills">
                <span style="font-size:11px;font-weight:800;color:#64748B;">Jump to:</span>
                ${visibleComps
                  .map(cKey => {
                    const meta = COMP_META[cKey];
                    return `<button type="button" class="cr-jump-pill jump-${cKey}" onclick="app.scrollClassRecordToComponent('${cKey}')" title="Scroll directly to ${this.escape(meta.name)}">${meta.icon} ${this.escape(meta.short)}</button>`;
                  })
                  .join('')}
                <button type="button" class="cr-jump-pill jump-final" onclick="app.scrollClassRecordToComponent('final')" title="Scroll directly to Term Summary">
                  🌟 Summary
                </button>
              </div>
            </div>
            <div class="cr-sync-scrollbar" onscroll="app.handleCrSyncScroll(this)" title="Drag this horizontal bar left or right to navigate the Class Record">
              <div class="cr-sync-scrollbar-inner"></div>
            </div>
          </div>
        </td>
      </tr>
    `;
  },

  renderClassRecordSpreadsheet(cls, termRec, males, females) {
    const visibleComps = this.getVisibleCompKeys();
    const weights = cls.weights || { ww: 25, pt: 40, st: 20, te: 15 };

    // Calculate total columns for gender banner colspan
    let totalCols = 1; // Sticky learner column
    visibleComps.forEach(cKey => {
      const items = termRec[cKey].items || [];
      totalCols += items.length + 3; // items + Total + PS + WS
    });
    totalCols += 3; // Initial Grade + Term Grade + Remark Badge

    // 1. Top Component Super-Headers
    const superHeadersHtml = visibleComps
      .map(cKey => {
        const meta = COMP_META[cKey];
        const items = termRec[cKey].items || [];
        const colspan = items.length + 3;
        return `
          <th colspan="${colspan}" class="${meta.thClass}" data-comp-header="${cKey}">
            <div style="display:flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;">
              <span>${meta.icon} ${meta.name.toUpperCase()} (${weights[cKey]}%)</span>
              <button type="button" class="col-ctrl-btn" title="Add ${meta.short} Column" onclick="app.addAssessmentColumn('${cKey}')">+</button>
              ${
                items.length > 1
                  ? `<button type="button" class="col-ctrl-btn" title="Remove last ${meta.short} Column" onclick="app.removeAssessmentColumn('${cKey}')">−</button>`
                  : ''
              }
            </div>
          </th>
        `;
      })
      .join('');

    // 2. Sub-Headers (Item labels + Total, PS, WS)
    const subHeadersHtml = visibleComps
      .map(cKey => {
        const items = termRec[cKey].items || [];
        const itemCols = items
          .map(
            it => `
            <th class="cr-sub-th">
              <button type="button" class="col-label-btn" title="Click to rename column" onclick="app.renameAssessmentColumn('${cKey}', '${it.id}')">
                ${this.escape(it.label)}
              </button>
            </th>
          `
          )
          .join('');
        return `
          ${itemCols}
          <th class="cr-sub-th calc-col">Total</th>
          <th class="cr-sub-th calc-col">PS</th>
          <th class="cr-sub-th calc-col" style="border-right:2px solid #CBD5E1;">WS</th>
        `;
      })
      .join('');

    // 3. Highest Possible Score (HPS) Row
    const hpsCellsHtml = visibleComps
      .map(cKey => {
        const items = termRec[cKey].items || [];
        const totalHps = items.reduce((acc, it) => acc + (Number(it.hps) || 0), 0);
        const inputsHtml = items
          .map(
            it => `
            <td>
              <input
                type="number"
                min="1"
                max="1000"
                class="cr-hps-input"
                value="${Number(it.hps) || 0}"
                title="Highest Possible Score for ${this.escape(it.label)}"
                oninput="app.handleHpsInput('${cKey}', '${it.id}', this.value)"
              />
            </td>
          `
          )
          .join('');
        return `
          ${inputsHtml}
          <td id="hps-total-${cKey}">${totalHps}</td>
          <td>100.00</td>
          <td style="border-right:2px solid #CBD5E1;">${weights[cKey]}%</td>
        `;
      })
      .join('');

    return `
      <div class="classrecord-wrap">
        <div class="classrecord-scroll" id="classRecordScrollContainer" onscroll="app.handleCrMainScroll(this)">
          <table class="cr-table" id="classRecordMainTable">
            <thead>
              <tr>
                <th rowspan="2" class="cr-sticky-col" style="font-family:'Fredoka',sans-serif;font-size:15px;color:#1E1B4B;">
                  🧒 LEARNER NAME (Last, First)
                </th>
                ${superHeadersHtml}
                <th colspan="3" class="cr-th-final" data-comp-header="final">🌟 TERM ${this.activeTerm} SUMMARY</th>
              </tr>
              <tr>
                ${subHeadersHtml}
                <th class="cr-sub-th calc-col">Initial</th>
                <th class="cr-sub-th calc-col">${cls.useTransmutation ? 'Transmuted' : 'Term Grade'}</th>
                <th class="cr-sub-th calc-col">Status / Honors</th>
              </tr>
            </thead>
            <tbody>
              <!-- HIGHEST POSSIBLE SCORE ROW -->
              <tr class="cr-hps-row">
                <td class="cr-sticky-col">⭐ HIGHEST POSSIBLE SCORE (HPS)</td>
                ${hpsCellsHtml}
                <td>100.00</td>
                <td>100</td>
                <td>—</td>
              </tr>

              <!-- HORIZONTAL NAVIGATION BAR #1 (ABOVE MALE LEARNERS BANNER) -->
              ${this.renderInlineHorizNavRow(totalCols, 'male', 'Navigate Columns (Male Learners)', visibleComps)}

              <!-- MALE LEARNERS SECTION -->
              <tr class="cr-gender-row male">
                <td colspan="${totalCols}"><span class="cr-sticky-gender-label">👦 MALE LEARNERS (${males.length})</span></td>
              </tr>
              ${
                males.length
                  ? males.map((l, idx) => this.renderLearnerScoreRow(cls, termRec, l, idx + 1, visibleComps)).join('')
                  : `<tr><td colspan="${totalCols}" style="padding:16px;color:#64748B;font-weight:700;">No Male learners in this section.</td></tr>`
              }

              <!-- HORIZONTAL NAVIGATION BAR #2 (ABOVE FEMALE LEARNERS BANNER) -->
              ${this.renderInlineHorizNavRow(totalCols, 'female', 'Navigate Columns (Female Learners)', visibleComps)}

              <!-- FEMALE LEARNERS SECTION -->
              <tr class="cr-gender-row female">
                <td colspan="${totalCols}"><span class="cr-sticky-gender-label">👧 FEMALE LEARNERS (${females.length})</span></td>
              </tr>
              ${
                females.length
                  ? females.map((l, idx) => this.renderLearnerScoreRow(cls, termRec, l, idx + 1, visibleComps)).join('')
                  : `<tr><td colspan="${totalCols}" style="padding:16px;color:#64748B;font-weight:700;">No Female learners in this section.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  renderLearnerScoreRow(cls, termRec, learner, rowNum, visibleComps) {
    const scores = (termRec.scores && termRec.scores[learner.id]) || {};
    const stats = this.computeLearnerTermStats(cls, termRec, learner.id);

    const compCellsHtml = visibleComps
      .map(cKey => {
        const items = termRec[cKey].items || [];
        const cStat = stats.comp[cKey];
        const scoreInputs = items
          .map(it => {
            const val = scores[it.id] !== undefined && scores[it.id] !== null ? scores[it.id] : '';
            const overHps = val !== '' && Number(val) > Number(it.hps);
            return `
              <td>
                <input
                  type="number"
                  min="0"
                  step="any"
                  class="cr-score-input ${overHps ? 'over-hps' : ''}"
                  data-learner-id="${learner.id}"
                  data-comp="${cKey}"
                  data-item-id="${it.id}"
                  value="${val}"
                  placeholder="—"
                  oninput="app.handleScoreInput('${learner.id}', '${cKey}', '${it.id}', this)"
                  onkeydown="app.handleScoreKeydown(event, '${cKey}', '${it.id}')"
                />
              </td>
            `;
          })
          .join('');

        return `
          ${scoreInputs}
          <td class="cr-calc-total" id="cell-${learner.id}-${cKey}-total">${cStat.totalScore}</td>
          <td class="cr-calc-ps" id="cell-${learner.id}-${cKey}-ps">${cStat.ps.toFixed(2)}</td>
          <td class="cr-calc-ws" id="cell-${learner.id}-${cKey}-ws">${cStat.ws.toFixed(2)}</td>
        `;
      })
      .join('');

    const termColor = stats.termGrade < 75 ? '#DC2626' : stats.termGrade >= 90 ? '#6C3CE9' : '#059669';

    return `
      <tr id="cr-row-${learner.id}">
        <td class="cr-sticky-col">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:11px;font-weight:800;color:#64748B;width:20px;">${rowNum}.</span>
            <span style="font-size:18px;">${this.renderAvatar(learner.avatar, 28, '🧒')}</span>
            <div style="min-width:0;">
              <div style="font-weight:800;color:#1E1B4B;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                ${this.escape(learner.lastName)}, ${this.escape(learner.firstName)}${learner.middleInitial ? ` ${this.escape(learner.middleInitial)}.` : ''}
              </div>
            </div>
          </div>
        </td>
        ${compCellsHtml}
        <td class="cr-calc-initial" id="cell-${learner.id}-initial">${stats.initialGrade.toFixed(2)}</td>
        <td class="cr-calc-term" id="cell-${learner.id}-term" style="color:${termColor};">${stats.termGrade}</td>
        <td id="cell-${learner.id}-badge">
          <span class="grade-badge ${stats.badge.cls}">${stats.badge.label}</span>
        </td>
      </tr>
    `;
  },

  // Live in-place DOM updates when typing scores so focus is never lost!
  handleScoreInput(learnerId, compKey, itemId, inputEl) {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    if (!termRec.scores) termRec.scores = {};
    if (!termRec.scores[learnerId]) termRec.scores[learnerId] = {};

    const rawVal = inputEl.value.trim();
    if (rawVal === '') {
      delete termRec.scores[learnerId][itemId];
    } else {
      termRec.scores[learnerId][itemId] = Number(rawVal);
    }

    // Highlight red if typed score exceeds HPS
    const itemObj = (termRec[compKey].items || []).find(i => i.id === itemId);
    const hps = itemObj ? Number(itemObj.hps) || 0 : 0;
    inputEl.classList.toggle('over-hps', rawVal !== '' && Number(rawVal) > hps);

    this.updateLearnerRowDom(cls, termRec, learnerId);
    this.updateTermSummaryPillsDom(cls, termRec);
    this.saveData(false);
  },

  handleHpsInput(compKey, itemId, rawVal) {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    const item = (termRec[compKey].items || []).find(i => i.id === itemId);
    if (!item) return;

    item.hps = Math.max(1, Number(rawVal) || 0);

    // Update HPS Total cell
    const totalHps = (termRec[compKey].items || []).reduce((acc, it) => acc + (Number(it.hps) || 0), 0);
    const hpsTotalEl = document.getElementById(`hps-total-${compKey}`);
    if (hpsTotalEl) hpsTotalEl.textContent = totalHps;

    // Recompute all learners in-place
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    (sec?.learners || []).forEach(l => {
      this.updateLearnerRowDom(cls, termRec, l.id);
    });
    this.updateTermSummaryPillsDom(cls, termRec);
    this.saveData(false);
  },

  updateLearnerRowDom(cls, termRec, learnerId) {
    const stats = this.computeLearnerTermStats(cls, termRec, learnerId);
    ['ww', 'pt', 'st', 'te'].forEach(cKey => {
      const cStat = stats.comp[cKey];
      const totEl = document.getElementById(`cell-${learnerId}-${cKey}-total`);
      const psEl = document.getElementById(`cell-${learnerId}-${cKey}-ps`);
      const wsEl = document.getElementById(`cell-${learnerId}-${cKey}-ws`);
      if (totEl) totEl.textContent = cStat.totalScore;
      if (psEl) psEl.textContent = cStat.ps.toFixed(2);
      if (wsEl) wsEl.textContent = cStat.ws.toFixed(2);
    });

    const initEl = document.getElementById(`cell-${learnerId}-initial`);
    const termEl = document.getElementById(`cell-${learnerId}-term`);
    const badgeEl = document.getElementById(`cell-${learnerId}-badge`);

    if (initEl) initEl.textContent = stats.initialGrade.toFixed(2);
    if (termEl) {
      termEl.textContent = stats.termGrade;
      termEl.style.color =
        stats.termGrade < 75 ? '#DC2626' : stats.termGrade >= 90 ? '#6C3CE9' : '#059669';
    }
    if (badgeEl) {
      badgeEl.innerHTML = `<span class="grade-badge ${stats.badge.cls}">${stats.badge.label}</span>`;
    }
  },

  updateTermSummaryPillsDom(cls, termRec) {
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const allLearners = sec ? sec.learners || [] : [];
    let honorsCount = 0;
    let passedCount = 0;
    let atRiskCount = 0;
    let gradeSum = 0;

    allLearners.forEach(l => {
      const st = this.computeLearnerTermStats(cls, termRec, l.id);
      gradeSum += st.termGrade;
      if (st.termGrade >= 90) honorsCount++;
      if (st.termGrade >= 75) passedCount++;
      else atRiskCount++;
    });

    const classAvg = allLearners.length ? (gradeSum / allLearners.length).toFixed(1) : '—';
    const avgEl = document.getElementById('summary-avg-pill');
    const honEl = document.getElementById('summary-honors-pill');
    const pasEl = document.getElementById('summary-passed-pill');
    const rskEl = document.getElementById('summary-risk-pill');
    if (avgEl) avgEl.textContent = `📈 Term ${this.activeTerm} Avg: ${classAvg}`;
    if (honEl) honEl.textContent = `🎖️ Honors (90+): ${honorsCount}`;
    if (pasEl) pasEl.textContent = `✅ Passing: ${passedCount}`;
    if (rskEl) rskEl.textContent = `⚠️ At-Risk (<75): ${atRiskCount}`;
  },

  // Excel-style Enter / ArrowDown / ArrowUp navigation between learner rows
  handleScoreKeydown(e, compKey, itemId) {
    if (e.key !== 'Enter' && e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const inputs = Array.from(
      document.querySelectorAll(`input.cr-score-input[data-comp="${compKey}"][data-item-id="${itemId}"]`)
    );
    const idx = inputs.indexOf(e.target);
    if (idx === -1) return;

    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = inputs[idx + 1];
      if (next) {
        next.focus();
        next.select();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = inputs[idx - 1];
      if (prev) {
        prev.focus();
        prev.select();
      }
    }
  },

  setActiveTerm(termNum) {
    this.activeTerm = termNum;
    this.render();
  },

  setCompFilter(filterKey) {
    this.activeCompFilter = filterKey;
    this.render();
  },

  addAssessmentColumn(compKey) {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    const items = termRec[compKey].items || [];
    const nextNum = items.length + 1;
    const short = COMP_META[compKey].short;
    items.push({
      id: `${compKey}${Date.now().toString(36)}`,
      label: `${short} ${nextNum}`,
      hps: compKey === 'te' ? 50 : 25
    });
    this.saveData(`➕ Added ${short} ${nextNum} column!`);
    this.render();
  },

  removeAssessmentColumn(compKey) {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    const items = termRec[compKey].items || [];
    if (items.length <= 1) {
      this.toast('⚠️ Each component must have at least 1 column.');
      return;
    }
    const last = items[items.length - 1];
    if (!confirm(`Remove column "${last.label}" and its scores in Term ${this.activeTerm}?`)) return;
    items.pop();
    this.saveData(`🗑️ Removed column "${last.label}"`);
    this.render();
  },

  renameAssessmentColumn(compKey, itemId) {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    const item = (termRec[compKey].items || []).find(i => i.id === itemId);
    if (!item) return;

    const newLabel = prompt('Enter a short title for this column (e.g., WW 1 or Quiz 1):', item.label);
    if (newLabel && newLabel.trim()) {
      item.label = newLabel.trim();
      this.saveData(`✏️ Renamed column to "${item.label}"`);
      this.render();
    }
  },

  toggleClassroomTransmutation(clsId) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls) return;
    cls.useTransmutation = !cls.useTransmutation;
    this.saveData(
      cls.useTransmutation
        ? '✨ DepEd Transmutation Table enabled (60 = 75)!'
        : '📏 Switched to Raw Weighted Average!'
    );
    this.render();
  },

  fillSampleScoresForActiveTerm() {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    if (!sec) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    if (!termRec.scores) termRec.scores = {};

    const profiles = [0.96, 0.88, 0.79, 0.92, 0.56, 0.95, 0.85, 0.91, 0.76, 0.98];
    sec.learners.forEach((l, idx) => {
      const baseRate = profiles[idx % profiles.length];
      termRec.scores[l.id] = {};
      ['ww', 'pt', 'st', 'te'].forEach((cKey, cIdx) => {
        (termRec[cKey].items || []).forEach((item, iIdx) => {
          const variance = (((idx + iIdx + cIdx) % 3) - 1) * 0.04;
          const score = Math.round(item.hps * Math.min(1, Math.max(0.45, baseRate + variance)));
          termRec.scores[l.id][item.id] = score;
        });
      });
    });

    this.saveData(`🎲 Filled sample scores for Term ${this.activeTerm}!`);
    this.render();
  },

  clearScoresForActiveTerm() {
    const cls = (this.data.classrooms || []).find(c => c.id === this.activeClassroomId);
    if (!cls) return;
    if (!confirm(`Clear all learner scores in Term ${this.activeTerm} for ${cls.subjectName}?`)) return;
    const termRec = this.getTermRecord(cls, this.activeTerm);
    termRec.scores = {};
    this.saveData(`🧹 Cleared Term ${this.activeTerm} scores.`);
    this.render();
  },

  // ==========================================================
  // CLASSROOM CRUD MODAL & OFFICIAL TRIMESTER E-CLASS RECORD (BITE 2)
  // ==========================================================
  openClassroomModal(clsId = null, preselectedSectionId = null, triggerEcrPicker = false) {
    if (!this.data.sections.length && !triggerEcrPicker) {
      alert('Please create a Section first before creating a Classroom.');
      this.openSectionModal();
      return;
    }

    this.pendingEcrImportData = null;
    const ecrPreview = document.getElementById('ecrImportPreviewBanner');
    if (ecrPreview) {
      ecrPreview.style.display = 'none';
      ecrPreview.innerHTML = '';
    }
    const ecrInput = document.getElementById('ecrClassroomImportInput');
    if (ecrInput) ecrInput.value = '';

    const existing = clsId ? (this.data.classrooms || []).find(c => c.id === clsId) : null;
    document.getElementById('modalClassroomTitle').textContent = existing
      ? `⚙️ Edit ${existing.subjectName}`
      : '📚 Create Classroom / Subject (or Import E-Class Record)';
    document.getElementById('clsId').value = existing ? existing.id : '';
    document.getElementById('clsSubject').value = existing ? existing.subjectName : '';
    document.getElementById('clsSchedule').value = existing ? existing.schedule || '' : '';

    // Populate linked section dropdown
    const secSelect = document.getElementById('clsSectionId');
    const targetSecId = existing
      ? existing.sectionId
      : preselectedSectionId || this.activeSectionId || this.data.sections[0]?.id || '';
    secSelect.innerHTML = this.data.sections.length
      ? this.data.sections
          .map(
            s =>
              `<option value="${s.id}" ${s.id === targetSecId ? 'selected' : ''}>${this.escape(s.name)} (${s.learners.length} Learners)</option>`
          )
          .join('')
      : `<option value="__ecr_auto_section__">✨ Will Auto-Create Section from Uploaded E-Class Record</option>`;

    const ecrTypeSelect = document.getElementById('clsEcrSubjectType');
    if (ecrTypeSelect) {
      ecrTypeSelect.value = existing?.ecrSubjectType || 'Core Subject (All Tracks)';
    }

    const termScopeSelect = document.getElementById('clsTermScope');
    if (termScopeSelect) {
      termScopeSelect.value = existing?.termScope || 'all';
    }

    const w = existing?.weights || { ww: 20, pt: 50, st: 15, te: 15 };
    document.getElementById('clsWww').value = w.ww;
    document.getElementById('clsWpt').value = w.pt;
    document.getElementById('clsWst').value = w.st;
    document.getElementById('clsWte').value = w.te;
    document.getElementById('clsTransmute').checked = existing ? !!existing.useTransmutation : true;

    const transModeSelect = document.getElementById('clsTransmutationMode');
    if (transModeSelect) {
      transModeSelect.value = existing?.transmutationMode || 'sshs_trimester';
    }

    this.selectedClassroomTheme = existing ? existing.themeId || 'teal' : 'teal';
    this.updateWeightSumPreview();
    this.renderClassroomThemeSwatches();
    this.openModal('modalClassroom');

    if (triggerEcrPicker && ecrInput) {
      setTimeout(() => ecrInput.click(), 80);
    }
  },

  handleEcrSubjectTypeChange(subjectType) {
    const found = (window.ECR_SUBJECT_TYPES || []).find(t => t.id === subjectType);
    if (found && found.weights) {
      document.getElementById('clsWww').value = found.weights.ww;
      document.getElementById('clsWpt').value = found.weights.pt;
      document.getElementById('clsWst').value = found.weights.st;
      document.getElementById('clsWte').value = found.weights.te;
      this.updateWeightSumPreview();
    }
  },

  applyWeightPreset(ww, pt, st, te, ecrSubjectType = null) {
    document.getElementById('clsWww').value = ww;
    document.getElementById('clsWpt').value = pt;
    document.getElementById('clsWst').value = st;
    document.getElementById('clsWte').value = te;
    if (ecrSubjectType) {
      const ecrTypeSelect = document.getElementById('clsEcrSubjectType');
      if (ecrTypeSelect) ecrTypeSelect.value = ecrSubjectType;
    }
    this.updateWeightSumPreview();
  },

  clearPendingEcrImport() {
    this.pendingEcrImportData = null;
    const ecrPreview = document.getElementById('ecrImportPreviewBanner');
    if (ecrPreview) {
      ecrPreview.style.display = 'none';
      ecrPreview.innerHTML = '';
    }
    const ecrInput = document.getElementById('ecrClassroomImportInput');
    if (ecrInput) ecrInput.value = '';
    this.toast('🔄 Cleared pending E-Class Record file.');
  },

  handleEcrFileForClassroomModal(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!window.XLSX || !window.DepEdTemplateExporter || !window.DepEdTemplateExporter.parseEcrWorkbook) {
      alert('Excel parser is still loading. Please try again in a second.');
      return;
    }

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const rawBuf = e.target.result;
        const data = new Uint8Array(rawBuf);
        const wb = window.XLSX.read(data, { type: 'array' });
        const parsed = window.DepEdTemplateExporter.parseEcrWorkbook(wb, file.name);
        this.pendingEcrImportData = parsed;
        if (typeof this.archiveUploadedDocumentToDrive === 'function') {
          this.archiveUploadedDocumentToDrive('SF1 & Class Records', file.name, rawBuf.slice(0), file.type, 'Class Records');
        }

        // Keep in-memory copy of valid .xlsx buffers so exports can reuse the exact template structure immediately
        const isZipXlsx = data.length >= 2 && data[0] === 0x50 && data[1] === 0x4b;
        if (isZipXlsx) {
          const ecrKind = parsed.templateKind === 'jhs' ? 'jhs' : 'shs';
          window._lastUploadedEcrTemplateBuffers = window._lastUploadedEcrTemplateBuffers || {};
          window._lastUploadedEcrTemplateBuffers[ecrKind] = rawBuf.slice(0);
          if (window.DepEdTemplateExporter && window.DepEdTemplateExporter._templateCache) {
            const cacheKey =
              ecrKind === 'jhs'
                ? 'templates/ECR_JHS_Official_Template.xlsx'
                : 'templates/ECR_SHS_Official_Template.xlsx';
            window.DepEdTemplateExporter._templateCache[cacheKey] = rawBuf.slice(0);
          }
        }

        const clsInfo = parsed.classroomInfo || {};
        const secInfo = parsed.sectionInfo || {};
        const schInfo = parsed.schoolInfo || {};

        if (clsInfo.subjectName) {
          document.getElementById('clsSubject').value = clsInfo.subjectName;
        }
        if (clsInfo.ecrSubjectType) {
          const ecrTypeSelect = document.getElementById('clsEcrSubjectType');
          if (ecrTypeSelect) ecrTypeSelect.value = clsInfo.ecrSubjectType;
        }
        if (clsInfo.weights) {
          document.getElementById('clsWww').value = clsInfo.weights.ww;
          document.getElementById('clsWpt').value = clsInfo.weights.pt;
          document.getElementById('clsWst').value = clsInfo.weights.st;
          document.getElementById('clsWte').value = clsInfo.weights.te;
          this.updateWeightSumPreview();
        }
        document.getElementById('clsTransmute').checked = true;
        const transModeSelect = document.getElementById('clsTransmutationMode');
        if (transModeSelect) transModeSelect.value = clsInfo.transmutationMode || 'sshs_trimester';

        // Match or offer to auto-create Section in Linked Section dropdown (prefer matching Key Stage & section name)
        const secSelect = document.getElementById('clsSectionId');
        const matchingSec = (this.data.sections || []).find(s => {
          const sKs = window.getSectionKeyStage ? window.getSectionKeyStage(s) : s.keyStage;
          if (secInfo.keyStage && sKs && sKs !== secInfo.keyStage) return false;
          return (
            s.name.toLowerCase() === (secInfo.name || '').toLowerCase() ||
            (secInfo.shortName && s.name.toLowerCase().includes(secInfo.shortName.toLowerCase()))
          );
        });

        if (matchingSec) {
          secSelect.value = matchingSec.id;
        } else {
          const autoOpt = document.createElement('option');
          autoOpt.value = '__ecr_auto_section__';
          autoOpt.textContent = `✨ Auto-Create "${secInfo.name}" (${(parsed.learners || []).length} Learners)`;
          autoOpt.selected = true;
          secSelect.prepend(autoOpt);
        }

        const males = (parsed.learners || []).filter(l => l.gender === 'Male');
        const females = (parsed.learners || []).filter(l => l.gender === 'Female');
        const t1Count = parsed.terms?.[1]?.totalScoresCount || 0;
        const t2Count = parsed.terms?.[2]?.totalScoresCount || 0;
        const t3Count = parsed.terms?.[3]?.totalScoresCount || 0;
        const ecrKindLabel =
          parsed.templateKind === 'jhs'
            ? 'Official JHS (Key Stage 3) E-Class Record'
            : 'Official SHS Trimester E-Class Record';

        const ecrPreview = document.getElementById('ecrImportPreviewBanner');
        if (ecrPreview) {
          ecrPreview.style.display = 'block';
          ecrPreview.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <div style="font-weight:900;font-size:13px;color:#0F172A;">
                  ✅ Scanned ${ecrKindLabel}: "${this.escape(file.name)}"
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                  <span class="gender-pill total" style="font-size:12px;">🏫 ${this.escape(secInfo.name)}</span>
                  <span class="gender-pill" style="background:#ECFDF5;color:#065F46;font-size:12px;">📚 ${this.escape(clsInfo.subjectName)}</span>
                  <span class="gender-pill male" style="font-size:12px;">👦 ${males.length} Male</span>
                  <span class="gender-pill female" style="font-size:12px;">👧 ${females.length} Female</span>
                  <span class="gender-pill" style="background:#FEF3C7;color:#92400E;font-size:12px;">
                    📝 Scores: T1 (${t1Count}) • T2 (${t2Count}) • T3 (${t3Count})
                  </span>
                </div>
                <div style="margin-top:8px;font-size:12px;font-weight:800;color:#065F46;">
                  <label style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
                    <input type="checkbox" id="ecrUpdateSchoolProfile" checked />
                    Also update Teacher &amp; School Profile (${this.escape(schInfo.teacherName || 'Teacher')} • ${this.escape(schInfo.schoolName || 'School')})
                  </label>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" onclick="app.clearPendingEcrImport()">✖ Remove File</button>
            </div>
          `;
        }

        this.toast(
          `📥 E-Class Record parsed! Found ${parsed.learners.length} learners & Term 1–3 records.`
        );
      } catch (err) {
        console.error('ECR Import Error:', err);
        alert(err.message || 'Could not read that E-Class Record file.');
      }
    };
    reader.readAsArrayBuffer(file);
  },

  async exportOfficialEcrExcel(clsId) {
    const cls =
      (this.data.classrooms || []).find(c => c.id === (clsId || this.activeClassroomId)) ||
      this.data.classrooms[0];
    if (!cls) {
      alert('Please create or select a Classroom/Subject first.');
      return;
    }
    let sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    if (!sec) {
      sec = this.data.sections[0] || { name: 'Grade 11 - Section', gradeLevel: 'Grade 11', learners: [] };
    }
    try {
      this.toast(`⏳ Preparing Official Trimester E-Class Record (.xlsx) for ${cls.subjectName}...`);
      const fileName = await window.DepEdTemplateExporter.exportOfficialEcr(
        cls,
        sec,
        this.data.teacherProfile
      );
      if (fileName) {
        this.toast(`🏛️ Official E-Class Record "${fileName}" downloaded successfully!`);
      }
    } catch (err) {
      console.error('ECR Export Error:', err);
      const isFile = window.location.protocol === 'file:';
      const msg = err.message || err;
      if (
        confirm(
          `⚠️ Could not generate the Official .xlsx E-Class Record:\n\n${msg}\n\nWould you like to download the Summary Grade Sheet (CSV/Excel) instead?`
        )
      ) {
        this.exportSummaryCsv(cls.id);
      }
    }
  },

  updateWeightSumPreview() {
    const ww = Number(document.getElementById('clsWww').value) || 0;
    const pt = Number(document.getElementById('clsWpt').value) || 0;
    const st = Number(document.getElementById('clsWst').value) || 0;
    const te = Number(document.getElementById('clsWte').value) || 0;
    const sum = ww + pt + st + te;
    const badge = document.getElementById('weightSumBadge');
    if (!badge) return;
    if (sum === 100) {
      badge.textContent = `Total Weight: 100% ✅`;
      badge.style.background = '#DCFCE7';
      badge.style.color = '#166534';
    } else {
      badge.textContent = `Total Weight: ${sum}% (Must equal 100%) ⚠️`;
      badge.style.background = '#FEE2E2';
      badge.style.color = '#991B1B';
    }
  },

  renderClassroomThemeSwatches() {
    const container = document.getElementById('classroomThemePicker');
    if (!container) return;
    container.innerHTML = window.SECTION_THEMES.map(
      t => `
      <div class="theme-swatch ${t.id === this.selectedClassroomTheme ? 'selected' : ''}"
           style="background:${t.gradient};"
           onclick="app.selectClassroomTheme('${t.id}')">
        <span>${t.icon}</span>
        <span>${t.name}</span>
      </div>
    `
    ).join('');
  },

  selectClassroomTheme(themeId) {
    this.selectedClassroomTheme = themeId;
    this.renderClassroomThemeSwatches();
  },

  saveClassroom(e) {
    e.preventDefault();
    const ww = Number(document.getElementById('clsWww').value) || 0;
    const pt = Number(document.getElementById('clsWpt').value) || 0;
    const st = Number(document.getElementById('clsWst').value) || 0;
    const te = Number(document.getElementById('clsWte').value) || 0;
    if (ww + pt + st + te !== 100) {
      alert(`Your component weights currently add up to ${ww + pt + st + te}%. Please make sure they total 100%.`);
      return;
    }

    const ecrData = this.pendingEcrImportData;
    const updateSchoolBox = document.getElementById('ecrUpdateSchoolProfile');
    if (ecrData && ecrData.schoolInfo && (!updateSchoolBox || updateSchoolBox.checked)) {
      const sch = ecrData.schoolInfo;
      const prof = this.data.teacherProfile || {};
      if (sch.teacherName) prof.name = sch.teacherName;
      if (sch.schoolName) prof.schoolName = sch.schoolName;
      if (sch.schoolId) prof.schoolId = sch.schoolId;
      if (sch.division) prof.division = sch.division;
      if (sch.region) prof.region = sch.region;
      if (sch.schoolYear) prof.schoolYear = sch.schoolYear;
      this.data.teacherProfile = prof;
    }

    let chosenSectionId = document.getElementById('clsSectionId').value;

    // If importing an Official E-Class Record, create or sync the linked Section & Learners
    if (ecrData && ecrData.sectionInfo) {
      let targetSec =
        chosenSectionId && chosenSectionId !== '__ecr_auto_section__'
          ? (this.data.sections || []).find(s => s.id === chosenSectionId)
          : null;

      if (!targetSec) {
        targetSec = {
          id: 'sec-ecr-' + Date.now(),
          name: ecrData.sectionInfo.name || 'Grade 11 - Imported Section',
          keyStage: ecrData.sectionInfo.keyStage || 'ks4',
          gradeLevel: ecrData.sectionInfo.gradeLevel || 'Grade 11',
          schoolYear: ecrData.sectionInfo.schoolYear || '2026-2027',
          semester: ecrData.sectionInfo.semester || 'First Semester',
          trackStrand: ecrData.sectionInfo.trackStrand || 'Academic Track',
          tvlCourse: '',
          room: '',
          adviserNote: 'Imported from Official Trimester E-Class Record',
          themeId: 'purple',
          createdAt: new Date().toISOString(),
          learners: ecrData.learners || []
        };
        this.data.sections.push(targetSec);
        chosenSectionId = targetSec.id;
        this.activeSectionId = targetSec.id;
        this.autoAssignSeatPlan(targetSec.id, 'alpha', false);
        this.seedSampleAttendanceForSection(targetSec.id, false);
        if (this.activeKeyStage !== 'all' && this.activeKeyStage !== targetSec.keyStage) {
          this.activeKeyStage = targetSec.keyStage;
        }
      } else if (Array.isArray(ecrData.learners) && ecrData.learners.length > 0) {
        // Map imported ECR learner IDs to existing section learners (matching by Last+First name) or append new ones
        const idRemap = {};
        ecrData.learners.forEach(impL => {
          const match = (targetSec.learners || []).find(
            ex =>
              ex.lastName.toLowerCase() === impL.lastName.toLowerCase() &&
              ex.firstName.toLowerCase() === impL.firstName.toLowerCase()
          );
          if (match) {
            idRemap[impL.id] = match.id;
          } else {
            targetSec.learners.push(impL);
            idRemap[impL.id] = impL.id;
          }
        });
        // Remap learner IDs inside ecrData.terms[1..3].scores
        [1, 2, 3].forEach(tNum => {
          const oldScores = ecrData.terms?.[tNum]?.scores || {};
          const newScores = {};
          Object.entries(oldScores).forEach(([oldId, scMap]) => {
            newScores[idRemap[oldId] || oldId] = scMap;
          });
          if (ecrData.terms?.[tNum]) {
            ecrData.terms[tNum].scores = newScores;
          }
        });
        this.autoAssignSeatPlan(targetSec.id, 'alpha', false);
      }
    }

    const id = document.getElementById('clsId').value;
    const ecrTypeSelect = document.getElementById('clsEcrSubjectType');
    const transModeSelect = document.getElementById('clsTransmutationMode');
    const termScopeSelect = document.getElementById('clsTermScope');

    const payload = {
      subjectName: document.getElementById('clsSubject').value.trim(),
      termScope: termScopeSelect ? termScopeSelect.value : 'all',
      ecrSubjectType: ecrTypeSelect ? ecrTypeSelect.value : 'Core Subject (All Tracks)',
      sectionId: chosenSectionId,
      schedule: document.getElementById('clsSchedule').value.trim(),
      themeId: this.selectedClassroomTheme,
      useTransmutation: document.getElementById('clsTransmute').checked,
      transmutationMode: transModeSelect ? transModeSelect.value : 'sshs_trimester',
      combineStTe: true,
      weights: { ww, pt, st, te }
    };

    if (id) {
      const target = this.data.classrooms.find(c => c.id === id);
      if (target) {
        Object.assign(target, payload);
        if (ecrData && ecrData.terms) {
          target.terms = {
            1: ecrData.terms[1],
            2: ecrData.terms[2],
            3: ecrData.terms[3]
          };
        }
      }
      this.pendingEcrImportData = null;
      this.saveData(
        ecrData
          ? `✅ Updated "${payload.subjectName}" with imported Official E-Class Record scores!`
          : `✅ Updated "${payload.subjectName}"!`
      );
    } else {
      const newCls = {
        id: 'cls-' + Date.now(),
        ...payload,
        terms:
          ecrData && ecrData.terms
            ? {
                1: ecrData.terms[1],
                2: ecrData.terms[2],
                3: ecrData.terms[3]
              }
            : {
                1: window.createDefaultTermRecord(true),
                2: window.createDefaultTermRecord(true),
                3: window.createDefaultTermRecord(true)
              },
        createdAt: new Date().toISOString()
      };
      this.data.classrooms.push(newCls);
      this.activeClassroomId = newCls.id;
      this.currentView = 'classroom-detail';
      this.pendingEcrImportData = null;
      this.saveData(
        ecrData
          ? `🎉 Imported Official E-Class Record "${payload.subjectName}" (${(ecrData.learners || []).length} Learners)!`
          : `🎉 Created Classroom "${payload.subjectName}"!`
      );
    }

    this.closeModal('modalClassroom');
    this.render();
  },

  async deleteClassroom(clsId) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls) return;
    if (!confirm(`Delete Classroom "${cls.subjectName}" and its class records? (Your Section's learners will NOT be deleted.)`)) {
      return;
    }
    this.data.classrooms = (this.data.classrooms || []).filter(c => c.id !== clsId);
    this.recordDeletionTombstone('classrooms', clsId);
    this.data.classroomSampleSeeded = true;
    if (this.activeClassroomId === clsId) {
      this.activeClassroomId = this.data.classrooms[0]?.id || null;
      if (this.currentView === 'classroom-detail') this.currentView = 'classrooms';
    }
    await this.saveData(`🗑️ Deleted Classroom "${cls.subjectName}"`);
    this.renderSidebarBadges();
    this.render();
  },

  // ==========================================================
  // VIEW 6: SUMMARY OF GRADES, HONOR ROLL & EXPORTS (BITE 3)
  // ==========================================================
  computeLearnerSummaryStats(cls, learnerId) {
    const t1 = this.computeLearnerTermStats(cls, this.getTermRecord(cls, 1), learnerId).termGrade;
    const t2 = this.computeLearnerTermStats(cls, this.getTermRecord(cls, 2), learnerId).termGrade;
    const t3 = this.computeLearnerTermStats(cls, this.getTermRecord(cls, 3), learnerId).termGrade;

    const exactAvg = (t1 + t2 + t3) / 3;
    const finalGrade = Math.round(exactAvg);
    const remarks = finalGrade >= 75 ? 'PROMOTED / PASSED' : 'AT-RISK (<75)';

    let badge = { label: '✅ Passed', cls: 'passed', honorTier: 'none' };
    if (finalGrade >= 98) {
      badge = { label: '🏆 With Highest Honors', cls: 'highest-honors', honorTier: 'highest' };
    } else if (finalGrade >= 95) {
      badge = { label: '🥇 With High Honors', cls: 'high-honors', honorTier: 'high' };
    } else if (finalGrade >= 90) {
      badge = { label: '🎖️ With Honors', cls: 'honors', honorTier: 'honors' };
    } else if (finalGrade < 75) {
      badge = { label: '⚠️ At-Risk (<75)', cls: 'at-risk', honorTier: 'risk' };
    }

    return {
      t1,
      t2,
      t3,
      exactAvg,
      finalGrade,
      remarks,
      badge
    };
  },

  setSummaryClassroom(clsId) {
    this.activeClassroomId = clsId;
    this.render();
  },

  setSummaryFilter(filterKey) {
    this.summaryFilter = filterKey;
    this.render();
  },

  renderSummaryView() {
    if (!this.data.classrooms || !this.data.classrooms.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">🏆</div>
          <h3>No Classrooms Available Yet</h3>
          <p style="margin:6px 0 16px;">Create a Classroom/Subject first to view its Term 1–3 Summary of Grades and Honor Roll.</p>
          <button class="btn btn-teal" onclick="app.openClassroomModal()">➕ Create Classroom</button>
        </div>
      `;
    }

    const cls =
      this.data.classrooms.find(c => c.id === this.activeClassroomId) ||
      this.data.classrooms[0];
    this.activeClassroomId = cls.id;
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const prof = this.data.teacherProfile || {};
    const theme = this.getTheme(cls.themeId || 'teal');

    const allLearners = sec ? sec.learners || [] : [];
    const enriched = allLearners.map(l => ({
      learner: l,
      summary: this.computeLearnerSummaryStats(cls, l.id)
    }));

    const highestHonors = enriched
      .filter(x => x.summary.finalGrade >= 98)
      .sort((a, b) => b.summary.exactAvg - a.summary.exactAvg);
    const highHonors = enriched
      .filter(x => x.summary.finalGrade >= 95 && x.summary.finalGrade <= 97)
      .sort((a, b) => b.summary.exactAvg - a.summary.exactAvg);
    const withHonors = enriched
      .filter(x => x.summary.finalGrade >= 90 && x.summary.finalGrade <= 94)
      .sort((a, b) => b.summary.exactAvg - a.summary.exactAvg);
    const atRiskList = enriched
      .filter(x => x.summary.finalGrade < 75)
      .sort((a, b) => a.summary.exactAvg - b.summary.exactAvg);

    const filterFn = item => {
      if (this.summaryFilter === 'honors') return item.summary.finalGrade >= 90;
      if (this.summaryFilter === 'passed') return item.summary.finalGrade >= 75;
      if (this.summaryFilter === 'risk') return item.summary.finalGrade < 75;
      return true;
    };

    const males = this.getSortedLearners(allLearners, 'Male')
      .map(l => ({ learner: l, summary: this.computeLearnerSummaryStats(cls, l.id) }))
      .filter(filterFn);
    const females = this.getSortedLearners(allLearners, 'Female')
      .map(l => ({ learner: l, summary: this.computeLearnerSummaryStats(cls, l.id) }))
      .filter(filterFn);

    const totalHonorsCount = highestHonors.length + highHonors.length + withHonors.length;
    const classFinalAvg = enriched.length
      ? (enriched.reduce((acc, x) => acc + x.summary.finalGrade, 0) / enriched.length).toFixed(1)
      : '—';

    return `
      <!-- OFFICIAL PRINTABLE HEADER (Shows cleanly when printing) -->
      <div class="print-only-header">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;">Department of Education • Official Summary of Grades</div>
        <h2 style="font-size:20px;margin:4px 0;">${this.escape(prof.schoolName || 'School Name')}</h2>
        <div style="font-size:14px;font-weight:700;">
          Subject: ${this.escape(cls.subjectName)} &nbsp;|&nbsp;
          Section: ${sec ? this.escape(sec.name) : '—'} &nbsp;|&nbsp;
          School Year: ${this.escape(sec ? sec.schoolYear : prof.schoolYear)}
        </div>
      </div>

      <!-- TOP CONTROLS BAR -->
      <div class="no-print" style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="app.navigate('classroom-detail', '${cls.id}')">
            📊 Back to Term 1–3 Class Record
          </button>
          <div style="display:flex;align-items:center;gap:8px;background:#fff;padding:6px 12px;border-radius:12px;border:2px solid #CBD5E1;">
            <span style="font-size:12px;font-weight:800;color:#64748B;">📚 Subject:</span>
            <select
              style="border:none;font-weight:800;font-size:14px;color:#1E1B4B;outline:none;background:transparent;cursor:pointer;"
              onchange="app.setSummaryClassroom(this.value)"
            >
              ${this.data.classrooms
                .map(
                  c => `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>${this.escape(c.subjectName)}</option>`
                )
                .join('')}
            </select>
          </div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-purple" onclick="app.navigate('consolidated-grades', '${sec ? sec.id : ''}')" title="View & Export Consolidated Master Grades across all subjects for this section">
            📑 Master Grades (All Subjects)
          </button>
          <button class="btn btn-emerald" onclick="app.exportOfficialEcrExcel('${cls.id}')">
            🏛️ Download Official Trimester E-Class Record (.xlsx)
          </button>
          <button class="btn btn-teal" onclick="app.exportSummaryCsv('${cls.id}')">
            📥 Summary CSV
          </button>
          <button class="btn btn-primary" onclick="window.print()">
            🖨️ Print Clean Grade Sheet
          </button>
        </div>
      </div>

      <!-- HERO SUMMARY BANNER -->
      <div class="hero-banner no-print" style="background:${theme.gradient};margin-bottom:20px;padding:22px 28px;">
        <div class="hero-teacher-info">
          <div class="hero-avatar">🏆</div>
          <div>
            <div class="hero-greeting">Summary of Grades: ${this.escape(cls.subjectName)}</div>
            <div class="hero-meta">
              <span class="hero-pill">🏫 ${sec ? this.escape(sec.name) : '—'}</span>
              <span class="hero-pill">📈 Final Class Average: ${classFinalAvg}</span>
              <span class="hero-pill">🏅 Total Honor Learners: ${totalHonorsCount}</span>
              <span class="hero-pill">⚠️ At-Risk (<75): ${atRiskList.length}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- HONOR ROLL & AT-RISK SPOTLIGHT CARDS -->
      <div class="honor-spotlight-grid no-print">
        <div class="spotlight-card gold">
          <div class="spotlight-header" style="color:#92400E;">
            <span>🏆 Highest Honors (98–100)</span>
            <span class="gender-pill" style="background:#FEF3C7;color:#92400E;">${highestHonors.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              highestHonors.length
                ? highestHonors
                    .map(
                      x =>
                        `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.summary.finalGrade})</strong></span>`
                    )
                    .join('')
                : `<span style="font-size:12px;color:#94A3B8;font-weight:600;">None yet in this range</span>`
            }
          </div>
        </div>

        <div class="spotlight-card indigo">
          <div class="spotlight-header" style="color:#3730A3;">
            <span>🥇 High Honors (95–97)</span>
            <span class="gender-pill" style="background:#E0E7FF;color:#3730A3;">${highHonors.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              highHonors.length
                ? highHonors
                    .map(
                      x =>
                        `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.summary.finalGrade})</strong></span>`
                    )
                    .join('')
                : `<span style="font-size:12px;color:#94A3B8;font-weight:600;">None yet in this range</span>`
            }
          </div>
        </div>

        <div class="spotlight-card purple">
          <div class="spotlight-header" style="color:#6B21A8;">
            <span>🎖️ With Honors (90–94)</span>
            <span class="gender-pill" style="background:#F3E8FF;color:#6B21A8;">${withHonors.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              withHonors.length
                ? withHonors
                    .map(
                      x =>
                        `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.summary.finalGrade})</strong></span>`
                    )
                    .join('')
                : `<span style="font-size:12px;color:#94A3B8;font-weight:600;">None yet in this range</span>`
            }
          </div>
        </div>

        <div class="spotlight-card risk">
          <div class="spotlight-header" style="color:#991B1B;">
            <span>⚠️ At-Risk (<75)</span>
            <span class="gender-pill" style="background:#FEE2E2;color:#991B1B;">${atRiskList.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              atRiskList.length
                ? atRiskList
                    .map(
                      x =>
                        `<span class="spotlight-chip" style="border-color:#FCA5A5;color:#991B1B;">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.summary.finalGrade})</strong></span>`
                    )
                    .join('')
                : `<span style="font-size:12px;color:#059669;font-weight:700;">🎉 Zero At-Risk learners! Everyone is passing!</span>`
            }
          </div>
        </div>
      </div>

      <!-- FILTER BAR -->
      <div class="comp-filter-bar no-print">
        <div class="comp-pills">
          <button class="comp-pill ${this.summaryFilter === 'all' ? 'active-all' : ''}" onclick="app.setSummaryFilter('all')">
            🌈 All Learners (${allLearners.length})
          </button>
          <button class="comp-pill ${this.summaryFilter === 'honors' ? 'active-ww' : ''}" onclick="app.setSummaryFilter('honors')">
            🏅 Honor Roll Only (${totalHonorsCount})
          </button>
          <button class="comp-pill ${this.summaryFilter === 'passed' ? 'active-pt' : ''}" onclick="app.setSummaryFilter('passed')">
            ✅ Passing Only (${allLearners.length - atRiskList.length})
          </button>
          <button class="comp-pill ${this.summaryFilter === 'risk' ? 'active-te' : ''}" onclick="app.setSummaryFilter('risk')">
            ⚠️ At-Risk Only (${atRiskList.length})
          </button>
        </div>
      </div>

      <!-- SUMMARY OF GRADES TABLE -->
      <div class="classrecord-wrap">
        <div class="classrecord-scroll">
          <table class="cr-table">
            <thead>
              <tr>
                <th style="width:50px;" class="cr-sub-th">No.</th>
                <th style="width:140px;" class="cr-sub-th">LRN</th>
                <th style="text-align:left;padding-left:16px;" class="cr-sub-th">LEARNER NAME (Last Name, First Name M.I.)</th>
                <th class="cr-th-ww" style="width:110px;">📘 TERM 1</th>
                <th class="cr-th-pt" style="width:110px;">📗 TERM 2</th>
                <th class="cr-th-st" style="width:110px;">📙 TERM 3</th>
                <th class="cr-th-final" style="width:130px;">🌟 FINAL AVG</th>
                <th class="cr-sub-th calc-col" style="width:160px;">ACTION / REMARKS</th>
                <th class="cr-sub-th calc-col" style="width:190px;">HONORS / DISTINCTION</th>
              </tr>
            </thead>
            <tbody>
              <tr class="cr-gender-row male">
                <td colspan="9">👦 MALE LEARNERS (${males.length})</td>
              </tr>
              ${
                males.length
                  ? males.map((item, idx) => this.renderSummaryRow(item.learner, item.summary, idx + 1)).join('')
                  : `<tr><td colspan="9" style="padding:14px;color:#64748B;font-weight:700;">No Male learners match this filter.</td></tr>`
              }

              <tr class="cr-gender-row female">
                <td colspan="9">👧 FEMALE LEARNERS (${females.length})</td>
              </tr>
              ${
                females.length
                  ? females.map((item, idx) => this.renderSummaryRow(item.learner, item.summary, idx + 1)).join('')
                  : `<tr><td colspan="9" style="padding:14px;color:#64748B;font-weight:700;">No Female learners match this filter.</td></tr>`
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- OFFICIAL PRINTABLE SIGNATURE BLOCK -->
      <div class="print-signatures">
        <div class="sig-box">
          <div style="font-size:12px;color:#64748B;font-weight:700;">Prepared and Submitted by:</div>
          <div class="sig-line">${this.escape(prof.name || 'Teacher Name')}</div>
          <div class="sig-role">Subject Teacher / Class Adviser</div>
        </div>
        <div class="sig-box">
          <div style="font-size:12px;color:#64748B;font-weight:700;">Checked and Noted by:</div>
          <div class="sig-line">&nbsp;</div>
          <div class="sig-role">School Principal / Department Head</div>
        </div>
      </div>
    `;
  },

  renderSummaryRow(l, sum, num) {
    const finalColor = sum.finalGrade < 75 ? '#DC2626' : sum.finalGrade >= 90 ? '#6C3CE9' : '#059669';
    const rowBg = sum.finalGrade < 75 ? 'background:#FEF2F2;' : sum.finalGrade >= 90 ? 'background:#FAF5FF;' : '';
    return `
      <tr style="${rowBg}">
        <td style="font-weight:800;color:#64748B;">${num}.</td>
        <td style="font-family:monospace;font-weight:700;">${this.escape(l.lrn || '—')}</td>
        <td style="text-align:left;padding-left:16px;font-weight:800;color:#1E1B4B;">
          <span class="no-print" style="margin-right:6px;">${this.renderAvatar(l.avatar, 24, '🧒')}</span>
          ${this.escape(l.lastName)}, ${this.escape(l.firstName)}${l.middleInitial ? ` ${this.escape(l.middleInitial)}.` : ''}
        </td>
        <td style="font-weight:800;font-size:14px;color:${sum.t1 < 75 ? '#DC2626' : '#1E1B4B'};">${sum.t1}</td>
        <td style="font-weight:800;font-size:14px;color:${sum.t2 < 75 ? '#DC2626' : '#1E1B4B'};">${sum.t2}</td>
        <td style="font-weight:800;font-size:14px;color:${sum.t3 < 75 ? '#DC2626' : '#1E1B4B'};">${sum.t3}</td>
        <td class="cr-calc-term" style="color:${finalColor};font-size:17px;">
          ${sum.finalGrade}
          <span style="font-size:11px;color:#64748B;font-weight:600;">(${sum.exactAvg.toFixed(1)})</span>
        </td>
        <td style="font-weight:800;font-size:12px;color:${sum.finalGrade < 75 ? '#DC2626' : '#059669'};">
          ${sum.remarks}
        </td>
        <td>
          <span class="grade-badge ${sum.badge.cls}">${sum.badge.label}</span>
        </td>
      </tr>
    `;
  },

  // ==========================================================
  // EXCEL / CSV EXPORT HELPERS (BITE 3)
  // ==========================================================
  csvCell(val) {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  },

  downloadCsvFile(filename, rows) {
    const csvContent = '\uFEFF' + rows.map(r => r.map(c => this.csvCell(c)).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  exportSummaryCsv(clsId) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls) return;
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const prof = this.data.teacherProfile || {};
    const allLearners = sec ? sec.learners || [] : [];
    const males = this.getSortedLearners(allLearners, 'Male');
    const females = this.getSortedLearners(allLearners, 'Female');

    const rows = [
      ['OFFICIAL SUMMARY OF GRADES (TERM 1 - TERM 3)'],
      ['School', prof.schoolName || '', 'Teacher', prof.name || ''],
      ['Subject', cls.subjectName, 'Section', sec ? sec.name : '', 'School Year', sec ? sec.schoolYear : prof.schoolYear],
      [],
      ['No.', 'LRN', 'Learner Name (Last, First M.I.)', 'Gender', 'Term 1 Grade', 'Term 2 Grade', 'Term 3 Grade', 'Exact Average', 'Final Grade', 'Remarks', 'Academic Distinction']
    ];

    rows.push(['--- MALE LEARNERS ---']);
    males.forEach((l, idx) => {
      const s = this.computeLearnerSummaryStats(cls, l.id);
      const fullName = `${l.lastName}, ${l.firstName}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
      rows.push([
        idx + 1,
        `="${l.lrn || ''}"`,
        fullName,
        'Male',
        s.t1,
        s.t2,
        s.t3,
        s.exactAvg.toFixed(2),
        s.finalGrade,
        s.remarks,
        s.badge.label.replace(/^[^\w]+/, '').trim()
      ]);
    });

    rows.push([]);
    rows.push(['--- FEMALE LEARNERS ---']);
    females.forEach((l, idx) => {
      const s = this.computeLearnerSummaryStats(cls, l.id);
      const fullName = `${l.lastName}, ${l.firstName}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
      rows.push([
        idx + 1,
        `="${l.lrn || ''}"`,
        fullName,
        'Female',
        s.t1,
        s.t2,
        s.t3,
        s.exactAvg.toFixed(2),
        s.finalGrade,
        s.remarks,
        s.badge.label.replace(/^[^\w]+/, '').trim()
      ]);
    });

    const safeSubj = cls.subjectName.replace(/[^a-z0-9]/gi, '_');
    this.downloadCsvFile(`Summary_of_Grades_${safeSubj}.csv`, rows);
    this.toast('📥 Downloaded Summary of Grades Excel/CSV file!');
  },

  exportTermRecordCsv(clsId, termNum) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls) return;
    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const termRec = this.getTermRecord(cls, termNum);
    const weights = cls.weights || { ww: 25, pt: 40, st: 20, te: 15 };
    const allLearners = sec ? sec.learners || [] : [];
    const males = this.getSortedLearners(allLearners, 'Male');
    const females = this.getSortedLearners(allLearners, 'Female');

    const headerRow = ['No.', 'LRN', 'Learner Name', 'Gender'];
    const hpsRow = ['', '', 'HIGHEST POSSIBLE SCORE (HPS)', ''];

    ['ww', 'pt', 'st', 'te'].forEach(cKey => {
      const items = termRec[cKey].items || [];
      const totalHps = items.reduce((a, b) => a + (Number(b.hps) || 0), 0);
      items.forEach(it => {
        headerRow.push(it.label);
        hpsRow.push(it.hps);
      });
      headerRow.push(`${cKey.toUpperCase()} Total`, `${cKey.toUpperCase()} PS`, `${cKey.toUpperCase()} WS (${weights[cKey]}%)`);
      hpsRow.push(totalHps, '100.00', `${weights[cKey]}%`);
    });

    headerRow.push('Initial Grade', 'Term Grade', 'Status / Distinction');
    hpsRow.push('100.00', '100', '');

    const rows = [
      [`E-CLASS RECORD - TERM ${termNum} (${cls.subjectName})`],
      ['Section', sec ? sec.name : '', 'Transmutation', cls.useTransmutation ? 'DepEd Transmuted' : 'Raw Weighted'],
      [],
      headerRow,
      hpsRow
    ];

    const appendGroup = (groupTitle, list) => {
      rows.push([groupTitle]);
      list.forEach((l, idx) => {
        const scores = (termRec.scores && termRec.scores[l.id]) || {};
        const stats = this.computeLearnerTermStats(cls, termRec, l.id);
        const fullName = `${l.lastName}, ${l.firstName}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
        const row = [idx + 1, `="${l.lrn || ''}"`, fullName, l.gender];

        ['ww', 'pt', 'st', 'te'].forEach(cKey => {
          (termRec[cKey].items || []).forEach(it => {
            row.push(scores[it.id] !== undefined ? scores[it.id] : '');
          });
          const cStat = stats.comp[cKey];
          row.push(cStat.totalScore, cStat.ps.toFixed(2), cStat.ws.toFixed(2));
        });

        row.push(stats.initialGrade.toFixed(2), stats.termGrade, stats.badge.label.replace(/^[^\w]+/, '').trim());
        rows.push(row);
      });
    };

    appendGroup('--- MALE LEARNERS ---', males);
    rows.push([]);
    appendGroup('--- FEMALE LEARNERS ---', females);

    const safeSubj = cls.subjectName.replace(/[^a-z0-9]/gi, '_');
    this.downloadCsvFile(`ClassRecord_${safeSubj}_Term_${termNum}.csv`, rows);
    this.toast(`📥 Downloaded Term ${termNum} Class Record CSV!`);
  },

  exportAllTermsDetailedCsv(clsId) {
    this.exportTermRecordCsv(clsId, this.activeTerm || 1);
  },

  // ==========================================================
  // CONSOLIDATED SUMMARY OF GRADES ACROSS ALL SUBJECTS
  // (DEPED MASTER GRADING SHEET & EXPORT)
  // Supports Term 1, Term 2, Term 3, and Cumulative Final Rating
  // ==========================================================
  setConsolidatedSection(secId) {
    this.consolidatedSectionId = secId;
    this.activeSectionId = secId;
    this.render();
  },

  setConsolidatedTerm(termKey) {
    this.consolidatedTerm = termKey;
    this.render();
  },

  setConsolidatedFilter(filterKey) {
    this.consolidatedFilter = filterKey;
    this.render();
  },

  computeSectionConsolidatedGrades(sec, termTarget = null) {
    if (!sec) {
      sec = (this.data.sections || []).find(s => s.id === (this.consolidatedSectionId || this.activeSectionId)) || this.data.sections?.[0];
    }
    if (!sec) return null;

    const targetTerm = termTarget || this.consolidatedTerm || '1';
    const isFinal = targetTerm === 'final';
    const tNum = isFinal ? null : Number(targetTerm);

    let termLabel = 'Final Rating (All Terms 1–3 Cumulative)';
    let termShort = 'Final Rating';
    if (targetTerm === '1') {
      termLabel = 'Term 1 (1st Trimester / Quarter)';
      termShort = 'Term 1';
    } else if (targetTerm === '2') {
      termLabel = 'Term 2 (2nd Trimester / Quarter)';
      termShort = 'Term 2';
    } else if (targetTerm === '3') {
      termLabel = 'Term 3 (3rd Trimester / Quarter)';
      termShort = 'Term 3';
    }

    // Filter subjects belonging to this section AND to this specific term!
    // Include both owned Classrooms and Master-Grades-only External Subjects (grades from other teachers).
    const ownClss = (this.data.classrooms || []).filter(c => {
      if (c.sectionId !== sec.id) return false;
      if (isFinal) return true;
      const scope = c.termScope || 'all';
      return scope === 'all' || scope === targetTerm;
    });
    const extClss = (sec.externalSubjects || []).filter(ext => {
      if (isFinal) return true;
      const scope = ext.termScope || 'all';
      return scope === 'all' || scope === targetTerm;
    }).map(ext => Object.assign({}, ext, { isExternal: true }));
    const clss = [...ownClss, ...extClss];

    const learners = sec.learners || [];

    const parseExtGrade = val => {
      if (val === undefined || val === null || val === '') return null;
      const n = Number(val);
      if (!isFinite(n) || n < 50 || n > 100) return null;
      return Math.round(n);
    };

    const enriched = learners.map(l => {
      const subjectGrades = {};
      let sumFinal = 0;
      let validSubjCount = 0;
      let failedCount = 0;
      let hasBelow85 = false;

      clss.forEach(c => {
        let gradeVal = null;
        let t1 = 0, t2 = 0, t3 = 0, exactAvg = 0;

        if (c.isExternal) {
          const gRec = (c.grades && c.grades[l.id]) || {};
          const gt1 = parseExtGrade(gRec.t1);
          const gt2 = parseExtGrade(gRec.t2);
          const gt3 = parseExtGrade(gRec.t3);
          const gFinal = parseExtGrade(gRec.final);
          t1 = gt1 !== null ? gt1 : 0;
          t2 = gt2 !== null ? gt2 : 0;
          t3 = gt3 !== null ? gt3 : 0;

          if (isFinal) {
            const scope = c.termScope || 'all';
            if (scope === '1' || scope === '2' || scope === '3') {
              const scopeGrade = parseExtGrade(gRec['t' + scope]);
              gradeVal = scopeGrade !== null ? scopeGrade : gFinal;
              exactAvg = gradeVal !== null ? gradeVal : 0;
            } else if (gFinal !== null) {
              gradeVal = gFinal;
              exactAvg = gFinal;
            } else {
              const presentTerms = [gt1, gt2, gt3].filter(v => v !== null);
              if (presentTerms.length > 0) {
                exactAvg = presentTerms.reduce((a, b) => a + b, 0) / presentTerms.length;
                gradeVal = Math.round(exactAvg);
              }
            }
          } else {
            const specificGrade = parseExtGrade(gRec['t' + tNum]);
            if (specificGrade !== null) {
              gradeVal = specificGrade;
            } else if ((c.termScope || 'all') === targetTerm && gFinal !== null) {
              gradeVal = gFinal;
            }
            exactAvg = gradeVal !== null ? gradeVal : 0;
          }
        } else if (isFinal) {
          const scope = c.termScope || 'all';
          if (scope === '1' || scope === '2' || scope === '3') {
            // Subject is only taken in this specific term; its final grade is that term's grade
            const specificTermRec = this.getTermRecord(c, Number(scope));
            const termStats = this.computeLearnerTermStats(c, specificTermRec, l.id);
            gradeVal = termStats.termGrade;
            exactAvg = termStats.initialGrade;
            t1 = scope === '1' ? gradeVal : 0;
            t2 = scope === '2' ? gradeVal : 0;
            t3 = scope === '3' ? gradeVal : 0;
          } else {
            // Multi-term / Full Year subject; average across terms 1–3
            const summaryStats = this.computeLearnerSummaryStats(c, l.id);
            gradeVal = summaryStats.finalGrade;
            exactAvg = summaryStats.exactAvg;
            t1 = summaryStats.t1;
            t2 = summaryStats.t2;
            t3 = summaryStats.t3;
          }
        } else {
          // Viewing a specific term (Term 1, 2, or 3)
          const termRec = this.getTermRecord(c, tNum);
          const termStats = this.computeLearnerTermStats(c, termRec, l.id);
          gradeVal = termStats.termGrade;
          exactAvg = termStats.initialGrade;
        }

        subjectGrades[c.id] = {
          classroomId: c.id,
          subjectName: c.subjectName,
          isExternal: !!c.isExternal,
          finalGrade: gradeVal,
          termGrade: gradeVal,
          exactAvg,
          t1, t2, t3
        };

        if (typeof gradeVal === 'number' && !isNaN(gradeVal)) {
          sumFinal += gradeVal;
          validSubjCount++;
          if (gradeVal < 75) failedCount++;
          if (gradeVal < 85) hasBelow85 = true;
        }
      });

      const exactAverage = validSubjCount > 0 ? sumFinal / validSubjCount : 0;
      const generalAverage = validSubjCount > 0 ? Math.round(exactAverage) : 0;

      let actionTaken = 'PROMOTED';
      if (isFinal) {
        if (failedCount >= 1 && failedCount <= 2) {
          actionTaken = 'REMEDIAL';
        } else if (failedCount >= 3 || generalAverage < 75) {
          actionTaken = 'RETAINED';
        }
      } else {
        actionTaken = failedCount === 0 ? 'PASSED' : (failedCount <= 2 ? 'NEEDS INTERVENTION' : 'CRITICAL AT-RISK');
      }

      // DepEd DO 36, s. 2016: Candidate must have General Average >= 90 AND no final grade below 85 in ANY learning area
      let distinction = { label: 'Passed', tier: 'passed', code: 'Passed', badgeCls: 'badge-passed' };
      if (failedCount === 0 && !hasBelow85) {
        if (generalAverage >= 98) {
          distinction = { label: '🏆 With Highest Honors', tier: 'highest', code: 'Highest', badgeCls: 'badge-highest' };
        } else if (generalAverage >= 95) {
          distinction = { label: '🥇 With High Honors', tier: 'high', code: 'High', badgeCls: 'badge-high' };
        } else if (generalAverage >= 90) {
          distinction = { label: '🎖️ With Honors', tier: 'honors', code: 'Honors', badgeCls: 'badge-honors' };
        }
      } else if (failedCount === 0 && generalAverage >= 90 && hasBelow85) {
        distinction = { label: 'Passed (No Honors - Subj < 85)', tier: 'disqualified', code: 'Passed', badgeCls: 'badge-disqualified' };
      } else if (failedCount > 0) {
        if (isFinal) {
          if (actionTaken === 'REMEDIAL') {
            distinction = { label: `⚠️ Remedial (${failedCount} Deficient)`, tier: 'remedial', code: 'Remedial', badgeCls: 'badge-remedial' };
          } else {
            distinction = { label: `❌ Retained (${failedCount} Failed)`, tier: 'retained', code: 'Retained', badgeCls: 'badge-retained' };
          }
        } else {
          distinction = { label: `⚠️ ${failedCount} Deficient (<75)`, tier: 'remedial', code: 'Deficient', badgeCls: 'badge-remedial' };
        }
      }

      return {
        learner: l,
        subjectGrades,
        exactAverage,
        generalAverage,
        failedCount,
        hasBelow85,
        actionTaken,
        distinction
      };
    });

    // Subject averages across all learners
    const subjectAverages = {};
    clss.forEach(c => {
      const grades = enriched
        .map(x => x.subjectGrades[c.id]?.finalGrade)
        .filter(g => typeof g === 'number' && !isNaN(g));
      subjectAverages[c.id] = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
    });

    const genAvgs = enriched.map(x => x.generalAverage).filter(g => typeof g === 'number' && !isNaN(g));
    const sectionOverallAvg = genAvgs.length ? (genAvgs.reduce((a, b) => a + b, 0) / genAvgs.length).toFixed(1) : '—';

    return {
      section: sec,
      classrooms: clss,
      learnersSummary: enriched,
      subjectAverages,
      sectionOverallAvg,
      termKey: targetTerm,
      termLabel,
      termShort,
      isFinal
    };
  },

  renderConsolidatedGradesView() {
    const allSecs = this.data.sections || [];
    if (!allSecs.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">📑</div>
          <h3>No Sections Available Yet</h3>
          <p style="margin:6px 0 16px;">Create a section or import your SF1 to view the Consolidated Summary of Grades across all subjects.</p>
          <button class="btn btn-teal" onclick="app.openSectionModal()">➕ Create Section</button>
        </div>
      `;
    }

    const sec = allSecs.find(s => s.id === (this.consolidatedSectionId || this.activeSectionId)) || allSecs[0];
    this.consolidatedSectionId = sec.id;
    this.activeSectionId = sec.id;

    const res = this.computeSectionConsolidatedGrades(sec);
    const clss = res.classrooms;
    const enriched = res.learnersSummary;
    const prof = this.data.teacherProfile || {};
    const theme = this.getTheme(sec.themeId || 'teal');
    const ksKey = window.getSectionKeyStage ? window.getSectionKeyStage(sec) : 'ks3';
    const ksMeta = (window.KEY_STAGES && window.KEY_STAGES[ksKey]) || window.KEY_STAGES.all;

    const highestHonors = enriched.filter(x => x.distinction.tier === 'highest').sort((a, b) => b.exactAverage - a.exactAverage);
    const highHonors = enriched.filter(x => x.distinction.tier === 'high').sort((a, b) => b.exactAverage - a.exactAverage);
    const withHonors = enriched.filter(x => x.distinction.tier === 'honors').sort((a, b) => b.exactAverage - a.exactAverage);
    const totalHonorsCount = highestHonors.length + highHonors.length + withHonors.length;

    const promotedList = enriched.filter(x => x.actionTaken === 'PROMOTED');
    const remedialList = enriched.filter(x => x.actionTaken === 'REMEDIAL');
    const retainedList = enriched.filter(x => x.actionTaken === 'RETAINED');
    const atRiskList = enriched.filter(x => x.actionTaken === 'REMEDIAL' || x.actionTaken === 'RETAINED' || x.failedCount > 0);

    const filterFn = item => {
      if (this.consolidatedFilter === 'honors') return item.distinction.tier === 'highest' || item.distinction.tier === 'high' || item.distinction.tier === 'honors';
      if (this.consolidatedFilter === 'promoted') return item.actionTaken === 'PROMOTED';
      if (this.consolidatedFilter === 'at-risk') return item.actionTaken === 'REMEDIAL' || item.actionTaken === 'RETAINED' || item.failedCount > 0;
      return true;
    };

    const males = enriched.filter(x => (x.learner.gender || '').toLowerCase() === 'male').filter(filterFn);
    const females = enriched.filter(x => (x.learner.gender || '').toLowerCase() === 'female').filter(filterFn);

    const totalSubjs = clss.length;

    // Helper to render table row
    const renderLearnerRow = (item, idx) => {
      const l = item.learner;
      const fullName = `${this.escape(l.lastName || '')}, ${this.escape(l.firstName || '')}${l.middleInitial ? ' ' + this.escape(l.middleInitial) + '.' : ''}`;
      const hasDeficiency = item.failedCount > 0;
      const isHonors = item.distinction.tier === 'highest' || item.distinction.tier === 'high' || item.distinction.tier === 'honors';

      const activeExtTermKey = res.isFinal ? 'final' : String(res.termKey);
      const subjectCells = clss.map(c => {
        const sg = item.subjectGrades[c.id];
        const gradeVal = sg && typeof sg.finalGrade === 'number' ? sg.finalGrade : '—';
        const isFailing = typeof gradeVal === 'number' && gradeVal < 75;
        const isBelow85 = typeof gradeVal === 'number' && gradeVal < 85;
        if (c.isExternal) {
          return `
            <td class="cons-cell-grade ${isFailing ? 'cons-grade-fail' : ''} ${isBelow85 && isHonors ? 'cons-grade-warn' : ''}">
              <input
                type="number"
                min="60"
                max="100"
                step="1"
                class="cons-ext-grade-input no-print"
                data-ext-cell="${c.id}:${l.id}"
                value="${typeof gradeVal === 'number' ? gradeVal : ''}"
                placeholder="—"
                aria-label="External grade for ${this.escape(l.lastName || '')} in ${this.escape(c.subjectName || '')}"
                onchange="app.updateExternalGrade('${sec.id}', '${c.id}', '${l.id}', '${activeExtTermKey}', this.value)"
              />
              <span class="print-only">${gradeVal}</span>
            </td>
          `;
        }
        return `
          <td class="cons-cell-grade ${isFailing ? 'cons-grade-fail' : ''} ${isBelow85 && isHonors ? 'cons-grade-warn' : ''}">
            ${gradeVal}
          </td>
        `;
      }).join('');

      let actionBadgeHtml = '';
      if (item.actionTaken === 'PROMOTED') {
        actionBadgeHtml = `<span class="master-badge badge-promoted">PROMOTED</span>`;
      } else if (item.actionTaken === 'REMEDIAL') {
        actionBadgeHtml = `<span class="master-badge badge-remedial">REMEDIAL</span>`;
      } else {
        actionBadgeHtml = `<span class="master-badge badge-retained">RETAINED</span>`;
      }

      let distinctionBadgeHtml = '';
      if (item.distinction.tier === 'highest') {
        distinctionBadgeHtml = `<span class="master-badge badge-highest">🏆 Highest Honors</span>`;
      } else if (item.distinction.tier === 'high') {
        distinctionBadgeHtml = `<span class="master-badge badge-high">🥇 High Honors</span>`;
      } else if (item.distinction.tier === 'honors') {
        distinctionBadgeHtml = `<span class="master-badge badge-honors">🎖️ With Honors</span>`;
      } else if (item.distinction.tier === 'disqualified') {
        distinctionBadgeHtml = `<span class="master-badge badge-disqualified" title="General Average is >=90 but disqualified from honors due to final rating <85 in one or more subjects">Passed (Subj &lt; 85)</span>`;
      } else if (hasDeficiency) {
        distinctionBadgeHtml = `<span class="master-badge badge-remedial">${this.escape(item.distinction.label)}</span>`;
      } else {
        distinctionBadgeHtml = `<span class="master-badge badge-passed">Passed</span>`;
      }

      return `
        <tr class="cons-row ${hasDeficiency ? 'cons-row-deficient' : ''}">
          <td class="cons-cell-num">${idx + 1}</td>
          <td class="cons-cell-lrn"><code>${this.escape(l.lrn || '—')}</code></td>
          <td class="cons-cell-name">
            ${this.renderAvatar(l.avatar, 24, l.gender === 'Female' ? '👧' : '👦')}
            <strong>${fullName}</strong>
          </td>
          <td class="cons-cell-gender">${this.escape(l.gender || '—')}</td>
          ${subjectCells}
          <td class="cons-cell-genavg">
            <strong>${item.generalAverage || '—'}</strong>
          </td>
          <td class="cons-cell-failed ${item.failedCount > 0 ? 'text-danger' : 'text-muted'}">
            ${item.failedCount}
          </td>
          <td class="cons-cell-action">${actionBadgeHtml}</td>
          <td class="cons-cell-distinction">${distinctionBadgeHtml}</td>
        </tr>
      `;
    };

    // Calculate male / female group averages
    const renderGroupAvgRow = (groupLabel, groupItems) => {
      if (!groupItems.length || !totalSubjs) return '';
      const subjAvgCells = clss.map(c => {
        const grades = groupItems.map(x => x.subjectGrades[c.id]?.finalGrade).filter(g => typeof g === 'number' && !isNaN(g));
        const avg = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
        return `<td class="cons-cell-grade font-bold">${avg}</td>`;
      }).join('');

      const genAvgs = groupItems.map(x => x.generalAverage).filter(g => typeof g === 'number' && !isNaN(g));
      const groupGenAvg = genAvgs.length ? (genAvgs.reduce((a, b) => a + b, 0) / genAvgs.length).toFixed(1) : '—';

      return `
        <tr class="cons-group-avg-row">
          <td colspan="4" style="text-align:right;font-weight:800;letter-spacing:0.04em;">
            ${groupLabel.toUpperCase()} AVERAGE (${groupItems.length} LEARNERS):
          </td>
          ${subjAvgCells}
          <td class="cons-cell-genavg font-bold">${groupGenAvg}</td>
          <td colspan="3"></td>
        </tr>
      `;
    };

    // Section Overall Average row
    const renderSectionAvgRow = () => {
      if (!enriched.length || !totalSubjs) return '';
      const subjAvgCells = clss.map(c => {
        const grades = enriched.map(x => x.subjectGrades[c.id]?.finalGrade).filter(g => typeof g === 'number' && !isNaN(g));
        const avg = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
        return `<td class="cons-cell-grade font-bold" style="background:#EFF6FF;color:#1E40AF;">${avg}</td>`;
      }).join('');

      return `
        <tr class="cons-overall-avg-row">
          <td colspan="4" style="text-align:right;font-weight:900;letter-spacing:0.05em;color:#1E3A8A;">
            🏛️ OVERALL SECTION GENERAL AVERAGE (${enriched.length} LEARNERS):
          </td>
          ${subjAvgCells}
          <td class="cons-cell-genavg" style="background:#DBEAFE;color:#1E3A8A;font-weight:900;font-size:15px;">
            ${res.sectionOverallAvg}
          </td>
          <td colspan="3" style="background:#EFF6FF;"></td>
        </tr>
      `;
    };

    return `
      <!-- OFFICIAL PRINTABLE HEADER -->
      <div class="print-only-header">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Republic of the Philippines • Department of Education</div>
        <div style="font-size:11px;font-weight:600;color:#475569;">${this.escape(prof.region || 'NCR')} • Schools Division of ${this.escape(prof.division || 'Quezon City')}</div>
        <h2 style="font-size:18px;margin:4px 0;font-weight:800;">${this.escape(prof.schoolName || 'School Name')}</h2>
        <div style="font-size:13px;font-weight:800;color:#1E1B4B;margin-top:4px;">
          CONSOLIDATED SUMMARY OF GRADES ACROSS ALL LEARNING AREAS — ${this.escape(res.termLabel.toUpperCase())}
        </div>
        <div style="font-size:12px;font-weight:700;margin-top:2px;">
          Section: ${this.escape(sec.name)} &nbsp;|&nbsp;
          Grading Scope: ${this.escape(res.termLabel)} &nbsp;|&nbsp;
          School Year: ${this.escape(sec.schoolYear || prof.schoolYear || '2026-2027')} &nbsp;|&nbsp;
          Track / Strand: ${this.escape(sec.trackStrand || 'General')} &nbsp;|&nbsp;
          Adviser: ${this.escape(prof.name || 'Adviser')}
        </div>
      </div>

      <!-- TOP CONTROLS BAR (SCREEN ONLY) -->
      <div class="no-print" style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="app.navigate('sections')">
            ⬅️ Sections
          </button>
          <div style="display:flex;align-items:center;gap:8px;background:#fff;padding:6px 12px;border-radius:12px;border:2px solid #CBD5E1;">
            <span style="font-size:12px;font-weight:800;color:#64748B;">🏫 Section:</span>
            <select
              style="border:none;font-weight:800;font-size:14px;color:#1E1B4B;outline:none;background:transparent;cursor:pointer;"
              onchange="app.setConsolidatedSection(this.value)"
            >
              ${allSecs.map(s => `<option value="${s.id}" ${s.id === sec.id ? 'selected' : ''}>${this.escape(s.name)} (${(s.learners || []).length} learners)</option>`).join('')}
            </select>
          </div>

          <!-- TERM / PERIOD SELECTOR CHOICES (Term 1, Term 2, Term 3, or Final Rating) -->
          <div style="display:flex;align-items:center;gap:4px;background:#F1F5F9;padding:4px 6px;border-radius:12px;border:2px solid #CBD5E1;">
            <span style="font-size:11px;font-weight:800;color:#475569;padding:0 4px;">⏱️ Term:</span>
            <button
              class="btn btn-sm ${res.termKey === '1' ? 'btn-primary' : 'btn-outline'}"
              style="${res.termKey === '1' ? 'font-weight:800;box-shadow:0 2px 4px rgba(0,0,0,0.12);' : 'background:#fff;border-color:transparent;color:#475569;'}"
              onclick="app.setConsolidatedTerm('1')"
              title="Show grades for Term 1 (1st Trimester / Quarter)"
            >
              Term 1
            </button>
            <button
              class="btn btn-sm ${res.termKey === '2' ? 'btn-primary' : 'btn-outline'}"
              style="${res.termKey === '2' ? 'font-weight:800;box-shadow:0 2px 4px rgba(0,0,0,0.12);' : 'background:#fff;border-color:transparent;color:#475569;'}"
              onclick="app.setConsolidatedTerm('2')"
              title="Show grades for Term 2 (2nd Trimester / Quarter)"
            >
              Term 2
            </button>
            <button
              class="btn btn-sm ${res.termKey === '3' ? 'btn-primary' : 'btn-outline'}"
              style="${res.termKey === '3' ? 'font-weight:800;box-shadow:0 2px 4px rgba(0,0,0,0.12);' : 'background:#fff;border-color:transparent;color:#475569;'}"
              onclick="app.setConsolidatedTerm('3')"
              title="Show grades for Term 3 (3rd Trimester / Quarter)"
            >
              Term 3
            </button>
            <button
              class="btn btn-sm ${res.termKey === 'final' ? 'btn-emerald' : 'btn-outline'}"
              style="${res.termKey === 'final' ? 'font-weight:800;box-shadow:0 2px 4px rgba(0,0,0,0.12);' : 'background:#fff;border-color:transparent;color:#475569;'}"
              onclick="app.setConsolidatedTerm('final')"
              title="Show Cumulative Final Ratings (Average across Terms 1–3) and Promotion Status"
            >
              🏆 Final Rating (All Terms)
            </button>
          </div>

          <button class="btn btn-primary btn-sm" onclick="app.openAddExternalSubjectModal('${sec.id}')" title="Manually add another teacher's subject and input learners' grades here without creating a classroom">
            ➕ Add External Subject
          </button>
          <button class="btn btn-teal btn-sm" onclick="app.triggerConsolidatedEcrImport('${sec.id}')" title="Import another teacher's E-Class Record Excel file (reads final/term grades only — will not create a new classroom or section)">
            📥 Import E-Class Record (Grades Only)
          </button>
          <input type="file" id="consolidatedEcrFileInput" accept=".xlsx,.xls" style="display:none;" onchange="app.handleConsolidatedEcrImportFile(event)">

          ${clss.length < 5 ? `
            <button class="btn btn-sunshine btn-sm" onclick="app.seedSampleSubjectsForSection('${sec.id}')" title="Auto-populate standard SHS Core / JHS subjects with realistic scores so you can test complete consolidation">
              ✨ Add Standard ${ksKey === 'ks4' ? 'SHS' : 'JHS'} Subjects (${clss.length} present)
            </button>
          ` : ''}
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-amber" onclick="app.navigate('deped-reports', '${sec.id}')" title="Generate printable SF9 Report Cards, Honor/Attendance Certificates, and SMEA Accomplishment Reports">
            📜 SF9, Certificates &amp; SMEA
          </button>
          <button class="btn btn-emerald" onclick="app.exportConsolidatedGradesXlsx('${sec.id}')" title="Download official formatted DepEd multi-subject master sheet with formulas and signatures">
            🏛️ Download Master Sheet (.xlsx)
          </button>
          <button class="btn btn-teal" onclick="app.exportConsolidatedGradesCsv('${sec.id}')" title="Export clean multi-subject grade summary in CSV format">
            📥 Download Master CSV
          </button>
          <button class="btn btn-primary" onclick="app.printMasterGrades()" title="Print clean landscape master sheet">
            🖨️ Print Master Grade Sheet
          </button>
        </div>
      </div>

      <!-- HERO CONSOLIDATED BANNER -->
      <div class="hero-banner no-print" style="background:${theme.gradient};margin-bottom:20px;padding:22px 28px;">
        <div class="hero-teacher-info">
          <div class="hero-avatar">📑</div>
          <div>
            <div class="hero-greeting">Consolidated Summary of Grades: ${this.escape(sec.name)}</div>
            <div class="hero-meta">
              <span class="hero-pill">🏛️ ${this.escape(ksMeta.shortLabel)}</span>
              <span class="hero-pill" style="background:rgba(255,255,255,0.25);border:1.5px solid rgba(255,255,255,0.6);font-weight:800;">
                ⏱️ Scope: ${this.escape(res.termLabel)}
              </span>
              <span class="hero-pill">📚 ${clss.length} Learning Areas / Subjects</span>
              <span class="hero-pill">📈 Section Gen. Average: <strong>${res.sectionOverallAvg}</strong></span>
              <span class="hero-pill">🏅 Honor Roll: <strong>${totalHonorsCount}</strong></span>
              <span class="hero-pill">✅ Promoted / Passed: <strong>${promotedList.length}</strong></span>
              <span class="hero-pill">⚠️ At-Risk / Deficient: <strong>${remedialList.length + retainedList.length}</strong></span>
            </div>
          </div>
        </div>
      </div>

      <!-- HONORS & AT-RISK SPOTLIGHT CARDS (SCREEN ONLY) -->
      <div class="honor-spotlight-grid no-print">
        <div class="spotlight-card gold">
          <div class="spotlight-header" style="color:#92400E;">
            <span>🏆 Highest Honors (98–100)</span>
            <span class="gender-pill" style="background:#FEF3C7;color:#92400E;">${highestHonors.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              highestHonors.length
                ? highestHonors.map(x => `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.generalAverage})</strong></span>`).join('')
                : `<span style="font-size:12px;color:#94A3B8;font-weight:600;">None yet in this range</span>`
            }
          </div>
        </div>

        <div class="spotlight-card silver">
          <div class="spotlight-header" style="color:#1E293B;">
            <span>🥇 High Honors (95–97)</span>
            <span class="gender-pill" style="background:#E2E8F0;color:#1E293B;">${highHonors.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              highHonors.length
                ? highHonors.map(x => `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.generalAverage})</strong></span>`).join('')
                : `<span style="font-size:12px;color:#94A3B8;font-weight:600;">None yet in this range</span>`
            }
          </div>
        </div>

        <div class="spotlight-card bronze">
          <div class="spotlight-header" style="color:#78350F;">
            <span>🎖️ With Honors (90–94)</span>
            <span class="gender-pill" style="background:#FDE68A;color:#78350F;">${withHonors.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              withHonors.length
                ? withHonors.map(x => `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong>(${x.generalAverage})</strong></span>`).join('')
                : `<span style="font-size:12px;color:#94A3B8;font-weight:600;">None yet in this range</span>`
            }
          </div>
        </div>

        <div class="spotlight-card risk">
          <div class="spotlight-header" style="color:#991B1B;">
            <span>⚠️ Deficient / Needs Intervention</span>
            <span class="gender-pill" style="background:#FEE2E2;color:#991B1B;">${atRiskList.length}</span>
          </div>
          <div class="spotlight-chips">
            ${
              atRiskList.length
                ? atRiskList.map(x => `<span class="spotlight-chip">${this.renderAvatar(x.learner.avatar, 20, '🧒')} ${this.escape(x.learner.lastName)}, ${this.escape(x.learner.firstName)} <strong style="color:#DC2626;">(${x.generalAverage} • ${x.failedCount} fail)</strong></span>`).join('')
                : `<span style="font-size:12px;color:#059669;font-weight:700;">🎉 No failing learners in this term!</span>`
            }
          </div>
        </div>
      </div>

      <!-- SUBJECT AVERAGES BREAKDOWN PILLS -->
      ${clss.length > 0 ? `
        <div class="no-print" style="background:#fff;border-radius:16px;border:2px solid #E2E8F0;padding:14px 18px;margin-bottom:18px;">
          <div style="font-size:12px;font-weight:800;color:#64748B;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;">
            📊 Subject Class Averages for ${this.escape(res.termLabel)} (${clss.length} Subjects)
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${clss.map(c => `
              <div style="display:inline-flex;align-items:center;gap:6px;background:#F8FAFC;border:1.5px solid #CBD5E1;border-radius:10px;padding:5px 10px;font-size:12px;">
                <span style="font-weight:700;color:#334155;">${this.escape(c.subjectName)}:</span>
                <span style="font-weight:900;color:#0F172A;background:#E2E8F0;padding:2px 6px;border-radius:6px;">${res.subjectAverages[c.id]}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- FILTER PILLS BAR -->
      <div class="comp-filter-bar no-print" style="margin-bottom:14px;">
        <div class="comp-pills">
          <button class="comp-pill ${this.consolidatedFilter === 'all' ? 'active-all' : ''}" onclick="app.setConsolidatedFilter('all')">
            👥 All Learners (${enriched.length})
          </button>
          <button class="comp-pill ${this.consolidatedFilter === 'honors' ? 'active-ww' : ''}" onclick="app.setConsolidatedFilter('honors')">
            🎖️ Honors Candidates (${totalHonorsCount})
          </button>
          <button class="comp-pill ${this.consolidatedFilter === 'promoted' ? 'active-pt' : ''}" onclick="app.setConsolidatedFilter('promoted')">
            ✅ ${res.isFinal ? 'Promoted Only' : 'Passing Only'} (${promotedList.length})
          </button>
          <button class="comp-pill ${this.consolidatedFilter === 'at-risk' ? 'active-te' : ''}" onclick="app.setConsolidatedFilter('at-risk')">
            ⚠️ Deficient / At-Risk (${atRiskList.length})
          </button>
        </div>
      </div>

      <!-- CONSOLIDATED MASTER GRADES TABLE -->
      <div class="consolidated-table-wrap">
        <table class="consolidated-table">
          <thead>
            <!-- TIER 1 SUPER HEADERS -->
            <tr class="cons-super-header">
              <th colspan="4" class="cons-super-th" style="background:#1E293B;color:#fff;">LEARNER BASIC INFORMATION</th>
              <th colspan="${Math.max(1, totalSubjs)}" class="cons-super-th" style="background:#0F766E;color:#fff;">
                LEARNING AREAS / SUBJECTS (${res.isFinal ? 'FINAL RATINGS' : `TERM ${res.termKey} RATINGS`})
              </th>
              <th colspan="4" class="cons-super-th" style="background:#3730A3;color:#fff;">
                CONSOLIDATED EVALUATION (${res.isFinal ? 'DEPED DO 8 &amp; 36' : `TERM ${res.termKey}`})
              </th>
            </tr>
            <!-- TIER 2 COLUMN HEADERS -->
            <tr class="cons-col-header">
              <th style="width:40px;">No.</th>
              <th style="width:130px;">LRN</th>
              <th style="width:240px;text-align:left;">Learner's Full Name</th>
              <th style="width:65px;">Gender</th>
              ${clss.length ? clss.map(c => `
                <th class="cons-subj-th ${c.isExternal ? 'cons-subj-th-ext' : ''}" title="${this.escape(c.subjectName)}${c.teacherName ? ' — ' + this.escape(c.teacherName) : ''} (${c.termScope && c.termScope !== 'all' ? 'Term ' + c.termScope : 'All Terms'})">
                  <div class="cons-subj-label">${this.escape(c.subjectName)}</div>
                  ${c.isExternal ? `
                    <div class="cons-ext-badge" title="${c.source === 'ecr_import' ? 'Imported from E-Class Record (Grades Only)' : 'Manual External Subject'}">
                      ${c.teacherName ? `👤 ${this.escape(c.teacherName)}` : 'Other Teacher'}
                    </div>
                  ` : ''}
                  ${res.isFinal ? `
                    <div style="margin-top:3px;">
                      <span style="font-size:9.5px;font-weight:800;background:rgba(15,118,110,0.12);color:#0F766E;padding:1px 5px;border-radius:4px;">
                        ${c.termScope && c.termScope !== 'all' ? `Term ${c.termScope}` : 'All Terms'}
                      </span>
                    </div>
                  ` : ''}
                  ${c.isExternal ? `
                    <div class="cons-ext-subj-actions no-print">
                      <button type="button" class="cons-ext-mini-btn" onclick="app.openAddExternalSubjectModal('${sec.id}', '${c.id}')" title="Edit External Subject Info">✏️</button>
                      <button type="button" class="cons-ext-mini-btn danger" onclick="app.deleteExternalSubject('${sec.id}', '${c.id}')" title="Remove External Subject from Master Grades">🗑️</button>
                    </div>
                  ` : ''}
                </th>
              `).join('') : '<th class="cons-subj-th">No Subjects Configured for This Term</th>'}
              <th style="width:90px;" class="cons-metric-th" title="Arithmetic mean of subject ratings">General Average (${res.isFinal ? 'Final' : `T${res.termKey}`})</th>
              <th style="width:75px;" class="cons-metric-th" title="Number of subjects with rating < 75">Failed Subj.</th>
              <th style="width:115px;" class="cons-metric-th">${res.isFinal ? 'Action Taken' : `Term ${res.termKey} Status`}</th>
              <th style="width:175px;" class="cons-metric-th">${res.isFinal ? 'Academic Distinction' : `Term ${res.termKey} Honors`}</th>
            </tr>
          </thead>
          <tbody>
            ${clss.length === 0 ? `
              <tr>
                <td colspan="9" style="text-align:center;padding:36px 20px;background:#FFFBEB;color:#92400E;">
                  <div style="font-size:32px;margin-bottom:8px;">⏱️</div>
                  <strong style="font-size:15px;display:block;margin-bottom:6px;">No subjects are linked to ${this.escape(res.termLabel)} under "${this.escape(sec.name)}".</strong>
                  <div style="font-size:12px;color:#78350F;margin-bottom:14px;">Add your own classroom subject, manually add another teacher's subject grades, or import an E-Class Record (.xlsx) for final grades only.</div>
                  <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                    <button class="btn btn-teal btn-sm" onclick="app.openClassroomModal(null, '${sec.id}')">➕ Add My Classroom Subject</button>
                    <button class="btn btn-primary btn-sm" onclick="app.openAddExternalSubjectModal('${sec.id}')">➕ Add External Subject</button>
                    <button class="btn btn-emerald btn-sm" onclick="app.triggerConsolidatedEcrImport('${sec.id}')">📥 Import E-Class Record (Grades Only)</button>
                  </div>
                </td>
              </tr>
            ` : `
              <!-- MALE LEARNERS SECTION -->
              <tr class="cons-gender-banner male">
                <td colspan="${4 + totalSubjs + 4}">
                  👦 MALE LEARNERS (${males.length})
                </td>
              </tr>
              ${males.length ? males.map((it, idx) => renderLearnerRow(it, idx)).join('') : `
                <tr>
                  <td colspan="${4 + totalSubjs + 4}" style="text-align:center;padding:16px;color:#94A3B8;">
                    No male learners matching current filter.
                  </td>
                </tr>
              `}
              ${renderGroupAvgRow('Male', males)}

              <!-- FEMALE LEARNERS SECTION -->
              <tr class="cons-gender-banner female">
                <td colspan="${4 + totalSubjs + 4}">
                  👧 FEMALE LEARNERS (${females.length})
                </td>
              </tr>
              ${females.length ? females.map((it, idx) => renderLearnerRow(it, idx)).join('') : `
                <tr>
                  <td colspan="${4 + totalSubjs + 4}" style="text-align:center;padding:16px;color:#94A3B8;">
                    No female learners matching current filter.
                  </td>
                </tr>
              `}
              ${renderGroupAvgRow('Female', females)}

              <!-- OVERALL SECTION AVERAGE -->
              ${renderSectionAvgRow()}
            `}
          </tbody>
        </table>
      </div>

      <!-- DEPED SUMMARY MATRIX (DO 8 & DO 36) -->
      <div style="margin-top:28px;background:#FFFFFF;border-radius:18px;border:2px solid #E2E8F0;padding:20px 24px;">
        <h4 style="margin:0 0 12px;font-size:14px;font-weight:800;color:#1E293B;letter-spacing:0.04em;text-transform:uppercase;">
          📋 Official Summary: ${this.escape(res.termLabel)}
        </h4>
        <div style="overflow-x:auto;">
          <table class="deped-table" style="font-size:13px;width:100%;max-width:760px;">
            <thead>
              <tr style="background:#F8FAFC;">
                <th style="padding:10px 14px;">Indicator / Criteria</th>
                <th style="text-align:center;width:100px;">Male</th>
                <th style="text-align:center;width:100px;">Female</th>
                <th style="text-align:center;width:100px;font-weight:900;">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>${res.isFinal ? 'Promoted' : `Passed Term ${res.termKey}`}</strong> (Gen. Avg &ge; 75 &amp; No Deficiencies)</td>
                <td style="text-align:center;">${males.filter(x => x.actionTaken === 'PROMOTED' || x.actionTaken === 'PASSED').length}</td>
                <td style="text-align:center;">${females.filter(x => x.actionTaken === 'PROMOTED' || x.actionTaken === 'PASSED').length}</td>
                <td style="text-align:center;font-weight:800;color:#059669;">${promotedList.length}</td>
              </tr>
              <tr>
                <td><strong>${res.isFinal ? 'Conditional / Remedial' : `At-Risk in Term ${res.termKey}`}</strong> (Failed 1 to 2 Learning Areas)</td>
                <td style="text-align:center;">${males.filter(x => x.actionTaken === 'REMEDIAL' || (x.failedCount >= 1 && x.failedCount <= 2)).length}</td>
                <td style="text-align:center;">${females.filter(x => x.actionTaken === 'REMEDIAL' || (x.failedCount >= 1 && x.failedCount <= 2)).length}</td>
                <td style="text-align:center;font-weight:800;color:#D97706;">${remedialList.length}</td>
              </tr>
              <tr>
                <td><strong>${res.isFinal ? 'Retained' : `Critical At-Risk in Term ${res.termKey}`}</strong> (Failed 3+ Learning Areas or Gen. Avg &lt; 75)</td>
                <td style="text-align:center;">${males.filter(x => x.actionTaken === 'RETAINED' || x.failedCount >= 3 || x.generalAverage < 75).length}</td>
                <td style="text-align:center;">${females.filter(x => x.actionTaken === 'RETAINED' || x.failedCount >= 3 || x.generalAverage < 75).length}</td>
                <td style="text-align:center;font-weight:800;color:#DC2626;">${retainedList.length}</td>
              </tr>
              <tr style="background:#FFFBEB;">
                <td><strong>🏆 With Highest Honors</strong> (Gen. Avg 98–100 &amp; No Rating &lt; 85)</td>
                <td style="text-align:center;">${males.filter(x => x.distinction.tier === 'highest').length}</td>
                <td style="text-align:center;">${females.filter(x => x.distinction.tier === 'highest').length}</td>
                <td style="text-align:center;font-weight:800;color:#92400E;">${highestHonors.length}</td>
              </tr>
              <tr style="background:#FFFBEB;">
                <td><strong>🥇 With High Honors</strong> (Gen. Avg 95–97 &amp; No Rating &lt; 85)</td>
                <td style="text-align:center;">${males.filter(x => x.distinction.tier === 'high').length}</td>
                <td style="text-align:center;">${females.filter(x => x.distinction.tier === 'high').length}</td>
                <td style="text-align:center;font-weight:800;color:#92400E;">${highHonors.length}</td>
              </tr>
              <tr style="background:#FFFBEB;">
                <td><strong>🎖️ With Honors</strong> (Gen. Avg 90–94 &amp; No Rating &lt; 85)</td>
                <td style="text-align:center;">${males.filter(x => x.distinction.tier === 'honors').length}</td>
                <td style="text-align:center;">${females.filter(x => x.distinction.tier === 'honors').length}</td>
                <td style="text-align:center;font-weight:800;color:#92400E;">${withHonors.length}</td>
              </tr>
              <tr style="background:#F1F5F9;font-weight:900;">
                <td>TOTAL ENROLLED LEARNERS</td>
                <td style="text-align:center;">${enriched.filter(x => (x.learner.gender || '').toLowerCase() === 'male').length}</td>
                <td style="text-align:center;">${enriched.filter(x => (x.learner.gender || '').toLowerCase() === 'female').length}</td>
                <td style="text-align:center;color:#1E1B4B;font-size:14px;">${enriched.length}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- DEPED OFFICIAL SIGNATURES BLOCK -->
      <div class="print-signatures" style="margin-top:32px;display:flex;justify-content:space-between;gap:40px;flex-wrap:wrap;">
        <div style="flex:1;min-width:240px;">
          <div style="font-size:12px;font-weight:700;color:#64748B;margin-bottom:38px;">Prepared by:</div>
          <div style="border-bottom:1.5px solid #0F172A;font-weight:800;font-size:14px;padding-bottom:4px;text-align:center;">
            ${this.escape(prof.name || 'Teacher')}
          </div>
          <div style="font-size:12px;color:#475569;text-align:center;margin-top:4px;">Class Adviser</div>
        </div>

        <div style="flex:1;min-width:240px;">
          <div style="font-size:12px;font-weight:700;color:#64748B;margin-bottom:38px;">Certified Correct:</div>
          <div style="border-bottom:1.5px solid #0F172A;font-weight:800;font-size:14px;padding-bottom:4px;text-align:center;">
            ${this.escape(prof.schoolHead || 'Principal / School Head')}
          </div>
          <div style="font-size:12px;color:#475569;text-align:center;margin-top:4px;">School Principal / Head</div>
        </div>
      </div>
    `;
  },

  exportConsolidatedGradesXlsx(secId = null) {
    const sec = secId
      ? (this.data.sections || []).find(s => s.id === secId)
      : (this.data.sections || []).find(s => s.id === (this.consolidatedSectionId || this.activeSectionId)) || this.data.sections?.[0];
    if (!sec) {
      this.toast('⚠️ No section found to export.');
      return;
    }
    const res = this.computeSectionConsolidatedGrades(sec);
    if (!res || !res.learnersSummary.length) {
      this.toast('⚠️ No learners found in this section to export.');
      return;
    }
    try {
      const fileName = window.DepEdTemplateExporter.exportConsolidatedMasterXlsx(
        sec,
        res.classrooms,
        this.data.teacherProfile || {},
        res.learnersSummary,
        {
          termKey: res.termKey,
          termLabel: res.termLabel
        }
      );
      this.toast(`🏛️ Downloaded ${fileName}!`);
    } catch (err) {
      console.error('Export Consolidated XLSX error:', err);
      this.toast('❌ Failed to export Excel file: ' + err.message);
    }
  },

  exportConsolidatedGradesCsv(secId = null) {
    const sec = secId
      ? (this.data.sections || []).find(s => s.id === secId)
      : (this.data.sections || []).find(s => s.id === (this.consolidatedSectionId || this.activeSectionId)) || this.data.sections?.[0];
    if (!sec) return;
    const res = this.computeSectionConsolidatedGrades(sec);
    if (!res) return;

    const prof = this.data.teacherProfile || {};
    const clss = res.classrooms;

    const headerRow = ['No.', 'LRN', "Learner's Full Name", 'Gender'];
    clss.forEach(c => headerRow.push(c.subjectName));
    headerRow.push(
      `General Average (${res.isFinal ? 'Final' : `Term ${res.termKey}`})`,
      'Failed Subjects',
      res.isFinal ? 'Action Taken' : `Term ${res.termKey} Status`,
      res.isFinal ? 'Academic Distinction' : `Term ${res.termKey} Honors`
    );

    const rows = [
      [`DEPARTMENT OF EDUCATION - CONSOLIDATED SUMMARY OF GRADES (${res.termLabel.toUpperCase()})`],
      ['School', prof.schoolName || '', 'School ID', prof.schoolId || ''],
      ['Grade & Section', sec.name || '', 'Grading Period', res.termLabel],
      ['School Year', sec.schoolYear || prof.schoolYear || '2026-2027', 'Class Adviser', prof.name || ''],
      ['Date Generated', new Date().toLocaleDateString('en-PH'), '', ''],
      [],
      headerRow
    ];

    const appendCsvGroup = (groupLabel, groupItems) => {
      rows.push([`--- ${groupLabel.toUpperCase()} (${groupItems.length}) ---`]);
      groupItems.forEach((item, idx) => {
        const l = item.learner;
        const fullName = `${l.lastName || ''}, ${l.firstName || ''}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
        const row = [idx + 1, `="${l.lrn || ''}"`, fullName, l.gender || groupLabel];
        clss.forEach(c => {
          const g = item.subjectGrades[c.id];
          row.push(g && typeof g.finalGrade === 'number' ? g.finalGrade : '');
        });
        row.push(
          item.generalAverage,
          item.failedCount,
          item.actionTaken,
          item.distinction?.label ? item.distinction.label.replace(/^[^\w]+/, '').trim() : 'Passed'
        );
        rows.push(row);
      });
    };

    const males = res.learnersSummary.filter(x => (x.learner.gender || '').toLowerCase() === 'male');
    const females = res.learnersSummary.filter(x => (x.learner.gender || '').toLowerCase() === 'female');

    appendCsvGroup('Male', males);
    rows.push([]);
    appendCsvGroup('Female', females);

    const cleanSec = (sec.name || 'Section').replace(/[^a-z0-9]/gi, '_');
    const termTag = res.isFinal ? 'Final_Rating' : `Term_${res.termKey}`;
    this.downloadCsvFile(`DepEd_Consolidated_Grades_${cleanSec}_${termTag}.csv`, rows);
    this.toast(`📥 Downloaded ${res.termLabel} Consolidated CSV!`);
  },

  seedSampleSubjectsForSection(secId = null) {
    const sec = secId
      ? (this.data.sections || []).find(s => s.id === secId)
      : (this.data.sections || []).find(s => s.id === (this.consolidatedSectionId || this.activeSectionId)) || this.data.sections?.[0];
    if (!sec) return;
    const added = window.seedSampleSubjectsForSection ? window.seedSampleSubjectsForSection(sec, this.data) : 0;
    if (added > 0) {
      this.saveData(`✨ Added ${added} standard core subjects to ${sec.name}!`);
      this.render();
    } else {
      this.toast('ℹ️ All standard core subjects are already present in this section.');
    }
  },

  // ==========================================================
  // MASTER GRADES (ALL) — EXTERNAL SUBJECTS & GRADES-ONLY ECR IMPORT
  // ==========================================================
  normalizePersonNameToken(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[.,'"`()-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  },

  findMatchingSectionLearner(secLearners, parsedLearner) {
    const targetLast = this.normalizePersonNameToken(parsedLearner.lastName);
    const targetFirst = this.normalizePersonNameToken(parsedLearner.firstName);
    if (!targetLast) return null;

    // 1. Exact LRN match (if real LRN exists on both sides)
    const lrnClean = String(parsedLearner.lrn || '').trim();
    if (/^\d{12}$/.test(lrnClean)) {
      const byLrn = secLearners.find(l => String(l.lrn || '').trim() === lrnClean);
      if (byLrn) return byLrn;
    }

    // 2. Exact Last Name + First Name match
    const exact = secLearners.find(l =>
      this.normalizePersonNameToken(l.lastName) === targetLast &&
      this.normalizePersonNameToken(l.firstName) === targetFirst
    );
    if (exact) return exact;

    // 3. Last Name + First Token of First Name (handles middle-initial variations)
    const targetFirstWord = targetFirst.split(' ')[0] || '';
    if (targetFirstWord) {
      return secLearners.find(l => {
        const lLast = this.normalizePersonNameToken(l.lastName);
        const lFirstWord = (this.normalizePersonNameToken(l.firstName).split(' ')[0]) || '';
        return lLast === targetLast && lFirstWord === targetFirstWord;
      }) || null;
    }
    return null;
  },

  openAddExternalSubjectModal(secId, extId = null) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    const ext = extId ? (sec.externalSubjects || []).find(x => x.id === extId) : null;
    const titleEl = document.getElementById('externalGradesModalTitle');
    const bodyEl = document.getElementById('externalGradesModalBody');
    if (!bodyEl) return;

    if (titleEl) {
      titleEl.innerHTML = ext
        ? `<span>✏️</span><span>Edit External Subject (${this.escape(sec.name)})</span>`
        : `<span>➕</span><span>Add External Subject Grades (${this.escape(sec.name)})</span>`;
    }

    const defaultScope = ext
      ? (ext.termScope || 'all')
      : (this.consolidatedTerm && this.consolidatedTerm !== 'final' ? String(this.consolidatedTerm) : 'all');

    bodyEl.innerHTML = `
      <form onsubmit="app.saveExternalSubject(event)">
        <input type="hidden" id="extSubjSecId" value="${this.escape(sec.id)}">
        <input type="hidden" id="extSubjId" value="${ext ? this.escape(ext.id) : ''}">

        <div class="alert-banner alert-teal" style="margin-bottom:16px;">
          <div>📌</div>
          <div style="font-size:12.5px;">
            <strong>Master Grades Only:</strong> External subjects let you record grades from <strong>other teachers</strong> in this section's Master Summary without creating an extra classroom in your My Classrooms list.
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group">
            <label>Subject / Learning Area Name *</label>
            <input type="text" id="extSubjName" required value="${ext ? this.escape(ext.subjectName) : ''}" placeholder="e.g. English 9, Mathematics 10, Physics 1">
          </div>
          <div class="form-group">
            <label>Subject Teacher (Optional)</label>
            <input type="text" id="extSubjTeacher" value="${ext ? this.escape(ext.teacherName || '') : ''}" placeholder="e.g. Ms. Maria Santos">
          </div>
          <div class="form-group">
            <label>Term Scope</label>
            <select id="extSubjTermScope">
              <option value="all" ${defaultScope === 'all' ? 'selected' : ''}>All Terms (Full Year / Trimester Average)</option>
              <option value="1" ${defaultScope === '1' ? 'selected' : ''}>Term 1 Only</option>
              <option value="2" ${defaultScope === '2' ? 'selected' : ''}>Term 2 Only</option>
              <option value="3" ${defaultScope === '3' ? 'selected' : ''}>Term 3 Only</option>
            </select>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px;">
          <button type="button" class="btn btn-outline" onclick="app.closeModal('modalExternalGrades')">Cancel</button>
          <button type="submit" class="btn btn-emerald">
            ${ext ? '💾 Save Changes' : '➕ Add Subject Column & Enter Grades'}
          </button>
        </div>
      </form>
    `;

    this.openModal('modalExternalGrades');
    setTimeout(() => {
      const inp = document.getElementById('extSubjName');
      if (inp) inp.focus();
    }, 60);
  },

  saveExternalSubject(e) {
    e.preventDefault();
    const secId = document.getElementById('extSubjSecId')?.value;
    const extId = document.getElementById('extSubjId')?.value;
    const subjectName = (document.getElementById('extSubjName')?.value || '').trim();
    const teacherName = (document.getElementById('extSubjTeacher')?.value || '').trim();
    const termScope = document.getElementById('extSubjTermScope')?.value || 'all';
    if (!secId || !subjectName) return;

    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    if (!Array.isArray(sec.externalSubjects)) sec.externalSubjects = [];

    const nowIso = new Date().toISOString();
    if (extId) {
      const existing = sec.externalSubjects.find(x => x.id === extId);
      if (existing) {
        existing.subjectName = subjectName;
        existing.teacherName = teacherName;
        existing.termScope = termScope;
        existing.updatedAt = nowIso;
      }
      this.closeModal('modalExternalGrades');
      this.saveData(`✏️ Updated external subject "${subjectName}"!`);
      this.render();
      return;
    }

    const newExt = {
      id: `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      subjectName,
      teacherName,
      termScope,
      source: 'manual',
      grades: {},
      createdAt: nowIso,
      updatedAt: nowIso
    };
    sec.externalSubjects.push(newExt);
    this.closeModal('modalExternalGrades');
    this.saveData(`➕ Added "${subjectName}" to Master Grades! Type learner ratings directly in the table.`);
    this.render();
  },

  deleteExternalSubject(secId, extId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec || !Array.isArray(sec.externalSubjects)) return;
    const target = sec.externalSubjects.find(x => x.id === extId);
    if (!target) return;
    if (!confirm(`Remove external subject "${target.subjectName}" and its entered grades from ${sec.name}'s Master Grades?`)) return;

    sec.externalSubjects = sec.externalSubjects.filter(x => x.id !== extId);
    this.recordDeletionTombstone('externalSubjects', extId);
    this.saveData(`🗑️ Removed "${target.subjectName}" from Master Grades.`);
    this.render();
  },

  updateExternalGrade(secId, extId, learnerId, termKey, rawVal) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec || !Array.isArray(sec.externalSubjects)) return;
    const ext = sec.externalSubjects.find(x => x.id === extId);
    if (!ext) return;
    if (!ext.grades || typeof ext.grades !== 'object') ext.grades = {};

    const trimmed = String(rawVal ?? '').trim();
    const prevRec = Object.assign({}, ext.grades[learnerId] || {});

    if (trimmed === '') {
      if (termKey === 'final') {
        delete prevRec.final;
      } else {
        delete prevRec[`t${termKey}`];
        const remaining = ['t1', 't2', 't3']
          .map(k => prevRec[k])
          .filter(v => typeof v === 'number' && !isNaN(v));
        if (remaining.length > 0) {
          prevRec.final = Math.round(remaining.reduce((a, b) => a + b, 0) / remaining.length);
        } else {
          delete prevRec.final;
        }
      }
    } else {
      const parsed = Number(trimmed);
      if (isNaN(parsed) || parsed < 50 || parsed > 100) {
        this.toast('⚠️ Grade must be a number between 50 and 100 (or leave blank to clear).', 'error');
        this.render();
        return;
      }
      const rounded = Math.round(parsed);
      if (termKey === 'final') {
        prevRec.final = rounded;
      } else {
        prevRec[`t${termKey}`] = rounded;
        const present = ['t1', 't2', 't3']
          .map(k => prevRec[k])
          .filter(v => typeof v === 'number' && !isNaN(v));
        if (present.length > 0) {
          prevRec.final = Math.round(present.reduce((a, b) => a + b, 0) / present.length);
        }
      }
    }

    if (Object.keys(prevRec).length === 0) {
      delete ext.grades[learnerId];
    } else {
      ext.grades[learnerId] = prevRec;
    }
    ext.updatedAt = new Date().toISOString();

    const activeCellKey = document.activeElement && document.activeElement.getAttribute
      ? document.activeElement.getAttribute('data-ext-cell')
      : null;

    this.saveData(null);
    this.render();

    if (activeCellKey && typeof document !== 'undefined') {
      const nextInp = document.querySelector(`.cons-ext-grade-input[data-ext-cell="${CSS && CSS.escape ? CSS.escape(activeCellKey) : activeCellKey}"]`);
      if (nextInp) {
        nextInp.focus();
        if (typeof nextInp.select === 'function') nextInp.select();
      }
    }
  },

  triggerConsolidatedEcrImport(secId) {
    this._pendingConsolidatedEcrTargetSecId = secId;
    const inp = document.getElementById('consolidatedEcrFileInput');
    if (inp) {
      inp.value = '';
      inp.click();
    }
  },

  async handleConsolidatedEcrImportFile(e) {
    const file = e && e.target && e.target.files ? e.target.files[0] : null;
    if (e && e.target) e.target.value = '';
    if (!file) return;

    const secId = this._pendingConsolidatedEcrTargetSecId || this.consolidatedSectionId || this.activeSectionId;
    const sec = (this.data.sections || []).find(s => s.id === secId) || this.data.sections?.[0];
    if (!sec) {
      this.toast('⚠️ Please select or create a Section first.', 'error');
      return;
    }

    if (typeof window.XLSX === 'undefined' || !window.DepEdTemplateExporter || !window.DepEdTemplateExporter.parseEcrWorkbook) {
      this.toast('❌ Excel parser is still loading. Please try again in a second.', 'error');
      return;
    }

    this.toast('⏳ Reading E-Class Record grades (no classroom or section will be created)...');
    try {
      const buffer = await file.arrayBuffer();
      const wb = window.XLSX.read(new Uint8Array(buffer), { type: 'array' });
      const parsed = window.DepEdTemplateExporter.parseEcrWorkbook(wb, file.name);
      this.prepareExternalEcrImportReview(sec, parsed, file.name);
    } catch (err) {
      console.error('Consolidated ECR import error:', err);
      this.toast('❌ Could not read E-Class Record: ' + (err.message || err), 'error');
    }
  },

  prepareExternalEcrImportReview(sec, parsed, filename = '') {
    const secLearners = sec.learners || [];
    const gradesMap = parsed.extractedGradesByLearnerId || {};
    const matched = [];
    const unmatched = [];
    let gradesFoundCount = 0;

    (parsed.learners || []).forEach(impLearner => {
      const gRec = gradesMap[impLearner.id] || { t1: null, t2: null, t3: null, final: null };
      const hasAnyGrade = [gRec.t1, gRec.t2, gRec.t3, gRec.final].some(v => typeof v === 'number');
      if (hasAnyGrade) gradesFoundCount++;

      const match = this.findMatchingSectionLearner(secLearners, impLearner);
      if (match) {
        matched.push({ sectionLearner: match, importedLearner: impLearner, grades: gRec });
      } else {
        unmatched.push({ importedLearner: impLearner, grades: gRec, selected: false });
      }
    });

    const subjName = (parsed.classroomInfo && parsed.classroomInfo.subjectName) || 'Imported Subject';
    const teacherName = (parsed.schoolInfo && parsed.schoolInfo.teacherName) || '';
    const existingSameSubj = (sec.externalSubjects || []).find(
      x => this.normalizePersonNameToken(x.subjectName) === this.normalizePersonNameToken(subjName)
    );

    this._pendingExternalEcrImport = {
      secId: sec.id,
      secName: sec.name,
      filename,
      subjectName: subjName,
      teacherName,
      termScope: 'all',
      replaceExtId: existingSameSubj ? existingSameSubj.id : '',
      matched,
      unmatched,
      gradesFoundCount,
      totalParsedCount: (parsed.learners || []).length
    };

    this.renderExternalEcrImportReviewModal();
    this.openModal('modalExternalGrades');
  },

  togglePendingExternalLearner(idx, checked) {
    if (!this._pendingExternalEcrImport || !this._pendingExternalEcrImport.unmatched[idx]) return;
    this._pendingExternalEcrImport.unmatched[idx].selected = !!checked;
    const btnAdd = document.getElementById('btnImportAddSelectedLearners');
    if (btnAdd) {
      const selCount = this._pendingExternalEcrImport.unmatched.filter(u => u.selected).length;
      btnAdd.disabled = selCount === 0;
      btnAdd.textContent = selCount > 0
        ? `✅ Add ${selCount} Selected Student${selCount > 1 ? 's' : ''} to Section & Import Grades`
        : '✅ Add Selected Students to Section & Import Grades';
    }
  },

  toggleAllPendingExternalLearners(checked) {
    if (!this._pendingExternalEcrImport) return;
    this._pendingExternalEcrImport.unmatched.forEach(u => { u.selected = !!checked; });
    this.renderExternalEcrImportReviewModal();
  },

  renderExternalEcrImportReviewModal() {
    const pending = this._pendingExternalEcrImport;
    if (!pending) return;

    const titleEl = document.getElementById('externalGradesModalTitle');
    const bodyEl = document.getElementById('externalGradesModalBody');
    if (!bodyEl) return;

    if (titleEl) {
      titleEl.innerHTML = `<span>📥</span><span>Import Grades Only — ${this.escape(pending.secName)}</span>`;
    }

    const unmatchedCount = pending.unmatched.length;
    const selectedUnmatchedCount = pending.unmatched.filter(u => u.selected).length;

    const formatGradePill = g => {
      const parts = [];
      if (typeof g.t1 === 'number') parts.push(`T1: <strong>${g.t1}</strong>`);
      if (typeof g.t2 === 'number') parts.push(`T2: <strong>${g.t2}</strong>`);
      if (typeof g.t3 === 'number') parts.push(`T3: <strong>${g.t3}</strong>`);
      if (typeof g.final === 'number') parts.push(`<span style="color:#0F766E;">Final: <strong>${g.final}</strong></span>`);
      return parts.length ? parts.join(' · ') : '<span style="color:#94A3B8;">No grades yet</span>';
    };

    bodyEl.innerHTML = `
      <div class="alert-banner alert-teal" style="margin-bottom:14px;">
        <div>ℹ️</div>
        <div style="font-size:12.5px;">
          <strong>Grades-Only Consolidation:</strong> This will <strong>NOT create a new Classroom or Section</strong>. Only the subject's grades from <code>${this.escape(pending.filename)}</code> will be added to <strong>${this.escape(pending.secName)}</strong>'s Master Grades.
        </div>
      </div>

      <div class="form-grid" style="margin-bottom:12px;">
        <div class="form-group">
          <label>Subject Name (from E-Class Record)</label>
          <input type="text" id="extImportSubjectName" value="${this.escape(pending.subjectName)}" oninput="if(app._pendingExternalEcrImport) app._pendingExternalEcrImport.subjectName = this.value">
        </div>
        <div class="form-group">
          <label>Subject Teacher</label>
          <input type="text" id="extImportTeacherName" value="${this.escape(pending.teacherName)}" oninput="if(app._pendingExternalEcrImport) app._pendingExternalEcrImport.teacherName = this.value">
        </div>
      </div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <span class="badge-pill" style="background:#ECFDF5;color:#065F46;padding:6px 12px;border-radius:999px;font-weight:700;font-size:12px;">
          ✅ Matched in Section: ${pending.matched.length} learner${pending.matched.length === 1 ? '' : 's'}
        </span>
        <span class="badge-pill" style="background:#EFF6FF;color:#1E40AF;padding:6px 12px;border-radius:999px;font-weight:700;font-size:12px;">
          📊 Learners with Grades Found: ${pending.gradesFoundCount} / ${pending.totalParsedCount}
        </span>
        ${unmatchedCount > 0 ? `
          <span class="badge-pill" style="background:#FFF7ED;color:#C2410C;padding:6px 12px;border-radius:999px;font-weight:700;font-size:12px;">
            ⚠️ Not in Section: ${unmatchedCount} learner${unmatchedCount === 1 ? '' : 's'}
          </span>
        ` : ''}
      </div>

      ${pending.replaceExtId ? `
        <div style="background:#F0FDF4;border:1px solid #86EFAC;border-radius:10px;padding:10px 12px;font-size:12px;color:#166534;margin-bottom:12px;">
          🔄 An external subject named <strong>"${this.escape(pending.subjectName)}"</strong> already exists in Master Grades for this section — importing will update its grades cleanly.
        </div>
      ` : ''}

      ${pending.gradesFoundCount === 0 ? `
        <div style="background:#FEF2F2;border:1px solid #FCA5A5;border-radius:10px;padding:10px 12px;font-size:12px;color:#991B1B;margin-bottom:12px;">
          ⚠️ No numeric term or final grades were detected inside this E-Class Record yet. Importing will still create the external subject column so you can type grades manually.
        </div>
      ` : ''}

      ${unmatchedCount > 0 ? `
        <div class="ext-import-unmatched-box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong style="color:#9A3412;font-size:13.5px;">⚠️ ${unmatchedCount} Learner${unmatchedCount > 1 ? 's' : ''} Not Found in "${this.escape(pending.secName)}"</strong>
              <div style="font-size:12px;color:#7C2D12;margin-top:2px;">
                These names appear in the imported E-Class Record, but are not currently enrolled in this section. Choose whether to add them to <strong>${this.escape(pending.secName)}</strong> or skip them:
              </div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-outline btn-xs" onclick="app.toggleAllPendingExternalLearners(true)">Select All</button>
              <button type="button" class="btn btn-outline btn-xs" onclick="app.toggleAllPendingExternalLearners(false)">Unselect All</button>
            </div>
          </div>

          <div class="ext-import-unmatched-list">
            ${pending.unmatched.map((u, idx) => {
              const l = u.importedLearner;
              const fullName = `${l.lastName || ''}, ${l.firstName || ''}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
              return `
                <label class="ext-import-unmatched-row" style="cursor:pointer;">
                  <div style="display:flex;align-items:center;gap:10px;">
                    <input type="checkbox" ${u.selected ? 'checked' : ''} onchange="app.togglePendingExternalLearner(${idx}, this.checked)">
                    <div>
                      <div style="font-weight:700;color:#1E293B;">${this.escape(fullName)}</div>
                      <div style="font-size:11px;color:#64748B;">${this.escape(l.gender || 'Unspecified')}</div>
                    </div>
                  </div>
                  <div style="font-size:11.5px;text-align:right;color:#334155;">
                    ${formatGradePill(u.grades)}
                  </div>
                </label>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;margin-top:18px;">
        <button type="button" class="btn btn-outline" onclick="app._pendingExternalEcrImport=null;app.closeModal('modalExternalGrades')">Cancel</button>
        ${unmatchedCount > 0 ? `
          <button type="button" class="btn btn-teal" onclick="app.confirmExternalEcrImport(false)">
            Import Matched Only (Skip Unmatched)
          </button>
          <button type="button" id="btnImportAddSelectedLearners" class="btn btn-emerald" ${selectedUnmatchedCount === 0 ? 'disabled' : ''} onclick="app.confirmExternalEcrImport(true)">
            ${selectedUnmatchedCount > 0
              ? `✅ Add ${selectedUnmatchedCount} Selected Student${selectedUnmatchedCount > 1 ? 's' : ''} to Section &amp; Import Grades`
              : '✅ Add Selected Students to Section &amp; Import Grades'}
          </button>
        ` : `
          <button type="button" class="btn btn-emerald" onclick="app.confirmExternalEcrImport(false)">
            ✅ Import Final &amp; Term Grades (${pending.matched.length} Matched)
          </button>
        `}
      </div>
    `;
  },

  confirmExternalEcrImport(addSelectedUnmatched = false) {
    const pending = this._pendingExternalEcrImport;
    if (!pending) return;

    const sec = (this.data.sections || []).find(s => s.id === pending.secId);
    if (!sec) return;
    if (!Array.isArray(sec.learners)) sec.learners = [];
    if (!Array.isArray(sec.externalSubjects)) sec.externalSubjects = [];

    const subjectName = (pending.subjectName || '').trim() || 'Imported Subject';
    const teacherName = (pending.teacherName || '').trim();
    const nowIso = new Date().toISOString();

    let ext = pending.replaceExtId
      ? sec.externalSubjects.find(x => x.id === pending.replaceExtId)
      : null;

    if (ext) {
      ext.subjectName = subjectName;
      ext.teacherName = teacherName;
      ext.source = 'ecr_import';
      ext.updatedAt = nowIso;
      if (!ext.grades || typeof ext.grades !== 'object') ext.grades = {};
    } else {
      ext = {
        id: `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subjectName,
        teacherName,
        termScope: pending.termScope || 'all',
        source: 'ecr_import',
        grades: {},
        createdAt: nowIso,
        updatedAt: nowIso
      };
      sec.externalSubjects.push(ext);
    }

    const writeGrade = (learnerId, gRec) => {
      if (!gRec) return;
      const entry = Object.assign({}, ext.grades[learnerId] || {});
      if (typeof gRec.t1 === 'number') entry.t1 = gRec.t1;
      if (typeof gRec.t2 === 'number') entry.t2 = gRec.t2;
      if (typeof gRec.t3 === 'number') entry.t3 = gRec.t3;
      if (typeof gRec.final === 'number') entry.final = gRec.final;
      if (Object.keys(entry).length > 0) {
        ext.grades[learnerId] = entry;
      }
    };

    pending.matched.forEach(m => {
      writeGrade(m.sectionLearner.id, m.grades);
    });

    let addedLearnersCount = 0;
    if (addSelectedUnmatched) {
      const toAdd = pending.unmatched.filter(u => u.selected);
      toAdd.forEach((u, i) => {
        const newL = Object.assign({}, u.importedLearner, {
          id: `lrn-imp-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`
        });
        sec.learners.push(newL);
        writeGrade(newL.id, u.grades);
        addedLearnersCount++;
      });
    }

    this._pendingExternalEcrImport = null;
    this.closeModal('modalExternalGrades');

    const extraMsg = addedLearnersCount > 0 ? ` + added ${addedLearnersCount} new learner${addedLearnersCount > 1 ? 's' : ''} to ${sec.name}` : '';
    this.saveData(`✅ Imported "${subjectName}" grades (${pending.matched.length + addedLearnersCount} learner${pending.matched.length + addedLearnersCount === 1 ? '' : 's'})${extraMsg}!`);
    this.render();
  },

  // ==========================================================
  // VIEW 7: DAILY ATTENDANCE TRACKER & MONTHLY SF2 (BITE 4)
  // ==========================================================
  setAttendanceSection(secId) {
    this.activeSectionId = secId;
    if (!this.data.attendance[secId]) {
      this.seedSampleAttendanceForSection(secId, false);
    }
    this.render();
  },

  setAttendanceDate(dateStr) {
    if (!dateStr) return;
    this.attendanceDate = dateStr;
    this.render();
  },

  stepAttendanceDate(deltaDays) {
    const dt = new Date(this.attendanceDate + 'T12:00:00');
    dt.setDate(dt.getDate() + deltaDays);
    this.attendanceDate = dt.toISOString().slice(0, 10);
    this.render();
  },

  setAttendanceToday() {
    this.attendanceDate = new Date().toISOString().slice(0, 10);
    this.render();
  },

  setAttendanceViewMode(mode) {
    this.attendanceViewMode = mode;
    this.render();
  },

  setAttendanceLayoutMode(mode) {
    this.attendanceLayoutMode = mode;
    this.render();
  },

  setAttendanceFilter(filter) {
    this.attendanceFilter = filter;
    this.render();
  },

  setAttendanceSearch(query) {
    this.attendanceSearchQuery = (query || '').toLowerCase().trim();
    this.render();
  },

  getDayAttendanceMap(secId, dateStr) {
    if (!this.data.attendance) this.data.attendance = {};
    if (!this.data.attendance[secId]) this.data.attendance[secId] = {};
    if (!this.data.attendance[secId][dateStr]) {
      this.data.attendance[secId][dateStr] = {};
    }
    return this.data.attendance[secId][dateStr];
  },

  updateAttendanceCountersInDOM(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    const dayMap = this.getDayAttendanceMap(secId, this.attendanceDate);
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let unmarkedCount = 0;

    (sec.learners || []).forEach(l => {
      const st = dayMap[l.id];
      if (st === 'Present') presentCount++;
      else if (st === 'Absent') absentCount++;
      else if (st === 'Late') lateCount++;
      else if (st === 'Excused') excusedCount++;
      else unmarkedCount++;
    });

    const totalLearners = (sec.learners || []).length;
    const dailyRate = totalLearners
      ? Math.round(((presentCount + lateCount + excusedCount) / totalLearners) * 100)
      : 100;

    const pEl = document.getElementById('att-counter-present');
    const aEl = document.getElementById('att-counter-absent');
    const lEl = document.getElementById('att-counter-late');
    const eEl = document.getElementById('att-counter-excused');
    const uEl = document.getElementById('att-counter-unmarked');
    if (pEl) pEl.textContent = `✅ Present: ${presentCount}`;
    if (aEl) aEl.textContent = `❌ Absent: ${absentCount}`;
    if (lEl) lEl.textContent = `⏰ Late: ${lateCount}`;
    if (eEl) eEl.textContent = `📄 Excused: ${excusedCount}`;
    if (uEl) {
      uEl.textContent = unmarkedCount > 0 ? `❔ Unmarked: ${unmarkedCount}` : `📈 Rate: ${dailyRate}%`;
    }

    const floatEl = document.getElementById('attMobileStickyCounters');
    if (floatEl) {
      floatEl.innerHTML = `
        <span style="font-size:12px;font-weight:800;">
          ${presentCount} Pres • <span style="color:#FCA5A5;">${absentCount} Abs</span> • <span style="color:#FDE68A;">${lateCount} Late</span>
          ${unmarkedCount > 0 ? ` • <span style="color:#CBD5E1;">${unmarkedCount} Left</span>` : ''}
        </span>
      `;
    }
  },

  setLearnerAttendanceStatus(secId, learnerId, status) {
    const dayMap = this.getDayAttendanceMap(secId, this.attendanceDate);
    if (dayMap[learnerId] === status) {
      delete dayMap[learnerId];
    } else {
      dayMap[learnerId] = status;
    }
    this.saveData(false);

    // Fast in-place DOM update so the mobile screen never flickers or jumps!
    const rowEl = document.getElementById(`att-list-row-${learnerId}`);
    const cardEl = document.getElementById(`att-card-${learnerId}`);
    const newStatus = dayMap[learnerId] || '';
    const statusEmoji =
      newStatus === 'Present'
        ? '✅'
        : newStatus === 'Absent'
        ? '❌'
        : newStatus === 'Late'
        ? '⏰'
        : newStatus === 'Excused'
        ? '📄'
        : '❔';
    const statusLabel = newStatus || 'Unmarked';

    if (rowEl) {
      rowEl.className = `att-list-row ${newStatus ? 'status-' + newStatus : 'status-Unmarked'}`;
      const badge = rowEl.querySelector('.att-current-badge');
      if (badge) {
        badge.className = `att-current-badge ${newStatus ? 'status-' + newStatus : 'status-Unmarked'}`;
        badge.innerHTML = `${statusEmoji} ${statusLabel}`;
      }
      const buttons = rowEl.querySelectorAll('.att-mini-btn');
      buttons.forEach(btn => {
        const btnStat = btn.getAttribute('data-status');
        if (btnStat === newStatus) {
          btn.classList.add(`active-${btnStat}`);
        } else {
          btn.classList.remove(`active-${btnStat}`);
        }
      });
      this.updateAttendanceCountersInDOM(secId);
    } else if (cardEl) {
      cardEl.className = `attendance-card ${newStatus ? 'status-' + newStatus : ''}`;
      const buttons = cardEl.querySelectorAll('.att-btn');
      buttons.forEach(btn => {
        const btnStat = btn.getAttribute('data-status');
        if (btnStat === newStatus) {
          btn.classList.add(`active-${btnStat}`);
        } else {
          btn.classList.remove(`active-${btnStat}`);
        }
      });
      this.updateAttendanceCountersInDOM(secId);
    } else {
      const scrollPos = window.scrollY;
      this.render();
      if (typeof window !== 'undefined' && scrollPos) {
        window.scrollTo({ top: scrollPos, behavior: 'instant' });
      }
    }
  },

  markEveryonePresent(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    const dayMap = this.getDayAttendanceMap(secId, this.attendanceDate);
    (sec.learners || []).forEach(l => {
      dayMap[l.id] = 'Present';
    });
    this.saveData(`✅ Marked all ${sec.learners.length} learners Present for ${this.attendanceDate}!`);
    this.render();
  },

  clearAttendanceForDate(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    if (!confirm(`Clear attendance records for ${this.attendanceDate}?`)) return;
    if (this.data.attendance && this.data.attendance[secId]) {
      delete this.data.attendance[secId][this.attendanceDate];
    }
    this.saveData(`🧹 Cleared attendance for ${this.attendanceDate}.`);
    this.render();
  },

  computeMonthlyAttendanceStats(secId, monthPrefix) {
    const secAttendance = (this.data.attendance && this.data.attendance[secId]) || {};
    const recordedDates = Object.keys(secAttendance)
      .filter(d => d.startsWith(monthPrefix) && Object.keys(secAttendance[d] || {}).length > 0)
      .sort();

    const perLearner = {};
    const sec = (this.data.sections || []).find(s => s.id === secId);
    (sec?.learners || []).forEach(l => {
      let present = 0;
      let absent = 0;
      let late = 0;
      let excused = 0;
      recordedDates.forEach(d => {
        const st = secAttendance[d][l.id];
        if (st === 'Present') present++;
        else if (st === 'Absent') absent++;
        else if (st === 'Late') late++;
        else if (st === 'Excused') excused++;
      });
      const totalDays = recordedDates.length;
      const rate = totalDays > 0 ? ((present + late + excused) / totalDays) * 100 : 100;
      perLearner[l.id] = {
        present,
        absent,
        late,
        excused,
        totalDays,
        rate
      };
    });

    return {
      recordedDates,
      perLearner
    };
  },

  renderAttendanceView() {
    if (!this.data.sections || !this.data.sections.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">📅</div>
          <h3>No Sections Available</h3>
          <p style="margin:6px 0 16px;">Create a Section first to start tracking daily attendance.</p>
          <button class="btn btn-primary" onclick="app.openSectionModal()">➕ Create Section</button>
        </div>
      `;
    }

    const sec =
      this.data.sections.find(s => s.id === this.activeSectionId) ||
      this.data.sections[0];
    this.activeSectionId = sec.id;
    const theme = this.getTheme(sec.themeId);
    const prof = this.data.teacherProfile || {};

    const allLearners = sec.learners || [];
    const males = this.getSortedLearners(allLearners, 'Male');
    const females = this.getSortedLearners(allLearners, 'Female');

    const dayMap = this.getDayAttendanceMap(sec.id, this.attendanceDate);
    const monthPrefix = this.attendanceDate.slice(0, 7); // YYYY-MM
    const monthStats = this.computeMonthlyAttendanceStats(sec.id, monthPrefix);

    // Count today's statuses
    let presentCount = 0;
    let absentCount = 0;
    let lateCount = 0;
    let excusedCount = 0;
    let unmarkedCount = 0;

    allLearners.forEach(l => {
      const st = dayMap[l.id];
      if (st === 'Present') presentCount++;
      else if (st === 'Absent') absentCount++;
      else if (st === 'Late') lateCount++;
      else if (st === 'Excused') excusedCount++;
      else unmarkedCount++;
    });

    const dailyRate = allLearners.length
      ? Math.round(((presentCount + lateCount + excusedCount) / allLearners.length) * 100)
      : 100;

    return `
      <!-- OFFICIAL PRINTABLE HEADER -->
      <div class="print-only-header">
        <div style="font-size:12px;font-weight:700;text-transform:uppercase;">Department of Education • School Form 2 (SF2) Attendance Report</div>
        <h2 style="font-size:20px;margin:4px 0;">${this.escape(prof.schoolName || 'School Name')}</h2>
        <div style="font-size:14px;font-weight:700;">
          Section: ${this.escape(sec.name)} &nbsp;|&nbsp;
          Month / Date: ${this.escape(this.attendanceViewMode === 'monthly' ? monthPrefix : this.attendanceDate)} &nbsp;|&nbsp;
          School Year: ${this.escape(sec.schoolYear || prof.schoolYear)}
        </div>
      </div>

      <!-- TOP BAR: SECTION SELECTOR, DATE NAVIGATOR & ACTION BUTTONS -->
      <div class="att-controls-card no-print">
        <div class="att-controls-row">
          <div class="att-select-group">
            <span class="att-group-label">🏫 Section:</span>
            <select class="att-select-input" onchange="app.setAttendanceSection(this.value)">
              ${this.data.sections
                .map(
                  s => `<option value="${s.id}" ${s.id === sec.id ? 'selected' : ''}>${this.escape(s.name)} (${s.learners.length} Learners)</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="att-date-group">
            <button class="icon-btn" title="Previous Day" onclick="app.stepAttendanceDate(-1)">◀</button>
            <input
              type="date"
              class="att-date-input"
              value="${this.escape(this.attendanceDate)}"
              onchange="app.setAttendanceDate(this.value)"
            />
            <button class="icon-btn" title="Next Day" onclick="app.stepAttendanceDate(1)">▶</button>
            <button class="btn btn-outline btn-sm att-today-btn" onclick="app.setAttendanceToday()">Today</button>
          </div>
        </div>

        <div class="att-controls-actions">
          <button class="btn btn-emerald att-action-main-btn" onclick="app.markEveryonePresent('${sec.id}')">
            ✅ Mark Everyone Present (1-Click)
          </button>
          <div class="att-secondary-actions">
            <button type="button" class="btn btn-sm sync-phone-btn jal-onetap-sync-btn" onclick="app.oneTapSyncNow ? app.oneTapSyncNow() : app.openSheetSyncModal('teacher')" title="1-Tap Sync attendance between Phone &amp; Desktop">
              🔄 Sync
            </button>
            <button class="btn btn-primary btn-sm" onclick="app.exportOfficialSf2Excel('${sec.id}')" title="Download Official DepEd SF2 (.xlsx)">
              🏛️ SF2 (.xlsx)
            </button>
            <button class="btn btn-teal btn-sm" onclick="app.exportMonthlyAttendanceCsv('${sec.id}')" title="Download Summary CSV">
              📥 CSV
            </button>
            <button class="btn btn-outline btn-sm" onclick="window.print()">
              🖨️ Print
            </button>
          </div>
        </div>
      </div>

      <!-- HERO ATTENDANCE BANNER (COMPACT FOR MOBILE) -->
      <div class="hero-banner no-print" style="background:${theme.gradient};margin-bottom:14px;padding:16px 20px;">
        <div class="hero-teacher-info">
          <div class="hero-avatar">📅</div>
          <div>
            <div class="hero-greeting">${this.escape(sec.name)} • Attendance Tracker</div>
            <div class="hero-meta">
              <span class="hero-pill">📆 Date: ${this.escape(this.attendanceDate)}</span>
              <span class="hero-pill">📊 Logged: ${monthStats.recordedDates.length} Days</span>
              <span class="hero-pill">👥 ${allLearners.length} Learners (${males.length}M / ${females.length}F)</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.92);border:none;padding:5px 10px;font-size:11px;" onclick="app.seedSampleAttendanceForSection('${sec.id}', true); app.render();">
            🎲 Sample 5-Day
          </button>
          <button class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.92);border:none;padding:5px 10px;font-size:11px;" onclick="app.clearAttendanceForDate('${sec.id}')">
            🧹 Clear Day
          </button>
        </div>
      </div>

      <!-- VIEW SWITCHER + LIVE COUNTERS BAR -->
      <div class="term-tabs-bar no-print">
        <div class="term-pills">
          <button class="term-pill-btn ${this.attendanceViewMode === 'daily' ? 'active' : ''}" onclick="app.setAttendanceViewMode('daily')">
            🖐️ Daily Roll Call
          </button>
          <button class="term-pill-btn ${this.attendanceViewMode === 'monthly' ? 'active' : ''}" onclick="app.setAttendanceViewMode('monthly')">
            📊 Monthly SF2 (${this.escape(monthPrefix)})
          </button>
        </div>

        <div class="gender-pills att-counter-pills">
          <span class="gender-pill" id="att-counter-present" style="background:#DCFCE7;color:#166534;">✅ Present: ${presentCount}</span>
          <span class="gender-pill" id="att-counter-absent" style="background:#FEE2E2;color:#991B1B;">❌ Absent: ${absentCount}</span>
          <span class="gender-pill" id="att-counter-late" style="background:#FEF3C7;color:#92400E;">⏰ Late: ${lateCount}</span>
          <span class="gender-pill" id="att-counter-excused" style="background:#DBEAFE;color:#1D4ED8;">📄 Excused: ${excusedCount}</span>
          <span class="gender-pill total" id="att-counter-unmarked">
            ${unmarkedCount > 0 ? `❔ Unmarked: ${unmarkedCount}` : `📈 Rate: ${dailyRate}%`}
          </span>
        </div>
      </div>

      ${
        this.attendanceViewMode === 'daily'
          ? `
            <!-- DAILY MODE FILTER & LAYOUT TOGGLE BAR -->
            <div class="comp-filter-bar no-print" style="margin-bottom:12px;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <!-- Mode Toggle (List vs Cards) -->
                <div class="att-layout-toggle" title="Switch between compact mobile list and larger card boxes">
                  <button type="button" class="att-layout-btn ${this.attendanceLayoutMode === 'list' ? 'active' : ''}" onclick="app.setAttendanceLayoutMode('list')">
                    📋 List
                  </button>
                  <button type="button" class="att-layout-btn ${this.attendanceLayoutMode === 'cards' ? 'active' : ''}" onclick="app.setAttendanceLayoutMode('cards')">
                    🗂️ Cards
                  </button>
                </div>

                <!-- Status Filter Pills -->
                <div class="comp-pills">
                  <button class="comp-pill ${this.attendanceFilter === 'all' ? 'active-all' : ''}" onclick="app.setAttendanceFilter('all')">
                    All (${allLearners.length})
                  </button>
                  <button class="comp-pill ${this.attendanceFilter === 'unmarked' ? 'active-ww' : ''}" onclick="app.setAttendanceFilter('unmarked')">
                    ❔ Unmarked (${unmarkedCount})
                  </button>
                  <button class="comp-pill ${this.attendanceFilter === 'absent' ? 'active-te' : ''}" onclick="app.setAttendanceFilter('absent')">
                    ❌ Absent (${absentCount})
                  </button>
                  <button class="comp-pill ${this.attendanceFilter === 'late' ? 'active-pt' : ''}" onclick="app.setAttendanceFilter('late')">
                    ⏰ Late (${lateCount})
                  </button>
                </div>
              </div>

              <!-- Quick Search Input -->
              <div style="min-width:160px;flex:1;max-width:260px;">
                <input
                  type="text"
                  class="form-input"
                  style="padding:6px 12px;font-size:12px;border-radius:10px;"
                  placeholder="🔍 Filter learner..."
                  value="${this.escape(this.attendanceSearchQuery)}"
                  oninput="app.setAttendanceSearch(this.value)"
                />
              </div>
            </div>
          `
          : ''
      }

      ${
        this.attendanceViewMode === 'daily'
          ? this.renderDailyRollCallContent(sec, males, females, dayMap, monthStats)
          : this.renderMonthlySf2TableContent(sec, males, females, monthPrefix, monthStats)
      }
    `;
  },

  renderDailyRollCallContent(sec, males, females, dayMap, monthStats) {
    const isListMode = this.attendanceLayoutMode === 'list';

    const filterLearner = l => {
      const st = dayMap[l.id] || '';
      if (this.attendanceFilter === 'absent' && st !== 'Absent') return false;
      if (this.attendanceFilter === 'late' && st !== 'Late') return false;
      if (this.attendanceFilter === 'excused' && st !== 'Excused') return false;
      if (this.attendanceFilter === 'present' && st !== 'Present') return false;
      if (this.attendanceFilter === 'unmarked' && st !== '') return false;

      if (this.attendanceSearchQuery) {
        const full = `${l.lastName} ${l.firstName} ${l.lrn || ''}`.toLowerCase();
        if (!full.includes(this.attendanceSearchQuery)) return false;
      }
      return true;
    };

    const filteredMales = males.filter(filterLearner);
    const filteredFemales = females.filter(filterLearner);

    const renderLearnerRowOrCard = (l, idx, gender) => {
      const st = dayMap[l.id] || '';
      const m = monthStats.perLearner[l.id] || { present: 0, absent: 0, late: 0, excused: 0 };
      const bgClass = gender === 'Male' ? 'male-bg' : 'female-bg';

      if (isListMode) {
        // MOBILE-FIRST CLEAN LIST ROW
        const statusClass = st ? `status-${st}` : 'status-Unmarked';
        const statusEmoji =
          st === 'Present'
            ? '✅'
            : st === 'Absent'
            ? '❌'
            : st === 'Late'
            ? '⏰'
            : st === 'Excused'
            ? '📄'
            : '❔';
        const statusLabel = st || 'Unmarked';

        return `
          <div class="att-list-row ${statusClass}" id="att-list-row-${l.id}">
            <div class="att-row-left">
              <span class="att-row-num">${idx + 1}.</span>
              <div class="att-row-avatar ${bgClass}">
                ${this.renderAvatar(l.avatar, 34, '🧒')}
              </div>
              <div class="att-row-info">
                <div class="att-row-name">
                  ${this.escape(l.lastName)}, ${this.escape(l.firstName)}${l.middleInitial ? ` ${this.escape(l.middleInitial)}.` : ''}
                </div>
                <div class="att-row-meta">
                  <span class="att-current-badge ${statusClass}">${statusEmoji} ${statusLabel}</span>
                  <span>
                    <strong style="color:#059669;">${m.present}P</strong> •
                    <strong style="color:#DC2626;">${m.absent}A</strong> •
                    <strong style="color:#D97706;">${m.late}L</strong>
                  </span>
                </div>
              </div>
            </div>

            <div class="att-row-actions">
              <button
                type="button"
                class="att-mini-btn ${st === 'Present' ? 'active-Present' : ''}"
                data-status="Present"
                title="Mark Present"
                onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Present')"
              >
                <span>✅</span><span class="btn-text att-btn-short">P</span><span class="att-btn-full">Present</span>
              </button>
              <button
                type="button"
                class="att-mini-btn ${st === 'Absent' ? 'active-Absent' : ''}"
                data-status="Absent"
                title="Mark Absent"
                onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Absent')"
              >
                <span>❌</span><span class="btn-text att-btn-short">A</span><span class="att-btn-full">Absent</span>
              </button>
              <button
                type="button"
                class="att-mini-btn ${st === 'Late' ? 'active-Late' : ''}"
                data-status="Late"
                title="Mark Late"
                onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Late')"
              >
                <span>⏰</span><span class="btn-text att-btn-short">L</span><span class="att-btn-full">Late</span>
              </button>
              <button
                type="button"
                class="att-mini-btn ${st === 'Excused' ? 'active-Excused' : ''}"
                data-status="Excused"
                title="Mark Excused"
                onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Excused')"
              >
                <span>📄</span><span class="btn-text att-btn-short">E</span><span class="att-btn-full">Excused</span>
              </button>
            </div>
          </div>
        `;
      }

      // CARDS / BOXES MODE (Desktop Alternative)
      return `
        <div class="attendance-card ${st ? 'status-' + st : ''}" id="att-card-${l.id}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
            <div class="learner-card-left">
              <div class="learner-avatar ${bgClass}">
                <span class="learner-num-badge">${idx + 1}</span>
                ${this.renderAvatar(l.avatar, 42, '🧒')}
              </div>
              <div style="min-width:0;">
                <div class="learner-name">
                  ${this.escape(l.lastName)}, ${this.escape(l.firstName)}${l.middleInitial ? ` ${this.escape(l.middleInitial)}.` : ''}
                </div>
                <div style="font-size:11px;font-weight:700;color:#64748B;">
                  Month: <span style="color:#059669;">${m.present}P</span> •
                  <span style="color:#DC2626;">${m.absent}A</span> •
                  <span style="color:#D97706;">${m.late}L</span> •
                  <span style="color:#2563EB;">${m.excused}E</span>
                </div>
              </div>
            </div>
          </div>

          <div class="att-status-btn-group">
            <button type="button" class="att-btn ${st === 'Present' ? 'active-Present' : ''}" data-status="Present" onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Present')">
              <span>✅</span><span>Present</span>
            </button>
            <button type="button" class="att-btn ${st === 'Absent' ? 'active-Absent' : ''}" data-status="Absent" onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Absent')">
              <span>❌</span><span>Absent</span>
            </button>
            <button type="button" class="att-btn ${st === 'Late' ? 'active-Late' : ''}" data-status="Late" onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Late')">
              <span>⏰</span><span>Late</span>
            </button>
            <button type="button" class="att-btn ${st === 'Excused' ? 'active-Excused' : ''}" data-status="Excused" onclick="app.setLearnerAttendanceStatus('${sec.id}', '${l.id}', 'Excused')">
              <span>📄</span><span>Excused</span>
            </button>
          </div>
        </div>
      `;
    };

    const renderGroupContainer = (list, gender) => {
      if (!list.length) {
        return `
          <div class="empty-state" style="padding:18px;">
            <p style="font-weight:700;color:#64748B;">No ${gender} learners match this filter.</p>
          </div>
        `;
      }
      if (isListMode) {
        return `
          <div class="att-list-container">
            ${list.map((l, idx) => renderLearnerRowOrCard(l, idx, gender)).join('')}
          </div>
        `;
      }
      return `
        <div class="learners-cards-grid">
          ${list.map((l, idx) => renderLearnerRowOrCard(l, idx, gender)).join('')}
        </div>
      `;
    };

    // Calculate current live stats for sticky mobile bar
    let pres = 0;
    let abs = 0;
    let late = 0;
    let unmk = 0;
    [...males, ...females].forEach(l => {
      const st = dayMap[l.id];
      if (st === 'Present') pres++;
      else if (st === 'Absent') abs++;
      else if (st === 'Late') late++;
      else unmk++;
    });

    return `
      <div class="gender-group-box">
        <div class="gender-group-header male-header">
          <span>👦 MALE LEARNERS (${filteredMales.length}${filteredMales.length !== males.length ? ` of ${males.length}` : ''})</span>
          <span style="font-size:12px;opacity:0.9;">Tap P/A/L/E to mark</span>
        </div>
        ${renderGroupContainer(filteredMales, 'Male')}
      </div>

      <div class="gender-group-box">
        <div class="gender-group-header female-header">
          <span>👧 FEMALE LEARNERS (${filteredFemales.length}${filteredFemales.length !== females.length ? ` of ${females.length}` : ''})</span>
          <span style="font-size:12px;opacity:0.9;">Tap P/A/L/E to mark</span>
        </div>
        ${renderGroupContainer(filteredFemales, 'Female')}
      </div>

      <!-- FLOATING QUICK ATTENDANCE BAR FOR MOBILE -->
      <div class="att-mobile-sticky-bar no-print">
        <div id="attMobileStickyCounters" style="display:flex;align-items:center;gap:6px;min-width:0;">
          <span style="font-size:12px;font-weight:800;">
            ✅ ${pres}P • <span style="color:#FCA5A5;">❌ ${abs}A</span> • <span style="color:#FDE68A;">⏰ ${late}L</span>
            ${unmk > 0 ? ` • <span style="color:#CBD5E1;">❔ ${unmk} Left</span>` : ''}
          </span>
        </div>
        <div style="display:flex;gap:6px;">
          ${
            unmk > 0
              ? `<button type="button" class="btn btn-emerald btn-sm" style="padding:6px 10px;font-size:11px;" onclick="app.markEveryonePresent('${sec.id}')">⚡ Mark All Present</button>`
              : `<button type="button" class="btn btn-outline btn-sm" style="padding:6px 10px;font-size:11px;color:#fff;border-color:rgba(255,255,255,0.4);" onclick="window.scrollTo({top:0,behavior:'smooth'})">⬆️ Top</button>`
          }
        </div>
      </div>
    `;
  },

  renderMonthlySf2TableContent(sec, males, females, monthPrefix, monthStats) {
    const prof = this.data.teacherProfile || {};
    const totalDays = monthStats.recordedDates.length;

    const renderRow = (l, idx) => {
      const m = monthStats.perLearner[l.id] || { present: 0, absent: 0, late: 0, excused: 0, rate: 100 };
      let badgeHtml = `<span class="grade-badge passed">✅ Good Standing</span>`;
      if (totalDays > 0 && m.absent === 0 && m.late === 0) {
        badgeHtml = `<span class="grade-badge highest-honors">🌟 Perfect Attendance</span>`;
      } else if (m.absent >= 3) {
        badgeHtml = `<span class="grade-badge at-risk">⚠️ ${m.absent} Absences (Follow-Up)</span>`;
      } else if (m.late >= 3) {
        badgeHtml = `<span class="grade-badge honors">⏰ Frequent Tardiness</span>`;
      }

      return `
        <tr style="${m.absent >= 3 ? 'background:#FEF2F2;' : ''}">
          <td style="font-weight:800;color:#64748B;">${idx + 1}.</td>
          <td style="font-family:monospace;font-weight:700;">${this.escape(l.lrn || '—')}</td>
          <td style="text-align:left;padding-left:16px;font-weight:800;color:#1E1B4B;">
            <span class="no-print" style="margin-right:6px;">${this.renderAvatar(l.avatar, 24, '🧒')}</span>
            ${this.escape(l.lastName)}, ${this.escape(l.firstName)}${l.middleInitial ? ` ${this.escape(l.middleInitial)}.` : ''}
          </td>
          <td style="font-weight:800;color:#059669;font-size:14px;">${m.present}</td>
          <td style="font-weight:800;color:${m.absent > 0 ? '#DC2626' : '#64748B'};font-size:14px;">${m.absent}</td>
          <td style="font-weight:800;color:${m.late > 0 ? '#D97706' : '#64748B'};font-size:14px;">${m.late}</td>
          <td style="font-weight:800;color:${m.excused > 0 ? '#2563EB' : '#64748B'};font-size:14px;">${m.excused}</td>
          <td style="font-weight:800;color:#1E1B4B;">${m.rate.toFixed(0)}%</td>
          <td>${badgeHtml}</td>
        </tr>
      `;
    };

    return `
      <div class="classrecord-wrap">
        <div style="padding:14px 20px;background:#F8FAFC;border-bottom:2px solid #E2E8F0;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div style="font-weight:800;font-size:14px;color:#1E1B4B;">
            📊 Monthly SF2 Attendance Summary for <strong>${this.escape(monthPrefix)}</strong> (${totalDays} Recorded School Day${totalDays === 1 ? '' : 's'})
          </div>
          <div style="font-size:12px;color:#64748B;font-weight:700;">
            Dates Logged: ${totalDays ? monthStats.recordedDates.join(', ') : 'None yet'}
          </div>
        </div>
        <div class="classrecord-scroll">
          <table class="cr-table">
            <thead>
              <tr>
                <th style="width:50px;" class="cr-sub-th">No.</th>
                <th style="width:140px;" class="cr-sub-th">LRN</th>
                <th style="text-align:left;padding-left:16px;" class="cr-sub-th">LEARNER NAME (Last Name, First Name M.I.)</th>
                <th class="cr-th-pt" style="width:105px;">✅ PRESENT</th>
                <th class="cr-th-te" style="width:105px;">❌ ABSENT</th>
                <th class="cr-th-st" style="width:105px;">⏰ LATE</th>
                <th class="cr-th-ww" style="width:105px;">📄 EXCUSED</th>
                <th class="cr-th-final" style="width:115px;">📈 RATE %</th>
                <th class="cr-sub-th calc-col" style="width:190px;">SF2 REMARKS / STATUS</th>
              </tr>
            </thead>
            <tbody>
              <tr class="cr-gender-row male">
                <td colspan="9">👦 MALE LEARNERS (${males.length})</td>
              </tr>
              ${males.map((l, i) => renderRow(l, i)).join('')}

              <tr class="cr-gender-row female">
                <td colspan="9">👧 FEMALE LEARNERS (${females.length})</td>
              </tr>
              ${females.map((l, i) => renderRow(l, i)).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="print-signatures">
        <div class="sig-box">
          <div style="font-size:12px;color:#64748B;font-weight:700;">Prepared and Certified Correct by:</div>
          <div class="sig-line">${this.escape(prof.name || 'Teacher Name')}</div>
          <div class="sig-role">Class Adviser / Subject Teacher</div>
        </div>
        <div class="sig-box">
          <div style="font-size:12px;color:#64748B;font-weight:700;">Verified and Noted by:</div>
          <div class="sig-line">${this.escape(prof.schoolHead || ' ')}</div>
          <div class="sig-role">School Principal / School Head</div>
        </div>
      </div>
    `;
  },

  async exportOfficialSf1Excel(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId) || this.data.sections[0];
    if (!sec) return;
    const prof = this.data.teacherProfile || {};
    const males = this.getSortedLearners(sec.learners || [], 'Male');
    const females = this.getSortedLearners(sec.learners || [], 'Female');

    try {
      this.toast(`⏳ Generating Official DepEd SF1 (.xlsx) for ${sec.name}...`);
      await window.DepEdTemplateExporter.exportOfficialSf1(sec, prof, males, females);
      this.toast(`🏛️ Downloaded Official DepEd SF1 (.xlsx) for ${sec.name}!`);
    } catch (err) {
      console.error(err);
      alert('Could not export SF1 template: ' + err.message);
    }
  },

  async exportOfficialSf2Excel(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId) || this.data.sections[0];
    if (!sec) return;
    const prof = this.data.teacherProfile || {};
    const males = this.getSortedLearners(sec.learners || [], 'Male');
    const females = this.getSortedLearners(sec.learners || [], 'Female');
    const monthPrefix = this.attendanceDate.slice(0, 7);
    const secAttendance = (this.data.attendance && this.data.attendance[sec.id]) || {};

    try {
      this.toast(`⏳ Generating Official DepEd SF2 (.xlsx) for ${sec.name} (${monthPrefix})...`);
      await window.DepEdTemplateExporter.exportOfficialSf2(sec, prof, males, females, monthPrefix, secAttendance);
      this.toast(`🏛️ Downloaded Official DepEd SF2 (.xlsx) for ${sec.name}!`);
    } catch (err) {
      console.error(err);
      alert('Could not export SF2 template: ' + err.message);
    }
  },

  exportMonthlyAttendanceCsv(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    const prof = this.data.teacherProfile || {};
    const monthPrefix = this.attendanceDate.slice(0, 7);
    const monthStats = this.computeMonthlyAttendanceStats(sec.id, monthPrefix);
    const males = this.getSortedLearners(sec.learners || [], 'Male');
    const females = this.getSortedLearners(sec.learners || [], 'Female');

    const rows = [
      [`SF2 MONTHLY ATTENDANCE SUMMARY (${monthPrefix})`],
      ['School', prof.schoolName || '', 'Teacher', prof.name || ''],
      ['Section', sec.name, 'School Year', sec.schoolYear || prof.schoolYear, 'Recorded Days', monthStats.recordedDates.length],
      [],
      ['No.', 'LRN', 'Learner Name (Last, First M.I.)', 'Gender', 'Total Present', 'Total Absent', 'Total Late', 'Total Excused', 'Attendance Rate %', 'SF2 Remarks']
    ];

    const appendGroup = (title, list) => {
      rows.push([title]);
      list.forEach((l, idx) => {
        const m = monthStats.perLearner[l.id] || { present: 0, absent: 0, late: 0, excused: 0, rate: 100 };
        const fullName = `${l.lastName}, ${l.firstName}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
        const remark =
          m.absent >= 3
            ? 'Follow-Up (3+ Absences)'
            : m.absent === 0 && m.late === 0 && monthStats.recordedDates.length > 0
            ? 'Perfect Attendance'
            : 'Good Standing';
        rows.push([
          idx + 1,
          `="${l.lrn || ''}"`,
          fullName,
          l.gender,
          m.present,
          m.absent,
          m.late,
          m.excused,
          `${m.rate.toFixed(0)}%`,
          remark
        ]);
      });
    };

    appendGroup('--- MALE LEARNERS ---', males);
    rows.push([]);
    appendGroup('--- FEMALE LEARNERS ---', females);

    const safeSec = sec.name.replace(/[^a-z0-9]/gi, '_');
    this.downloadCsvFile(`Attendance_SF2_${safeSec}_${monthPrefix}.csv`, rows);
    this.toast(`📥 Downloaded SF2 Monthly Attendance CSV for ${sec.name}!`);
  },

  // ==========================================================
  // VIEW 8: SEAT PLAN, RANDOM LEARNER PICKER & GROUP MAKER (BITE 5)
  // ==========================================================
  getSeatPlanForSection(secId) {
    if (!this.data.seatPlans) this.data.seatPlans = {};
    if (!this.data.seatPlans[secId]) {
      this.data.seatPlans[secId] = {
        rows: 3,
        cols: 4,
        seats: {} // index -> learnerId
      };
    }
    return this.data.seatPlans[secId];
  },

  setSeatPlanSection(secId) {
    this.activeSectionId = secId;
    this.selectedDeskIndex = null;
    this.pickedLearnerIds = [];
    this.currentPickedLearner = null;
    this.generatedTeams = [];
    if (!this.data.seatPlans || !this.data.seatPlans[secId]) {
      this.autoAssignSeatPlan(secId, 'alpha', false);
    }
    this.render();
  },

  setSeatPlanSubTab(tab) {
    this.seatPlanSubTab = tab;
    this.selectedDeskIndex = null;
    this.render();
  },

  setSeatGridSize(secId, rows, cols) {
    const plan = this.getSeatPlanForSection(secId);
    plan.rows = Number(rows) || 3;
    plan.cols = Number(cols) || 4;
    this.selectedDeskIndex = null;
    this.saveData(`🪑 Updated classroom grid to ${plan.rows} rows × ${plan.cols} columns!`);
    this.render();
  },

  autoAssignSeatPlan(secId, mode = 'alpha', showToast = true) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    const plan = this.getSeatPlanForSection(secId);
    const learners = [...(sec.learners || [])];

    // Ensure enough desks for all learners
    const totalDesks = plan.rows * plan.cols;
    if (learners.length > totalDesks) {
      plan.cols = 5;
      plan.rows = Math.max(3, Math.ceil(learners.length / 5));
    }

    let ordered = [];
    if (mode === 'alpha') {
      ordered = this.getSortedLearners(learners);
    } else if (mode === 'boygirl') {
      const males = this.getSortedLearners(learners, 'Male');
      const females = this.getSortedLearners(learners, 'Female');
      const maxLen = Math.max(males.length, females.length);
      for (let i = 0; i < maxLen; i++) {
        if (males[i]) ordered.push(males[i]);
        if (females[i]) ordered.push(females[i]);
      }
    } else if (mode === 'shuffle') {
      ordered = [...learners].sort(() => Math.random() - 0.5);
    }

    plan.seats = {};
    ordered.forEach((l, idx) => {
      plan.seats[idx] = l.id;
    });

    this.selectedDeskIndex = null;
    this.saveData(showToast ? `🪑 Assigned seats (${mode === 'alpha' ? 'Alphabetical' : mode === 'boygirl' ? 'Boy-Girl Alternating' : 'Random Shuffle'})!` : false);
    if (showToast) this.render();
  },

  clearAllDesks(secId) {
    if (!confirm('Clear all desk assignments for this section?')) return;
    const plan = this.getSeatPlanForSection(secId);
    plan.seats = {};
    this.selectedDeskIndex = null;
    this.saveData('🧹 Cleared all desks.');
    this.render();
  },

  handleDeskClick(secId, deskIdx) {
    const plan = this.getSeatPlanForSection(secId);
    if (this.selectedDeskIndex === null) {
      this.selectedDeskIndex = deskIdx;
      this.render();
      return;
    }

    if (this.selectedDeskIndex === deskIdx) {
      this.selectedDeskIndex = null;
      this.render();
      return;
    }

    // Swap the two desks!
    const firstIdx = this.selectedDeskIndex;
    const temp = plan.seats[firstIdx];
    if (plan.seats[deskIdx]) {
      plan.seats[firstIdx] = plan.seats[deskIdx];
    } else {
      delete plan.seats[firstIdx];
    }

    if (temp) {
      plan.seats[deskIdx] = temp;
    } else {
      delete plan.seats[deskIdx];
    }

    this.selectedDeskIndex = null;
    this.saveData('🔄 Swapped desks!');
    this.render();
  },

  assignUnseatedLearnerToDesk(secId, deskIdx, learnerId) {
    if (!learnerId) return;
    const plan = this.getSeatPlanForSection(secId);
    // Remove learner from any existing seat first
    Object.keys(plan.seats).forEach(k => {
      if (plan.seats[k] === learnerId) delete plan.seats[k];
    });
    plan.seats[deskIdx] = learnerId;
    this.selectedDeskIndex = null;
    this.saveData('🪑 Assigned learner to desk!');
    this.render();
  },

  unseatLearnerFromDesk(event, secId, deskIdx) {
    event.stopPropagation();
    const plan = this.getSeatPlanForSection(secId);
    delete plan.seats[deskIdx];
    this.selectedDeskIndex = null;
    this.saveData('🪑 Unseated desk.');
    this.render();
  },

  renderSeatPlanView() {
    if (!this.data.sections || !this.data.sections.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">🎲</div>
          <h3>No Sections Available</h3>
          <p style="margin:6px 0 16px;">Create a Section first to use the Seat Plan & Random Picker.</p>
          <button class="btn btn-primary" onclick="app.openSectionModal()">➕ Create Section</button>
        </div>
      `;
    }

    const sec =
      this.data.sections.find(s => s.id === this.activeSectionId) ||
      this.data.sections[0];
    this.activeSectionId = sec.id;
    const theme = this.getTheme(sec.themeId);

    return `
      <!-- TOP BAR: SECTION SELECTOR & SUB-TABS -->
      <div class="no-print" style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;background:#fff;padding:7px 14px;border-radius:12px;border:2px solid #CBD5E1;">
            <span style="font-size:12px;font-weight:800;color:#64748B;">🏫 Section:</span>
            <select
              style="border:none;font-weight:800;font-size:14px;color:#1E1B4B;outline:none;background:transparent;cursor:pointer;"
              onchange="app.setSeatPlanSection(this.value)"
            >
              ${this.data.sections
                .map(
                  s => `<option value="${s.id}" ${s.id === sec.id ? 'selected' : ''}>${this.escape(s.name)} (${s.learners.length})</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="term-pills">
            <button class="term-pill-btn ${this.seatPlanSubTab === 'desks' ? 'active' : ''}" onclick="app.setSeatPlanSubTab('desks')">
              🪑 Interactive Seat Plan
            </button>
            <button class="term-pill-btn ${this.seatPlanSubTab === 'picker' && (!this.pickerGameMode || this.pickerGameMode === 'wheel') ? 'active' : ''}" onclick="app.openSeatPlanPickerMode('wheel')">
              🎡 Spin the Wheel
            </button>
            <button class="term-pill-btn ${this.seatPlanSubTab === 'picker' && this.pickerGameMode === 'horserace' ? 'active' : ''}" onclick="app.openSeatPlanPickerMode('horserace')">
              🏇 Horse Racing
            </button>
            <button class="term-pill-btn ${this.seatPlanSubTab === 'picker' && this.pickerGameMode === 'slot' ? 'active' : ''}" onclick="app.openSeatPlanPickerMode('slot')">
              🎰 Classic Picker
            </button>
            <button class="term-pill-btn ${this.seatPlanSubTab === 'teams' ? 'active' : ''}" onclick="app.setSeatPlanSubTab('teams')">
              🤝 Smart Group Maker
            </button>
            <button class="term-pill-btn ${this.seatPlanSubTab === 'timer' ? 'active' : ''}" onclick="app.setSeatPlanSubTab('timer')">
              ⏱️ Live Activity Timer
            </button>
          </div>
        </div>

        <button class="btn btn-outline btn-sm" onclick="window.print()">🖨️ Print Current View</button>
      </div>

      ${
        this.seatPlanSubTab === 'desks'
          ? this.renderDesksTabContent(sec, theme)
          : this.seatPlanSubTab === 'picker'
          ? this.renderRandomPickerTabContent(sec, theme)
          : this.seatPlanSubTab === 'timer'
          ? (this.renderActivityTimerTabContent ? this.renderActivityTimerTabContent() : '')
          : this.renderTeamMakerTabContent(sec, theme)
      }
    `;
  },

  renderDesksTabContent(sec, theme) {
    const plan = this.getSeatPlanForSection(sec.id);
    const learners = sec.learners || [];
    const learnerMap = {};
    learners.forEach(l => (learnerMap[l.id] = l));

    const seatedIds = new Set(Object.values(plan.seats || {}));
    const unseated = learners.filter(l => !seatedIds.has(l.id));
    const totalDesks = plan.rows * plan.cols;

    const desksHtml = [];
    for (let i = 0; i < totalDesks; i++) {
      const lId = plan.seats[i];
      const learner = lId ? learnerMap[lId] : null;
      const isSelected = this.selectedDeskIndex === i;

      if (learner) {
        const gClass = learner.gender === 'Male' ? 'male-desk' : 'female-desk';
        desksHtml.push(`
          <div class="desk-card ${gClass} ${isSelected ? 'selected-desk' : ''}" onclick="app.handleDeskClick('${sec.id}', ${i})" title="Click to swap this desk with another desk">
            <span class="desk-num-tag">Desk #${i + 1}</span>
            <button type="button" class="desk-remove-btn no-print" title="Unseat learner" onclick="app.unseatLearnerFromDesk(event, '${sec.id}', ${i})">✖</button>
            <div style="font-size:28px;margin-bottom:4px;">${this.renderAvatar(learner.avatar, 38, '🧒')}</div>
            <div style="font-weight:800;font-size:13px;color:#1E1B4B;line-height:1.2;">
              ${this.escape(learner.lastName)}, ${this.escape(learner.firstName)}
            </div>
            <div style="font-size:10px;font-weight:700;color:#64748B;margin-top:3px;">
              ${learner.gender === 'Male' ? '👦 Male' : '👧 Female'}
            </div>
          </div>
        `);
      } else {
        desksHtml.push(`
          <div class="desk-card empty-desk ${isSelected ? 'selected-desk' : ''}" onclick="app.handleDeskClick('${sec.id}', ${i})">
            <span class="desk-num-tag">Desk #${i + 1}</span>
            <div style="font-size:22px;margin-bottom:4px;">🪑</div>
            <div style="font-size:11px;font-weight:700;">Empty Desk</div>
            ${
              unseated.length
                ? `<select
                    class="no-print"
                    style="margin-top:6px;font-size:11px;padding:3px 6px;border-radius:6px;border:1px solid #CBD5E1;max-width:130px;"
                    onclick="event.stopPropagation()"
                    onchange="app.assignUnseatedLearnerToDesk('${sec.id}', ${i}, this.value)"
                  >
                    <option value="">+ Seat Learner...</option>
                    ${unseated
                      .map(u => `<option value="${u.id}">${this.escape(u.lastName)}, ${this.escape(u.firstName)}</option>`)
                      .join('')}
                  </select>`
                : ''
            }
          </div>
        `);
      }
    }

    return `
      <!-- SEAT PLAN CONTROLS BAR -->
      <div class="term-tabs-bar no-print">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:12px;font-weight:800;color:#475569;">📐 Grid Size:</span>
          <button class="btn btn-outline btn-sm" onclick="app.setSeatGridSize('${sec.id}', 3, 4)">3×4 (12)</button>
          <button class="btn btn-outline btn-sm" onclick="app.setSeatGridSize('${sec.id}', 4, 5)">4×5 (20)</button>
          <button class="btn btn-outline btn-sm" onclick="app.setSeatGridSize('${sec.id}', 5, 6)">5×6 (30)</button>
          <button class="btn btn-outline btn-sm" onclick="app.setSeatGridSize('${sec.id}', 6, 7)">6×7 (42)</button>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="app.autoAssignSeatPlan('${sec.id}', 'alpha')">
            🔤 Auto-Seat A–Z
          </button>
          <button class="btn btn-teal btn-sm" onclick="app.autoAssignSeatPlan('${sec.id}', 'boygirl')">
            👦👧 Boy-Girl Alternate
          </button>
          <button class="btn btn-amber btn-sm" onclick="app.autoAssignSeatPlan('${sec.id}', 'shuffle')">
            🔀 Shuffle Seats
          </button>
          <button class="btn btn-outline btn-sm" onclick="app.clearAllDesks('${sec.id}')">
            🧹 Clear
          </button>
        </div>
      </div>

      ${
        this.selectedDeskIndex !== null
          ? `<div class="no-print" style="background:#FEF3C7;border:2px solid #F59E0B;color:#92400E;padding:10px 16px;border-radius:12px;font-weight:800;font-size:13px;margin-bottom:16px;text-align:center;">
              ✨ Desk #${this.selectedDeskIndex + 1} is selected! Click any other desk now to swap their seats.
            </div>`
          : `<div class="no-print" style="font-size:12px;color:#64748B;font-weight:700;margin-bottom:12px;text-align:center;">
              💡 Tip: Click any desk and then click a second desk to swap two students' seats! (${seatedIds.size} of ${learners.length} learners seated)
            </div>`
      }

      <!-- CHALKBOARD / FRONT OF CLASSROOM -->
      <div class="chalkboard-banner">
        👩‍🏫 FRONT OF CLASSROOM • CHALKBOARD & TEACHER'S TABLE (${this.escape(sec.name)})
      </div>

      <!-- DESK GRID -->
      <div class="seat-grid" style="grid-template-columns: repeat(${plan.cols}, minmax(130px, 1fr));">
        ${desksHtml.join('')}
      </div>
    `;
  },

  renderRandomPickerTabContent(sec) {
    if (this.renderEnhancedLearnerPickerTab) {
      return this.renderEnhancedLearnerPickerTab(sec);
    }
    const learners = sec.learners || [];
    const remaining = this.pickerExcludePicked
      ? learners.filter(l => !this.pickedLearnerIds.includes(l.id))
      : learners;
    const pickedObj = this.currentPickedLearner;

    return `
      <div class="picker-stage">
        <div style="font-size:14px;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;opacity:0.9;">
          🎡 Kahoot-Style Recitation Roulette • ${this.escape(sec.name)}
        </div>
        <h2 style="font-size:32px;margin:6px 0 4px;">Who's Next for Recitation?</h2>
        <p style="font-size:14px;opacity:0.9;">
          ${remaining.length} of ${learners.length} learners eligible in the pool
        </p>

        <div class="picker-slot-box ${this.isSpinningPicker ? 'spinning' : ''}" id="pickerSlotBox">
          ${
            pickedObj
              ? `
                <div style="font-size:58px;margin-bottom:8px;">${this.renderAvatar(pickedObj.avatar, 76, '🌟')}</div>
                <div style="font-family:'Fredoka',sans-serif;font-size:28px;font-weight:700;color:#4C1D95;">
                  ${this.escape(pickedObj.lastName)}, ${this.escape(pickedObj.firstName)}
                </div>
                <div style="margin-top:6px;">
                  <span class="gender-pill ${pickedObj.gender === 'Male' ? 'male' : 'female'}">
                    ${pickedObj.gender === 'Male' ? '👦 Male' : '👧 Female'} • LRN: ${this.escape(pickedObj.lrn || '—')}
                  </span>
                </div>
                ${
                  !this.isSpinningPicker
                    ? `
                      <div style="margin-top:16px;padding-top:14px;border-top:2px dashed #E2E8F0;display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
                        <button class="btn btn-emerald btn-sm" onclick="app.awardRecitationBadgeFromPicker('${sec.id}', '${pickedObj.id}')">
                          🌟 +1 Award "Active Recitation" Badge!
                        </button>
                      </div>
                    `
                    : ''
                }
              `
              : `
                <div style="font-size:54px;margin-bottom:8px;">🎲</div>
                <div style="font-family:'Fredoka',sans-serif;font-size:22px;color:#64748B;">
                  Click "SPIN NOW!" below to pick a random learner!
                </div>
              `
          }
        </div>

        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-bottom:18px;">
          <button
            class="btn btn-amber btn-lg"
            style="font-size:20px;padding:16px 34px;"
            onclick="app.spinRandomLearnerPicker('${sec.id}')"
            ${this.isSpinningPicker ? 'disabled' : ''}
          >
            🎲 SPIN / PICK RANDOM LEARNER!
          </button>
          <button class="btn btn-outline" style="background:rgba(255,255,255,0.92);border:none;" onclick="app.resetPickedPool()">
            🔄 Reset Pool (${this.pickedLearnerIds.length} Picked)
          </button>
        </div>

        <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;background:rgba(0,0,0,0.2);padding:6px 14px;border-radius:99px;">
          <input
            type="checkbox"
            ${this.pickerExcludePicked ? 'checked' : ''}
            onchange="app.togglePickerExclude(this.checked)"
            style="width:16px;height:16px;"
          />
          <span>Do not repeat already-called learners until everyone has had a turn</span>
        </label>
      </div>
    `;
  },

  playPickerTone(freq = 520, durationMs = 70) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this._audioCtx) this._audioCtx = new AudioCtx();
      if (this._audioCtx.state === 'suspended' && this._audioCtx.resume) {
        this._audioCtx.resume().catch(() => {});
      }
      const osc = this._audioCtx.createOscillator();
      const gain = this._audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(this._audioCtx.destination);
      osc.start();
      setTimeout(() => { try { osc.stop(); } catch (_) {} }, durationMs);
    } catch (e) {}
  },

  spinRandomLearnerPicker(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec || !sec.learners.length) return;

    let pool = this.pickerExcludePicked
      ? sec.learners.filter(l => !this.pickedLearnerIds.includes(l.id))
      : [...sec.learners];

    if (pool.length === 0) {
      this.pickedLearnerIds = [];
      pool = [...sec.learners];
      this.toast('🔄 Everyone had a turn! Pool automatically reset.');
    }

    this.isSpinningPicker = true;
    let ticks = 0;
    const totalTicks = 14;

    const timer = setInterval(() => {
      ticks++;
      const randomCandidate = pool[Math.floor(Math.random() * pool.length)];
      this.currentPickedLearner = randomCandidate;
      this.playPickerTone(380 + ticks * 28, 55);
      this.render();

      if (ticks >= totalTicks) {
        clearInterval(timer);
        this.isSpinningPicker = false;
        const winner = pool[Math.floor(Math.random() * pool.length)];
        this.currentPickedLearner = winner;
        if (this.pickerExcludePicked && !this.pickedLearnerIds.includes(winner.id)) {
          this.pickedLearnerIds.push(winner.id);
        }
        this.playPickerTone(880, 220);
        this.render();
        this.toast(`🎉 Selected: ${winner.lastName}, ${winner.firstName}!`);
      }
    }, 85);
  },

  togglePickerExclude(checked) {
    this.pickerExcludePicked = checked;
    this.render();
  },

  resetPickedPool() {
    this.pickedLearnerIds = [];
    this.currentPickedLearner = null;
    this.toast('🔄 Recitation pool reset!');
    this.render();
  },

  awardRecitationBadgeFromPicker(secId, learnerId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    const learner = sec?.learners.find(l => l.id === learnerId);
    if (!learner) return;
    if (!Array.isArray(this.data.behaviorLogs)) this.data.behaviorLogs = [];

    this.data.behaviorLogs.unshift({
      id: 'beh-' + Date.now(),
      sectionId: secId,
      learnerId,
      type: 'positive',
      badge: '🌟 Active Recitation',
      note: 'Answered recitation question when picked by the Random Learner Spinner!',
      date: this.attendanceDate
    });
    this.saveData(`🌟 Awarded "Active Recitation" badge to ${learner.firstName}!`);
  },

  renderTeamMakerTabContent(sec) {
    const teamPalettes = [
      { name: 'Team 1 • Purple Rockets 🚀', bg: 'linear-gradient(135deg, #6C3CE9, #8B5CF6)' },
      { name: 'Team 2 • Teal Dolphins 🐬', bg: 'linear-gradient(135deg, #00A3B4, #00C4CC)' },
      { name: 'Team 3 • Sunshine Lions 🦁', bg: 'linear-gradient(135deg, #D97706, #F59E0B)' },
      { name: 'Team 4 • Coral Dragons 🔥', bg: 'linear-gradient(135deg, #E11D48, #FF5A5F)' },
      { name: 'Team 5 • Emerald Pandas 🐼', bg: 'linear-gradient(135deg, #059669, #10B981)' },
      { name: 'Team 6 • Ocean Eagles 🌊', bg: 'linear-gradient(135deg, #2563EB, #3B82F6)' },
      { name: 'Team 7 • Golden Falcons 🦅', bg: 'linear-gradient(135deg, #B45309, #F59E0B)' },
      { name: 'Team 8 • Cyber Wolves 🐺', bg: 'linear-gradient(135deg, #3730A3, #6366F1)' }
    ];

    if (!this.generatedTeams || !this.generatedTeams.length) {
      if (this.generateSmartTeams) this.generateSmartTeams(sec.id, this.teamCountInput, false);
      else this.generateRandomTeams(sec.id, this.teamCountInput, false);
    }

    const secClassrooms = (this.data.classrooms || []).filter(c => c.sectionId === sec.id);

    return `
      <div class="term-tabs-bar no-print" style="flex-direction:column;align-items:stretch;gap:12px;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-weight:800;font-size:13.5px;color:var(--text-main);">🤝 Groups:</span>
            ${[2, 3, 4, 5, 6, 8]
              .map(
                n => `
                <button class="btn ${this.teamCountInput === n ? 'btn-primary' : 'btn-outline'} btn-sm" onclick="app.generateSmartTeams('${sec.id}', ${n}, true)">
                  ${n} Teams
                </button>
              `
              )
              .join('')}
          </div>

          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <select class="form-input" style="width:auto;padding:6px 10px;font-size:12.5px;font-weight:700;" onchange="app.teamGroupingMode=this.value;app.generateSmartTeams('${sec.id}', null, true);">
              <option value="balanced" ${this.teamGroupingMode === 'balanced' ? 'selected' : ''}>⚖️ Mixed-Ability (Balanced by Grade)</option>
              <option value="gender" ${this.teamGroupingMode === 'gender' ? 'selected' : ''}>👦👧 Gender-Balanced</option>
              <option value="random" ${this.teamGroupingMode === 'random' ? 'selected' : ''}>🎲 Pure Random</option>
            </select>

            <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;cursor:pointer;">
              <input type="checkbox" ${this.teamSkipAbsentToday ? 'checked' : ''} onchange="app.teamSkipAbsentToday=this.checked;app.generateSmartTeams('${sec.id}', null, true);" />
              <span>Skip Today's Absent Learners</span>
            </label>

            <button class="btn btn-amber btn-sm" onclick="app.generateSmartTeams('${sec.id}', ${this.teamCountInput}, true)">
              🔀 Re-Shuffle
            </button>
            <button class="btn btn-teal btn-sm" onclick="app.exportGeneratedTeamsXlsx('${sec.id}')">
              📥 Export Groups (.xlsx)
            </button>
          </div>
        </div>

        ${secClassrooms.length ? `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:10px;border-top:1px solid var(--border-soft);">
            <div style="font-size:12px;font-weight:700;color:var(--text-muted);">
              🎯 <strong>Group PT Grader:</strong> Enter a score on each group card below and push to a Classroom E-Class Record column:
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <select class="form-input" style="width:auto;padding:5px 10px;font-size:12px;font-weight:700;" onchange="app.teamPushClassroomId=this.value;">
                ${secClassrooms.map(c => `<option value="${c.id}" ${this.teamPushClassroomId === c.id ? 'selected' : ''}>${this.escape(c.subjectName)}</option>`).join('')}
              </select>
              <select class="form-input" style="width:auto;padding:5px 10px;font-size:12px;font-weight:700;" onchange="app.teamPushTerm=Number(this.value);">
                <option value="1" ${this.teamPushTerm === 1 ? 'selected' : ''}>Term 1</option>
                <option value="2" ${this.teamPushTerm === 2 ? 'selected' : ''}>Term 2</option>
                <option value="3" ${this.teamPushTerm === 3 ? 'selected' : ''}>Term 3</option>
              </select>
              <select class="form-input" style="width:auto;padding:5px 10px;font-size:12px;font-weight:700;" onchange="app.teamPushItemId=this.value;">
                <option value="pt1" ${this.teamPushItemId === 'pt1' ? 'selected' : ''}>PT 1</option>
                <option value="pt2" ${this.teamPushItemId === 'pt2' ? 'selected' : ''}>PT 2</option>
                <option value="pt3" ${this.teamPushItemId === 'pt3' ? 'selected' : ''}>PT 3</option>
                <option value="ww1" ${this.teamPushItemId === 'ww1' ? 'selected' : ''}>WW 1</option>
              </select>
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.pushTeamScoresToClassroom('${sec.id}')">
                💾 Push Group Scores to Class Record
              </button>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="teams-grid">
        ${this.generatedTeams
          .map((members, idx) => {
            const pal = teamPalettes[idx % teamPalettes.length];
            const grpScore = this.teamGroupScores && this.teamGroupScores[idx] !== undefined ? this.teamGroupScores[idx] : '';
            return `
              <div class="team-card">
                <div class="team-card-header" style="background:${pal.bg};">
                  <span>${pal.name}</span>
                  <div style="display:flex;align-items:center;gap:6px;">
                    <input
                      type="number"
                      class="no-print"
                      style="width:62px;padding:3px 6px;border-radius:8px;border:none;font-weight:900;font-size:12px;text-align:center;"
                      placeholder="Score"
                      value="${grpScore}"
                      onchange="if(!app.teamGroupScores)app.teamGroupScores={};app.teamGroupScores[${idx}]=this.value;"
                    />
                    <span style="font-size:12px;background:rgba(255,255,255,0.22);padding:3px 9px;border-radius:99px;">
                      ${members.length}
                    </span>
                  </div>
                </div>
                <div style="padding:14px 18px;">
                  ${members
                    .map(
                      (m, mIdx) => `
                      <div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border-soft);">
                        <span style="font-weight:800;font-size:14px;color:var(--text-main);display:flex;align-items:center;gap:6px;">
                          <span>${mIdx + 1}.</span> ${this.renderAvatar(m.avatar, 24, '🧒')} <span>${this.escape(m.lastName)}, ${this.escape(m.firstName)}</span>
                        </span>
                        <span class="gender-pill ${m.gender === 'Male' ? 'male' : 'female'}" style="font-size:10px;padding:2px 8px;">
                          ${m.gender === 'Male' ? 'M' : 'F'}
                        </span>
                      </div>
                    `
                    )
                    .join('')}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  },

  generateRandomTeams(secId, count, rerender = true) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    this.teamCountInput = Number(count) || 3;

    // Balance Male and Female across teams randomly
    const males = [...(sec.learners || []).filter(l => l.gender === 'Male')].sort(() => Math.random() - 0.5);
    const females = [...(sec.learners || []).filter(l => l.gender === 'Female')].sort(() => Math.random() - 0.5);
    const combined = [...males, ...females];

    const teams = Array.from({ length: this.teamCountInput }, () => []);
    combined.forEach((learner, idx) => {
      teams[idx % this.teamCountInput].push(learner);
    });

    this.generatedTeams = teams;
    if (rerender) {
      this.toast(`🤝 Split ${combined.length} learners into ${this.teamCountInput} balanced teams!`);
      this.render();
    }
  },

  // ==========================================================
  // VIEW 9: LEARNER BEHAVIOR & ANECDOTAL NOTES LOG (BITE 5)
  // ==========================================================
  selectBehaviorBadgePreset(badgeLabel, badgeType) {
    this.behaviorSelectedBadge = badgeLabel;
    this.behaviorSelectedType = badgeType;
    this.render();
  },

  setBehaviorFilter(filterKey) {
    this.behaviorFilterType = filterKey;
    this.render();
  },

  toggleLearnerBehaviorClamp(learnerId) {
    if (!this.expandedBehaviorLearnerIds) this.expandedBehaviorLearnerIds = {};
    this.expandedBehaviorLearnerIds[learnerId] = !this.expandedBehaviorLearnerIds[learnerId];
    this.render();
  },

  expandAllBehaviorClamps(secId, expand = true) {
    if (!this.expandedBehaviorLearnerIds) this.expandedBehaviorLearnerIds = {};
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    (sec.learners || []).forEach(l => {
      this.expandedBehaviorLearnerIds[l.id] = expand;
    });
    this.render();
  },

  dismissAutoMissedNote(autoId) {
    if (!this.data) return;
    if (!Array.isArray(this.data.dismissedAutoNotes)) {
      this.data.dismissedAutoNotes = [];
    }
    if (!this.data.dismissedAutoNotes.includes(autoId)) {
      this.data.dismissedAutoNotes.push(autoId);
    }
    this.saveData('✅ Marked missed assessment notification as resolved.');
    this.render();
  },

  restoreDismissedAutoNotes() {
    if (!this.data) return;
    this.data.dismissedAutoNotes = [];
    this.saveData('🔄 Restored all automatic missed-assessment notifications.');
    this.render();
  },

  getAutoMissedAssessmentNotesForSection(secId) {
    if (!this.data || !Array.isArray(this.data.sections)) return [];
    const sec = this.data.sections.find(s => s.id === secId) || this.data.sections[0];
    if (!sec) return [];

    const learners = sec.learners || [];
    if (!learners.length) return [];

    const dismissed = new Set(this.data.dismissedAutoNotes || []);
    const linkedClassrooms = (this.data.classrooms || []).filter(c => c.sectionId === sec.id);
    const autoNotes = [];

    const compTypeMeta = {
      ww: {
        badge: '🚨 Missed Quiz / Written Work',
        shortType: 'Quiz / Written Work'
      },
      pt: {
        badge: '🚨 Missed Performance Task',
        shortType: 'Performance Task'
      },
      st: {
        badge: '🚨 Missed Summative Test',
        shortType: 'Summative Test'
      },
      te: {
        badge: '🚨 Missed Term Exam',
        shortType: 'Term Exam'
      }
    };

    linkedClassrooms.forEach(cls => {
      const termsObj = cls.terms || {};
      [1, 2, 3].forEach(termNum => {
        const termRec = termsObj[termNum];
        if (!termRec) return;
        const allScores = termRec.scores || {};

        ['ww', 'pt', 'st', 'te'].forEach(compKey => {
          const compBlock = termRec[compKey];
          if (!compBlock || !Array.isArray(compBlock.items)) return;
          const compScores = compBlock.scores || {};

          const getLearnerItemScore = (learnerId, itemId) => {
            if (allScores[learnerId] && allScores[learnerId][itemId] !== undefined) {
              return allScores[learnerId][itemId];
            }
            if (compScores[learnerId] && compScores[learnerId][itemId] !== undefined) {
              return compScores[learnerId][itemId];
            }
            return '';
          };

          compBlock.items.forEach(item => {
            // An assessment item is considered administered/active if at least one learner in the section has a recorded score > 0
            const isAdministered = learners.some(l => {
              const v = getLearnerItemScore(l.id, item.id);
              return v !== '' && v !== undefined && v !== null && !isNaN(v) && Number(v) > 0;
            });

            if (!isAdministered) return;

            const meta = compTypeMeta[compKey] || compTypeMeta.ww;
            const itemTitle = item.label || item.title || compKey.toUpperCase();

            learners.forEach(l => {
              const raw = getLearnerItemScore(l.id, item.id);
              const isMissed =
                raw === '' ||
                raw === undefined ||
                raw === null ||
                (!isNaN(raw) && Number(raw) === 0);

              if (!isMissed) return;

              const autoId = `auto-miss-${cls.id}-T${termNum}-${compKey}-${item.id}-${l.id}`;
              if (dismissed.has(autoId)) return;

              const reasonStr =
                raw === 0 || raw === '0'
                  ? `recorded score of 0 / ${item.hps || 0}`
                  : `no recorded score (blank / ${item.hps || 0} HPS)`;

              autoNotes.push({
                id: autoId,
                sectionId: sec.id,
                learnerId: l.id,
                type: 'warning',
                isAutoMissed: true,
                compKey,
                classroomId: cls.id,
                subjectName: cls.subjectName,
                termNum,
                itemId: item.id,
                itemLabel: itemTitle,
                badge: meta.badge,
                note: `Auto-detected in ${cls.subjectName} (Term ${termNum}): Missed "${itemTitle}" (${meta.shortType}) — ${reasonStr}. Needs follow-up or make-up assessment.`,
                date: `Term ${termNum} • ${cls.subjectName}`
              });
            });
          });
        });
      });
    });

    return autoNotes;
  },

  saveBehaviorLog(e) {
    e.preventDefault();
    const sec = (this.data.sections || []).find(s => s.id === this.activeSectionId) || this.data.sections[0];
    if (!sec) return;

    const learnerId = document.getElementById('behLearnerId').value;
    const dateVal = document.getElementById('behDate').value || this.attendanceDate;
    const noteVal = document.getElementById('behNote').value.trim();

    if (!learnerId) {
      alert('Please choose a learner.');
      return;
    }

    if (!Array.isArray(this.data.behaviorLogs)) this.data.behaviorLogs = [];
    this.data.behaviorLogs.unshift({
      id: 'beh-' + Date.now(),
      sectionId: sec.id,
      learnerId,
      type: this.behaviorSelectedType,
      badge: this.behaviorSelectedBadge,
      note: noteVal || `Recorded ${this.behaviorSelectedBadge} during class.`,
      date: dateVal
    });

    const targetLearner = (sec.learners || []).find(l => l.id === learnerId);
    this.saveData(
      `🌟 Saved "${this.behaviorSelectedBadge}" note for ${targetLearner ? targetLearner.firstName : 'Learner'}!`
    );
    this.render();
  },

  deleteBehaviorLog(logId) {
    if (!confirm('Delete this behavior / anecdotal note?')) return;
    this.data.behaviorLogs = (this.data.behaviorLogs || []).filter(b => b.id !== logId);
    this.recordDeletionTombstone('behaviorLogs', logId);
    this.saveData('🗑️ Deleted behavior note.');
    this.render();
  },

  renderBehaviorView() {
    if (!this.data.sections || !this.data.sections.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">🌟</div>
          <h3>No Sections Available</h3>
          <p style="margin:6px 0 16px;">Create a Section first to log learner behavior & anecdotal notes.</p>
          <button class="btn btn-primary" onclick="app.openSectionModal()">➕ Create Section</button>
        </div>
      `;
    }

    const sec =
      this.data.sections.find(s => s.id === this.activeSectionId) ||
      this.data.sections[0];
    this.activeSectionId = sec.id;
    const sortedLearners = this.getSortedLearners(sec.learners || []);
    const learnerMap = {};
    sortedLearners.forEach((l, idx) => {
      learnerMap[l.id] = { ...l, sortIndex: idx };
    });

    const positiveBadges = [
      '🌟 Active Recitation',
      '🤝 Helpful Classmate',
      '🏆 Perfect Quiz / Task',
      '🧹 Classroom Leader',
      '💡 Creative Thinker'
    ];
    const warningBadges = [
      '🗣️ Talkative in Class',
      '📝 Missing Homework',
      '📱 Off-Task / Distracted',
      '⏰ Late to Subject Class'
    ];

    const manualLogs = (this.data.behaviorLogs || []).filter(b => b.sectionId === sec.id);
    const autoMissedLogs = this.getAutoMissedAssessmentNotesForSection(sec.id);
    const allLogs = [...manualLogs, ...autoMissedLogs];

    const posCount = allLogs.filter(b => b.type === 'positive').length;
    const warnCount = allLogs.filter(b => b.type === 'warning').length;
    const autoCount = autoMissedLogs.length;
    const dismissedCount = (this.data.dismissedAutoNotes || []).length;

    const filteredLogs = allLogs.filter(b => {
      if (this.behaviorFilterType === 'positive') return b.type === 'positive';
      if (this.behaviorFilterType === 'warning') return b.type === 'warning';
      if (this.behaviorFilterType === 'missed') return b.isAutoMissed === true;
      return true;
    });

    // Group / Clamp notes by student (learnerId)
    const groupedByLearner = new Map();
    filteredLogs.forEach(item => {
      const lId = item.learnerId || 'unknown';
      if (!groupedByLearner.has(lId)) {
        groupedByLearner.set(lId, []);
      }
      groupedByLearner.get(lId).push(item);
    });

    const studentGroups = Array.from(groupedByLearner.entries()).map(([learnerId, notes]) => {
      const learner = learnerMap[learnerId] || null;
      const hasWarning = notes.some(n => n.type === 'warning');
      const hasAutoMissed = notes.some(n => n.isAutoMissed);
      return {
        learnerId,
        learner,
        notes,
        hasWarning,
        hasAutoMissed
      };
    });

    // Sort student cards: students with missed/warning notes or multiple notes appear cleanly in roster/priority order
    studentGroups.sort((a, b) => {
      if (a.hasAutoMissed !== b.hasAutoMissed) return a.hasAutoMissed ? -1 : 1;
      if (b.notes.length !== a.notes.length) return b.notes.length - a.notes.length;
      const idxA = a.learner ? a.learner.sortIndex : 9999;
      const idxB = b.learner ? b.learner.sortIndex : 9999;
      return idxA - idxB;
    });

    return `
      <!-- TOP BAR -->
      <div class="no-print" style="margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:8px;background:var(--bg-surface);padding:7px 14px;border-radius:12px;border:2px solid var(--border-soft);">
            <span style="font-size:12px;font-weight:800;color:var(--text-muted);">🏫 Section:</span>
            <select
              style="border:none;font-weight:800;font-size:14px;color:var(--text-main);outline:none;background:transparent;cursor:pointer;"
              onchange="app.navigate('behavior', this.value)"
            >
              ${this.data.sections
                .map(
                  s => `<option value="${s.id}" ${s.id === sec.id ? 'selected' : ''}>${this.escape(s.name)} (${s.learners.length})</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="term-pills">
            <button type="button" class="term-pill-btn ${(!this.behaviorSubTab || this.behaviorSubTab === 'notes') ? 'active' : ''}" onclick="app.setBehaviorSubTab('notes')">
              🌟 Behavior &amp; Missed Tasks
            </button>
            <button type="button" class="term-pill-btn ${this.behaviorSubTab === 'early-warning' ? 'active' : ''}" onclick="app.setBehaviorSubTab('early-warning')">
              ⚠️ Early Warning &amp; Remediation
            </button>
            <button type="button" class="term-pill-btn ${this.behaviorSubTab === 'parent-slips' ? 'active' : ''}" onclick="app.setBehaviorSubTab('parent-slips')">
              💬 Parent Progress Slips
            </button>
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${
            dismissedCount > 0
              ? `<button class="btn btn-outline btn-sm" onclick="app.restoreDismissedAutoNotes()" title="Restore dismissed automatic missed-assessment alerts">
                  🔄 Restore Dismissed Alerts (${dismissedCount})
                </button>`
              : ''
          }
          <button class="btn btn-emerald btn-sm" onclick="app.exportBehaviorCsv('${sec.id}')">
            📥 Export Anecdotal Log CSV
          </button>
          <button class="btn btn-outline btn-sm" onclick="window.print()">
            🖨️ Print Report
          </button>
        </div>
      </div>

      ${
        this.behaviorSubTab === 'early-warning' && this.renderEarlyWarningTabContent
          ? this.renderEarlyWarningTabContent(sec)
          : this.behaviorSubTab === 'parent-slips' && this.renderParentSlipsTabContent
          ? this.renderParentSlipsTabContent(sec)
          : `
      <!-- AUTOMATIC MISSED ASSESSMENT NOTIFICATION BANNER -->
      <div class="no-print" style="background:linear-gradient(135deg, rgba(245, 158, 11, 0.12) 0%, rgba(225, 29, 72, 0.08) 100%);border:1.5px solid rgba(245, 158, 11, 0.45);border-radius:16px;padding:12px 18px;margin-bottom:18px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="font-size:24px;">🔔</span>
          <div>
            <div style="font-weight:800;font-size:13.5px;color:var(--text-primary);">
              Smart Assessment Watch &amp; Student Note Clamping Active
            </div>
            <div style="font-size:12px;color:var(--text-secondary);">
              Students who miss a <strong>Quiz (WW)</strong>, <strong>Performance Task (PT)</strong>, <strong>Summative Test (ST)</strong>, or <strong>Term Exam (TE)</strong> automatically receive a notification note here. Multiple notes for the same learner are clamped into one card!
            </div>
          </div>
        </div>
        <span class="gender-pill" style="background:#FEF3C7;color:#B45309;font-weight:900;">
          🚨 ${autoCount} Auto-Detected Missed Task${autoCount === 1 ? '' : 's'}
        </span>
      </div>

      <!-- QUICK AWARD BADGE & ANECDOTAL NOTE FORM -->
      <div class="gender-group-box no-print" style="padding:22px 24px;margin-bottom:24px;">
        <h3 style="font-size:20px;margin-bottom:4px;">🌟 Log a Learner Badge or Private Anecdotal Note</h3>
        <p style="font-size:13px;color:var(--text-muted);margin-bottom:16px;">
          Great for tracking recitation points, positive behavior, or parent-teacher conference notes!
        </p>

        <form onsubmit="app.saveBehaviorLog(event)">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Select Learner *</label>
              <select id="behLearnerId" class="form-select" required>
                ${sortedLearners
                  .map(
                    l =>
                      `<option value="${l.id}">${this.escape(l.lastName)}, ${this.escape(l.firstName)} (${l.gender})</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Date</label>
              <input type="date" id="behDate" class="form-input" value="${this.escape(this.attendanceDate)}" required />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" style="color:#059669;">✅ Positive Commendation Badges (Click to Select)</label>
            <div class="badge-choices-grid" style="margin-bottom:12px;">
              ${positiveBadges
                .map(
                  b => `
                  <button
                    type="button"
                    class="badge-choice-btn ${this.behaviorSelectedBadge === b ? 'selected-pos' : ''}"
                    onclick="app.selectBehaviorBadgePreset('${b}', 'positive')"
                  >
                    ${b}
                  </button>
                `
                )
                .join('')}
            </div>

            <label class="form-label" style="color:#E11D48;">⚠️ Needs Attention / Follow-Up Badges (Click to Select)</label>
            <div class="badge-choices-grid">
              ${warningBadges
                .map(
                  b => `
                  <button
                    type="button"
                    class="badge-choice-btn ${this.behaviorSelectedBadge === b ? 'selected-warn' : ''}"
                    onclick="app.selectBehaviorBadgePreset('${b}', 'warning')"
                  >
                    ${b}
                  </button>
                `
                )
                .join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">Teacher's Anecdotal Note / Observation (Optional)</label>
            <input
              type="text"
              id="behNote"
              class="form-input"
              placeholder="e.g., Helped classmates finish the science experiment / Reminded to submit homework tomorrow..."
            />
          </div>

          <div style="display:flex;justify-content:flex-end;">
            <button type="submit" class="btn btn-primary">
              💾 Save Behavior / Anecdotal Note
            </button>
          </div>
        </form>
      </div>

      <!-- FILTER BAR -->
      <div class="comp-filter-bar no-print">
        <div class="comp-pills">
          <button class="comp-pill ${this.behaviorFilterType === 'all' ? 'active-all' : ''}" onclick="app.setBehaviorFilter('all')">
            🌈 All Notes (${allLogs.length} Notes • ${studentGroups.length} Learners)
          </button>
          <button class="comp-pill ${this.behaviorFilterType === 'missed' ? 'active-st' : ''}" onclick="app.setBehaviorFilter('missed')">
            🚨 Auto-Missed Tasks / Exams (${autoCount})
          </button>
          <button class="comp-pill ${this.behaviorFilterType === 'positive' ? 'active-pt' : ''}" onclick="app.setBehaviorFilter('positive')">
            🌟 Positive Commendations (${posCount})
          </button>
          <button class="comp-pill ${this.behaviorFilterType === 'warning' ? 'active-te' : ''}" onclick="app.setBehaviorFilter('warning')">
            ⚠️ All Follow-Up (${warnCount})
          </button>
        </div>

        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-outline btn-sm" style="font-size:11.5px;padding:5px 10px;" onclick="app.expandAllBehaviorClamps('${sec.id}', true)">
            📂 Expand All
          </button>
          <button type="button" class="btn btn-outline btn-sm" style="font-size:11.5px;padding:5px 10px;" onclick="app.expandAllBehaviorClamps('${sec.id}', false)">
            📁 Clamp All
          </button>
        </div>
      </div>

      <!-- CLAMPED STUDENT ANECDOTAL & MISSED ASSESSMENT FEED -->
      <div>
        ${
          studentGroups.length
            ? studentGroups
                .map(group => {
                  const l = group.learner;
                  const notes = group.notes;
                  const isMulti = notes.length > 1;
                  const isExpanded =
                    !isMulti ||
                    !!(this.expandedBehaviorLearnerIds && this.expandedBehaviorLearnerIds[group.learnerId]);

                  const nameStr = l
                    ? `${l.lastName}, ${l.firstName}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`
                    : 'Learner';
                  const avatarStr = l ? l.avatar || '🧒' : '🧒';

                  const studentPosCount = notes.filter(n => n.type === 'positive').length;
                  const studentMissedCount = notes.filter(n => n.isAutoMissed).length;
                  const studentManualWarnCount = notes.filter(n => n.type === 'warning' && !n.isAutoMissed).length;
                  const firstNote = notes[0];

                  return `
                    <div class="behavior-student-clamp-card ${group.hasWarning ? 'has-warning' : ''}">
                      <div class="behavior-clamp-main">
                        <div style="display:flex;gap:14px;align-items:flex-start;flex:1;min-width:0;">
                          <div style="font-size:32px;background:#F8FAFC;width:52px;height:52px;border-radius:14px;display:flex;align-items:center;justify-content:center;border:1.5px solid #E2E8F0;flex-shrink:0;overflow:hidden;">
                            ${this.renderAvatar(avatarStr, 46, '🧒')}
                          </div>

                          <div style="flex:1;min-width:0;">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                              <span style="font-weight:800;font-size:16.5px;color:var(--text-primary);">
                                ${this.escape(nameStr)}
                              </span>
                              ${
                                isMulti
                                  ? `<span class="gender-pill" style="background:#EEF2FF;color:#3730A3;font-weight:900;font-size:11.5px;">
                                      🗂️ ${notes.length} Notes Clamped
                                    </span>`
                                  : ''
                              }
                              ${
                                studentMissedCount > 0
                                  ? `<span class="grade-badge at-risk" style="font-size:11.5px;">
                                      🚨 ${studentMissedCount} Missed Assessment${studentMissedCount > 1 ? 's' : ''}
                                    </span>`
                                  : ''
                              }
                              ${
                                studentManualWarnCount > 0
                                  ? `<span class="grade-badge at-risk" style="font-size:11.5px;">
                                      ⚠️ ${studentManualWarnCount} Behavior Follow-Up
                                    </span>`
                                  : ''
                              }
                              ${
                                studentPosCount > 0
                                  ? `<span class="grade-badge passed" style="font-size:11.5px;">
                                      🌟 ${studentPosCount} Positive
                                    </span>`
                                  : ''
                              }
                            </div>

                            ${
                              !isExpanded && isMulti
                                ? `
                                  <div style="font-size:13.5px;color:var(--text-secondary);line-height:1.45;background:rgba(148,163,184,0.08);padding:8px 12px;border-radius:10px;border:1px dashed var(--border-color);">
                                    <strong>Latest (${this.escape(firstNote.badge)}):</strong> ${this.escape(firstNote.note)}
                                    <span style="display:inline-block;margin-left:6px;font-weight:800;color:#4F46E5;">
                                      (+${notes.length - 1} more note${notes.length - 1 > 1 ? 's' : ''} hidden — click button to view all)
                                    </span>
                                  </div>
                                `
                                : !isMulti
                                ? `
                                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                                    <span class="grade-badge ${firstNote.type === 'warning' ? 'at-risk' : 'passed'}">
                                      ${this.escape(firstNote.badge)}
                                    </span>
                                    <span style="font-size:12px;font-weight:700;color:var(--text-muted);">📅 ${this.escape(firstNote.date)}</span>
                                  </div>
                                  <p style="font-size:14px;color:var(--text-secondary);line-height:1.5;margin:0;">
                                    ${this.escape(firstNote.note)}
                                  </p>
                                `
                                : `
                                  <div style="font-size:12.5px;font-weight:700;color:var(--text-muted);">
                                    Showing all ${notes.length} recorded notes &amp; assessment notifications for ${this.escape(l ? l.firstName : 'this learner')}:
                                  </div>
                                `
                            }
                          </div>
                        </div>

                        <div class="no-print" style="display:flex;gap:8px;align-items:center;flex-shrink:0;flex-wrap:wrap;">
                          ${
                            isMulti
                              ? `
                                <button
                                  type="button"
                                  class="btn ${isExpanded ? 'btn-outline' : 'btn-primary'} btn-sm"
                                  style="font-weight:800;padding:8px 14px;"
                                  onclick="app.toggleLearnerBehaviorClamp('${group.learnerId}')"
                                >
                                  ${isExpanded ? `🔼 Hide Notes (${notes.length})` : `📂 View All ${notes.length} Notes ▾`}
                                </button>
                              `
                              : firstNote.isAutoMissed
                              ? `
                                <button
                                  type="button"
                                  class="btn btn-teal btn-sm"
                                  style="font-size:11.5px;padding:6px 10px;"
                                  onclick="app.openClassroomTab('${firstNote.classroomId}', 'grades'); app.setActiveTerm(${firstNote.termNum});"
                                  title="Open Class Record to record score"
                                >
                                  📊 Record Score
                                </button>
                                <button
                                  type="button"
                                  class="btn btn-outline btn-sm"
                                  style="font-size:11.5px;padding:6px 10px;"
                                  onclick="app.dismissAutoMissedNote('${firstNote.id}')"
                                  title="Dismiss this automatic alert"
                                >
                                  ✓ Dismiss
                                </button>
                              `
                              : `
                                <button class="icon-btn danger" title="Delete Note" onclick="app.deleteBehaviorLog('${firstNote.id}')">🗑️</button>
                              `
                          }
                        </div>
                      </div>

                      ${
                        isMulti && isExpanded
                          ? `
                            <div class="behavior-clamp-expanded-box">
                              ${notes
                                .map(
                                  (subItem, idx) => `
                                  <div class="behavior-subnote-item ${subItem.isAutoMissed ? 'auto-missed-subnote' : ''}">
                                    <div style="flex:1;min-width:0;">
                                      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                                        <span style="font-size:11.5px;font-weight:900;color:var(--text-muted);">#${idx + 1}</span>
                                        <span class="grade-badge ${subItem.type === 'warning' ? 'at-risk' : 'passed'}" style="font-size:11px;">
                                          ${this.escape(subItem.badge)}
                                        </span>
                                        ${
                                          subItem.isAutoMissed
                                            ? `<span class="gender-pill" style="font-size:10.5px;padding:2px 8px;background:#FEF3C7;color:#92400E;font-weight:800;">⚡ Auto-Detected from Class Record</span>`
                                            : ''
                                        }
                                        <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">📅 ${this.escape(subItem.date)}</span>
                                      </div>
                                      <p style="font-size:13.5px;color:var(--text-secondary);line-height:1.45;margin:0;">
                                        ${this.escape(subItem.note)}
                                      </p>
                                    </div>
                                    <div class="no-print" style="display:flex;gap:6px;align-items:center;flex-shrink:0;">
                                      ${
                                        subItem.isAutoMissed
                                          ? `
                                            <button
                                              type="button"
                                              class="btn btn-teal btn-sm"
                                              style="font-size:11px;padding:5px 9px;"
                                              onclick="app.openClassroomTab('${subItem.classroomId}', 'grades'); app.setActiveTerm(${subItem.termNum});"
                                              title="Jump to Class Record to enter score"
                                            >
                                              📊 Class Record
                                            </button>
                                            <button
                                              type="button"
                                              class="btn btn-outline btn-sm"
                                              style="font-size:11px;padding:5px 9px;"
                                              onclick="app.dismissAutoMissedNote('${subItem.id}')"
                                              title="Dismiss this automatic alert"
                                            >
                                              ✓ Dismiss
                                            </button>
                                          `
                                          : `
                                            <button class="icon-btn danger" title="Delete Note" onclick="app.deleteBehaviorLog('${subItem.id}')">🗑️</button>
                                          `
                                      }
                                    </div>
                                  </div>
                                `
                                )
                                .join('')}
                            </div>
                          `
                          : ''
                      }
                    </div>
                  `;
                })
                .join('')
            : `<div class="empty-state" style="background:var(--bg-card);border-radius:20px;border:2px dashed var(--border-color);">
                <div class="empty-state-icon">📝</div>
                <h3>No Behavior or Missed Assessment Notes in This Filter</h3>
                <p>Select a learner above and click "Save Behavior / Anecdotal Note", or record scores in your Class Record!</p>
              </div>`
        }
      </div>
      `}
    `;
  },

  exportBehaviorCsv(secId) {
    const sec = (this.data.sections || []).find(s => s.id === secId);
    if (!sec) return;
    const learnerMap = {};
    (sec.learners || []).forEach(l => (learnerMap[l.id] = l));
    const manualLogs = (this.data.behaviorLogs || []).filter(b => b.sectionId === secId);
    const autoLogs = this.getAutoMissedAssessmentNotesForSection(secId);
    const logs = [...manualLogs, ...autoLogs];

    const rows = [
      [`LEARNER BEHAVIOR & ANECDOTAL NOTES LOG - ${sec.name}`],
      [],
      ['Date / Term', 'LRN', 'Learner Name', 'Category', 'Badge / Behavior', 'Teacher Observation / Note']
    ];

    logs.forEach(item => {
      const l = learnerMap[item.learnerId];
      const fullName = l ? `${l.lastName}, ${l.firstName}` : 'Learner';
      rows.push([
        item.date,
        l ? `="${l.lrn || ''}"` : '',
        fullName,
        item.isAutoMissed
          ? 'Auto-Detected Missed Assessment'
          : item.type === 'warning'
          ? 'Needs Follow-Up'
          : 'Positive Commendation',
        item.badge,
        item.note
      ]);
    });

    const safeSec = sec.name.replace(/[^a-z0-9]/gi, '_');
    this.downloadCsvFile(`Behavior_Anecdotal_Log_${safeSec}.csv`, rows);
    this.toast('📥 Downloaded Behavior & Anecdotal Notes CSV!');
  },

  // ==========================================================
  // VIEW 10: VIRTUAL REEF & LEARNER PROGRESS AQUARIUM
  // ==========================================================
  getFishSpeciesList() {
    return [
      { id: 'clownfish', name: 'Coral Clownfish', icon: '🐠', desc: 'Bubbly & playful' },
      { id: 'bluetang', name: 'Royal Blue Tang', icon: '🐟', desc: 'Energetic navigator' },
      { id: 'pufferfish', name: 'Sunny Pufferfish', icon: '🐡', desc: 'Curious & round' },
      { id: 'angelfish', name: 'Golden Angelfish', icon: '✨', desc: 'Graceful & sharp' },
      { id: 'butterflyfish', name: 'Rainbow Butterflyfish', icon: '🪸', desc: 'Gentle & cheerful' },
      { id: 'seahorse', name: 'Starlet Seahorse', icon: '⭐', desc: 'Patient & steady' },
      { id: 'octopus', name: 'Dumbo Octopus', icon: '🐙', desc: 'Clever & friendly' },
      { id: 'turtle', name: 'Gentle Sea Turtle', icon: '🐢', desc: 'Wise & persevering' }
    ];
  },

  getLearnerFishSpecies(learner, index = 0) {
    const list = this.getFishSpeciesList();
    let hash = 0;
    if (learner && learner.id) {
      for (let i = 0; i < learner.id.length; i++) {
        hash = (hash * 37 + learner.id.charCodeAt(i)) >>> 0;
      }
    }
    const combined = Math.abs(hash + index) % list.length;
    return list[combined];
  },

  getLearnerAquariumProgress(sec, clsId = 'all', term = 'all') {
    if (!sec || !sec.learners) return [];
    const clss = (this.data.classrooms || []).filter(c => c.sectionId === sec.id);

    let rawList = [];

    // If viewing ALL subjects (General Average across section)
    if (clsId === 'all') {
      const res = this.computeSectionConsolidatedGrades(sec);
      rawList = (res.learnersSummary || []).map((item, idx) => {
        const l = item.learner;
        let score = typeof item.generalAverage === 'number' ? item.generalAverage : 75;
        // If specific term selected, average that term across subjects
        if (term !== 'all' && clss.length) {
          const termNum = parseInt(term, 10);
          const termGrades = clss.map(c => {
            const st = this.computeLearnerTermStats(c, this.getTermRecord(c, termNum), l.id);
            return st.termGrade;
          }).filter(g => typeof g === 'number' && !isNaN(g));
          if (termGrades.length) {
            score = Math.round(termGrades.reduce((a, b) => a + b, 0) / termGrades.length);
          }
        }

        let healthTier = 'steady';
        let healthLabel = '🌱 Steady Swimmer';
        let healthDesc = 'Passing & Growing';
        let badgeClass = 'steady';

        if (score >= 90) {
          healthTier = 'excelling';
          healthLabel = '🌟 Glowing & Excelling';
          healthDesc = 'Outstanding Mastery • With Honors';
          badgeClass = 'excelling';
        } else if (score >= 80) {
          healthTier = 'healthy';
          healthLabel = '😊 Healthy & Strong';
          healthDesc = 'Satisfactory Progress • Doing Great';
          badgeClass = 'healthy';
        } else if (score >= 75) {
          healthTier = 'steady';
          healthLabel = '🌱 Steady Swimmer';
          healthDesc = 'Passing • Moving Forward';
          badgeClass = 'steady';
        } else {
          healthTier = 'resting';
          healthLabel = '🩹 Resting & Needs Care';
          healthDesc = 'Resting on Sand • Needs Study Boost';
          badgeClass = 'resting';
        }

        const species = this.getLearnerFishSpecies(l, idx);
        return {
          learner: l,
          score,
          healthTier,
          healthLabel,
          healthDesc,
          badgeClass,
          species,
          itemSummary: item
        };
      });
    } else {
      // Viewing a SPECIFIC Classroom / Subject
      const targetCls = clss.find(c => c.id === clsId) || clss[0];
      if (!targetCls) return [];

      rawList = (sec.learners || []).map((l, idx) => {
        let score = 75;
        if (term === 'all') {
          const sumStats = this.computeLearnerSummaryStats(targetCls, l.id);
          score = typeof sumStats.finalGrade === 'number' ? sumStats.finalGrade : 75;
        } else {
          const termNum = parseInt(term, 10) || 1;
          const tStats = this.computeLearnerTermStats(targetCls, this.getTermRecord(targetCls, termNum), l.id);
          score = typeof tStats.termGrade === 'number' ? tStats.termGrade : 75;
        }

        let healthTier = 'steady';
        let healthLabel = '🌱 Steady Swimmer';
        let healthDesc = 'Passing & Growing';
        let badgeClass = 'steady';

        if (score >= 90) {
          healthTier = 'excelling';
          healthLabel = '🌟 Glowing & Excelling';
          healthDesc = 'Outstanding Mastery • With Honors';
          badgeClass = 'excelling';
        } else if (score >= 80) {
          healthTier = 'healthy';
          healthLabel = '😊 Healthy & Strong';
          healthDesc = 'Satisfactory Progress • Doing Great';
          badgeClass = 'healthy';
        } else if (score >= 75) {
          healthTier = 'steady';
          healthLabel = '🌱 Steady Swimmer';
          healthDesc = 'Passing • Moving Forward';
          badgeClass = 'steady';
        } else {
          healthTier = 'resting';
          healthLabel = '🩹 Resting & Needs Care';
          healthDesc = 'Resting on Sand • Needs Study Boost';
          badgeClass = 'resting';
        }

        const species = this.getLearnerFishSpecies(l, idx);
        return {
          learner: l,
          score,
          healthTier,
          healthLabel,
          healthDesc,
          badgeClass,
          species,
          classroom: targetCls
        };
      });
    }

    // STRICT RANKING: Sort highest to lowest score
    rawList.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const lastCmp = (a.learner.lastName || '').localeCompare(b.learner.lastName || '');
      if (lastCmp !== 0) return lastCmp;
      return (a.learner.firstName || '').localeCompare(b.learner.firstName || '');
    });

    rawList.forEach((item, idx) => {
      item.rank = idx + 1;
    });

    return rawList;
  },

  // FISH FACIAL EXPRESSIONS & STATUS ADORNMENTS
  getFishFaceSvg(speciesId, healthTier, eyeX, eyeY, mouthX, mouthY, isOctopus = false) {
    if (healthTier === 'excelling') {
      // Joyful anime star-gleam eyes + blushing cheeks + beaming open smile + crown & sparkles
      if (isOctopus) {
        return `
          <ellipse cx="${eyeX}" cy="${eyeY}" rx="5" ry="5" fill="#0F172A" /><polygon points="${eyeX-1},${eyeY-1} ${eyeX},${eyeY-3} ${eyeX+1},${eyeY-1} ${eyeX+3},${eyeY} ${eyeX+1},${eyeY+1} ${eyeX},${eyeY+3} ${eyeX-1},${eyeY+1} ${eyeX-3},${eyeY}" fill="#FFFFFF" />
          <ellipse cx="${eyeX+16}" cy="${eyeY}" rx="5" ry="5" fill="#0F172A" /><polygon points="${eyeX+15},${eyeY-1} ${eyeX+16},${eyeY-3} ${eyeX+17},${eyeY-1} ${eyeX+19},${eyeY} ${eyeX+17},${eyeY+1} ${eyeX+16},${eyeY+3} ${eyeX+15},${eyeY+1} ${eyeX+13},${eyeY}" fill="#FFFFFF" />
          <ellipse cx="${eyeX-4}" cy="${eyeY+6}" rx="3.5" ry="2" fill="#FDA4AF" opacity="0.9" />
          <ellipse cx="${eyeX+20}" cy="${eyeY+6}" rx="3.5" ry="2" fill="#FDA4AF" opacity="0.9" />
          <path d="M ${mouthX-4},${mouthY} Q ${mouthX},${mouthY+6} ${mouthX+4},${mouthY} Z" fill="#E11D48" />
          <text x="${mouthX-1}" y="${mouthY-22}" font-size="16" class="fish-crown-badge">👑</text>
          <text x="${mouthX-35}" y="${mouthY-18}" font-size="12">✨</text>
        `;
      }
      return `
        <!-- Excelling: Star-sparkle eye, blushing cheek, open happy smile -->
        <circle cx="${eyeX}" cy="${eyeY}" r="5.5" fill="#0F172A" />
        <polygon points="${eyeX-1},${eyeY-1} ${eyeX},${eyeY-3.5} ${eyeX+1},${eyeY-1} ${eyeX+3.5},${eyeY} ${eyeX+1},${eyeY+1} ${eyeX},${eyeY+3.5} ${eyeX-1},${eyeY+1} ${eyeX-3.5},${eyeY}" fill="#FFFFFF" />
        <circle cx="${eyeX+2}" cy="${eyeY+2}" r="1" fill="#FFFFFF" />
        <ellipse cx="${eyeX-2}" cy="${eyeY+7}" rx="4" ry="2.2" fill="#FDA4AF" opacity="0.9" />
        <path d="M ${mouthX},${mouthY} Q ${mouthX+4},${mouthY+6} ${mouthX+8},${mouthY} Z" fill="#E11D48" />
        <path d="M ${mouthX+2},${mouthY+4} Q ${mouthX+4},${mouthY+6} ${mouthX+6},${mouthY+4}" fill="#FDA4AF" />
        <text x="${eyeX-5}" y="${eyeY-18}" font-size="16" class="fish-crown-badge">👑</text>
        <text x="${eyeX-40}" y="${eyeY-15}" font-size="12">✨</text>
      `;
    }

    if (healthTier === 'healthy') {
      // Healthy: Bright round curious eyes, cheerful smile, tiny mouth air bubble
      if (isOctopus) {
        return `
          <circle cx="${eyeX}" cy="${eyeY}" r="5" fill="#FFF" /><circle cx="${eyeX+1}" cy="${eyeY}" r="3.2" fill="#0F172A" /><circle cx="${eyeX+2}" cy="${eyeY-1}" r="1.2" fill="#FFF" />
          <circle cx="${eyeX+16}" cy="${eyeY}" r="5" fill="#FFF" /><circle cx="${eyeX+17}" cy="${eyeY}" r="3.2" fill="#0F172A" /><circle cx="${eyeX+18}" cy="${eyeY-1}" r="1.2" fill="#FFF" />
          <path d="M ${mouthX-3},${mouthY} Q ${mouthX},${mouthY+4} ${mouthX+3},${mouthY}" fill="none" stroke="#BE123C" stroke-width="2" stroke-linecap="round" />
          <circle cx="${mouthX+10}" cy="${mouthY-6}" r="2.5" fill="none" stroke="#BAE6FD" stroke-width="1.2" />
        `;
      }
      return `
        <circle cx="${eyeX}" cy="${eyeY}" r="5.2" fill="#FFFFFF" />
        <circle cx="${eyeX+0.8}" cy="${eyeY}" r="3.4" fill="#0F172A" />
        <circle cx="${eyeX+1.8}" cy="${eyeY-1}" r="1.3" fill="#FFFFFF" />
        <circle cx="${eyeX-0.5}" cy="${eyeY+1.2}" r="0.7" fill="#FFFFFF" />
        <path d="M ${mouthX},${mouthY} Q ${mouthX+4},${mouthY+4} ${mouthX+8},${mouthY}" fill="none" stroke="#0F172A" stroke-width="2.2" stroke-linecap="round" />
        <circle cx="${mouthX+11}" cy="${mouthY-4}" r="2.5" fill="none" stroke="#BAE6FD" stroke-width="1.2" />
      `;
    }

    if (healthTier === 'steady') {
      // Steady: Attentive, focused determined eyes, calm smile, determination sparkle
      if (isOctopus) {
        return `
          <ellipse cx="${eyeX}" cy="${eyeY}" rx="4.5" ry="4" fill="#0F172A" /><circle cx="${eyeX+1}" cy="${eyeY-1}" r="1.2" fill="#FFF" />
          <ellipse cx="${eyeX+16}" cy="${eyeY}" rx="4.5" ry="4" fill="#0F172A" /><circle cx="${eyeX+17}" cy="${eyeY-1}" r="1.2" fill="#FFF" />
          <path d="M ${mouthX-3},${mouthY} Q ${mouthX},${mouthY+2} ${mouthX+3},${mouthY}" fill="none" stroke="#BE123C" stroke-width="2" stroke-linecap="round" />
          <text x="${mouthX+8}" y="${mouthY-8}" font-size="10" fill="#38BDF8">✦</text>
        `;
      }
      return `
        <circle cx="${eyeX}" cy="${eyeY}" r="4.8" fill="#FFFFFF" />
        <ellipse cx="${eyeX+0.5}" cy="${eyeY}" rx="3" ry="3.5" fill="#1E293B" />
        <circle cx="${eyeX+1.5}" cy="${eyeY-1}" r="1.1" fill="#FFFFFF" />
        <line x1="${eyeX-4}" y1="${eyeY-4}" x2="${eyeX+4}" y2="${eyeY-2.5}" stroke="#1E293B" stroke-width="1.6" stroke-linecap="round" />
        <path d="M ${mouthX},${mouthY} Q ${mouthX+3.5},${mouthY+2.5} ${mouthX+7},${mouthY}" fill="none" stroke="#1E293B" stroke-width="2" stroke-linecap="round" />
        <text x="${mouthX+10}" y="${mouthY-6}" font-size="10" fill="#38BDF8">✦</text>
      `;
    }

    // Resting: Sleepy closed curved eyelids (ᵕᴗᵕ), gentle mouth, band-aid, sleepy Zzz bubbles
    if (isOctopus) {
      return `
        <path d="M ${eyeX-4},${eyeY} Q ${eyeX},${eyeY+4} ${eyeX+4},${eyeY}" fill="none" stroke="#475569" stroke-width="2.4" stroke-linecap="round" />
        <path d="M ${eyeX+12},${eyeY} Q ${eyeX+16},${eyeY+4} ${eyeX+20},${eyeY}" fill="none" stroke="#475569" stroke-width="2.4" stroke-linecap="round" />
        <path d="M ${mouthX-2},${mouthY} Q ${mouthX},${mouthY+2} ${mouthX+2},${mouthY}" fill="none" stroke="#475569" stroke-width="1.8" stroke-linecap="round" />
        <g class="fish-bandaid-badge">
          <rect x="52" y="22" width="14" height="5" rx="2" fill="#FCA5A5" transform="rotate(25 59 24)" />
          <rect x="52" y="22" width="14" height="5" rx="2" fill="#FCA5A5" transform="rotate(-25 59 24)" />
          <circle cx="59" cy="24" r="1.5" fill="#EF4444" />
        </g>
        <text x="${eyeX+22}" y="${eyeY-14}" font-size="13" font-weight="900" fill="#BAE6FD" class="fish-zzz-bubble">💤</text>
      `;
    }
    return `
      <!-- Resting: Soft drooping curved eyelid (ᵕᴗᵕ), gentle resting mouth, band-aid, Zzz -->
      <path d="M ${eyeX-4},${eyeY} Q ${eyeX},${eyeY+4} ${eyeX+4},${eyeY}" fill="none" stroke="#334155" stroke-width="2.4" stroke-linecap="round" />
      <path d="M ${mouthX},${mouthY} Q ${mouthX+3},${mouthY+2} ${mouthX+6},${mouthY}" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round" />
      <g class="fish-bandaid-badge">
        <rect x="${eyeX-24}" y="${eyeY+4}" width="14" height="5" rx="2" fill="#FCA5A5" transform="rotate(30 ${eyeX-17} ${eyeY+6})" />
        <rect x="${eyeX-24}" y="${eyeY+4}" width="14" height="5" rx="2" fill="#FCA5A5" transform="rotate(-30 ${eyeX-17} ${eyeY+6})" />
        <circle cx="${eyeX-17}" cy="${eyeY+6}" r="1.5" fill="#EF4444" />
      </g>
      <text x="${eyeX+6}" y="${eyeY-16}" font-size="13" font-weight="900" fill="#BAE6FD" class="fish-zzz-bubble">💤</text>
    `;
  },

  renderFishSvg(speciesId, healthTier, size = 110) {
    const h = Math.round(size * 0.68);

    // 1. CLOWNFISH
    if (speciesId === 'clownfish') {
      const faceSvg = this.getFishFaceSvg('clownfish', healthTier, 82, 32, 88, 38, false);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path class="fish-tail" d="M 30,38 L 8,18 C 14,38 14,38 8,58 Z" fill="#FF7A00" stroke="#CC5200" stroke-width="2.5" />
          <path d="M 28,38 C 28,16 75,14 92,38 C 75,62 28,60 28,38 Z" fill="#FF7A00" stroke="#CC5200" stroke-width="2.5" />
          <path d="M 72,21 C 76,28 76,48 72,55" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" />
          <path d="M 52,18 C 56,28 56,48 52,58" fill="none" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" />
          <path d="M 32,26 C 34,32 34,44 32,50" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" />
          <path d="M 58,40 Q 50,48 44,44 Q 52,38 58,40 Z" fill="#FFA94D" opacity="0.9" />
          ${faceSvg}
        </svg>
      `;
    }

    // 2. BLUE TANG
    if (speciesId === 'bluetang') {
      const faceSvg = this.getFishFaceSvg('bluetang', healthTier, 80, 30, 86, 38, false);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path class="fish-tail" d="M 30,38 L 8,18 C 14,38 14,38 8,58 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="2" />
          <path d="M 28,38 C 28,16 75,14 92,38 C 75,62 28,60 28,38 Z" fill="#2563EB" stroke="#1D4ED8" stroke-width="2.5" />
          <path d="M 45,26 C 65,22 80,30 84,36 C 75,44 55,42 42,34 Z" fill="#1E293B" />
          <path d="M 52,38 Q 44,46 38,42 Q 46,36 52,38 Z" fill="#FACC15" />
          ${faceSvg}
        </svg>
      `;
    }

    // 3. PUFFERFISH
    if (speciesId === 'pufferfish') {
      const faceSvg = this.getFishFaceSvg('pufferfish', healthTier, 72, 32, 84, 38, false);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path class="fish-tail" d="M 32,38 L 14,24 Q 20,38 14,52 Z" fill="#FDE047" stroke="#EAB308" stroke-width="2" />
          <circle cx="58" cy="38" r="26" fill="#FEF08A" stroke="#EAB308" stroke-width="2.5" />
          <path d="M 34,42 C 42,58 72,58 82,42 Z" fill="#6EE7B7" opacity="0.6" />
          <circle cx="48" cy="28" r="1.8" fill="#D97706" /><circle cx="56" cy="25" r="1.8" fill="#D97706" /><circle cx="62" cy="27" r="1.8" fill="#D97706" /><circle cx="44" cy="36" r="1.8" fill="#D97706" />
          <path d="M 46,42 Q 40,48 35,44 Q 41,38 46,42 Z" fill="#FDE047" stroke="#EAB308" stroke-width="1.5" />
          ${faceSvg}
        </svg>
      `;
    }

    // 4. ANGELFISH
    if (speciesId === 'angelfish') {
      const faceSvg = this.getFishFaceSvg('angelfish', healthTier, 76, 34, 84, 38, false);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path d="M 52,24 Q 38,-4 32,-8 Q 44,6 58,18 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="2" />
          <path d="M 50,52 Q 38,78 30,82 Q 42,68 56,56 Z" fill="#38BDF8" stroke="#0284C7" stroke-width="1.5" />
          <path class="fish-tail" d="M 32,38 L 10,20 Q 18,38 10,56 Z" fill="#FACC15" stroke="#CA8A04" stroke-width="2" />
          <polygon points="30,38 60,18 88,38 60,58" fill="#FACC15" stroke="#CA8A04" stroke-width="2.5" />
          <line x1="58" y1="20" x2="58" y2="56" stroke="#38BDF8" stroke-width="4" stroke-linecap="round" />
          <line x1="46" y1="26" x2="46" y2="50" stroke="#38BDF8" stroke-width="3" stroke-linecap="round" />
          ${faceSvg}
        </svg>
      `;
    }

    // 5. BUTTERFLYFISH
    if (speciesId === 'butterflyfish') {
      const faceSvg = this.getFishFaceSvg('butterflyfish', healthTier, 74, 32, 80, 38, false);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path class="fish-tail" d="M 30,38 L 10,22 Q 18,38 10,54 Z" fill="#FB7185" stroke="#E11D48" stroke-width="2" />
          <ellipse cx="58" cy="38" rx="28" ry="22" fill="#FDA4AF" stroke="#E11D48" stroke-width="2.5" />
          <path d="M 44,20 Q 56,38 44,56" fill="none" stroke="#2DD4BF" stroke-width="6" stroke-linecap="round" />
          <path d="M 60,18 Q 72,38 60,58" fill="none" stroke="#2DD4BF" stroke-width="6" stroke-linecap="round" />
          ${faceSvg}
        </svg>
      `;
    }

    // 6. SEAHORSE
    if (speciesId === 'seahorse') {
      const faceSvg = this.getFishFaceSvg('seahorse', healthTier, 56, 18, 68, 20, false);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path d="M 62,14 Q 54,8 48,16 Q 44,24 50,30 Q 56,36 50,46 Q 44,56 52,64 Q 60,68 56,60 Q 52,52 58,46 Q 66,38 66,28 Q 66,20 62,14 Z" fill="#FB923C" stroke="#EA580C" stroke-width="2.5" />
          <path d="M 60,18 L 74,18 L 74,22 L 60,22 Z" fill="#FB923C" stroke="#EA580C" stroke-width="1.5" />
          <path class="fish-tail" d="M 46,28 Q 38,36 46,44 Q 44,36 46,28 Z" fill="#FDBA74" stroke="#EA580C" stroke-width="1.5" />
          <ellipse cx="53" cy="36" rx="6" ry="9" fill="#FED7AA" />
          ${faceSvg}
        </svg>
      `;
    }

    // 7. DUMBO OCTOPUS
    if (speciesId === 'octopus') {
      const faceSvg = this.getFishFaceSvg('octopus', healthTier, 48, 28, 56, 34, true);
      return `
        <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
          <path d="M 32,32 C 32,12 80,12 80,32 C 80,44 32,44 32,32 Z" fill="#F43F5E" stroke="#BE123C" stroke-width="2.5" />
          <path d="M 34,40 Q 30,58 38,58 Q 44,58 42,42 Q 44,58 52,58 Q 58,58 56,42 Q 60,58 68,58 Q 74,58 72,42 Q 76,58 84,56" fill="none" stroke="#F43F5E" stroke-width="5" stroke-linecap="round" />
          ${faceSvg}
        </svg>
      `;
    }

    // 8. SEA TURTLE (DEFAULT)
    const faceSvg = this.getFishFaceSvg('turtle', healthTier, 83, 35, 87, 40, false);
    return `
      <svg viewBox="0 0 110 75" width="${size}" height="${h}" class="fish-svg-graphic">
        <ellipse cx="54" cy="38" rx="22" ry="16" fill="#10B981" stroke="#047857" stroke-width="2.5" />
        <ellipse cx="54" cy="38" rx="16" ry="11" fill="#34D399" stroke="#059669" stroke-width="1.5" stroke-dasharray="4 2" />
        <circle cx="80" cy="38" r="9" fill="#10B981" stroke="#047857" stroke-width="2" />
        <path class="fish-tail" d="M 64,24 Q 74,10 60,18" fill="#10B981" stroke="#047857" stroke-width="2" stroke-linecap="round" />
        <path class="fish-tail" d="M 64,52 Q 74,66 60,58" fill="#10B981" stroke="#047857" stroke-width="2" stroke-linecap="round" />
        <path d="M 34,32 Q 26,24 32,28" fill="#10B981" stroke="#047857" stroke-width="2" />
        <path d="M 34,44 Q 26,52 32,48" fill="#10B981" stroke="#047857" stroke-width="2" />
        ${faceSvg}
      </svg>
    `;
  },

  // RENDER AQUARIUM VIEW
  renderAquariumView() {
    const allSecs = this.data.sections || [];
    if (!allSecs.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:20px;border:2px dashed #CBD5E1;">
          <div class="empty-state-icon">🐠</div>
          <h3>No Sections Available Yet</h3>
          <p style="margin:6px 0 16px;">Create a section or import your SF1 to launch the Virtual Reef of Achievement!</p>
          <button class="btn btn-teal" onclick="app.openSectionModal()">➕ Create Section</button>
        </div>
      `;
    }

    const activeSec = allSecs.find(s => s.id === (this.aquariumSectionId || this.activeSectionId)) || allSecs[0];
    this.aquariumSectionId = activeSec.id;
    this.activeSectionId = activeSec.id;

    const clss = (this.data.classrooms || []).filter(c => c.sectionId === activeSec.id);
    const enrichedLearners = this.getLearnerAquariumProgress(activeSec, this.aquariumClassroomId, this.aquariumTerm);

    // Counts
    const countExcelling = enrichedLearners.filter(x => x.healthTier === 'excelling').length;
    const countHealthy = enrichedLearners.filter(x => x.healthTier === 'healthy').length;
    const countSteady = enrichedLearners.filter(x => x.healthTier === 'steady').length;
    const countResting = enrichedLearners.filter(x => x.healthTier === 'resting').length;
    const totalCount = enrichedLearners.length;

    // Filter learners for rendering in tank & table (already sorted highest to lowest)
    const displayedLearners = enrichedLearners.filter(x => {
      if (this.aquariumFilter === 'all') return true;
      return x.healthTier === this.aquariumFilter;
    });

    // Generate fish elements inside tank for autonomous roaming
    const fishHtml = displayedLearners.map((item, idx) => {
      const l = item.learner;
      const isResting = item.healthTier === 'resting';
      const isExcelling = item.healthTier === 'excelling';

      // Initial placement
      let topPos = 20;
      if (isResting) {
        topPos = 370 + ((idx * 24) % 60);
      } else if (isExcelling) {
        topPos = 50 + ((idx * 38) % 180);
      } else {
        topPos = 90 + ((idx * 34) % 220);
      }

      const leftPos = ((idx * 21 + 8) % 76);
      const svgFish = this.renderFishSvg(item.species.id, item.healthTier, 95);
      const fullName = `${this.escape(l.lastName || '')}, ${this.escape(l.firstName || '')}`;
      const avatarHtml = this.renderAvatar(l.avatar, 18, l.gender === 'Female' ? '👧' : '👦');

      return `
        <div
          id="fishItem-${l.id}"
          class="aquarium-fish-item health-${item.healthTier} roaming-active"
          data-learner-id="${l.id}"
          data-health-tier="${item.healthTier}"
          style="top:${topPos}px; left:${leftPos}%;"
          onclick="app.openLearnerFishPassport('${l.id}')"
          title="Click to view Rank #${item.rank}: ${fullName}'s Sea Passport (${item.healthLabel} - Score: ${item.score})"
        >
          <div class="fish-svg-wrap">
            ${svgFish}
          </div>
          <div class="fish-name-pill">
            ${avatarHtml}
            <span>${this.escape(l.firstName || l.lastName)}</span>
            <span class="fish-grade-tag ${item.badgeClass}">#${item.rank} (${item.score})</span>
          </div>
        </div>
      `;
    }).join('');

    // Generate Section options
    const secOptionsHtml = allSecs.map(s => `
      <option value="${s.id}" ${s.id === activeSec.id ? 'selected' : ''}>
        🏫 ${this.escape(s.name)} (${(s.learners || []).length} learners)
      </option>
    `).join('');

    // Generate Classroom options
    const clsOptionsHtml = `
      <option value="all" ${this.aquariumClassroomId === 'all' ? 'selected' : ''}>
        🏛️ All Subjects (General Average)
      </option>
      ${clss.map(c => `
        <option value="${c.id}" ${c.id === this.aquariumClassroomId ? 'selected' : ''}>
          📊 ${this.escape(c.subjectName)}
        </option>
      `).join('')}
    `;

    return `
      <div class="aquarium-wrapper">
        <!-- HERO BANNER -->
        <section class="aquarium-hero-card">
          <div class="aquarium-title-group">
            <h1>
              <span>🐠</span>
              <span>Virtual Reef of Achievement</span>
            </h1>
            <p>
              A living, roaming underwater world where each fish represents a learner's growth and expression!
              Watch the fish swim naturally, eat food flakes, and check the ranked leaderboard below.
            </p>
          </div>
          <div class="aquarium-hero-actions">
            <button class="btn btn-amber btn-sm" onclick="app.feedAquariumFish()" title="Drop tasty food flakes for the roaming fish to eat!">
              🦐 Feed the Reef
            </button>
            <button class="btn btn-teal btn-sm" onclick="app.tapTreasureChest()" title="Tap to release an extra burst of bubbles from the treasure chest!">
              🫧 Bubble Surge
            </button>
            <button class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;border:none;" onclick="app.toggleAquariumAudio()" title="Toggle soothing ocean bubble sound effects">
              ${this.aquariumAudioEnabled ? '🔊 Ocean Sound ON' : '🔈 Sound Muted'}
            </button>
            <button class="btn btn-outline btn-sm" style="background:rgba(255,255,255,0.2);color:#fff;border:none;" onclick="app.toggleAquariumFullscreen()" title="Expand aquarium to fullscreen for classroom projector or TV">
              🖥️ Projector TV Mode
            </button>
          </div>
        </section>

        <!-- TOOLBAR & SELECTORS -->
        <div class="aquarium-toolbar-card">
          <div class="aquarium-filter-group">
            <div class="aquarium-select-pill">
              <span>Section:</span>
              <select onchange="app.setAquariumSection(this.value)">
                ${secOptionsHtml}
              </select>
            </div>

            <div class="aquarium-select-pill">
              <span>Subject Scope:</span>
              <select onchange="app.setAquariumClassroom(this.value)">
                ${clsOptionsHtml}
              </select>
            </div>

            <div class="aquarium-select-pill">
              <span>Term:</span>
              <select onchange="app.setAquariumTerm(this.value)">
                <option value="all" ${this.aquariumTerm === 'all' ? 'selected' : ''}>🏁 Overall Rating</option>
                <option value="1" ${this.aquariumTerm === '1' ? 'selected' : ''}>1️⃣ Term 1</option>
                <option value="2" ${this.aquariumTerm === '2' ? 'selected' : ''}>2️⃣ Term 2</option>
                <option value="3" ${this.aquariumTerm === '3' ? 'selected' : ''}>3️⃣ Term 3</option>
              </select>
            </div>
          </div>

          <!-- HEALTH FILTER PILLS -->
          <div class="reef-health-pills">
            <div class="reef-pill all ${this.aquariumFilter === 'all' ? 'active' : ''}" onclick="app.setAquariumFilter('all')">
              <span>🌊 All Fish</span>
              <span>(${totalCount})</span>
            </div>
            <div class="reef-pill excelling ${this.aquariumFilter === 'excelling' ? 'active' : ''}" onclick="app.setAquariumFilter('excelling')">
              <span>👑 Glowing</span>
              <span>(${countExcelling})</span>
            </div>
            <div class="reef-pill healthy ${this.aquariumFilter === 'healthy' ? 'active' : ''}" onclick="app.setAquariumFilter('healthy')">
              <span>😊 Healthy</span>
              <span>(${countHealthy})</span>
            </div>
            <div class="reef-pill steady ${this.aquariumFilter === 'steady' ? 'active' : ''}" onclick="app.setAquariumFilter('steady')">
              <span>🌱 Steady</span>
              <span>(${countSteady})</span>
            </div>
            <div class="reef-pill resting ${this.aquariumFilter === 'resting' ? 'active' : ''}" onclick="app.setAquariumFilter('resting')">
              <span>🩹 Resting</span>
              <span>(${countResting})</span>
            </div>
          </div>
        </div>

        <!-- THE INTERACTIVE AQUARIUM TANK -->
        <div class="aquarium-tank-outer" id="aquariumTankOuter">
          <button class="fullscreen-exit-btn" onclick="app.toggleAquariumFullscreen()">
            ✕ Exit Projector Mode
          </button>

          <div class="aquarium-tank" id="aquariumTankBody" onclick="app.tapAquariumTank(event)">
            <!-- WATER SUNBEAMS & SURFACE -->
            <div class="tank-sunbeams"></div>
            <div class="tank-water-surface"></div>

            <!-- KELP FORESTS & SEAWEED STRANDS -->
            <div class="tank-kelp-forest">
              <div class="kelp-cluster-left">
                <svg width="45" height="340" viewBox="0 0 45 340" class="kelp-strand kelp-sway-1">
                  <path d="M 22,340 Q 5,260 25,180 Q 42,100 15,20 Q 30,5 22,0" fill="none" stroke="#15803D" stroke-width="14" stroke-linecap="round" />
                  <ellipse cx="28" cy="180" rx="16" ry="6" fill="#22C55E" transform="rotate(-20 28 180)" />
                  <ellipse cx="14" cy="110" rx="18" ry="7" fill="#16A34A" transform="rotate(25 14 110)" />
                  <ellipse cx="26" cy="40" rx="14" ry="5" fill="#4ADE80" transform="rotate(-15 26 40)" />
                </svg>
                <svg width="40" height="280" viewBox="0 0 40 280" class="kelp-strand kelp-sway-2">
                  <path d="M 20,280 Q 35,210 18,140 Q 5,70 20,0" fill="none" stroke="#166534" stroke-width="12" stroke-linecap="round" />
                  <ellipse cx="12" cy="150" rx="14" ry="5" fill="#22C55E" transform="rotate(30 12 150)" />
                  <ellipse cx="28" cy="80" rx="16" ry="6" fill="#4ADE80" transform="rotate(-25 28 80)" />
                </svg>
              </div>

              <div class="kelp-cluster-right">
                <svg width="45" height="320" viewBox="0 0 45 320" class="kelp-strand kelp-sway-3">
                  <path d="M 22,320 Q 38,240 18,160 Q 2,80 25,0" fill="none" stroke="#15803D" stroke-width="13" stroke-linecap="round" />
                  <ellipse cx="12" cy="170" rx="16" ry="6" fill="#16A34A" transform="rotate(25 12 170)" />
                  <ellipse cx="30" cy="90" rx="14" ry="5" fill="#22C55E" transform="rotate(-20 30 90)" />
                </svg>
                <svg width="35" height="240" viewBox="0 0 35 240" class="kelp-strand kelp-sway-1">
                  <path d="M 18,240 Q 5,170 22,100 Q 32,40 18,0" fill="none" stroke="#166534" stroke-width="10" stroke-linecap="round" />
                  <ellipse cx="24" cy="120" rx="12" ry="5" fill="#4ADE80" transform="rotate(-30 24 120)" />
                </svg>
              </div>
            </div>

            <!-- SANDY SEAFLOOR -->
            <div class="tank-seafloor">
              <svg width="100%" height="30" viewBox="0 0 1200 30" preserveAspectRatio="none" style="position:absolute;top:-25px;left:0;">
                <path d="M 0,25 Q 300,5 600,20 Q 900,32 1200,15 L 1200,30 L 0,30 Z" fill="#FDE68A" opacity="0.9" />
              </svg>
            </div>

            <!-- CORALS & SEA SHELLS -->
            <div class="tank-corals-overlay">
              <svg width="130" height="90" viewBox="0 0 130 90">
                <ellipse cx="45" cy="65" rx="36" ry="24" fill="#F43F5E" stroke="#BE123C" stroke-width="2.5" />
                <path d="M 25,60 Q 45,52 65,60 Q 45,72 25,60" fill="none" stroke="#FDA4AF" stroke-width="3" stroke-linecap="round" />
                <path d="M 32,52 Q 45,46 58,52" fill="none" stroke="#FDA4AF" stroke-width="2.5" stroke-linecap="round" />
                <path d="M 85,80 L 85,45 Q 85,30 75,20 M 85,45 Q 85,25 96,15 M 85,55 Q 98,45 105,35" fill="none" stroke="#A855F7" stroke-width="7" stroke-linecap="round" />
                <text x="10" y="82" font-size="20">⭐</text>
              </svg>

              <div style="display:flex;gap:40px;align-items:flex-end;">
                <span style="font-size:20px;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.2));">🐚</span>
                <span style="font-size:18px;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.2));">🪸</span>
                <span style="font-size:18px;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.2));">⭐</span>
              </div>

              <svg width="120" height="90" viewBox="0 0 120 90">
                <path d="M 30,85 Q 25,40 50,20 Q 75,40 70,85 Z" fill="#FB923C" stroke="#EA580C" stroke-width="2" />
                <path d="M 50,85 L 50,30 M 50,60 L 35,40 M 50,50 L 65,35" fill="none" stroke="#FED7AA" stroke-width="2.5" stroke-linecap="round" />
                <text x="80" y="78" font-size="22">🦀</text>
              </svg>
            </div>

            <!-- INTERACTIVE TREASURE CHEST -->
            <div
              class="tank-treasure-chest"
              id="tankTreasureChest"
              onclick="event.stopPropagation(); app.tapTreasureChest();"
              title="Click the Sunken Treasure Chest to unleash celebratory bubbles!"
            >
              <svg width="68" height="52" viewBox="0 0 68 52">
                <rect x="8" y="20" width="52" height="28" rx="4" fill="#78350F" stroke="#451A03" stroke-width="2" />
                <rect x="12" y="22" width="44" height="6" fill="#FACC15" />
                <rect x="30" y="26" width="8" height="10" rx="1" fill="#CA8A04" />
                <circle cx="34" cy="30" r="1.5" fill="#000" />
                <g class="chest-lid">
                  <path d="M 6,20 Q 34,4 62,20 Z" fill="#92400E" stroke="#451A03" stroke-width="2" />
                  <path d="M 12,20 Q 34,7 56,20" fill="none" stroke="#FACC15" stroke-width="3" />
                </g>
              </svg>
            </div>

            <!-- BUBBLE COLUMNS -->
            <div class="tank-bubble-emitter" style="left:88%; bottom:60px;">
              <div class="tank-bubble" style="width:12px;height:12px;animation-delay:0s;"></div>
              <div class="tank-bubble" style="width:8px;height:8px;animation-delay:1.5s;left:6px;"></div>
              <div class="tank-bubble" style="width:15px;height:15px;animation-delay:3s;left:-8px;"></div>
            </div>
            <div class="tank-bubble-emitter" style="left:12%; bottom:40px;">
              <div class="tank-bubble" style="width:10px;height:10px;animation-delay:0.8s;"></div>
              <div class="tank-bubble" style="width:14px;height:14px;animation-delay:2.4s;left:5px;"></div>
            </div>

            <!-- FOOD FLAKES CONTAINER -->
            <div id="tankFoodContainer" style="position:absolute;inset:0;pointer-events:none;z-index:16;"></div>

            <!-- THE SWIMMING FISH -->
            ${fishHtml}
          </div>
        </div>

        <!-- REEF HEALTH SUMMARY CARDS -->
        <div class="aquarium-stats-overview">
          <div class="reef-stat-card" onclick="app.setAquariumFilter('excelling')">
            <div class="reef-stat-icon" style="background:#FEF9C3;color:#854D0E;">👑</div>
            <div>
              <div class="reef-stat-num" style="color:#A16207;">${countExcelling}</div>
              <div class="reef-stat-desc">Glowing & Excelling (≥90)</div>
            </div>
          </div>

          <div class="reef-stat-card" onclick="app.setAquariumFilter('healthy')">
            <div class="reef-stat-icon" style="background:#DCFCE7;color:#15803D;">😊</div>
            <div>
              <div class="reef-stat-num" style="color:#15803D;">${countHealthy}</div>
              <div class="reef-stat-desc">Healthy & Strong (80–89)</div>
            </div>
          </div>

          <div class="reef-stat-card" onclick="app.setAquariumFilter('steady')">
            <div class="reef-stat-icon" style="background:#E0E7FF;color:#4338CA;">🌱</div>
            <div>
              <div class="reef-stat-num" style="color:#4338CA;">${countSteady}</div>
              <div class="reef-stat-desc">Steady Swimmers (75–79)</div>
            </div>
          </div>

          <div class="reef-stat-card" onclick="app.setAquariumFilter('resting')">
            <div class="reef-stat-icon" style="background:#FEE2E2;color:#DC2626;">🩹</div>
            <div>
              <div class="reef-stat-num" style="color:#DC2626;">${countResting}</div>
              <div class="reef-stat-desc">Resting / Needs Care (&lt;75)</div>
            </div>
          </div>
        </div>

        <!-- LEARNER REEF LEADERBOARD (RANKED HIGHEST TO LOWEST) -->
        <div class="aquarium-roster-box">
          <div class="aquarium-roster-header">
            <div class="aquarium-roster-title">
              <span>🏆</span>
              <span>Learner Reef Leaderboard & Progress Rankings</span>
            </div>
            <div style="font-size:13px;font-weight:700;color:var(--text-muted);">
              Ranked from Highest to Lowest (${displayedLearners.length} of ${totalCount} learners)
            </div>
          </div>

          <div class="table-responsive">
            <table class="deped-table">
              <thead>
                <tr>
                  <th style="width:110px;text-align:center;">Leaderboard Rank</th>
                  <th>Learner Name & LRN</th>
                  <th style="width:140px;">Fish Species</th>
                  <th style="width:110px;text-align:center;">Score / Rating</th>
                  <th style="width:200px;">Health & Expression Status</th>
                  <th style="width:180px;text-align:center;">Care & Remediation</th>
                </tr>
              </thead>
              <tbody>
                ${
                  displayedLearners.length
                    ? displayedLearners.map((item) => {
                        const l = item.learner;
                        const fullName = `${this.escape(l.lastName || '')}, ${this.escape(l.firstName || '')}${l.middleInitial ? ' ' + this.escape(l.middleInitial) + '.' : ''}`;
                        const miniSvg = this.renderFishSvg(item.species.id, item.healthTier, 44);

                        let rankBadgeHtml = `<span class="rank-badge rank-other">#${item.rank}</span>`;
                        if (item.rank === 1) {
                          rankBadgeHtml = `<span class="rank-badge rank-1">🥇 1st Place</span>`;
                        } else if (item.rank === 2) {
                          rankBadgeHtml = `<span class="rank-badge rank-2">🥈 2nd Place</span>`;
                        } else if (item.rank === 3) {
                          rankBadgeHtml = `<span class="rank-badge rank-3">🥉 3rd Place</span>`;
                        }

                        return `
                          <tr style="cursor:pointer;" onclick="app.openLearnerFishPassport('${l.id}')">
                            <td style="text-align:center;">${rankBadgeHtml}</td>
                            <td>
                              <div style="display:flex;align-items:center;gap:10px;">
                                ${this.renderAvatar(l.avatar, 28, l.gender === 'Female' ? '👧' : '👦')}
                                <div>
                                  <strong>${fullName}</strong>
                                  <div style="font-size:11px;color:var(--text-muted);font-family:monospace;">${this.escape(l.lrn || '—')}</div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <div class="reef-fish-avatar-cell">
                                ${miniSvg}
                                <span style="font-size:12px;font-weight:700;">${item.species.name}</span>
                              </div>
                            </td>
                            <td style="text-align:center;">
                              <strong style="font-size:16px;color:var(--text-main);">${item.score}</strong>
                            </td>
                            <td>
                              <span class="reef-pill ${item.badgeClass}" style="display:inline-flex;padding:3px 10px;font-size:11.5px;">
                                ${item.healthLabel}
                              </span>
                            </td>
                            <td style="text-align:center;" onclick="event.stopPropagation()">
                              ${
                                item.healthTier === 'resting'
                                  ? `<button class="btn btn-coral btn-sm" onclick="app.sendFishRemediationBoost('${l.id}')" title="Cheer up this student and record a remediation boost">
                                       🩹 Send Study Boost
                                     </button>`
                                  : `<button class="btn btn-outline btn-sm" onclick="app.openLearnerFishPassport('${l.id}')">
                                       🔍 Sea Passport
                                     </button>`
                              }
                            </td>
                          </tr>
                        `;
                      }).join('')
                    : `<tr><td colspan="6" style="text-align:center;padding:30px;color:var(--text-muted);">No fish found in this filter tier.</td></tr>`
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  },

  // AUTONOMOUS FISH ROAMING ENGINE (SMOOTH 60FPS SWIMMING SIMULATION)
  initAquariumRoaming() {
    const tank = document.getElementById('aquariumTankBody');
    if (!tank) return;

    if (this.aquariumAnimId) {
      cancelAnimationFrame(this.aquariumAnimId);
      this.aquariumAnimId = null;
    }

    const fishElements = Array.from(tank.querySelectorAll('.aquarium-fish-item'));
    if (!fishElements.length) return;

    const W = tank.clientWidth || 800;
    const H = tank.clientHeight || 520;

    // Initialize physical roaming state for each fish
    this.aquariumFishStates = fishElements.map((el, i) => {
      const tier = el.getAttribute('data-health-tier') || 'steady';
      const isResting = tier === 'resting';
      const isExcelling = tier === 'excelling';
      const isHealthy = tier === 'healthy';

      let baseSpeed = 0.9;
      let initialY = 120 + ((i * 35) % 200);

      if (isExcelling) {
        baseSpeed = 1.6 + (Math.random() * 0.4);
        initialY = 40 + ((i * 45) % (H - 240));
      } else if (isHealthy) {
        baseSpeed = 1.1 + (Math.random() * 0.3);
        initialY = 70 + ((i * 40) % (H - 220));
      } else if (isResting) {
        baseSpeed = 0.22 + (Math.random() * 0.1);
        initialY = H - 125 + ((i * 15) % 45);
      } else {
        baseSpeed = 0.75 + (Math.random() * 0.25);
        initialY = 100 + ((i * 38) % (H - 230));
      }

      const initialX = 40 + ((i * 95) % (W - 140));
      const facing = (i % 2 === 0) ? 1 : -1;

      return {
        el,
        svgWrap: el.querySelector('.fish-svg-wrap'),
        x: initialX,
        y: initialY,
        vx: facing * baseSpeed,
        vy: (Math.random() - 0.5) * (baseSpeed * 0.35),
        speed: baseSpeed,
        facing,
        healthTier: tier,
        bobPhase: Math.random() * Math.PI * 2,
        turnCooldown: Math.floor(Math.random() * 80 + 60)
      };
    });

    const step = () => {
      const currentTank = document.getElementById('aquariumTankBody');
      if (!currentTank) {
        this.aquariumAnimId = null;
        return;
      }
      const curW = currentTank.clientWidth || 800;
      const curH = currentTank.clientHeight || 520;

      // Update food flakes physics
      if (this.activeFoodFlakes && this.activeFoodFlakes.length) {
        this.activeFoodFlakes.forEach(flake => {
          if (flake.eaten) return;
          flake.y += flake.vy;
          flake.x += Math.sin(flake.y * 0.05) * 0.3;
          if (flake.el) {
            flake.el.style.top = `${flake.y.toFixed(1)}px`;
            flake.el.style.left = `${flake.x.toFixed(1)}px`;
          }
          if (flake.y > curH - 40) {
            flake.eaten = true;
            if (flake.el) flake.el.remove();
          }
        });
        this.activeFoodFlakes = this.activeFoodFlakes.filter(f => !f.eaten);
      }

      this.aquariumFishStates.forEach(f => {
        f.x += f.vx;
        f.y += f.vy;
        f.bobPhase += 0.04;

        const bobOffset = Math.sin(f.bobPhase) * (f.healthTier === 'resting' ? 2 : 4);

        // Bounds definition
        const padRight = 90;
        const minY = f.healthTier === 'resting' ? (curH - 140) : 30;
        const maxY = f.healthTier === 'resting' ? (curH - 75) : (curH - 125);

        // Boundary checks
        if (f.x < 15) {
          f.x = 15;
          f.vx = Math.abs(f.vx);
          f.facing = 1;
        } else if (f.x > curW - padRight) {
          f.x = curW - padRight;
          f.vx = -Math.abs(f.vx);
          f.facing = -1;
        }

        if (f.y < minY) {
          f.y = minY;
          f.vy = Math.abs(f.vy);
        } else if (f.y > maxY) {
          f.y = maxY;
          f.vy = -Math.abs(f.vy);
        }

        // Periodic roaming target shift
        f.turnCooldown--;
        if (f.turnCooldown <= 0) {
          f.turnCooldown = Math.floor(Math.random() * 140 + 80);
          const angleShift = (Math.random() - 0.5) * 0.7;
          const currentSpeed = f.speed;
          const newAngle = Math.atan2(f.vy, f.vx) + angleShift;
          f.vx = Math.cos(newAngle) * currentSpeed;
          f.vy = Math.sin(newAngle) * (currentSpeed * 0.4);
          f.facing = f.vx >= 0 ? 1 : -1;
        }

        // Home in on food flakes if active
        if (this.activeFoodFlakes && this.activeFoodFlakes.length && f.healthTier !== 'resting') {
          let closest = null;
          let minDist = 240;
          this.activeFoodFlakes.forEach(food => {
            if (food.eaten) return;
            const dist = Math.hypot(food.x - f.x, food.y - f.y);
            if (dist < minDist) {
              minDist = dist;
              closest = food;
            }
          });
          if (closest) {
            const angleToFood = Math.atan2(closest.y - f.y, closest.x - f.x);
            const sprint = f.speed * 1.5;
            f.vx = Math.cos(angleToFood) * sprint;
            f.vy = Math.sin(angleToFood) * sprint;
            f.facing = f.vx >= 0 ? 1 : -1;

            if (minDist < 26 && !closest.eaten) {
              closest.eaten = true;
              if (closest.el) closest.el.remove();
              f.el.classList.add('eating-wiggle');
              setTimeout(() => {
                if (f.el) f.el.classList.remove('eating-wiggle');
              }, 600);
            }
          }
        }

        // Update DOM positions (Only flipping SVG wrap, keeping name pill upright!)
        if (f.el) {
          f.el.style.left = `${f.x.toFixed(1)}px`;
          f.el.style.top = `${(f.y + bobOffset).toFixed(1)}px`;
          if (f.svgWrap) {
            f.svgWrap.style.transform = `scaleX(${f.facing})`;
          }
        }
      });

      this.aquariumAnimId = requestAnimationFrame(step);
    };

    this.aquariumAnimId = requestAnimationFrame(step);
  },

  // FEEDING INTERACTION
  feedAquariumFish() {
    this.playAquariumSound('feed');
    const container = document.getElementById('tankFoodContainer');
    if (!container) return;
    const tank = document.getElementById('aquariumTankBody');
    const W = tank ? (tank.clientWidth || 800) : 800;

    if (!this.activeFoodFlakes) this.activeFoodFlakes = [];

    for (let i = 0; i < 8; i++) {
      const flake = document.createElement('div');
      flake.className = 'tank-food-flake';
      const startX = Math.random() * (W - 100) + 50;
      flake.style.left = `${startX.toFixed(1)}px`;
      flake.style.top = `0px`;
      container.appendChild(flake);

      this.activeFoodFlakes.push({
        id: 'flake-' + Date.now() + '-' + i,
        x: startX,
        y: 0,
        vy: 1.1 + Math.random() * 0.8,
        el: flake,
        eaten: false
      });
    }

    this.toast('🦐 You scattered food flakes! The fish are roaming happily to eat!');
  },

  // TREASURE CHEST INTERACTION
  tapTreasureChest() {
    this.playAquariumSound('bubble');
    const chest = document.getElementById('tankTreasureChest');
    if (chest) {
      chest.classList.add('open');
      setTimeout(() => {
        chest.classList.remove('open');
      }, 3500);
    }
    this.toast('✨ The sunken treasure chest opened with golden bubbles!');
  },

  // TANK CLICK WATER RIPPLE
  tapAquariumTank(e) {
    this.playAquariumSound('bubble');
  },

  // CONTROLS & FILTER SETTERS
  setAquariumSection(secId) {
    this.aquariumSectionId = secId;
    this.activeSectionId = secId;
    this.render();
  },

  setAquariumClassroom(clsId) {
    this.aquariumClassroomId = clsId;
    this.render();
  },

  setAquariumTerm(term) {
    this.aquariumTerm = term;
    this.render();
  },

  setAquariumFilter(filterKey) {
    this.aquariumFilter = filterKey;
    this.render();
  },

  // SOUND GENERATOR (WEB AUDIO API SYNTHESIZER - 100% OFFLINE)
  toggleAquariumAudio() {
    this.aquariumAudioEnabled = !this.aquariumAudioEnabled;
    if (this.aquariumAudioEnabled) {
      this.playAquariumSound('bubble');
      this.toast('🔊 Ocean sound effects enabled!');
    } else {
      this.toast('🔈 Ocean sound muted.');
    }
    this.render();
  },

  playAquariumSound(type = 'bubble') {
    if (!this.aquariumAudioEnabled) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.aquariumAudioCtx) this.aquariumAudioCtx = new AudioCtx();
      const ctx = this.aquariumAudioCtx;
      if (ctx.state === 'suspended') ctx.resume();

      const now = ctx.currentTime;
      if (type === 'bubble') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.14);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.14);
      } else if (type === 'feed') {
        [523.25, 659.25, 783.99].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.06);
          gain.gain.setValueAtTime(0.12, now + i * 0.06);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.2);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.06);
          osc.stop(now + i * 0.06 + 0.2);
        });
      } else if (type === 'boost') {
        [440, 554.37, 659.25, 880].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.08);
          gain.gain.setValueAtTime(0.15, now + i * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.08);
          osc.stop(now + i * 0.08 + 0.35);
        });
      }
    } catch (_) {}
  },

  // FULLSCREEN TOGGLE
  toggleAquariumFullscreen() {
    const outer = document.getElementById('aquariumTankOuter');
    if (!outer) return;
    this.aquariumIsFullscreen = !this.aquariumIsFullscreen;
    outer.classList.toggle('is-fullscreen', this.aquariumIsFullscreen);
  },

  // LEARNER REEF PASSPORT MODAL
  openLearnerFishPassport(learnerId) {
    const sec = (this.data.sections || []).find(s => s.id === (this.aquariumSectionId || this.activeSectionId));
    if (!sec) return;
    const l = (sec.learners || []).find(x => x.id === learnerId);
    if (!l) return;

    const progressList = this.getLearnerAquariumProgress(sec, this.aquariumClassroomId, this.aquariumTerm);
    const item = progressList.find(x => x.learner.id === learnerId) || progressList[0];

    const fullName = `${this.escape(l.lastName || '')}, ${this.escape(l.firstName || '')}${l.middleInitial ? ' ' + this.escape(l.middleInitial) + '.' : ''}`;
    const bigSvg = this.renderFishSvg(item.species.id, item.healthTier, 130);

    // Subject breakdown table
    const clss = (this.data.classrooms || []).filter(c => c.sectionId === sec.id);
    const subjectBreakdownHtml = clss.length
      ? clss.map(c => {
          const sStats = this.computeLearnerSummaryStats(c, l.id);
          const fg = typeof sStats.finalGrade === 'number' ? sStats.finalGrade : '—';
          const isPassed = typeof fg === 'number' && fg >= 75;
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;margin-bottom:6px;">
              <span style="font-weight:700;font-size:13px;color:#1E293B;">📊 ${this.escape(c.subjectName)}</span>
              <span class="master-badge ${isPassed ? 'badge-promoted' : 'badge-remedial'}" style="font-size:12px;">
                ${fg} (${isPassed ? 'Passed' : 'At-Risk'})
              </span>
            </div>
          `;
        }).join('')
      : `<div style="color:var(--text-muted);font-size:13px;">No classrooms linked to this section yet.</div>`;

    // Attendance summary
    const todayStr = this.getTodayDateString();
    const curMonth = todayStr.slice(0, 7);
    const attStats = this.computeMonthlyAttendanceStats(sec.id, curMonth);
    const lAtt = attStats.learners[l.id] || { present: 0, absent: 0, late: 0 };
    const totalDays = attStats.recordedDates.length || 1;
    const attRate = Math.round((lAtt.present / totalDays) * 100);

    const titleEl = document.getElementById('fishPassportTitle');
    if (titleEl) titleEl.textContent = `${fullName}'s Sea Passport`;

    const contentEl = document.getElementById('fishPassportContent');
    if (contentEl) {
      contentEl.innerHTML = `
        <div style="display:flex;gap:20px;align-items:center;margin-bottom:20px;flex-wrap:wrap;background:linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 100%);padding:18px 20px;border-radius:18px;border:1.5px solid #BAE6FD;">
          <div style="background:#FFFFFF;border-radius:20px;padding:12px;border:2px solid #BAE6FD;box-shadow:0 4px 12px rgba(2,132,199,0.15);display:flex;align-items:center;justify-content:center;flex-shrink:0;">
            ${bigSvg}
          </div>
          <div style="flex:1;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;flex-wrap:wrap;">
              <span style="font-size:18px;font-weight:900;color:#0369A1;">${fullName}</span>
              <span class="reef-pill ${item.badgeClass}" style="display:inline-flex;padding:3px 10px;font-size:12px;">
                ${item.healthLabel}
              </span>
            </div>
            <div style="font-size:12.5px;color:#0284C7;font-weight:700;margin-bottom:6px;">
              <span>Species: <strong>${item.species.name}</strong></span> &bull; 
              <span>LRN: <code>${this.escape(l.lrn || '—')}</code></span> &bull; 
              <span>Gender: <strong>${this.escape(l.gender || '—')}</strong></span>
            </div>
            <div style="font-size:13.5px;color:#334155;line-height:1.4;">
              ${item.healthDesc}
            </div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(260px, 1fr));gap:16px;margin-bottom:20px;">
          <!-- Subject Grades -->
          <div style="background:var(--bg-surface);border:1.5px solid #E2E8F0;border-radius:14px;padding:14px 16px;">
            <div style="font-weight:800;font-size:14px;color:var(--text-main);margin-bottom:10px;display:flex;align-items:center;gap:6px;">
              <span>📚</span>
              <span>Subject Performance Ratings</span>
            </div>
            ${subjectBreakdownHtml}
          </div>

          <!-- Attendance & Well-Being -->
          <div style="background:var(--bg-surface);border:1.5px solid #E2E8F0;border-radius:14px;padding:14px 16px;">
            <div style="font-weight:800;font-size:14px;color:var(--text-main);margin-bottom:10px;display:flex;align-items:center;gap:6px;">
              <span>📅</span>
              <span>Engagement & Attendance (${curMonth})</span>
            </div>
            <div style="font-size:13px;line-height:1.6;color:var(--text-muted);">
              <div>Attendance Rate: <strong style="color:#059669;">${attRate}%</strong> (${lAtt.present} Present / ${lAtt.absent} Absent)</div>
              <div>General Average: <strong style="font-size:16px;color:var(--text-main);">${item.score}</strong></div>
              <div style="margin-top:10px;padding:8px 12px;background:#F8FAFC;border-radius:10px;border:1px dashed #CBD5E1;font-size:12px;">
                💡 <strong>Child-Friendly Growth Note:</strong><br />
                ${
                  item.healthTier === 'excelling'
                    ? 'This learner is glowing brightly! Great role model and potential peer tutor for classmates.'
                    : item.healthTier === 'healthy'
                    ? 'Swimming strong! Consistent habits and steady performance.'
                    : item.healthTier === 'steady'
                    ? 'Steady effort! With a little extra encouragement, their fish can reach glowing status.'
                    : 'Resting gently on the sand. A study buddy, simplified practice worksheets, and positive words will help them recover and swim happily!'
                }
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;gap:10px;flex-wrap:wrap;border-top:1.5px solid #E2E8F0;padding-top:16px;">
          <button type="button" class="btn btn-outline" onclick="app.closeModal('modalLearnerFishPassport')">
            Close Passport
          </button>
          <button type="button" class="btn btn-coral" onclick="app.sendFishRemediationBoost('${l.id}')">
            💊 Send Study Boost & Encourage
          </button>
          <button type="button" class="btn btn-primary" onclick="app.closeModal('modalLearnerFishPassport'); app.navigate('section-detail', '${sec.id}');">
            🏫 View Section Roster
          </button>
        </div>
      `;
    }

    this.openModal('modalLearnerFishPassport');
  },

  // SEND STUDY BOOSTER / REMEDIATION TO SICKLY FISH
  sendFishRemediationBoost(learnerId) {
    this.playAquariumSound('boost');
    const sec = (this.data.sections || []).find(s => s.id === (this.aquariumSectionId || this.activeSectionId));
    const l = sec ? (sec.learners || []).find(x => x.id === learnerId) : null;
    const learnerName = l ? `${l.firstName} ${l.lastName}` : 'Learner';

    // Add encouragement log to behavior notes
    if (!this.data.behaviorLogs) this.data.behaviorLogs = [];
    this.data.behaviorLogs.unshift({
      id: 'boost-' + Date.now(),
      sectionId: sec ? sec.id : '',
      learnerId: learnerId,
      date: this.getTodayDateString(),
      type: 'commendation',
      badge: '🌟 Reef Study Boost',
      note: `Teacher sent an encouraging Virtual Reef Study Booster to ${learnerName} for remedial care and growth.`
    });

    this.saveData(`🌟 Study Boost sent to ${learnerName}! Their fish is energized and cheered up!`);
    this.toast(`🌟 Study Boost sent to ${learnerName}! Keep cheering them on!`);

    // Refresh passport if open
    const passportModal = document.getElementById('modalLearnerFishPassport');
    if (passportModal && passportModal.classList.contains('open')) {
      this.openLearnerFishPassport(learnerId);
    }
    this.render();
  },

  renderUpcomingBitePlaceholder(viewName) {
    const map = {
      summary: {
        icon: '🏆',
        bite: 'Bite 3',
        title: 'Summary of Grades, Honor Roll & Excel Export',
        desc: 'Automatically combine Term 1, Term 2, and Term 3 grades, spot Honor Roll & At-Risk learners, and export clean Excel/CSV sheets.'
      },
      attendance: {
        icon: '📅',
        bite: 'Bite 4',
        title: '1-Click Daily Attendance Tracker',
        desc: 'Mark everyone Present with 1 click, tap learners who are Absent/Late/Excused, and view monthly SF2-style totals.'
      },
      seatplan: {
        icon: '🎲',
        bite: 'Bite 5',
        title: 'Interactive Seat Plan & Random Student Picker',
        desc: 'Arrange classroom desks and spin the Kahoot-style Random Learner Wheel for class recitation and group making.'
      },
      behavior: {
        icon: '🌟',
        bite: 'Bite 5',
        title: 'Learner Behavior & Anecdotal Notes Log',
        desc: 'Award positive badges and record date-stamped anecdotal notes for parent-teacher conferences.'
      }
    };
    const info = map[viewName] || map.summary;
    return `
      <div style="background:#fff;border-radius:24px;padding:48px 32px;text-align:center;border:3px dashed #D6C4FF;box-shadow:var(--shadow-card);">
        <div style="font-size:64px;margin-bottom:12px;">${info.icon}</div>
        <span class="gender-pill total" style="font-size:13px;padding:6px 14px;">🚀 Ready to unlock in ${info.bite}</span>
        <h2 style="font-size:28px;margin:14px 0 8px;">${info.title}</h2>
        <p style="max-width:560px;margin:0 auto 24px;color:#64748B;font-size:15px;line-height:1.6;">
          ${info.desc}
        </p>
        <p style="font-size:14px;font-weight:700;color:#6C3CE9;margin-bottom:20px;">
          👉 Just paste the <strong>"START ${info.bite.toUpperCase()}"</strong> prompt in our chat whenever you're ready to build this screen!
        </p>
        <button class="btn btn-teal" onclick="app.navigate('classrooms')">
          📊 Go to Classrooms & Class Records (Bite 2)
        </button>
      </div>
    `;
  },

  handleRosterSearch(val) {
    this.rosterSearchQuery = val;
    this.render();
    const input = document.querySelector('.search-box input');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  },

  setRosterViewMode(mode) {
    this.rosterViewMode = mode;
    this.render();
  },

  // ==========================================================
  // PHOTO UPLOAD & AVATAR PREVIEW HELPERS
  // ==========================================================
  updateAvatarPreviewBox(boxId, avatarVal, defaultEmoji = '🧒') {
    const box = document.getElementById(boxId);
    if (!box) return;
    if (this.isPhotoAvatar(avatarVal)) {
      box.innerHTML = `<img src="${this.escape(avatarVal)}" alt="Preview" style="width:100%;height:100%;object-fit:cover;" />`;
    } else {
      box.innerHTML = `<span>${this.escape(avatarVal || defaultEmoji)}</span>`;
    }
  },

  handlePhotoUpload(event, targetType) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        // Center-crop and compress to 160x160 JPEG so localStorage stays super fast & light
        const canvas = document.createElement('canvas');
        const size = 160;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);

        if (targetType === 'teacher') {
          this.selectedTeacherAvatar = dataUrl;
          this.updateAvatarPreviewBox('teacherAvatarPreview', dataUrl, '👩‍🏫');
          document.querySelectorAll('#teacherAvatarGrid .avatar-swatch').forEach(el => el.classList.remove('selected'));
        } else {
          this.selectedLearnerAvatar = dataUrl;
          this.updateAvatarPreviewBox('learnerAvatarPreview', dataUrl, '🦁');
          this.renderLearnerAvatarGrid();
        }
        this.toast('📸 Photo uploaded and cropped!');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  },

  // ==========================================================
  // THEME MANAGEMENT (CLEAN-LAYOUT, UNSLOP, CLASSIC, DARK, PROFESSIONAL, COOL GREEN, OCEAN GRADIENT)
  // ==========================================================
  normalizeAppTheme(themeName) {
    const allowed = ['clean-layout', 'unslop', 'classic', 'dark', 'professional', 'cool-green', 'ocean-gradient'];
    return allowed.includes(themeName) ? themeName : 'classic';
  },

  applyAppTheme(themeName = null) {
    const theme = this.normalizeAppTheme(
      themeName || (this.data && this.data.teacherProfile && this.data.teacherProfile.appTheme) || this.selectedAppTheme
    );
    this.selectedAppTheme = theme;
    try {
      localStorage.setItem('classcraft_app_theme', theme);
    } catch (_) {}

    const htmlEl = document.documentElement;
    const bodyEl = document.body;
    if (htmlEl) {
      htmlEl.setAttribute('data-theme', theme);
      htmlEl.classList.remove('theme-yardbook');
    }
    if (bodyEl) {
      bodyEl.setAttribute('data-theme', theme);
      bodyEl.classList.remove('theme-yardbook');
    }

    const themeColors = {
      'clean-layout': '#FAFAFA',
      classic: '#4338CA',
      dark: '#0F172A',
      professional: '#1E293B',
      'cool-green': '#059669',
      'ocean-gradient': '#0284C7',
      unslop: '#F7F4EE'
    };
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', themeColors[theme] || '#4338CA');

    const topThemeSel = document.getElementById('topbarThemeSelect');
    if (topThemeSel && topThemeSel.value !== theme) {
      topThemeSel.value = theme;
    }

    if (this.applyUnslopChromeIcons) {
      this.applyUnslopChromeIcons(theme === 'unslop' || theme === 'clean-layout');
    }

    this.updateThemeModalCards(theme);
  },

  setThemeAndSaveQuick(themeName) {
    const theme = this.normalizeAppTheme(themeName);
    if (!this.data.teacherProfile) this.data.teacherProfile = {};
    this.data.teacherProfile.appTheme = theme;
    this.initialThemeBeforeModal = theme;
    this.applyAppTheme(theme);
    const labels = {
      'clean-layout': 'Clean Lay-out Theme',
      unslop: '✒️ Unslop (Editorial Craft)',
      dark: '🌙 Dark Mode',
      professional: '🏛️ Professional Theme',
      'cool-green': '🌿 Cool Green',
      'ocean-gradient': '🌊 Ocean Gradient',
      classic: '☀️ Default Classic'
    };
    this.saveData(`🎨 Switched theme to ${labels[theme] || theme}`);
    this.render();
  },

  updateThemeToggleBtn() {},

  toggleThemeQuick() {
    this.openTeacherProfileModal();
  },

  previewAppTheme(themeName) {
    const theme = this.normalizeAppTheme(themeName);
    const inp = document.getElementById('profAppTheme');
    if (inp) inp.value = theme;
    this.applyAppTheme(theme);
  },

  updateThemeModalCards(themeName = null) {
    const active = this.normalizeAppTheme(themeName || this.selectedAppTheme);
    document.querySelectorAll('#profThemeSelectionGrid .theme-select-card').forEach(card => {
      card.classList.toggle('selected', card.getAttribute('data-theme-key') === active);
    });
  },

  setAnalyticsChartTab(tabKey) {
    this.analyticsChartTab = tabKey;
    this.render();
  },

  // ==========================================================
  // TEACHER PROFILE MODAL
  // ==========================================================
  openTeacherProfileModal() {
    const prof = this.data.teacherProfile || {};
    document.getElementById('profName').value = prof.name || '';
    document.getElementById('profSchoolHead').value = prof.schoolHead || 'Dr. Roberto M. Santos, Principal IV';
    document.getElementById('profSchool').value = prof.schoolName || '';
    document.getElementById('profSchoolId').value = prof.schoolId || '305412';
    document.getElementById('profDistrict').value = prof.district || 'District I';
    document.getElementById('profDivision').value = prof.division || 'Schools Division of Quezon City';
    document.getElementById('profRegion').value = prof.region || 'NCR';
    document.getElementById('profSy').value = prof.schoolYear || '2026-2027';
    this.selectedTeacherAvatar = prof.avatar || '👩‍🏫';
    this.updateAvatarPreviewBox('teacherAvatarPreview', this.selectedTeacherAvatar, '👩‍🏫');

    const currentTheme = this.normalizeAppTheme(prof.appTheme || this.selectedAppTheme);
    this.initialThemeBeforeModal = currentTheme;
    this.selectedAppTheme = currentTheme;
    const themeInp = document.getElementById('profAppTheme');
    if (themeInp) themeInp.value = currentTheme;
    this.updateThemeModalCards(currentTheme);

    const teacherAvatars = ['👩‍🏫', '👨‍🏫', '🧑‍🏫', '🦸‍♀️', '🦸‍♂️', '🧙‍♀️', '🌟', '🎓'];
    const grid = document.getElementById('teacherAvatarGrid');
    grid.innerHTML = teacherAvatars
      .map(
        av => `
      <button type="button" class="avatar-swatch ${av === this.selectedTeacherAvatar ? 'selected' : ''}" onclick="app.selectTeacherAvatar('${av}')">
        ${av}
      </button>
    `
      )
      .join('');

    this.openModal('modalTeacherProfile');
  },

  cancelTeacherProfileModal() {
    this.applyAppTheme(this.initialThemeBeforeModal || 'classic');
    this.closeModal('modalTeacherProfile');
  },

  selectTeacherAvatar(av) {
    this.selectedTeacherAvatar = av;
    this.updateAvatarPreviewBox('teacherAvatarPreview', av, '👩‍🏫');
    document.querySelectorAll('#teacherAvatarGrid .avatar-swatch').forEach(el => {
      el.classList.toggle('selected', el.textContent.trim() === av);
    });
  },

  saveTeacherProfile(e) {
    e.preventDefault();
    const profTheme = this.normalizeAppTheme(document.getElementById('profAppTheme')?.value || this.selectedAppTheme);
    this.data.teacherProfile = {
      name: document.getElementById('profName').value.trim(),
      schoolHead: document.getElementById('profSchoolHead').value.trim(),
      schoolName: document.getElementById('profSchool').value.trim(),
      schoolId: document.getElementById('profSchoolId').value.trim(),
      district: document.getElementById('profDistrict').value.trim(),
      division: document.getElementById('profDivision').value.trim(),
      region: document.getElementById('profRegion').value.trim(),
      schoolYear: document.getElementById('profSy').value.trim(),
      avatar: this.selectedTeacherAvatar,
      appTheme: profTheme
    };
    this.initialThemeBeforeModal = profTheme;
    this.applyAppTheme(profTheme);
    this.closeModal('modalTeacherProfile');
    this.saveData('👩‍🏫 Teacher Profile & App Theme saved!');
    this.render();
  },

  // ==========================================================
  // SECTION CRUD MODAL (WITH KEY STAGES 1-4 & SF1-SHS FIELDS)
  // ==========================================================
  handleSectionModalKeyStageChange(ksId) {
    const shsBox = document.getElementById('secShsFieldsBox');
    const basicBox = document.getElementById('secBasicEdFieldsBox');
    const gradeSel = document.getElementById('secGrade');
    if (shsBox) shsBox.style.display = ksId === 'ks4' ? 'block' : 'none';
    if (basicBox) basicBox.style.display = ksId === 'ks4' ? 'none' : 'block';

    // Ensure selected grade level matches chosen Key Stage
    const ksGrades = (window.KEY_STAGES && window.KEY_STAGES[ksId]?.grades) || ['Grade 7'];
    if (gradeSel && !ksGrades.includes(gradeSel.value)) {
      gradeSel.value = ksGrades[0];
    }
  },

  handleSectionModalGradeChange(gradeVal) {
    const detectedKs = window.getKeyStageFromGrade ? window.getKeyStageFromGrade(gradeVal) : 'ks3';
    const ksSel = document.getElementById('secKeyStage');
    if (ksSel && ksSel.value !== detectedKs) {
      ksSel.value = detectedKs;
      const shsBox = document.getElementById('secShsFieldsBox');
      const basicBox = document.getElementById('secBasicEdFieldsBox');
      if (shsBox) shsBox.style.display = detectedKs === 'ks4' ? 'block' : 'none';
      if (basicBox) basicBox.style.display = detectedKs === 'ks4' ? 'none' : 'block';
    }
  },

  openSectionModal(sectionId = null, triggerSf1Picker = false) {
    const existing = sectionId ? this.data.sections.find(s => s.id === sectionId) : null;
    this.pendingSf1ImportData = null;
    const previewBanner = document.getElementById('sf1ImportPreviewBanner');
    if (previewBanner) {
      previewBanner.style.display = 'none';
      previewBanner.innerHTML = '';
    }
    const sf1Input = document.getElementById('sf1SectionImportInput');
    if (sf1Input) sf1Input.value = '';

    document.getElementById('modalSectionTitle').textContent = existing
      ? '✏️ Edit Section & Official SF1 Header Info'
      : '🏫 Create New Section (or Import SF1)';
    document.getElementById('secId').value = existing ? existing.id : '';
    document.getElementById('secName').value = existing ? existing.name : '';

    const defaultKs = existing
      ? window.getSectionKeyStage(existing)
      : this.activeKeyStage !== 'all'
      ? this.activeKeyStage
      : 'ks3';
    const defaultGrade = existing
      ? existing.gradeLevel
      : (window.KEY_STAGES[defaultKs]?.grades?.[0] || 'Grade 7');

    document.getElementById('secKeyStage').value = defaultKs;
    document.getElementById('secGrade').value = defaultGrade;
    this.handleSectionModalKeyStageChange(defaultKs);

    document.getElementById('secSy').value = existing
      ? existing.schoolYear
      : this.data.teacherProfile.schoolYear || '2026-2027';
    document.getElementById('secSemester').value = existing?.semester || 'First Semester';
    document.getElementById('secTrackStrand').value =
      existing && defaultKs === 'ks4' ? existing.trackStrand || 'Academic Track - STEM' : 'Academic Track - STEM';
    document.getElementById('secTvlCourse').value = existing?.tvlCourse || '';
    document.getElementById('secBasicProgram').value =
      existing && defaultKs !== 'ks4'
        ? existing.trackStrand || 'MATATAG / K to 12 Basic Education'
        : 'MATATAG / K to 12 Basic Education';

    document.getElementById('secRoom').value = existing ? existing.room || '' : '';
    document.getElementById('secNote').value = existing ? existing.adviserNote || '' : '';
    this.selectedSectionTheme = existing ? existing.themeId : 'purple';

    const delBtn = document.getElementById('btnDeleteSectionModal');
    if (delBtn) {
      delBtn.style.display = existing ? 'inline-flex' : 'none';
    }

    this.renderThemeSwatches();
    this.openModal('modalSection');

    if (triggerSf1Picker && sf1Input) {
      setTimeout(() => sf1Input.click(), 80);
    }
  },

  deleteSectionFromModal() {
    const secId = document.getElementById('secId')?.value;
    if (!secId) return;
    this.closeModal('modalSection');
    this.deleteSection(secId);
  },

  clearPendingSf1Import() {
    this.pendingSf1ImportData = null;
    const previewBanner = document.getElementById('sf1ImportPreviewBanner');
    if (previewBanner) {
      previewBanner.style.display = 'none';
      previewBanner.innerHTML = '';
    }
    const sf1Input = document.getElementById('sf1SectionImportInput');
    if (sf1Input) sf1Input.value = '';
    this.toast('🔄 Cleared pending SF1 file.');
  },

  handleSf1FileForSectionModal(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!window.XLSX || !window.DepEdTemplateExporter || !window.DepEdTemplateExporter.parseSf1Workbook) {
      alert('Excel parser is still loading. Please try again in a second.');
      return;
    }

    const reader = new FileReader();
    reader.onload = e => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = window.XLSX.read(data, { type: 'array' });
        const parsed = window.DepEdTemplateExporter.parseSf1Workbook(wb, file.name);
        this.pendingSf1ImportData = parsed;
        if (typeof this.archiveUploadedDocumentToDrive === 'function') {
          this.archiveUploadedDocumentToDrive('SF1 & Class Records', file.name, e.target.result.slice(0), file.type, 'SF1');
        }

        // Auto-fill Section Form Fields from parsed SF1 header
        if (parsed.keyStage) {
          document.getElementById('secKeyStage').value = parsed.keyStage;
          this.handleSectionModalKeyStageChange(parsed.keyStage);
        }
        if (parsed.gradeLevel) {
          const gradeSelect = document.getElementById('secGrade');
          const hasOption = Array.from(gradeSelect.options).some(o => o.value === parsed.gradeLevel);
          if (hasOption) {
            gradeSelect.value = parsed.gradeLevel;
            this.handleSectionModalGradeChange(parsed.gradeLevel);
          }
        }
        if (parsed.sectionName) {
          const fullSecTitle =
            parsed.sectionName.toLowerCase().includes('grade') || parsed.sectionName.toLowerCase().includes('kinder')
              ? parsed.sectionName
              : `${parsed.gradeLevel || 'Grade 11'} - ${parsed.sectionName}`;
          document.getElementById('secName').value = fullSecTitle;
        }
        if (parsed.schoolYear) {
          document.getElementById('secSy').value = parsed.schoolYear;
        }
        if (parsed.semester === 'First Semester' || parsed.semester === 'Second Semester') {
          document.getElementById('secSemester').value = parsed.semester;
        }
        if (parsed.trackStrand) {
          if (parsed.keyStage === 'ks4') {
            document.getElementById('secTrackStrand').value = parsed.trackStrand;
          } else {
            document.getElementById('secBasicProgram').value = parsed.trackStrand;
          }
        }
        if (parsed.tvlCourse) {
          document.getElementById('secTvlCourse').value = parsed.tvlCourse;
        }

        const males = (parsed.learners || []).filter(l => l.gender === 'Male');
        const females = (parsed.learners || []).filter(l => l.gender === 'Female');
        const sch = parsed.schoolInfo || {};
        const existingId = document.getElementById('secId').value;

        const previewBanner = document.getElementById('sf1ImportPreviewBanner');
        if (previewBanner) {
          previewBanner.style.display = 'block';
          previewBanner.innerHTML = `
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
              <div>
                <div style="font-weight:900;font-size:13px;color:#065F46;">
                  ✅ Scanned "${this.escape(file.name)}" (${parsed.isShsSheet ? 'Official SF1-SHS' : parsed.keyStage === 'ks3' ? 'Official JHS SF1' : 'Official Basic Ed SF1'})
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                  <span class="gender-pill total" style="font-size:12px;">👥 ${(parsed.learners || []).length} Learners Found</span>
                  <span class="gender-pill male" style="font-size:12px;">👦 ${males.length} Male</span>
                  <span class="gender-pill female" style="font-size:12px;">👧 ${females.length} Female</span>
                  ${
                    sch.schoolName
                      ? `<span class="gender-pill" style="background:#FEF3C7;color:#92400E;font-size:12px;">🏫 ${this.escape(sch.schoolName)}${sch.schoolId ? ` (${this.escape(sch.schoolId)})` : ''}</span>`
                      : ''
                  }
                </div>
                ${
                  (parsed.learners || []).length > 0
                    ? `<div style="font-size:11px;color:#047857;font-weight:700;margin-top:6px;">
                        Sample Learners: ${parsed.learners
                          .slice(0, 4)
                          .map(l => `${this.escape(l.lastName)}, ${this.escape(l.firstName)} (${l.gender[0]})`)
                          .join(' • ')}${parsed.learners.length > 4 ? ` + ${parsed.learners.length - 4} more` : ''}
                      </div>`
                    : `<div style="font-size:12px;color:#B45309;font-weight:700;margin-top:6px;">
                        ℹ️ Header details auto-filled! (No learner rows detected in this template—you can add learners anytime.)
                      </div>`
                }
                ${
                  existingId && (parsed.learners || []).length > 0
                    ? `<div style="margin-top:8px;font-size:12px;font-weight:800;color:#1E40AF;">
                        <label style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
                          <input type="checkbox" id="sf1ReplaceExistingLearners" />
                          Replace existing learners in this section (uncheck to append/merge by LRN)
                        </label>
                      </div>`
                    : ''
                }
                ${
                  sch.schoolName || sch.schoolId || sch.division
                    ? `<div style="margin-top:6px;font-size:12px;font-weight:800;color:#065F46;">
                        <label style="cursor:pointer;display:inline-flex;align-items:center;gap:6px;">
                          <input type="checkbox" id="sf1UpdateSchoolProfile" checked />
                          Also update my School Profile (${this.escape(sch.schoolName || 'School')}${sch.schoolId ? ` • ID: ${this.escape(sch.schoolId)}` : ''})
                        </label>
                      </div>`
                    : ''
                }
              </div>
              <button type="button" class="btn btn-outline btn-sm" onclick="app.clearPendingSf1Import()">✖ Remove File</button>
            </div>
          `;
        }

        this.toast(
          `📥 SF1 parsed! Auto-filled section info & found ${(parsed.learners || []).length} learners.`
        );
      } catch (err) {
        console.error('SF1 Import Error:', err);
        alert('Could not read that Excel file. Please make sure it is a valid DepEd SF1 (.xls or .xlsx) file.');
      }
    };
    reader.readAsArrayBuffer(file);
  },

  renderThemeSwatches() {
    const container = document.getElementById('sectionThemePicker');
    container.innerHTML = window.SECTION_THEMES.map(
      t => `
      <div class="theme-swatch ${t.id === this.selectedSectionTheme ? 'selected' : ''}"
           style="background:${t.gradient};"
           onclick="app.selectSectionTheme('${t.id}')">
        <span>${t.icon}</span>
        <span>${t.name}</span>
      </div>
    `
    ).join('');
  },

  selectSectionTheme(themeId) {
    this.selectedSectionTheme = themeId;
    this.renderThemeSwatches();
  },

  saveSection(e) {
    e.preventDefault();
    const id = document.getElementById('secId').value;
    const gradeVal = document.getElementById('secGrade').value;
    const ksVal = window.getKeyStageFromGrade ? window.getKeyStageFromGrade(gradeVal) : document.getElementById('secKeyStage').value;

    const payload = {
      name: document.getElementById('secName').value.trim(),
      keyStage: ksVal,
      gradeLevel: gradeVal,
      schoolYear: document.getElementById('secSy').value.trim(),
      semester: ksVal === 'ks4' ? document.getElementById('secSemester').value : 'First Semester',
      trackStrand:
        ksVal === 'ks4'
          ? document.getElementById('secTrackStrand').value.trim() || 'Academic Track - STEM'
          : document.getElementById('secBasicProgram').value.trim() || 'MATATAG / K to 12 Basic Education',
      tvlCourse: ksVal === 'ks4' ? document.getElementById('secTvlCourse').value.trim() : '',
      room: document.getElementById('secRoom').value.trim(),
      adviserNote: document.getElementById('secNote').value.trim(),
      themeId: this.selectedSectionTheme
    };

    const sf1Data = this.pendingSf1ImportData;
    const updateProfCheckbox = document.getElementById('sf1UpdateSchoolProfile');
    if (sf1Data && sf1Data.schoolInfo && (!updateProfCheckbox || updateProfCheckbox.checked)) {
      const sch = sf1Data.schoolInfo;
      const prof = this.data.teacherProfile || {};
      if (sch.schoolName) prof.schoolName = sch.schoolName;
      if (sch.schoolId) prof.schoolId = sch.schoolId;
      if (sch.district) prof.district = sch.district;
      if (sch.division) prof.division = sch.division;
      if (sch.region) prof.region = sch.region;
      if (sch.adviserName && (!prof.name || prof.name === 'Teacher Maria Santos')) {
        prof.name = sch.adviserName;
      }
      if (payload.schoolYear) prof.schoolYear = payload.schoolYear;
      this.data.teacherProfile = prof;
    }

    const importedLearners = Array.isArray(sf1Data?.learners) ? sf1Data.learners : [];

    if (id) {
      const sec = this.data.sections.find(s => s.id === id);
      if (sec) {
        Object.assign(sec, payload);
        if (importedLearners.length > 0) {
          const replaceBox = document.getElementById('sf1ReplaceExistingLearners');
          if (replaceBox && replaceBox.checked) {
            sec.learners = importedLearners;
          } else {
            // Merge by LRN or Last+First Name so duplicates aren't added
            const existingKeys = new Set(
              (sec.learners || []).map(l =>
                (l.lrn && String(l.lrn).trim()) || `${l.lastName}|${l.firstName}`.toLowerCase()
              )
            );
            importedLearners.forEach(nl => {
              const key = (nl.lrn && String(nl.lrn).trim()) || `${nl.lastName}|${nl.firstName}`.toLowerCase();
              if (!existingKeys.has(key)) {
                sec.learners.push(nl);
                existingKeys.add(key);
              }
            });
          }
          this.autoAssignSeatPlan(sec.id, 'alpha', false);
        }
      }
      this.pendingSf1ImportData = null;
      this.saveData(
        importedLearners.length > 0
          ? `✨ Updated "${payload.name}" & imported ${importedLearners.length} SF1 learners!`
          : `✨ Updated "${payload.name}"!`
      );
    } else {
      const newSec = {
        id: 'sec-' + Date.now(),
        ...payload,
        createdAt: new Date().toISOString(),
        learners: importedLearners
      };
      this.data.sections.push(newSec);
      this.activeSectionId = newSec.id;

      // Switch workspace view if filtered to a different Key Stage so the teacher sees their new section immediately
      if (this.activeKeyStage !== 'all' && this.activeKeyStage !== ksVal) {
        this.activeKeyStage = ksVal;
      }

      if (importedLearners.length > 0) {
        this.autoAssignSeatPlan(newSec.id, 'alpha', false);
        this.seedSampleAttendanceForSection(newSec.id, false);
        this.currentView = 'section-detail';
      }

      this.pendingSf1ImportData = null;
      this.saveData(
        importedLearners.length > 0
          ? `🎉 Created "${payload.name}" with ${importedLearners.length} learners imported from SF1!`
          : `🎉 Created section "${payload.name}"!`
      );
    }

    this.closeModal('modalSection');
    this.render();
  },

  confirmDeleteSection(sectionId) {
    const sec = (this.data.sections || []).find(s => s.id === sectionId);
    if (!sec) {
      this.toast('⚠️ Section not found.');
      return;
    }

    const linkedClassrooms = (this.data.classrooms || []).filter(c => c.sectionId === sectionId);
    const learnerCount = (sec.learners || []).length;

    const modalEl = document.getElementById('modalConfirmDeleteSection');
    if (modalEl) {
      const nameEl = document.getElementById('delSecTargetName');
      const infoEl = document.getElementById('delSecTargetInfo');
      const lrnCountEl = document.getElementById('delSecLearnerCount');
      const clsCountEl = document.getElementById('delSecClassroomCount');
      const confirmBtn = document.getElementById('btnConfirmExecuteDeleteSec');

      if (nameEl) nameEl.textContent = sec.name;
      if (infoEl) {
        infoEl.textContent = `${sec.gradeLevel || ''} • S.Y. ${sec.schoolYear || ''} • ${sec.trackStrand || sec.room || 'DepEd Section'}`;
      }
      if (lrnCountEl) {
        lrnCountEl.textContent = `${learnerCount} learner${learnerCount === 1 ? '' : 's'}`;
      }
      if (clsCountEl) {
        clsCountEl.textContent = `${linkedClassrooms.length} linked subject${linkedClassrooms.length === 1 ? '' : 's'}${linkedClassrooms.length ? ' (' + linkedClassrooms.map(c => c.subjectName).join(', ') + ')' : ''}`;
      }
      if (confirmBtn) {
        confirmBtn.onclick = () => this.executeDeleteSection(sectionId);
      }
      this.openModal('modalConfirmDeleteSection');
    } else {
      // Safe fallback if modal element is not in DOM
      const promptMsg = linkedClassrooms.length
        ? `Are you sure you want to delete "${sec.name}"?\n\nThis will remove:\n• ${learnerCount} learners\n• ${linkedClassrooms.length} linked classroom subjects (${linkedClassrooms.map(c => c.subjectName).join(', ')})\n• Daily attendance and seat plans\n\nThis cannot be undone.`
        : `Are you sure you want to delete "${sec.name}" with its ${learnerCount} learners?\n\nThis cannot be undone.`;
      if (confirm(promptMsg)) {
        this.executeDeleteSection(sectionId);
      }
    }
  },

  deleteSection(sectionId) {
    this.confirmDeleteSection(sectionId);
  },

  async executeDeleteSection(sectionId) {
    const sec = (this.data.sections || []).find(s => s.id === sectionId);
    if (!sec) {
      this.closeModal('modalConfirmDeleteSection');
      return;
    }

    // 1. Remove section & record deletion tombstones so other synced devices remove it too!
    this.data.sections = (this.data.sections || []).filter(s => s.id !== sectionId);
    this.recordDeletionTombstone('sections', sectionId);

    // 2. Cascade delete linked classrooms
    const linkedClassroomIds = (this.data.classrooms || [])
      .filter(c => c.sectionId === sectionId)
      .map(c => c.id);
    this.data.classrooms = (this.data.classrooms || []).filter(c => c.sectionId !== sectionId);
    if (linkedClassroomIds.length) {
      this.recordDeletionTombstone('classrooms', linkedClassroomIds);
    }

    // 3. Cascade delete attendance for this section
    if (this.data.attendance) {
      delete this.data.attendance[sectionId];
      Object.keys(this.data.attendance).forEach(k => {
        if (k.startsWith(sectionId + '_')) delete this.data.attendance[k];
      });
    }

    // 4. Cascade delete seat plans for this section
    if (this.data.seatPlans && this.data.seatPlans[sectionId]) {
      delete this.data.seatPlans[sectionId];
    }

    // 5. Cascade delete behavior logs for this section
    if (Array.isArray(this.data.behaviorLogs)) {
      const removedLogIds = this.data.behaviorLogs.filter(b => b.sectionId === sectionId).map(b => b.id);
      if (removedLogIds.length) this.recordDeletionTombstone('behaviorLogs', removedLogIds);
      this.data.behaviorLogs = this.data.behaviorLogs.filter(b => b.sectionId !== sectionId);
    }

    // 6. Prevent auto-upgrade scripts from resurrecting sample SHS or Classroom data
    this.data.shsSampleSeeded = true;
    this.data.classroomSampleSeeded = true;

    // 7. Reset active section pointers
    if (this.activeSectionId === sectionId) {
      this.activeSectionId = this.data.sections[0]?.id || null;
    }
    if (this.consolidatedSectionId === sectionId) {
      this.consolidatedSectionId = this.data.sections[0]?.id || null;
    }

    // 8. Reset active classroom if it was one of the cascade-deleted classrooms
    if (linkedClassroomIds.includes(this.activeClassroomId)) {
      this.activeClassroomId = this.data.classrooms[0]?.id || null;
    }

    // 9. Safeguard current view if active context is gone
    if (['section-detail', 'attendance', 'seatplan', 'consolidated-grades'].includes(this.currentView)) {
      if (!this.activeSectionId) {
        this.currentView = 'sections';
      }
    }
    if (['classroom-detail', 'summary'].includes(this.currentView)) {
      if (!this.activeClassroomId) {
        this.currentView = 'classrooms';
      }
    }

    this.closeModal('modalConfirmDeleteSection');
    this.closeModal('modalSection');

    await this.saveData(`🗑️ Deleted section "${sec.name}" and all associated records.`);
    this.renderSidebarBadges();
    this.render();
  },

  // ==========================================================
  // LEARNER CRUD MODAL (WITH OFFICIAL DEPED SF1 FIELDS)
  // ==========================================================
  syncMiddleInitialFromMiddleName(val) {
    const clean = (val || '').trim().replace(/\.$/, '');
    const miInput = document.getElementById('lrnMi');
    if (miInput) {
      miInput.value = clean ? clean[0].toUpperCase() : '';
    }
  },

  openLearnerModal(learnerId = null, defaultGender = 'Male') {
    const sec = this.data.sections.find(s => s.id === this.activeSectionId);
    if (!sec) return;

    const existing = learnerId ? sec.learners.find(l => l.id === learnerId) : null;
    document.getElementById('modalLearnerTitle').textContent = existing
      ? `✏️ Edit Learner & SF1 Details (${existing.lastName}, ${existing.firstName})`
      : `🧒 Add Learner to ${sec.name}`;
    document.getElementById('lrnEditId').value = existing ? existing.id : '';
    document.getElementById('lrnGender').value = existing ? existing.gender : defaultGender;
    document.getElementById('lrnCode').value = existing ? existing.lrn || '' : '';
    document.getElementById('lrnLast').value = existing ? existing.lastName || '' : '';
    document.getElementById('lrnFirst').value = existing ? existing.firstName || '' : '';
    document.getElementById('lrnMiddleName').value = existing ? existing.middleName || existing.middleInitial || '' : '';
    document.getElementById('lrnMi').value = existing ? existing.middleInitial || '' : '';
    document.getElementById('lrnExt').value = existing ? existing.nameExt || '' : '';

    // Populate SF1 fields
    document.getElementById('lrnBirthDate').value = existing ? existing.birthDate || '06/15/2013' : '06/15/2013';
    document.getElementById('lrnAge').value = existing && existing.age !== undefined ? existing.age : 13;
    document.getElementById('lrnReligion').value = existing ? existing.religion || 'Roman Catholic' : 'Roman Catholic';
    document.getElementById('lrnModality').value = existing ? existing.learningModality || 'Face to Face' : 'Face to Face';
    document.getElementById('lrnStreet').value = existing ? existing.addressStreet || '' : '';
    document.getElementById('lrnBrgy').value = existing ? existing.addressBrgy || '' : '';
    document.getElementById('lrnCity').value = existing ? existing.addressCity || 'Quezon City' : 'Quezon City';
    document.getElementById('lrnProvince').value = existing ? existing.addressProvince || 'Metro Manila' : 'Metro Manila';
    document.getElementById('lrnFather').value = existing ? existing.fatherName || '' : '';
    document.getElementById('lrnMother').value = existing ? existing.motherName || '' : '';
    document.getElementById('lrnGuardian').value = existing ? existing.guardianName || '' : '';
    document.getElementById('lrnGuardianRel').value = existing ? existing.guardianRelation || 'Parent' : 'Parent';
    document.getElementById('lrnContact').value = existing ? existing.contactNumber || '' : '';
    document.getElementById('lrnRemarks').value = existing ? existing.sf1Remarks || '' : '';

    const randomAvatar =
      window.LEARNER_AVATARS[Math.floor(Math.random() * window.LEARNER_AVATARS.length)];
    this.selectedLearnerAvatar = existing ? existing.avatar || '🦁' : randomAvatar;
    this.updateAvatarPreviewBox('learnerAvatarPreview', this.selectedLearnerAvatar, '🦁');

    this.renderLearnerAvatarGrid();
    this.openModal('modalLearner');
  },

  renderLearnerAvatarGrid() {
    const grid = document.getElementById('learnerAvatarGrid');
    grid.innerHTML = window.LEARNER_AVATARS.map(
      av => `
      <button type="button" class="avatar-swatch ${av === this.selectedLearnerAvatar ? 'selected' : ''}" onclick="app.selectLearnerAvatar('${av}')">
        ${av}
      </button>
    `
    ).join('');
  },

  selectLearnerAvatar(av) {
    this.selectedLearnerAvatar = av;
    this.updateAvatarPreviewBox('learnerAvatarPreview', av, '🦁');
    this.renderLearnerAvatarGrid();
  },

  generateSampleLrn() {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    document.getElementById('lrnCode').value = `136458${randomDigits}`;
  },

  saveLearner(e) {
    e.preventDefault();
    const sec = this.data.sections.find(s => s.id === this.activeSectionId);
    if (!sec) return;

    const editId = document.getElementById('lrnEditId').value;
    const midNameRaw = document.getElementById('lrnMiddleName').value.trim().replace(/\.$/, '');
    const miDerived = midNameRaw ? midNameRaw[0].toUpperCase() : '';

    const payload = {
      gender: document.getElementById('lrnGender').value,
      lrn: document.getElementById('lrnCode').value.trim(),
      lastName: document.getElementById('lrnLast').value.trim(),
      firstName: document.getElementById('lrnFirst').value.trim(),
      middleName: midNameRaw,
      middleInitial: miDerived,
      nameExt: document.getElementById('lrnExt').value.trim(),
      birthDate: document.getElementById('lrnBirthDate').value.trim(),
      age: Number(document.getElementById('lrnAge').value) || 13,
      religion: document.getElementById('lrnReligion').value.trim() || 'Roman Catholic',
      learningModality: document.getElementById('lrnModality').value.trim() || 'Face to Face',
      addressStreet: document.getElementById('lrnStreet').value.trim(),
      addressBrgy: document.getElementById('lrnBrgy').value.trim(),
      addressCity: document.getElementById('lrnCity').value.trim(),
      addressProvince: document.getElementById('lrnProvince').value.trim(),
      fatherName: document.getElementById('lrnFather').value.trim(),
      motherName: document.getElementById('lrnMother').value.trim(),
      guardianName: document.getElementById('lrnGuardian').value.trim(),
      guardianRelation: document.getElementById('lrnGuardianRel').value.trim() || 'Parent',
      contactNumber: document.getElementById('lrnContact').value.trim(),
      sf1Remarks: document.getElementById('lrnRemarks').value.trim(),
      avatar: this.selectedLearnerAvatar,
      status: 'Active'
    };

    if (editId) {
      const target = sec.learners.find(l => l.id === editId);
      if (target) Object.assign(target, payload);
      this.saveData(`✅ Updated ${payload.lastName}, ${payload.firstName}`);
    } else {
      sec.learners.push({
        id: 'lrn-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        ...payload
      });
      this.saveData(`🎉 Added ${payload.lastName}, ${payload.firstName}!`);
    }

    this.closeModal('modalLearner');
    this.render();
  },

  deleteLearner(learnerId) {
    const sec = this.data.sections.find(s => s.id === this.activeSectionId);
    if (!sec) return;
    const target = sec.learners.find(l => l.id === learnerId);
    if (!target) return;

    if (!confirm(`Remove "${target.lastName}, ${target.firstName}" from ${sec.name}?`)) return;
    sec.learners = sec.learners.filter(l => l.id !== learnerId);
    this.recordDeletionTombstone('learners', learnerId);
    this.saveData(`🗑️ Removed ${target.lastName}, ${target.firstName}`);
    this.render();
  },

  // ==========================================================
  // BULK PASTE FROM EXCEL / WORD PARSER
  // ==========================================================
  openBulkPasteModal(sectionId = null) {
    if (sectionId) this.activeSectionId = sectionId;
    document.getElementById('bulkPasteTextarea').value = '';
    this.previewBulkPaste();
    this.openModal('modalBulkPaste');
  },

  fillSampleBulkText() {
    const sample = [
      '136458120051, Navarro, Christian Kyle, M, Male',
      '136458120052, Ocampo, Elijah, S, Male',
      '136458120053, Salazar, Bianca Marie, T, Female',
      '136458120054, Tolentino, Princess Joy, A, Female'
    ].join('\n');
    document.getElementById('bulkPasteTextarea').value = sample;
    this.previewBulkPaste();
  },

  parseBulkLines() {
    const raw = document.getElementById('bulkPasteTextarea').value || '';
    const defaultGender = document.getElementById('bulkDefaultGender').value || 'Male';
    const lines = raw
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);

    const parsed = [];

    lines.forEach((line, idx) => {
      const cleanLine = line.replace(/^\d+[\.\)]\s*/, '').trim();
      if (!cleanLine) return;

      const parts = cleanLine.includes('\t')
        ? cleanLine.split('\t').map(s => s.trim()).filter(Boolean)
        : cleanLine.split(',').map(s => s.trim()).filter(Boolean);

      let lrn = '';
      let lastName = '';
      let firstName = '';
      let middleInitial = '';
      let gender = defaultGender;

      const lastToken = (parts[parts.length - 1] || '').toLowerCase();
      if (['male', 'm', 'boy', 'lalaki'].includes(lastToken)) {
        gender = 'Male';
        parts.pop();
      } else if (['female', 'f', 'girl', 'babae'].includes(lastToken)) {
        gender = 'Female';
        parts.pop();
      }

      if (parts[0] && /^\d{10,14}$/.test(parts[0].replace(/\s+/g, ''))) {
        lrn = parts.shift().replace(/\s+/g, '');
      }

      if (parts.length >= 2) {
        lastName = parts[0];
        firstName = parts[1];
        if (parts[2]) {
          middleInitial = parts[2].replace(/\.$/, '').slice(0, 2);
        } else {
          const mMatch = firstName.match(/^(.*)\s+([A-Za-z])\.?$/);
          if (mMatch) {
            firstName = mMatch[1].trim();
            middleInitial = mMatch[2].toUpperCase();
          }
        }
      } else if (parts.length === 1) {
        const words = parts[0].split(/\s+/);
        if (words.length >= 2) {
          lastName = words[words.length - 1];
          firstName = words.slice(0, -1).join(' ');
        } else {
          lastName = parts[0];
          firstName = 'Learner';
        }
      }

      if (lastName) {
        const avatar =
          window.LEARNER_AVATARS[(idx + lastName.length) % window.LEARNER_AVATARS.length];
        parsed.push({
          lrn: lrn || `136458${Math.floor(100000 + Math.random() * 900000)}`,
          lastName,
          firstName: firstName || '—',
          middleInitial,
          gender,
          avatar,
          status: 'Active'
        });
      }
    });

    return parsed;
  },

  previewBulkPaste() {
    const previewBox = document.getElementById('bulkPreviewBox');
    const items = this.parseBulkLines();
    if (!items.length) {
      previewBox.innerHTML = `<span style="color:#64748B;font-weight:600;">Paste names above to preview how they will be added...</span>`;
      return;
    }

    previewBox.innerHTML = `
      <div style="font-weight:800;color:#6C3CE9;margin-bottom:8px;">
        ✅ Ready to import ${items.length} learner${items.length > 1 ? 's' : ''}:
      </div>
      ${items
        .map(
          (it, i) => `
        <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid #E2E8F0;">
          <span><strong>${i + 1}. ${this.escape(it.lastName)}, ${this.escape(it.firstName)} ${it.middleInitial ? this.escape(it.middleInitial) + '.' : ''}</strong> (LRN: ${this.escape(it.lrn)})</span>
          <span class="gender-pill ${it.gender === 'Male' ? 'male' : 'female'}">${it.gender}</span>
        </div>
      `
        )
        .join('')}
    `;
  },

  commitBulkPaste() {
    const sec = this.data.sections.find(s => s.id === this.activeSectionId);
    if (!sec) return;
    const items = this.parseBulkLines();
    if (!items.length) {
      this.toast('⚠️ Please paste at least one learner name first.');
      return;
    }

    items.forEach((it, idx) => {
      sec.learners.push({
        id: 'lrn-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 5),
        ...it
      });
    });

    this.closeModal('modalBulkPaste');
    this.navigate('section-detail', sec.id);
    this.saveData(`🎉 Imported ${items.length} learners into ${sec.name}!`);
  },

  // ==========================================================
  // BACKUP, RESTORE & RESET DATA
  // ==========================================================
  exportBackupFile() {
    const blob = new Blob([JSON.stringify(this.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStr = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `JalNHS-Teachers-Space-Backup-${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast('💾 Backup file downloaded to your computer!');
  },

  importBackupFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const imported = JSON.parse(e.target.result);
        if (!imported || !Array.isArray(imported.sections)) {
          alert('Invalid backup file format.');
          return;
        }
        this.data = imported;
        this.ensureBite2Data();
        this.activeSectionId = this.data.sections[0]?.id || null;
        this.activeClassroomId = this.data.classrooms[0]?.id || null;
        this.saveData('📂 Backup restored successfully!');
        this.render();
      } catch (err) {
        alert('Could not read that backup file.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  },

  resetToSampleData() {
    if (
      !confirm(
        'Reset app to the default sample Section (Grade 7 - Rizal) and sample Classroom (Mathematics 7)? This will replace current data.'
      )
    ) {
      return;
    }
    this.data = window.createDefaultTeacherData();
    this.activeSectionId = this.data.sections[0].id;
    this.activeClassroomId = this.data.classrooms[0].id;
    this.currentView = 'dashboard';
    this.saveData('🔄 Sample data restored!');
    this.render();
  },



  // ==========================================================
  // VIEW 10: ZIPGRADE-STYLE OMR SCANNER & DEPED MPS ENGINE
  // ==========================================================
  persistScannerSelection() {
    try {
      localStorage.setItem(
        'jalnhs_scanner_selection_v1',
        JSON.stringify({
          classroomId: this.scannerClassroomId || null,
          examId: this.scannerExamId || null
        })
      );
    } catch (_) {}
  },

  ensureExamAndScannerData() {
    if (!this.data) return;
    if (!Array.isArray(this.data.exams)) {
      this.data.exams = [];
    }
    const allClss = this.data.classrooms || [];
    const allSecs = this.data.sections || [];

    // Restore last worked-on Classroom & Assessment in Yes-Assess
    try {
      const rawSel = localStorage.getItem('jalnhs_scanner_selection_v1');
      if (rawSel) {
        const sel = JSON.parse(rawSel);
        if (sel && sel.classroomId && allClss.some(c => c.id === sel.classroomId) && !this.scannerClassroomId) {
          this.scannerClassroomId = sel.classroomId;
        }
        if (sel && sel.examId && this.data.exams.some(e => e.id === sel.examId) && !this.scannerExamId) {
          this.scannerExamId = sel.examId;
        }
      }
    } catch (_) {}

    if (!this.scannerClassroomId && allClss.length) {
      this.scannerClassroomId = this.activeClassroomId || allClss[0].id;
    }

    if (this.data.exams.length === 0 && allClss.length && allSecs.length) {
      const cls = allClss[0];
      const sec = allSecs.find(s => s.id === cls.sectionId) || allSecs[0];
      const learners = sec.learners || [];

      const key = {
        1: 'A', 2: 'C', 3: 'B', 4: 'D', 5: 'A',
        6: 'B', 7: 'C', 8: 'A', 9: 'D', 10: 'B',
        11: 'C', 12: 'A', 13: 'D', 14: 'B', 15: 'C',
        16: 'A', 17: 'D', 18: 'B', 19: 'C', 20: 'A'
      };

      const sampleScores = [20, 19, 18, 17, 19, 16, 18, 20, 15, 17, 18, 19, 14, 16, 18];
      const scans = learners.map((l, idx) => {
        const sc = sampleScores[idx % sampleScores.length];
        const studentAnswers = {};
        for (let i = 1; i <= 20; i++) {
          const correct = key[i];
          if (sc < 20 && (i === 4 || i === 12 || i === 17) && (20 - sc >= (i === 4 ? 1 : (i === 12 ? 2 : 3)))) {
            studentAnswers[i] = correct === 'A' ? 'B' : 'A';
          } else {
            studentAnswers[i] = correct;
          }
        }
        return {
          id: 'scan-' + Date.now() + '-' + idx,
          learnerId: l.id,
          learnerName: `${l.lastName}, ${l.firstName}`,
          lrn: l.lrn,
          timestamp: new Date(Date.now() - (idx + 1) * 3600000).toISOString(),
          answers: studentAnswers,
          score: sc,
          hps: 20,
          percentage: Number(((sc / 20) * 100).toFixed(1)),
          reviewStatus: 'Verified'
        };
      });

      this.data.exams.push({
        id: 'exam-sample-' + cls.id,
        title: `1st Quarter Summative Test in ${cls.subjectName}`,
        subject: cls.subjectName || 'Science',
        sectionId: sec.id,
        sectionName: sec.name,
        classroomId: cls.id,
        term: 'term1',
        component: 'st',
        templateId: '20_ITEMS',
        itemCount: 20,
        choicesCount: 4,
        hps: 20,
        answerKey: key,
        scans: scans,
        createdAt: new Date().toISOString()
      });

      this.scannerClassroomId = cls.id;
      this.scannerExamId = 'exam-sample-' + cls.id;
    } else if (this.data.exams.length && !this.scannerExamId) {
      this.scannerExamId = this.data.exams[0].id;
    }
  },

  getCurrentClassroom() {
    const allClss = this.data.classrooms || [];
    if (!allClss.length) return null;
    let cls = allClss.find(c => c.id === this.scannerClassroomId);
    if (!cls && this.activeClassroomId) {
      cls = allClss.find(c => c.id === this.activeClassroomId);
    }
    if (!cls) cls = allClss[0];
    this.scannerClassroomId = cls ? cls.id : null;
    return cls;
  },

  getFilteredExamsForClassroom(classroomId) {
    if (!classroomId || !this.data || !this.data.exams) return [];
    const cls = (this.data.classrooms || []).find(c => c.id === classroomId);
    return this.data.exams.filter(e => {
      if (e.classroomId === classroomId) return true;
      if (cls && e.sectionId === cls.sectionId && (e.subject || '').toLowerCase() === (cls.subjectName || '').toLowerCase()) {
        return true;
      }
      return false;
    });
  },

  getCurrentExam() {
    const cls = this.getCurrentClassroom();
    if (!cls) return null;
    const exams = this.getFilteredExamsForClassroom(cls.id);
    if (!exams.length) return null;
    return exams.find(e => e.id === this.scannerExamId) || exams[0];
  },

  setScannerClassroom(classroomId) {
    this.scannerClassroomId = classroomId;
    this.activeClassroomId = classroomId;
    const exams = this.getFilteredExamsForClassroom(classroomId);
    this.scannerExamId = exams.length ? exams[0].id : null;
    this.scannerLastResult = null;
    this._lastScanSourceCanvas = null;
    this.persistScannerSelection();
    this.render();
  },

  renderScannerView() {
    const allClassrooms = this.data.classrooms || [];
    if (!allClassrooms.length) {
      return `
        <div class="empty-state" style="background:#fff;border-radius:24px;border:2px dashed #CBD5E1;padding:48px 30px;text-align:center;">
          <div class="empty-state-icon" style="font-size:52px;margin-bottom:12px;">📚</div>
          <h2 style="font-size:24px;font-weight:900;color:var(--text-main);">No Classrooms Found</h2>
          <p style="color:var(--text-sub);max-width:540px;margin:8px auto 24px;font-size:14px;">
            Yes-Assess needs a Classroom (Subject + Section) to track learner scores and sync to class records. Please create your first classroom!
          </p>
          <button class="btn btn-teal btn-lg" onclick="app.openClassroomModal()">
            ➕ Create Classroom / Subject
          </button>
        </div>
      `;
    }

    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === cls?.sectionId);
    const classroomExams = this.getFilteredExamsForClassroom(cls.id);
    const exam = this.getCurrentExam();

    // 1. STEP 1: CLASSROOM SELECTION HEADER BAR
    const classroomBarHtml = `
      <section class="scanner-classroom-bar">
        <div style="display:flex;align-items:center;gap:12px;flex:1;min-width:280px;">
          <span style="font-size:28px;">📚</span>
          <div style="flex:1;">
            <div style="font-size:11px;font-weight:900;color:var(--text-sub);letter-spacing:0.8px;text-transform:uppercase;">
              STEP 1: SELECT CLASSROOM (SUBJECT &amp; SECTION FIRST):
            </div>
            <div style="display:flex;align-items:center;gap:10px;margin-top:4px;flex-wrap:wrap;">
              <select
                id="scannerClassroomSelect"
                class="form-control"
                style="font-size:13.5px;font-weight:900;padding:8px 14px;border-radius:12px;border:2px solid #EC4899;background:var(--bg-surface);color:var(--text-main);cursor:pointer;flex:1;min-width:220px;"
                onchange="app.setScannerClassroom(this.value)"
              >
                ${allClassrooms.map(c => {
                  const s = (this.data.sections || []).find(sectionItem => sectionItem.id === c.sectionId);
                  return `<option value="${c.id}" ${c.id === cls.id ? 'selected' : ''}>
                    ${this.escape(c.subjectName)} &bull; ${this.escape(s ? s.name : 'No Section')}
                  </option>`;
                }).join('')}
              </select>

              <span class="hero-pill" style="background:#FCE7F3;color:#BE185D;font-weight:800;font-size:12px;">
                🏫 Section: ${this.escape(sec ? sec.name : 'No Section')}
              </span>
              <span class="hero-pill" style="background:#E0E7FF;color:#3730A3;font-weight:800;font-size:12px;">
                👥 ${sec ? (sec.learners || []).length : 0} Enrolled Learners
              </span>
            </div>
          </div>
        </div>

        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <button class="btn btn-primary" style="background:#EC4899;border-color:#DB2777;font-weight:800;" onclick="app.openNewExamModal('${cls.id}')">
            ➕ New Assessment for ${this.escape(cls.subjectName)}
          </button>
        </div>
      </section>
    `;

    // 2. IF NO EXAMS EXIST FOR THIS CLASSROOM
    if (!exam || !classroomExams.length) {
      return `
        ${classroomBarHtml}
        <div class="empty-state" style="background:var(--bg-surface);border-radius:24px;border:2px dashed #CBD5E1;padding:48px 30px;text-align:center;margin-top:12px;">
          <div class="empty-state-icon" style="font-size:52px;margin-bottom:12px;">📝</div>
          <h2 style="font-size:22px;font-weight:900;color:var(--text-main);">No Assessments for ${this.escape(cls.subjectName)} (${this.escape(sec ? sec.name : 'Section')}) Yet</h2>
          <p style="color:var(--text-sub);max-width:520px;margin:8px auto 24px;font-size:14px;">
            Create your first multiple-choice quiz, summative test, or term exam for <strong>${this.escape(cls.subjectName)}</strong>. All student scores will be automatically linked to <strong>${this.escape(sec ? sec.name : 'this section')}</strong> and ready to push to your class records!
          </p>
          <button class="btn btn-primary btn-lg" style="background:#BE185D;border-color:#9D174D;" onclick="app.openNewExamModal('${cls.id}')">
            ➕ Create Assessment for ${this.escape(cls.subjectName)}
          </button>
        </div>
      `;
    }

    const OMR = window.OMRScanner;
    const analytics = OMR ? OMR.computeExamAnalytics(exam, exam.scans || []) : {
      totalTakers: (exam.scans || []).length,
      hps: exam.itemCount || 20,
      meanScore: 0,
      mpsPercent: 0,
      standardDeviation: 0,
      passingRate: 0,
      mastery: { level: 'Loading...', color: '#666', icon: '⏳' }
    };

    let activeTabHtml = '';
    if (this.scannerSubTab === 'scan') {
      activeTabHtml = this.renderScannerScanTab(exam, analytics);
    } else if (this.scannerSubTab === 'mps') {
      activeTabHtml = this.renderScannerMpsTab(exam, analytics);
    } else if (this.scannerSubTab === 'key') {
      activeTabHtml = this.renderScannerKeyTab(exam);
    } else if (this.scannerSubTab === 'sheets') {
      activeTabHtml = this.renderScannerSheetsTab(exam);
    } else if (this.scannerSubTab === 'roster') {
      activeTabHtml = this.renderScannerRosterTab(exam, analytics);
    } else if (this.scannerSubTab === 'tos' && this.renderScannerTosTab) {
      activeTabHtml = this.renderScannerTosTab(exam);
    } else if (this.scannerSubTab === 'randomizer' && this.renderScannerRandomizerTab) {
      activeTabHtml = this.renderScannerRandomizerTab(exam);
    }

    return `
      <!-- STEP 1: CLASSROOM SELECTION BAR -->
      ${classroomBarHtml}

      <!-- STEP 2: ASSESSMENT HERO BANNER -->
      <section class="scanner-hero">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <span style="font-size:32px;">📷</span>
            <div>
              <h1 style="font-size:22px;font-weight:900;margin:0;color:#fff;">${this.escape(exam.title)}</h1>
              <div style="font-size:12px;opacity:0.92;margin-top:2px;">
                Subject: <strong>${this.escape(cls.subjectName)}</strong> &bull; Section: <strong>${this.escape(sec ? sec.name : exam.sectionName)}</strong> &bull; Yes-Assess OMR &amp; DepEd MPS
              </div>
            </div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px;">
            <span style="background:rgba(255,255,255,0.22);color:#fff;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:800;">
              📝 ${exam.itemCount || 20} Items (${(exam.templateId || '20_ITEMS').replace('_', ' ')})
            </span>
            <span style="background:rgba(255,255,255,0.22);color:#fff;padding:4px 12px;border-radius:20px;font-size:12px;font-weight:800;">
              👥 ${(exam.scans || []).length} / ${sec ? (sec.learners || []).length : 0} Scanned
            </span>
            <span style="background:rgba(255,255,255,0.28);color:#fff;padding:4px 14px;border-radius:20px;font-size:12.5px;font-weight:900;">
              ${analytics.mastery.icon} MPS: ${analytics.mpsPercent}% (${analytics.mastery.level})
            </span>
          </div>
        </div>

        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">
          <!-- ASSESSMENT SELECTOR FOR THIS CLASSROOM -->
          <div style="display:flex;flex-direction:column;gap:3px;">
            <label style="font-size:10.5px;font-weight:800;color:rgba(255,255,255,0.85);letter-spacing:0.5px;">ASSESSMENT (${classroomExams.length}):</label>
            <select
              class="form-control"
              style="background:rgba(255,255,255,0.95);border:none;border-radius:12px;padding:9px 14px;font-weight:800;font-size:12.5px;color:#1E293B;cursor:pointer;max-width:240px;"
              onchange="app.selectScannerExam(this.value)"
            >
              ${classroomExams.map(e => `
                <option value="${e.id}" ${e.id === exam.id ? 'selected' : ''}>${this.escape(e.title)}</option>
              `).join('')}
            </select>
          </div>

          <button
            type="button"
            class="btn btn-outline"
            style="background:rgba(255,255,255,0.18);border:1.5px solid rgba(255,255,255,0.55);color:#fff;font-weight:900;padding:10px 14px;"
            onclick="app.openCopyExamToSectionsModal('${exam.id}')"
            title="Copy this assessment & answer key to other sections (without copying student scores)"
          >
            📋 Copy to Other Sections
          </button>

          <button class="btn btn-emerald" style="background:#10B981;border:none;color:#fff;font-weight:900;padding:10px 16px;box-shadow:0 4px 14px rgba(16,185,129,0.35);" onclick="app.openSyncScoresModal()" title="Push scanned scores directly into the DepEd Gradebook!">
            💾 Sync Scores to Class Record
          </button>

          <button
            type="button"
            class="btn btn-coral"
            style="background:rgba(225,29,72,0.92);border:1.5px solid rgba(255,255,255,0.45);color:#fff;font-weight:900;padding:10px 14px;"
            onclick="app.deleteExam('${exam.id}')"
            title="Delete this assessment/exam and its scanned scores"
          >
            🗑️ Delete Exam
          </button>
        </div>
      </section>

      <!-- SUBNAV TABS -->
      <nav class="scanner-subnav">
        <button class="scanner-tab-btn ${this.scannerSubTab === 'scan' ? 'active' : ''}" onclick="app.setScannerSubTab('scan')">
          <span>📷</span>
          <span>Scanner &amp; Camera</span>
        </button>
        <button class="scanner-tab-btn ${this.scannerSubTab === 'mps' ? 'active' : ''}" onclick="app.setScannerSubTab('mps')">
          <span>📊</span>
          <span>DepEd MPS &amp; Analysis</span>
        </button>
        <button class="scanner-tab-btn ${this.scannerSubTab === 'key' ? 'active' : ''}" onclick="app.setScannerSubTab('key')">
          <span>🔑</span>
          <span>Answer Key (${exam.itemCount})</span>
        </button>
        <button class="scanner-tab-btn ${this.scannerSubTab === 'sheets' ? 'active' : ''}" onclick="app.setScannerSubTab('sheets')">
          <span>🖨️</span>
          <span>Print Answer Sheets</span>
        </button>
        <button class="scanner-tab-btn ${this.scannerSubTab === 'roster' ? 'active' : ''}" onclick="app.setScannerSubTab('roster')">
          <span>📋</span>
          <span>Roster (${(exam.scans || []).length})</span>
        </button>
        <button class="scanner-tab-btn ${this.scannerSubTab === 'tos' ? 'active' : ''}" onclick="app.setScannerSubTab('tos')">
          <span>🧮</span>
          <span>TOS Builder</span>
        </button>
        <button class="scanner-tab-btn ${this.scannerSubTab === 'randomizer' ? 'active' : ''}" onclick="app.setScannerSubTab('randomizer')">
          <span>🔀</span>
          <span>Test Randomizer (Set A/B)</span>
        </button>
      </nav>

      <!-- ACTIVE SUBTAB CONTENT -->
      <div id="scannerActiveTabContent">
        ${activeTabHtml}
      </div>
    `;
  },

  // -------------------------------------------------------------
  // TAB 1: LIVE CAMERA & PHOTO SCANNER (MOBILE-OPTIMIZED)
  // -------------------------------------------------------------
  renderScannerScanTab(exam, analytics) {
    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    const learners = sec ? (sec.learners || []) : [];
    const last = this.scannerLastResult;

    const learnerOptionsHtml = `
      <option value="">🎯 Auto-detect LRN or pick student below...</option>
      ${learners.map(l => `
        <option value="${l.id}" ${this.scannerSelectedLearnerId === l.id ? 'selected' : ''}>
          ${this.escape(l.lastName)}, ${this.escape(l.firstName)} (LRN: ${l.lrn || '—'})
        </option>
      `).join('')}
    `;

    const sensitivity = this.scannerSensitivity || 'standard';
    const autoBatch = !!this.scannerAutoSaveBatch;
    const autoSnapOnLock = this.scannerAutoSnapOnLock !== false; // default ON!
    const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
    this.bindOfflineStatusListeners();

    const tmpl = (window.OMRScanner && window.OMRScanner.TEMPLATES[exam.templateId || '20_ITEMS']) || {
      grid: { cols: [{ leftU: 0.12, rightU: 0.48 }, { leftU: 0.54, rightU: 0.90 }], topV: 0.37, bottomV: 0.89 }
    };
    const colGhostHtml = (tmpl.grid && tmpl.grid.cols ? tmpl.grid.cols : []).map(col => {
      const leftPct = (col.leftU * 100).toFixed(2);
      const widthPct = ((col.rightU - col.leftU) * 100).toFixed(2);
      const topPct = (tmpl.grid.topV * 100).toFixed(2);
      const heightPct = ((tmpl.grid.bottomV - tmpl.grid.topV) * 100).toFixed(2);
      return `<div class="vf-bubble-zone" style="left:${leftPct}%;width:${widthPct}%;top:${topPct}%;height:${heightPct}%;"></div>`;
    }).join('');

    return `
      <div class="scanner-scan-grid">
        <!-- LEFT: CAMERA & SCANNER VIEWPORT -->
        <div class="card scanner-panel-card" style="border-radius:20px;padding:18px;background:var(--bg-surface);border:1.5px solid var(--border-color);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">📸 Camera &amp; Sheet Viewport</h3>
                <span id="scannerOfflineBadge" style="font-size:11px;font-weight:800;padding:2px 9px;border-radius:99px;background:${isOfflineNow ? '#FEF3C7' : '#ECFDF5'};color:${isOfflineNow ? '#92400E' : '#047857'};border:1px solid ${isOfflineNow ? '#FDE68A' : '#A7F3D0'};">
                  ${isOfflineNow ? '✈️ Offline Mode • Local OMR Active' : '🟢 100% Offline-Ready OMR'}
                </span>
              </div>
              <p style="margin:2px 0 0;font-size:12px;color:var(--text-sub);">Keep all 4 black corner squares clearly visible. Works without internet on desktop &amp; mobile.</p>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${this.hasTorch ? `
                <button class="btn btn-outline btn-sm torch-toggle-btn ${this.scannerTorchActive ? 'active' : ''}" onclick="app.toggleScannerTorch()" title="Toggle phone flashlight for dim classrooms">
                  🔦 ${this.scannerTorchActive ? 'Torch ON' : 'Torch'}
                </button>
              ` : ''}
              <button class="btn btn-outline btn-sm" onclick="app.switchScannerCamera()" title="Switch Front/Back Camera">
                🔄 Flip
              </button>
              <button class="btn btn-sm ${this.scannerCameraStream ? 'btn-danger' : 'btn-primary'}" style="${this.scannerCameraStream ? '' : 'background:#EC4899;border-color:#DB2777;'}" onclick="app.toggleScannerCamera()">
                ${this.scannerCameraStream ? '⏹️ Stop' : '📹 Live Cam'}
              </button>
            </div>
          </div>
          <input type="file" id="offlineFallbackCameraInput" accept="image/*" capture="environment" style="display:none;" onchange="app.handleScanFileUpload(event)" />

          <!-- ASSIGN STUDENT & ACCURACY SETTINGS -->
          <div style="margin-bottom:10px;">
            <label style="font-size:11px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:4px;">
              ASSIGN SCAN TO LEARNER IN ${this.escape(sec ? sec.name : 'SECTION')}:
            </label>
            <select id="scannerLearnerSelect" class="form-control" style="width:100%;border-radius:12px;padding:9px 12px;border:1.5px solid var(--border-color);background:var(--bg-surface);color:var(--text-main);font-weight:700;" onchange="app.scannerSelectedLearnerId = this.value">
              ${learnerOptionsHtml}
            </select>
          </div>

          <div class="scanner-tuning-row">
            <label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-main);">
              <span>🎚️ Mark Sensitivity:</span>
              <select class="form-control" style="width:auto;padding:5px 8px;border-radius:8px;font-size:12px;font-weight:800;border:1.5px solid var(--border-color);background:var(--bg-surface);color:var(--text-main);" onchange="app.setScannerSensitivity(this.value)">
                <option value="light" ${sensitivity === 'light' ? 'selected' : ''}>Light Pencil</option>
                <option value="standard" ${sensitivity === 'standard' ? 'selected' : ''}>Standard (Balanced)</option>
                <option value="strict" ${sensitivity === 'strict' ? 'selected' : ''}>Dark Pen (Strict)</option>
              </select>
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-main);cursor:pointer;">
              <input type="checkbox" ${autoSnapOnLock ? 'checked' : ''} onchange="app.scannerAutoSnapOnLock = this.checked" />
              <span>🎯 Auto-Snap on 4/4 Lock</span>
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-main);cursor:pointer;">
              <input type="checkbox" ${autoBatch ? 'checked' : ''} onchange="app.scannerAutoSaveBatch = this.checked" />
              <span>⚡ Auto-Save &amp; Next</span>
            </label>
          </div>

          <!-- VIDEO / 4-CORNER ZIPGRADE-STYLE ALIGNMENT VIEWPORT -->
          <div class="scanner-viewport-box ${this.scannerCameraStream ? 'camera-active' : ''}" id="scannerViewportBox">
            <video id="scannerVideo" class="scanner-video-feed" playsinline autoplay muted style="${this.scannerCameraStream ? 'display:block;' : 'display:none;'}"></video>
            
            ${!this.scannerCameraStream ? `
              <div id="scannerIdlePlaceholder" style="text-align:center;padding:22px 14px;color:#A1A1AA;">
                <div style="font-size:40px;margin-bottom:6px;">📷</div>
                <div style="font-weight:800;font-size:15px;color:#F4F4F5;margin-bottom:4px;">Ready to Scan</div>
                <div style="font-size:12px;max-width:320px;margin:0 auto 14px;">Tap <strong>Live Camera</strong> for the 4-corner green lock alignment guide, or use <strong>Phone Camera Snap</strong>.</div>
                <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
                  <button class="btn btn-primary" style="background:#EC4899;border-color:#DB2777;font-weight:800;" onclick="app.startScannerCamera()">
                    📹 Live 4-Corner Camera
                  </button>
                  <label class="btn btn-outline" style="background:#27272A;border-color:#3F3F46;color:#F4F4F5;cursor:pointer;font-weight:800;" title="Opens phone camera app with native autofocus">
                    📱 Phone Camera Snap
                    <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="app.handleScanFileUpload(event)" />
                  </label>
                </div>
              </div>
            ` : ''}

            <!-- EXACT 800:1100 4-CORNER TARGET GUIDE OVERLAY -->
            <div class="scanner-guide-stage" id="scannerGuideStage" style="${this.scannerCameraStream ? 'display:flex;' : 'display:none;'}">
              <div class="scanner-corner-status-pill" id="scannerCornerStatusPill">
                🎯 Fit the 4 black squares inside the 4 corner boxes (0/4)
              </div>
              <div class="scanner-sheet-frame" id="scannerSheetFrame">
                <!-- Faint bubble column guides matching this template so you can see circles align! -->
                ${colGhostHtml}
                <!-- 4 EXACT FIDUCIAL TARGET BOXES (CENTERED ON PRINTED 42.5/800 & 42.5/1100 MARKS) -->
                <div class="vf-target-box tl" id="vfBox-tl"><span class="vf-cross"></span><span class="vf-tag">TL</span></div>
                <div class="vf-target-box tr" id="vfBox-tr"><span class="vf-cross"></span><span class="vf-tag">TR</span></div>
                <div class="vf-target-box bl" id="vfBox-bl"><span class="vf-cross"></span><span class="vf-tag">BL</span></div>
                <div class="vf-target-box br" id="vfBox-br"><span class="vf-cross"></span><span class="vf-tag">BR</span></div>
              </div>
            </div>
          </div>

          <!-- MOBILE THUMB ACTION BAR -->
          <div class="scanner-mobile-action-bar">
            <button class="btn btn-primary" id="btnSnapScan" style="flex:2;background:#EC4899;border-color:#DB2777;padding:12px;font-size:14px;font-weight:900;" onclick="app.captureAndScanFrame()" ${!this.scannerCameraStream ? 'disabled' : ''}>
              📸 Snap &amp; Grade
            </button>

            <label class="btn btn-outline" style="cursor:pointer;padding:11px 12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;gap:6px;" title="Use phone's native camera app with autofocus">
              <span>📱 Phone Cam</span>
              <input type="file" accept="image/*" capture="environment" style="display:none;" onchange="app.handleScanFileUpload(event)" />
            </label>

            <label class="btn btn-outline" style="cursor:pointer;padding:11px 12px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;gap:6px;" title="Upload photo from phone gallery or computer">
              <span>📂 Upload</span>
              <input type="file" accept="image/*" style="display:none;" onchange="app.handleScanFileUpload(event)" />
            </label>

            <button class="btn btn-teal" style="background:#0284C7;color:#fff;padding:11px 12px;font-weight:800;" onclick="app.testSyntheticScanDemo()" title="Test OMR grading in 1 click without needing paper!">
              🧪 Demo
            </button>
          </div>
        </div>

        <!-- RIGHT: LIVE SCAN RESULT & VERIFICATION PANEL -->
        <div class="card scanner-panel-card" style="border-radius:20px;padding:18px;background:var(--bg-surface);border:1.5px solid var(--border-color);display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;gap:8px;flex-wrap:wrap;">
              <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">✨ Instant Grading Output</h3>
              ${last ? `
                <span class="mastery-badge ${last.mastery.badgeClass}">
                  ${last.mastery.icon} ${last.mastery.level}
                </span>
              ` : ''}
            </div>

            ${last ? `
              <!-- SCANNED SCORE BANNER -->
              <div style="background:var(--bg-hover);border-radius:16px;padding:14px;margin-bottom:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;border:1.5px solid var(--border-color);flex-wrap:wrap;">
                <div style="min-width:0;">
                  <div style="font-size:11px;font-weight:800;color:var(--text-sub);">STUDENT GRADED</div>
                  <div style="font-size:16.5px;font-weight:900;color:var(--text-main);margin-top:2px;word-break:break-word;" id="lastScanLearnerName">
                    ${this.escape(last.learnerName || 'Learner')}
                  </div>
                  <div style="font-size:11.5px;color:var(--text-sub);margin-top:2px;">
                    LRN: ${last.lrn || '—'} &bull; ${new Date(last.timestamp).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}
                  </div>
                </div>

                <div style="text-align:right;flex-shrink:0;">
                  <div style="font-size:32px;font-weight:900;color:#EC4899;line-height:1;">
                    ${last.score} <span style="font-size:15px;color:var(--text-sub);">/ ${last.hps}</span>
                  </div>
                  <div style="font-size:13px;font-weight:900;color:${last.mastery.color};margin-top:3px;">
                    ${last.percentage}%
                  </div>
                </div>
              </div>

              <!-- ALIGNMENT QUALITY BAR -->
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:10px;margin-bottom:12px;font-size:12px;font-weight:800;background:${last.fiducialsDetected ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.14)'};color:${last.fiducialsDetected ? '#047857' : '#B45309'};border:1px solid ${last.fiducialsDetected ? 'rgba(16,185,129,0.35)' : 'rgba(245,158,11,0.4)'};">
                <span>${last.fiducialsDetected ? `✅ Alignment: ${this.escape(last.alignmentQuality || '4/4 Corners Locked')}` : '⚠️ Corners auto-estimated — tap Fine-Tune if bubbles look shifted'}</span>
                ${this._lastScanSourceCanvas ? `
                  <button type="button" class="btn btn-outline btn-sm" style="padding:3px 9px;font-size:11px;" onclick="app.openCornerCalibrateModal()">
                    🎯 Fine-Tune 4 Corners
                  </button>
                ` : ''}
              </div>

              <!-- ANNOTATED SHEET PREVIEW -->
              <div style="border-radius:14px;overflow:hidden;border:1.5px solid var(--border-color);margin-bottom:12px;max-height:260px;background:#18181B;display:flex;align-items:center;justify-content:center;">
                ${this.isSafeImageDataUrl(last.annotatedDataUrl) ? `
                  <img src="${last.annotatedDataUrl}" alt="Scanned Bubble Overlay" style="width:100%;height:auto;max-height:260px;object-fit:contain;cursor:pointer;" onclick="app.openScanReviewModal('${last.id}')" title="Tap to inspect &amp; edit individual answers" />
                ` : `
                  <div style="padding:26px 14px;color:#94A3B8;font-size:12px;text-align:center;cursor:pointer;" onclick="app.openScanReviewModal('${last.id}')">
                    📄 Answer sheet preview not stored on this device — tap to inspect answers
                  </div>
                `}
              </div>

              <!-- ITEMS SUMMARY PILLS -->
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">
                <span style="background:#ECFDF5;color:#059669;padding:4px 10px;border-radius:12px;font-size:11.5px;font-weight:800;border:1px solid #A7F3D0;">
                  ✅ ${last.score} Correct
                </span>
                <span style="background:#FEF2F2;color:#DC2626;padding:4px 10px;border-radius:12px;font-size:11.5px;font-weight:800;border:1px solid #FECACA;">
                  ❌ ${last.hps - last.score} Incorrect
                </span>
                ${last.ambiguousCount ? `
                  <span style="background:#FEF3C7;color:#B45309;padding:4px 10px;border-radius:12px;font-size:11.5px;font-weight:800;border:1px solid #FDE68A;">
                    ⚠️ ${last.ambiguousCount} Review
                  </span>
                ` : ''}
                <span style="background:#F1F5F9;color:#475569;padding:4px 10px;border-radius:12px;font-size:11.5px;font-weight:800;">
                  📝 ${last.hps} Items
                </span>
              </div>
            ` : `
              <div style="text-align:center;padding:44px 16px;color:var(--text-muted);">
                <div style="font-size:40px;margin-bottom:8px;">📄</div>
                <div style="font-weight:800;font-size:14px;color:var(--text-main);margin-bottom:4px;">No Scan Yet</div>
                <div style="font-size:12px;">Snap a photo or tap "Demo" to see the live score &amp; green/red bubble verification overlay here!</div>
              </div>
            `}
          </div>

          ${last ? `
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-emerald" style="flex:1;min-width:150px;background:#10B981;border:none;color:#fff;font-weight:800;padding:12px;" onclick="app.saveActiveScan()">
                💾 Confirm &amp; Save Score
              </button>
              <button class="btn btn-outline" style="padding:12px 14px;font-weight:800;" onclick="app.openScanReviewModal('${last.id}')" title="Inspect individual bubbles and correct any ambiguous marks">
                🔍 Review Bubbles
              </button>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------
  // CAMERA CONTROLLERS WITH MOBILE TORCH & FOCUS SUPPORT
  // -------------------------------------------------------------
  initScannerView() {
    const video = document.getElementById('scannerVideo');
    this.scannerVideoEl = video;
    if (video && this.scannerCameraStream) {
      video.playsInline = true;
      video.muted = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      if (video.srcObject !== this.scannerCameraStream) {
        video.srcObject = this.scannerCameraStream;
      }
      try {
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (_) {}
      if (!this._liveCornerTimer) {
        this.startLiveCornerTracker();
      }
    }
  },

  setScannerSubTab(tab) {
    if (this.scannerCameraStream && tab !== 'scan') {
      this.stopScannerCamera();
    }
    this.scannerSubTab = tab;
    this.render();
  },

  selectScannerExam(examId) {
    this.scannerExamId = examId;
    this.scannerLastResult = null;
    this._lastScanSourceCanvas = null;
    this.persistScannerSelection();
    this.render();
  },

  setScannerSensitivity(mode) {
    this.scannerSensitivity = mode || 'standard';
    if (this._lastScanSourceCanvas) {
      this.processScannedCanvas(this._lastScanSourceCanvas, false, {
        normalizedCorners: this._lastManualNormalizedCorners || null,
        guideCorners: this._lastGuideCorners || null
      });
    }
  },

  bindOfflineStatusListeners() {
    if (typeof window === 'undefined' || this._offlineListenersBound) return;
    this._offlineListenersBound = true;
    const refreshBadge = () => {
      const badge = document.getElementById('scannerOfflineBadge');
      if (!badge) return;
      const off = navigator.onLine === false;
      badge.textContent = off ? '✈️ Offline Mode • Local OMR Active' : '🟢 100% Offline-Ready OMR';
      badge.style.background = off ? '#FEF3C7' : '#ECFDF5';
      badge.style.color = off ? '#92400E' : '#047857';
      badge.style.borderColor = off ? '#FDE68A' : '#A7F3D0';
    };
    window.addEventListener('online', () => {
      refreshBadge();
      if (this.hasLocalServerApi) this.syncToServer();
    });
    window.addEventListener('offline', () => {
      refreshBadge();
      this.toast('✈️ You are offline — Yes-Assess scanning & grading continue 100% locally!');
    });
  },

  async startScannerCamera() {
    // Graceful fallback when live getUserMedia is unavailable (e.g., non-HTTPS local Wi-Fi IP on phones)
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      const fallbackInput = document.getElementById('offlineFallbackCameraInput');
      this.toast('📱 Opening native Camera Snap (works 100% offline even without HTTPS)!');
      if (fallbackInput) {
        fallbackInput.click();
      } else {
        alert('Live browser camera preview requires HTTPS or localhost. Use "📱 Phone Cam" or "📂 Upload" to scan answer sheets 100% offline!');
      }
      return;
    }

    // 3-tier fallback constraints so every desktop webcam & budget Android/iOS camera opens reliably offline
    const attempts = [
      {
        video: {
          facingMode: { ideal: this.scannerCameraFacing || 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      },
      {
        video: {
          facingMode: { ideal: this.scannerCameraFacing || 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      },
      { video: true, audio: false }
    ];

    let stream = null;
    let lastErr = null;
    for (let i = 0; i < attempts.length; i++) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(attempts[i]);
        if (stream) break;
      } catch (e) {
        lastErr = e;
      }
    }

    if (!stream) {
      const fallbackInput = document.getElementById('offlineFallbackCameraInput');
      this.toast('⚠️ Live camera unavailable (' + ((lastErr && lastErr.name) || 'permission') + '). You can still scan offline via Phone Cam or Upload!');
      if (fallbackInput && /android|iphone|ipad/i.test(navigator.userAgent || '')) {
        fallbackInput.click();
      }
      return;
    }

    try {
      this.scannerCameraStream = stream;
      const track = stream.getVideoTracks()[0];
      if (track) {
        this.scannerTorchTrack = track;
        const caps = track.getCapabilities ? track.getCapabilities() : {};
        this.hasTorch = !!caps.torch;
      }

      this.render();

      setTimeout(async () => {
        const video = document.getElementById('scannerVideo');
        if (video) {
          video.playsInline = true;
          video.muted = true;
          video.setAttribute('playsinline', '');
          video.setAttribute('muted', '');
          video.srcObject = stream;
          try { await video.play(); } catch (_) {}
          this.startLiveCornerTracker();
        }
      }, 80);

      this.toast('📹 Align all 4 black squares inside the 4 corner boxes — they turn GREEN when locked!');
    } catch (err) {
      this.toast('Camera setup issue: ' + (err.message || 'Use Phone Cam or Upload Photo to scan offline.'));
    }
  },

  stopLiveCornerTracker() {
    if (this._liveCornerTimer) {
      clearInterval(this._liveCornerTimer);
      this._liveCornerTimer = null;
    }
    this._liveSteadyLockTicks = 0;
  },

  /**
   * Computes the EXACT crop rectangle in raw <video> pixel space matching #scannerSheetFrame
   * (compensating 100% accurately for CSS object-fit: cover cropping!) plus the exact expected
   * normalized coordinates of the 4 printed corner squares inside that crop.
   */
  getLiveViewfinderCropMetrics(video) {
    const vw = video.videoWidth;
    const vh = video.videoHeight;
    const frameEl = document.getElementById('scannerSheetFrame');
    if (!vw || !vh || !frameEl || !video.getBoundingClientRect) {
      return {
        sx: 0, sy: 0, sw: vw, sh: vh,
        guideCorners: {
          tl: { x: 42.5 / 800, y: 42.5 / 1100 },
          tr: { x: 757.5 / 800, y: 42.5 / 1100 },
          bl: { x: 42.5 / 800, y: 1057.5 / 1100 },
          br: { x: 757.5 / 800, y: 1057.5 / 1100 }
        }
      };
    }

    const vRect = video.getBoundingClientRect();
    const fRect = frameEl.getBoundingClientRect();
    if (!vRect.width || !vRect.height || !fRect.width || !fRect.height) {
      return {
        sx: 0, sy: 0, sw: vw, sh: vh,
        guideCorners: {
          tl: { x: 42.5 / 800, y: 42.5 / 1100 },
          tr: { x: 757.5 / 800, y: 42.5 / 1100 },
          bl: { x: 42.5 / 800, y: 1057.5 / 1100 },
          br: { x: 757.5 / 800, y: 1057.5 / 1100 }
        }
      };
    }

    // Exact object-fit: cover inverse transform (CSS px -> raw video px)
    const coverScale = Math.max(vRect.width / vw, vRect.height / vh);
    const renderedW = vw * coverScale;
    const renderedH = vh * coverScale;
    const offsetX = (vRect.width - renderedW) / 2;
    const offsetY = (vRect.height - renderedH) / 2;

    const cssToVid = (cssX, cssY) => ({
      x: (cssX - vRect.left - offsetX) / coverScale,
      y: (cssY - vRect.top - offsetY) / coverScale
    });

    const fTL = cssToVid(fRect.left, fRect.top);
    const fBR = cssToVid(fRect.right, fRect.bottom);
    const fW = Math.max(40, fBR.x - fTL.x);
    const fH = Math.max(40, fBR.y - fTL.y);

    // Add 8% safety margin around the sheet frame so slightly overhanging corners are never cut off
    const padX = fW * 0.08;
    const padY = fH * 0.08;
    const sx = Math.max(0, Math.floor(fTL.x - padX));
    const sy = Math.max(0, Math.floor(fTL.y - padY));
    const ex = Math.min(vw, Math.ceil(fBR.x + padX));
    const ey = Math.min(vh, Math.ceil(fBR.y + padY));
    const sw = Math.max(40, ex - sx);
    const sh = Math.max(40, ey - sy);

    // Map exact printed fiducial centers inside the sheet frame into normalized [0..1] crop space
    const u0 = 42.5 / 800;
    const u1 = 757.5 / 800;
    const v0 = 42.5 / 1100;
    const v1 = 1057.5 / 1100;
    const toCropNorm = (u, v) => ({
      x: Math.max(0.02, Math.min(0.98, ((fTL.x + u * fW) - sx) / sw)),
      y: Math.max(0.02, Math.min(0.98, ((fTL.y + v * fH) - sy) / sh))
    });

    return {
      sx, sy, sw, sh,
      guideCorners: {
        tl: toCropNorm(u0, v0),
        tr: toCropNorm(u1, v0),
        bl: toCropNorm(u0, v1),
        br: toCropNorm(u1, v1)
      }
    };
  },

  startLiveCornerTracker() {
    this.stopLiveCornerTracker();
    this._liveSteadyLockTicks = 0;
    this._liveAutoSnapCooldownUntil = Date.now() + 900;

    const probeCanvas = document.createElement('canvas');
    const probeCtx = probeCanvas.getContext('2d', { willReadFrequently: true });

    this._liveCornerTimer = setInterval(() => {
      if (!this.scannerCameraStream || this.currentView !== 'scanner' || this.scannerSubTab !== 'scan') {
        this.stopLiveCornerTracker();
        return;
      }
      const video = document.getElementById('scannerVideo');
      const OMR = window.OMRScanner;
      if (!video || !OMR || !OMR.detectCornersNearGuides || video.readyState < 2 || !video.videoWidth) {
        return;
      }

      const metrics = this.getLiveViewfinderCropMetrics(video);
      const pW = 320;
      const pH = Math.max(240, Math.round((metrics.sh / Math.max(1, metrics.sw)) * pW));
      if (probeCanvas.width !== pW || probeCanvas.height !== pH) {
        probeCanvas.width = pW;
        probeCanvas.height = pH;
      }

      probeCtx.drawImage(video, metrics.sx, metrics.sy, metrics.sw, metrics.sh, 0, 0, pW, pH);
      const data = probeCtx.getImageData(0, 0, pW, pH).data;
      const gray = new Uint8Array(pW * pH);
      for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        gray[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8;
      }

      const check = OMR.detectCornersNearGuides(gray, pW, pH, metrics.guideCorners);

      ['tl', 'tr', 'bl', 'br'].forEach(k => {
        const box = document.getElementById(`vfBox-${k}`);
        if (box) box.classList.toggle('locked', !!(check.lockedFlags && check.lockedFlags[k]));
      });

      const pill = document.getElementById('scannerCornerStatusPill');
      if (pill) {
        if (check.lockedCount === 4) {
          pill.textContent = '✅ 4/4 CORNERS LOCKED — Hold steady!';
          pill.classList.add('all-locked');
        } else {
          pill.textContent = `🎯 Fit the 4 black squares inside the 4 boxes (${check.lockedCount}/4 locked)`;
          pill.classList.remove('all-locked');
        }
      }

      const autoSnapEnabled = this.scannerAutoSnapOnLock !== false;
      if (check.lockedCount === 4) {
        this._liveSteadyLockTicks = (this._liveSteadyLockTicks || 0) + 1;
        if (autoSnapEnabled && this._liveSteadyLockTicks >= 2 && Date.now() > (this._liveAutoSnapCooldownUntil || 0)) {
          this._liveSteadyLockTicks = 0;
          this._liveAutoSnapCooldownUntil = Date.now() + 2600; // Prevent double-scanning the same paper immediately
          this.captureAndScanFrame();
        }
      } else {
        this._liveSteadyLockTicks = 0;
      }
    }, 180);
  },

  stopScannerCamera() {
    this.stopLiveCornerTracker();
    if (this.scannerCameraStream) {
      try {
        this.scannerCameraStream.getTracks().forEach(t => t.stop());
      } catch (_) {}
      this.scannerCameraStream = null;
      this.scannerTorchTrack = null;
      this.scannerTorchActive = false;
    }
    this.render();
  },

  toggleScannerCamera() {
    if (this.scannerCameraStream) {
      this.stopScannerCamera();
    } else {
      this.startScannerCamera();
    }
  },

  async switchScannerCamera() {
    this.scannerCameraFacing = this.scannerCameraFacing === 'environment' ? 'user' : 'environment';
    if (this.scannerCameraStream) {
      this.stopScannerCamera();
      await this.startScannerCamera();
    }
  },

  async toggleScannerTorch() {
    if (!this.scannerTorchTrack) return;
    try {
      this.scannerTorchActive = !this.scannerTorchActive;
      await this.scannerTorchTrack.applyConstraints({
        advanced: [{ torch: this.scannerTorchActive }]
      });
      const btn = document.querySelector('.torch-toggle-btn');
      if (btn) btn.classList.toggle('active', this.scannerTorchActive);
    } catch (e) {
      this.toast('Flashlight not supported on this camera track.');
    }
  },

  async captureAndScanFrame() {
    const video = document.getElementById('scannerVideo');
    if (!video || !video.videoWidth || !video.videoHeight || video.readyState < 2) {
      this.toast('⏳ Camera is still focusing — wait 1 second and tap Snap again.');
      return;
    }

    const exam = this.getCurrentExam();
    if (!exam) return;

    // Crop raw high-resolution camera frame to the EXACT visible 4-corner guide region
    const metrics = this.getLiveViewfinderCropMetrics(video);
    const canvas = document.createElement('canvas');
    canvas.width = metrics.sw;
    canvas.height = metrics.sh;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, metrics.sx, metrics.sy, metrics.sw, metrics.sh, 0, 0, canvas.width, canvas.height);

    await this.processScannedCanvas(canvas, !!this.scannerAutoSaveBatch, {
      guideCorners: metrics.guideCorners
    });
  },

  async handleScanFileUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const processImage = async (imgSource, natW, natH) => {
      const maxDim = 1600;
      const sc = Math.min(1, maxDim / Math.max(natW || 800, natH || 1100));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(400, Math.round((natW || 800) * sc));
      canvas.height = Math.max(400, Math.round((natH || 1100) * sc));
      const ctx = canvas.getContext('2d');
      ctx.drawImage(imgSource, 0, 0, canvas.width, canvas.height);
      await this.processScannedCanvas(canvas, !!this.scannerAutoSaveBatch);
    };

    try {
      if (typeof createImageBitmap === 'function') {
        const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
        await processImage(bmp, bmp.width, bmp.height);
        if (bmp.close) bmp.close();
        e.target.value = '';
        return;
      }
    } catch (_) {}

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const img = new Image();
      img.onload = async () => {
        await processImage(img, img.naturalWidth || 800, img.naturalHeight || 1100);
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  },

  async testSyntheticScanDemo() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    const learner = sec && sec.learners && sec.learners[0];

    const OMR = window.OMRScanner;
    if (!OMR) return;

    this.toast('🧪 Generating simulated test sheet with graphite marks...');
    const demoCanvas = await OMR.generateSyntheticSheetImage(exam, learner);
    await this.processScannedCanvas(demoCanvas, false);
  },

  async processScannedCanvas(canvas, autoSave = false, extraOpts = {}) {
    const exam = this.getCurrentExam();
    const OMR = window.OMRScanner;
    if (!exam || !OMR) return;

    this._lastScanSourceCanvas = canvas;
    this._lastManualNormalizedCorners = extraOpts.normalizedCorners || null;
    this._lastGuideCorners = extraOpts.guideCorners || null;

    const scanResult = await OMR.scanSheet(canvas, exam, {
      sensitivity: this.scannerSensitivity || 'standard',
      normalizedCorners: extraOpts.normalizedCorners || null,
      guideCorners: extraOpts.guideCorners || null
    });
    this.playScannerChime('success');

    // Haptic feedback on phone
    if (navigator.vibrate) {
      try { navigator.vibrate([40, 60, 40]); } catch (_) {}
    }

    // Resolve learner from section
    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    const learners = sec ? (sec.learners || []) : [];
    let selectedLearner = learners.find(l => l.id === this.scannerSelectedLearnerId);

    if (!selectedLearner) {
      const existingScannedIds = (exam.scans || []).map(s => s.learnerId);
      selectedLearner = learners.find(l => !existingScannedIds.includes(l.id)) || learners[0];
    }

    scanResult.id = 'scan-' + Date.now();
    scanResult.learnerId = selectedLearner ? selectedLearner.id : 'lrn-guest';
    scanResult.learnerName = selectedLearner ? `${selectedLearner.lastName}, ${selectedLearner.firstName}` : 'Guest Learner';
    scanResult.lrn = selectedLearner ? selectedLearner.lrn : '';

    this.scannerLastResult = scanResult;

    if (autoSave) {
      this.saveActiveScan();
    } else {
      this.render();
      this.toast(`🎉 Scored: ${scanResult.score} / ${scanResult.hps} (${scanResult.percentage}%) for ${scanResult.learnerName}!`);
    }
  },

  openCornerCalibrateModal() {
    const srcCanvas = this._lastScanSourceCanvas;
    const last = this.scannerLastResult;
    if (!srcCanvas || !last) {
      this.toast('Scan a sheet photo first to fine-tune corners.');
      return;
    }

    const nc = JSON.parse(JSON.stringify(
      last.normalizedCorners || {
        tl: { x: 0.053, y: 0.039 },
        tr: { x: 0.947, y: 0.039 },
        bl: { x: 0.053, y: 0.961 },
        br: { x: 0.947, y: 0.961 }
      }
    ));
    this._calDraftCorners = nc;
    this._calActiveKey = 'tl';

    const modalBody = document.getElementById('scanReviewBody');
    if (!modalBody) return;

    const previewDataUrl = srcCanvas.toDataURL('image/jpeg', 0.85);
    modalBody.innerHTML = `
      <div style="margin-bottom:10px;">
        <div style="font-weight:900;font-size:16px;color:var(--text-main);">🎯 Fine-Tune 4 Corner Fiducial Squares</div>
        <div style="font-size:12.5px;color:var(--text-sub);margin-top:2px;">Select a corner button below, then tap the exact center of that black corner square on the sheet photo.</div>
      </div>

      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
        <button type="button" id="calCornerBtn-tl" class="btn btn-primary btn-sm" onclick="app.selectCalibrationCorner('tl')">1. Top-Left (TL)</button>
        <button type="button" id="calCornerBtn-tr" class="btn btn-outline btn-sm" onclick="app.selectCalibrationCorner('tr')">2. Top-Right (TR)</button>
        <button type="button" id="calCornerBtn-bl" class="btn btn-outline btn-sm" onclick="app.selectCalibrationCorner('bl')">3. Bottom-Left (BL)</button>
        <button type="button" id="calCornerBtn-br" class="btn btn-outline btn-sm" onclick="app.selectCalibrationCorner('br')">4. Bottom-Right (BR)</button>
      </div>

      <div id="cornerCalStage" class="corner-cal-stage" onclick="app.handleCornerCalClick(event)">
        <img src="${previewDataUrl}" alt="Calibrate Corners" style="display:block;width:100%;height:auto;pointer-events:none;user-select:none;" />
        <div id="calPin-tl" class="cal-corner-pin" style="left:${(nc.tl.x * 100).toFixed(2)}%;top:${(nc.tl.y * 100).toFixed(2)}%;">TL</div>
        <div id="calPin-tr" class="cal-corner-pin" style="left:${(nc.tr.x * 100).toFixed(2)}%;top:${(nc.tr.y * 100).toFixed(2)}%;">TR</div>
        <div id="calPin-bl" class="cal-corner-pin" style="left:${(nc.bl.x * 100).toFixed(2)}%;top:${(nc.bl.y * 100).toFixed(2)}%;">BL</div>
        <div id="calPin-br" class="cal-corner-pin" style="left:${(nc.br.x * 100).toFixed(2)}%;top:${(nc.br.y * 100).toFixed(2)}%;">BR</div>
      </div>

      <div style="margin-top:14px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" onclick="app.closeModal('modalScanReview')">Cancel</button>
        <button type="button" class="btn btn-emerald" onclick="app.applyCornerCalibrationAndRescan()">✅ Re-Scan with Adjusted Corners</button>
      </div>
    `;
    this.openModal('modalScanReview');
  },

  selectCalibrationCorner(key) {
    this._calActiveKey = key;
    ['tl', 'tr', 'bl', 'br'].forEach(k => {
      const btn = document.getElementById(`calCornerBtn-${k}`);
      if (btn) {
        btn.className = k === key ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
      }
    });
  },

  handleCornerCalClick(e) {
    const stage = document.getElementById('cornerCalStage');
    if (!stage || !this._calDraftCorners) return;
    const rect = stage.getBoundingClientRect();
    const nx = Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height));
    const k = this._calActiveKey || 'tl';
    this._calDraftCorners[k] = { x: nx, y: ny };
    const pin = document.getElementById(`calPin-${k}`);
    if (pin) {
      pin.style.left = (nx * 100).toFixed(2) + '%';
      pin.style.top = (ny * 100).toFixed(2) + '%';
    }
    // Auto-advance to next corner for 4-tap ease!
    const order = ['tl', 'tr', 'bl', 'br'];
    const nextIdx = (order.indexOf(k) + 1) % order.length;
    this.selectCalibrationCorner(order[nextIdx]);
  },

  async applyCornerCalibrationAndRescan() {
    const corners = this._calDraftCorners;
    const src = this._lastScanSourceCanvas;
    this.closeModal('modalScanReview');
    if (src && corners) {
      await this.processScannedCanvas(src, false, { normalizedCorners: corners });
    }
  },

  saveActiveScan() {
    const last = this.scannerLastResult;
    const exam = this.getCurrentExam();
    if (!last || !exam) return;

    if (!Array.isArray(exam.scans)) exam.scans = [];

    const existingIdx = exam.scans.findIndex(s => s.learnerId === last.learnerId);
    if (existingIdx >= 0) {
      exam.scans[existingIdx] = last;
    } else {
      exam.scans.push(last);
    }

    this.saveData(`✅ Saved score of ${last.score}/${last.hps} for ${last.learnerName}!`);
    if (typeof this.archiveScannedPaperToDrive === 'function' && last.annotatedDataUrl) {
      this.archiveScannedPaperToDrive(exam, last);
    }

    // Auto-advance selected learner to next unscanned student
    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    if (sec && sec.learners) {
      const scannedIds = exam.scans.map(s => s.learnerId);
      const nextLearner = sec.learners.find(l => !scannedIds.includes(l.id));
      this.scannerSelectedLearnerId = nextLearner ? nextLearner.id : null;
    }

    this.render();
  },

  // -------------------------------------------------------------
  // SCORE SYNCING MODAL & ENGINE
  // -------------------------------------------------------------
  openSyncScoresModal() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const scans = exam.scans || [];
    if (!scans.length) {
      alert('There are no scanned student scores to sync yet. Please scan student sheets first!');
      return;
    }

    const cls = this.getCurrentClassroom();
    if (!cls) {
      alert('No classroom found. Please select a valid classroom.');
      return;
    }

    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const modalBody = document.getElementById('syncScoresModalBody');
    if (!modalBody) return;

    const termKey = exam.term || 'term1';
    const termNum = termKey === 'term1' ? 1 : termKey === 'term2' ? 2 : 3;
    const compKey = exam.component || 'st';
    const termRec = this.getTermRecord(cls, termNum);
    const existingItems = (termRec[compKey] && termRec[compKey].items) || [];

    const compLabels = {
      st: 'Summative Test (ST)',
      ww: 'Written Works (WW)',
      pt: 'Performance Task (PT)',
      te: 'Term Exam / Quarterly Exam (TE)'
    };

    modalBody.innerHTML = `
      <div style="background:var(--bg-hover);border-radius:16px;padding:16px;margin-bottom:18px;border:1.5px solid var(--border-color);">
        <div style="font-size:11.5px;font-weight:900;color:var(--text-sub);letter-spacing:0.5px;">TARGET CLASSROOM &amp; SECTION:</div>
        <div style="font-size:18px;font-weight:900;color:var(--text-main);margin-top:2px;">
          📚 ${this.escape(cls.subjectName)} &bull; ${this.escape(sec ? sec.name : 'Section')}
        </div>
        <div style="font-size:12px;color:var(--text-sub);margin-top:4px;">
          Assessment: <strong>${this.escape(exam.title)}</strong> &bull; Total Scanned Scores to Push: <strong style="color:#059669;">${scans.length} Learners</strong>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:16px;">
        <div class="form-group">
          <label style="font-size:12px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">DESTINATION GRADING TERM:</label>
          <select id="syncTargetTermSelect" class="form-control" style="width:100%;border-radius:12px;padding:10px 12px;font-weight:800;">
            <option value="term1" ${termKey === 'term1' ? 'selected' : ''}>Term 1 / Quarter 1</option>
            <option value="term2" ${termKey === 'term2' ? 'selected' : ''}>Term 2 / Quarter 2</option>
            <option value="term3" ${termKey === 'term3' ? 'selected' : ''}>Term 3 / Quarter 3</option>
          </select>
        </div>

        <div class="form-group">
          <label style="font-size:12px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">ASSESSMENT COMPONENT:</label>
          <select id="syncTargetCompSelect" class="form-control" style="width:100%;border-radius:12px;padding:10px 12px;font-weight:800;">
            <option value="st" ${compKey === 'st' ? 'selected' : ''}>Summative Test (ST)</option>
            <option value="ww" ${compKey === 'ww' ? 'selected' : ''}>Written Works (WW)</option>
            <option value="pt" ${compKey === 'pt' ? 'selected' : ''}>Performance Task (PT)</option>
            <option value="te" ${compKey === 'te' ? 'selected' : ''}>Term Exam (TE)</option>
          </select>
        </div>
      </div>

      <div class="form-group" style="margin-bottom:16px;">
        <label style="font-size:12px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">COLUMN TITLE IN CLASS RECORD:</label>
        <input type="text" id="syncTargetTitleInput" class="form-control" value="${this.escape(exam.title)}" style="width:100%;border-radius:12px;padding:10px 12px;font-weight:800;" />
      </div>

      <div style="margin-bottom:18px;">
        <label style="font-size:12px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">TARGET COLUMN DESTINATION:</label>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text-main);cursor:pointer;">
            <input type="radio" name="syncColumnMode" value="new" checked />
            <span>➕ Create a New Assessment Column (${exam.hps || exam.itemCount} HPS)</span>
          </label>
          ${existingItems.length ? `
            <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text-main);cursor:pointer;">
              <input type="radio" name="syncColumnMode" value="overwrite" />
              <span>🔄 Overwrite an Existing Column:</span>
              <select id="syncExistingItemSelect" class="form-control" style="padding:4px 8px;font-size:12px;border-radius:8px;">
                ${existingItems.map(it => `<option value="${it.id}">${this.escape(it.label || it.title || it.id)} (HPS: ${it.hps})</option>`).join('')}
              </select>
            </label>
          ` : ''}
        </div>
      </div>

      <div style="border-top:1px solid var(--border-color);padding-top:14px;display:flex;justify-content:flex-end;gap:10px;">
        <button class="btn btn-outline" onclick="app.closeModal('modalSyncScores')">Cancel</button>
        <button class="btn btn-emerald" style="background:#10B981;border:none;color:#fff;font-weight:900;padding:11px 20px;" onclick="app.confirmSyncScoresToClassRecord()">
          🚀 Push ${scans.length} Scores Now
        </button>
      </div>
    `;

    this.openModal('modalSyncScores');
  },

  confirmSyncScoresToClassRecord() {
    const exam = this.getCurrentExam();
    const cls = this.getCurrentClassroom();
    if (!exam || !cls) return;

    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const scans = exam.scans || [];
    if (!scans.length) return;

    const termSelect = document.getElementById('syncTargetTermSelect');
    const compSelect = document.getElementById('syncTargetCompSelect');
    const titleInput = document.getElementById('syncTargetTitleInput');
    const modeRadio = document.querySelector('input[name="syncColumnMode"]:checked');
    const existingSelect = document.getElementById('syncExistingItemSelect');

    const termKey = (termSelect && termSelect.value) || exam.term || 'term1';
    const termNum = termKey === 'term1' ? 1 : (termKey === 'term2' ? 2 : 3);
    const compKey = (compSelect && compSelect.value) || exam.component || 'st';
    const colTitle = (titleInput && titleInput.value.trim()) || exam.title;
    const isNew = !modeRadio || modeRadio.value === 'new';
    const existingItemId = existingSelect ? existingSelect.value : null;

    const termRec = this.getTermRecord(cls, termNum);
    if (!termRec[compKey]) {
      termRec[compKey] = { items: [], scores: {} };
    }
    if (!termRec.scores) {
      termRec.scores = {};
    }

    let targetItem = null;
    if (isNew || !existingItemId) {
      targetItem = {
        id: 'it-exam-' + Date.now(),
        label: colTitle,
        title: colTitle,
        hps: exam.hps || exam.itemCount,
        hasExplicitHps: true
      };
      termRec[compKey].items.push(targetItem);
    } else {
      targetItem = termRec[compKey].items.find(it => it.id === existingItemId);
      if (targetItem) {
        targetItem.label = colTitle;
        targetItem.title = colTitle;
        targetItem.hps = exam.hps || exam.itemCount;
        targetItem.hasExplicitHps = true;
      }
    }

    if (!termRec[compKey].scores) termRec[compKey].scores = {};

    let syncedCount = 0;
    scans.forEach(sc => {
      // Find matching learner by id or lrn
      let targetLearnerId = sc.learnerId;
      if (sec && sec.learners) {
        const matched = sec.learners.find(l => l.id === sc.learnerId || (sc.lrn && l.lrn === sc.lrn));
        if (matched) targetLearnerId = matched.id;
      }

      if (targetLearnerId) {
        if (!termRec[compKey].scores[targetLearnerId]) {
          termRec[compKey].scores[targetLearnerId] = {};
        }
        termRec[compKey].scores[targetLearnerId][targetItem.id] = sc.score;

        if (!termRec.scores[targetLearnerId]) {
          termRec.scores[targetLearnerId] = {};
        }
        termRec.scores[targetLearnerId][targetItem.id] = sc.score;
        syncedCount++;
      }
    });

    this.saveData(`🎉 Synced ${syncedCount} scores into ${cls.subjectName} (Term ${termNum})!`);

    // Replace modal body with interactive confirmation card
    const modalBody = document.getElementById('syncScoresModalBody');
    if (modalBody) {
      modalBody.innerHTML = `
        <div style="text-align:center;padding:24px 10px;">
          <div style="font-size:54px;margin-bottom:12px;">✅</div>
          <h2 style="font-size:22px;font-weight:900;color:var(--text-main);margin:0 0 6px;">Scores Successfully Pushed!</h2>
          <p style="font-size:14px;color:var(--text-sub);max-width:440px;margin:0 auto 20px;">
            Successfully recorded scores for <strong>${syncedCount} learners</strong> into <strong>${this.escape(cls.subjectName)}</strong> (Term ${termNum} &bull; ${this.escape(colTitle)})!
          </p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button class="btn btn-outline" onclick="app.closeModal('modalSyncScores'); app.render();">
              Stay in Yes-Assess
            </button>
            <button class="btn btn-emerald btn-lg" style="background:#10B981;border:none;font-weight:900;" onclick="app.closeModal('modalSyncScores'); app.navigate('classroom-detail', '${cls.id}'); app.setActiveTerm(${termNum});">
              📊 Open in Class Record
            </button>
          </div>
        </div>
      `;
    }
  },

  // -------------------------------------------------------------
  // EXAM CREATION & MANAGEMENT (CLASSROOM-FIRST)
  // -------------------------------------------------------------
  openNewExamModal(prefillClassroomId = null) {
    const clsSelect = document.getElementById('newExamClassroomSelect');
    const allClss = this.data.classrooms || [];

    if (clsSelect) {
      clsSelect.innerHTML = allClss.map(c => {
        const s = (this.data.sections || []).find(sec => sec.id === c.sectionId);
        return `<option value="${c.id}">${this.escape(c.subjectName)} &bull; ${this.escape(s ? s.name : 'No Section')}</option>`;
      }).join('');

      const targetClsId = prefillClassroomId || this.scannerClassroomId || (allClss[0] ? allClss[0].id : '');
      if (targetClsId) {
        clsSelect.value = targetClsId;
        this.handleNewExamClassroomChange(targetClsId);
      }
    }

    this.openModal('modalExamCreate');
  },

  handleNewExamClassroomChange(clsId) {
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    const sec = (this.data.sections || []).find(s => s.id === cls?.sectionId);
    const hint = document.getElementById('newExamClassroomHint');
    if (hint && cls && sec) {
      hint.innerHTML = `Linked Section: <strong>${this.escape(sec.name)}</strong> (${(sec.learners || []).length} learners) &bull; Subject: <strong>${this.escape(cls.subjectName)}</strong>`;
    }
    const titleInput = document.getElementById('newExamTitle');
    if (titleInput && cls) {
      titleInput.value = `1st Quarter Summative Test in ${cls.subjectName}`;
    }
  },

  submitNewExam() {
    const clsSelect = document.getElementById('newExamClassroomSelect');
    const titleInput = document.getElementById('newExamTitle');
    const tmplSelect = document.getElementById('newExamTemplateSelect');
    const termSelect = document.getElementById('newExamTermSelect');
    const compSelect = document.getElementById('newExamComponentSelect');

    const clsId = clsSelect ? clsSelect.value : '';
    const cls = (this.data.classrooms || []).find(c => c.id === clsId);
    if (!cls) {
      alert('Please select a valid classroom.');
      return;
    }

    const sec = (this.data.sections || []).find(s => s.id === cls.sectionId);
    const title = (titleInput && titleInput.value.trim()) || `Summative Test in ${cls.subjectName}`;
    const templateId = (tmplSelect && tmplSelect.value) || '20_ITEMS';
    const term = (termSelect && termSelect.value) || 'term1';
    const component = (compSelect && compSelect.value) || 'st';

    const tmpl = window.OMRScanner ? window.OMRScanner.TEMPLATES[templateId] : { itemCount: 20 };
    const itemCount = tmpl.itemCount || 20;

    const key = {};
    for (let i = 1; i <= itemCount; i++) {
      key[i] = ['A', 'B', 'C', 'D'][(i - 1) % 4];
    }

    const newExam = {
      id: 'exam-' + Date.now(),
      title: title,
      subject: cls.subjectName,
      sectionId: sec ? sec.id : '',
      sectionName: sec ? sec.name : 'Section',
      classroomId: cls.id,
      term: term,
      component: component,
      templateId: templateId,
      itemCount: itemCount,
      choicesCount: 4,
      hps: itemCount,
      answerKey: key,
      scans: [],
      createdAt: new Date().toISOString()
    };

    if (!Array.isArray(this.data.exams)) this.data.exams = [];
    this.data.exams.unshift(newExam);
    this.scannerClassroomId = cls.id;
    this.scannerExamId = newExam.id;
    this.scannerSubTab = 'key';
    this.persistScannerSelection();

    this.closeModal('modalExamCreate');
    this.saveData(`🎉 Created assessment "${title}" for ${cls.subjectName}!`);
    this.render();
  },


  // -------------------------------------------------------------
  // TAB 2: DEPED MEAN PERCENTAGE SCORE (MPS) & ITEM ANALYSIS
  // -------------------------------------------------------------
  renderScannerMpsTab(exam, analytics) {
    const OMR = window.OMRScanner;
    const items = analytics.itemAnalysis || [];

    return `
      <!-- STAT CARDS WITH DEPED MPS METRICS -->
      <div class="mps-stat-grid">
        <div class="mps-stat-card" style="border-top:4px solid ${analytics.mastery.color};">
          <div>
            <div class="lbl">DepEd Mean Percentage Score</div>
            <div class="val" style="color:${analytics.mastery.color};">${analytics.mpsPercent}%</div>
          </div>
          <div style="margin-top:8px;">
            <span class="mastery-badge ${analytics.mastery.badgeClass}">
              ${analytics.mastery.icon} ${analytics.mastery.level}
            </span>
          </div>
        </div>

        <div class="mps-stat-card" style="border-top:4px solid #3B82F6;">
          <div>
            <div class="lbl">Mean Raw Score (X̄)</div>
            <div class="val" style="color:#2563EB;">${analytics.meanScore} <span style="font-size:16px;color:var(--text-sub);">/ ${analytics.hps}</span></div>
          </div>
          <div style="font-size:12px;color:var(--text-sub);margin-top:6px;">
            Total Raw: <strong>${analytics.totalRawScores}</strong> &bull; Total Takers: <strong>${analytics.totalTakers}</strong>
          </div>
        </div>

        <div class="mps-stat-card" style="border-top:4px solid #8B5CF6;">
          <div>
            <div class="lbl">Standard Deviation (SD)</div>
            <div class="val" style="color:#7C3AED;">${analytics.standardDeviation}</div>
          </div>
          <div style="font-size:12px;color:var(--text-sub);margin-top:6px;">
            Score Dispersion &amp; Consistency
          </div>
        </div>

        <div class="mps-stat-card" style="border-top:4px solid #10B981;">
          <div>
            <div class="lbl">Passing Rate (>= 75%)</div>
            <div class="val" style="color:#059669;">${analytics.passingRate}%</div>
          </div>
          <div style="font-size:12px;color:var(--text-sub);margin-top:6px;">
            <strong>${analytics.passingCount}</strong> of <strong>${analytics.totalTakers}</strong> Learners Passed
          </div>
        </div>

        <div class="mps-stat-card" style="border-top:4px solid #F59E0B;">
          <div>
            <div class="lbl">Score Range</div>
            <div class="val" style="color:#D97706;font-size:26px;">${analytics.highestScore} <span style="font-size:14px;color:var(--text-sub);font-weight:600;">(High)</span> &bull; ${analytics.lowestScore} <span style="font-size:14px;color:var(--text-sub);font-weight:600;">(Low)</span></div>
          </div>
          <div style="font-size:12px;color:var(--text-sub);margin-top:6px;">
            Range: <strong>${analytics.highestScore - analytics.lowestScore} pts</strong>
          </div>
        </div>
      </div>

      <!-- TOP 5 MOST MASTERED & LEAST MASTERED SKILLS -->
      <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(320px, 1fr));gap:20px;margin-bottom:26px;">
        <!-- MOST MASTERED -->
        <div class="card" style="border-radius:20px;padding:20px;background:var(--bg-surface);border:1.5px solid var(--border-color);border-left:5px solid #059669;">
          <h4 style="margin:0 0 12px;font-size:14px;font-weight:900;color:#059669;display:flex;align-items:center;gap:6px;">
            <span>🌟</span>
            <span>Top 5 Most Mastered Questions / Competencies</span>
          </h4>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${analytics.topMasteredItems.map(it => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--bg-hover);border-radius:10px;font-size:12.5px;">
                <span style="font-weight:800;color:var(--text-main);">Item #${it.itemNumber} (Key: ${it.correctKey})</span>
                <span style="font-weight:900;color:#059669;">${it.difficultyIndex}% (${it.correctCount}/${analytics.totalTakers})</span>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- LEAST MASTERED -->
        <div class="card" style="border-radius:20px;padding:20px;background:var(--bg-surface);border:1.5px solid var(--border-color);border-left:5px solid #EA580C;">
          <h4 style="margin:0 0 12px;font-size:14px;font-weight:900;color:#EA580C;display:flex;align-items:center;gap:6px;">
            <span>⚠️</span>
            <span>Top 5 Least Mastered (Needs Remediation)</span>
          </h4>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${analytics.leastMasteredItems.map(it => `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:var(--bg-hover);border-radius:10px;font-size:12.5px;">
                <span style="font-weight:800;color:var(--text-main);">Item #${it.itemNumber} (Key: ${it.correctKey})</span>
                <span style="font-weight:900;color:#EA580C;">${it.difficultyIndex}% (${it.correctCount}/${analytics.totalTakers})</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- FULL ITEM ANALYSIS TABLE -->
      <div class="card" style="border-radius:24px;padding:24px;background:var(--bg-surface);border:1.5px solid var(--border-color);overflow:hidden;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap;gap:12px;">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">📊 Detailed Item Analysis &amp; Distractor Matrix</h3>
            <p style="margin:2px 0 0;font-size:12px;color:var(--text-sub);">Frequency of responses per option (A, B, C, D) and DepEd mastery status per test question.</p>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-emerald btn-sm" style="font-weight:800;" onclick="app.exportExamMpsExcel()">
              📊 Export to Excel (.xlsx)
            </button>
            <button class="btn btn-outline btn-sm" style="font-weight:800;" onclick="app.exportExamMpsPrint()">
              🖨️ Print DepEd Report
            </button>
          </div>
        </div>

        <div class="table-responsive" style="max-height:480px;overflow-y:auto;">
          <table class="table" style="width:100%;font-size:12.5px;border-collapse:collapse;">
            <thead>
              <tr style="background:var(--bg-hover);color:var(--text-sub);text-align:left;font-weight:800;">
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">ITEM #</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">KEY</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">CORRECT (N)</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">DIFFICULTY INDEX (%)</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">DEPED MASTERY</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">[A]</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">[B]</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">[C]</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">[D]</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">BLANK</th>
              </tr>
            </thead>
            <tbody>
              ${items.map(it => `
                <tr style="border-bottom:1px solid var(--border-color);">
                  <td style="padding:10px 14px;font-weight:800;color:var(--text-main);">Item ${it.itemNumber}</td>
                  <td style="padding:10px 14px;">
                    <span style="display:inline-block;width:24px;height:24px;line-height:24px;text-align:center;border-radius:50%;background:#EC4899;color:#fff;font-weight:900;font-size:11.5px;">
                      ${it.correctKey}
                    </span>
                  </td>
                  <td style="padding:10px 14px;font-weight:800;color:var(--text-main);">${it.correctCount} / ${analytics.totalTakers}</td>
                  <td style="padding:10px 14px;">
                    <div style="display:flex;align-items:center;gap:8px;">
                      <span style="font-weight:900;color:${it.masteryColor};min-width:44px;">${it.difficultyIndex}%</span>
                      <div style="flex:1;max-width:80px;height:6px;background:var(--border-color);border-radius:3px;overflow:hidden;">
                        <div style="height:100%;width:${it.difficultyIndex}%;background:${it.masteryColor};"></div>
                      </div>
                    </div>
                  </td>
                  <td style="padding:10px 14px;">
                    <span class="mastery-badge ${it.masteryBadge}">${it.masteryLevel}</span>
                  </td>
                  <td style="padding:10px 14px;${it.correctKey === 'A' ? 'font-weight:900;color:#059669;' : 'color:var(--text-sub);'}">${it.distractors['A'] || 0}</td>
                  <td style="padding:10px 14px;${it.correctKey === 'B' ? 'font-weight:900;color:#059669;' : 'color:var(--text-sub);'}">${it.distractors['B'] || 0}</td>
                  <td style="padding:10px 14px;${it.correctKey === 'C' ? 'font-weight:900;color:#059669;' : 'color:var(--text-sub);'}">${it.distractors['C'] || 0}</td>
                  <td style="padding:10px 14px;${it.correctKey === 'D' ? 'font-weight:900;color:#059669;' : 'color:var(--text-sub);'}">${it.distractors['D'] || 0}</td>
                  <td style="padding:10px 14px;color:var(--text-sub);">${it.distractors['Blank'] || 0}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------
  // TAB 3: ANSWER KEY CONFIGURATION (VERTICAL 10-ITEM COLUMNS)
  // -------------------------------------------------------------
  renderScannerKeyTab(exam) {
    const itemCount = exam.itemCount || 20;
    const choices = ['A', 'B', 'C', 'D'];
    const key = exam.answerKey || {};

    // Group items vertically in columns of 10 (1-10, 11-20, 21-30, etc.)
    const itemsPerColumn = 10;
    const totalColumns = Math.ceil(itemCount / itemsPerColumn);
    const columnCardsHtml = [];

    for (let colIdx = 0; colIdx < totalColumns; colIdx++) {
      const startNum = colIdx * itemsPerColumn + 1;
      const endNum = Math.min((colIdx + 1) * itemsPerColumn, itemCount);
      const colRowsHtml = [];

      for (let i = startNum; i <= endNum; i++) {
        const activeChoice = (key[i] || '').toUpperCase();
        colRowsHtml.push(`
          <div class="key-item-row">
            <span style="font-weight:900;font-size:13.5px;color:var(--text-main);min-width:44px;">#${i}.</span>
            <div style="display:flex;gap:6px;">
              ${choices.map(ch => `
                <button
                  type="button"
                  class="key-bubble-btn ${activeChoice === ch ? 'active' : ''}"
                  onclick="app.setAnswerKeyChoice(${i}, '${ch}')"
                >
                  ${ch}
                </button>
              `).join('')}
            </div>
          </div>
        `);
      }

      columnCardsHtml.push(`
        <div class="answer-key-col-card">
          <div class="answer-key-col-header">
            <span>📋 ITEMS ${startNum} – ${endNum}</span>
            <span style="opacity:0.9;font-size:11px;">Column ${colIdx + 1}</span>
          </div>
          <div class="answer-key-col-subhead">
            <span style="min-width:44px;">ITEM</span>
            <div style="display:flex;gap:6px;justify-content:center;">
              <span style="width:32px;text-align:center;">A</span>
              <span style="width:32px;text-align:center;">B</span>
              <span style="width:32px;text-align:center;">C</span>
              <span style="width:32px;text-align:center;">D</span>
            </div>
          </div>
          <div class="answer-key-col-body">
            ${colRowsHtml.join('')}
          </div>
        </div>
      `);
    }

    let keyedCount = 0;
    for (let i = 1; i <= itemCount; i++) {
      if (String(key[i] || key[String(i)] || '').trim()) keyedCount++;
    }

    return `
      <div class="card scanner-panel-card" style="border-radius:20px;padding:18px;background:var(--bg-surface);border:1.5px solid var(--border-color);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">🔑 Answer Key Configuration (${itemCount} Items)</h3>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <span id="answerKeySavedBadge" style="background:#ECFDF5;color:#047857;border:1px solid #A7F3D0;border-radius:99px;padding:2px 10px;font-size:11.5px;font-weight:800;">
                ✅ ${keyedCount} / ${itemCount} Keyed • Auto-Saved
              </span>
              <span style="font-size:11.5px;color:var(--text-sub);">Changes save immediately &amp; re-score existing scans.</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" onclick="app.openCopyExamToSectionsModal('${this.escape(exam.id)}')" title="Copy this assessment &amp; answer key to other sections without student scores">
              📋 Copy to Other Sections
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="app.randomizeAnswerKey()">
              🎲 Sample Key
            </button>
            <button type="button" class="btn btn-primary btn-sm" style="background:#EC4899;border-color:#DB2777;" onclick="app.saveAnswerKey()">
              💾 Save Answer Key
            </button>
          </div>
        </div>

        <!-- FAST BULK KEY INPUT -->
        <div style="background:var(--bg-hover);border-radius:14px;padding:12px 14px;margin-bottom:16px;border:1px solid var(--border-color);">
          <label style="font-size:11.5px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">FAST BULK KEY PASTE (e.g. "ABCDABCD..."):</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input type="text" id="bulkAnswerKeyInput" class="form-control" placeholder="Type or paste letters, e.g. ACBDABCD..." style="flex:1;min-width:180px;border-radius:10px;padding:8px 12px;font-weight:800;letter-spacing:2px;text-transform:uppercase;" />
            <button type="button" class="btn btn-primary btn-sm" style="background:#4F46E5;border:none;" onclick="app.setBulkAnswerKey(document.getElementById('bulkAnswerKeyInput').value)">
              Apply Key
            </button>
          </div>
        </div>

        <!-- VERTICAL 10-ITEM COLUMNS BUBBLE KEY GRID -->
        <div class="answer-key-columns-grid">
          ${columnCardsHtml.join('')}
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------
  // TAB 4: GENERATE & PRINT ANSWER SHEETS
  // -------------------------------------------------------------
  renderScannerSheetsTab(exam) {
    const OMR = window.OMRScanner;
    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    const prof = this.data.teacherProfile || {};

    const previewSvg = OMR ? OMR.generatePrintableSheetSvg({
      templateId: exam.templateId || '20_ITEMS',
      schoolName: prof.schoolName || 'DEPARTMENT OF EDUCATION',
      examTitle: exam.title || 'Official Summative Test',
      teacherName: prof.name || 'Subject Teacher',
      subject: cls ? cls.subjectName : exam.subject,
      sectionName: sec ? sec.name : exam.sectionName,
      studentName: '',
      studentLrn: ''
    }) : '<div>OMR engine loading...</div>';

    const learnerCount = sec && sec.learners ? sec.learners.length : 0;

    return `
      <div class="scanner-sheets-grid" style="display:grid;grid-template-columns:350px 1fr;gap:24px;align-items:start;">
        <!-- LEFT: PRINT & DOWNLOAD CONTROLS -->
        <div class="card scanner-sheets-control-card" style="border-radius:24px;padding:24px;background:var(--bg-surface);border:1.5px solid var(--border-color);">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
            <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">🖨️ Sheet Setup &amp; Download</h3>
            <span class="nav-badge" style="background:#10B981;color:#fff;">Full Sheet Fix</span>
          </div>

          <div class="form-group" style="margin-bottom:14px;">
            <label style="font-size:12px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">SHEET TEMPLATE:</label>
            <select id="printTemplateSelect" class="form-control" style="width:100%;border-radius:12px;padding:9px 12px;font-weight:700;" onchange="app.updateAnswerSheetPreview()">
              <option value="20_ITEMS" ${exam.templateId === '20_ITEMS' ? 'selected' : ''}>20 Items (Quick Quiz / Summative Test)</option>
              <option value="30_ITEMS" ${exam.templateId === '30_ITEMS' ? 'selected' : ''}>30 Items (Unit Summative Test - Standard DepEd)</option>
              <option value="50_ITEMS" ${exam.templateId === '50_ITEMS' ? 'selected' : ''}>50 Items (Quarterly Exam)</option>
              <option value="100_ITEMS" ${exam.templateId === '100_ITEMS' ? 'selected' : ''}>100 Items (Mock NAT)</option>
            </select>
          </div>

          <div class="form-group" style="margin-bottom:18px;">
            <label style="font-size:12px;font-weight:800;color:var(--text-sub);display:block;margin-bottom:6px;">STUDENT PERSONALIZATION:</label>
            <div style="display:flex;flex-direction:column;gap:8px;">
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text-main);cursor:pointer;">
                <input type="radio" name="printPrefillMode" value="blank" checked onchange="app.updateAnswerSheetPreview()" />
                <span>Blank Sheet (Students write Name &amp; LRN)</span>
              </label>
              <label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700;color:var(--text-main);cursor:pointer;">
                <input type="radio" name="printPrefillMode" value="roster" onchange="app.updateAnswerSheetPreview()" />
                <span>Pre-Fill Section Roster (${learnerCount} Sheets)</span>
              </label>
            </div>
          </div>

          <!-- PRIMARY DOWNLOAD SECTION (SOLVES PRINTER CUTOFF) -->
          <div style="margin-bottom:18px;background:linear-gradient(135deg, #ECFDF5 0%, #EFF6FF 100%);border:2px solid #10B981;border-radius:16px;padding:16px;">
            <div style="font-size:13px;font-weight:900;color:#065F46;margin-bottom:4px;display:flex;align-items:center;gap:6px;">
              <span>📥</span>
              <span>Download Generated Answer Sheets</span>
            </div>
            <div style="font-size:11.5px;color:#047857;margin-bottom:12px;line-height:1.4;">
              <strong>Guaranteed 100% full sheet</strong> without printer cut-offs or landscape distortion. Open or print anywhere!
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              <button class="btn btn-emerald btn-lg" style="width:100%;font-weight:900;padding:12px 14px;box-shadow:0 4px 12px rgba(16,185,129,0.3);display:flex;align-items:center;justify-content:center;gap:8px;" onclick="app.downloadAnswerSheetsPdf()">
                <span>📄</span>
                <span>Download PDF (Print-Ready)</span>
              </button>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <button class="btn btn-outline btn-sm" style="font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;background:#fff;" onclick="app.downloadAnswerSheetsPng()" title="Download as high-res PNG image or ZIP archive">
                  <span>🖼️</span>
                  <span>Image (PNG)</span>
                </button>
                <button class="btn btn-outline btn-sm" style="font-weight:800;display:flex;align-items:center;justify-content:center;gap:6px;background:#fff;" onclick="app.downloadAnswerSheetsSvg()" title="Download vector SVG file">
                  <span>📐</span>
                  <span>Vector (SVG)</span>
                </button>
              </div>
            </div>
          </div>

          <!-- PRINT OPTIONS (CLEAN POPUP WINDOW & QUICK PRINT) -->
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button class="btn btn-primary" style="width:100%;background:#EC4899;border-color:#DB2777;font-weight:900;padding:12px;" onclick="app.openCleanPrintWindow()">
              🖨️ Open Clean Print Window
            </button>
            <button class="btn btn-outline btn-sm" style="width:100%;font-weight:700;" onclick="app.printAnswerSheets()">
              ⚡ Quick Print (In-App)
            </button>
          </div>

          <div style="margin-top:14px;background:var(--bg-hover);border-radius:12px;padding:10px 12px;font-size:11.5px;color:var(--text-sub);line-height:1.4;">
            💡 <strong>Printer Tip:</strong> If your browser's printer dialog cuts off bottom bubbles, click <strong>Download PDF</strong> and print with Adobe Reader, Chrome PDF, or any printer!
          </div>
        </div>

        <!-- RIGHT: LIVE SHEET PREVIEW -->
        <div class="card scanner-preview-card" style="border-radius:24px;padding:24px;background:var(--bg-surface);border:1.5px solid var(--border-color);">
          <div class="scanner-preview-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:8px;">
            <div>
              <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">📄 Live Sheet Preview</h3>
              <div id="previewRosterIndicator" style="font-size:12px;font-weight:700;color:var(--text-sub);margin-top:2px;">
                Standard DepEd 8.5" &times; 11" Portrait Layout &bull; Blank Sheet
              </div>
            </div>
            <div style="display:flex;gap:8px;">
              <button class="btn btn-emerald btn-sm" onclick="app.downloadAnswerSheetsPdf()" title="Download as PDF">
                📄 Download PDF
              </button>
              <button class="btn btn-outline btn-sm" onclick="app.openCleanPrintWindow()" title="Open clean print window">
                🖨️ Print Window
              </button>
            </div>
          </div>

          <div id="printableAnswerSheetsArea" style="max-height:720px;overflow-y:auto;border:1.5px solid var(--border-color);border-radius:14px;background:#fff;padding:16px;display:flex;flex-direction:column;align-items:center;">
            ${previewSvg}
          </div>
        </div>
      </div>
    `;
  },

  // -------------------------------------------------------------
  // TAB 5: SCANNED STUDENTS ROSTER
  // -------------------------------------------------------------
  renderScannerRosterTab(exam, analytics) {
    const scans = [...(exam.scans || [])].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));

    return `
      <div class="card scanner-panel-card" style="border-radius:20px;padding:18px;background:var(--bg-surface);border:1.5px solid var(--border-color);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
          <div>
            <h3 style="margin:0;font-size:16px;font-weight:900;color:var(--text-main);">📋 Scanned Learners Score Roster (${scans.length})</h3>
            <p style="margin:2px 0 0;font-size:12px;color:var(--text-sub);">Ranked from highest score to lowest score. Tap Review Paper or Delete on any student.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-emerald btn-sm" style="font-weight:800;" onclick="app.openSyncScoresModal()">
              💾 Push All Scores to Class Record
            </button>
          </div>
        </div>

        <div class="table-responsive">
          <table class="table scanner-roster-table" style="width:100%;font-size:13px;border-collapse:collapse;">
            <thead>
              <tr style="background:var(--bg-hover);color:var(--text-sub);text-align:left;font-weight:800;">
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">RANK</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">LRN</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">LEARNER NAME</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">RAW SCORE</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">PERCENTAGE</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">MASTERY LEVEL</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);">SCANNED AT</th>
                <th style="padding:10px 14px;border-bottom:2px solid var(--border-color);text-align:right;">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              ${scans.length ? scans.map((sc, idx) => {
                const OMR = window.OMRScanner;
                const mastery = OMR ? OMR.getDepedMasteryLevel(sc.percentage) : { level: 'Graded', badgeClass: 'mastery-mastered', color: '#059669' };
                const safeId = this.escape(sc.id);
                return `
                  <tr style="border-bottom:1px solid var(--border-color);">
                    <td class="roster-cell-rank" data-label="Rank" style="padding:10px 14px;font-weight:900;color:var(--text-main);">#${idx + 1}</td>
                    <td data-label="LRN" style="padding:10px 14px;font-family:monospace;color:var(--text-sub);">${this.escape(sc.lrn || '—')}</td>
                    <td class="roster-cell-name" data-label="Learner" style="padding:10px 14px;font-weight:800;color:var(--text-main);">${this.escape(sc.learnerName)}</td>
                    <td data-label="Raw Score" style="padding:10px 14px;font-weight:900;color:#EC4899;font-size:15px;">${sc.score} / ${sc.hps || exam.itemCount}</td>
                    <td data-label="Percentage" style="padding:10px 14px;font-weight:800;color:${mastery.color};">${sc.percentage}%</td>
                    <td data-label="Mastery" style="padding:10px 14px;">
                      <span class="mastery-badge ${mastery.badgeClass}">${mastery.level}</span>
                    </td>
                    <td data-label="Scanned At" style="padding:10px 14px;font-size:11.5px;color:var(--text-sub);">${sc.timestamp ? new Date(sc.timestamp).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) : '—'}</td>
                    <td class="roster-cell-actions" data-label="Actions" style="padding:10px 14px;text-align:right;">
                      <div class="roster-action-btns">
                        <button type="button" class="btn btn-outline btn-sm" onclick="app.openScanReviewModal('${safeId}')" title="Review scanned paper &amp; edit answers">
                          🔍 Review Paper
                        </button>
                        <button type="button" class="btn btn-outline btn-sm" style="color:#DC2626;border-color:#FCA5A5;" onclick="app.deleteScan('${safeId}')" title="Delete this scan from roster">
                          🗑️ Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="8" style="padding:30px;text-align:center;color:var(--text-muted);">
                    No students scanned for this exam yet. Switch to the Scanner tab to scan!
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    `;
  },

  async openScanReviewModal(scanId) {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const scan = (exam.scans || []).find(s => s.id === scanId) || this.scannerLastResult;
    if (!scan) return;

    if (!this.isSafeImageDataUrl(scan.annotatedDataUrl) && scan.id && scan._idbImage) {
      const idbImg = await this.idbGet('scanImages', scan.id);
      if (this.isSafeImageDataUrl(idbImg)) {
        scan.annotatedDataUrl = idbImg;
      }
    }
    if (!this.isSafeImageDataUrl(scan.annotatedDataUrl) && scan.driveFileId && typeof this.loadScanImageFromDrive === 'function') {
      await this.loadScanImageFromDrive(scan);
    }

    const modalBody = document.getElementById('scanReviewBody');
    if (!modalBody) return;

    const choices = ['A', 'B', 'C', 'D'];
    const key = exam.answerKey || {};
    const itemsHtml = [];

    for (let i = 1; i <= exam.itemCount; i++) {
      const studentAns = (scan.answers && scan.answers[i]) || '-';
      const correctAns = (key[i] || '').toUpperCase();
      const isCorrect = studentAns === correctAns;

      itemsHtml.push(`
        <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:${isCorrect ? '#ECFDF5' : '#FEF2F2'};border-radius:10px;border:1px solid ${isCorrect ? '#A7F3D0' : '#FECACA'};margin-bottom:6px;">
          <span style="font-weight:800;font-size:12.5px;color:var(--text-main);min-width:60px;">Item #${i}:</span>
          <div style="display:flex;gap:4px;">
            ${choices.map(ch => `
              <button
                type="button"
                class="key-bubble-btn ${studentAns === ch ? 'active' : ''}"
                style="${studentAns === ch ? (isCorrect ? 'background:#10B981;border-color:#059669;' : 'background:#EF4444;border-color:#DC2626;') : ''};width:28px;height:28px;font-size:11.5px;"
                onclick="app.updateScanAnswer('${scan.id}', ${i}, '${ch}')"
              >
                ${ch}
              </button>
            `).join('')}
          </div>
          <span style="font-size:11.5px;font-weight:800;color:${isCorrect ? '#059669' : '#DC2626'};">
            ${isCorrect ? '✅ Correct' : `❌ Key: ${correctAns}`}
          </span>
        </div>
      `);
    }

    modalBody.innerHTML = `
      <div class="scan-review-grid">
        <div>
          <div style="font-weight:900;font-size:18px;color:var(--text-main);margin-bottom:4px;">${this.escape(scan.learnerName)}</div>
          <div style="font-size:12px;color:var(--text-sub);margin-bottom:12px;">
            LRN: ${scan.lrn || '—'} &bull; Raw Score: <strong style="color:#EC4899;font-size:16px;">${scan.score} / ${scan.hps}</strong> (${scan.percentage}%)
            ${scan.driveFileId ? ' &bull; <span style="color:#0D9488;font-weight:800;">☁️ Archived in Drive</span>' : ''}
          </div>
          <div style="border-radius:14px;overflow:hidden;border:1.5px solid var(--border-color);background:#18181B;max-height:400px;display:flex;align-items:center;justify-content:center;">
            ${this.isSafeImageDataUrl(scan.annotatedDataUrl) ? `
              <img src="${scan.annotatedDataUrl}" alt="Scan Sheet" style="width:100%;height:auto;max-height:400px;object-fit:contain;" />
            ` : `
              <div style="padding:36px 16px;color:#94A3B8;font-size:12.5px;text-align:center;">
                📄 Scan photo preview omitted or not stored locally (all item answers below are intact).
              </div>
            `}
          </div>
        </div>

        <div>
          <div style="font-weight:900;font-size:14px;color:var(--text-main);margin-bottom:8px;">Interactive Answers Editor:</div>
          <div style="max-height:400px;overflow-y:auto;padding-right:4px;">
            ${itemsHtml.join('')}
          </div>
        </div>
      </div>
      <div style="margin-top:20px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" style="color:#DC2626;border-color:#FCA5A5;" onclick="app.closeModal('modalScanReview'); app.deleteScan('${this.escape(scan.id)}');">
          🗑️ Delete Scan
        </button>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="app.closeModal('modalScanReview')">Close</button>
          <button type="button" class="btn btn-emerald" onclick="app.closeModal('modalScanReview'); app.saveData('✅ Sheet verified!'); app.render();">
            💾 Save &amp; Close
          </button>
        </div>
      </div>
    `;

    this.openModal('modalScanReview');
  },

  updateScanAnswer(scanId, itemNum, choice) {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const scan = (exam.scans || []).find(s => s.id === scanId) || (this.scannerLastResult && this.scannerLastResult.id === scanId ? this.scannerLastResult : null);
    if (!scan) return;

    if (!scan.answers) scan.answers = {};
    scan.answers[itemNum] = choice;

    // Recompute score
    const key = exam.answerKey || {};
    let newScore = 0;
    for (let i = 1; i <= exam.itemCount; i++) {
      if (scan.answers[i] === (key[i] || '').toUpperCase()) {
        newScore++;
      }
    }
    scan.score = newScore;
    scan.percentage = Number(((newScore / exam.itemCount) * 100).toFixed(1));

    const OMR = window.OMRScanner;
    if (OMR) scan.mastery = OMR.getDepedMasteryLevel(scan.percentage);

    this.openScanReviewModal(scanId);
  },

  deleteScan(scanId) {
    const exam = this.getCurrentExam();
    if (!exam || !confirm('Delete this scanned record?')) return;
    exam.scans = (exam.scans || []).filter(s => s.id !== scanId);
    this.recordDeletionTombstone('scans', scanId);
    if (this.scannerLastResult && this.scannerLastResult.id === scanId) {
      this.scannerLastResult = null;
    }
    this.saveData('🗑️ Removed scan record.');
    this.render();
  },

  openCopyExamToSectionsModal(examId = null) {
    const exam = (examId && (this.data.exams || []).find(e => e.id === examId)) || this.getCurrentExam();
    if (!exam) {
      this.toast('⚠️ Select an assessment to copy first.');
      return;
    }
    const body = document.getElementById('copyExamModalBody');
    if (!body) return;

    this._copySourceExamId = exam.id;
    const allClss = this.data.classrooms || [];
    const allSecs = this.data.sections || [];
    const srcCls = allClss.find(c => c.id === exam.classroomId) || this.getCurrentClassroom();
    const srcSec = allSecs.find(s => s.id === (srcCls ? srcCls.sectionId : exam.sectionId));
    const srcSubjectLower = String((srcCls && srcCls.subjectName) || exam.subject || '').trim().toLowerCase();

    // Build target list:
    // 1) All OTHER classrooms (same-subject first!)
    // 2) Any OTHER sections that don't yet have a classroom for this subject (auto-creates linked classroom on copy)
    const otherClassrooms = allClss
      .filter(c => c.id !== (srcCls ? srcCls.id : exam.classroomId))
      .map(c => {
        const sec = allSecs.find(s => s.id === c.sectionId);
        const sameSubject = srcSubjectLower && String(c.subjectName || '').trim().toLowerCase() === srcSubjectLower;
        return {
          kind: 'classroom',
          value: `cls:${c.id}`,
          classroomId: c.id,
          sectionId: sec ? sec.id : c.sectionId,
          sectionName: sec ? sec.name : 'Section',
          subjectName: c.subjectName || exam.subject || 'Subject',
          learnerCount: sec && sec.learners ? sec.learners.length : 0,
          sameSubject
        };
      })
      .sort((a, b) => (b.sameSubject ? 1 : 0) - (a.sameSubject ? 1 : 0));

    const coveredSectionIdsForSubject = new Set(
      allClss
        .filter(c => !srcSubjectLower || String(c.subjectName || '').trim().toLowerCase() === srcSubjectLower)
        .map(c => c.sectionId)
    );
    if (srcSec) coveredSectionIdsForSubject.add(srcSec.id);

    const extraSections = allSecs
      .filter(s => !coveredSectionIdsForSubject.has(s.id))
      .map(s => ({
        kind: 'section',
        value: `sec:${s.id}`,
        classroomId: null,
        sectionId: s.id,
        sectionName: s.name,
        subjectName: (srcCls && srcCls.subjectName) || exam.subject || 'Subject',
        learnerCount: (s.learners || []).length,
        sameSubject: true
      }));

    const targets = [...otherClassrooms, ...extraSections];
    const keyObj = exam.answerKey || {};
    const totalItems = Number(exam.itemCount) || 20;
    let keyedCount = 0;
    for (let i = 1; i <= totalItems; i++) {
      if (String(keyObj[i] || keyObj[String(i)] || '').trim()) keyedCount++;
    }
    const tosCount = Array.isArray(exam.tosCompetencies) ? exam.tosCompetencies.length : 0;
    const qbCount = Array.isArray(exam.questionBank) ? exam.questionBank.length : 0;

    body.innerHTML = `
      <div style="background:linear-gradient(135deg,#ECFDF5 0%,#EFF6FF 100%);border:1.5px solid #6EE7B7;border-radius:14px;padding:12px 14px;margin-bottom:14px;">
        <div style="font-weight:900;font-size:13.5px;color:#065F46;">🔒 Clean Assessment Copy — Zero Student Data Copied</div>
        <div style="font-size:12px;color:#047857;margin-top:3px;line-height:1.45;">
          Copies the <strong>Assessment Setup (${totalItems} items)</strong>, <strong>Answer Key (${keyedCount}/${totalItems} keyed)</strong>${tosCount ? `, <strong>TOS (${tosCount})</strong>` : ''}${qbCount ? `, and <strong>Question Bank (${qbCount})</strong>` : ''} to each selected section.<br/>
          <strong>Student scores, names, LRNs, and scanned papers are NOT copied</strong> — each section starts fresh at 0 scanned.
        </div>
      </div>

      <div style="margin-bottom:14px;">
        <label style="display:block;font-size:11.5px;font-weight:800;color:var(--text-sub);margin-bottom:5px;text-transform:uppercase;">
          Title for Copied Assessment:
        </label>
        <input
          type="text"
          id="copyExamTitleInput"
          class="form-control"
          style="width:100%;padding:10px 12px;border-radius:12px;border:1.5px solid var(--border-soft);background:var(--bg-surface);color:var(--text-main);font-weight:800;"
          value="${this.escape(exam.title || 'Summative Assessment')}"
        />
      </div>

      ${targets.length ? `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <span style="font-size:12px;font-weight:800;color:var(--text-main);">Select Target Section(s) / Classroom(s):</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" style="padding:4px 9px;font-size:11.5px;" onclick="app.toggleCopyExamTargets('same')">⭐ Same Subject</button>
            <button type="button" class="btn btn-outline btn-sm" style="padding:4px 9px;font-size:11.5px;" onclick="app.toggleCopyExamTargets('all')">☑️ Select All</button>
            <button type="button" class="btn btn-outline btn-sm" style="padding:4px 9px;font-size:11.5px;" onclick="app.toggleCopyExamTargets('none')">Clear</button>
          </div>
        </div>

        <div class="copy-exam-target-list" id="copyExamTargetList">
          ${targets.map(t => `
            <label class="copy-exam-target-row ${t.sameSubject ? 'same-subj' : ''}">
              <input
                type="checkbox"
                class="copy-exam-target-chk"
                value="${this.escape(t.value)}"
                data-same-subject="${t.sameSubject ? '1' : '0'}"
                ${t.sameSubject ? 'checked' : ''}
                onchange="app.updateCopyExamSelectedCount()"
              />
              <div style="flex:1;min-width:0;">
                <div style="font-weight:800;font-size:13.5px;color:var(--text-main);display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <span>🏫 ${this.escape(t.sectionName)}</span>
                  <span style="font-size:11.5px;font-weight:700;color:var(--text-sub);">&bull; ${this.escape(t.subjectName)}</span>
                  ${t.sameSubject ? '<span style="font-size:10.5px;font-weight:800;padding:1px 7px;border-radius:99px;background:#EEF2FF;color:#4338CA;">Same Subject</span>' : ''}
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">
                  👥 ${t.learnerCount} learners${t.kind === 'section' ? ' • Will auto-link subject classroom for this section' : ''}
                </div>
              </div>
            </label>
          `).join('')}
        </div>

        <div style="margin-top:16px;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline" onclick="app.closeModal('modalCopyExam')">Cancel</button>
          <button type="button" id="btnConfirmCopyExam" class="btn btn-primary" style="background:#4F46E5;border-color:#4338CA;font-weight:900;" onclick="app.executeCopyExamToSections()">
            📋 Copy to Selected Section(s)
          </button>
        </div>
      ` : `
        <div style="text-align:center;padding:24px 16px;border:1.5px dashed var(--border-soft);border-radius:14px;color:var(--text-muted);">
          <div style="font-size:32px;margin-bottom:6px;">🏫</div>
          <div style="font-weight:800;color:var(--text-main);margin-bottom:4px;">No Other Sections Found Yet</div>
          <div style="font-size:12.5px;margin-bottom:12px;">Create another Section or Classroom first, then you can copy this assessment &amp; answer key into it in 1 click!</div>
          <button type="button" class="btn btn-primary btn-sm" onclick="app.closeModal('modalCopyExam'); app.openSectionModal();">➕ Create New Section</button>
        </div>
      `}
    `;

    this.openModal('modalCopyExam');
    this.updateCopyExamSelectedCount();
  },

  toggleCopyExamTargets(mode) {
    const chks = typeof document !== 'undefined' ? document.querySelectorAll('.copy-exam-target-chk') : [];
    chks.forEach(c => {
      if (mode === 'all') c.checked = true;
      else if (mode === 'none') c.checked = false;
      else if (mode === 'same') c.checked = c.getAttribute('data-same-subject') === '1';
    });
    this.updateCopyExamSelectedCount();
  },

  updateCopyExamSelectedCount() {
    const chks = typeof document !== 'undefined' ? document.querySelectorAll('.copy-exam-target-chk:checked') : [];
    const btn = typeof document !== 'undefined' ? document.getElementById('btnConfirmCopyExam') : null;
    if (btn) {
      const n = chks.length;
      btn.disabled = n === 0;
      btn.textContent = n > 0 ? `📋 Copy Assessment to ${n} Section${n === 1 ? '' : 's'}` : 'Select at least 1 section';
    }
  },

  async executeCopyExamToSections() {
    const srcExam = (this.data.exams || []).find(e => e.id === this._copySourceExamId) || this.getCurrentExam();
    if (!srcExam) return;

    const checkedEls = typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll('.copy-exam-target-chk:checked'))
      : [];
    if (!checkedEls.length) {
      this.toast('⚠️ Select at least one target section.');
      return;
    }

    const titleEl = typeof document !== 'undefined' ? document.getElementById('copyExamTitleInput') : null;
    const customTitle = (titleEl && titleEl.value.trim()) || srcExam.title || 'Summative Assessment';
    const nowIso = new Date().toISOString();
    const allClss = this.data.classrooms || [];
    const allSecs = this.data.sections || [];
    const srcCls = allClss.find(c => c.id === srcExam.classroomId) || this.getCurrentClassroom();

    const createdExams = [];
    checkedEls.forEach((chk, idx) => {
      const val = String(chk.value || '');
      let targetCls = null;
      let targetSec = null;

      if (val.startsWith('cls:')) {
        const clsId = val.slice(4);
        targetCls = allClss.find(c => c.id === clsId) || null;
        targetSec = targetCls ? allSecs.find(s => s.id === targetCls.sectionId) || null : null;
      } else if (val.startsWith('sec:')) {
        const secId = val.slice(4);
        targetSec = allSecs.find(s => s.id === secId) || null;
        if (targetSec) {
          const subjName = (srcCls && srcCls.subjectName) || srcExam.subject || 'Subject';
          targetCls = allClss.find(
            c => c.sectionId === targetSec.id && String(c.subjectName || '').trim().toLowerCase() === subjName.toLowerCase()
          );
          if (!targetCls) {
            targetCls = {
              id: 'cls-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 5),
              sectionId: targetSec.id,
              subjectName: subjName,
              gradeLevel: targetSec.gradeLevel || (srcCls && srcCls.gradeLevel) || 'Grade 7',
              keyStage: targetSec.keyStage || (srcCls && srcCls.keyStage) || 'ks3',
              weights: srcCls && srcCls.weights ? JSON.parse(JSON.stringify(srcCls.weights)) : { ww: 20, pt: 50, st: 15, te: 15 },
              termScope: (srcCls && srcCls.termScope) || 'all',
              terms: {
                1: { ww: [], pt: [], st: [], te: [] },
                2: { ww: [], pt: [], st: [], te: [] },
                3: { ww: [], pt: [], st: [], te: [] }
              },
              lessonLogs: [],
              createdAt: nowIso
            };
            this.data.classrooms.push(targetCls);
          }
        }
      }

      if (!targetCls) return;

      // Deep-clone ONLY assessment definition, answer key, TOS, and question bank — ZERO student scans/scores!
      const clonedAnswerKey = JSON.parse(JSON.stringify(srcExam.answerKey || {}));
      const clonedTos = Array.isArray(srcExam.tosCompetencies)
        ? JSON.parse(JSON.stringify(srcExam.tosCompetencies))
        : undefined;
      const clonedQb = Array.isArray(srcExam.questionBank)
        ? JSON.parse(JSON.stringify(srcExam.questionBank))
        : undefined;

      const copyObj = {
        id: 'exam-' + Date.now() + '-' + idx + '-' + Math.random().toString(36).slice(2, 5),
        title: customTitle,
        subject: targetCls.subjectName || srcExam.subject || 'Subject',
        sectionId: targetSec ? targetSec.id : (targetCls.sectionId || ''),
        sectionName: targetSec ? targetSec.name : 'Section',
        classroomId: targetCls.id,
        term: srcExam.term || 'term1',
        component: srcExam.component || 'st',
        templateId: srcExam.templateId || '20_ITEMS',
        itemCount: Number(srcExam.itemCount) || 20,
        choicesCount: Number(srcExam.choicesCount) || 4,
        hps: Number(srcExam.hps || srcExam.itemCount) || 20,
        answerKey: clonedAnswerKey,
        scans: [], // STRICTLY EMPTY — NEVER COPY STUDENT SCORES OR INFO
        copiedFromExamId: srcExam.id,
        createdAt: nowIso,
        updatedAt: nowIso
      };
      if (clonedTos) copyObj.tosCompetencies = clonedTos;
      if (clonedQb) copyObj.questionBank = clonedQb;

      if (!Array.isArray(this.data.exams)) this.data.exams = [];
      this.data.exams.unshift(copyObj);
      createdExams.push(copyObj);
    });

    if (!createdExams.length) {
      this.toast('⚠️ Could not copy assessment to selected sections.');
      return;
    }

    // If copied to a single section, switch directly to that new section's assessment ready to scan!
    if (createdExams.length === 1) {
      this.scannerClassroomId = createdExams[0].classroomId;
      this.scannerExamId = createdExams[0].id;
      this.scannerLastResult = null;
      this.persistScannerSelection();
    }

    this.closeModal('modalCopyExam');
    await this.saveData(
      `✅ Copied "${customTitle}" (clean, 0 scores) to ${createdExams.length} section${createdExams.length === 1 ? '' : 's'}!`
    );
    this.renderSidebarBadges();
    this.render();
  },

  deleteExam(examId) {
    if (!this.data || !this.data.exams) return;
    const targetExam = this.data.exams.find(e => e.id === examId) || this.getCurrentExam();
    if (!targetExam) return;

    const scanCount = (targetExam.scans || []).length;
    if (
      !confirm(
        `Are you sure you want to delete the assessment "${targetExam.title}"${scanCount ? ` and all ${scanCount} scanned student score(s)` : ''}?\n\nThis action cannot be undone.`
      )
    ) {
      return;
    }

    this.data.exams = this.data.exams.filter(e => e.id !== targetExam.id);
    this.recordDeletionTombstone('exams', targetExam.id);
    const remainingForCls = this.getFilteredExamsForClassroom(this.scannerClassroomId);
    this.scannerExamId = remainingForCls[0]
      ? remainingForCls[0].id
      : this.data.exams[0]
      ? this.data.exams[0].id
      : null;
    this.scannerLastResult = null;
    this.saveData(`🗑️ Deleted assessment "${targetExam.title}".`);
    this.renderSidebarBadges();
    this.render();
  },

  regradeExamScans(exam) {
    if (!exam) return;
    const key = exam.answerKey || {};
    const itemCount = Number(exam.itemCount) || 20;
    const OMR = window.OMRScanner;

    const regradeOne = scan => {
      if (!scan || !scan.answers) return;
      let sc = 0;
      for (let i = 1; i <= itemCount; i++) {
        const stu = String(scan.answers[i] || scan.answers[String(i)] || '').trim().toUpperCase();
        const cor = String(key[i] || key[String(i)] || '').trim().toUpperCase();
        if (cor && stu === cor) sc++;
      }
      scan.score = sc;
      scan.hps = itemCount;
      scan.percentage = Number(((sc / itemCount) * 100).toFixed(1));
      if (OMR) scan.mastery = OMR.getDepedMasteryLevel(scan.percentage);
    };

    (exam.scans || []).forEach(regradeOne);
    if (this.scannerLastResult && this.scannerLastResult.examId === exam.id) {
      regradeOne(this.scannerLastResult);
    }
  },

  setAnswerKeyChoice(itemNum, choice) {
    const exam = this.getCurrentExam();
    if (!exam) return;
    if (!exam.answerKey) exam.answerKey = {};
    const upper = String(choice || '').trim().toUpperCase();
    exam.answerKey[String(itemNum)] = upper;
    exam.updatedAt = new Date().toISOString();
    this.regradeExamScans(exam);
    this.persistScannerSelection();
    // Auto-save IMMEDIATELY on every click so closing the app NEVER loses a single letter!
    this.saveData(false);

    // Update buttons smoothly in-place to preserve scroll position on mobile
    const clickedBtn = typeof document !== 'undefined'
      ? document.querySelector(`.key-bubble-btn[onclick="app.setAnswerKeyChoice(${itemNum}, '${choice}')"]`)
      : null;
    if (clickedBtn && clickedBtn.parentNode) {
      clickedBtn.parentNode.querySelectorAll('.key-bubble-btn').forEach(b => b.classList.remove('active'));
      clickedBtn.classList.add('active');
      const badge = document.getElementById('answerKeySavedBadge');
      if (badge) {
        let count = 0;
        const total = exam.itemCount || 20;
        for (let i = 1; i <= total; i++) {
          if (String(exam.answerKey[i] || exam.answerKey[String(i)] || '').trim()) count++;
        }
        badge.textContent = `✅ ${count} / ${total} Keyed • Saved`;
      }
    } else {
      this.render();
    }
  },

  async saveAnswerKey() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    if (!exam.answerKey) exam.answerKey = {};
    const total = Number(exam.itemCount) || 20;
    const normalized = {};
    let keyed = 0;
    for (let i = 1; i <= total; i++) {
      const val = String(exam.answerKey[i] || exam.answerKey[String(i)] || '').trim().toUpperCase();
      if (val) {
        normalized[String(i)] = val;
        keyed++;
      }
    }
    exam.answerKey = normalized;
    exam.updatedAt = new Date().toISOString();
    this.regradeExamScans(exam);
    this.persistScannerSelection();
    await this.saveData(`✅ Saved Answer Key (${keyed}/${total} items) for "${exam.title}"!`);
    this.render();
  },

  setBulkAnswerKey(keyStr) {
    const exam = this.getCurrentExam();
    if (!exam || !keyStr) return;
    const clean = keyStr.replace(/[^a-dA-D]/g, '').toUpperCase();
    if (!clean) {
      this.toast('⚠️ Enter valid letters A, B, C, or D.');
      return;
    }

    if (!exam.answerKey) exam.answerKey = {};
    for (let i = 0; i < clean.length && i < exam.itemCount; i++) {
      exam.answerKey[String(i + 1)] = clean[i];
    }
    exam.updatedAt = new Date().toISOString();
    this.regradeExamScans(exam);
    this.persistScannerSelection();
    this.saveData(`✅ Applied & saved ${Math.min(clean.length, exam.itemCount)} answer key choices!`);
    this.render();
  },

  randomizeAnswerKey() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const choices = ['A', 'B', 'C', 'D'];
    if (!exam.answerKey) exam.answerKey = {};
    for (let i = 1; i <= exam.itemCount; i++) {
      exam.answerKey[String(i)] = choices[Math.floor(Math.random() * choices.length)];
    }
    exam.updatedAt = new Date().toISOString();
    this.regradeExamScans(exam);
    this.persistScannerSelection();
    this.saveData('🎲 Generated & saved randomized sample answer key!');
    this.render();
  },

  getAnswerSheetConfigs() {
    const exam = this.getCurrentExam();
    if (!exam) return [];
    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    const tmplSelect = document.getElementById('printTemplateSelect');
    const templateId = (tmplSelect && tmplSelect.value) || exam.templateId || '20_ITEMS';
    const prefillRadio = document.querySelector('input[name="printPrefillMode"]:checked');
    const isRosterMode = prefillRadio && prefillRadio.value === 'roster';
    const prof = this.data.teacherProfile || {};
    const learners = isRosterMode && sec && sec.learners && sec.learners.length ? sec.learners : [null];

    return learners.map((l, idx) => ({
      templateId: templateId,
      examId: exam.id,
      schoolName: prof.schoolName || 'DEPARTMENT OF EDUCATION',
      examTitle: exam.title || 'Official Summative Test',
      teacherName: prof.name || 'Subject Teacher',
      subject: cls ? cls.subjectName : exam.subject,
      sectionName: sec ? sec.name : exam.sectionName,
      studentName: l ? `${l.lastName}, ${l.firstName}` : '',
      studentLrn: l ? l.lrn : '',
      sheetIndex: idx,
      totalSheets: learners.length
    }));
  },

  updateAnswerSheetPreview() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const OMR = window.OMRScanner;
    if (!OMR) return;

    const cls = this.getCurrentClassroom();
    const sec = (this.data.sections || []).find(s => s.id === (cls ? cls.sectionId : exam.sectionId));
    const prof = this.data.teacherProfile || {};

    const tmplSelect = document.getElementById('printTemplateSelect');
    const templateId = (tmplSelect && tmplSelect.value) || exam.templateId || '20_ITEMS';
    const prefillRadio = document.querySelector('input[name="printPrefillMode"]:checked');
    const isRosterMode = prefillRadio && prefillRadio.value === 'roster';

    const learners = isRosterMode && sec && sec.learners && sec.learners.length ? sec.learners : [null];
    const previewLearner = learners[0];

    const previewSvg = OMR.generatePrintableSheetSvg({
      templateId: templateId,
      examId: exam.id,
      schoolName: prof.schoolName || 'DEPARTMENT OF EDUCATION',
      examTitle: exam.title || 'Official Summative Test',
      teacherName: prof.name || 'Subject Teacher',
      subject: cls ? cls.subjectName : exam.subject,
      sectionName: sec ? sec.name : exam.sectionName,
      studentName: previewLearner ? `${previewLearner.lastName}, ${previewLearner.firstName}` : '',
      studentLrn: previewLearner ? previewLearner.lrn : '',
      sheetIndex: 0,
      totalSheets: learners.length
    });

    const printContainer = document.getElementById('printableAnswerSheetsArea');
    if (printContainer) {
      printContainer.innerHTML = previewSvg;
    }

    const rosterIndicator = document.getElementById('previewRosterIndicator');
    if (rosterIndicator) {
      if (isRosterMode && sec && sec.learners && sec.learners.length) {
        rosterIndicator.innerHTML = `Showing sample Sheet 1 of ${sec.learners.length}: <strong>${previewLearner ? previewLearner.lastName + ', ' + previewLearner.firstName : ''}</strong> (${sec.name})`;
      } else {
        rosterIndicator.innerHTML = `Standard DepEd 8.5" &times; 11" Portrait Layout &bull; Blank Sheet`;
      }
    }
  },

  async downloadAnswerSheetsPdf() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const OMR = window.OMRScanner;
    if (!OMR) return;

    const configs = this.getAnswerSheetConfigs();
    if (!configs.length) return;

    const isRoster = configs.length > 1;
    const sec = (this.data.sections || []).find(s => s.id === (exam.sectionId));
    const safeSec = (sec ? sec.name : exam.sectionName || 'Section').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeTitle = (exam.title || 'Exam').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = isRoster
      ? `AnswerSheets_${safeSec}_${safeTitle}_${configs[0].templateId}_AllLearners.pdf`
      : `AnswerSheet_${safeTitle}_${configs[0].templateId}.pdf`;

    this.toast(`⏳ Generating ${configs.length} printable answer sheet page(s) in high-resolution PDF...`);

    try {
      await OMR.downloadAnswerSheetsPdf(configs, filename, (done, total) => {
        if (total > 3) {
          this.toast(`⏳ Processing sheet ${done} of ${total}...`);
        }
      });
      this.toast(`✅ Successfully downloaded ${filename}!`);
    } catch (err) {
      console.error(err);
      const msg = err && err.message ? err.message : (typeof err === 'string' ? err : 'Operation failed');
      alert('Error generating PDF: ' + msg);
    }
  },

  async downloadAnswerSheetsPng() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const OMR = window.OMRScanner;
    if (!OMR) return;

    const configs = this.getAnswerSheetConfigs();
    if (!configs.length) return;

    const isRoster = configs.length > 1;
    const sec = (this.data.sections || []).find(s => s.id === (exam.sectionId));
    const safeSec = (sec ? sec.name : exam.sectionName || 'Section').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeTitle = (exam.title || 'Exam').replace(/[^a-zA-Z0-9_-]/g, '_');
    const baseFilename = isRoster
      ? `AnswerSheets_${safeSec}_${safeTitle}_${configs[0].templateId}`
      : `AnswerSheet_${safeTitle}_${configs[0].templateId}`;

    this.toast(isRoster ? `⏳ Bundling ${configs.length} student sheets into ZIP archive...` : `⏳ Rendering high-resolution PNG image...`);

    try {
      await OMR.downloadAnswerSheetsPng(configs, baseFilename, (done, total) => {
        if (total > 3) {
          this.toast(`⏳ Rendering image ${done} of ${total}...`);
        }
      });
      this.toast(`✅ Download complete: ${baseFilename}.${isRoster ? 'zip' : 'png'}`);
    } catch (err) {
      console.error(err);
      const msg = err && err.message ? err.message : (typeof err === 'string' ? err : 'Operation failed');
      alert('Error exporting image: ' + msg);
    }
  },

  downloadAnswerSheetsSvg() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const OMR = window.OMRScanner;
    if (!OMR) return;

    const configs = this.getAnswerSheetConfigs();
    if (!configs.length) return;

    const safeTitle = (exam.title || 'Exam').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `AnswerSheet_${safeTitle}_${configs[0].templateId}.svg`;
    OMR.downloadAnswerSheetSvg(configs[0], filename);
    this.toast(`✅ Downloaded vector SVG: ${filename}`);
  },

  openCleanPrintWindow() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const OMR = window.OMRScanner;
    if (!OMR) return;

    const configs = this.getAnswerSheetConfigs();
    if (!configs.length) return;

    const title = `${exam.title || 'Summative Test'} - Official Answer Sheets (${configs.length} Sheet${configs.length > 1 ? 's' : ''})`;
    OMR.openCleanPrintWindow(configs, title);
  },

  printAnswerSheets() {
    const exam = this.getCurrentExam();
    if (!exam) return;
    const OMR = window.OMRScanner;
    if (!OMR) return;

    const configs = this.getAnswerSheetConfigs();
    if (!configs.length) return;

    const sheetsHtml = configs.map((cfg, idx) => {
      const svg = OMR.generatePrintableSheetSvg(cfg);
      return `<div class="printable-sheet-page ${idx < configs.length - 1 ? 'page-break-after' : ''}" style="margin-bottom:20px;">${svg}</div>`;
    }).join('');

    const printContainer = document.getElementById('printableAnswerSheetsArea');
    if (printContainer) {
      printContainer.innerHTML = sheetsHtml;
    }

    document.body.classList.add('printing-answer-sheets');
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-answer-sheets');
      }, 1000);
    }, 250);
  },

  printMasterGrades() {
    document.body.classList.add('print-landscape-mode');
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove('print-landscape-mode');
      }, 1000);
    }, 200);
  },

  exportExamMpsExcel() {
    const exam = this.getCurrentExam();
    const OMR = window.OMRScanner;
    if (!exam || !OMR) return;

    const analytics = OMR.computeExamAnalytics(exam, exam.scans || []);
    OMR.exportItemAnalysisExcel(exam, analytics, this.data.teacherProfile || {});
    this.toast('📊 Downloading DepEd Item Analysis & MPS spreadsheet...');
  },

  exportExamMpsPrint() {
    window.print();
  },

  playScannerChime(type) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const now = ctx.currentTime;

      if (type === 'success') {
        [880, 1320].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.2, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.15);
        });
      } else if (type === 'error') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      }
    } catch (_) {}
  },


  // ==========================================================
  // PWA INSTALL APP (1-TAP PHONE & LAPTOP INSTALL)
  // ==========================================================
  adoptEarlyInstallPrompt(e) {
    if (!e) return;
    this.deferredInstallPrompt = e;
    this.updateInstallUiButtons();
    this.updateMobileOneTapInstallBar();
  },

  setupPwaInstall() {
    const isStandalone = (typeof window !== 'undefined') && (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true ||
      window.__jalEarlyAppInstalled === true
    );
    this.isAppInstalled = !!isStandalone;

    if (typeof window !== 'undefined' && window.__jalEarlyInstallPrompt) {
      this.deferredInstallPrompt = window.__jalEarlyInstallPrompt;
    }

    if (typeof window !== 'undefined' && !this._pwaListenersBound) {
      this._pwaListenersBound = true;
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        window.__jalEarlyInstallPrompt = e;
        this.deferredInstallPrompt = e;
        this.updateInstallUiButtons();
        this.updateMobileOneTapInstallBar();
        const modal = document.getElementById('modalInstallApp');
        if (modal && modal.classList.contains('open')) {
          this.renderInstallAppModal();
        }
      });
      window.addEventListener('appinstalled', () => {
        window.__jalEarlyInstallPrompt = null;
        window.__jalEarlyAppInstalled = true;
        this.deferredInstallPrompt = null;
        this.isAppInstalled = true;
        this.updateInstallUiButtons();
        this.updateMobileOneTapInstallBar();
        this.toast("🎉 JalNHS Teachers' Space is now installed as an app!");
        const modal = document.getElementById('modalInstallApp');
        if (modal && modal.classList.contains('open')) {
          this.renderInstallAppModal();
        }
      });
    }
    this.updateInstallUiButtons();
    this.updateMobileOneTapInstallBar();

    // If opened via ?installApp=1 (e.g. from Phone Install QR code), open the 1-Tap Phone Install sheet automatically
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('installApp') === '1' && !this.isAppInstalled) {
        params.delete('installApp');
        const nextUrl = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
        if (typeof history !== 'undefined' && history.replaceState) {
          history.replaceState({}, document.title, nextUrl);
        }
        setTimeout(() => this.openInstallAppModal('phone'), 250);
      }
    } catch (_) {}
  },

  updateInstallUiButtons() {
    const topBtn = document.getElementById('topbarInstallBtn');
    const sideLabel = document.getElementById('sidebarInstallLabel');
    const sideBadge = document.getElementById('badge-install-app');
    const phoneLabel = document.getElementById('sidebarPhoneInstallLabel');
    const phoneBadge = document.getElementById('badge-phone-install');

    if (this.isAppInstalled) {
      if (topBtn) {
        topBtn.classList.add('is-installed');
        topBtn.textContent = '✅ App Installed';
        topBtn.title = "JalNHS Teachers' Space is running as an installed app";
      }
      if (sideLabel) sideLabel.textContent = 'App Installed';
      if (sideBadge) {
        sideBadge.textContent = 'Ready';
        sideBadge.style.background = '#059669';
      }
      if (phoneLabel) phoneLabel.textContent = 'Phone App Ready';
      if (phoneBadge) {
        phoneBadge.textContent = 'Installed';
        phoneBadge.style.background = '#059669';
      }
      this.updateMobileOneTapInstallBar();
      return;
    }

    if (topBtn) {
      topBtn.classList.remove('is-installed');
      topBtn.textContent = this.deferredInstallPrompt ? '📲 1-Tap Install' : '📲 Install App';
      topBtn.title = "Install JalNHS Teachers' Space as an app on your phone or laptop";
    }
    if (sideLabel) sideLabel.textContent = 'Install App';
    if (sideBadge) {
      sideBadge.textContent = this.deferredInstallPrompt ? '1-Tap' : 'Guide';
      sideBadge.style.background = this.deferredInstallPrompt ? '#10B981' : '#0EA5E9';
    }
    if (phoneLabel) phoneLabel.textContent = 'Install on Phone';
    if (phoneBadge) {
      phoneBadge.textContent = this.deferredInstallPrompt ? '1-Tap' : 'QR / 1-Tap';
      phoneBadge.style.background = '#059669';
    }
    this.updateMobileOneTapInstallBar();
  },

  updateMobileOneTapInstallBar() {
    if (typeof document === 'undefined') return;
    const bar = document.getElementById('mobileOneTapInstallBar');
    if (!bar) return;

    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem('jalnhs_dismiss_install_bar') === '1';
    } catch (_) {}

    if (this.isAppInstalled || dismissed) {
      bar.style.display = 'none';
      return;
    }

    const prof = this.detectDeviceInstallProfile();
    const isPhone = prof.isAndroid || prof.isIos;
    const shouldShow = !!this.deferredInstallPrompt || isPhone;
    if (!shouldShow) {
      bar.style.display = 'none';
      return;
    }

    const subEl = document.getElementById('mobileInstallBannerSub');
    const ctaEl = document.getElementById('mobileOneTapInstallBtn');
    if (this.deferredInstallPrompt) {
      if (subEl) subEl.textContent = 'Tap once to install as a standalone offline app';
      if (ctaEl) ctaEl.textContent = '📲 1-Tap Install';
    } else if (prof.isIos) {
      if (prof.isIosInAppBrowser) {
        if (subEl) subEl.textContent = 'Open in Safari to add app icon to iPhone';
        if (ctaEl) ctaEl.textContent = '🍎 Open in Safari';
      } else {
        if (subEl) subEl.textContent = `Add to ${prof.isIpad ? 'iPad' : 'iPhone'} Home Screen (Share → Add)`;
        if (ctaEl) ctaEl.textContent = '🍎 Add to Home Screen';
      }
    } else {
      if (subEl) subEl.textContent = 'Install on your phone for full-screen offline access';
      if (ctaEl) ctaEl.textContent = '📲 Install on Phone';
    }

    bar.style.display = 'flex';
  },

  dismissMobileInstallBar() {
    try {
      sessionStorage.setItem('jalnhs_dismiss_install_bar', '1');
    } catch (_) {}
    const bar = document.getElementById('mobileOneTapInstallBar');
    if (bar) bar.style.display = 'none';
  },

  async handleOneTapPhoneInstall() {
    if (this.mobileDrawerOpen) this.closeMobileDrawer();
    if (this.deferredInstallPrompt) {
      const triggered = await this.triggerNativeInstallPrompt();
      if (triggered) return;
    }
    this.openInstallAppModal('phone');
  },

  async handleInstallButtonClick() {
    if (this.mobileDrawerOpen) this.closeMobileDrawer();
    if (this.deferredInstallPrompt) {
      const triggered = await this.triggerNativeInstallPrompt();
      if (triggered) return;
    }
    this.openInstallAppModal('all');
  },

  async triggerNativeInstallPrompt() {
    const promptEvt = this.deferredInstallPrompt || (typeof window !== 'undefined' ? window.__jalEarlyInstallPrompt : null);
    if (!promptEvt) return false;
    try {
      promptEvt.prompt();
      const choice = await promptEvt.userChoice;
      this.deferredInstallPrompt = null;
      if (typeof window !== 'undefined') window.__jalEarlyInstallPrompt = null;
      this.updateInstallUiButtons();
      if (choice && choice.outcome === 'accepted') {
        this.isAppInstalled = true;
        this.updateInstallUiButtons();
        this.toast("📲 Installing JalNHS Teachers' Space on your device...");
        const modal = document.getElementById('modalInstallApp');
        if (modal && modal.classList.contains('open')) {
          this.renderInstallAppModal();
        }
        return true;
      }
    } catch (e) {
      console.warn('Install prompt error:', e);
    }
    return false;
  },

  detectDeviceInstallProfile() {
    const ua = (navigator.userAgent || '').toLowerCase();
    const isIpad = /ipad/.test(ua) || (navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1);
    const isIos = /iphone|ipad|ipod/.test(ua) || isIpad;
    const isAndroid = /android/.test(ua);
    const isIosChrome = isIos && /crios/.test(ua);
    const isIosInAppBrowser = isIos && /fban|fbav|instagram|line\/|viber|tiktok|messenger/.test(ua);
    const isIosSafari = isIos && /safari/.test(ua) && !isIosChrome && !/fxios|edgios|opios/.test(ua) && !isIosInAppBrowser;
    const isEdge = /edg\//.test(ua) || /edgios/.test(ua);
    const isChrome = (/chrome\//.test(ua) && !isEdge) || isIosChrome;
    const isHttpsOrLocalhost = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    return { isIos, isIpad, isIosSafari, isIosChrome, isIosInAppBrowser, isAndroid, isEdge, isChrome, isHttpsOrLocalhost };
  },

  getPhoneInstallUrl() {
    try {
      if (typeof location !== 'undefined' && location.origin && location.origin !== 'null' && /^https?:/i.test(location.protocol) && !/googleusercontent\.com|script\.google\.com/i.test(location.hostname)) {
        const cleanPath = (location.pathname || '/').replace(/index\.html$/, '');
        return `${location.origin}${cleanPath}?installApp=1`;
      }
      const Sync = typeof window !== 'undefined' ? window.JalSyncEngine : null;
      const sheetCfg = Sync && Sync.getSheetSyncConfig ? Sync.getSheetSyncConfig() : null;
      const gasExecUrl = (sheetCfg && sheetCfg.execUrl) || (typeof window !== 'undefined' && window.__JAL_GAS_EXEC_URL__) || '';
      if (gasExecUrl && /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(gasExecUrl)) {
        return gasExecUrl;
      }
      const pubUrl = typeof this.getPublicHostedUrl === 'function' ? this.getPublicHostedUrl() : '';
      if (pubUrl && /^https?:\/\//i.test(pubUrl)) {
        const clean = pubUrl.split('?')[0].split('#')[0];
        return `${clean}?installApp=1`;
      }
      if (this.syncLanInfo && this.syncLanInfo.primaryUrl) {
        return `${String(this.syncLanInfo.primaryUrl).replace(/\/$/, '')}/?installApp=1`;
      }
    } catch (_) {}
    return '';
  },

  async copyPhoneInstallLink() {
    const url = this.getPhoneInstallUrl();
    if (!url) {
      this.toast('⚠️ No reachable app link found yet.', 'error');
      return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        this.toast('📋 Copied 1-Tap Phone Install link! Send it to your phone.');
        return;
      }
    } catch (_) {}
    this.toast(`Install Link: ${url}`);
  },

  async sharePhoneInstallLink() {
    const url = this.getPhoneInstallUrl();
    if (!url) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: "JalNHS Teachers' Space",
          text: "Install JalNHS Teachers' Space on your phone (1-Tap App):",
          url
        });
        return;
      } catch (_) {}
    }
    await this.copyPhoneInstallLink();
  },

  openInstallAppModal(focusMode = 'all') {
    this._installModalFocus = focusMode || 'all';
    this.renderInstallAppModal();
    this.openModal('modalInstallApp');
  },

  renderInstallAppModal() {
    const body = document.getElementById('installAppModalBody');
    if (!body) return;
    const prof = this.detectDeviceInstallProfile();
    const isPhone = prof.isAndroid || prof.isIos;
    const installUrl = this.getPhoneInstallUrl();
    const Qr = typeof window !== 'undefined' ? window.JalQrGenerator : null;

    let phoneQrSvg = '';
    if (Qr && installUrl) {
      try {
        phoneQrSvg = Qr.toSvg(installUrl, 168);
      } catch (_) {
        phoneQrSvg = '';
      }
    }

    let heroHtml = '';
    const isOfflineFile = typeof window !== 'undefined' && (window.__JAL_OFFLINE_STANDALONE__ || (typeof location !== 'undefined' && location.protocol === 'file:'));
    const isGasMode = typeof window !== 'undefined' && !!(window.__JAL_GAS_RUNTIME__ || (window.JalSyncEngine && window.JalSyncEngine.isGoogleAppsScriptRuntime && window.JalSyncEngine.isGoogleAppsScriptRuntime()));
    if (isOfflineFile) {
      heroHtml = `
        <div class="install-hero-banner">
          <div>
            <div style="font-weight:900;font-size:16px;color:#065F46;">✅ Running Standalone Offline App!</div>
            <div style="font-size:13px;color:#047857;margin-top:3px;">You can open this saved file anytime on your Desktop or Phone <strong>even without internet</strong>. All edits automatically sync to your school’s Google Sheet when you go back online!</div>
          </div>
        </div>
      `;
    } else if (this.isAppInstalled) {
      heroHtml = `
        <div class="install-hero-banner">
          <div>
            <div style="font-weight:900;font-size:16px;color:#065F46;">✅ Installed on This Device!</div>
            <div style="font-size:13px;color:#047857;margin-top:3px;"><strong>JalNHS Teachers' Space</strong> is running as a standalone app. You can also download the offline app file or scan the QR code below for another device.</div>
          </div>
        </div>
      `;
    } else if (this.deferredInstallPrompt) {
      heroHtml = `
        <div class="install-hero-banner">
          <div>
            <div style="font-weight:900;font-size:16px;color:#065F46;">⚡ Ready for 1-Tap Installation!</div>
            <div style="font-size:13px;color:#047857;margin-top:3px;">Tap the button to install <strong>JalNHS Teachers' Space</strong> directly onto your ${isPhone ? 'phone Home Screen' : 'device'} with offline access.</div>
          </div>
          <button type="button" class="btn btn-primary" style="background:#059669;border-color:#047857;white-space:nowrap;font-size:14px;padding:10px 18px;" onclick="app.triggerNativeInstallPrompt()">📲 1-Tap Install Now</button>
        </div>
      `;
    } else {
      heroHtml = `
        <div class="install-hero-banner" style="background:linear-gradient(135deg,#ECFDF5 0%,#E0F2FE 100%);border-color:#34D399;">
          <div>
            <div style="font-weight:900;font-size:16px;color:#065F46;">📥 Install / Save Offline App (Desktop &amp; Phone)</div>
            <div style="font-size:13px;color:#0F766E;margin-top:3px;">${isGasMode ? 'Download a single self-contained offline app file with your school’s <strong>Google Sheet Auto-Sync</strong> already built in — works 100% offline on Desktop &amp; Phone!' : 'Save the offline app file on your Desktop or Phone, or add this page to your Home Screen — your Teacher Access Code syncs seamlessly with Google Sheets!'}</div>
          </div>
          <button type="button" class="btn btn-primary" style="background:#0D9488;border-color:#0F766E;white-space:nowrap;font-size:13.5px;padding:10px 16px;" onclick="app.downloadOfflineAppFile()">📥 Download Offline App</button>
        </div>
      `;
    }

    const phoneQrSection = installUrl ? `
      <div class="phone-install-qr-panel">
        <div class="phone-install-qr-box">
          ${phoneQrSvg ? `<div class="sync-qr-svg-wrap">${phoneQrSvg}</div>` : '<div style="padding:18px;font-size:12px;color:#64748B;">QR Ready</div>'}
        </div>
        <div class="phone-install-qr-info">
          <div style="font-weight:900;font-size:14.5px;color:var(--text-main);margin-bottom:4px;">📱 Install on a Phone via QR Code (1-Tap)</div>
          <div style="font-size:12.5px;color:var(--text-muted);line-height:1.45;margin-bottom:10px;">
            1. Point your Android or iPhone Camera at this QR code.<br/>
            2. Open the link on your phone — the <strong>1-Tap Install</strong> button pops up right away.<br/>
            3. Tap <strong>Install</strong> to place the app icon on your Home Screen!
          </div>
          <div style="font-family:var(--font-mono);font-size:11.5px;padding:6px 10px;border-radius:8px;background:rgba(148,163,184,0.12);color:var(--text-main);word-break:break-all;margin-bottom:10px;">
            ${this.escape(installUrl)}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="app.copyPhoneInstallLink()">📋 Copy Install Link</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="app.sharePhoneInstallLink()">📤 Share to Phone</button>
          </div>
        </div>
      </div>
    ` : '';

    const lanTip = !prof.isHttpsOrLocalhost ? `
      <div style="background:#FFFBEB;border:1.5px solid #FDE68A;border-radius:14px;padding:12px 14px;margin-bottom:14px;font-size:12.5px;color:#92400E;">
        <strong>💡 Local Wi-Fi Note:</strong> Your phone opened this via a local Wi-Fi IP (<code>${this.escape(location.origin)}</code>). For instant 1-tap Chrome install prompt on Android, deploy the ZIP over HTTPS (e.g. Netlify Drop) — or tap your phone browser menu → <strong>Add to Home screen</strong> right now!
      </div>
    ` : '';

    const appleShareSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>';
    const appleAddSvg = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;"><rect x="3" y="3" width="18" height="18" rx="4"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>';

    const iosSpotlightHtml = (prof.isIos && !this.isAppInstalled) ? `
      <div class="ios-install-spotlight">
        <div class="ios-install-spotlight-head">
          <img src="./icon-192.png" alt="JalNHS Space" style="width:44px;height:44px;border-radius:11px;border:1px solid rgba(15,23,42,0.1);" />
          <div>
            <div style="font-weight:900;font-size:15px;color:#0F172A;">🍎 Add to Your ${prof.isIpad ? 'iPad' : 'iPhone'} Home Screen</div>
            <div style="font-size:12.5px;color:#475569;">Installs as a full-screen iOS app with offline support — no App Store needed.</div>
          </div>
        </div>

        ${prof.isIosInAppBrowser ? `
          <div class="ios-inapp-alert">
            <div><strong>⚠️ Opened inside an in-app browser (Messenger / Facebook / etc.)</strong></div>
            <div style="margin-top:4px;">Apple only allows installing Home Screen apps from <strong>Safari</strong> or <strong>Chrome</strong>. Tap the <strong>⋯ / Safari</strong> icon to open in Safari, or copy the link below:</div>
            <div style="margin-top:8px;">
              <button type="button" class="btn btn-primary btn-sm" onclick="app.copyPhoneInstallLink()">📋 Copy Link to Open in Safari</button>
            </div>
          </div>
        ` : `
          <div class="ios-step-list">
            <div class="ios-step-row">
              <span class="ios-step-num">1</span>
              <div class="ios-step-copy">
                Tap the <span class="ios-icon-pill">${appleShareSvg} Share</span> button at the <strong>${(prof.isIpad || prof.isIosChrome) ? 'top-right of the address bar' : 'bottom-center of Safari'}</strong>.
              </div>
            </div>
            <div class="ios-step-row">
              <span class="ios-step-num">2</span>
              <div class="ios-step-copy">
                Scroll down the sheet and tap <span class="ios-icon-pill">${appleAddSvg} Add to Home Screen</span>.
              </div>
            </div>
            <div class="ios-step-row">
              <span class="ios-step-num">3</span>
              <div class="ios-step-copy">
                Tap <strong>Add</strong> in the top-right corner — <strong>JalNHS Space</strong> will appear right on your Home Screen!
              </div>
            </div>
          </div>
          ${(!prof.isIpad && !prof.isIosChrome) ? `
            <div class="ios-safari-share-pointer">
              <span>Look at Safari’s bottom toolbar right below</span>
              <span class="ios-pointer-arrow">↓</span>
            </div>
          ` : ''}
        `}
      </div>
    ` : '';

    body.innerHTML = `
      ${heroHtml}
      ${iosSpotlightHtml}
      ${phoneQrSection}
      ${lanTip}
      <div class="install-steps-grid">
        <div class="install-step-card ${prof.isAndroid ? 'is-highlighted' : ''}">
          <div style="font-weight:900;font-size:14px;color:#1E293B;margin-bottom:6px;">🤖 Android Phone (Chrome / Edge)</div>
          <ol style="padding-left:18px;margin:0;">
            <li>Tap <strong>📲 1-Tap Install</strong> on the bottom bar (or tap <strong>⋮ Menu</strong> top-right).</li>
            <li>Tap <strong>Install app</strong> (or <em>Add to Home screen</em>).</li>
            <li>Tap <strong>Install</strong> — the JalNHS app icon appears right on your Home Screen!</li>
          </ol>
        </div>

        <div class="install-step-card ${prof.isIos ? 'is-highlighted' : ''}">
          <div style="font-weight:900;font-size:14px;color:#1E293B;margin-bottom:6px;">🍎 iPhone / iPad (Safari &amp; Chrome)</div>
          <ol style="padding-left:18px;margin:0;">
            <li>Open this link in <strong>Safari</strong> (or Chrome on iOS 16.4+) and tap <strong>Share (${appleShareSvg})</strong>.</li>
            <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
            <li>Tap <strong>Add</strong> in the top-right corner for full-screen standalone mode!</li>
          </ol>
        </div>

        <div class="install-step-card ${(!prof.isAndroid && !prof.isIos) ? 'is-highlighted' : ''}">
          <div style="font-weight:900;font-size:14px;color:#1E293B;margin-bottom:6px;">💻 Windows / Mac (Chrome / Edge)</div>
          <ol style="padding-left:18px;margin:0;">
            <li>Click <strong>📲 Install App</strong> above, or click the <strong>Install (⊕)</strong> icon in the address bar.</li>
            <li>Choose <strong>Install JalNHS Teachers' Space</strong>.</li>
            <li>Creates a Desktop &amp; Start Menu shortcut automatically!</li>
          </ol>
        </div>
      </div>

      <div style="margin-top:16px;padding:12px 14px;background:#F8FAFC;border:1.5px solid #E2E8F0;border-radius:14px;font-size:12.5px;color:#475569;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <span>💡 Want to sync your sections &amp; grades between laptop and phone?</span>
        <button type="button" class="btn btn-sm sync-phone-btn" onclick="app.closeModal('modalInstallApp'); app.openPhoneSyncModal();">📱 Open Phone Sync</button>
      </div>
    `;
  },

  // ==========================================================
  // LAPTOP <-> PHONE PROGRESS SYNC (1-TAP CONNECT & QR CODE)
  // ==========================================================
  async setupSyncAndQueryParams() {
    const Sync = window.JalSyncEngine;
    if (!Sync) return;
    this.syncPairState = Sync.getSavedPair();
    this.updateSyncUiBadges();

    // Probe local /api/sync/info ONLY on localhost/LAN origins (never trigger 404s on Netlify)
    if (this.isLikelyLocalServerOrigin()) {
      try {
        const info = await Sync.fetchLanInfo();
        if (info && info.ok) {
          this.syncLanInfo = info;
          this.syncLanAvailable = true;
          this.hasLocalServerApi = true;
        }
      } catch (_) {
        this.syncLanAvailable = false;
        this.syncLanInfo = null;
      }
    } else {
      this.syncLanAvailable = false;
      this.syncLanInfo = null;
    }

    // Handle QR scan query parameters (?lanPair=1&code=123456 or ?cloudPair=123456)
    try {
      const params = new URLSearchParams(window.location.search);
      const lanPair = params.get('lanPair');
      const lanCode = params.get('code');
      const cloudPair = params.get('cloudPair');

      if (lanPair && lanCode) {
        history.replaceState({}, document.title, window.location.pathname);
        await this.connectFromScannedLink('lan', lanCode);
      } else if (cloudPair) {
        history.replaceState({}, document.title, window.location.pathname);
        await this.connectFromScannedLink('cloud', cloudPair);
      }
    } catch (e) {
      console.warn('Sync URL param check error:', e);
    }

    if (typeof this.initGoogleSheetSync === 'function') {
      await this.initGoogleSheetSync();
    }
  },

  updateSyncUiBadges() {
    const Sync = window.JalSyncEngine;
    const sheetCfg = Sync && Sync.getSheetSyncConfig ? Sync.getSheetSyncConfig() : null;
    if (sheetCfg && (sheetCfg.apiUrl || sheetCfg.isNativeGas)) {
      if (this.updateGoogleSheetSyncBadges) this.updateGoogleSheetSyncBadges();
      return;
    }
    const pair = this.syncPairState || (Sync ? Sync.getSavedPair() : null);
    this.syncPairState = pair;
    const topBtn = document.getElementById('topbarSyncPhoneBtn');
    const sideBadge = document.getElementById('badge-phone-sync');

    if (pair && (pair.cloudCode || pair.lanCode)) {
      if (topBtn) {
        topBtn.classList.add('is-paired');
        topBtn.textContent = '🔄 1-Tap Sync';
        topBtn.title = `Paired (${pair.mode === 'lan' ? 'Wi-Fi' : 'Code ' + pair.cloudCode}) — click to sync with your other device`;
      }
      if (sideBadge) {
        sideBadge.textContent = pair.mode === 'lan' ? 'Wi-Fi Ready' : (pair.cloudCode || 'Paired');
        sideBadge.style.background = '#059669';
      }
    } else {
      if (topBtn) {
        topBtn.classList.remove('is-paired');
        topBtn.textContent = '📱 Phone Sync';
      }
      if (sideBadge) {
        sideBadge.textContent = 'QR / 1-Tap';
        sideBadge.style.background = '#0EA5E9';
      }
    }
  },

  async connectFromScannedLink(mode, code) {
    const Sync = window.JalSyncEngine;
    if (!Sync) return;
    this.syncModalTab = 'receive';
    this.syncChannelMode = mode;
    this.syncStatusMessage = '⏳ Connecting and downloading latest teacher progress...';
    this.openModal('modalPhoneSync');
    this.renderPhoneSyncModal();

    try {
      if (mode === 'lan') {
        await Sync.verifyLanPairCode(window.location.origin, code);
        this.syncPairState = Sync.savePair({
          mode: 'lan',
          lanUrl: window.location.origin,
          lanCode: code
        });
        this.updateSyncUiBadges();
        const incoming = await Sync.pullFromLan(window.location.origin, code);
        this.syncPendingIncoming = incoming;
        this.syncStatusMessage = '✅ Connected via Same Wi-Fi! Tap "Smart Merge" below to apply.';
      } else {
        const cleanCode = Sync.formatCloudCode(code) || String(code).trim();
        this.syncPairState = Sync.savePair({
          mode: 'cloud',
          cloudCode: cleanCode
        });
        this.updateSyncUiBadges();
        const incoming = await Sync.pullFromCloudRoom(cleanCode);
        this.syncPendingIncoming = incoming;
        this.syncStatusMessage = '✅ Downloaded encrypted snapshot from Cloud Sync! Tap "Smart Merge" below to apply.';
      }
    } catch (err) {
      this.syncStatusMessage = '⚠️ ' + (err && err.message ? err.message : 'Unable to fetch sync data yet.');
    }
    this.renderPhoneSyncModal();
  },

  async openPhoneSyncModal(defaultTab = null) {
    const Sync = window.JalSyncEngine;
    if (!Sync) return;
    this.syncPairState = Sync.getSavedPair();

    if (defaultTab) {
      this.syncModalTab = defaultTab;
    } else if (!this.syncModalTab) {
      this.syncModalTab = 'send';
    }

    // Refresh LAN info ONLY on localhost/LAN origins
    if (this.isLikelyLocalServerOrigin()) {
      try {
        const info = await Sync.fetchLanInfo();
        if (info && info.ok) {
          this.syncLanInfo = info;
          this.syncLanAvailable = true;
          this.hasLocalServerApi = true;
        }
      } catch (_) {
        this.syncLanAvailable = false;
      }
    } else {
      this.syncLanAvailable = false;
    }

    // Auto-select initial channel
    if (this.syncChannelMode === 'auto') {
      if (this.syncPairState && this.syncPairState.mode) {
        this.syncChannelMode = this.syncPairState.mode;
      } else {
        this.syncChannelMode = this.syncLanAvailable ? 'lan' : 'cloud';
      }
    }

    // Ensure current device has a high-entropy 12-char Cloud Connect Code ready
    if (!this.syncPairState || !this.syncPairState.cloudCode) {
      this.syncPairState = Sync.savePair({
        cloudCode: Sync.generateCloudConnectCode(),
        mode: this.syncChannelMode
      });
    }

    // Ensure latest local data is saved to server DB if on localhost/server
    if (this.syncLanAvailable) {
      this.syncToServer();
    }

    this.updateSyncUiBadges();
    this.renderPhoneSyncModal();
    this.openModal('modalPhoneSync');
  },

  closePhoneSyncModal() {
    this.stopQrCameraScanner();
    this.closeModal('modalPhoneSync');
  },

  setSyncModalTab(tab) {
    if (tab !== 'receive') this.stopQrCameraScanner();
    this.syncModalTab = tab;
    this.syncStatusMessage = '';
    this.renderPhoneSyncModal();
  },

  setSyncChannelMode(mode) {
    this.syncChannelMode = mode;
    const Sync = window.JalSyncEngine;
    if (Sync) {
      this.syncPairState = Sync.savePair({ mode });
      this.updateSyncUiBadges();
    }
    this.syncStatusMessage = '';
    this.renderPhoneSyncModal();
  },

  getPublicHostedUrl() {
    try {
      if (window.location.protocol === 'https:' || (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1' && this.syncChannelMode === 'cloud')) {
        return window.location.origin + window.location.pathname;
      }
      const saved = localStorage.getItem('jalnhs_public_app_url') || '';
      return saved.trim();
    } catch (_) {
      return '';
    }
  },

  savePublicHostedUrl(urlVal) {
    try {
      localStorage.setItem('jalnhs_public_app_url', String(urlVal || '').trim());
    } catch (_) {}
    this.renderPhoneSyncModal();
  },

  async regenerateConnectCode() {
    const Sync = window.JalSyncEngine;
    if (!Sync) return;
    if (this.syncChannelMode === 'lan' && this.syncLanAvailable) {
      try {
        const res = await Sync.rotateLanPairCode();
        this.syncLanInfo = await Sync.fetchLanInfo();
        this.syncPairState = Sync.savePair({ lanCode: res.pairCode, mode: 'lan' });
        this.toast('🔑 Generated new Wi-Fi Connect Code: ' + res.pairCode);
      } catch (e) {
        this.toast('⚠️ ' + e.message);
      }
    } else {
      const newCode = Sync.generateCloudConnectCode();
      this.syncPairState = Sync.savePair({ cloudCode: newCode, mode: 'cloud' });
      this.toast('🔑 Generated new secure Cloud Sync Code: ' + newCode);
    }
    this.updateSyncUiBadges();
    this.renderPhoneSyncModal();
  },

  async pushSyncNow(includeImages = false) {
    const Sync = window.JalSyncEngine;
    if (!Sync || this.syncIsBusy) return;
    this.syncIsBusy = true;
    this.syncStatusMessage = '⏳ Packaging & encrypting your latest progress...';
    this.renderPhoneSyncModal();

    try {
      this.data.lastUpdated = new Date().toISOString();
      this.saveData(false);

      if (this.syncChannelMode === 'lan' && this.syncLanAvailable) {
        const lanCode = (this.syncLanInfo && this.syncLanInfo.pairCode) || (this.syncPairState && this.syncPairState.lanCode) || '';
        await Sync.pushToLan(window.location.origin, this.data, lanCode);
        const info = await Sync.fetchLanInfo();
        this.syncLanInfo = info;
        const resolvedCode = info.pairCode || lanCode;
        this.syncPairState = Sync.savePair({
          mode: 'lan',
          lanUrl: window.location.origin,
          lanCode: resolvedCode,
          lastSyncedAt: new Date().toISOString()
        });
        this.syncStatusMessage = `✅ Sent to Laptop/Wi-Fi Server! On your phone, scan the QR code or enter code ${resolvedCode}.`;
        this.toast('✅ Progress ready on Wi-Fi Sync!');
      } else {
        const code = (this.syncPairState && this.syncPairState.cloudCode) || Sync.generateCloudConnectCode();
        const result = await Sync.pushToCloudRoom(code, this.data, {
          includeImages: !!includeImages || !!this.syncIncludeImages,
          deviceName: this.isMobileViewport() ? 'Phone' : 'Laptop'
        });
        this.syncPairState = Sync.savePair({
          mode: 'cloud',
          cloudCode: result.code || code,
          lastSyncedAt: new Date().toISOString()
        });
        const imgNote = result.strippedImagesCount > 0
          ? ` (${result.strippedImagesCount} heavy OMR photo previews skipped to sync fast; all scores kept!)`
          : '';
        this.syncStatusMessage = `✅ Uploaded AES-encrypted snapshot (${result.compressedKB} KB) to Code ${result.code || code}!${imgNote}`;
        this.toast(`✅ Synced securely (${result.compressedKB} KB)!`);
      }
    } catch (err) {
      this.syncStatusMessage = '❌ ' + (err && err.message ? err.message : 'Sync push failed.');
    } finally {
      this.syncIsBusy = false;
      this.updateSyncUiBadges();
      this.renderPhoneSyncModal();
    }
  },

  async pullWithCode(manualCodeInput = null) {
    const Sync = window.JalSyncEngine;
    if (!Sync || this.syncIsBusy) return;
    const rawInput = manualCodeInput !== null
      ? manualCodeInput
      : ((document.getElementById('syncConnectCodeInput') && document.getElementById('syncConnectCodeInput').value) || '');
    const code6 = Sync.normalizeCode6(rawInput);
    const cloudToken = Sync.normalizeCloudCode(rawInput);

    if (cloudToken.length < 6) {
      this.toast('⚠️ Please enter the Sync Connect Code.');
      return;
    }

    this.syncIsBusy = true;
    this.syncStatusMessage = '⏳ Looking up Connect Code & decrypting...';
    this.renderPhoneSyncModal();

    try {
      let incoming = null;
      if (this.syncChannelMode === 'lan' && this.syncLanAvailable && code6.length === 6) {
        await Sync.verifyLanPairCode(window.location.origin, code6);
        this.syncPairState = Sync.savePair({
          mode: 'lan',
          lanUrl: window.location.origin,
          lanCode: code6
        });
        incoming = await Sync.pullFromLan(window.location.origin, code6);
      } else {
        const formatted = Sync.formatCloudCode(cloudToken);
        this.syncPairState = Sync.savePair({
          mode: 'cloud',
          cloudCode: formatted
        });
        incoming = await Sync.pullFromCloudRoom(formatted);
      }

      this.syncPendingIncoming = incoming;
      this.syncStatusMessage = `✅ Found snapshot from ${incoming.from || 'Other Device'}! Review & tap Smart Merge below.`;
    } catch (err) {
      let recovered = false;
      if (this.syncChannelMode === 'lan' && !this.syncLanAvailable && cloudToken.length >= 6) {
        try {
          const formatted = Sync.formatCloudCode(cloudToken);
          const inc = await Sync.pullFromCloudRoom(formatted);
          this.syncChannelMode = 'cloud';
          this.syncPairState = Sync.savePair({ mode: 'cloud', cloudCode: formatted });
          this.syncPendingIncoming = inc;
          this.syncStatusMessage = `✅ Found Cloud Sync snapshot! Review & tap Smart Merge below.`;
          recovered = true;
        } catch (_) {}
      }
      if (!recovered) {
        this.syncStatusMessage = '❌ ' + (err && err.message ? err.message : 'Unable to connect with that code.');
      }
    } finally {
      this.syncIsBusy = false;
      this.updateSyncUiBadges();
      this.renderPhoneSyncModal();
    }
  },

  async oneTapTwoWaySync() {
    const Sync = window.JalSyncEngine;
    if (!Sync || this.syncIsBusy) return;
    const pair = this.syncPairState || Sync.getSavedPair();
    if (!pair) {
      this.toast('Pair a device with QR or Connect Code first.');
      return;
    }

    this.syncIsBusy = true;
    this.syncStatusMessage = '🔄 Running 1-Tap Two-Way Sync (Pull → Smart Merge → Push)...';
    this.renderPhoneSyncModal();

    try {
      const useLan = pair.mode === 'lan' && this.syncLanAvailable;
      let mergedData = this.data;

      if (useLan) {
        const lanCode = pair.lanCode || (this.syncLanInfo && this.syncLanInfo.pairCode) || '';
        try {
          const inc = await Sync.pullFromLan(window.location.origin, lanCode);
          if (inc && inc.data) {
            mergedData = Sync.mergeTeacherData(this.data, inc.data);
          }
        } catch (_) {}
        this.applySyncedDataset(mergedData, false);
        await Sync.pushToLan(window.location.origin, this.data, lanCode);
        this.syncPairState = Sync.savePair({ lastSyncedAt: new Date().toISOString() });
        this.syncStatusMessage = '✅ Two-Way Wi-Fi Sync Complete! Both devices now match.';
      } else {
        const code = pair.cloudCode;
        if (!code) throw new Error('No paired Cloud Connect Code saved.');
        try {
          const inc = await Sync.pullFromCloudRoom(code);
          if (inc && inc.data) {
            mergedData = Sync.mergeTeacherData(this.data, inc.data);
          }
        } catch (_) {
          // If room has no previous push yet, push current device data right away
        }
        this.applySyncedDataset(mergedData, false);
        const res = await Sync.pushToCloudRoom(code, this.data, {
          includeImages: !!this.syncIncludeImages,
          deviceName: this.isMobileViewport() ? 'Phone' : 'Laptop'
        });
        this.syncPairState = Sync.savePair({ lastSyncedAt: new Date().toISOString() });
        this.syncStatusMessage = `✅ Two-Way Cloud Sync Complete (${res.compressedKB} KB)! Both Laptop & Phone are up to date.`;
      }
      this.toast('🔄 1-Tap Sync Complete!');
    } catch (err) {
      this.syncStatusMessage = '❌ ' + (err && err.message ? err.message : 'Two-way sync failed.');
    } finally {
      this.syncIsBusy = false;
      this.updateSyncUiBadges();
      this.renderPhoneSyncModal();
    }
  },

  applyPendingIncomingSync(strategy = 'merge') {
    const Sync = window.JalSyncEngine;
    if (!Sync || !this.syncPendingIncoming || !this.syncPendingIncoming.data) return;
    const incomingData = this.syncPendingIncoming.data;
    const finalData = strategy === 'replace'
      ? JSON.parse(JSON.stringify(incomingData))
      : Sync.mergeTeacherData(this.data, incomingData);

    this.applySyncedDataset(finalData, true);
    this.syncPendingIncoming = null;
    this.syncPairState = Sync.savePair({ lastSyncedAt: new Date().toISOString() });
    this.updateSyncUiBadges();
    this.syncStatusMessage = strategy === 'replace'
      ? '✅ Device progress replaced with synced snapshot!'
      : '✅ Smart Merged successfully! Latest grades, attendance, lesson logs & scans combined.';
    this.renderPhoneSyncModal();
  },

  applySyncedDataset(newData, showToast = true) {
    this.data = newData;
    this.ensureBite2Data();
    this.ensureKeyStageAndSf1Data();
    this.ensureBite4Data();
    this.ensureBite5Data();
    this.ensureExamAndScannerData();
    this.ensureLessonLogData();
    if (this.ensureToolkitData) this.ensureToolkitData();
    this.saveData(false);
    this.renderSidebarBadges();
    this.render();
    if (showToast) {
      this.toast("✅ Progress synced & saved on this device!");
    }
  },

  unpairSyncDevice() {
    const Sync = window.JalSyncEngine;
    if (Sync) Sync.clearSavedPair();
    this.syncPairState = null;
    this.syncPendingIncoming = null;
    this.syncStatusMessage = 'Disconnected pairing on this device. You can pair anytime.';
    this.updateSyncUiBadges();
    this.renderPhoneSyncModal();
  },

  isMobileViewport() {
    return typeof window !== 'undefined' && window.innerWidth <= 768;
  },

  async startQrCameraScanner() {
    this.stopQrCameraScanner();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.syncStatusMessage = '⚠️ Camera access is unavailable here. Use the 6-digit Connect Code or scan with your phone camera app!';
      this.renderPhoneSyncModal();
      return;
    }
    if (typeof window.BarcodeDetector !== 'function') {
      this.syncStatusMessage = 'ℹ️ Live in-app QR scanning requires Android Chrome/Edge over HTTPS. Simply point your phone\'s normal Camera app at the laptop QR code, or enter the 6-digit code above!';
      this.renderPhoneSyncModal();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      this.syncQrVideoStream = stream;
      this.renderPhoneSyncModal();

      const video = document.getElementById('syncQrCameraVideo');
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const scanTick = async () => {
        if (!this.syncQrVideoStream || !video) return;
        try {
          if (video.readyState >= 2) {
            const codes = await detector.detect(video);
            if (codes && codes.length > 0 && codes[0].rawValue) {
              this.stopQrCameraScanner();
              await this.handleScannedQrString(codes[0].rawValue);
              return;
            }
          }
        } catch (_) {}
        if (this.syncQrVideoStream) {
          this.syncQrScanTimer = setTimeout(scanTick, 320);
        }
      };
      this.syncQrScanTimer = setTimeout(scanTick, 350);
    } catch (err) {
      this.stopQrCameraScanner();
      this.syncStatusMessage = '⚠️ Camera blocked or unavailable (' + (err && err.message ? err.message : 'permission denied') + '). Enter the 6-digit code above instead.';
      this.renderPhoneSyncModal();
    }
  },

  stopQrCameraScanner() {
    if (this.syncQrScanTimer) {
      clearTimeout(this.syncQrScanTimer);
      this.syncQrScanTimer = null;
    }
    if (this.syncQrVideoStream) {
      try {
        this.syncQrVideoStream.getTracks().forEach(t => t.stop());
      } catch (_) {}
      this.syncQrVideoStream = null;
    }
  },

  async handleScannedQrString(raw) {
    const val = String(raw || '').trim();
    const Sync = window.JalSyncEngine;
    if (!Sync) return;

    // Supports URLs (?cloudPair=... or ?lanPair=1&code=...) OR direct token JALNHS_CLOUD:...
    if (val.startsWith('JALNHS_CLOUD:')) {
      const token = Sync.normalizeCloudCode(val.slice('JALNHS_CLOUD:'.length));
      await this.connectFromScannedLink('cloud', Sync.formatCloudCode(token));
      return;
    }
    try {
      const parsed = new URL(val);
      const cp = parsed.searchParams.get('cloudPair');
      const lp = parsed.searchParams.get('lanPair');
      const lc = parsed.searchParams.get('code');
      if (cp) {
        await this.connectFromScannedLink('cloud', cp);
        return;
      }
      if (lp && lc) {
        if (parsed.origin !== window.location.origin) {
          this.syncPairState = Sync.savePair({ mode: 'lan', lanUrl: parsed.origin, lanCode: lc });
          const inc = await Sync.pullFromLan(parsed.origin, lc);
          this.syncPendingIncoming = inc;
          this.syncStatusMessage = '✅ Connected to Laptop over Wi-Fi! Tap Smart Merge below.';
          this.renderPhoneSyncModal();
          return;
        }
        await this.connectFromScannedLink('lan', lc);
        return;
      }
    } catch (_) {}

    const token = Sync.normalizeCloudCode(val);
    if (token.length >= 6) {
      await this.pullWithCode(token);
    } else {
      this.toast('⚠️ Unrecognized QR code. Scan the QR shown in Phone Sync.');
    }
  },

  renderPhoneSyncModal() {
    const body = document.getElementById('phoneSyncModalBody');
    if (!body || !window.JalSyncEngine) return;
    const Sync = window.JalSyncEngine;
    const Qr = window.JalQrGenerator;
    const pair = this.syncPairState || Sync.getSavedPair() || {};
    const mySummary = Sync.summarizeTeacherData(this.data);
    const activeCode = (this.syncChannelMode === 'lan' && this.syncLanInfo)
      ? this.syncLanInfo.pairCode
      : (pair.cloudCode || '------');

    // Compute QR Payload String
    let qrPayload = '';
    let qrHint = '';
    if (this.syncChannelMode === 'lan' && this.syncLanAvailable && this.syncLanInfo) {
      qrPayload = `${this.syncLanInfo.primaryUrl}/?lanPair=1&code=${this.syncLanInfo.pairCode}`;
      qrHint = `Opens ${this.syncLanInfo.primaryUrl} on your phone (must be on the same Wi-Fi network as this laptop).`;
    } else {
      const pubUrl = this.getPublicHostedUrl();
      if (pubUrl) {
        const cleanBase = pubUrl.split('?')[0].split('#')[0];
        qrPayload = `${cleanBase}?cloudPair=${activeCode}`;
        qrHint = `Scan with your phone's Camera app to open ${cleanBase} and connect automatically.`;
      } else {
        qrPayload = `JALNHS_CLOUD:${activeCode}`;
        qrHint = `Open JalNHS Teachers' Space on your phone, tap Phone Sync → Receive, then scan this QR or type ${activeCode}.`;
      }
    }

    let qrSvg = '<div style="padding:20px;color:#64748B;">QR Ready</div>';
    if (Qr && qrPayload) {
      try {
        qrSvg = Qr.toSvg(qrPayload, 190);
      } catch (e) {
        qrSvg = `<div style="color:#DC2626;font-size:12px;">QR error: ${this.escape(e.message)}</div>`;
      }
    }

    const incoming = this.syncPendingIncoming;
    const incomingBanner = incoming ? `
      <div class="sync-incoming-banner">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-weight:900;font-size:15px;color:#065F46;">📦 Synced Progress Ready from ${this.escape(incoming.from || 'Other Device')}!</div>
            <div style="font-size:13px;color:#047857;margin-top:4px;">
              <strong>${incoming.summary.sections}</strong> sections •
              <strong>${incoming.summary.learners}</strong> learners •
              <strong>${incoming.summary.classrooms}</strong> classes •
              <strong>${incoming.summary.exams}</strong> Yes-Assess exams •
              <strong>${incoming.summary.lessonLogs}</strong> lesson logs
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" style="background:#059669;border-color:#047857;" onclick="app.applyPendingIncomingSync('merge')">✨ Smart Merge (Keep Latest)</button>
            <button class="btn btn-outline btn-sm" style="border-color:#0EA5E9;color:#0369A1;" onclick="app.applyPendingIncomingSync('replace')">📥 Replace All With Incoming</button>
          </div>
        </div>
      </div>
    ` : '';

    const quickPairedBar = (pair && (pair.cloudCode || pair.lanCode)) ? `
      <div class="sync-status-card" style="background:#EFF6FF;border-color:#93C5FD;margin-bottom:14px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <div>
          <div style="font-weight:800;color:#1E3A8A;font-size:13px;">
            🔗 Paired Mode: ${pair.mode === 'lan' ? '📶 Same Wi-Fi LAN' : '☁️ Encrypted Cloud Code ' + this.escape(pair.cloudCode || '')}
          </div>
          <div style="font-size:12px;color:#3B82F6;">
            ${pair.lastSyncedAt ? 'Last synced: ' + new Date(pair.lastSyncedAt).toLocaleString() : 'Ready for 1-Tap Sync anytime'}
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-sm sync-phone-btn" ${this.syncIsBusy ? 'disabled' : ''} onclick="app.oneTapTwoWaySync()">🔄 1-Tap Sync Both Ways</button>
          <button class="btn btn-outline btn-sm" onclick="app.unpairSyncDevice()" title="Clear saved pairing on this device">Unpair</button>
        </div>
      </div>
    ` : '';

    const statusBar = this.syncStatusMessage ? `
      <div class="sync-status-card" style="margin-bottom:14px;background:#FFFBEB;border-color:#FDE68A;color:#92400E;font-weight:700;">
        ${this.escape(this.syncStatusMessage)}
      </div>
    ` : '';

    let tabBody = '';
    if (this.syncModalTab === 'send') {
      const publicUrlBox = (this.syncChannelMode === 'cloud' && window.location.protocol !== 'https:') ? `
        <div style="margin-top:12px;padding:10px 12px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:12px;font-size:12px;">
          <label style="font-weight:800;color:#334155;display:block;margin-bottom:4px;">🌐 Optional: Your Hosted App URL (so phone Camera QR opens the link automatically)</label>
          <div style="display:flex;gap:6px;">
            <input type="url" id="syncPublicUrlInput" class="form-input" style="padding:6px 10px;font-size:12px;" placeholder="https://your-app.netlify.app/" value="${this.escape(this.getPublicHostedUrl())}" />
            <button class="btn btn-outline btn-sm" onclick="app.savePublicHostedUrl(document.getElementById('syncPublicUrlInput').value)">Save URL</button>
          </div>
        </div>
      ` : '';

      tabBody = `
        <div class="sync-two-col">
          <div class="sync-qr-card">
            <div style="font-weight:900;font-size:13px;color:#1E3A8A;margin-bottom:8px;">Scan QR on Phone</div>
            <div class="sync-qr-svg-wrap">${qrSvg}</div>
            <div style="font-size:11.5px;color:#475569;margin-top:8px;line-height:1.4;">${this.escape(qrHint)}</div>
          </div>

          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="sync-code-box">
              <div style="font-size:12px;font-weight:800;color:#1D4ED8;text-transform:uppercase;letter-spacing:0.6px;">1-Tap Connect Code</div>
              <div class="sync-code-digits" style="font-size:${String(activeCode).length > 8 ? '22px' : '28px'};">${this.escape(activeCode)}</div>
              <div style="font-size:12px;color:#3B82F6;">Enter this encrypted Connect Code on your phone if you prefer not to scan QR</div>
              <div style="margin-top:8px;">
                <button class="btn btn-outline btn-sm" onclick="app.regenerateConnectCode()">🔄 New Code</button>
              </div>
            </div>

            <div class="sync-status-card">
              <div style="font-weight:800;color:#0F172A;margin-bottom:4px;">Current Device Snapshot Ready to Send:</div>
              <div>📚 ${mySummary.sections} Sections • 👨‍🎓 ${mySummary.learners} Learners • 📝 ${mySummary.exams} Yes-Assess Exams • 📋 ${mySummary.lessonLogs} Lesson Logs</div>
              <label style="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;color:#475569;cursor:pointer;">
                <input type="checkbox" ${this.syncIncludeImages ? 'checked' : ''} onchange="app.syncIncludeImages = this.checked" />
                <span>Include scanned OMR paper preview images (larger transfer)</span>
              </label>
              <div class="sync-action-row">
                <button class="btn btn-primary sync-phone-btn" ${this.syncIsBusy ? 'disabled' : ''} onclick="app.pushSyncNow()">
                  ${this.syncIsBusy ? '⏳ Syncing...' : '📤 Send Progress Now (1-Tap)'}
                </button>
              </div>
            </div>
            ${publicUrlBox}
          </div>
        </div>
      `;
    } else {
      const videoBox = this.syncQrVideoStream ? `
        <div class="sync-qr-video-box" style="margin-top:12px;">
          <video id="syncQrCameraVideo" autoplay playsinline muted></video>
          <div style="padding:8px;background:#1E293B;color:#fff;font-size:12px;text-align:center;display:flex;justify-content:space-between;align-items:center;">
            <span>📷 Point camera at the QR code on your laptop</span>
            <button class="btn btn-outline btn-sm" style="color:#fff;border-color:#64748B;" onclick="app.stopQrCameraScanner(); app.renderPhoneSyncModal();">Stop</button>
          </div>
        </div>
      ` : '';

      tabBody = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;">
          <div class="sync-code-box" style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;">
            <div style="font-weight:900;font-size:14px;color:#1E3A8A;">⚡ 1-Tap Connect With Sync Code</div>
            <input type="text" maxlength="20" id="syncConnectCodeInput" class="sync-input-code" style="font-size:${this.syncChannelMode === 'lan' ? '26px' : '18px'};letter-spacing:1.5px;text-transform:uppercase;" placeholder="${this.syncChannelMode === 'lan' ? '000000' : '7K4M-9P2X-Q8RT'}" value="${this.escape(this.syncChannelMode === 'lan' ? (pair.lanCode || '') : (pair.cloudCode || ''))}" />
            <button class="btn btn-primary sync-phone-btn" ${this.syncIsBusy ? 'disabled' : ''} onclick="app.pullWithCode()">
              ${this.syncIsBusy ? '⏳ Connecting...' : '⬇️ 1-Tap Connect & Get Progress'}
            </button>
          </div>

          <div class="sync-status-card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
            <div>
              <div style="font-weight:900;font-size:14px;color:#0F172A;margin-bottom:6px;">📷 Or Scan Laptop QR Code</div>
              <p style="font-size:12.5px;color:#475569;margin:0;line-height:1.5;">
                Point your phone's <strong>normal Camera app</strong> at the QR code shown on your laptop, OR use the live scanner button below.
              </p>
            </div>
            <div>
              <button class="btn btn-outline" style="width:100%;" onclick="app.startQrCameraScanner()">📷 Open In-App QR Scanner</button>
            </div>
          </div>
        </div>
        ${videoBox}
      `;
    }

    body.innerHTML = `
      ${incomingBanner}
      ${quickPairedBar}
      ${statusBar}

      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
        <div style="font-size:12.5px;font-weight:800;color:#475569;">Connection Method:</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${this.syncLanAvailable ? `
            <button class="btn btn-sm ${this.syncChannelMode === 'lan' ? 'btn-primary' : 'btn-outline'}" onclick="app.setSyncChannelMode('lan')">
              📶 Same Wi-Fi Direct (Fast &amp; Offline)
            </button>
          ` : ''}
          <button class="btn btn-sm ${this.syncChannelMode === 'cloud' ? 'btn-primary' : 'btn-outline'}" onclick="app.setSyncChannelMode('cloud')">
            ☁️ Cloud Connect (Works Anywhere / Mobile Data)
          </button>
        </div>
      </div>

      <div class="sync-mode-tabs">
        <button class="sync-mode-tab ${this.syncModalTab === 'send' ? 'active' : ''}" onclick="app.setSyncModalTab('send')">
          💻 Show QR / Send to Phone
        </button>
        <button class="sync-mode-tab ${this.syncModalTab === 'receive' ? 'active' : ''}" onclick="app.setSyncModalTab('receive')">
          📱 Connect / Receive on This Device
        </button>
      </div>

      ${tabBody}
    `;
  },

  // ==========================================================
  // MODAL & TOAST HELPERS
  // ==========================================================
  openModal(id) {
    if (this.mobileDrawerOpen) this.closeMobileDrawer();
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  },

  closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('open');
  },

  toast(message) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span>${this.escape(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.remove();
    }, 3200);
  },

  escape(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
};

window.app = app;

function bootJalnhsAppOnce() {
  if (app._jalBooted) return;
  app._jalBooted = true;
  app.init();
}

if (typeof document !== 'undefined' && document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootJalnhsAppOnce);
} else {
  setTimeout(bootJalnhsAppOnce, 0);
}
