// ============================================================================
// JalNHS Teachers' Space — All-in-One DepEd Teacher Toolkit Extension
// Includes:
// 1. Printable & Template-Synced SF9 Report Cards + Core Values (AO/SO/RO/NO)
// 2. 1-Click Certificate Generator (Honors, Perfect Attendance, Most Improved)
// 3. SMEA / LAC Narrative & Accomplishment Summary Report Builder
// 4. Live Activity Countdown Timer + Smart Mixed-Ability / Attendance-Aware Group Maker
// 5. Performance Task (PT) Rubric Builder & Grader -> Direct E-Class Record Push
// 6. DLL / DLP Weekly Class Schedule & Timetable Grid
// 7. Early Warning & Remediation Tracker (Synced to Official SF2 Remarks)
// 8. Parent Update Card / Learner Progress Slip Generator (Print + Mobile SMS/Messenger Copy)
// 9. Yes-Assess Table of Specifications (TOS) Builder (Linked to MPS & Item Analysis)
// 10. Yes-Assess Set A & Set B Test Paper Randomizer & Question Bank (.xlsx Import/Export)
// ============================================================================

(function () {
  const CORE_VALUES_ITEMS = [
    { id: 'cv1', core: '1. Maka-Diyos', statement: 'Expresses one’s spiritual beliefs while respecting the spiritual beliefs of others' },
    { id: 'cv2', core: '1. Maka-Diyos', statement: 'Shows adherence to ethical principles by upholding truth' },
    { id: 'cv3', core: '2. Makatao', statement: 'Is sensitive to individual, social, and cultural differences' },
    { id: 'cv4', core: '2. Makatao', statement: 'Demonstrates contributions toward solidarity' },
    { id: 'cv5', core: '3. Makakalikasan', statement: 'Cares for the environment and utilizes resources wisely, judiciously, and economically' },
    { id: 'cv6', core: '4. Makabansa', statement: 'Demonstrates pride in being a Filipino; exercises the rights and responsibilities of a Filipino citizen' },
    { id: 'cv7', core: '4. Makabansa', statement: 'Demonstrates appropriate behavior in carrying out activities in the school, community, and country' }
  ];

  const CORE_VALUE_RATINGS = ['AO', 'SO', 'RO', 'NO'];

  const TeacherToolkitMethods = {
    // State properties
    reportsSubTab: 'sf9', // 'sf9' | 'certificates' | 'smea'
    sf9SelectedLearnerId: 'all',
    certFilterType: 'all', // 'all' | 'honors' | 'attendance' | 'improved'
    certQuarterLabel: 'Final / Annual Rating',
    certAwardDate: new Date().toISOString().slice(0, 10),
    certVenue: 'Jaliobong National High School Gymnasium',
    behaviorSubTab: 'notes', // 'notes' | 'early-warning' | 'parent-slips'
    teamGroupingMode: 'balanced', // 'balanced' | 'gender' | 'random'
    teamSkipAbsentToday: true,
    teamPushClassroomId: '',
    teamPushTerm: 1,
    teamPushItemId: 'pt1',
    teamGroupScores: {},
    timerTotalSeconds: 300,
    timerRemainingSeconds: 300,
    timerRunning: false,
    timerIntervalId: null,
    timerActivityTitle: 'Performance Task / Group Activity',
    rubricSelectedItemId: 'pt1',
    rubricGradingMode: 'individual', // 'individual' | 'group'
    testRandomizerActiveSet: 'A', // 'A' | 'B'

    ensureToolkitData() {
      if (!this.data) return;
      if (!Array.isArray(this.data.weeklySchedule)) {
        this.data.weeklySchedule = [
          {
            id: 'sched-1',
            day: 'Monday',
            timeSlot: '07:30 - 08:30',
            sectionId: this.data.sections?.[0]?.id || '',
            classroomId: this.data.classrooms?.[0]?.id || '',
            dllWeek: 'Week 1',
            competency: 'MELC 1: Introduce foundational concepts & diagnostic assessment',
            room: 'Room 101',
            status: 'Ready'
          }
        ];
      }
      if (!Array.isArray(this.data.interventions)) {
        this.data.interventions = [];
      }
      if (!this.data.smeaReports || typeof this.data.smeaReports !== 'object') {
        this.data.smeaReports = {};
      }
      (this.data.sections || []).forEach(sec => {
        if (!sec.coreValues || typeof sec.coreValues !== 'object') {
          sec.coreValues = {};
        }
      });
      (this.data.classrooms || []).forEach(cls => {
        if (!cls.rubrics || typeof cls.rubrics !== 'object') {
          cls.rubrics = {};
        }
      });
      (this.data.exams || []).forEach(ex => {
        if (!Array.isArray(ex.tosCompetencies)) {
          ex.tosCompetencies = [];
        }
        if (!Array.isArray(ex.questionBank)) {
          ex.questionBank = [];
        }
        if (!ex.randomizedSets || typeof ex.randomizedSets !== 'object') {
          ex.randomizedSets = { A: [], B: [] };
        }
      });
    },

    // =========================================================================
    // 1. DEPED REPORTS HUB: SF9 REPORT CARDS, CERTIFICATES & SMEA
    // =========================================================================
    setReportsSubTab(tab) {
      this.reportsSubTab = tab;
      this.render();
    },

    setReportsSection(secId) {
      this.activeSectionId = secId;
      this.consolidatedSectionId = secId;
      this.sf9SelectedLearnerId = 'all';
      this.render();
    },

    setSf9LearnerFilter(learnerId) {
      this.sf9SelectedLearnerId = learnerId || 'all';
      this.render();
    },

    getLearnerCoreValue(secOrId, learnerId, cvId, termKey = '1') {
      const sec = typeof secOrId === 'string'
        ? (this.data.sections || []).find(s => s.id === secOrId)
        : secOrId;
      if (!sec || !sec.coreValues) return 'AO';
      const lMap = sec.coreValues[learnerId];
      if (!lMap || !lMap[cvId]) return 'AO';
      return lMap[cvId][termKey] || 'AO';
    },

    setLearnerCoreValue(secId, learnerId, cvId, termKey, val) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      if (!sec.coreValues || typeof sec.coreValues !== 'object') sec.coreValues = {};
      if (!sec.coreValues[learnerId]) sec.coreValues[learnerId] = {};
      if (!sec.coreValues[learnerId][cvId]) sec.coreValues[learnerId][cvId] = { 1: 'AO', 2: 'AO', 3: 'AO' };
      sec.coreValues[learnerId][cvId][termKey] = CORE_VALUE_RATINGS.includes(val) ? val : 'AO';
      this.saveData(null);
    },

    computeSectionAttendanceSummaryByLearner(sec) {
      const attByDate = (this.data.attendance && this.data.attendance[sec.id]) || {};
      const dates = Object.keys(attByDate).sort();
      const summary = {};
      (sec.learners || []).forEach(l => {
        summary[l.id] = { schoolDays: dates.length, present: 0, absent: 0, late: 0, excused: 0, byMonth: {} };
      });

      dates.forEach(dStr => {
        const dayMap = attByDate[dStr] || {};
        const monthKey = dStr.slice(0, 7); // YYYY-MM
        (sec.learners || []).forEach(l => {
          const st = dayMap[l.id] || 'present';
          const rec = summary[l.id];
          if (!rec.byMonth[monthKey]) {
            rec.byMonth[monthKey] = { schoolDays: 0, present: 0, absent: 0, late: 0 };
          }
          rec.byMonth[monthKey].schoolDays++;
          if (st === 'absent') {
            rec.absent++;
            rec.byMonth[monthKey].absent++;
          } else if (st === 'late') {
            rec.late++;
            rec.present++;
            rec.byMonth[monthKey].late++;
            rec.byMonth[monthKey].present++;
          } else {
            rec.present++;
            rec.byMonth[monthKey].present++;
          }
        });
      });

      return { totalRecordedDays: dates.length, byLearner: summary };
    },

    renderDepedReportsView() {
      this.ensureToolkitData();
      const allSecs = this.data.sections || [];
      if (!allSecs.length) {
        return `
          <div class="empty-state">
            <div class="empty-state-icon">📜</div>
            <h3>No Sections Found</h3>
            <p style="margin:6px 0 16px;">Create a Section or import an Official DepEd SF1 / E-Class Record template first.</p>
            <button class="btn btn-primary" onclick="app.openSectionModal(null, true)">📥 Import Official SF1 (.xls/.xlsx)</button>
          </div>
        `;
      }

      const sec = allSecs.find(s => s.id === (this.consolidatedSectionId || this.activeSectionId)) || allSecs[0];
      this.activeSectionId = sec.id;
      this.consolidatedSectionId = sec.id;

      return `
        <!-- TOP TOOLBAR: SECTION & TEMPLATE SYNC BAR -->
        <div class="no-print toolkit-top-bar">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="toolkit-sec-pill">
              <span style="font-size:12px;font-weight:800;color:var(--text-muted);">🏫 Section:</span>
              <select onchange="app.setReportsSection(this.value)" aria-label="Select Section for DepEd Reports">
                ${allSecs.map(s => `<option value="${this.escape(s.id)}" ${s.id === sec.id ? 'selected' : ''}>${this.escape(s.name)} (${(s.learners || []).length} Learners)</option>`).join('')}
              </select>
            </div>

            <div class="term-pills">
              <button type="button" class="term-pill-btn ${this.reportsSubTab === 'sf9' ? 'active' : ''}" onclick="app.setReportsSubTab('sf9')">
                🖨️ SF9 Report Cards (Form 138)
              </button>
              <button type="button" class="term-pill-btn ${this.reportsSubTab === 'certificates' ? 'active' : ''}" onclick="app.setReportsSubTab('certificates')">
                🏆 Honor &amp; Attendance Certificates
              </button>
              <button type="button" class="term-pill-btn ${this.reportsSubTab === 'smea' ? 'active' : ''}" onclick="app.setReportsSubTab('smea')">
                📑 SMEA &amp; Accomplishment Report
              </button>
            </div>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-emerald btn-sm" onclick="app.exportOfficialSf1Excel('${this.escape(sec.id)}')" title="Export learners into the official JHS/SHS SF1 template">
              🏛️ Official SF1 (.xlsx)
            </button>
            <button type="button" class="btn btn-teal btn-sm" onclick="app.exportOfficialSf2Excel('${this.escape(sec.id)}')" title="Export attendance into the official DepEd SF2 template">
              🏛️ Official SF2 (.xlsx)
            </button>
          </div>
        </div>

        ${
          this.reportsSubTab === 'sf9'
            ? this.renderSf9ReportCardsTab(sec)
            : this.reportsSubTab === 'certificates'
            ? this.renderCertificatesGeneratorTab(sec)
            : this.renderSmeaReportBuilderTab(sec)
        }
      `;
    },

    renderSf9ReportCardsTab(sec) {
      const prof = this.data.teacherProfile || {};
      const resT1 = this.computeSectionConsolidatedGrades(sec, '1');
      const resT2 = this.computeSectionConsolidatedGrades(sec, '2');
      const resT3 = this.computeSectionConsolidatedGrades(sec, '3');
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const attSummary = this.computeSectionAttendanceSummaryByLearner(sec);
      const sortedLearners = this.getSortedLearners(sec.learners || []);

      const selectedLearners = this.sf9SelectedLearnerId === 'all'
        ? sortedLearners
        : sortedLearners.filter(l => l.id === this.sf9SelectedLearnerId);

      const t1ByLearner = {};
      const t2ByLearner = {};
      const t3ByLearner = {};
      const finByLearner = {};
      (resT1.learnersSummary || []).forEach(x => { t1ByLearner[x.learner.id] = x; });
      (resT2.learnersSummary || []).forEach(x => { t2ByLearner[x.learner.id] = x; });
      (resT3.learnersSummary || []).forEach(x => { t3ByLearner[x.learner.id] = x; });
      (resFinal.learnersSummary || []).forEach(x => { finByLearner[x.learner.id] = x; });

      const subjects = resFinal.classrooms || [];

      const cardsHtml = selectedLearners.map(l => {
        const finItem = finByLearner[l.id] || { subjectGrades: {}, generalAverage: 0, actionTaken: 'PROMOTED', distinction: { label: 'Passed' } };
        const t1Item = t1ByLearner[l.id] || { subjectGrades: {}, generalAverage: 0 };
        const t2Item = t2ByLearner[l.id] || { subjectGrades: {}, generalAverage: 0 };
        const t3Item = t3ByLearner[l.id] || { subjectGrades: {}, generalAverage: 0 };
        const att = (attSummary.byLearner && attSummary.byLearner[l.id]) || { schoolDays: 0, present: 0, absent: 0, late: 0 };
        const fullName = `${l.lastName || ''}, ${l.firstName || ''}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;

        return `
          <div class="sf9-card-sheet">
            <div class="sf9-header">
              <div style="font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;color:var(--text-muted);">
                Republic of the Philippines • Department of Education • ${this.escape(prof.region || 'CARAGA')} • ${this.escape(prof.division || 'Agusan del Norte')}
              </div>
              <h2 style="font-size:18px;font-weight:900;margin:3px 0;">${this.escape(prof.schoolName || 'JALIOBONG NATIONAL HIGH SCHOOL')}</h2>
              <div style="font-size:12px;font-weight:800;color:var(--purple-main);text-transform:uppercase;">
                SF9 — LEARNER'S PROGRESS REPORT CARD (S.Y. ${this.escape(sec.schoolYear || prof.schoolYear || '2026-2027')})
              </div>
            </div>

            <div class="sf9-meta-grid">
              <div><strong>Name:</strong> ${this.escape(fullName)}</div>
              <div><strong>LRN:</strong> ${this.escape(l.lrn || '—')}</div>
              <div><strong>Sex:</strong> ${this.escape(l.gender || '—')}</div>
              <div><strong>Grade &amp; Section:</strong> ${this.escape(sec.name)}</div>
            </div>

            <div class="sf9-two-col">
              <!-- LEFT: REPORT ON LEARNING PROGRESS AND ACHIEVEMENT -->
              <div>
                <div class="sf9-section-title">I. Report on Learning Progress and Achievement</div>
                <table class="deped-table sf9-table">
                  <thead>
                    <tr>
                      <th style="text-align:left;">Learning Areas</th>
                      <th style="width:48px;">T1</th>
                      <th style="width:48px;">T2</th>
                      <th style="width:48px;">T3</th>
                      <th style="width:58px;">Final</th>
                      <th style="width:76px;">Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${subjects.length ? subjects.map(subj => {
                      const g1 = t1Item.subjectGrades[subj.id]?.finalGrade ?? '—';
                      const g2 = t2Item.subjectGrades[subj.id]?.finalGrade ?? '—';
                      const g3 = t3Item.subjectGrades[subj.id]?.finalGrade ?? '—';
                      const gf = finItem.subjectGrades[subj.id]?.finalGrade ?? '—';
                      const remark = typeof gf === 'number' ? (gf >= 75 ? 'PASSED' : 'FAILED') : '—';
                      return `
                        <tr>
                          <td style="text-align:left;font-weight:700;">${this.escape(subj.subjectName)}</td>
                          <td style="text-align:center;">${g1}</td>
                          <td style="text-align:center;">${g2}</td>
                          <td style="text-align:center;">${g3}</td>
                          <td style="text-align:center;font-weight:900;color:${typeof gf === 'number' && gf < 75 ? '#DC2626' : 'var(--text-main)'};">${gf}</td>
                          <td style="text-align:center;font-size:11px;font-weight:800;color:${remark === 'FAILED' ? '#DC2626' : '#059669'};">${remark}</td>
                        </tr>
                      `;
                    }).join('') : `<tr><td colspan="6" style="text-align:center;padding:14px;">No subjects linked yet. Add subjects in Classrooms or Master Grades.</td></tr>`}
                  </tbody>
                  <tfoot>
                    <tr style="background:rgba(15,118,110,0.08);font-weight:900;">
                      <td style="text-align:left;">GENERAL AVERAGE</td>
                      <td style="text-align:center;">${t1Item.generalAverage || '—'}</td>
                      <td style="text-align:center;">${t2Item.generalAverage || '—'}</td>
                      <td style="text-align:center;">${t3Item.generalAverage || '—'}</td>
                      <td style="text-align:center;font-size:14px;">${finItem.generalAverage || '—'}</td>
                      <td style="text-align:center;font-size:11px;color:#059669;">${this.escape(finItem.actionTaken)}</td>
                    </tr>
                  </tfoot>
                </table>

                <!-- ATTENDANCE RECORD -->
                <div class="sf9-section-title" style="margin-top:12px;">II. Report on Attendance (From SF2)</div>
                <table class="deped-table sf9-table">
                  <thead>
                    <tr>
                      <th style="text-align:left;">Attendance Metric</th>
                      <th>Recorded Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><td style="text-align:left;">No. of School Days Recorded</td><td style="text-align:center;font-weight:800;">${att.schoolDays}</td></tr>
                    <tr><td style="text-align:left;">No. of Days Present</td><td style="text-align:center;font-weight:800;color:#059669;">${att.present}</td></tr>
                    <tr><td style="text-align:left;">No. of Days Absent</td><td style="text-align:center;font-weight:800;color:${att.absent > 0 ? '#DC2626' : 'var(--text-main)'};">${att.absent}</td></tr>
                    <tr><td style="text-align:left;">No. of Times Tardy / Late</td><td style="text-align:center;font-weight:800;">${att.late}</td></tr>
                  </tbody>
                </table>
              </div>

              <!-- RIGHT: REPORT ON LEARNER'S OBSERVED VALUES -->
              <div>
                <div class="sf9-section-title">III. Report on Learner's Observed Values (AO / SO / RO / NO)</div>
                <table class="deped-table sf9-table">
                  <thead>
                    <tr>
                      <th style="width:105px;text-align:left;">Core Value</th>
                      <th style="text-align:left;">Behavior Statements</th>
                      <th style="width:52px;">T1</th>
                      <th style="width:52px;">T2</th>
                      <th style="width:52px;">T3</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${CORE_VALUES_ITEMS.map(cv => {
                      const v1 = this.getLearnerCoreValue(sec, l.id, cv.id, '1');
                      const v2 = this.getLearnerCoreValue(sec, l.id, cv.id, '2');
                      const v3 = this.getLearnerCoreValue(sec, l.id, cv.id, '3');
                      return `
                        <tr>
                          <td style="text-align:left;font-weight:800;font-size:11px;">${this.escape(cv.core)}</td>
                          <td style="text-align:left;font-size:11px;line-height:1.3;">${this.escape(cv.statement)}</td>
                          ${['1', '2', '3'].map((tKey, tIdx) => {
                            const curV = [v1, v2, v3][tIdx];
                            return `
                              <td style="text-align:center;">
                                <select
                                  class="no-print sf9-cv-select"
                                  aria-label="${this.escape(cv.core)} Term ${tKey}"
                                  onchange="app.setLearnerCoreValue('${this.escape(sec.id)}', '${this.escape(l.id)}', '${cv.id}', '${tKey}', this.value)"
                                >
                                  ${CORE_VALUE_RATINGS.map(r => `<option value="${r}" ${curV === r ? 'selected' : ''}>${r}</option>`).join('')}
                                </select>
                                <span class="print-only" style="font-weight:800;">${curV}</span>
                              </td>
                            `;
                          }).join('')}
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
                <div style="font-size:10.5px;color:var(--text-muted);margin-top:6px;">
                  <strong>Marking:</strong> <strong>AO</strong> Always Observed • <strong>SO</strong> Sometimes Observed • <strong>RO</strong> Rarely Observed • <strong>NO</strong> Not Observed
                </div>
              </div>
            </div>

            <div class="sf9-signatures">
              <div class="sf9-sig-box">
                <div class="sf9-sig-name">${this.escape((prof.name || 'CLASS ADVISER').toUpperCase())}</div>
                <div class="sf9-sig-role">Class Adviser</div>
              </div>
              <div class="sf9-sig-box">
                <div class="sf9-sig-name">${this.escape((prof.schoolHead || 'SCHOOL PRINCIPAL').toUpperCase())}</div>
                <div class="sf9-sig-role">School Head / Principal</div>
              </div>
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <label style="font-size:12.5px;font-weight:800;">👩‍🎓 Filter Learner SF9:</label>
              <select class="form-input" style="width:auto;min-width:240px;padding:7px 12px;font-weight:700;" onchange="app.setSf9LearnerFilter(this.value)">
                <option value="all" ${this.sf9SelectedLearnerId === 'all' ? 'selected' : ''}>📚 All Learners in ${this.escape(sec.name)} (${sortedLearners.length} Cards)</option>
                ${sortedLearners.map(l => `<option value="${this.escape(l.id)}" ${this.sf9SelectedLearnerId === l.id ? 'selected' : ''}>${this.escape(l.lastName)}, ${this.escape(l.firstName)}</option>`).join('')}
              </select>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.exportSf9WorkbookXlsx('${this.escape(sec.id)}')">
                📥 Export SF9 &amp; Core Values (.xlsx)
              </button>
              <label class="btn btn-teal btn-sm" style="cursor:pointer;">
                📤 Import SF9 / Core Values (.xlsx)
                <input type="file" accept=".xlsx,.xls" style="display:none;" onchange="app.importSf9WorkbookXlsx(event, '${this.escape(sec.id)}')" />
              </label>
              <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
                🖨️ Print SF9 Report Card(s)
              </button>
            </div>
          </div>
        </div>

        <div class="sf9-cards-container">
          ${cardsHtml}
        </div>
      `;
    },

    exportSf9WorkbookXlsx(secId) {
      const XLSX = window.XLSX;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!XLSX || !sec) return;

      const prof = this.data.teacherProfile || {};
      const resT1 = this.computeSectionConsolidatedGrades(sec, '1');
      const resT2 = this.computeSectionConsolidatedGrades(sec, '2');
      const resT3 = this.computeSectionConsolidatedGrades(sec, '3');
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const attSummary = this.computeSectionAttendanceSummaryByLearner(sec);
      const subjects = resFinal.classrooms || [];

      const rows = [
        ['OFFICIAL DEPED SF9 REPORT CARD & CORE VALUES CONSOLIDATION WORKBOOK'],
        ['School Name', prof.schoolName || '', 'School ID', prof.schoolId || '', 'School Year', sec.schoolYear || prof.schoolYear || '2026-2027'],
        ['Section', sec.name, 'Grade Level', sec.gradeLevel || '', 'Adviser', prof.name || ''],
        [],
        [
          'LRN', 'Last Name', 'First Name', 'Gender',
          ...subjects.map(s => `${s.subjectName} (T1)`),
          ...subjects.map(s => `${s.subjectName} (T2)`),
          ...subjects.map(s => `${s.subjectName} (T3)`),
          ...subjects.map(s => `${s.subjectName} (Final)`),
          'General Average', 'Action Taken', 'Honors Distinction',
          'Days Present', 'Days Absent', 'Times Late',
          ...CORE_VALUES_ITEMS.map(cv => `${cv.id}_T1`),
          ...CORE_VALUES_ITEMS.map(cv => `${cv.id}_T2`),
          ...CORE_VALUES_ITEMS.map(cv => `${cv.id}_T3`)
        ]
      ];

      const mapById = arr => {
        const m = {};
        (arr || []).forEach(x => { m[x.learner.id] = x; });
        return m;
      };
      const m1 = mapById(resT1.learnersSummary);
      const m2 = mapById(resT2.learnersSummary);
      const m3 = mapById(resT3.learnersSummary);
      const mf = mapById(resFinal.learnersSummary);

      this.getSortedLearners(sec.learners || []).forEach(l => {
        const att = attSummary.byLearner[l.id] || { present: 0, absent: 0, late: 0 };
        const fin = mf[l.id] || { subjectGrades: {}, generalAverage: '', actionTaken: '', distinction: { label: '' } };
        rows.push([
          l.lrn || '',
          l.lastName || '',
          l.firstName || '',
          l.gender || '',
          ...subjects.map(s => m1[l.id]?.subjectGrades[s.id]?.finalGrade ?? ''),
          ...subjects.map(s => m2[l.id]?.subjectGrades[s.id]?.finalGrade ?? ''),
          ...subjects.map(s => m3[l.id]?.subjectGrades[s.id]?.finalGrade ?? ''),
          ...subjects.map(s => fin.subjectGrades?.[s.id]?.finalGrade ?? ''),
          fin.generalAverage || '',
          fin.actionTaken || '',
          fin.distinction?.label || '',
          att.present,
          att.absent,
          att.late,
          ...CORE_VALUES_ITEMS.map(cv => this.getLearnerCoreValue(sec, l.id, cv.id, '1')),
          ...CORE_VALUES_ITEMS.map(cv => this.getLearnerCoreValue(sec, l.id, cv.id, '2')),
          ...CORE_VALUES_ITEMS.map(cv => this.getLearnerCoreValue(sec, l.id, cv.id, '3'))
        ]);
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'SF9_Report_Cards');
      const safeName = String(sec.name || 'Section').replace(/[^a-zA-Z0-9_-]/g, '_');
      XLSX.writeFile(wb, `DepEd_SF9_ReportCards_${safeName}.xlsx`);
      this.toast('📥 Exported SF9 & Core Values Workbook (.xlsx)!');
    },

    async importSf9WorkbookXlsx(e, secId) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file || !window.XLSX) return;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;

      try {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });

        // Check if this is actually an Official E-Class Record template
        if (wb.SheetNames.some(n => /input\s*data|term\s*1|quarter\s*1/i.test(n)) && window.DepEdTemplateExporter?.parseEcrWorkbook) {
          const parsed = window.DepEdTemplateExporter.parseEcrWorkbook(wb, file.name);
          this.prepareExternalEcrImportReview(sec, parsed, file.name);
          return;
        }

        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const headerRowIdx = rows.findIndex(r => r.some(cell => /^lrn$/i.test(String(cell).trim())) && r.some(cell => /last\s*name/i.test(String(cell).trim())));
        if (headerRowIdx === -1) {
          this.toast('⚠️ Could not find LRN / Last Name header row in SF9 workbook.', 'error');
          return;
        }

        const headers = rows[headerRowIdx].map(h => String(h || '').trim());
        let updatedCount = 0;

        for (let r = headerRowIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          if (!row || !row.length) continue;
          const lrn = String(row[headers.indexOf('LRN')] || '').trim();
          const lastName = String(row[headers.indexOf('Last Name')] || '').trim();
          const firstName = String(row[headers.indexOf('First Name')] || '').trim();
          if (!lastName && !lrn) continue;

          const match = this.findMatchingSectionLearner(sec.learners || [], { lrn, lastName, firstName });
          if (!match) continue;

          CORE_VALUES_ITEMS.forEach(cv => {
            ['1', '2', '3'].forEach(tKey => {
              const colIdx = headers.indexOf(`${cv.id}_T${tKey}`);
              if (colIdx !== -1 && row[colIdx]) {
                const val = String(row[colIdx]).trim().toUpperCase();
                if (CORE_VALUE_RATINGS.includes(val)) {
                  this.setLearnerCoreValue(sec.id, match.id, cv.id, tKey, val);
                }
              }
            });
          });
          updatedCount++;
        }

        this.saveData(`✅ Imported SF9 Core Values for ${updatedCount} learner(s)!`);
        this.render();
      } catch (err) {
        console.error(err);
        this.toast('❌ Failed to import SF9 workbook: ' + (err.message || err), 'error');
      }
    },

    // =========================================================================
    // 2. 1-CLICK CERTIFICATE GENERATOR (HONORS, PERFECT ATTENDANCE, MOST IMPROVED)
    //    + FULL SECTION-WIDE TEMPLATE DESIGNER (CUSTOM BACKGROUND, LOGOS, INLINE EDIT)
    // =========================================================================
    certEditorOpen: false,

    getSectionCertificateConfig(sec) {
      if (!sec) return {};
      const prof = this.data?.teacherProfile || {};
      const defaults = {
        themePreset: 'royal-gold', // 'royal-gold' | 'emerald-laurel' | 'classic-parchment' | 'modern-minimal'
        borderStyle: 'double', // 'double' | 'solid' | 'minimal' | 'none'
        fontStyle: 'classic-serif', // 'classic-serif' | 'elegant-script' | 'modern-sans'
        bgImageDataUrl: '',
        bgOpacity: 0.35,
        leftLogoDataUrl: '',
        rightLogoDataUrl: '',
        showDefaultCrests: true,
        headerLine1: 'Republic of the Philippines • Department of Education',
        headerLine2: `${prof.region || 'CARAGA'} • ${prof.division || 'Agusan del Norte'}`,
        schoolName: prof.schoolName || 'JALIOBONG NATIONAL HIGH SCHOOL',
        mainTitle: 'CERTIFICATE OF RECOGNITION',
        introText: 'is proudly presented to',
        bodyTemplate: 'for achieving {AWARD_TITLE} ({METRIC}) in {SECTION} during the {PERIOD}, School Year {SY}.',
        givenLineTemplate: 'Given this {DATE} at {VENUE}.',
        quarterLabel: this.certQuarterLabel || 'Final / Annual Rating',
        awardDate: this.certAwardDate || new Date().toISOString().slice(0, 10),
        venue: prof.schoolName || 'Jaliobong National High School',
        sig1Name: (prof.name || 'CLASS ADVISER').toUpperCase(),
        sig1Role: 'Class Adviser',
        sig2Name: (prof.schoolHead || 'SCHOOL PRINCIPAL').toUpperCase(),
        sig2Role: 'School Head / Principal',
        sig3Name: '',
        sig3Role: '',
        customAwards: [],
        cardOverrides: {}
      };
      if (!sec.certificateConfig || typeof sec.certificateConfig !== 'object') {
        sec.certificateConfig = Object.assign({}, defaults);
      } else {
        sec.certificateConfig = Object.assign({}, defaults, sec.certificateConfig);
        if (!Array.isArray(sec.certificateConfig.customAwards)) sec.certificateConfig.customAwards = [];
        if (!sec.certificateConfig.cardOverrides || typeof sec.certificateConfig.cardOverrides !== 'object') {
          sec.certificateConfig.cardOverrides = {};
        }
      }
      return sec.certificateConfig;
    },

    updateSectionCertificateConfig(secId, field, value, rerender = true) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const cfg = this.getSectionCertificateConfig(sec);
      cfg[field] = value;
      // Clear individual overrides for global fields when user edits section-wide template
      if (['mainTitle', 'introText', 'bodyTemplate', 'givenLineTemplate', 'headerLine1', 'headerLine2', 'schoolName', 'sig1Name', 'sig1Role', 'sig2Name', 'sig2Role', 'sig3Name', 'sig3Role'].includes(field)) {
        Object.values(cfg.cardOverrides || {}).forEach(ov => {
          delete ov[field];
          if (field === 'bodyTemplate') delete ov.bodyText;
          if (field === 'givenLineTemplate') delete ov.givenText;
        });
      }
      this.saveData(null);
      if (rerender) this.render();
    },

    applyCertificateConfigToAllSections(sourceSecId) {
      const srcSec = (this.data.sections || []).find(s => s.id === sourceSecId);
      if (!srcSec) return;
      const srcCfg = this.getSectionCertificateConfig(srcSec);
      const sharedCopy = JSON.parse(JSON.stringify(srcCfg));
      delete sharedCopy.customAwards;
      delete sharedCopy.cardOverrides;

      (this.data.sections || []).forEach(sec => {
        if (sec.id === sourceSecId) return;
        const targetCfg = this.getSectionCertificateConfig(sec);
        sec.certificateConfig = Object.assign({}, targetCfg, sharedCopy, {
          customAwards: targetCfg.customAwards || [],
          cardOverrides: targetCfg.cardOverrides || {}
        });
      });
      this.saveData('🌐 Applied this certificate design, logo, and background to ALL sections!');
      this.render();
    },

    resetSectionCertificateConfig(secId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const customAwards = sec.certificateConfig?.customAwards || [];
      sec.certificateConfig = null;
      const fresh = this.getSectionCertificateConfig(sec);
      fresh.customAwards = customAwards;
      this.saveData('🔄 Reset certificate template for ' + sec.name + ' to default.');
      this.render();
    },

    handleCertificateAssetUpload(e, secId, targetField) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file) return;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;

      const reader = new FileReader();
      reader.onload = ev => {
        const rawDataUrl = ev.target?.result;
        if (!rawDataUrl || typeof Image === 'undefined' || typeof document === 'undefined') {
          this.updateSectionCertificateConfig(secId, targetField, rawDataUrl || '', true);
          return;
        }
        // Compress image cleanly so background/logos store reliably offline
        const img = new Image();
        img.onload = () => {
          const maxDim = targetField === 'bgImageDataUrl' ? 1200 : 320;
          let w = img.width || maxDim;
          let h = img.height || maxDim;
          if (w > maxDim || h > maxDim) {
            if (w > h) { h = Math.round((h * maxDim) / w); w = maxDim; }
            else { w = Math.round((w * maxDim) / h); h = maxDim; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          const outType = targetField === 'bgImageDataUrl' ? 'image/jpeg' : 'image/png';
          const compressed = canvas.toDataURL(outType, 0.84);
          this.updateSectionCertificateConfig(secId, targetField, compressed, true);
          this.toast('🎨 Updated certificate image for all certificates in ' + sec.name + '!');
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    },

    addCustomCertificateAwardee(e, secId) {
      e.preventDefault();
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const cfg = this.getSectionCertificateConfig(sec);
      const learnerId = document.getElementById('customCertLearnerSelect')?.value;
      const title = (document.getElementById('customCertTitleInput')?.value || '').trim();
      const metric = (document.getElementById('customCertMetricInput')?.value || '').trim();
      const l = (sec.learners || []).find(x => x.id === learnerId);
      if (!l || !title) return;

      cfg.customAwards.push({
        id: 'cert-cust-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        learnerId: l.id,
        title: title.toUpperCase(),
        metric: metric || 'Exemplary Performance & Dedication',
        accent: '#7C3AED'
      });
      this.saveData(`🏆 Added custom certificate "${title}" for ${l.firstName} ${l.lastName}!`);
      this.render();
    },

    deleteCustomCertificateAwardee(secId, awardId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const cfg = this.getSectionCertificateConfig(sec);
      cfg.customAwards = (cfg.customAwards || []).filter(a => a.id !== awardId);
      delete cfg.cardOverrides[awardId];
      this.saveData('🗑️ Removed custom certificate.');
      this.render();
    },

    saveInlineCertificateEdit(secId, awardId, field, textValue) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const cfg = this.getSectionCertificateConfig(sec);
      const cleaned = String(textValue || '').trim();
      if (!cfg.cardOverrides[awardId]) cfg.cardOverrides[awardId] = {};
      cfg.cardOverrides[awardId][field] = cleaned;
      this.saveData(null);
    },

    applySingleCardEditsToAllInSection(secId, awardId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const cfg = this.getSectionCertificateConfig(sec);
      const ov = cfg.cardOverrides?.[awardId] || {};
      if (ov.mainTitle) cfg.mainTitle = ov.mainTitle;
      if (ov.introText) cfg.introText = ov.introText;
      if (ov.headerLine1) cfg.headerLine1 = ov.headerLine1;
      if (ov.headerLine2) cfg.headerLine2 = ov.headerLine2;
      if (ov.schoolName) cfg.schoolName = ov.schoolName;
      if (ov.givenText) cfg.givenLineTemplate = ov.givenText;
      if (ov.sig1Name) cfg.sig1Name = ov.sig1Name;
      if (ov.sig1Role) cfg.sig1Role = ov.sig1Role;
      if (ov.sig2Name) cfg.sig2Name = ov.sig2Name;
      if (ov.sig2Role) cfg.sig2Role = ov.sig2Role;
      if (ov.sig3Name) cfg.sig3Name = ov.sig3Name;
      if (ov.sig3Role) cfg.sig3Role = ov.sig3Role;

      // Clear card overrides so all cards inherit the newly promoted section template
      cfg.cardOverrides = {};
      this.saveData(`✨ Applied certificate edits to ALL certificates in ${sec.name}!`);
      this.render();
    },

    resetSingleCardCertificateOverride(secId, awardId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const cfg = this.getSectionCertificateConfig(sec);
      if (cfg.cardOverrides && cfg.cardOverrides[awardId]) {
        delete cfg.cardOverrides[awardId];
        this.saveData('🔄 Reset individual certificate to section template.');
        this.render();
      }
    },

    formatCertificateTemplateText(templateStr, vars) {
      return String(templateStr || '')
        .replace(/\{AWARD_TITLE\}/gi, vars.awardTitle || '')
        .replace(/\{METRIC\}/gi, vars.metric || '')
        .replace(/\{SECTION\}/gi, vars.section || '')
        .replace(/\{PERIOD\}/gi, vars.period || '')
        .replace(/\{SY\}/gi, vars.sy || '')
        .replace(/\{DATE\}/gi, vars.date || '')
        .replace(/\{VENUE\}/gi, vars.venue || '')
        .replace(/\{LEARNER_NAME\}/gi, vars.learnerName || '');
    },

    computeSectionCertificateAwardees(sec) {
      const cfg = this.getSectionCertificateConfig(sec);
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const resT1 = this.computeSectionConsolidatedGrades(sec, '1');
      const resT2 = this.computeSectionConsolidatedGrades(sec, '2');
      const resT3 = this.computeSectionConsolidatedGrades(sec, '3');
      const attSummary = this.computeSectionAttendanceSummaryByLearner(sec);

      const t1Map = {};
      const t2Map = {};
      const t3Map = {};
      (resT1.learnersSummary || []).forEach(x => { t1Map[x.learner.id] = x.generalAverage || 0; });
      (resT2.learnersSummary || []).forEach(x => { t2Map[x.learner.id] = x.generalAverage || 0; });
      (resT3.learnersSummary || []).forEach(x => { t3Map[x.learner.id] = x.generalAverage || 0; });

      const awards = [];

      (resFinal.learnersSummary || []).forEach(item => {
        const l = item.learner;
        const fullName = `${l.firstName || ''} ${l.middleInitial ? l.middleInitial + '. ' : ''}${l.lastName || ''}`.trim();
        const tier = item.distinction?.tier;

        if (tier === 'highest' || tier === 'high' || tier === 'honors') {
          awards.push({
            id: `cert-hon-${l.id}`,
            learner: l,
            fullName,
            category: 'honors',
            title: tier === 'highest' ? 'WITH HIGHEST HONORS' : tier === 'high' ? 'WITH HIGH HONORS' : 'WITH HONORS',
            badge: item.distinction.label,
            metric: `General Average of ${item.generalAverage}%`,
            accent: tier === 'highest' ? '#D97706' : tier === 'high' ? '#0284C7' : '#059669'
          });
        }

        const att = attSummary.byLearner[l.id];
        if (att && att.schoolDays > 0 && att.absent === 0) {
          awards.push({
            id: `cert-att-${l.id}`,
            learner: l,
            fullName,
            category: 'attendance',
            title: 'PERFECT ATTENDANCE AWARD',
            badge: '📅 100% Present',
            metric: `${att.present} of ${att.schoolDays} Recorded School Days Present (0 Absences)`,
            accent: '#0D9488'
          });
        }

        const g1 = t1Map[l.id] || 0;
        const gLatest = t3Map[l.id] || t2Map[l.id] || 0;
        if (g1 >= 70 && gLatest > g1 && (gLatest - g1) >= 2) {
          awards.push({
            id: `cert-imp-${l.id}`,
            learner: l,
            fullName,
            category: 'improved',
            title: 'MOST IMPROVED LEARNER',
            badge: `📈 +${gLatest - g1} Pts Growth`,
            metric: `Improved General Average from ${g1}% to ${gLatest}%`,
            accent: '#6366F1'
          });
        }
      });

      // Include custom manual awards created for this section
      (cfg.customAwards || []).forEach(ca => {
        const l = (sec.learners || []).find(x => x.id === ca.learnerId);
        if (!l) return;
        const fullName = `${l.firstName || ''} ${l.middleInitial ? l.middleInitial + '. ' : ''}${l.lastName || ''}`.trim();
        awards.push({
          id: ca.id,
          learner: l,
          fullName,
          category: 'custom',
          isCustom: true,
          title: ca.title,
          badge: '🌟 Special Award',
          metric: ca.metric,
          accent: ca.accent || '#7C3AED'
        });
      });

      return awards;
    },

    renderCertificatesGeneratorTab(sec) {
      const prof = this.data.teacherProfile || {};
      const cfg = this.getSectionCertificateConfig(sec);
      const allAwards = this.computeSectionCertificateAwardees(sec);
      const filteredAwards = allAwards.filter(a => this.certFilterType === 'all' || a.category === this.certFilterType);
      const sortedLearners = this.getSortedLearners(sec.learners || []);

      const presetStyles = {
        'royal-gold': { cardBg: '#FFFDF7', accent: '#B45309', innerBorder: '#F59E0B', textColor: '#1E293B' },
        'emerald-laurel': { cardBg: '#F4FDF9', accent: '#047857', innerBorder: '#10B981', textColor: '#064E3B' },
        'classic-parchment': { cardBg: '#FAF5E8', accent: '#78350F', innerBorder: '#D97706', textColor: '#292524' },
        'modern-minimal': { cardBg: '#FFFFFF', accent: '#1E293B', innerBorder: '#94A3B8', textColor: '#0F172A' }
      };
      const pStyle = presetStyles[cfg.themePreset] || presetStyles['royal-gold'];

      const recipientFontCss = cfg.fontStyle === 'elegant-script'
        ? "font-family:'Georgia','Times New Roman',cursive;font-style:italic;"
        : cfg.fontStyle === 'classic-serif'
        ? "font-family:'Georgia','Times New Roman',serif;"
        : 'font-family:var(--font-heading);';

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <select class="form-input" style="width:auto;min-width:210px;padding:7px 12px;font-weight:700;" onchange="app.certFilterType=this.value;app.render();">
                <option value="all" ${this.certFilterType === 'all' ? 'selected' : ''}>🏆 All Certificates (${allAwards.length})</option>
                <option value="honors" ${this.certFilterType === 'honors' ? 'selected' : ''}>🎖️ Academic Honors (${allAwards.filter(a => a.category === 'honors').length})</option>
                <option value="attendance" ${this.certFilterType === 'attendance' ? 'selected' : ''}>📅 Perfect Attendance (${allAwards.filter(a => a.category === 'attendance').length})</option>
                <option value="improved" ${this.certFilterType === 'improved' ? 'selected' : ''}>📈 Most Improved (${allAwards.filter(a => a.category === 'improved').length})</option>
                <option value="custom" ${this.certFilterType === 'custom' ? 'selected' : ''}>🌟 Custom Awards (${allAwards.filter(a => a.category === 'custom').length})</option>
              </select>

              <button
                type="button"
                class="btn ${this.certEditorOpen ? 'btn-primary' : 'btn-amber'} btn-sm"
                onclick="app.certEditorOpen=!app.certEditorOpen;app.render();"
              >
                🎨 ${this.certEditorOpen ? 'Hide Certificate Studio ▴' : 'Customize Background, Logo & Template (All in Section) ▾'}
              </button>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.exportCertificateAwardeesXlsx('${this.escape(sec.id)}')">
                📥 Export Awardees (.xlsx)
              </button>
              <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
                🖨️ Print Certificates (${filteredAwards.length})
              </button>
            </div>
          </div>

          <div style="font-size:11.5px;color:var(--text-muted);margin-top:8px;">
            💡 <strong>Tip:</strong> Click <strong>Customize Background, Logo &amp; Template</strong> to edit the design for all certificates in <strong>${this.escape(sec.name)}</strong>, OR click directly on any text on a certificate below to edit it inline!
          </div>

          ${this.certEditorOpen ? `
            <div class="cert-studio-drawer">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px;padding-bottom:10px;border-bottom:1.5px solid var(--border-soft);">
                <div>
                  <strong style="font-size:14.5px;color:var(--text-main);">🎨 Section Certificate Template Studio — ${this.escape(sec.name)}</strong>
                  <div style="font-size:12px;color:var(--text-muted);">Every change below automatically applies to all certificates in <strong>${this.escape(sec.name)}</strong>.</div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-teal btn-xs" onclick="app.applyCertificateConfigToAllSections('${this.escape(sec.id)}')" title="Copy this section's background, logos, and layout to all other sections">
                    🌐 Copy Design to All Sections
                  </button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="app.resetSectionCertificateConfig('${this.escape(sec.id)}')">
                    🔄 Reset to Default
                  </button>
                </div>
              </div>

              <!-- 1. BACKGROUND, LOGOS & VISUAL STYLE -->
              <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:14px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Color &amp; Surface Preset</label>
                  <select class="form-input" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'themePreset', this.value)">
                    <option value="royal-gold" ${cfg.themePreset === 'royal-gold' ? 'selected' : ''}>👑 Royal Gold &amp; Ivory</option>
                    <option value="emerald-laurel" ${cfg.themePreset === 'emerald-laurel' ? 'selected' : ''}>🌿 DepEd Emerald &amp; Mint</option>
                    <option value="classic-parchment" ${cfg.themePreset === 'classic-parchment' ? 'selected' : ''}>📜 Classic Warm Parchment</option>
                    <option value="modern-minimal" ${cfg.themePreset === 'modern-minimal' ? 'selected' : ''}>🏛️ Clean Modern White</option>
                  </select>
                </div>

                <div class="form-group" style="margin:0;">
                  <label class="form-label">Border Frame Style</label>
                  <select class="form-input" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'borderStyle', this.value)">
                    <option value="double" ${cfg.borderStyle === 'double' ? 'selected' : ''}>🖼️ Double Ornate Frame</option>
                    <option value="solid" ${cfg.borderStyle === 'solid' ? 'selected' : ''}>▣ Solid Accent Frame</option>
                    <option value="minimal" ${cfg.borderStyle === 'minimal' ? 'selected' : ''}>▫️ Minimal Thin Border</option>
                    <option value="none" ${cfg.borderStyle === 'none' ? 'selected' : ''}>🚫 No Border (For Custom Background Frame)</option>
                  </select>
                </div>

                <div class="form-group" style="margin:0;">
                  <label class="form-label">Recipient &amp; Heading Font</label>
                  <select class="form-input" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'fontStyle', this.value)">
                    <option value="classic-serif" ${cfg.fontStyle === 'classic-serif' ? 'selected' : ''}>🏛️ Formal Serif (Georgia)</option>
                    <option value="elegant-script" ${cfg.fontStyle === 'elegant-script' ? 'selected' : ''}>✒️ Elegant Italic Script</option>
                    <option value="modern-sans" ${cfg.fontStyle === 'modern-sans' ? 'selected' : ''}>✨ Modern Bold Sans</option>
                  </select>
                </div>
              </div>

              <!-- UPLOAD LOGOS & CUSTOM BACKGROUND -->
              <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:14px;">
                <div class="cert-asset-upload-box">
                  <div style="font-size:12px;font-weight:800;margin-bottom:6px;">🖼️ Custom Certificate Background</div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <label class="btn btn-teal btn-xs" style="cursor:pointer;">
                      📸 Upload Background
                      <input type="file" accept="image/*" style="display:none;" onchange="app.handleCertificateAssetUpload(event, '${this.escape(sec.id)}', 'bgImageDataUrl')" />
                    </label>
                    ${cfg.bgImageDataUrl ? `
                      <button type="button" class="btn btn-outline btn-xs" onclick="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'bgImageDataUrl', '')">✕ Remove</button>
                    ` : ''}
                  </div>
                  ${cfg.bgImageDataUrl ? `
                    <div style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11px;font-weight:700;">
                      <span>Opacity (${Math.round((Number(cfg.bgOpacity) || 0.35) * 100)}%):</span>
                      <input type="range" min="0.1" max="1" step="0.05" value="${cfg.bgOpacity || 0.35}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'bgOpacity', Number(this.value))" />
                    </div>
                  ` : `<div style="font-size:11px;color:var(--text-muted);margin-top:4px;">Upload any PNG/JPG certificate template frame</div>`}
                </div>

                <div class="cert-asset-upload-box">
                  <div style="font-size:12px;font-weight:800;margin-bottom:6px;">🏫 Left Logo (School Seal)</div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    ${cfg.leftLogoDataUrl ? `<img src="${cfg.leftLogoDataUrl}" alt="Left Logo" style="width:34px;height:34px;object-fit:contain;border-radius:6px;" />` : ''}
                    <label class="btn btn-teal btn-xs" style="cursor:pointer;">
                      📸 Upload Left Logo
                      <input type="file" accept="image/*" style="display:none;" onchange="app.handleCertificateAssetUpload(event, '${this.escape(sec.id)}', 'leftLogoDataUrl')" />
                    </label>
                    ${cfg.leftLogoDataUrl ? `
                      <button type="button" class="btn btn-outline btn-xs" onclick="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'leftLogoDataUrl', '')">✕ Clear</button>
                    ` : ''}
                  </div>
                </div>

                <div class="cert-asset-upload-box">
                  <div style="font-size:12px;font-weight:800;margin-bottom:6px;">🏛️ Right Logo (DepEd / Division Seal)</div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    ${cfg.rightLogoDataUrl ? `<img src="${cfg.rightLogoDataUrl}" alt="Right Logo" style="width:34px;height:34px;object-fit:contain;border-radius:6px;" />` : ''}
                    <label class="btn btn-teal btn-xs" style="cursor:pointer;">
                      📸 Upload Right Logo
                      <input type="file" accept="image/*" style="display:none;" onchange="app.handleCertificateAssetUpload(event, '${this.escape(sec.id)}', 'rightLogoDataUrl')" />
                    </label>
                    ${cfg.rightLogoDataUrl ? `
                      <button type="button" class="btn btn-outline btn-xs" onclick="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'rightLogoDataUrl', '')">✕ Clear</button>
                    ` : ''}
                  </div>
                  <label style="display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;margin-top:6px;cursor:pointer;">
                    <input type="checkbox" ${cfg.showDefaultCrests ? 'checked' : ''} onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'showDefaultCrests', this.checked)" />
                    <span>Show default emblems when no custom logo is uploaded</span>
                  </label>
                </div>
              </div>

              <!-- 2. EDITABLE TEXT TEMPLATE FOR ALL CERTIFICATES IN SECTION -->
              <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-bottom:12px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Header Line 1</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.headerLine1)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'headerLine1', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Header Line 2 (Region / Division)</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.headerLine2)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'headerLine2', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">School Name</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.schoolName)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'schoolName', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Certificate Main Title</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.mainTitle)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'mainTitle', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Intro Phrase</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.introText)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'introText', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Quarter / Period Label ({PERIOD})</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.quarterLabel)}" onchange="app.certQuarterLabel=this.value;app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'quarterLabel', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Date of Awarding ({DATE})</label>
                  <input type="date" class="form-input" value="${this.escape(cfg.awardDate)}" onchange="app.certAwardDate=this.value;app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'awardDate', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Venue / Location ({VENUE})</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.venue)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'venue', this.value)" />
                </div>
              </div>

              <div class="form-grid" style="grid-template-columns:2fr 1fr;gap:10px;margin-bottom:12px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Citation Body Template (Placeholders: <code>{AWARD_TITLE}</code> <code>{METRIC}</code> <code>{SECTION}</code> <code>{PERIOD}</code> <code>{SY}</code>)</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.bodyTemplate)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'bodyTemplate', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Given Date &amp; Venue Line (<code>{DATE}</code> <code>{VENUE}</code>)</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.givenLineTemplate)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'givenLineTemplate', this.value)" />
                </div>
              </div>

              <!-- 3. SIGNATORIES (ADVISER, PRINCIPAL & OPTIONAL 3RD SIGNATORY) -->
              <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Signatory 1 Name</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.sig1Name)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'sig1Name', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Signatory 1 Title</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.sig1Role)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'sig1Role', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Signatory 2 Name</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.sig2Name)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'sig2Name', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Signatory 2 Title</label>
                  <input type="text" class="form-input" value="${this.escape(cfg.sig2Role)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'sig2Role', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Signatory 3 Name (Optional)</label>
                  <input type="text" class="form-input" placeholder="e.g., DR. JUAN DELA CRUZ" value="${this.escape(cfg.sig3Name)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'sig3Name', this.value)" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Signatory 3 Title (Optional)</label>
                  <input type="text" class="form-input" placeholder="e.g., Schools Division Superintendent" value="${this.escape(cfg.sig3Role)}" onchange="app.updateSectionCertificateConfig('${this.escape(sec.id)}', 'sig3Role', this.value)" />
                </div>
              </div>

              <!-- 4. ADD CUSTOM / SPECIAL CERTIFICATE AWARDEE -->
              <form onsubmit="app.addCustomCertificateAwardee(event, '${this.escape(sec.id)}')" style="border-top:1px dashed var(--border-soft);padding-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;align-items:end;">
                <div class="form-group" style="margin:0;">
                  <label class="form-label">➕ Add Custom Award for Learner</label>
                  <select id="customCertLearnerSelect" class="form-input">
                    ${sortedLearners.map(l => `<option value="${this.escape(l.id)}">${this.escape(l.lastName)}, ${this.escape(l.firstName)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Award Title *</label>
                  <input type="text" id="customCertTitleInput" class="form-input" required placeholder="e.g., BEST IN MATHEMATICS / LEADERSHIP AWARD" />
                </div>
                <div class="form-group" style="margin:0;">
                  <label class="form-label">Citation / Reason</label>
                  <input type="text" id="customCertMetricInput" class="form-input" placeholder="e.g., Outstandingleadership and peer mentorship" />
                </div>
                <button type="submit" class="btn btn-primary btn-sm">🏆 Add Custom Certificate</button>
              </form>
            </div>
          ` : ''}
        </div>

        ${filteredAwards.length ? `
          <div class="cert-grid-container">
            ${filteredAwards.map(aw => {
              const ov = cfg.cardOverrides?.[aw.id] || {};
              const syVal = sec.schoolYear || prof.schoolYear || '2026-2027';
              const defaultBodyText = this.formatCertificateTemplateText(cfg.bodyTemplate, {
                awardTitle: aw.title,
                metric: aw.metric,
                section: sec.name,
                period: cfg.quarterLabel,
                sy: syVal,
                date: cfg.awardDate,
                venue: cfg.venue,
                learnerName: aw.fullName
              });
              const defaultGivenText = this.formatCertificateTemplateText(cfg.givenLineTemplate, {
                awardTitle: aw.title,
                metric: aw.metric,
                section: sec.name,
                period: cfg.quarterLabel,
                sy: syVal,
                date: cfg.awardDate,
                venue: cfg.venue,
                learnerName: aw.fullName
              });

              const cardAccent = aw.accent || pStyle.accent;
              const outerBorderCss = cfg.borderStyle === 'none'
                ? 'border:none;'
                : cfg.borderStyle === 'solid'
                ? `border:5px solid ${cardAccent};`
                : cfg.borderStyle === 'minimal'
                ? `border:1.5px solid ${cardAccent};`
                : `border:6px double ${cardAccent};`;
              const innerBorderCss = cfg.borderStyle === 'none'
                ? 'border:none;'
                : `border:2px solid ${pStyle.innerBorder};`;

              const hasLeftLogo = !!cfg.leftLogoDataUrl || cfg.showDefaultCrests;
              const hasRightLogo = !!cfg.rightLogoDataUrl || cfg.showDefaultCrests;

              return `
                <div class="deped-certificate-card" style="background:${pStyle.cardBg};color:${pStyle.textColor};${outerBorderCss}position:relative;overflow:hidden;">
                  ${cfg.bgImageDataUrl ? `
                    <div class="deped-cert-bg-layer" style="background-image:url('${cfg.bgImageDataUrl}');opacity:${Number(cfg.bgOpacity) || 0.35};"></div>
                  ` : ''}

                  <div class="no-print cert-card-floating-tools">
                    <button
                      type="button"
                      class="cons-ext-mini-btn"
                      onclick="app.applySingleCardEditsToAllInSection('${this.escape(sec.id)}', '${this.escape(aw.id)}')"
                      title="Apply any inline text changes on this certificate to ALL certificates in ${this.escape(sec.name)}"
                    >
                      ✨ Apply Text to All in Section
                    </button>
                    ${Object.keys(ov).length ? `
                      <button
                        type="button"
                        class="cons-ext-mini-btn"
                        onclick="app.resetSingleCardCertificateOverride('${this.escape(sec.id)}', '${this.escape(aw.id)}')"
                        title="Reset individual edits on this card"
                      >
                        🔄 Reset Card
                      </button>
                    ` : ''}
                    ${aw.isCustom ? `
                      <button
                        type="button"
                        class="cons-ext-mini-btn danger"
                        onclick="app.deleteCustomCertificateAwardee('${this.escape(sec.id)}', '${this.escape(aw.id)}')"
                        title="Delete this custom award"
                      >
                        🗑️
                      </button>
                    ` : ''}
                  </div>

                  <div class="deped-cert-inner" style="${innerBorderCss}position:relative;z-index:2;">
                    <div class="deped-cert-header-row">
                      <div class="deped-cert-logo-slot">
                        ${cfg.leftLogoDataUrl
                          ? `<img src="${cfg.leftLogoDataUrl}" alt="School Seal" class="deped-cert-logo-img" />`
                          : cfg.showDefaultCrests
                          ? `<div class="deped-cert-default-crest" style="border-color:${cardAccent};color:${cardAccent};">🏫</div>`
                          : ''}
                      </div>

                      <div class="deped-cert-header" style="flex:1;">
                        <div
                          contenteditable="true"
                          class="cert-editable-field"
                          style="font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;opacity:0.8;"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'headerLine1', this.innerText)"
                        >${this.escape(ov.headerLine1 || cfg.headerLine1)}</div>
                        <div
                          contenteditable="true"
                          class="cert-editable-field"
                          style="font-size:10.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;opacity:0.75;"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'headerLine2', this.innerText)"
                        >${this.escape(ov.headerLine2 || cfg.headerLine2)}</div>
                        <div
                          contenteditable="true"
                          class="cert-editable-field"
                          style="font-size:16px;font-weight:900;margin-top:3px;"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'schoolName', this.innerText)"
                        >${this.escape(ov.schoolName || cfg.schoolName)}</div>
                      </div>

                      <div class="deped-cert-logo-slot">
                        ${cfg.rightLogoDataUrl
                          ? `<img src="${cfg.rightLogoDataUrl}" alt="DepEd Seal" class="deped-cert-logo-img" />`
                          : cfg.showDefaultCrests
                          ? `<div class="deped-cert-default-crest" style="border-color:${cardAccent};color:${cardAccent};">🏛️</div>`
                          : ''}
                      </div>
                    </div>

                    <div
                      contenteditable="true"
                      class="deped-cert-title cert-editable-field"
                      style="color:${cardAccent};${recipientFontCss}"
                      onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'mainTitle', this.innerText)"
                    >${this.escape(ov.mainTitle || cfg.mainTitle)}</div>

                    <div
                      contenteditable="true"
                      class="cert-editable-field"
                      style="font-size:12.5px;font-style:italic;opacity:0.8;"
                      onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'introText', this.innerText)"
                    >${this.escape(ov.introText || cfg.introText)}</div>

                    <div
                      contenteditable="true"
                      class="deped-cert-recipient cert-editable-field"
                      style="${recipientFontCss}border-bottom-color:${cardAccent};"
                      onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'recipientName', this.innerText)"
                    >${this.escape((ov.recipientName || aw.fullName).toUpperCase())}</div>

                    <div
                      contenteditable="true"
                      class="cert-editable-field"
                      style="font-size:13.5px;max-width:560px;margin:0 auto;line-height:1.6;font-weight:600;"
                      onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'bodyText', this.innerText)"
                    >${this.escape(ov.bodyText || defaultBodyText)}</div>

                    <div
                      contenteditable="true"
                      class="cert-editable-field"
                      style="font-size:11.5px;opacity:0.82;margin-top:12px;font-weight:700;"
                      onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'givenText', this.innerText)"
                    >${this.escape(ov.givenText || defaultGivenText)}</div>

                    <div class="sf9-signatures" style="margin-top:24px;">
                      <div class="sf9-sig-box">
                        <div
                          contenteditable="true"
                          class="sf9-sig-name cert-editable-field"
                          style="border-bottom-color:${pStyle.textColor};"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'sig1Name', this.innerText)"
                        >${this.escape(ov.sig1Name || cfg.sig1Name)}</div>
                        <div
                          contenteditable="true"
                          class="sf9-sig-role cert-editable-field"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'sig1Role', this.innerText)"
                        >${this.escape(ov.sig1Role || cfg.sig1Role)}</div>
                      </div>
                      <div class="sf9-sig-box">
                        <div
                          contenteditable="true"
                          class="sf9-sig-name cert-editable-field"
                          style="border-bottom-color:${pStyle.textColor};"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'sig2Name', this.innerText)"
                        >${this.escape(ov.sig2Name || cfg.sig2Name)}</div>
                        <div
                          contenteditable="true"
                          class="sf9-sig-role cert-editable-field"
                          onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'sig2Role', this.innerText)"
                        >${this.escape(ov.sig2Role || cfg.sig2Role)}</div>
                      </div>
                      ${(cfg.sig3Name || ov.sig3Name) ? `
                        <div class="sf9-sig-box">
                          <div
                            contenteditable="true"
                            class="sf9-sig-name cert-editable-field"
                            style="border-bottom-color:${pStyle.textColor};"
                            onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'sig3Name', this.innerText)"
                          >${this.escape(ov.sig3Name || cfg.sig3Name)}</div>
                          <div
                            contenteditable="true"
                            class="sf9-sig-role cert-editable-field"
                            onblur="app.saveInlineCertificateEdit('${this.escape(sec.id)}', '${this.escape(aw.id)}', 'sig3Role', this.innerText)"
                          >${this.escape(ov.sig3Role || cfg.sig3Role)}</div>
                        </div>
                      ` : ''}
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">🏆</div>
            <h3>No Qualifiers Found for This Filter Yet</h3>
            <p style="margin:6px 0 14px;">Encode learner scores in Classrooms / Master Grades, log attendance in SF2, or open <strong>Customize Background, Logo &amp; Template</strong> above to add a Custom Awardee.</p>
          </div>
        `}
      `;
    },

    exportCertificateAwardeesXlsx(secId) {
      const XLSX = window.XLSX;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!XLSX || !sec) return;
      const awards = this.computeSectionCertificateAwardees(sec);
      const rows = [
        ['OFFICIAL DEPED HONOR ROLL & CERTIFICATE AWARDEES LIST'],
        ['Section', sec.name, 'Period', this.certQuarterLabel, 'Date', this.certAwardDate],
        [],
        ['LRN', 'Learner Full Name', 'Gender', 'Award Title', 'Category', 'Citation Metric']
      ];
      awards.forEach(a => {
        rows.push([a.learner.lrn || '', a.fullName, a.learner.gender || '', a.title, a.category.toUpperCase(), a.metric]);
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Awardees_Roll');
      const safeName = String(sec.name || 'Section').replace(/[^a-zA-Z0-9_-]/g, '_');
      XLSX.writeFile(wb, `DepEd_Awardees_${safeName}.xlsx`);
      this.toast('📥 Exported Official Honor & Awardees Roll (.xlsx)!');
    },

    // =========================================================================
    // 3. SMEA / LAC NARRATIVE & ACCOMPLISHMENT SUMMARY REPORT BUILDER
    // =========================================================================
    renderSmeaReportBuilderTab(sec) {
      const prof = this.data.teacherProfile || {};
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const attSummary = this.computeSectionAttendanceSummaryByLearner(sec);
      const summaries = resFinal.learnersSummary || [];

      const bands = {
        outstanding: summaries.filter(x => x.generalAverage >= 90).length,
        verySatisfactory: summaries.filter(x => x.generalAverage >= 85 && x.generalAverage <= 89).length,
        satisfactory: summaries.filter(x => x.generalAverage >= 80 && x.generalAverage <= 84).length,
        fairlySatisfactory: summaries.filter(x => x.generalAverage >= 75 && x.generalAverage <= 79).length,
        didNotMeet: summaries.filter(x => x.generalAverage > 0 && x.generalAverage < 75).length
      };

      const sectionClassrooms = (this.data.classrooms || []).filter(c => c.sectionId === sec.id);
      const clsIds = new Set(sectionClassrooms.map(c => c.id));
      const sectionExams = (this.data.exams || []).filter(ex => clsIds.has(ex.classroomId) || ex.sectionId === sec.id);
      const OMR = window.OMRScanner;

      const examMpsRows = sectionExams.map(ex => {
        const an = OMR ? OMR.computeExamAnalytics(ex, ex.scans || []) : { mpsPercent: 0, meanScore: 0, totalTakers: 0, itemAnalysis: [] };
        const leastLearned = (an.itemAnalysis || [])
          .slice()
          .sort((a, b) => a.correctPercent - b.correctPercent)
          .slice(0, 3)
          .map(it => {
            const comp = this.getCompetencyForExamItem(ex, it.itemNumber);
            return `Item #${it.itemNumber} (${it.correctPercent}%${comp ? ' — ' + comp.competency : ''})`;
          });
        return { exam: ex, analytics: an, leastLearned };
      });

      const smeaRec = this.data.smeaReports[sec.id] || {
        strengths: 'High learner participation in Performance Tasks and hands-on collaborative activities.',
        challenges: 'Some learners need targeted remediation in multi-step problem solving and reading comprehension.',
        actionPlan: 'Conduct weekly peer-assisted catch-up sessions and send Parent Progress Slips for early intervention.'
      };

      return `
        <div class="no-print toolkit-control-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <strong>📑 School Monitoring, Evaluation &amp; Adjustment (SMEA) / LAC Report</strong>
            <div style="font-size:12px;color:var(--text-muted);">Auto-compiled from Master Grades, SF2 Attendance, and Yes-Assess MPS</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-emerald btn-sm" onclick="app.exportSmeaReportXlsx('${this.escape(sec.id)}')">
              📥 Export SMEA Matrix (.xlsx)
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
              🖨️ Print Official SMEA Report
            </button>
          </div>
        </div>

        <div class="sf9-card-sheet">
          <div class="sf9-header">
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:var(--text-muted);">
              Department of Education • ${this.escape(prof.region || 'CARAGA')} • ${this.escape(prof.division || 'Agusan del Norte')}
            </div>
            <h2 style="font-size:18px;font-weight:900;margin:3px 0;">${this.escape(prof.schoolName || 'JALIOBONG NATIONAL HIGH SCHOOL')}</h2>
            <div style="font-size:12.5px;font-weight:800;color:var(--purple-main);">
              QUARTERLY SMEA &amp; INSTRUCTIONAL ACCOMPLISHMENT REPORT — ${this.escape(sec.name)}
            </div>
          </div>

          <div class="sf9-two-col">
            <div>
              <div class="sf9-section-title">I. Learner Proficiency Distribution (DepEd DO 8, s. 2015)</div>
              <table class="deped-table sf9-table">
                <thead>
                  <tr>
                    <th style="text-align:left;">Descriptor &amp; Grading Scale</th>
                    <th style="width:90px;">Learners</th>
                    <th style="width:90px;">Share</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td style="text-align:left;">Outstanding (90–100)</td><td style="text-align:center;font-weight:800;">${bands.outstanding}</td><td style="text-align:center;">${summaries.length ? Math.round((bands.outstanding / summaries.length) * 100) : 0}%</td></tr>
                  <tr><td style="text-align:left;">Very Satisfactory (85–89)</td><td style="text-align:center;font-weight:800;">${bands.verySatisfactory}</td><td style="text-align:center;">${summaries.length ? Math.round((bands.verySatisfactory / summaries.length) * 100) : 0}%</td></tr>
                  <tr><td style="text-align:left;">Satisfactory (80–84)</td><td style="text-align:center;font-weight:800;">${bands.satisfactory}</td><td style="text-align:center;">${summaries.length ? Math.round((bands.satisfactory / summaries.length) * 100) : 0}%</td></tr>
                  <tr><td style="text-align:left;">Fairly Satisfactory (75–79)</td><td style="text-align:center;font-weight:800;">${bands.fairlySatisfactory}</td><td style="text-align:center;">${summaries.length ? Math.round((bands.fairlySatisfactory / summaries.length) * 100) : 0}%</td></tr>
                  <tr><td style="text-align:left;color:#DC2626;font-weight:800;">Did Not Meet Expectations (&lt;75)</td><td style="text-align:center;font-weight:800;color:#DC2626;">${bands.didNotMeet}</td><td style="text-align:center;color:#DC2626;">${summaries.length ? Math.round((bands.didNotMeet / summaries.length) * 100) : 0}%</td></tr>
                </tbody>
              </table>
            </div>

            <div>
              <div class="sf9-section-title">II. Assessment MPS &amp; Least Learned Competencies (Yes-Assess)</div>
              <table class="deped-table sf9-table">
                <thead>
                  <tr>
                    <th style="text-align:left;">Assessment</th>
                    <th style="width:68px;">MPS</th>
                    <th style="text-align:left;">Least Learned Items / Competencies</th>
                  </tr>
                </thead>
                <tbody>
                  ${examMpsRows.length ? examMpsRows.map(r => `
                    <tr>
                      <td style="text-align:left;font-weight:700;">${this.escape(r.exam.title)}</td>
                      <td style="text-align:center;font-weight:900;">${r.analytics.mpsPercent}%</td>
                      <td style="text-align:left;font-size:11px;">${this.escape(r.leastLearned.join('; ') || 'No scans yet')}</td>
                    </tr>
                  `).join('') : `<tr><td colspan="3" style="text-align:center;padding:12px;">No Yes-Assess exams recorded for this section yet.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>

          <div class="sf9-section-title" style="margin-top:14px;">III. Narrative Accomplishments, Challenges &amp; Catch-Up Action Plan</div>
          <div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;">
            <div class="form-group">
              <label class="form-label">Key Strengths &amp; Best Practices</label>
              <textarea class="form-textarea" rows="3" oninput="app.updateSmeaNarrative('${this.escape(sec.id)}', 'strengths', this.value)">${this.escape(smeaRec.strengths)}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Instructional Gaps / Challenges Identified</label>
              <textarea class="form-textarea" rows="3" oninput="app.updateSmeaNarrative('${this.escape(sec.id)}', 'challenges', this.value)">${this.escape(smeaRec.challenges)}</textarea>
            </div>
            <div class="form-group">
              <label class="form-label">Intervention &amp; LAC Action Plan</label>
              <textarea class="form-textarea" rows="3" oninput="app.updateSmeaNarrative('${this.escape(sec.id)}', 'actionPlan', this.value)">${this.escape(smeaRec.actionPlan)}</textarea>
            </div>
          </div>

          <div class="sf9-signatures">
            <div class="sf9-sig-box">
              <div class="sf9-sig-name">${this.escape((prof.name || 'SUBJECT TEACHER / ADVISER').toUpperCase())}</div>
              <div class="sf9-sig-role">Prepared By</div>
            </div>
            <div class="sf9-sig-box">
              <div class="sf9-sig-name">${this.escape((prof.schoolHead || 'SCHOOL PRINCIPAL').toUpperCase())}</div>
              <div class="sf9-sig-role">Noted By</div>
            </div>
          </div>
        </div>
      `;
    },

    updateSmeaNarrative(secId, field, val) {
      this.ensureToolkitData();
      if (!this.data.smeaReports[secId]) {
        this.data.smeaReports[secId] = { strengths: '', challenges: '', actionPlan: '' };
      }
      this.data.smeaReports[secId][field] = val;
      this.saveData(null);
    },

    exportSmeaReportXlsx(secId) {
      const XLSX = window.XLSX;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!XLSX || !sec) return;
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const summaries = resFinal.learnersSummary || [];
      const smea = (this.data.smeaReports && this.data.smeaReports[secId]) || {};

      const rows = [
        ['DEPED SMEA & ACCOMPLISHMENT REPORT MATRIX'],
        ['Section', sec.name, 'School Year', sec.schoolYear || '2026-2027', 'Total Learners', summaries.length],
        ['Section General Average', resFinal.sectionOverallAvg],
        [],
        ['PROFICIENCY LEVEL', 'LEARNER COUNT'],
        ['Outstanding (90-100)', summaries.filter(x => x.generalAverage >= 90).length],
        ['Very Satisfactory (85-89)', summaries.filter(x => x.generalAverage >= 85 && x.generalAverage <= 89).length],
        ['Satisfactory (80-84)', summaries.filter(x => x.generalAverage >= 80 && x.generalAverage <= 84).length],
        ['Fairly Satisfactory (75-79)', summaries.filter(x => x.generalAverage >= 75 && x.generalAverage <= 79).length],
        ['Did Not Meet Expectations (<75)', summaries.filter(x => x.generalAverage > 0 && x.generalAverage < 75).length],
        [],
        ['NARRATIVE SECTION', 'DETAILS'],
        ['Strengths & Best Practices', smea.strengths || ''],
        ['Challenges / Least Learned Gaps', smea.challenges || ''],
        ['Action Plan / Remediation', smea.actionPlan || '']
      ];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'SMEA_Report');
      XLSX.writeFile(wb, `DepEd_SMEA_Report_${String(sec.name).replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
      this.toast('📥 Exported SMEA Accomplishment Matrix (.xlsx)!');
    },

    // =========================================================================
    // 4. CLASSROOM TOOLKIT: PT RUBRIC BUILDER & GRADER -> DIRECT ECR PUSH
    // =========================================================================
    getOrInitItemRubric(cls, termNum, itemId) {
      this.ensureToolkitData();
      const termRec = this.getTermRecord(cls, termNum);
      const allItems = [
        ...(termRec.ww?.items || []),
        ...(termRec.pt?.items || []),
        ...(termRec.st?.items || []),
        ...(termRec.te?.items || [])
      ];
      const itemObj = allItems.find(it => it.id === itemId) || termRec.pt?.items?.[0] || { id: 'pt1', label: 'PT 1', hps: 30 };
      const key = `T${termNum}_${itemObj.id}`;
      if (!cls.rubrics[key]) {
        const hps = Number(itemObj.hps) || 30;
        const c1 = Math.round(hps * 0.4);
        const c2 = Math.round(hps * 0.35);
        const c3 = Math.max(1, hps - c1 - c2);
        cls.rubrics[key] = {
          itemId: itemObj.id,
          termNum,
          criteria: [
            { id: 'c1', name: 'Content & Mastery of Competency', maxPoints: c1 },
            { id: 'c2', name: 'Execution, Quality & Creativity', maxPoints: c2 },
            { id: 'c3', name: 'Collaboration & Timeliness', maxPoints: c3 }
          ],
          learnerRatings: {} // { [learnerId]: { c1: pts, c2: pts, c3: pts } }
        };
      }
      return { rubric: cls.rubrics[key], itemObj, key };
    },

    renderClassroomRubricSection(cls, sec) {
      const termRec = this.getTermRecord(cls, this.activeTerm);
      const gradableItems = [
        ...(termRec.pt?.items || []).map(it => ({ ...it, group: 'Performance Task (PT)' })),
        ...(termRec.ww?.items || []).map(it => ({ ...it, group: 'Written Work (WW)' }))
      ];
      if (!gradableItems.some(it => it.id === this.rubricSelectedItemId)) {
        this.rubricSelectedItemId = gradableItems[0]?.id || 'pt1';
      }

      const { rubric, itemObj } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      const totalRubricMax = rubric.criteria.reduce((s, c) => s + (Number(c.maxPoints) || 0), 0);
      const learners = this.getSortedLearners(sec ? sec.learners || [] : []);

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <div class="term-pills">
                ${[1, 2, 3].map(t => `
                  <button type="button" class="term-pill-btn ${this.activeTerm === t ? 'active' : ''}" onclick="app.setActiveTerm(${t})">
                    Term ${t}
                  </button>
                `).join('')}
              </div>

              <select class="form-input" style="width:auto;min-width:210px;padding:7px 12px;font-weight:800;" onchange="app.rubricSelectedItemId=this.value;app.render();">
                ${gradableItems.map(it => `<option value="${it.id}" ${it.id === itemObj.id ? 'selected' : ''}>🎯 ${this.escape(it.label)} — HPS: ${it.hps} (${it.group})</option>`).join('')}
              </select>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="app.addRubricCriterion('${this.escape(cls.id)}')">
                ➕ Add Criterion
              </button>
              <button type="button" class="btn btn-teal btn-sm" onclick="app.exportRubricScoresXlsx('${this.escape(cls.id)}')">
                📥 Export Rubric (.xlsx)
              </button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                📤 Import Rubric (.xlsx)
                <input type="file" accept=".xlsx,.xls" style="display:none;" onchange="app.importRubricScoresXlsx(event, '${this.escape(cls.id)}')" />
              </label>
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.pushRubricScoresToClassRecord('${this.escape(cls.id)}')">
                💾 Push All Totals to ${this.escape(itemObj.label)} in E-Class Record
              </button>
            </div>
          </div>

          <!-- RUBRIC CRITERIA EDITOR -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin-top:12px;">
            ${rubric.criteria.map((c, cIdx) => `
              <div style="background:rgba(148,163,184,0.08);border:1.5px solid var(--border-soft);border-radius:12px;padding:10px 12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
                  <span style="font-size:11px;font-weight:800;color:var(--purple-main);">CRITERION ${cIdx + 1}</span>
                  ${rubric.criteria.length > 1 ? `<button type="button" class="cons-ext-mini-btn danger" onclick="app.removeRubricCriterion('${this.escape(cls.id)}', '${c.id}')">✕</button>` : ''}
                </div>
                <input type="text" class="form-input" style="padding:5px 8px;font-size:12.5px;margin-bottom:6px;" value="${this.escape(c.name)}" onchange="app.updateRubricCriterion('${this.escape(cls.id)}', '${c.id}', 'name', this.value)" />
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:700;">
                  <span>Max Points:</span>
                  <input type="number" min="1" max="100" class="form-input" style="width:68px;padding:4px 6px;text-align:center;font-weight:800;" value="${c.maxPoints}" onchange="app.updateRubricCriterion('${this.escape(cls.id)}', '${c.id}', 'maxPoints', this.value)" />
                </div>
              </div>
            `).join('')}
          </div>
          <div style="font-size:12px;font-weight:700;color:var(--text-muted);margin-top:8px;">
            📌 Total Rubric Points: <strong>${totalRubricMax} pts</strong> (Target Item HPS in Class Record: <strong>${itemObj.hps} pts</strong> — pushing scores will sync both learner scores and HPS=${totalRubricMax} automatically).
          </div>
        </div>

        <!-- LEARNER RUBRIC SCORING TABLE -->
        <div class="consolidated-table-wrap">
          <table class="consolidated-table">
            <thead>
              <tr class="cons-col-header">
                <th style="width:44px;">No.</th>
                <th style="text-align:left;min-width:210px;">Learner Name</th>
                ${rubric.criteria.map(c => `<th style="min-width:140px;">${this.escape(c.name)}<br><span style="font-size:10px;color:var(--purple-main);">Max: ${c.maxPoints} pts</span></th>`).join('')}
                <th style="width:95px;" class="cons-metric-th">Rubric Total<br>(/${totalRubricMax})</th>
                <th style="width:110px;" class="cons-metric-th">In Class Record<br>(${this.escape(itemObj.label)})</th>
              </tr>
            </thead>
            <tbody>
              ${learners.map((l, idx) => {
                const lMap = rubric.learnerRatings[l.id] || {};
                let sumPts = 0;
                let hasAny = false;
                rubric.criteria.forEach(c => {
                  if (typeof lMap[c.id] === 'number' && !isNaN(lMap[c.id])) {
                    sumPts += lMap[c.id];
                    hasAny = true;
                  }
                });
                const currentEcrScore = termRec.scores?.[l.id]?.[itemObj.id] ?? '—';
                return `
                  <tr class="cons-row">
                    <td class="cons-cell-num">${idx + 1}</td>
                    <td style="text-align:left;font-weight:700;">${this.escape(l.lastName)}, ${this.escape(l.firstName)}</td>
                    ${rubric.criteria.map(c => {
                      const curVal = lMap[c.id] ?? '';
                      const maxP = Number(c.maxPoints) || 10;
                      const p100 = maxP;
                      const p85 = Math.max(1, Math.round(maxP * 0.85));
                      const p75 = Math.max(1, Math.round(maxP * 0.75));
                      return `
                        <td style="text-align:center;">
                          <div style="display:flex;align-items:center;justify-content:center;gap:4px;flex-wrap:wrap;">
                            <input
                              type="number"
                              min="0"
                              max="${maxP}"
                              class="cons-ext-grade-input"
                              value="${curVal}"
                              placeholder="0-${maxP}"
                              onchange="app.setLearnerRubricScore('${this.escape(cls.id)}', '${this.escape(l.id)}', '${c.id}', this.value)"
                            />
                            <div class="no-print" style="display:flex;gap:2px;">
                              <button type="button" class="cons-ext-mini-btn" onclick="app.setLearnerRubricScore('${this.escape(cls.id)}', '${this.escape(l.id)}', '${c.id}', ${p100})" title="Full points (${p100})">${p100}</button>
                              <button type="button" class="cons-ext-mini-btn" onclick="app.setLearnerRubricScore('${this.escape(cls.id)}', '${this.escape(l.id)}', '${c.id}', ${p85})" title="Proficient (${p85})">${p85}</button>
                              <button type="button" class="cons-ext-mini-btn" onclick="app.setLearnerRubricScore('${this.escape(cls.id)}', '${this.escape(l.id)}', '${c.id}', ${p75})" title="Developing (${p75})">${p75}</button>
                            </div>
                          </div>
                        </td>
                      `;
                    }).join('')}
                    <td style="text-align:center;font-weight:900;font-size:14px;color:var(--purple-main);">${hasAny ? sumPts : '—'}</td>
                    <td style="text-align:center;font-weight:800;color:#059669;">${currentEcrScore}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    },

    updateRubricCriterion(clsId, critId, field, val) {
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      if (!cls) return;
      const { rubric } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      const crit = rubric.criteria.find(c => c.id === critId);
      if (!crit) return;
      if (field === 'maxPoints') {
        crit.maxPoints = Math.max(1, Math.min(100, Math.round(Number(val) || 10)));
      } else {
        crit.name = String(val || '').trim() || 'Criterion';
      }
      this.saveData(null);
      this.render();
    },

    addRubricCriterion(clsId) {
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      if (!cls) return;
      const { rubric } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      rubric.criteria.push({
        id: 'c' + Date.now().toString(36),
        name: `Criterion ${rubric.criteria.length + 1}`,
        maxPoints: 10
      });
      this.saveData('➕ Added rubric criterion.');
      this.render();
    },

    removeRubricCriterion(clsId, critId) {
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      if (!cls) return;
      const { rubric } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      if (rubric.criteria.length <= 1) return;
      rubric.criteria = rubric.criteria.filter(c => c.id !== critId);
      this.saveData('🗑️ Removed rubric criterion.');
      this.render();
    },

    setLearnerRubricScore(clsId, learnerId, critId, rawVal) {
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      if (!cls) return;
      const { rubric } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      const crit = rubric.criteria.find(c => c.id === critId);
      if (!crit) return;
      if (!rubric.learnerRatings[learnerId]) rubric.learnerRatings[learnerId] = {};

      const str = String(rawVal ?? '').trim();
      if (str === '') {
        delete rubric.learnerRatings[learnerId][critId];
      } else {
        const num = Math.max(0, Math.min(Number(crit.maxPoints) || 100, Math.round(Number(str) || 0)));
        rubric.learnerRatings[learnerId][critId] = num;
      }
      this.saveData(null);
      this.render();
    },

    pushRubricScoresToClassRecord(clsId) {
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      if (!cls) return;
      const { rubric, itemObj } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      const termRec = this.getTermRecord(cls, this.activeTerm);
      const totalRubricMax = rubric.criteria.reduce((s, c) => s + (Number(c.maxPoints) || 0), 0);

      if (totalRubricMax > 0) {
        itemObj.hps = totalRubricMax;
        itemObj.hasExplicitHps = true;
      }
      if (!termRec.scores) termRec.scores = {};

      let pushedCount = 0;
      Object.entries(rubric.learnerRatings || {}).forEach(([learnerId, cMap]) => {
        let sum = 0;
        let hasVal = false;
        rubric.criteria.forEach(c => {
          if (typeof cMap[c.id] === 'number' && !isNaN(cMap[c.id])) {
            sum += cMap[c.id];
            hasVal = true;
          }
        });
        if (hasVal) {
          if (!termRec.scores[learnerId]) termRec.scores[learnerId] = {};
          termRec.scores[learnerId][itemObj.id] = sum;
          pushedCount++;
        }
      });

      this.saveData(`✅ Pushed ${pushedCount} rubric score(s) to ${itemObj.label} (Term ${this.activeTerm} E-Class Record)!`);
      this.render();
    },

    exportRubricScoresXlsx(clsId) {
      const XLSX = window.XLSX;
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      const sec = (this.data.sections || []).find(s => s.id === cls?.sectionId);
      if (!XLSX || !cls || !sec) return;
      const { rubric, itemObj } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
      const rows = [
        ['PERFORMANCE TASK RUBRIC GRADING SHEET'],
        ['Subject', cls.subjectName, 'Section', sec.name, 'Term', `Term ${this.activeTerm}`, 'Item', itemObj.label],
        [],
        ['LRN', 'Last Name', 'First Name', ...rubric.criteria.map(c => `${c.name} (Max ${c.maxPoints})`), 'Total Score']
      ];
      this.getSortedLearners(sec.learners || []).forEach(l => {
        const lMap = rubric.learnerRatings[l.id] || {};
        const pts = rubric.criteria.map(c => (typeof lMap[c.id] === 'number' ? lMap[c.id] : ''));
        const total = pts.some(p => p !== '') ? pts.reduce((a, b) => a + (Number(b) || 0), 0) : '';
        rows.push([l.lrn || '', l.lastName || '', l.firstName || '', ...pts, total]);
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Rubric_Scores');
      XLSX.writeFile(wb, `Rubric_${String(cls.subjectName).replace(/[^a-zA-Z0-9_-]/g, '_')}_${itemObj.id}.xlsx`);
      this.toast('📥 Exported Rubric Grading Sheet (.xlsx)!');
    },

    async importRubricScoresXlsx(e, clsId) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file || !window.XLSX) return;
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      const sec = (this.data.sections || []).find(s => s.id === cls?.sectionId);
      if (!cls || !sec) return;

      try {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const hIdx = rows.findIndex(r => r.some(c => /last\s*name/i.test(String(c))));
        if (hIdx === -1) return;

        const { rubric } = this.getOrInitItemRubric(cls, this.activeTerm, this.rubricSelectedItemId);
        let count = 0;
        for (let r = hIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          const lrn = String(row[0] || '').trim();
          const lastName = String(row[1] || '').trim();
          const firstName = String(row[2] || '').trim();
          const match = this.findMatchingSectionLearner(sec.learners || [], { lrn, lastName, firstName });
          if (!match) continue;
          if (!rubric.learnerRatings[match.id]) rubric.learnerRatings[match.id] = {};
          rubric.criteria.forEach((c, idx) => {
            const raw = row[3 + idx];
            if (raw !== '' && !isNaN(Number(raw))) {
              rubric.learnerRatings[match.id][c.id] = Math.max(0, Math.min(c.maxPoints, Math.round(Number(raw))));
            }
          });
          count++;
        }
        this.pushRubricScoresToClassRecord(cls.id);
        this.toast(`✅ Imported & pushed rubric scores for ${count} learner(s)!`);
      } catch (err) {
        this.toast('❌ Failed to import Rubric Excel file.', 'error');
      }
    },

    // =========================================================================
    // 5. DLL / DLP WEEKLY CLASS SCHEDULE & TIMETABLE GRID
    // =========================================================================
    renderClassroomDllScheduleSection(cls, sec) {
      this.ensureToolkitData();
      const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
      const allSched = this.data.weeklySchedule || [];

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:17px;">🗓️ DLL / DLP Weekly Class Schedule &amp; Competency Timetable</h3>
              <p style="font-size:12px;color:var(--text-muted);margin:2px 0 0;">Track your Monday–Friday teaching periods, target MELCs/competencies, and push directly to your Lesson Log.</p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-teal btn-sm" onclick="app.exportWeeklyScheduleXlsx()">
                📥 Export DLL Schedule (.xlsx)
              </button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                📤 Import DLL Schedule (.xlsx)
                <input type="file" accept=".xlsx,.xls" style="display:none;" onchange="app.importWeeklyScheduleXlsx(event)" />
              </label>
            </div>
          </div>

          <form onsubmit="app.addWeeklyScheduleEntry(event, '${this.escape(cls.id)}', '${this.escape(sec ? sec.id : '')}')" class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Day</label>
              <select id="dllDayInput" class="form-input">
                ${days.map(d => `<option value="${d}">${d}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Time Period</label>
              <input type="text" id="dllTimeInput" class="form-input" required placeholder="08:30 - 09:30" value="08:30 - 09:30" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">DLL Week</label>
              <input type="text" id="dllWeekInput" class="form-input" required placeholder="Week 2" value="Week 2" />
            </div>
            <div class="form-group" style="margin:0;grid-column:span 2;">
              <label class="form-label">Target MELC / Lesson Competency *</label>
              <input type="text" id="dllCompInput" class="form-input" required placeholder="e.g., Solves problems involving quadratic functions" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">➕ Add to Timetable</button>
          </form>
        </div>

        <div class="dll-timetable-grid">
          ${days.map(day => {
            const entries = allSched.filter(x => x.day === day);
            return `
              <div class="dll-day-column">
                <div class="dll-day-header">${day} (${entries.length})</div>
                <div style="display:flex;flex-direction:column;gap:8px;padding:10px;">
                  ${entries.length ? entries.map(item => {
                    const itemCls = (this.data.classrooms || []).find(c => c.id === item.classroomId);
                    const itemSec = (this.data.sections || []).find(s => s.id === item.sectionId);
                    return `
                      <div class="dll-slot-card">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                          <span style="font-size:11px;font-weight:900;color:var(--purple-main);">⏰ ${this.escape(item.timeSlot)}</span>
                          <span style="font-size:10.5px;font-weight:800;background:rgba(16,185,129,0.14);color:#059669;padding:2px 7px;border-radius:99px;">${this.escape(item.dllWeek)}</span>
                        </div>
                        <div style="font-weight:800;font-size:13px;margin-top:4px;">
                          ${this.escape(itemCls ? itemCls.subjectName : cls.subjectName)} • ${this.escape(itemSec ? itemSec.name : (sec ? sec.name : ''))}
                        </div>
                        <div style="font-size:12px;color:var(--text-muted);margin-top:3px;line-height:1.35;">
                          ${this.escape(item.competency)}
                        </div>
                        <div class="no-print" style="display:flex;justify-content:space-between;gap:6px;margin-top:8px;">
                          <button type="button" class="cons-ext-mini-btn" onclick="app.pushScheduleSlotToLessonLog('${item.id}', '${this.escape(cls.id)}')">
                            📖 Send to Lesson Log
                          </button>
                          <button type="button" class="cons-ext-mini-btn danger" onclick="app.deleteWeeklyScheduleEntry('${item.id}')">🗑️</button>
                        </div>
                      </div>
                    `;
                  }).join('') : `<div style="font-size:12px;color:var(--text-muted);text-align:center;padding:16px 6px;">No periods logged</div>`}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    },

    addWeeklyScheduleEntry(e, clsId, secId) {
      e.preventDefault();
      this.ensureToolkitData();
      const day = document.getElementById('dllDayInput')?.value || 'Monday';
      const timeSlot = (document.getElementById('dllTimeInput')?.value || '').trim();
      const dllWeek = (document.getElementById('dllWeekInput')?.value || '').trim();
      const competency = (document.getElementById('dllCompInput')?.value || '').trim();
      if (!competency) return;

      this.data.weeklySchedule.push({
        id: 'sched-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        day,
        timeSlot,
        dllWeek,
        competency,
        classroomId: clsId,
        sectionId: secId,
        status: 'Planned'
      });
      this.saveData(`🗓️ Added ${day} (${timeSlot}) to DLL Weekly Schedule!`);
      this.render();
    },

    deleteWeeklyScheduleEntry(id) {
      this.ensureToolkitData();
      this.data.weeklySchedule = this.data.weeklySchedule.filter(x => x.id !== id);
      if (this.recordDeletionTombstone) this.recordDeletionTombstone('weeklySchedule', id);
      this.saveData('🗑️ Removed schedule slot.');
      this.render();
    },

    pushScheduleSlotToLessonLog(schedId, fallbackClsId) {
      this.ensureToolkitData();
      const slot = (this.data.weeklySchedule || []).find(x => x.id === schedId);
      if (!slot) return;
      const targetCls = (this.data.classrooms || []).find(c => c.id === (slot.classroomId || fallbackClsId));
      if (!targetCls) return;
      if (!Array.isArray(targetCls.lessonLogs)) targetCls.lessonLogs = [];
      targetCls.lessonLogs.unshift({
        id: 'les-' + Date.now(),
        title: `${slot.dllWeek}: ${slot.competency}`,
        term: this.activeTerm || 1,
        targetDate: this.attendanceDate,
        notes: `Scheduled for ${slot.day} (${slot.timeSlot})`,
        done: false,
        createdAt: new Date().toISOString()
      });
      this.saveData('📖 Sent DLL Competency to Classroom Lesson Log!');
      this.render();
    },

    exportWeeklyScheduleXlsx() {
      const XLSX = window.XLSX;
      if (!XLSX) return;
      this.ensureToolkitData();
      const rows = [
        ['DEPED DLL / DLP WEEKLY CLASS SCHEDULE & COMPETENCY TRACKER'],
        [],
        ['Day', 'Time Period', 'DLL Week', 'Subject', 'Section', 'Target MELC / Competency']
      ];
      (this.data.weeklySchedule || []).forEach(item => {
        const c = (this.data.classrooms || []).find(x => x.id === item.classroomId);
        const s = (this.data.sections || []).find(x => x.id === item.sectionId);
        rows.push([item.day || '', item.timeSlot || '', item.dllWeek || '', c ? c.subjectName : '', s ? s.name : '', item.competency || '']);
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'DLL_Weekly_Schedule');
      XLSX.writeFile(wb, 'DepEd_DLL_Weekly_Class_Schedule.xlsx');
      this.toast('📥 Exported DLL Weekly Schedule (.xlsx)!');
    },

    async importWeeklyScheduleXlsx(e) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file || !window.XLSX) return;
      try {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const hIdx = rows.findIndex(r => r.some(c => /^day$/i.test(String(c).trim())));
        if (hIdx === -1) return;
        let added = 0;
        for (let r = hIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          const day = String(row[0] || '').trim();
          const timeSlot = String(row[1] || '').trim();
          const dllWeek = String(row[2] || '').trim();
          const comp = String(row[5] || row[3] || '').trim();
          if (!day || !comp) continue;
          this.data.weeklySchedule.push({
            id: 'sched-' + Date.now() + '-' + r,
            day,
            timeSlot: timeSlot || '08:00 - 09:00',
            dllWeek: dllWeek || 'Week 1',
            competency: comp,
            classroomId: this.activeClassroomId || this.data.classrooms?.[0]?.id || '',
            sectionId: this.activeSectionId || this.data.sections?.[0]?.id || ''
          });
          added++;
        }
        this.saveData(`✅ Imported ${added} DLL schedule slot(s)!`);
        this.render();
      } catch (err) {
        this.toast('❌ Could not import DLL Schedule Excel file.', 'error');
      }
    },

    // =========================================================================
    // 6. SMART GROUP MAKER (MIXED-ABILITY + ATTENDANCE-AWARE) & LIVE ACTIVITY TIMER
    // =========================================================================
    generateSmartTeams(secId, count = null, rerender = true) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      if (count !== null) this.teamCountInput = Number(count) || 3;
      const numTeams = Math.max(2, Math.min(10, Number(this.teamCountInput) || 3));

      const attToday = (this.data.attendance && this.data.attendance[sec.id] && this.data.attendance[sec.id][this.attendanceDate]) || {};
      let pool = (sec.learners || []).filter(l => {
        if (this.teamSkipAbsentToday && attToday[l.id] === 'absent') return false;
        return true;
      });

      if (this.teamGroupingMode === 'balanced') {
        const res = this.computeSectionConsolidatedGrades(sec, 'final');
        const avgMap = {};
        (res.learnersSummary || []).forEach(x => { avgMap[x.learner.id] = x.generalAverage || 80; });
        pool = [...pool].sort((a, b) => (avgMap[b.id] - avgMap[a.id]) || (Math.random() - 0.5));
      } else if (this.teamGroupingMode === 'gender') {
        const males = pool.filter(l => l.gender === 'Male').sort(() => Math.random() - 0.5);
        const females = pool.filter(l => l.gender !== 'Male').sort(() => Math.random() - 0.5);
        pool = [...males, ...females];
      } else {
        pool = [...pool].sort(() => Math.random() - 0.5);
      }

      const teams = Array.from({ length: numTeams }, () => []);
      // Snake draft for balanced ability distribution
      pool.forEach((learner, idx) => {
        const cycle = Math.floor(idx / numTeams);
        const slot = cycle % 2 === 0 ? (idx % numTeams) : (numTeams - 1 - (idx % numTeams));
        teams[slot].push(learner);
      });

      this.generatedTeams = teams;
      if (rerender) this.render();
    },

    pushTeamScoresToClassroom(secId) {
      const clsId = this.teamPushClassroomId || (this.data.classrooms || []).find(c => c.sectionId === secId)?.id;
      const cls = (this.data.classrooms || []).find(c => c.id === clsId);
      if (!cls || !this.generatedTeams) return;
      const termRec = this.getTermRecord(cls, Number(this.teamPushTerm) || 1);
      const itemId = this.teamPushItemId || 'pt1';
      if (!termRec.scores) termRec.scores = {};

      let count = 0;
      this.generatedTeams.forEach((members, idx) => {
        const rawScore = this.teamGroupScores[idx];
        if (rawScore === undefined || rawScore === '' || isNaN(Number(rawScore))) return;
        const num = Number(rawScore);
        members.forEach(m => {
          if (!termRec.scores[m.id]) termRec.scores[m.id] = {};
          termRec.scores[m.id][itemId] = num;
          count++;
        });
      });

      this.saveData(`✅ Pushed group scores for ${count} learner(s) into ${cls.subjectName} (${itemId.toUpperCase()})!`);
      this.render();
    },

    exportGeneratedTeamsXlsx(secId) {
      const XLSX = window.XLSX;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!XLSX || !sec || !this.generatedTeams) return;
      const rows = [
        ['SMART CLASSROOM GROUPINGS & PERFORMANCE TASK SCORE SHEET'],
        ['Section', sec.name, 'Mode', this.teamGroupingMode.toUpperCase(), 'Date', this.attendanceDate],
        [],
        ['Group No.', 'LRN', 'Last Name', 'First Name', 'Gender', 'Group Score']
      ];
      this.generatedTeams.forEach((members, idx) => {
        const gScore = this.teamGroupScores[idx] ?? '';
        members.forEach(m => {
          rows.push([`Group ${idx + 1}`, m.lrn || '', m.lastName || '', m.firstName || '', m.gender || '', gScore]);
        });
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Classroom_Groups');
      XLSX.writeFile(wb, `Groups_${String(sec.name).replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
      this.toast('📥 Exported Smart Groups Sheet (.xlsx)!');
    },

    renderActivityTimerTabContent() {
      const total = Math.max(1, this.timerTotalSeconds || 300);
      const rem = Math.max(0, this.timerRemainingSeconds || 0);
      const mins = String(Math.floor(rem / 60)).padStart(2, '0');
      const secs = String(rem % 60).padStart(2, '0');
      const pct = Math.round((rem / total) * 100);
      const dashOffset = ((100 - pct) / 100) * 565.48;
      const ringColor = pct <= 15 ? '#EF4444' : pct <= 35 ? '#F59E0B' : 'var(--purple-main)';

      return `
        <div class="timer-stage-card">
          <input
            type="text"
            class="timer-title-input"
            value="${this.escape(this.timerActivityTitle)}"
            placeholder="Type activity instructions or quiz title..."
            onchange="app.timerActivityTitle=this.value"
          />

          <div class="timer-ring-wrap">
            <svg viewBox="0 0 220 220" class="timer-ring-svg">
              <circle cx="110" cy="110" r="90" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="14" />
              <circle
                cx="110" cy="110" r="90"
                fill="none"
                stroke="${ringColor}"
                stroke-width="14"
                stroke-linecap="round"
                stroke-dasharray="565.48"
                stroke-dashoffset="${dashOffset.toFixed(1)}"
                transform="rotate(-90 110 110)"
              />
            </svg>
            <div class="timer-digits-box">
              <div id="liveTimerDigitsDisplay" class="timer-digits" style="color:${ringColor};">${mins}:${secs}</div>
              <div id="liveTimerStatusLabel" style="font-size:12px;font-weight:800;color:var(--text-muted);text-transform:uppercase;">
                ${rem === 0 ? '⏰ TIME IS UP!' : this.timerRunning ? '⏳ Running...' : '⏸️ Ready / Paused'}
              </div>
            </div>
          </div>

          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:14px 0;">
            <button type="button" class="btn ${this.timerRunning ? 'btn-amber' : 'btn-emerald'} btn-lg" onclick="app.toggleActivityTimer()">
              ${this.timerRunning ? '⏸️ Pause Timer' : '▶️ Start Timer'}
            </button>
            <button type="button" class="btn btn-outline btn-lg" onclick="app.addActivityTimerSeconds(60)">
              +1 Min
            </button>
            <button type="button" class="btn btn-outline btn-lg" onclick="app.resetActivityTimer()">
              🔄 Reset
            </button>
          </div>

          <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:8px;">
            ${[1, 3, 5, 10, 15, 20, 30, 45].map(m => `
              <button type="button" class="dash-subj-pill ${this.timerTotalSeconds === m * 60 ? 'active' : ''}" onclick="app.setActivityTimerPreset(${m * 60})">
                ⏱️ ${m} min${m > 1 ? 's' : ''}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    },

    setActivityTimerPreset(seconds) {
      this.stopActivityTimerInterval();
      this.timerTotalSeconds = seconds;
      this.timerRemainingSeconds = seconds;
      this.timerRunning = false;
      this.render();
    },

    addActivityTimerSeconds(secDelta) {
      this.timerRemainingSeconds = Math.max(0, (this.timerRemainingSeconds || 0) + secDelta);
      this.timerTotalSeconds = Math.max(this.timerTotalSeconds || 60, this.timerRemainingSeconds);
      this.render();
    },

    resetActivityTimer() {
      this.stopActivityTimerInterval();
      this.timerRemainingSeconds = this.timerTotalSeconds || 300;
      this.timerRunning = false;
      this.render();
    },

    stopActivityTimerInterval() {
      if (this.timerIntervalId) {
        clearInterval(this.timerIntervalId);
        this.timerIntervalId = null;
      }
    },

    playTimerAlertChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.18, ctx.currentTime + i * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + i * 0.16);
          osc.stop(ctx.currentTime + i * 0.16 + 0.36);
        });
      } catch (_) {}
    },

    toggleActivityTimer() {
      if (this.timerRunning) {
        this.stopActivityTimerInterval();
        this.timerRunning = false;
        this.render();
        return;
      }
      if (this.timerRemainingSeconds <= 0) {
        this.timerRemainingSeconds = this.timerTotalSeconds || 300;
      }
      this.timerRunning = true;
      this.stopActivityTimerInterval();
      this.timerIntervalId = setInterval(() => {
        if (this.timerRemainingSeconds > 0) {
          this.timerRemainingSeconds--;
          const el = document.getElementById('liveTimerDigitsDisplay');
          if (el) {
            const m = String(Math.floor(this.timerRemainingSeconds / 60)).padStart(2, '0');
            const s = String(this.timerRemainingSeconds % 60).padStart(2, '0');
            el.textContent = `${m}:${s}`;
          }
          if (this.timerRemainingSeconds === 0) {
            this.stopActivityTimerInterval();
            this.timerRunning = false;
            this.playTimerAlertChime();
            this.toast('⏰ Activity Timer Finished!');
            this.render();
          }
        }
      }, 1000);
      this.render();
    },

    // =========================================================================
    // 7. EARLY WARNING & REMEDIATION TRACKER (SYNCED TO SF2 REMARKS) + PARENT SLIPS
    // =========================================================================
    setBehaviorSubTab(tab) {
      this.behaviorSubTab = tab;
      this.render();
    },

    computeSectionEarlyWarningLearners(sec) {
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const attSummary = this.computeSectionAttendanceSummaryByLearner(sec);
      const autoMissed = this.getAutoMissedAssessmentNotesForSection(sec.id);

      const missedByLearner = {};
      autoMissed.forEach(n => {
        if (!missedByLearner[n.learnerId]) missedByLearner[n.learnerId] = [];
        missedByLearner[n.learnerId].push(n);
      });

      const list = [];
      (resFinal.learnersSummary || []).forEach(item => {
        const l = item.learner;
        const att = attSummary.byLearner[l.id] || { absent: 0, late: 0, present: 0 };
        const missed = missedByLearner[l.id] || [];
        const failingSubjs = Object.values(item.subjectGrades || {}).filter(sg => typeof sg.finalGrade === 'number' && sg.finalGrade < 75);

        const riskReasons = [];
        if (failingSubjs.length > 0) {
          riskReasons.push(`Failing in ${failingSubjs.map(s => `${s.subjectName} (${s.finalGrade})`).join(', ')}`);
        }
        if (missed.length > 0) {
          riskReasons.push(`${missed.length} Missing Output(s)`);
        }
        if (att.absent >= 3) {
          riskReasons.push(`${att.absent} Recorded Absences in SF2`);
        }

        if (riskReasons.length > 0) {
          const logs = (this.data.interventions || []).filter(iv => iv.sectionId === sec.id && iv.learnerId === l.id);
          list.push({
            learner: l,
            generalAverage: item.generalAverage,
            failingSubjs,
            missedCount: missed.length,
            missedNotes: missed,
            absences: att.absent,
            riskReasons,
            interventions: logs,
            severity: failingSubjs.length > 0 || att.absent >= 5 ? 'critical' : 'warning'
          });
        }
      });

      return list;
    },

    renderEarlyWarningTabContent(sec) {
      this.ensureToolkitData();
      const atRiskList = this.computeSectionEarlyWarningLearners(sec);
      const learners = this.getSortedLearners(sec.learners || []);

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:17px;">⚠️ Early Warning, Remediation &amp; SF2 Remarks Tracker</h3>
              <p style="font-size:12px;color:var(--text-muted);margin:2px 0 0;">
                Automatically flags learners with failing grades (&lt;75), missing WW/PT/SA/TE tasks, or 3+ absences. Logged interventions automatically sync to Official SF2 Remarks!
              </p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.exportInterventionsXlsx('${this.escape(sec.id)}')">
                📥 Export Intervention Log (.xlsx)
              </button>
              <label class="btn btn-teal btn-sm" style="cursor:pointer;">
                📤 Import Interventions (.xlsx)
                <input type="file" accept=".xlsx,.xls" style="display:none;" onchange="app.importInterventionsXlsx(event, '${this.escape(sec.id)}')" />
              </label>
            </div>
          </div>

          <form onsubmit="app.saveInterventionRecord(event, '${this.escape(sec.id)}')" class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;align-items:end;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Learner *</label>
              <select id="ivLearnerSelect" class="form-input" required>
                ${learners.map(l => `<option value="${this.escape(l.id)}">${this.escape(l.lastName)}, ${this.escape(l.firstName)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Intervention Action *</label>
              <select id="ivActionSelect" class="form-input">
                <option value="Parent / Guardian Contacted">📞 Parent / Guardian Contacted</option>
                <option value="Remedial Class / Catch-Up Activity">📘 Remedial Class / Catch-Up Activity</option>
                <option value="Home Visitation Conducted">🏠 Home Visitation Conducted</option>
                <option value="Guidance Counselor Referral">🤝 Guidance Counselor Referral</option>
                <option value="Promissory / Make-Up Output Plan">📝 Promissory / Make-Up Output Plan</option>
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Status</label>
              <select id="ivStatusSelect" class="form-input">
                <option value="Ongoing">⏳ Ongoing Follow-Up</option>
                <option value="Resolved">✅ Resolved / Caught Up</option>
              </select>
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Remarks (Synced to SF2)</label>
              <input type="text" id="ivNotesInput" class="form-input" required placeholder="e.g., Given modular make-up quiz; parent notified" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">💾 Log Intervention</button>
          </form>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;">
          ${atRiskList.length ? atRiskList.map(item => `
            <div class="dash-ks-card" style="border-left:5px solid ${item.severity === 'critical' ? '#EF4444' : '#F59E0B'};">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div>
                  <div style="font-weight:900;font-size:15px;">${this.escape(item.learner.lastName)}, ${this.escape(item.learner.firstName)}</div>
                  <div style="font-size:11.5px;color:var(--text-muted);">Gen. Avg: <strong>${item.generalAverage || '—'}</strong> • Absences: <strong>${item.absences}</strong> • Missing: <strong>${item.missedCount}</strong></div>
                </div>
                <span class="grade-badge at-risk">${item.severity === 'critical' ? '🚨 High Priority' : '⚠️ Needs Support'}</span>
              </div>

              <div style="font-size:12px;background:rgba(239,68,68,0.08);border-radius:10px;padding:8px 10px;color:var(--text-main);">
                ${item.riskReasons.map(r => `<div>• ${this.escape(r)}</div>`).join('')}
              </div>

              ${item.interventions.length ? `
                <div style="font-size:11.5px;border-top:1px solid var(--border-soft);padding-top:8px;">
                  <strong>Logged Interventions (${item.interventions.length}):</strong>
                  ${item.interventions.map(iv => `
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;background:rgba(16,185,129,0.08);padding:5px 8px;border-radius:8px;">
                      <span><strong>${this.escape(iv.action)}</strong> (${this.escape(iv.status)}): ${this.escape(iv.notes)}</span>
                      <button type="button" class="cons-ext-mini-btn danger no-print" onclick="app.deleteInterventionRecord('${iv.id}')">✕</button>
                    </div>
                  `).join('')}
                </div>
              ` : `<div style="font-size:11.5px;color:var(--text-muted);">No intervention logged yet.</div>`}
            </div>
          `).join('') : `
            <div class="empty-state" style="grid-column:1/-1;">
              <div class="empty-state-icon">🎉</div>
              <h3>Zero At-Risk Learners Detected in ${this.escape(sec.name)}!</h3>
              <p>All learners currently meet passing thresholds with no flagged missing tasks or excessive absences.</p>
            </div>
          `}
        </div>
      `;
    },

    saveInterventionRecord(e, secId) {
      e.preventDefault();
      this.ensureToolkitData();
      const learnerId = document.getElementById('ivLearnerSelect')?.value;
      const action = document.getElementById('ivActionSelect')?.value || 'Remedial Class';
      const status = document.getElementById('ivStatusSelect')?.value || 'Ongoing';
      const notes = (document.getElementById('ivNotesInput')?.value || '').trim();
      if (!learnerId || !notes) return;

      this.data.interventions.unshift({
        id: 'iv-' + Date.now(),
        sectionId: secId,
        learnerId,
        action,
        status,
        notes,
        date: this.attendanceDate
      });

      // Sync remark to SF2 attendance remarks for current month so Official SF2 Template Export includes it
      const sec = (this.data.sections || []).find(s => s.id === secId);
      const monthKey = (this.attendanceDate || new Date().toISOString().slice(0, 10)).slice(0, 7);
      if (sec) {
        if (!sec.sf2Attendance) sec.sf2Attendance = {};
        if (!sec.sf2Attendance[monthKey]) sec.sf2Attendance[monthKey] = { remarks: {} };
        if (!sec.sf2Attendance[monthKey].remarks) sec.sf2Attendance[monthKey].remarks = {};
        sec.sf2Attendance[monthKey].remarks[learnerId] = `${action}: ${notes}`;
      }

      this.saveData('✅ Logged intervention & synced remark to Official SF2 template!');
      this.render();
    },

    deleteInterventionRecord(id) {
      this.ensureToolkitData();
      this.data.interventions = (this.data.interventions || []).filter(x => x.id !== id);
      if (this.recordDeletionTombstone) this.recordDeletionTombstone('interventions', id);
      this.saveData('🗑️ Deleted intervention record.');
      this.render();
    },

    exportInterventionsXlsx(secId) {
      const XLSX = window.XLSX;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!XLSX || !sec) return;
      const rows = [
        ['DEPED EARLY WARNING & REMEDIATION INTERVENTION LOG'],
        ['Section', sec.name, 'School Year', sec.schoolYear || '2026-2027'],
        [],
        ['Date', 'LRN', 'Last Name', 'First Name', 'Intervention Action', 'Status', 'Remarks / Notes']
      ];
      (this.data.interventions || []).filter(x => x.sectionId === secId).forEach(iv => {
        const l = (sec.learners || []).find(item => item.id === iv.learnerId);
        rows.push([iv.date || '', l?.lrn || '', l?.lastName || '', l?.firstName || '', iv.action || '', iv.status || '', iv.notes || '']);
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Interventions');
      XLSX.writeFile(wb, `DepEd_Interventions_${String(sec.name).replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
      this.toast('📥 Exported Intervention Log (.xlsx)!');
    },

    async importInterventionsXlsx(e, secId) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file || !window.XLSX) return;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      try {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const hIdx = rows.findIndex(r => r.some(c => /last\s*name/i.test(String(c))));
        if (hIdx === -1) return;
        let count = 0;
        for (let r = hIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          const match = this.findMatchingSectionLearner(sec.learners || [], {
            lrn: row[1],
            lastName: row[2],
            firstName: row[3]
          });
          if (!match || !row[6]) continue;
          this.data.interventions.push({
            id: 'iv-' + Date.now() + '-' + r,
            sectionId: sec.id,
            learnerId: match.id,
            date: String(row[0] || this.attendanceDate),
            action: String(row[4] || 'Remedial Class'),
            status: String(row[5] || 'Ongoing'),
            notes: String(row[6] || '')
          });
          count++;
        }
        this.saveData(`✅ Imported ${count} intervention log(s)!`);
        this.render();
      } catch (err) {
        this.toast('❌ Failed to import Interventions file.', 'error');
      }
    },

    renderParentSlipsTabContent(sec) {
      const prof = this.data.teacherProfile || {};
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const attSummary = this.computeSectionAttendanceSummaryByLearner(sec);
      const autoMissed = this.getAutoMissedAssessmentNotesForSection(sec.id);
      const subjects = resFinal.classrooms || [];

      return `
        <div class="no-print toolkit-control-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h3 style="margin:0;font-size:17px;">💬 Printable Parent Progress Slips &amp; 1-Tap SMS/Messenger Updates</h3>
            <p style="font-size:12px;color:var(--text-muted);margin:2px 0 0;">Compact slips with running grades, missing tasks, attendance count, and parent signature stub—plus 1-tap message copy for mobile phones.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
              🖨️ Print All Parent Slips (${(resFinal.learnersSummary || []).length})
            </button>
          </div>
        </div>

        <div class="parent-slips-grid">
          ${(resFinal.learnersSummary || []).map(item => {
            const l = item.learner;
            const att = attSummary.byLearner[l.id] || { present: 0, absent: 0, late: 0 };
            const missed = autoMissed.filter(n => n.learnerId === l.id);
            const fullName = `${l.lastName}, ${l.firstName}`;
            return `
              <div class="parent-slip-card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px dashed var(--border-soft);padding-bottom:8px;margin-bottom:8px;">
                  <div>
                    <div style="font-size:10px;font-weight:800;text-transform:uppercase;color:var(--text-muted);">${this.escape(prof.schoolName || 'Jaliobong NHS')} • Parent Progress Slip</div>
                    <div style="font-size:15px;font-weight:900;">${this.escape(fullName)}</div>
                    <div style="font-size:11px;color:var(--text-muted);">${this.escape(sec.name)} • Gen. Avg: <strong>${item.generalAverage || '—'}%</strong> (${this.escape(item.distinction.label)})</div>
                  </div>
                  <button type="button" class="btn btn-teal btn-xs no-print" onclick="app.copyParentSmsUpdate('${this.escape(sec.id)}', '${this.escape(l.id)}')">
                    📲 Copy SMS / Chat
                  </button>
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
                  ${subjects.map(s => {
                    const g = item.subjectGrades[s.id]?.finalGrade ?? '—';
                    return `<span style="font-size:11px;padding:3px 8px;border-radius:6px;background:rgba(148,163,184,0.12);font-weight:700;">${this.escape(s.subjectName)}: <strong>${g}</strong></span>`;
                  }).join('')}
                </div>

                <div style="font-size:11.5px;margin-bottom:8px;">
                  <strong>📅 Attendance:</strong> ${att.present} Present • <strong style="color:${att.absent > 0 ? '#DC2626' : 'inherit'};">${att.absent} Absent</strong> • ${att.late} Late
                </div>

                <div style="font-size:11.5px;background:rgba(245,158,11,0.1);padding:6px 9px;border-radius:8px;margin-bottom:10px;">
                  <strong>📝 Missing Outputs (${missed.length}):</strong>
                  ${missed.length ?this.escape(missed.slice(0, 4).map(m => m.badge).join(', ')) : 'None — All outputs complete! 🎉'}
                </div>

                <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--text-muted);border-top:1px solid var(--border-soft);padding-top:10px;">
                  <span>Adviser: <strong>${this.escape(prof.name || '')}</strong></span>
                  <span>Parent Signature: ______________________</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    },

    copyParentSmsUpdate(secId, learnerId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      const resFinal = this.computeSectionConsolidatedGrades(sec, 'final');
      const item = (resFinal.learnersSummary || []).find(x => x.learner.id === learnerId);
      if (!item) return;
      const att = this.computeSectionAttendanceSummaryByLearner(sec).byLearner[learnerId] || { present: 0, absent: 0 };
      const missed = this.getAutoMissedAssessmentNotesForSection(sec.id).filter(n => n.learnerId === learnerId);
      const subjStr = (resFinal.classrooms || [])
        .map(s => `${s.subjectName}: ${item.subjectGrades[s.id]?.finalGrade ?? 'N/A'}`)
        .join(', ');

      const msg = `Good day! Progress update for ${item.learner.firstName} ${item.learner.lastName} (${sec.name}):\n` +
        `• General Average: ${item.generalAverage || 'N/A'}% (${item.distinction.label})\n` +
        `• Subjects: ${subjStr}\n` +
        `• Attendance: ${att.present} Present, ${att.absent} Absent\n` +
        `• Missing Tasks: ${missed.length ? missed.map(m => m.badge).join('; ') : 'None'}\n` +
        `Thank you! — ${this.data.teacherProfile?.name || 'Class Adviser'}`;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(() => this.toast('📲 Copied Parent SMS/Messenger Update to clipboard!'));
      } else {
        this.toast('📲 Parent update ready: ' + msg.slice(0, 60) + '...');
      }
    },

    // =========================================================================
    // 8. YES-ASSESS UPGRADES: TABLE OF SPECIFICATIONS (TOS) & SET A/B RANDOMIZER
    // =========================================================================
    getCompetencyForExamItem(exam, itemNum) {
      if (!exam || !Array.isArray(exam.tosCompetencies)) return null;
      return exam.tosCompetencies.find(c => itemNum >= c.startItem && itemNum <= c.endItem) || null;
    },

    recomputeExamTosDistribution(exam) {
      if (!exam) return;
      if (!Array.isArray(exam.tosCompetencies)) exam.tosCompetencies = [];
      const totalItems = Number(exam.itemCount) || 20;
      const totalHours = exam.tosCompetencies.reduce((s, c) => s + (Number(c.hours) || 0), 0);
      if (totalHours <= 0 || !exam.tosCompetencies.length) return;

      let assigned = 0;
      let cursor = 1;
      exam.tosCompetencies.forEach((c, idx) => {
        const share = idx === exam.tosCompetencies.length - 1
          ? Math.max(1, totalItems - assigned)
          : Math.max(1, Math.round(((Number(c.hours) || 1) / totalHours) * totalItems));
        c.numItems = share;
        c.easyItems = Math.round(share * 0.6);
        c.avgItems = Math.round(share * 0.3);
        c.diffItems = Math.max(0, share - c.easyItems - c.avgItems);
        c.startItem = cursor;
        c.endItem = Math.min(totalItems, cursor + share - 1);
        cursor = c.endItem + 1;
        assigned += share;
      });
    },

    renderScannerTosTab(exam) {
      this.ensureToolkitData();
      this.recomputeExamTosDistribution(exam);
      const totalHours = (exam.tosCompetencies || []).reduce((s, c) => s + (Number(c.hours) || 0), 0);

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:17px;">🧮 DepEd Table of Specifications (TOS) Builder — ${this.escape(exam.title)} (${exam.itemCount} Items)</h3>
              <p style="font-size:12px;color:var(--text-muted);margin:2px 0 0;">
                Automatically allocates easy (60%), average (30%), and difficult (10%) items by instructional hours and maps directly to Item Analysis &amp; MPS.
              </p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.exportExamTosXlsx('${this.escape(exam.id)}')">
                📥 Export Official TOS (.xlsx)
              </button>
              <label class="btn btn-teal btn-sm" style="cursor:pointer;">
                📤 Import TOS (.xlsx)
                <input type="file" accept=".xlsx,.xls" style="display:none;" onchange="app.importExamTosXlsx(event, '${this.escape(exam.id)}')" />
              </label>
            </div>
          </div>

          <form onsubmit="app.addExamTosCompetency(event, '${this.escape(exam.id)}')" class="form-grid" style="grid-template-columns:2fr 110px auto;gap:10px;align-items:end;">
            <div class="form-group" style="margin:0;">
              <label class="form-label">Learning Competency / MELC *</label>
              <input type="text" id="tosCompInput" class="form-input" required placeholder="e.g., Illustrates quadratic equations (M9AL-Ia-1)" />
            </div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Hours Taught *</label>
              <input type="number" id="tosHoursInput" min="1" max="40" class="form-input" required value="4" />
            </div>
            <button type="submit" class="btn btn-primary btn-sm">➕ Add Competency</button>
          </form>
        </div>

        <div class="consolidated-table-wrap">
          <table class="consolidated-table">
            <thead>
              <tr class="cons-col-header">
                <th style="width:45px;">No.</th>
                <th style="text-align:left;">Learning Competency / Objective</th>
                <th style="width:80px;">Hours</th>
                <th style="width:75px;">% Share</th>
                <th style="width:90px;">Easy (60%)</th>
                <th style="width:90px;">Avg (30%)</th>
                <th style="width:90px;">Diff (10%)</th>
                <th style="width:85px;">Total Items</th>
                <th style="width:110px;">Item Placement</th>
                <th class="no-print" style="width:60px;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${exam.tosCompetencies.length ? exam.tosCompetencies.map((c, idx) => {
                const pct = totalHours > 0 ? Math.round((c.hours / totalHours) * 100) : 0;
                return `
                  <tr class="cons-row">
                    <td class="cons-cell-num">${idx + 1}</td>
                    <td style="text-align:left;font-weight:700;">${this.escape(c.competency)}</td>
                    <td style="text-align:center;">${c.hours}</td>
                    <td style="text-align:center;">${pct}%</td>
                    <td style="text-align:center;">${c.easyItems}</td>
                    <td style="text-align:center;">${c.avgItems}</td>
                    <td style="text-align:center;">${c.diffItems}</td>
                    <td style="text-align:center;font-weight:900;">${c.numItems}</td>
                    <td style="text-align:center;font-weight:800;color:var(--purple-main);">Items ${c.startItem}–${c.endItem}</td>
                    <td class="no-print" style="text-align:center;">
                      <button type="button" class="cons-ext-mini-btn danger" onclick="app.deleteExamTosCompetency('${this.escape(exam.id)}', '${c.id}')">🗑️</button>
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="10" style="text-align:center;padding:24px;">Add your learning competencies above or import a TOS Excel file to compute item allocation across ${exam.itemCount} items.</td></tr>`}
            </tbody>
          </table>
        </div>
      `;
    },

    addExamTosCompetency(e, examId) {
      e.preventDefault();
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam) return;
      const competency = (document.getElementById('tosCompInput')?.value || '').trim();
      const hours = Math.max(1, Number(document.getElementById('tosHoursInput')?.value) || 2);
      if (!competency) return;
      if (!Array.isArray(exam.tosCompetencies)) exam.tosCompetencies = [];
      exam.tosCompetencies.push({
        id: 'tos-' + Date.now(),
        competency,
        hours
      });
      this.recomputeExamTosDistribution(exam);
      this.saveData('🧮 Added competency to Table of Specifications!');
      this.render();
    },

    deleteExamTosCompetency(examId, tosId) {
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam || !Array.isArray(exam.tosCompetencies)) return;
      exam.tosCompetencies = exam.tosCompetencies.filter(c => c.id !== tosId);
      if (this.recordDeletionTombstone) this.recordDeletionTombstone('tosCompetencies', tosId);
      this.recomputeExamTosDistribution(exam);
      this.saveData('🗑️ Removed TOS competency.');
      this.render();
    },

    exportExamTosXlsx(examId) {
      const XLSX = window.XLSX;
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!XLSX || !exam) return;
      this.recomputeExamTosDistribution(exam);
      const totalHours = (exam.tosCompetencies || []).reduce((s, c) => s + (Number(c.hours) || 0), 0);
      const rows = [
        ['OFFICIAL DEPED TABLE OF SPECIFICATIONS (TOS)'],
        ['Assessment Title', exam.title, 'Total Items', exam.itemCount, 'Total Hours', totalHours],
        [],
        ['No.', 'Learning Competency', 'Hours Taught', '% Share', 'Easy (60%)', 'Average (30%)', 'Difficult (10%)', 'Total Items', 'Item Placement']
      ];
      (exam.tosCompetencies || []).forEach((c, idx) => {
        rows.push([
          idx + 1,
          c.competency,
          c.hours,
          totalHours > 0 ? `${Math.round((c.hours / totalHours) * 100)}%` : '0%',
          c.easyItems,
          c.avgItems,
          c.diffItems,
          c.numItems,
          `Items ${c.startItem}-${c.endItem}`
        ]);
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Table_of_Specifications');
      XLSX.writeFile(wb, `DepEd_TOS_${String(exam.title).replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
      this.toast('📥 Exported Table of Specifications (.xlsx)!');
    },

    async importExamTosXlsx(e, examId) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file || !window.XLSX) return;
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam) return;
      try {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const hIdx = rows.findIndex(r => r.some(c => /competency/i.test(String(c))));
        if (hIdx === -1) return;
        exam.tosCompetencies = [];
        for (let r = hIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          const comp = String(row[1] || row[0] || '').trim();
          const hrs = Number(row[2] || row[1]) || 2;
          if (!comp) continue;
          exam.tosCompetencies.push({ id: 'tos-' + Date.now() + '-' + r, competency: comp, hours: Math.max(1, hrs) });
        }
        this.recomputeExamTosDistribution(exam);
        this.saveData(`✅ Imported ${exam.tosCompetencies.length} TOS competencies!`);
        this.render();
      } catch (err) {
        this.toast('❌ Failed to import TOS Excel file.', 'error');
      }
    },

    // -------------------------------------------------------------------------
    // YES-ASSESS TAB 6: TEST PAPER RANDOMIZER (SET A & SET B)
    // -------------------------------------------------------------------------
    renderScannerRandomizerTab(exam) {
      this.ensureToolkitData();
      const qBank = exam.questionBank || [];
      const activeSetKey = this.testRandomizerActiveSet || 'A';
      const activeList = (exam.randomizedSets && exam.randomizedSets[activeSetKey]?.length)
        ? exam.randomizedSets[activeSetKey]
        : qBank;

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
            <div>
              <h3 style="margin:0;font-size:17px;">🔀 Test Paper Randomizer (Set A &amp; Set B) — ${this.escape(exam.title)}</h3>
              <p style="font-size:12px;color:var(--text-muted);margin:2px 0 0;">
                Add or import multiple-choice questions, shuffle into Set A &amp; Set B questionnaires, and sync the generated Answer Key straight into Yes-Assess!
              </p>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-amber btn-sm" onclick="app.generateRandomizedExamSets('${this.escape(exam.id)}')">
                🔀 Shuffle Set A &amp; Set B
              </button>
              <button type="button" class="btn btn-emerald btn-sm" onclick="app.applyRandomizedSetKeyToExam('${this.escape(exam.id)}', '${activeSetKey}')">
                🔑 Apply Set ${activeSetKey} Key to Exam
              </button>
              <button type="button" class="btn btn-teal btn-sm" onclick="app.exportQuestionBankXlsx('${this.escape(exam.id)}')">
                📥 Export Questions (.xlsx)
              </button>
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                📤 Import Questions (.xlsx)
                <input type="file" accept=".xlsx,.xls" style="display:none;" onchange="app.importQuestionBankXlsx(event, '${this.escape(exam.id)}')" />
              </label>
              <button type="button" class="btn btn-primary btn-sm" onclick="window.print()">
                🖨️ Print Set ${activeSetKey} Questionnaire
              </button>
            </div>
          </div>

          <form onsubmit="app.addExamQuestionItem(event, '${this.escape(exam.id)}')" class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;align-items:end;">
            <div class="form-group" style="margin:0;grid-column:1/-1;">
              <label class="form-label">Question Stem *</label>
              <input type="text" id="qStemInput" class="form-input" required placeholder="e.g., Which of the following is the standard form of a quadratic equation?" />
            </div>
            <div class="form-group" style="margin:0;"><label class="form-label">Choice A *</label><input type="text" id="qChoiceA" class="form-input" required placeholder="ax² + bx + c = 0" /></div>
            <div class="form-group" style="margin:0;"><label class="form-label">Choice B *</label><input type="text" id="qChoiceB" class="form-input" required placeholder="ax + b = 0" /></div>
            <div class="form-group" style="margin:0;"><label class="form-label">Choice C *</label><input type="text" id="qChoiceC" class="form-input" required placeholder="y = mx + b" /></div>
            <div class="form-group" style="margin:0;"><label class="form-label">Choice D *</label><input type="text" id="qChoiceD" class="form-input" required placeholder="a² + b² = c²" /></div>
            <div class="form-group" style="margin:0;">
              <label class="form-label">Correct Answer</label>
              <select id="qAnswerInput" class="form-input">
                <option value="A">A</option><option value="B">B</option><option value="C">C</option><option value="D">D</option>
              </select>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">➕ Add Question (${qBank.length}/${exam.itemCount})</button>
          </form>

          <div class="term-pills" style="margin-top:12px;">
            <button type="button" class="term-pill-btn ${activeSetKey === 'A' ? 'active' : ''}" onclick="app.testRandomizerActiveSet='A';app.render();">
              📄 Preview Set A (${activeList.length} Items)
            </button>
            <button type="button" class="term-pill-btn ${activeSetKey === 'B' ? 'active' : ''}" onclick="app.testRandomizerActiveSet='B';app.render();">
              📄 Preview Set B (${exam.randomizedSets?.B?.length || qBank.length} Items)
            </button>
          </div>
        </div>

        <div class="sf9-card-sheet">
          <div class="sf9-header">
            <h2 style="font-size:18px;font-weight:900;margin:0;">${this.escape(exam.title)} — SET ${activeSetKey}</h2>
            <div style="font-size:12px;color:var(--text-muted);">Name: ____________________________________ Section: ___________________ Date: ____________</div>
          </div>
          ${activeList.length ? activeList.map((q, idx) => `
            <div style="padding:10px 0;border-bottom:1px solid var(--border-soft);">
              <div style="display:flex;justify-content:space-between;gap:8px;">
                <div style="font-weight:800;font-size:13.5px;">${idx + 1}. ${this.escape(q.stem)}</div>
                <div class="no-print" style="display:flex;gap:6px;align-items:center;">
                  <span style="font-size:11px;font-weight:900;color:#059669;">Key: ${this.escape(q.answer)}</span>
                  <button type="button" class="cons-ext-mini-btn danger" onclick="app.deleteExamQuestionItem('${this.escape(exam.id)}', '${q.id}')">✕</button>
                </div>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px;margin-top:6px;font-size:12.5px;padding-left:14px;">
                <div><strong>A.</strong> ${this.escape(q.choices?.A || '')}</div>
                <div><strong>B.</strong> ${this.escape(q.choices?.B || '')}</div>
                <div><strong>C.</strong> ${this.escape(q.choices?.C || '')}</div>
                <div><strong>D.</strong> ${this.escape(q.choices?.D || '')}</div>
              </div>
            </div>
          `).join('') : `<div style="text-align:center;padding:24px;color:var(--text-muted);">No questions in this exam's Question Bank yet. Add questions above or import an Excel (.xlsx) question sheet.</div>`}
        </div>
      `;
    },

    addExamQuestionItem(e, examId) {
      e.preventDefault();
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam) return;
      const stem = (document.getElementById('qStemInput')?.value || '').trim();
      const A = (document.getElementById('qChoiceA')?.value || '').trim();
      const B = (document.getElementById('qChoiceB')?.value || '').trim();
      const C = (document.getElementById('qChoiceC')?.value || '').trim();
      const D = (document.getElementById('qChoiceD')?.value || '').trim();
      const answer = document.getElementById('qAnswerInput')?.value || 'A';
      if (!stem) return;

      if (!Array.isArray(exam.questionBank)) exam.questionBank = [];
      exam.questionBank.push({
        id: 'q-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
        stem,
        choices: { A, B, C, D },
        answer
      });
      this.generateRandomizedExamSets(exam.id, false);
      this.saveData('➕ Added question & refreshed Set A / Set B!');
      this.render();
    },

    deleteExamQuestionItem(examId, qId) {
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam || !Array.isArray(exam.questionBank)) return;
      exam.questionBank = exam.questionBank.filter(q => q.id !== qId);
      if (this.recordDeletionTombstone) this.recordDeletionTombstone('questionBank', qId);
      this.generateRandomizedExamSets(exam.id, false);
      this.saveData('🗑️ Removed question.');
      this.render();
    },

    generateRandomizedExamSets(examId, showToast = true) {
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam || !Array.isArray(exam.questionBank)) return;

      const shuffleChoices = q => {
        const letters = ['A', 'B', 'C', 'D'];
        const entries = letters.map(k => ({ orig: k, text: q.choices?.[k] || '' })).sort(() => Math.random() - 0.5);
        const newChoices = {};
        let newAns = 'A';
        entries.forEach((entry, i) => {
          const letter = letters[i];
          newChoices[letter] = entry.text;
          if (entry.orig === q.answer) newAns = letter;
        });
        return { id: q.id, stem: q.stem, choices: newChoices, answer: newAns };
      };

      const setA = exam.questionBank.map(q => ({ ...q, choices: { ...q.choices } }));
      const setB = [...exam.questionBank].sort(() => Math.random() - 0.5).map(shuffleChoices);
      exam.randomizedSets = { A: setA, B: setB };

      if (showToast) {
        this.saveData('🔀 Generated randomized Set A and Set B test papers & answer keys!');
        this.render();
      }
    },

    applyRandomizedSetKeyToExam(examId, setKey = 'A') {
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam) return;
      const list = (exam.randomizedSets && exam.randomizedSets[setKey]?.length)
        ? exam.randomizedSets[setKey]
        : (exam.questionBank || []);
      if (!list.length) {
        this.toast('⚠️ Add questions first before applying the answer key.', 'error');
        return;
      }
      if (!exam.answerKey) exam.answerKey = {};
      list.forEach((q, idx) => {
        if (idx + 1 <= (exam.itemCount || 50)) {
          exam.answerKey[idx + 1] = q.answer || 'A';
        }
      });
      this.saveData(`🔑 Applied Set ${setKey} Answer Key (${list.length} items) to ${exam.title}!`);
      this.render();
    },

    exportQuestionBankXlsx(examId) {
      const XLSX = window.XLSX;
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!XLSX || !exam) return;
      const rows = [
        ['YES-ASSESS QUESTION BANK & SET A / SET B ANSWER KEY'],
        ['Exam Title', exam.title, 'Items', exam.itemCount],
        [],
        ['Item No.', 'Question Stem', 'Choice A', 'Choice B', 'Choice C', 'Choice D', 'Correct Answer (Set A)', 'Set B Question', 'Set B Answer']
      ];
      const setA = exam.randomizedSets?.A?.length ? exam.randomizedSets.A : (exam.questionBank || []);
      const setB = exam.randomizedSets?.B || [];
      setA.forEach((q, idx) => {
        const qb = setB[idx];
        rows.push([
          idx + 1,
          q.stem,
          q.choices?.A || '',
          q.choices?.B || '',
          q.choices?.C || '',
          q.choices?.D || '',
          q.answer || 'A',
          qb ? qb.stem : '',
          qb ? qb.answer : ''
        ]);
      });
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'Question_Bank');
      XLSX.writeFile(wb, `YesAssess_Questions_${String(exam.title).replace(/[^a-zA-Z0-9_-]/g, '_')}.xlsx`);
      this.toast('📥 Exported Question Bank & Set A/B Keys (.xlsx)!');
    },

    // =========================================================================
    // 9-PASS UNSLOP SKILL ENGINE (APPLIED WHEN data-theme="unslop" IS ACTIVE)
    // Implements Damir Sokolovsky's unslop skill (SKILL.md, signs.md, tokens.md)
    // =========================================================================
    applyUnslopChromeIcons(isUnslop) {
      if (typeof document === 'undefined' || !document.querySelectorAll) return;
      const lucideSvg = pathD =>
        `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pathD}</svg>`;

      const navIconMap = {
        'nav-dashboard': lucideSvg('<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>'),
        'nav-sections': lucideSvg('<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>'),
        'nav-classrooms': lucideSvg('<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>'),
        'nav-summary': lucideSvg('<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>'),
        'nav-consolidated-grades': lucideSvg('<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>'),
        'nav-attendance': lucideSvg('<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>'),
        'nav-deped-reports': lucideSvg('<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/>'),
        'nav-aquarium': lucideSvg('<path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z"/><path d="M18 12v.5"/><path d="M16 17.93a9.77 9.77 0 0 1 0-11.86"/><path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33"/>'),
        'nav-seatplan': lucideSvg('<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>'),
        'nav-wheel-of-fortune': lucideSvg('<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="2"/><path d="M12 2v8"/><path d="M12 14v8"/><path d="m4.93 4.93 5.66 5.66"/><path d="m13.41 13.41 5.66 5.66"/><path d="M2 12h8"/><path d="M14 12h8"/><path d="m4.93 19.07 5.66-5.66"/><path d="m13.41 10.59 5.66-5.66"/>'),
        'nav-behavior': lucideSvg('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'),
        'nav-scanner': lucideSvg('<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" x2="17" y1="12" y2="12"/>'),
        'nav-sheet-sync': lucideSvg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>'),
        'nav-phone-sync': lucideSvg('<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>'),
        'sidebarPhoneInstallBtn': lucideSvg('<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 6v7"/><path d="m9 10 3 3 3-3"/>'),
        'sidebarInstallBtn': lucideSvg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>')
      };

      Object.entries(navIconMap).forEach(([btnId, svgMarkup]) => {
        const btn = document.getElementById(btnId);
        if (!btn) return;
        const iconSpan = btn.querySelector('.nav-icon');
        if (!iconSpan) return;
        if (!iconSpan.getAttribute('data-orig-emoji')) {
          iconSpan.setAttribute('data-orig-emoji', iconSpan.innerHTML);
        }
        iconSpan.innerHTML = isUnslop ? svgMarkup : iconSpan.getAttribute('data-orig-emoji');
      });

      const brandLogo = document.querySelector('.brand-logo');
      if (brandLogo) {
        if (!brandLogo.getAttribute('data-orig-logo')) {
          brandLogo.setAttribute('data-orig-logo', brandLogo.innerHTML);
        }
        brandLogo.innerHTML = isUnslop
          ? `<span style="font-family:var(--font-heading);font-weight:500;font-size:15px;letter-spacing:-0.02em;">JN</span>`
          : brandLogo.getAttribute('data-orig-logo');
      }
    },

    renderUnslopDashboardView() {
      const prof = this.data.teacherProfile || {};
      const appStats = this.getWholeAppKeyStageStats();
      const allSecs = this.data?.sections || [];

      // Compute overall section average and passing share for the Form 138 material preview card
      const primarySec = allSecs.find(s => s.id === this.dashboardChartSectionId) || allSecs[0] || null;
      const primaryRes = primarySec ? this.computeSectionConsolidatedGrades(primarySec, 'final') : null;
      const summaries = primaryRes?.learnersSummary || [];
      const passingLearners = summaries.filter(x => x.generalAverage >= 75).length;
      const passShare = summaries.length ? Math.round((passingLearners / summaries.length) * 100) : 100;
      const activeKsCount = appStats.byKeyStage.filter(b => b.sectionsCount > 0).length;

      return `
        <!-- UNSLOP PASS 4 & 6: QUIET CONTEXT HEADER (NO GREETING HEADLINE, NO EMOJI, 1 PRIMARY + 1 SECONDARY ACTION) -->
        <header class="unslop-page-header">
          <div>
            <div class="unslop-eyebrow">School Year ${this.escape(prof.schoolYear || '2026–2027')} · Academic Register</div>
            <h1 class="unslop-page-title">${this.escape(prof.schoolName || 'Jaliobong National High School')}</h1>
            <div class="unslop-page-meta">
              <span>School ID ${this.escape(prof.schoolId || '304687')}</span>
              <span>·</span>
              <span>Adviser ${this.escape(prof.name || 'Teacher')}</span>
              <span>·</span>
              <span>${this.escape(prof.division || 'Agusan del Norte')}</span>
            </div>
          </div>
          <div class="unslop-header-actions">
            <button type="button" class="btn btn-outline btn-sm" onclick="app.openTeacherProfileModal()">
              Profile &amp; theme
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="app.openSectionModal()">
              New section
            </button>
          </div>
        </header>

        <!-- UNSLOP PASS 7: COMPACT STAT ROW (NUMBERS, LABEL & COMPARISON ONLY — NO DECORATIVE ICONS) -->
        <section class="unslop-stat-row">
          <div class="unslop-stat-cell">
            <div class="unslop-stat-label">Enrolled learners</div>
            <div class="unslop-stat-figure">${appStats.totalLearners}</div>
            <div class="unslop-stat-sub">${appStats.totalMale} male · ${appStats.totalFemale} female</div>
          </div>
          <div class="unslop-stat-cell" style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('all', 'sections')">
            <div class="unslop-stat-label">Active sections</div>
            <div class="unslop-stat-figure">${appStats.totalSections}</div>
            <div class="unslop-stat-sub">Across ${activeKsCount} key stage${activeKsCount === 1 ? '' : 's'}</div>
          </div>
          <div class="unslop-stat-cell" style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('all', 'classrooms')">
            <div class="unslop-stat-label">Subject records</div>
            <div class="unslop-stat-figure">${appStats.totalClassrooms + appStats.totalExternalSubjects}</div>
            <div class="unslop-stat-sub">${appStats.totalClassrooms} owned · ${appStats.totalExternalSubjects} external</div>
          </div>
          <div class="unslop-stat-cell" style="cursor:pointer;" onclick="app.navigate('deped-reports')">
            <div class="unslop-stat-label">Promotion readiness</div>
            <div class="unslop-stat-figure">${passShare}%</div>
            <div class="unslop-stat-sub">${passingLearners} of ${summaries.length} at ≥75 rating</div>
          </div>
        </section>

        <!-- UNSLOP PASS 6, 7 & 8: ASYMMETRIC SPLIT — 2/3 MAIN PROGRESS CHART + 1/3 RANKED KEY STAGE LEDGER & FORM 138 OBJECT -->
        <section class="unslop-main-split">
          <div class="unslop-split-primary">
            ${this.renderDashboardSubjectChartCard(allSecs)}
          </div>

          <aside class="unslop-split-Side">
            <!-- RANKED KEY STAGE REGISTER TABLE WITH THIN PROPORTION BARS -->
            <div class="unslop-ledger-card">
              <div class="unslop-ledger-head">
                <span class="unslop-ledger-title">Enrolment by key stage</span>
                <span class="unslop-ledger-meta">${appStats.totalLearners} total</span>
              </div>
              <div class="unslop-ks-list">
                ${appStats.byKeyStage.map(bucket => {
                  const share = appStats.totalLearners > 0
                    ? Math.round((bucket.learnersCount / appStats.totalLearners) * 100)
                    : 0;
                  const cleanTitle = String(bucket.meta.shortLabel || bucket.key.toUpperCase()).replace(/[^\w\s–()-]/g, '').trim();
                  return `
                    <div class="unslop-ks-row" onclick="app.openKeyStageFromDashboard('${bucket.key}', 'sections')" title="Open ${this.escape(cleanTitle)} sections">
                      <div class="unslop-ks-row-top">
                        <span class="unslop-ks-name">${this.escape(cleanTitle)}</span>
                        <span class="unslop-ks-nums">${bucket.learnersCount} learners · ${bucket.sectionsCount} sec · ${bucket.classroomsCount} subj</span>
                      </div>
                      <div class="unslop-ks-bar-track">
                        <div class="unslop-ks-bar-fill" style="width:${Math.max(share, bucket.learnersCount > 0 ? 6 : 0)}%;"></div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>

            <!-- PASS 8 VISUAL MOMENT: PHYSICAL DEPED FORM 138 (SF9) REPORT CARD ARTIFACT IN CODE -->
            ${primarySec ? `
              <div class="unslop-artifact-card" onclick="app.navigate('deped-reports', '${this.escape(primarySec.id)}')" title="Open SF9 report cards & certificates">
                <div class="unslop-artifact-label">DepEd Form 138-A · Live Register Artifact</div>
                <div class="unslop-paper-object">
                  <div class="unslop-paper-top">
                    <span>SF9 · ${this.escape(primarySec.name)}</span>
                    <span class="unslop-paper-stamp">S.Y. ${this.escape(primarySec.schoolYear || prof.schoolYear || '2026–2027')}</span>
                  </div>
                  <div class="unslop-paper-lines">
                    ${(primaryRes?.classrooms || []).slice(0, 4).map(c => `
                      <div class="unslop-paper-line">
                        <span>${this.escape(c.subjectName)}</span>
                        <span class="unslop-paper-grade">${primaryRes?.subjectAverages?.[c.id] || '—'}</span>
                      </div>
                    `).join('')}
                  </div>
                  <div class="unslop-paper-foot">
                    <span>Section general average</span>
                    <strong>${primaryRes?.sectionOverallAvg || '—'}</strong>
                  </div>
                </div>
              </div>
            ` : ''}
          </aside>
        </section>
      `;
    },

    // =========================================================================
    // CLEAN LAY-OUT THEME: NEW ARCHITECTURAL SHELL & ZERO-SUBHEADING VIEWS
    // =========================================================================
    renderCleanLayoutKsFilterPills() {
      const allSecs = this.data?.sections || [];
      const counts = { all: allSecs.length, ks1: 0, ks2: 0, ks3: 0, ks4: 0 };
      allSecs.forEach(s => {
        const ks = window.getSectionKeyStage ? window.getSectionKeyStage(s) : 'ks3';
        if (counts[ks] !== undefined) counts[ks]++;
      });
      const labels = { all: 'All K–12', ks1: 'KS1 (K–3)', ks2: 'KS2 (G4–6)', ks3: 'KS3 (JHS)', ks4: 'KS4 (SHS)' };
      return `
        <div class="clean-filter-pills">
          ${['all', 'ks1', 'ks2', 'ks3', 'ks4'].map(k => `
            <button
              type="button"
              class="clean-pill-btn ${this.activeKeyStage === k ? 'active' : ''}"
              onclick="app.setKeyStageWorkspace('${k}')"
            >${labels[k]} <span class="clean-pill-count">${counts[k]}</span></button>
          `).join('')}
        </div>
      `;
    },

    renderCleanLayoutChartPanel(allSecs) {
      if (!allSecs.length) {
        return `
          <div class="clean-panel">
            <div class="clean-empty">
              <span>No sections recorded</span>
              <div style="display:flex;gap:8px;">
                <button type="button" class="btn btn-outline btn-sm" onclick="app.openSectionModal(null, true)">Import SF1</button>
                <button type="button" class="btn btn-primary btn-sm" onclick="app.openSectionModal()">New section</button>
              </div>
            </div>
          </div>
        `;
      }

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
          <div class="clean-panel">
            <div class="clean-panel-head">
              <span class="clean-panel-title">Subject progress</span>
              <select class="clean-select" onchange="app.setDashboardChartSection(this.value)">
                ${allSecs.map(s => `<option value="${this.escape(s.id)}" ${s.id === chartSec.id ? 'selected' : ''}>${this.escape(s.name)}</option>`).join('')}
              </select>
            </div>
            <div class="clean-empty">
              <span>No subjects linked to ${this.escape(chartSec.name)}</span>
              <button type="button" class="btn btn-primary btn-sm" onclick="app.openClassroomModal(null, '${this.escape(chartSec.id)}')">New subject</button>
            </div>
          </div>
        `;
      }

      let chartSubj = allSubjectsForSec.find(c => c.id === this.dashboardChartSubjectId);
      if (!chartSubj) {
        chartSubj = allSubjectsForSec.find(c =>
          this.computeSubjectProgressSeries(chartSec, c).some(p => p.avg !== null)
        ) || allSubjectsForSec[0];
        this.dashboardChartSubjectId = chartSubj.id;
      }

      const series = this.computeSubjectProgressSeries(chartSec, chartSubj);
      const plotted = series.filter(p => p.avg !== null);
      let selectedPt = series.find(p => p.key === this.dashboardChartSelectedPointKey);
      if (!selectedPt) {
        selectedPt = plotted.length ? plotted[plotted.length - 1] : series[0];
        this.dashboardChartSelectedPointKey = selectedPt.key;
      }

      const svgW = 640;
      const svgH = 220;
      const padL = 44;
      const padR = 28;
      const padT = 22;
      const padB = 34;
      const plotW = svgW - padL - padR;
      const plotH = svgH - padT - padB;
      const minVal = 65;
      const maxVal = 100;
      const yForVal = v => padT + ((maxVal - Math.max(minVal, Math.min(maxVal, v))) / (maxVal - minVal)) * plotH;
      const xCoords = series.map((_, idx) => padL + (idx * (plotW / Math.max(1, series.length - 1))));

      const validCoords = [];
      series.forEach((p, idx) => {
        if (p.avg !== null) validCoords.push({ x: xCoords[idx], y: yForVal(p.avg), point: p });
      });

      const linePath = validCoords.length >= 2
        ? validCoords.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(' ')
        : '';
      const areaPath = validCoords.length >= 2
        ? `${linePath} L ${validCoords[validCoords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${validCoords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
        : '';

      const passRatePct = selectedPt && selectedPt.gradedCount > 0
        ? Math.round((selectedPt.passCount / selectedPt.gradedCount) * 100)
        : 0;

      return `
        <div class="clean-panel">
          <div class="clean-panel-head">
            <span class="clean-panel-title">Subject progress</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <select class="clean-select" aria-label="Section" onchange="app.setDashboardChartSection(this.value)">
                ${allSecs.map(s => `<option value="${this.escape(s.id)}" ${s.id === chartSec.id ? 'selected' : ''}>${this.escape(s.name)}</option>`).join('')}
              </select>
              <select class="clean-select" aria-label="Subject" onchange="app.setDashboardChartSubject(this.value)">
                ${allSubjectsForSec.map(c => `<option value="${this.escape(c.id)}" ${c.id === chartSubj.id ? 'selected' : ''}>${this.escape(c.subjectName)}${c.isExternal ? ' (Ext)' : ''}</option>`).join('')}
              </select>
            </div>
          </div>

          <div style="padding:12px 16px 4px;">
            <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;height:auto;display:block;" role="img" aria-label="Subject average line chart">
              <defs>
                <linearGradient id="cleanChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#0F766E" stop-opacity="0.14" />
                  <stop offset="100%" stop-color="#0F766E" stop-opacity="0.0" />
                </linearGradient>
              </defs>
              ${[100, 90, 80, 75, 65].map(tick => {
                const y = yForVal(tick);
                const isPass = tick === 75;
                return `
                  <line x1="${padL}" y1="${y.toFixed(1)}" x2="${svgW - padR}" y2="${y.toFixed(1)}" stroke="${isPass ? '#D97706' : 'rgba(23,23,23,0.08)'}" stroke-width="1" stroke-dasharray="${isPass ? '4 4' : 'none'}" />
                  <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-family="var(--font-mono)" font-size="11" fill="#737373">${tick}</text>
                `;
              }).join('')}
              ${areaPath ? `<path d="${areaPath}" fill="url(#cleanChartFill)" />` : ''}
              ${linePath ? `<path d="${linePath}" fill="none" stroke="#0F766E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />` : ''}
              ${series.map((p, idx) => {
                const cx = xCoords[idx];
                const isSel = selectedPt && selectedPt.key === p.key;
                const hasVal = p.avg !== null;
                const cy = hasVal ? yForVal(p.avg) : yForVal(72);
                const dotCol = !hasVal ? '#A3A3A3' : (p.avg < 75 ? '#DC2626' : '#0F766E');
                return `
                  <g style="cursor:pointer;" onclick="app.selectDashboardChartPoint('${p.key}')">
                    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="18" fill="transparent" />
                    ${isSel ? `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9" fill="${dotCol}" opacity="0.16" />` : ''}
                    <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isSel ? 5.5 : 4.5}" fill="${hasVal ? dotCol : '#FFFFFF'}" stroke="${hasVal ? '#FFFFFF' : '#A3A3A3'}" stroke-width="1.5" />
                    <text x="${cx.toFixed(1)}" y="${(cy - 10).toFixed(1)}" text-anchor="middle" font-family="var(--font-mono)" font-size="11.5" font-weight="500" fill="#171717">${hasVal ? p.avg : '—'}</text>
                    <text x="${cx.toFixed(1)}" y="${svgH - 10}" text-anchor="middle" font-size="11.5" font-weight="${isSel ? '600' : '400'}" fill="${isSel ? '#171717' : '#737373'}">${p.label}</text>
                  </g>
                `;
              }).join('')}
            </svg>
          </div>

          <div class="clean-chart-footer">
            <div class="clean-chart-stat">
              <span class="clean-chart-stat-lbl">${this.escape(selectedPt.label)} average</span>
              <span class="clean-chart-stat-val">${selectedPt.avg !== null ? selectedPt.avg : '—'}</span>
            </div>
            <div class="clean-chart-stat">
              <span class="clean-chart-stat-lbl">Passing (≥75)</span>
              <span class="clean-chart-stat-val">${selectedPt.avg !== null ? `${passRatePct}% (${selectedPt.passCount}/${selectedPt.gradedCount})` : '—'}</span>
            </div>
            <div class="clean-chart-stat">
              <span class="clean-chart-stat-lbl">Range</span>
              <span class="clean-chart-stat-val">${selectedPt.avg !== null ? `${selectedPt.minGrade}–${selectedPt.maxGrade}` : '—'}</span>
            </div>
            <div style="margin-left:auto;">
              ${chartSubj.isExternal ? `
                <button type="button" class="btn btn-outline btn-sm" onclick="app.navigate('consolidated-grades', '${this.escape(chartSec.id)}')">Master grades</button>
              ` : `
                <button type="button" class="btn btn-primary btn-sm" onclick="app.openClassroomTermFromDashboard('${this.escape(chartSubj.id)}', ${Number(selectedPt.key) || 1})">Open record</button>
              `}
            </div>
          </div>
        </div>
      `;
    },

    renderCleanLayoutDashboardView() {
      const prof = this.data.teacherProfile || {};
      const appStats = this.getWholeAppKeyStageStats();
      const allSecs = this.data?.sections || [];
      const allCls = this.data?.classrooms || [];

      const primarySec = allSecs.find(s => s.id === this.dashboardChartSectionId) || allSecs[0] || null;
      const primaryRes = primarySec ? this.computeSectionConsolidatedGrades(primarySec, 'final') : null;
      const summaries = primaryRes?.learnersSummary || [];
      const passingLearners = summaries.filter(x => x.generalAverage >= 75).length;
      const passShare = summaries.length ? Math.round((passingLearners / summaries.length) * 100) : 100;

      return `
        <div class="clean-workspace">
          <!-- SINGLE COMPACT BAR: NO HERO BILLBOARD, NO GREETING, NO EXPLANATORY SUBHEADINGS -->
          <header class="clean-topbar-row">
            <div class="clean-title-stack">
              <h1 class="clean-view-title">Overview</h1>
              <span class="clean-view-meta">${this.escape(prof.schoolName || 'School')} · S.Y. ${this.escape(prof.schoolYear || '2026–2027')}</span>
            </div>
            <div class="clean-actions-row">
              <button type="button" class="btn btn-outline btn-sm" onclick="app.openTeacherProfileModal()">Profile</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="app.openSectionModal(null, true)">Import SF1</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="app.openClassroomModal()">New subject</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="app.openSectionModal()">New section</button>
            </div>
          </header>

          <!-- FLUSH 4-CELL CONNECTED METRIC BAR -->
          <section class="clean-metric-strip">
            <div class="clean-metric-cell">
              <span class="clean-metric-label">Learners</span>
              <span class="clean-metric-number">${appStats.totalLearners}</span>
              <span class="clean-metric-meta">${appStats.totalMale} M · ${appStats.totalFemale} F</span>
            </div>
            <div class="clean-metric-cell" style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('all', 'sections')">
              <span class="clean-metric-label">Sections</span>
              <span class="clean-metric-number">${appStats.totalSections}</span>
              <span class="clean-metric-meta">${appStats.byKeyStage.filter(b => b.sectionsCount > 0).length} active key stages</span>
            </div>
            <div class="clean-metric-cell" style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('all', 'classrooms')">
              <span class="clean-metric-label">Subjects</span>
              <span class="clean-metric-number">${appStats.totalClassrooms + appStats.totalExternalSubjects}</span>
              <span class="clean-metric-meta">${appStats.totalClassrooms} class · ${appStats.totalExternalSubjects} external</span>
            </div>
            <div class="clean-metric-cell" style="cursor:pointer;" onclick="app.navigate('deped-reports')">
              <span class="clean-metric-label">Passing rate</span>
              <span class="clean-metric-number">${passShare}%</span>
              <span class="clean-metric-meta">${passingLearners}/${summaries.length} learners ≥75</span>
            </div>
          </section>

          <!-- 2-COLUMN WORKSPACE: LEFT PROGRESS CHART + RIGHT KEY STAGE MATRIX & DIRECT RECORDS TABLE -->
          <section class="clean-grid-2col">
            <div>
              ${this.renderCleanLayoutChartPanel(allSecs)}
            </div>

            <div style="display:flex;flex-direction:column;gap:16px;">
              <!-- KEY STAGE MATRIX TABLE -->
              <div class="clean-panel">
                <div class="clean-panel-head">
                  <span class="clean-panel-title">Key stages</span>
                </div>
                <table class="clean-table clean-table-compact">
                  <thead>
                    <tr>
                      <th>Key stage</th>
                      <th style="text-align:right;">Learners</th>
                      <th style="text-align:right;">Sections</th>
                      <th style="text-align:right;">Subjects</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${appStats.byKeyStage.map(b => {
                      const label = String(b.meta.shortLabel || b.key.toUpperCase()).replace(/[^\w\s–()-]/g, '').trim();
                      return `
                        <tr style="cursor:pointer;" onclick="app.openKeyStageFromDashboard('${b.key}', 'sections')">
                          <td style="font-weight:500;">${this.escape(label)}</td>
                          <td class="clean-num">${b.learnersCount}</td>
                          <td class="clean-num">${b.sectionsCount}</td>
                          <td class="clean-num">${b.classroomsCount + b.externalSubjectsCount}</td>
                        </tr>
                      `;
                    }).join('')}
                  </tbody>
                </table>
              </div>

              <!-- DIRECT ACCESS DIRECTORY (SECTIONS & SUBJECTS) -->
              <div class="clean-panel">
                <div class="clean-panel-head">
                  <span class="clean-panel-title">Quick open</span>
                  <span class="clean-view-meta">${allSecs.length} sec · ${allCls.length} subj</span>
                </div>
                <div class="clean-directory-list">
                  ${allSecs.slice(0, 6).map(s => `
                    <div class="clean-directory-row">
                      <div class="clean-directory-name" onclick="app.navigate('section-detail', '${this.escape(s.id)}')">
                        <strong>${this.escape(s.name)}</strong>
                        <span>${(s.learners || []).length} learners</span>
                      </div>
                      <div class="clean-directory-actions">
                        <button type="button" class="clean-link-btn" onclick="app.navigate('section-detail', '${this.escape(s.id)}')">Roster</button>
                        <button type="button" class="clean-link-btn" onclick="app.navigate('consolidated-grades', '${this.escape(s.id)}')">Grades</button>
                        <button type="button" class="clean-link-btn" onclick="app.navigate('deped-reports', '${this.escape(s.id)}')">SF9</button>
                      </div>
                    </div>
                  `).join('')}
                  ${allCls.slice(0, 6).map(c => {
                    const sec = allSecs.find(s => s.id === c.sectionId);
                    return `
                      <div class="clean-directory-row">
                        <div class="clean-directory-name" onclick="app.navigate('classroom-detail', '${this.escape(c.id)}')">
                          <strong>${this.escape(c.subjectName)}</strong>
                          <span>${this.escape(sec ? sec.name : '')}</span>
                        </div>
                        <div class="clean-directory-actions">
                          <button type="button" class="clean-link-btn" onclick="app.navigate('classroom-detail', '${this.escape(c.id)}')">Record</button>
                          <button type="button" class="clean-link-btn" onclick="app.navigate('summary', '${this.escape(c.id)}')">Summary</button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>
            </div>
          </section>
        </div>
      `;
    },

    renderCleanLayoutSectionsView() {
      const visibleSections = this.getFilteredSections();
      const allCls = this.data?.classrooms || [];

      return `
        <div class="clean-workspace">
          <header class="clean-topbar-row">
            <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
              <h1 class="clean-view-title">Sections</h1>
              ${this.renderCleanLayoutKsFilterPills()}
            </div>
            <div class="clean-actions-row">
              <button type="button" class="btn btn-outline btn-sm" onclick="app.openSectionModal(null, true)">Import SF1</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="app.openSectionModal()">New section</button>
            </div>
          </header>

          <div class="clean-panel">
            ${visibleSections.length ? `
              <table class="clean-table clean-table-cards">
                <thead>
                  <tr>
                    <th>Section</th>
                    <th>Grade level</th>
                    <th style="text-align:right;">Male</th>
                    <th style="text-align:right;">Female</th>
                    <th style="text-align:right;">Total</th>
                    <th style="text-align:right;">Subjects</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${visibleSections.map(sec => {
                    const learners = sec.learners || [];
                    const males = learners.filter(l => l.gender === 'Male').length;
                    const females = learners.length - males;
                    const subjCount = allCls.filter(c => c.sectionId === sec.id).length + ((sec.externalSubjects || []).length);
                    return `
                      <tr>
                        <td class="clean-card-primary" data-label="Section" style="font-weight:600;cursor:pointer;" onclick="app.navigate('section-detail', '${this.escape(sec.id)}')">${this.escape(sec.name)}</td>
                        <td data-label="Grade level">${this.escape(sec.gradeLevel || '')}</td>
                        <td class="clean-num" data-label="Male">${males}</td>
                        <td class="clean-num" data-label="Female">${females}</td>
                        <td class="clean-num" data-label="Total" style="font-weight:600;">${learners.length}</td>
                        <td class="clean-num" data-label="Subjects">${subjCount}</td>
                        <td class="clean-card-actions" data-label="Actions" style="text-align:right;">
                          <div class="clean-row-actions-wrap" style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                            <button type="button" class="clean-link-btn primary-link" onclick="app.navigate('section-detail', '${this.escape(sec.id)}')">Roster</button>
                            <button type="button" class="clean-link-btn" onclick="app.navigate('consolidated-grades', '${this.escape(sec.id)}')">Master grades</button>
                            <button type="button" class="clean-link-btn" onclick="app.navigate('attendance', '${this.escape(sec.id)}')">SF2</button>
                            <button type="button" class="clean-link-btn" onclick="app.navigate('deped-reports', '${this.escape(sec.id)}')">SF9 &amp; certs</button>
                            <button type="button" class="clean-link-btn" onclick="app.exportOfficialSf1Excel('${this.escape(sec.id)}')">Export SF1</button>
                            <button type="button" class="clean-link-btn" onclick="app.openSectionModal('${this.escape(sec.id)}')">Edit</button>
                            <button type="button" class="clean-link-btn danger" onclick="app.deleteSection('${this.escape(sec.id)}')">Delete</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            ` : `
              <div class="clean-empty">
                <span>No sections in this filter</span>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.openSectionModal(null, true)">Import SF1</button>
                  <button type="button" class="btn btn-primary btn-sm" onclick="app.openSectionModal()">New section</button>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    },

    renderCleanLayoutClassroomsView() {
      const visibleClassrooms = this.getFilteredClassrooms();
      const allSecs = this.data?.sections || [];

      return `
        <div class="clean-workspace">
          <header class="clean-topbar-row">
            <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
              <h1 class="clean-view-title">Classrooms</h1>
              ${this.renderCleanLayoutKsFilterPills()}
            </div>
            <div class="clean-actions-row">
              <button type="button" class="btn btn-outline btn-sm" onclick="app.openClassroomModal(null, null, true)">Import ECR</button>
              <button type="button" class="btn btn-primary btn-sm" onclick="app.openClassroomModal()">New subject</button>
            </div>
          </header>

          <div class="clean-panel">
            ${visibleClassrooms.length ? `
              <table class="clean-table clean-table-cards">
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Section</th>
                    <th>Weights (WW / PT / ST / TE)</th>
                    <th>Scope</th>
                    <th style="text-align:right;">Learners</th>
                    <th style="text-align:right;">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${visibleClassrooms.map(cls => {
                    const sec = allSecs.find(s => s.id === cls.sectionId);
                    const w = cls.weights || { ww: 20, pt: 50, st: 15, te: 15 };
                    const scopeLbl = cls.termScope && cls.termScope !== 'all' ? `Term ${cls.termScope}` : 'All terms';
                    return `
                      <tr>
                        <td class="clean-card-primary" data-label="Subject" style="font-weight:600;cursor:pointer;" onclick="app.navigate('classroom-detail', '${this.escape(cls.id)}')">${this.escape(cls.subjectName)}</td>
                        <td data-label="Section">${this.escape(sec ? sec.name : '—')}</td>
                        <td class="clean-num" data-label="Weights">${w.ww}% / ${w.pt}% / ${w.st}% / ${w.te}%</td>
                        <td data-label="Scope">${scopeLbl}</td>
                        <td class="clean-num" data-label="Learners">${sec ? (sec.learners || []).length : 0}</td>
                        <td class="clean-card-actions" data-label="Actions" style="text-align:right;">
                          <div class="clean-row-actions-wrap" style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;">
                            <button type="button" class="clean-link-btn primary-link" onclick="app.openClassroomTab('${this.escape(cls.id)}', 'grades')">Class record</button>
                            <button type="button" class="clean-link-btn" onclick="app.openClassroomTab('${this.escape(cls.id)}', 'rubric')">Rubric</button>
                            <button type="button" class="clean-link-btn" onclick="app.openClassroomTab('${this.escape(cls.id)}', 'lessons')">Lessons</button>
                            <button type="button" class="clean-link-btn" onclick="app.openClassroomTab('${this.escape(cls.id)}', 'schedule')">Schedule</button>
                            <button type="button" class="clean-link-btn" onclick="app.navigate('summary', '${this.escape(cls.id)}')">Summary</button>
                            <button type="button" class="clean-link-btn" onclick="app.navigate('scanner', '${this.escape(cls.id)}')">Yes-Assess</button>
                            <button type="button" class="clean-link-btn" onclick="app.exportOfficialEcrExcel('${this.escape(cls.id)}')">Export ECR</button>
                            <button type="button" class="clean-link-btn" onclick="app.openClassroomModal('${this.escape(cls.id)}')">Edit</button>
                            <button type="button" class="clean-link-btn danger" onclick="app.deleteClassroom('${this.escape(cls.id)}')">Delete</button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            ` : `
              <div class="clean-empty">
                <span>No classrooms in this filter</span>
                <div style="display:flex;gap:8px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.openClassroomModal(null, null, true)">Import ECR</button>
                  <button type="button" class="btn btn-primary btn-sm" onclick="app.openClassroomModal()">New subject</button>
                </div>
              </div>
            `}
          </div>
        </div>
      `;
    },

    applyCleanLayoutDomPass() {
      if (typeof document === 'undefined' || this.selectedAppTheme !== 'clean-layout') return;
      const main = document.getElementById('mainContent');
      if (!main) return;

      // Strip decorative emojis from text nodes inside buttons, headings, labels, options & table headers
      const emojiRegex = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]+/gu;
      const targets = main.querySelectorAll('button, h1, h2, h3, h4, th, option, label, .hero-greeting, .hero-pill, .term-pill-btn, .classroom-mode-btn, .scanner-tab-btn');
      targets.forEach(el => {
        el.childNodes.forEach(node => {
          if (node.nodeType === 3 && node.nodeValue) {
            const cleaned = node.nodeValue
              .replace(emojiRegex, '')
              .replace(/^\s*[•·]\s*/, '')
              .replace(/\s{2,}/g, ' ');
            if (cleaned !== node.nodeValue) {
              node.nodeValue = cleaned;
            }
          }
        });
      });
    },

    async importQuestionBankXlsx(e, examId) {
      const file = e?.target?.files?.[0];
      if (e && e.target) e.target.value = '';
      if (!file || !window.XLSX) return;
      const exam = (this.data.exams || []).find(x => x.id === examId);
      if (!exam) return;
      try {
        const buf = await file.arrayBuffer();
        const wb = window.XLSX.read(new Uint8Array(buf), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        const hIdx = rows.findIndex(r => r.some(c => /question\s*stem|question/i.test(String(c))));
        if (hIdx === -1) return;
        exam.questionBank = [];
        for (let r = hIdx + 1; r < rows.length; r++) {
          const row = rows[r];
          const stem = String(row[1] || '').trim();
          if (!stem) continue;
          const ans = String(row[6] || 'A').trim().toUpperCase();
          exam.questionBank.push({
            id: 'q-' + Date.now() + '-' + r,
            stem,
            choices: {
              A: String(row[2] || ''),
              B: String(row[3] || ''),
              C: String(row[4] || ''),
              D: String(row[5] || '')
            },
            answer: ['A', 'B', 'C', 'D'].includes(ans) ? ans : 'A'
          });
        }
        this.generateRandomizedExamSets(exam.id, false);
        this.saveData(`✅ Imported ${exam.questionBank.length} question(s) & generated Set A / Set B!`);
        this.render();
      } catch (err) {
        this.toast('❌ Failed to import Questions Excel file.', 'error');
      }
    },

    // =========================================================================
    // 9. SEAT PLAN & PICKER UPGRADES: SPIN THE WHEEL & HORSE RACING DERBY
    // =========================================================================
    pickerGameMode: 'wheel', // 'wheel' | 'horserace' | 'slot'
    seatWheelAngle: 0,
    seatWheelSpinning: false,
    seatWheelShuffledIds: null,
    horseRaceCount: 8, // 6 | 8 | 12 | 999 (All)
    horseRaceTrackMode: 'oval', // 'oval' | 'straight'
    horseRaceRunning: false,
    horseRacers: [],
    horseRaceDust: [],
    horseRaceWinner: null,
    horseRacePodium: [],
    horseRaceCommentary: 'Ready at the starting gate!',
    horseRaceAnimId: null,
    _wheelPopupState: null,
    _wheelPopupEscHandler: null,

    showWheelWinnerPopup(cfg) {
      if (typeof document === 'undefined' || !document.body) return;
      this.closeWheelWinnerPopup();
      this._wheelPopupState = cfg || {};

      const accent = cfg.accentColor || '#F59E0B';
      const kicker = cfg.kicker || '🎉 CHOSEN RESULT';
      const valueText = String(cfg.value || '—');
      const subtitle = cfg.subtitle || '';
      const badgeNote = cfg.badgeNote || '';
      const valLen = valueText.length;
      const fontSize = valLen <= 4 ? 'clamp(42px, 5vw, 68px)' : valLen <= 16 ? 'clamp(28px, 3.6vw, 48px)' : 'clamp(20px, 2.5vw, 34px)';

      const overlay = document.createElement('div');
      overlay.id = 'wheelWinnerPopupOverlay';
      overlay.className = 'wheel-winner-popup-overlay no-print';
      overlay.onclick = e => {
        if (e.target === overlay) this.closeWheelWinnerPopup();
      };

      const actionButtons = [];
      if (cfg.source === 'seatplan' && cfg.secId && cfg.learnerId) {
        actionButtons.push(`
          <button type="button" class="btn btn-emerald" onclick="app.wheelPopupAwardRecitation()">
            🌟 +1 Recitation Badge
          </button>
        `);
      }
      if (cfg.source === 'wof' && cfg.canRemoveManual) {
        actionButtons.push(`
          <button type="button" class="btn btn-outline" onclick="app.wheelPopupRemoveManual()">
            ✖ Remove Item
          </button>
        `);
      }
      actionButtons.push(`
        <button type="button" class="btn btn-primary" onclick="app.wheelPopupSpinAgain()">
          🎡 Spin Again
        </button>
      `);
      actionButtons.push(`
        <button type="button" class="btn btn-outline" onclick="app.closeWheelWinnerPopup()">
          Close
        </button>
      `);

      overlay.innerHTML = `
        <div class="wheel-winner-popup-rect" role="dialog" aria-modal="true" style="--popup-accent:${this.escape(accent)};">
          <div class="wheel-winner-popup-bar"></div>
          <button type="button" class="wheel-winner-popup-close" onclick="app.closeWheelWinnerPopup()" aria-label="Close">✕</button>
          <div class="wheel-winner-popup-body">
            <div class="wheel-winner-popup-kicker">${this.escape(kicker)}</div>
            <div class="wheel-winner-popup-value" style="font-size:${fontSize};">${this.escape(valueText)}</div>
            ${subtitle ? `<div class="wheel-winner-popup-sub">${this.escape(subtitle)}</div>` : ''}
            ${badgeNote ? `<div class="wheel-winner-popup-note">${this.escape(badgeNote)}</div>` : ''}
          </div>
          <div class="wheel-winner-popup-actions">
            ${actionButtons.join('')}
          </div>
        </div>
      `;

      document.body.appendChild(overlay);
      this._wheelPopupEscHandler = e => {
        if (e && e.key === 'Escape') this.closeWheelWinnerPopup();
      };
      if (document.addEventListener) {
        document.addEventListener('keydown', this._wheelPopupEscHandler);
      }
    },

    closeWheelWinnerPopup() {
      if (typeof document !== 'undefined') {
        const el = document.getElementById('wheelWinnerPopupOverlay');
        if (el && el.parentNode) el.parentNode.removeChild(el);
        if (this._wheelPopupEscHandler && document.removeEventListener) {
          document.removeEventListener('keydown', this._wheelPopupEscHandler);
        }
      }
      this._wheelPopupEscHandler = null;
      this._wheelPopupState = null;
    },

    wheelPopupSpinAgain() {
      const st = this._wheelPopupState;
      this.closeWheelWinnerPopup();
      if (!st) return;
      if (st.source === 'seatplan' && st.secId) {
        this.spinSeatPlanWheel(st.secId);
      } else if (st.source === 'wof') {
        this.spinWheelOfFortune();
      }
    },

    wheelPopupAwardRecitation() {
      const st = this._wheelPopupState;
      this.closeWheelWinnerPopup();
      if (st && st.secId && st.learnerId && this.awardRecitationBadgeFromPicker) {
        this.awardRecitationBadgeFromPicker(st.secId, st.learnerId);
      }
    },

    wheelPopupRemoveManual() {
      const st = this._wheelPopupState;
      this.closeWheelWinnerPopup();
      if (st && st.source === 'wof') {
        this.removeCurrentWofWinnerManual();
      } else if (st && st.source === 'seatplan' && st.learnerId) {
        this.removePickedLearnerManual(st.learnerId);
      }
    },

    setHorseRaceTrackMode(mode) {
      this.horseRaceTrackMode = mode === 'straight' ? 'straight' : 'oval';
      this.render();
      setTimeout(() => this.drawHorseRaceCanvas(), 20);
    },

    openSeatPlanPickerMode(mode) {
      this.seatPlanSubTab = 'picker';
      this.pickerGameMode = mode || 'wheel';
      if (this.horseRaceAnimId && typeof cancelAnimationFrame !== 'undefined') {
        cancelAnimationFrame(this.horseRaceAnimId);
        this.horseRaceAnimId = null;
        this.horseRaceRunning = false;
      }
      this.render();
      setTimeout(() => this.initSeatPlanInteractiveCanvas(), 25);
    },

    getEligibleSectionLearnersForPicker(sec) {
      const all = (sec && sec.learners) ? sec.learners : [];
      let pool = this.pickerExcludePicked
        ? all.filter(l => !(this.pickedLearnerIds || []).includes(l.id))
        : [...all];
      if (!pool.length && all.length) {
        pool = [...all];
      }
      if (Array.isArray(this.seatWheelShuffledIds) && this.seatWheelShuffledIds.length) {
        const orderMap = {};
        this.seatWheelShuffledIds.forEach((id, idx) => { orderMap[id] = idx; });
        pool.sort((a, b) => (orderMap[a.id] ?? 9999) - (orderMap[b.id] ?? 9999));
      }
      return pool;
    },

    reshuffleSeatPlanWheel(secId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      this.seatWheelShuffledIds = (sec.learners || []).map(l => l.id).sort(() => Math.random() - 0.5);
      if (this.pickerGameMode === 'horserace') {
        this.prepareHorseRaceLanes(sec, true);
      }
      this.toast('🔀 Reshuffled learner order!');
      this.render();
      setTimeout(() => this.initSeatPlanInteractiveCanvas(), 20);
    },

    removePickedLearnerManual(learnerId) {
      if (!Array.isArray(this.pickedLearnerIds)) this.pickedLearnerIds = [];
      if (!this.pickedLearnerIds.includes(learnerId)) {
        this.pickedLearnerIds.push(learnerId);
      }
      this.pickerExcludePicked = true;
      this.render();
      setTimeout(() => this.initSeatPlanInteractiveCanvas(), 20);
    },

    initSeatPlanInteractiveCanvas() {
      if (this.currentView === 'seatplan' && this.seatPlanSubTab === 'picker') {
        if (!this.pickerGameMode || this.pickerGameMode === 'wheel') {
          this.drawSeatPlanWheelCanvas();
        } else if (this.pickerGameMode === 'horserace') {
          this.drawHorseRaceCanvas();
        }
      }
    },

    drawWheelOnCanvasElement(canvasId, items, currentAngleRad) {
      if (typeof document === 'undefined') return;
      const canvas = document.getElementById(canvasId);
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext('2d');
      const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio) : 1;
      const cssSize = 420;
      if (canvas.width !== cssSize * dpr) {
        canvas.width = cssSize * dpr;
        canvas.height = cssSize * dpr;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssSize, cssSize);

      const cx = cssSize / 2;
      const cy = cssSize / 2;
      const radius = cssSize / 2 - 18;
      const palette = [
        '#4F46E5', '#0D9488', '#D97706', '#E11D48',
        '#2563EB', '#059669', '#7C3AED', '#EA580C',
        '#0284C7', '#BE185D', '#16A34A', '#9333EA'
      ];

      const list = items && items.length ? items : [{ label: 'Add items to spin' }];
      const count = list.length;
      const arc = (Math.PI * 2) / count;

      // Outer rim shadow & gold border
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();

      list.forEach((item, i) => {
        const startAngle = currentAngleRad + i * arc;
        const endAngle = startAngle + arc;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = palette[i % palette.length];
        ctx.fill();
        ctx.lineWidth = count > 35 ? 1 : 1.8;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();

        // Slice label
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(startAngle + arc / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        const fontSize = count > 36 ? 9.5 : count > 24 ? 11 : count > 14 ? 12.5 : 14;
        ctx.font = `700 ${fontSize}px Inter, Plus Jakarta Sans, sans-serif`;
        const rawText = String(item.label || item);
        const clipped = rawText.length > 22 ? rawText.slice(0, 20) + '…' : rawText;
        ctx.fillText(clipped, radius - 14, 0);
        ctx.restore();
      });

      // Rim studs
      for (let i = 0; i < Math.min(count, 24); i++) {
        const a = currentAngleRad + (i * (Math.PI * 2)) / Math.min(count, 24);
        const sx = cx + Math.cos(a) * (radius + 3);
        const sy = cy + Math.sin(a) * (radius + 3);
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#FACC15';
        ctx.fill();
      }

      // Center hub
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FACC15';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 12px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPIN', cx, cy);

      // Right pointer arrow (points inward at angle 0)
      ctx.beginPath();
      ctx.moveTo(cssSize - 2, cy - 13);
      ctx.lineTo(cssSize - 2, cy + 13);
      ctx.lineTo(cssSize - 26, cy);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      ctx.restore();
    },

    drawSeatPlanWheelCanvas() {
      const sec = (this.data.sections || []).find(s => s.id === this.activeSectionId) || this.data.sections?.[0];
      if (!sec) return;
      const pool = this.getEligibleSectionLearnersForPicker(sec);
      const items = pool.map(l => ({
        id: l.id,
        label: `${l.lastName}, ${l.firstName}`
      }));
      this.drawWheelOnCanvasElement('seatPlanWheelCanvas', items, this.seatWheelAngle || 0);
    },

    spinSeatPlanWheel(secId) {
      if (this.seatWheelSpinning) return;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec || !(sec.learners || []).length) return;

      let pool = this.getEligibleSectionLearnersForPicker(sec);
      if (!pool.length) {
        this.pickedLearnerIds = [];
        pool = this.getEligibleSectionLearnersForPicker(sec);
      }

      const items = pool.map(l => ({ id: l.id, learner: l, label: `${l.lastName}, ${l.firstName}` }));
      const count = items.length;
      const arc = (Math.PI * 2) / count;

      this.seatWheelSpinning = true;
      const startAngle = this.seatWheelAngle || 0;
      const extraSpins = (5 + Math.random() * 3) * Math.PI * 2;
      const targetAngle = startAngle + extraSpins;
      const duration = 4000;
      const startTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      let lastTickSlice = -1;

      const step = now => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3.6);
        this.seatWheelAngle = startAngle + extraSpins * eased;
        this.drawWheelOnCanvasElement('seatPlanWheelCanvas', items, this.seatWheelAngle);

        const norm = ((Math.PI * 2) - (this.seatWheelAngle % (Math.PI * 2))) % (Math.PI * 2);
        const curSlice = Math.floor(norm / arc) % count;
        if (curSlice !== lastTickSlice && progress < 0.97) {
          lastTickSlice = curSlice;
          if (this.playPickerTone) this.playPickerTone(420 + (curSlice % 6) * 45, 35);
        }

        if (progress < 1) {
          if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(step);
        } else {
          this.seatWheelSpinning = false;
          const finalNorm = ((Math.PI * 2) - (this.seatWheelAngle % (Math.PI * 2))) % (Math.PI * 2);
          const winIdx = Math.floor(finalNorm / arc) % count;
          const winner = items[winIdx]?.learner || pool[0];
          this.currentPickedLearner = winner;
          if (this.pickerExcludePicked && winner) {
            if (!Array.isArray(this.pickedLearnerIds)) this.pickedLearnerIds = [];
            if (!this.pickedLearnerIds.includes(winner.id)) {
              this.pickedLearnerIds.push(winner.id);
            }
          }
          if (this.playPickerTone) {
            this.playPickerTone(587.33, 90);
            setTimeout(() => this.playPickerTone(880, 180), 100);
          }
          const remainingCount = this.getEligibleSectionLearnersForPicker(sec).length;
          this.render();
          setTimeout(() => {
            this.initSeatPlanInteractiveCanvas();
            if (winner) {
              this.showWheelWinnerPopup({
                source: 'seatplan',
                secId: sec.id,
                learnerId: winner.id,
                kicker: `🏆 CHOSEN LEARNER • ${sec.name || 'Section'}`,
                value: `${winner.lastName}, ${winner.firstName}`,
                subtitle: `${winner.gender === 'Male' ? 'Male' : 'Female'}${winner.lrn ? ' • LRN: ' + winner.lrn : ''}`,
                badgeNote: this.pickerExcludePicked
                  ? `Removed from current wheel (${remainingCount} remaining)`
                  : `${remainingCount} learners in wheel`,
                accentColor: '#0D9488'
              });
            }
          }, 30);
        }
      };

      if (typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(step);
      } else {
        this.seatWheelSpinning = false;
        this.currentPickedLearner = pool[0];
      }
    },

    // -------------------------------------------------------------------------
    // HORSE RACING DERBY NAME PICKER (ANIMATED GALLOPING HORSES — OVAL & STRAIGHT)
    // -------------------------------------------------------------------------
    prepareHorseRaceLanes(sec, forceResample = false) {
      const pool = this.getEligibleSectionLearnersForPicker(sec);
      const maxLanes = Number(this.horseRaceCount) || 8;
      if (!forceResample && this.horseRacers && this.horseRacers.length && !this.horseRaceWinner) {
        const validIds = new Set(pool.map(l => l.id));
        const filtered = this.horseRacers.filter(r => validIds.has(r.learner.id));
        if (filtered.length > 0) {
          this.horseRacers = filtered;
          return;
        }
      }

      const sampled = [...pool].sort(() => Math.random() - 0.5).slice(0, maxLanes);
      const silks = ['#EF4444', '#2563EB', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#EA580C', '#6366F1', '#14B8A6', '#D97706', '#E11D48'];
      const coats = [
        { body: '#8B4513', mane: '#2C1608', dark: '#66310D' },
        { body: '#A6542B', mane: '#3D1A0B', dark: '#7D3C1D' },
        { body: '#5C3A21', mane: '#1C0F07', dark: '#3E2514' },
        { body: '#C68B44', mane: '#F3E5AB', dark: '#9B682B' },
        { body: '#8C929C', mane: '#474C54', dark: '#656B75' },
        { body: '#3B2820', mane: '#140C09', dark: '#241712' },
        { body: '#B56334', mane: '#4A200E', dark: '#884721' },
        { body: '#D9C8B2', mane: '#7C6D5A', dark: '#B3A18B' }
      ];
      this.horseRacers = sampled.map((l, idx) => ({
        lane: idx + 1,
        learner: l,
        name: `${l.lastName}, ${l.firstName}`,
        shortName: l.firstName || l.lastName || `Lane ${idx + 1}`,
        color: silks[idx % silks.length],
        coat: coats[idx % coats.length],
        progress: 0,
        speed: 0.14 + Math.random() * 0.08,
        burstTimer: 0,
        stridePhase: Math.random() * Math.PI * 2,
        finishOrder: 0
      }));
      this.horseRaceDust = [];
      this.horseRaceWinner = null;
      this.horseRacePodium = [];
      this.horseRaceCommentary = `🏁 ${this.horseRacers.length} horses lined up at the starting gate!`;
    },

    drawGallopingHorse(ctx, x, y, scale, stridePhase, coat, silkColor, facingLeft, label, laneNum, isRunning, isBursting) {
      ctx.save();
      ctx.translate(x, y);

      const s = scale || 1;
      const gallopAmp = isRunning ? 1 : 0.08;
      const bounceY = isRunning ? -Math.abs(Math.sin(stridePhase)) * 4.2 * s : Math.sin(stridePhase * 0.4) * 0.7 * s;
      const bodyPitch = isRunning ? Math.sin(stridePhase - 0.35) * 0.11 : 0;

      // Ground shadow
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 14 * s, (19 - Math.abs(bounceY) * 0.6) * s, 4.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(0, bounceY);
      if (facingLeft) ctx.scale(-1, 1);
      ctx.rotate(bodyPitch);

      const drawLeg = (hipX, hipY, upperLen, lowerLen, angle1, angle2, color) => {
        const kneeX = hipX + Math.sin(angle1) * upperLen;
        const kneeY = hipY + Math.cos(angle1) * upperLen;
        const hoofX = kneeX + Math.sin(angle1 + angle2) * lowerLen;
        const hoofY = kneeY + Math.cos(angle1 + angle2) * lowerLen;

        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 3.2 * s;
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.stroke();

        ctx.lineWidth = 2.5 * s;
        ctx.beginPath();
        ctx.moveTo(kneeX, kneeY);
        ctx.lineTo(hoofX, hoofY);
        ctx.stroke();

        // Hoof
        ctx.fillStyle = '#1E1B18';
        ctx.beginPath();
        ctx.arc(hoofX, hoofY, 1.9 * s, 0, Math.PI * 2);
        ctx.fill();
      };

      const bodyColor = coat?.body || '#8B4513';
      const darkColor = coat?.dark || '#66310D';
      const maneColor = coat?.mane || '#2C1608';

      // Leg angles for realistic 4-beat gallop
      const p = stridePhase;
      const fhA1 = (Math.sin(p) * 0.85) * gallopAmp;
      const fhA2 = (Math.max(0, Math.cos(p)) * 0.75 + 0.12) * gallopAmp;
      const nhA1 = (Math.sin(p + 0.9) * 0.88) * gallopAmp;
      const nhA2 = (Math.max(0, Math.cos(p + 0.9)) * 0.78 + 0.12) * gallopAmp;

      const ffA1 = (Math.sin(p + Math.PI) * 0.92) * gallopAmp;
      const ffA2 = (-Math.max(0, Math.sin(p + Math.PI + 0.5)) * 0.95 - 0.08) * gallopAmp;
      const nfA1 = (Math.sin(p + Math.PI + 0.85) * 0.95) * gallopAmp;
      const nfA2 = (-Math.max(0, Math.sin(p + Math.PI + 1.35)) * 0.95 - 0.08) * gallopAmp;

      // Far legs (darker shade for depth)
      drawLeg(-11 * s, 2 * s, 7.5 * s, 7.5 * s, fhA1, fhA2, darkColor);
      drawLeg(10 * s, 2 * s, 7.5 * s, 7.5 * s, ffA1, ffA2, darkColor);

      // Animated flowing tail
      const tailWave = Math.sin(p * 1.45) * (isBursting ? 5.5 : 3.2) * s * gallopAmp;
      ctx.strokeStyle = maneColor;
      ctx.lineWidth = 3.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * s, -2 * s);
      ctx.quadraticCurveTo(-22 * s, -3 * s + tailWave, -26 * s, 3 * s + tailWave * 1.1);
      ctx.stroke();

      // Horse torso (muscular body)
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15.5 * s, 6.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rump & chest contour
      ctx.beginPath();
      ctx.arc(-10.5 * s, -0.5 * s, 6.5 * s, 0, Math.PI * 2);
      ctx.arc(10 * s, -0.5 * s, 6.2 * s, 0, Math.PI * 2);
      ctx.fill();

      // Near legs
      drawLeg(-10 * s, 3 * s, 7.8 * s, 7.8 * s, nhA1, nhA2, bodyColor);
      drawLeg(11 * s, 3 * s, 7.8 * s, 7.8 * s, nfA1, nfA2, bodyColor);

      // Saddle cloth in lane silk color
      ctx.fillStyle = silkColor;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-7.5 * s, -7.2 * s, 12.5 * s, 7.2 * s, 2.5 * s);
      else ctx.rect(-7.5 * s, -7.2 * s, 12.5 * s, 7.2 * s);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1 * s;
      ctx.stroke();

      // Neck & nodding head
      const headNod = Math.sin(p - 0.5) * 0.14 * gallopAmp;
      ctx.save();
      ctx.translate(12 * s, -3 * s);
      ctx.rotate(headNod);

      // Neck
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(-3 * s, 4 * s);
      ctx.lineTo(4 * s, -10.5 * s);
      ctx.lineTo(9.5 * s, -9 * s);
      ctx.lineTo(4 * s, 5 * s);
      ctx.closePath();
      ctx.fill();

      // Flowing mane along neck crest
      ctx.strokeStyle = maneColor;
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(-1 * s, -1 * s);
      ctx.quadraticCurveTo(0.5 * s, -7 * s, 4.5 * s, -10.5 * s);
      ctx.stroke();

      // Head & snout
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.moveTo(4 * s, -11.5 * s);
      ctx.lineTo(14.5 * s, -7.2 * s);
      ctx.lineTo(13.2 * s, -3.8 * s);
      ctx.lineTo(5 * s, -6.5 * s);
      ctx.closePath();
      ctx.fill();

      // White blaze on nose
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.ellipse(12.2 * s, -6.4 * s, 2.2 * s, 1.1 * s, 0.35, 0, Math.PI * 2);
      ctx.fill();

      // Ear
      ctx.fillStyle = darkColor;
      ctx.beginPath();
      ctx.moveTo(4.2 * s, -11 * s);
      ctx.lineTo(5.6 * s, -15 * s);
      ctx.lineTo(7.4 * s, -10.5 * s);
      ctx.closePath();
      ctx.fill();

      // Eye
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(8.6 * s, -8.5 * s, 1.1 * s, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Jockey crouched in racing stance
      const jockeyBob = Math.sin(p) * 1.1 * s * gallopAmp;
      ctx.save();
      ctx.translate(-1 * s, -8 * s + jockeyBob);

      // Jockey thigh & boot
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 2.8 * s;
      ctx.beginPath();
      ctx.moveTo(-2 * s, 2 * s);
      ctx.lineTo(3.5 * s, 4.2 * s);
      ctx.stroke();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4 * s;
      ctx.beginPath();
      ctx.moveTo(3.5 * s, 4.2 * s);
      ctx.lineTo(1 * s, 8.2 * s);
      ctx.stroke();

      // Jockey torso in silk jersey
      ctx.fillStyle = silkColor;
      ctx.beginPath();
      ctx.ellipse(2.2 * s, -1.5 * s, 6.2 * s, 3.4 * s, -0.32, 0, Math.PI * 2);
      ctx.fill();

      // Jockey arm reaching for reins
      ctx.strokeStyle = silkColor;
      ctx.lineWidth = 2.2 * s;
      ctx.beginPath();
      ctx.moveTo(5 * s, -2 * s);
      ctx.lineTo(12 * s, 0.5 * s);
      ctx.stroke();

      // Reins
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(12 * s, 0.5 * s);
      ctx.lineTo(22 * s, -2.5 * s);
      ctx.stroke();

      // Jockey helmet
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.arc(8.5 * s, -5.2 * s, 2.7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = silkColor;
      ctx.beginPath();
      ctx.arc(8.3 * s, -6 * s, 2.9 * s, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(9.5 * s, -6.2 * s, 3 * s, 1 * s);

      ctx.restore();

      // Speed burst lines when horse surges!
      if (isRunning && isBursting) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(-22 * s, -6 * s);
        ctx.lineTo(-32 * s, -6 * s);
        ctx.moveTo(-24 * s, 1 * s);
        ctx.lineTo(-36 * s, 1 * s);
        ctx.stroke();
      }

      ctx.restore(); // end flip/bounce

      // Crisp floating name badge (never flipped)
      if (label) {
        const tagText = `#${laneNum} ${label}`;
        ctx.font = `800 ${Math.max(9.5, Math.round(10.5 * s))}px Inter, Plus Jakarta Sans, sans-serif`;
        const tw = ctx.measureText ? ctx.measureText(tagText).width : tagText.length * 6;
        const padX = 6;
        const boxW = tw + padX * 2;
        const boxH = 16;
        const bx = -boxW / 2;
        const by = -28 * s - 8;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, boxW, boxH, 99);
        else ctx.rect(bx, by, boxW, boxH);
        ctx.fill();

        ctx.strokeStyle = silkColor;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagText, 0, by + boxH / 2 + 0.5);
      }

      ctx.restore();
    },

    getOvalTrackPoint(progressPct, laneIdx, totalLanes, w, h) {
      // Stadium oval: counter-clockwise starting at bottom homestretch (x = cx - straightHalf, y = cy + ry)
      const padX = Math.max(54, w * 0.085);
      const padY = Math.max(46, h * 0.11);
      const outerRx = (w - padX * 2) / 2;
      const outerRy = (h - padY * 2) / 2;
      const trackThickness = Math.min(outerRy * 0.52, Math.max(58, totalLanes * 11.5));
      const laneFrac = totalLanes <= 1 ? 0.5 : laneIdx / Math.max(1, totalLanes - 1);
      const offsetFromOuter = 12 + laneFrac * Math.max(16, trackThickness - 24);

      const rx = Math.max(60, outerRx - offsetFromOuter);
      const ry = Math.max(36, outerRy - offsetFromOuter);
      const straightHalf = Math.max(20, rx - ry);
      const curveR = ry;
      const straightLen = straightHalf * 2;
      const curveLen = Math.PI * curveR;
      const totalPerim = straightLen * 2 + curveLen * 2;

      const cx = w / 2;
      const cy = h / 2;

      // Progress 0..100 covers exactly 1 full exciting lap starting & ending at bottom center
      const dRaw = ((Math.max(0, Math.min(100, progressPct)) / 100) * totalPerim + straightHalf) % totalPerim;
      let x = cx;
      let y = cy + curveR;
      let dx = 1;
      let dy = 0;

      if (dRaw < straightLen) {
        // Bottom homestretch (left -> right)
        x = (cx - straightHalf) + dRaw;
        y = cy + curveR;
        dx = 1;
        dy = 0;
      } else if (dRaw < straightLen + curveLen) {
        // Right curve (bottom -> top, counter-clockwise)
        const u = (dRaw - straightLen) / curveLen;
        const ang = Math.PI / 2 - u * Math.PI;
        x = (cx + straightHalf) + Math.cos(ang) * curveR;
        y = cy + Math.sin(ang) * curveR;
        dx = Math.sin(ang);
        dy = -Math.cos(ang);
      } else if (dRaw < straightLen * 2 + curveLen) {
        // Top backstretch (right -> left)
        const u = dRaw - (straightLen + curveLen);
        x = (cx + straightHalf) - u;
        y = cy - curveR;
        dx = -1;
        dy = 0;
      } else {
        // Left curve (top -> bottom, counter-clockwise)
        const u = (dRaw - (straightLen * 2 + curveLen)) / curveLen;
        const ang = -Math.PI / 2 - u * Math.PI;
        x = (cx - straightHalf) + Math.cos(ang) * curveR;
        y = cy + Math.sin(ang) * curveR;
        dx = Math.sin(ang);
        dy = -Math.cos(ang);
      }
      return { x, y, dx, dy };
    },

    drawHorseRaceCanvas() {
      if (typeof document === 'undefined') return;
      const canvas = document.getElementById('horseRaceCanvas');
      if (!canvas || !canvas.getContext) return;
      const ctx = canvas.getContext('2d');
      const racers = this.horseRacers || [];
      const mode = this.horseRaceTrackMode || 'oval';

      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 820 };
      const cssW = Math.max(320, Math.round(rect.width || 820));
      const cssH = mode === 'oval'
        ? Math.max(350, Math.min(470, Math.round(cssW * 0.5)))
        : Math.max(320, racers.length * 52 + 64);

      const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) ? Math.min(2, window.devicePixelRatio) : 1;
      if (canvas.width !== cssW * dpr || canvas.height !== cssH * dpr) {
        canvas.width = cssW * dpr;
        canvas.height = cssH * dpr;
        canvas.style.height = cssH + 'px';
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      if (mode === 'oval') {
        this._renderOvalHorseTrack(ctx, cssW, cssH, racers);
      } else {
        this._renderStraightHorseTrack(ctx, cssW, cssH, racers);
      }

      ctx.restore();
    },

    _renderOvalHorseTrack(ctx, w, h, racers) {
      const cx = w / 2;
      const cy = h / 2;
      const padX = Math.max(54, w * 0.085);
      const padY = Math.max(46, h * 0.11);
      const outerRx = (w - padX * 2) / 2;
      const outerRy = (h - padY * 2) / 2;
      const trackThickness = Math.min(outerRy * 0.52, Math.max(58, racers.length * 11.5));
      const innerRx = Math.max(44, outerRx - trackThickness);
      const innerRy = Math.max(26, outerRy - trackThickness);

      const drawStadiumPath = (rx, ry) => {
        const sh = Math.max(20, rx - ry);
        const r = ry;
        ctx.beginPath();
        ctx.moveTo(cx - sh, cy - r);
        ctx.lineTo(cx + sh, cy - r);
        ctx.arc(cx + sh, cy, r, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(cx - sh, cy + r);
        ctx.arc(cx - sh, cy, r, Math.PI / 2, -Math.PI / 2);
        ctx.closePath();
      };

      // Outer grass lawn
      ctx.fillStyle = '#14532D';
      ctx.fillRect(0, 0, w, h);

      // Subtle mowed grass stripes
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      for (let gx = 0; gx < w; gx += 36) {
        ctx.fillRect(gx, 0, 18, h);
      }

      // Track dirt surface
      drawStadiumPath(outerRx, outerRy);
      ctx.fillStyle = '#B47B46';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Subtle track lane guidelines
      const guideCount = Math.min(6, Math.max(3, racers.length));
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = 'rgba(255, 248, 231, 0.25)';
      ctx.lineWidth = 1;
      for (let i = 1; i < guideCount; i++) {
        const frac = i / guideCount;
        drawStadiumPath(outerRx - trackThickness * frac, outerRy - trackThickness * frac);
        ctx.stroke();
      }
      ctx.restore();

      // Inner emerald infield
      drawStadiumPath(innerRx, innerRy);
      ctx.fillStyle = '#15803D';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Infield center badge & live leader callout
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(52, innerRx * 0.56), Math.max(24, innerRy * 0.54), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 12px Inter, Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏆 CLASSROOM DERBY', cx, cy - 10);

      const sorted = [...racers].sort((a, b) => (b.progress || 0) - (a.progress || 0));
      const topRacer = sorted[0];
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11.5px Inter, Plus Jakarta Sans, sans-serif';
      const subText = this.horseRaceWinner
        ? `Winner: ${this.horseRaceWinner.lastName}, ${this.horseRaceWinner.firstName}`
        : (this.horseRaceRunning && topRacer ? `Leader: ${topRacer.shortName} (${Math.round(topRacer.progress)}%)` : '1-Lap Oval Race • Press Start!');
      ctx.fillText(subText, cx, cy + 10);

      // Checkered Start / Finish Line across bottom homestretch
      const finishYTop = cy + innerRy;
      const finishH = trackThickness;
      const sq = 6;
      const cols = 2;
      const rows = Math.ceil(finishH / sq);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : '#0F172A';
          ctx.fillRect(cx - sq + c * sq, finishYTop + r * sq, sq, Math.min(sq, finishYTop + finishH - (finishYTop + r * sq)));
        }
      }
      // Red finish pole
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(cx - 2, finishYTop - 10, 4, 10);

      // Dust particles
      (this.horseRaceDust || []).forEach(p => {
        ctx.fillStyle = `rgba(245, 222, 179, ${Math.max(0, p.alpha).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Compute horse positions & sort back-to-front by Y
      const horseScale = racers.length > 10 ? 0.68 : racers.length > 7 ? 0.78 : 0.88;
      const positioned = racers.map((r, idx) => {
        const pt = this.getOvalTrackPoint(r.progress || 0, idx, racers.length, w, h);
        return { r, idx, ...pt };
      }).sort((a, b) => a.y - b.y);

      positioned.forEach(item => {
        const facingLeft = item.dx < -0.05;
        this.drawGallopingHorse(
          ctx,
          item.x,
          item.y,
          horseScale,
          item.r.stridePhase || 0,
          item.r.coat,
          item.r.color,
          facingLeft,
          item.r.shortName,
          item.r.lane,
          this.horseRaceRunning && item.r.progress < 100,
          (item.r.burstTimer || 0) > 0
        );
      });
    },

    _renderStraightHorseTrack(ctx, w, h, racers) {
      const topPad = 32;
      const botPad = 24;
      const trackH = h - topPad - botPad;
      const laneH = trackH / Math.max(1, racers.length);
      const startX = 48;
      const finishX = w - 42;
      const runSpan = Math.max(120, finishX - startX);

      // Lush turf base
      ctx.fillStyle = '#065F46';
      ctx.fillRect(0, 0, w, h);

      // Vertical mowed turf bands (shift subtly as leader runs for speed feel)
      const leaderProg = racers.reduce((m, r) => Math.max(m, r.progress || 0), 0);
      const scrollShift = (leaderProg * 4) % 56;
      ctx.fillStyle = '#047857';
      for (let sx = -56; sx < w + 56; sx += 56) {
        ctx.fillRect(sx - scrollShift, topPad, 28, trackH);
      }

      // Top & bottom white wooden rails with fence posts
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, topPad - 6, w, 4);
      ctx.fillRect(0, h - botPad + 2, w, 4);
      for (let px = 16; px < w; px += 44) {
        ctx.fillRect(px, topPad - 12, 3, 12);
        ctx.fillRect(px, h - botPad + 2, 3, 12);
      }

      // Distance markers (25%, 50%, 75%)
      ctx.font = '700 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      [0.25, 0.5, 0.75].forEach(frac => {
        const mx = startX + runSpan * frac;
        ctx.fillText(`${Math.round(frac * 100)}%`, mx, topPad - 15);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(mx, topPad);
        ctx.lineTo(mx, h - botPad);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Lane dividers & starting gate numbers
      racers.forEach((r, idx) => {
        const ly = topPad + idx * laneH;
        if (idx > 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(w, ly);
          ctx.stroke();
        }
        // Lane badge on left
        ctx.fillStyle = r.color;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(8, ly + laneH / 2 - 10, 24, 20, 5);
        else ctx.rect(8, ly + laneH / 2 - 10, 24, 20);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(r.lane), 20, ly + laneH / 2 + 0.5);
      });

      // Checkered finish line
      const sq = 7;
      const rows = Math.ceil(trackH / sq);
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < 2; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? '#FFFFFF' : '#0F172A';
          ctx.fillRect(finishX + col * sq, topPad + row * sq, sq, Math.min(sq, h - botPad - (topPad + row * sq)));
        }
      }
      ctx.fillStyle = '#FEF08A';
      ctx.font = '800 10px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('FINISH', finishX + sq, topPad - 15);

      // Dust particles
      (this.horseRaceDust || []).forEach(p => {
        ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0, p.alpha).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Galloping horses in each straight lane
      const horseScale = Math.min(0.95, Math.max(0.66, (laneH / 54)));
      racers.forEach((r, idx) => {
        const hy = topPad + idx * laneH + laneH * 0.58;
        const hx = startX + ((Math.min(100, r.progress || 0)) / 100) * runSpan;

        // Colored trail ribbon behind horse
        ctx.fillStyle = r.color + '44';
        ctx.fillRect(startX - 4, hy + 2, Math.max(0, hx - startX - 10), 6);

        this.drawGallopingHorse(
          ctx,
          hx,
          hy,
          horseScale,
          r.stridePhase || 0,
          r.coat,
          r.color,
          false,
          r.shortName,
          r.lane,
          this.horseRaceRunning && r.progress < 100,
          (r.burstTimer || 0) > 0
        );
      });
    },

    startHorseRacePicker(secId) {
      if (this.horseRaceRunning) return;
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec || !(sec.learners || []).length) return;

      if (!this.horseRacers || !this.horseRacers.length || this.horseRaceWinner) {
        this.prepareHorseRaceLanes(sec, true);
      }
      this.horseRacers.forEach(r => {
        r.progress = 0;
        r.finishOrder = 0;
        r.speed = 0.14 + Math.random() * 0.09;
        r.burstTimer = 0;
        r.stridePhase = Math.random() * Math.PI * 2;
      });
      this.horseRaceDust = [];
      this.horseRaceWinner = null;
      this.horseRacePodium = [];
      this.horseRaceRunning = true;
      this.horseRaceCommentary = '🔔 GATES OPEN — AND THEY’RE OFF!';
      if (this.playPickerTone) this.playPickerTone(660, 120);

      let finishedCount = 0;
      let frameCount = 0;

      const tick = () => {
        frameCount++;
        let leader = this.horseRacers[0];

        const canvas = typeof document !== 'undefined' ? document.getElementById('horseRaceCanvas') : null;
        const rect = canvas && canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 820 };
        const cssW = Math.max(320, Math.round(rect.width || 820));
        const mode = this.horseRaceTrackMode || 'oval';
        const cssH = mode === 'oval'
          ? Math.max(350, Math.min(470, Math.round(cssW * 0.5)))
          : Math.max(320, this.horseRacers.length * 52 + 64);

        this.horseRacers.forEach((r, idx) => {
          if (r.progress < 100) {
            if (r.burstTimer > 0) r.burstTimer--;
            // Dynamic stride & burst surges for exciting lead changes
            if (Math.random() < 0.065) {
              const burst = Math.random() < 0.35;
              r.speed = burst ? (0.28 + Math.random() * 0.16) : (0.12 + Math.random() * 0.16);
              if (burst) r.burstTimer = 24;
            }
            const stepAmt = r.speed * 1.15;
            r.progress = Math.min(100, r.progress + stepAmt);
            // Advance gallop animation phase proportionally to speed!
            r.stridePhase = (r.stridePhase || 0) + 0.24 + r.speed * 0.95;

            // Spawn hoof dust particles periodically
            if (frameCount % 3 === 0 && Math.random() < 0.65) {
              let px = 0;
              let py = 0;
              let vx = -0.7;
              if (mode === 'oval') {
                const pt = this.getOvalTrackPoint(r.progress, idx, this.horseRacers.length, cssW, cssH);
                px = pt.x - pt.dx * 12;
                py = pt.y + 10;
                vx = -pt.dx * 0.9;
              } else {
                const laneH = (cssH - 56) / Math.max(1, this.horseRacers.length);
                const startX = 48;
                const finishX = cssW - 42;
                px = startX + (r.progress / 100) * Math.max(120, finishX - startX) - 14;
                py = 32 + idx * laneH + laneH * 0.58 + 10;
              }
              this.horseRaceDust.push({
                x: px + (Math.random() - 0.5) * 4,
                y: py + (Math.random() - 0.5) * 3,
                vx,
                vy: -0.25 - Math.random() * 0.35,
                r: 2 + Math.random() * 2.4,
                alpha: 0.72
              });
            }

            if (r.progress >= 100 && r.finishOrder === 0) {
              finishedCount++;
              r.finishOrder = finishedCount;
              this.horseRacePodium.push(r);
              if (finishedCount === 1) {
                this.horseRaceWinner = r.learner;
                this.currentPickedLearner = r.learner;
              }
            }
          }
          if (r.progress > (leader?.progress || 0)) leader = r;
        });

        // Update dust particles
        this.horseRaceDust = (this.horseRaceDust || [])
          .map(p => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, r: p.r + 0.14, alpha: p.alpha - 0.032 }))
          .filter(p => p.alpha > 0.04)
          .slice(-90);

        this.drawHorseRaceCanvas();

        // Update live leaderboard strip every 6 frames
        if (frameCount % 6 === 0 && typeof document !== 'undefined') {
          const lbEl = document.getElementById('horseRaceLiveLeaderboard');
          if (lbEl) {
            const ordered = [...this.horseRacers].sort((a, b) => (b.progress || 0) - (a.progress || 0));
            lbEl.innerHTML = ordered.map((r, i) => `
              <div class="horserace-lb-chip ${i === 0 ? 'leader' : ''}">
                <span class="horserace-lane-badge" style="background:${r.color};">#${r.lane}</span>
                <span class="horserace-lb-rank">${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}th`}</span>
                <span class="horserace-lb-name">${this.escape(r.name)}</span>
                <span class="horserace-lb-pct">${r.finishOrder ? `FIN #${r.finishOrder}` : `${Math.round(r.progress)}%`}</span>
              </div>
            `).join('');
          }
        }

        if (frameCount % 22 === 0 && leader && !this.horseRaceWinner) {
          this.horseRaceCommentary = `🏇 Leading the pack: ${leader.name} (${Math.round(leader.progress)}%)!`;
          const commEl = typeof document !== 'undefined' ? document.getElementById('horseRaceLiveCommentary') : null;
          if (commEl) commEl.textContent = this.horseRaceCommentary;
          if (this.playPickerTone) this.playPickerTone(310 + Math.round(leader.progress) * 3, 25);
        }

        if (!this.horseRaceWinner && this.horseRacers.some(r => r.progress < 100)) {
          if (typeof requestAnimationFrame !== 'undefined') {
            this.horseRaceAnimId = requestAnimationFrame(tick);
          }
        } else {
          this.horseRaceRunning = false;
          this.horseRaceAnimId = null;
          const win = this.horseRaceWinner || this.horseRacers[0]?.learner;
          if (win) {
            this.currentPickedLearner = win;
            this.horseRaceCommentary = `🏆 PHOTO FINISH! Winner: ${win.lastName}, ${win.firstName}!`;
            if (this.pickerExcludePicked) {
              if (!Array.isArray(this.pickedLearnerIds)) this.pickedLearnerIds = [];
              if (!this.pickedLearnerIds.includes(win.id)) {
                this.pickedLearnerIds.push(win.id);
              }
            }
          }
          if (this.playPickerTone) {
            this.playPickerTone(523.25, 100);
            setTimeout(() => this.playPickerTone(659.25, 100), 110);
            setTimeout(() => this.playPickerTone(783.99, 220), 220);
          }
          this.render();
          setTimeout(() => this.drawHorseRaceCanvas(), 25);
        }
      };

      if (typeof requestAnimationFrame !== 'undefined') {
        this.horseRaceAnimId = requestAnimationFrame(tick);
      } else {
        this.horseRaceRunning = false;
        this.horseRaceWinner = this.horseRacers[0]?.learner || null;
        this.currentPickedLearner = this.horseRaceWinner;
      }
    },

    renderEnhancedLearnerPickerTab(sec) {
      const allLearners = sec.learners || [];
      const pool = this.getEligibleSectionLearnersForPicker(sec);
      const pickedObj = this.currentPickedLearner;
      const mode = this.pickerGameMode || 'wheel';

      if (mode === 'horserace' && (!this.horseRacers || !this.horseRacers.length)) {
        this.prepareHorseRaceLanes(sec, false);
      }

      const winnerBannerHtml = pickedObj ? `
        <div class="wheel-winner-banner">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
            <div style="font-size:36px;">${this.renderAvatar(pickedObj.avatar, 48, '🏆')}</div>
            <div>
              <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#D97706;letter-spacing:0.05em;">
                🏆 Chosen Learner
              </div>
              <div style="font-size:20px;font-weight:900;color:var(--text-main);">
                ${this.escape(pickedObj.lastName)}, ${this.escape(pickedObj.firstName)}
              </div>
              <div style="font-size:12px;color:var(--text-muted);">
                ${pickedObj.gender === 'Male' ? 'Male' : 'Female'} • LRN: ${this.escape(pickedObj.lrn || '—')}
              </div>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-emerald btn-sm" onclick="app.awardRecitationBadgeFromPicker('${this.escape(sec.id)}', '${this.escape(pickedObj.id)}')">
              🌟 Award Active Recitation Badge
            </button>
            ${!(this.pickedLearnerIds || []).includes(pickedObj.id) ? `
              <button type="button" class="btn btn-outline btn-sm" onclick="app.removePickedLearnerManual('${this.escape(pickedObj.id)}')">
                ✖ Remove from Pool
              </button>
            ` : ''}
          </div>
        </div>
      ` : '';

      return `
        <div class="no-print toolkit-control-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
            <div class="term-pills">
              <button type="button" class="term-pill-btn ${mode === 'wheel' ? 'active' : ''}" onclick="app.openSeatPlanPickerMode('wheel')">
                🎡 Spin the Wheel (${pool.length})
              </button>
              <button type="button" class="term-pill-btn ${mode === 'horserace' ? 'active' : ''}" onclick="app.openSeatPlanPickerMode('horserace')">
                🏇 Horse Racing Derby
              </button>
              <button type="button" class="term-pill-btn ${mode === 'slot' ? 'active' : ''}" onclick="app.openSeatPlanPickerMode('slot')">
                🎰 Classic Card Roulette
              </button>
            </div>

            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;cursor:pointer;">
                <input
                  type="checkbox"
                  ${this.pickerExcludePicked ? 'checked' : ''}
                  onchange="app.togglePickerExclude(this.checked);setTimeout(()=>app.initSeatPlanInteractiveCanvas(),25);"
                />
                <span>Remove name when chosen (${pool.length}/${allLearners.length} left)</span>
              </label>

              <button type="button" class="btn btn-outline btn-sm" onclick="app.reshuffleSeatPlanWheel('${this.escape(sec.id)}')">
                🔀 Reshuffle
              </button>

              <button type="button" class="btn btn-outline btn-sm" onclick="app.resetPickedPool();setTimeout(()=>app.initSeatPlanInteractiveCanvas(),25);">
                🔄 Restore All (${(this.pickedLearnerIds || []).length} Removed)
              </button>
            </div>
          </div>
        </div>

        ${winnerBannerHtml}

        ${mode === 'wheel' ? `
          <div class="wheel-stage-grid">
            <div class="wheel-canvas-card">
              <canvas
                id="seatPlanWheelCanvas"
                width="420"
                height="420"
                class="wheel-spin-canvas"
                onclick="app.spinSeatPlanWheel('${this.escape(sec.id)}')"
                title="Click wheel to spin!"
              ></canvas>
              <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px;">
                <button
                  type="button"
                  class="btn btn-primary btn-lg"
                  onclick="app.spinSeatPlanWheel('${this.escape(sec.id)}')"
                  ${this.seatWheelSpinning ? 'disabled' : ''}
                >
                  🎡 ${this.seatWheelSpinning ? 'Spinning...' : 'SPIN THE WHEEL!'}
                </button>
                <button type="button" class="btn btn-outline btn-lg" onclick="app.reshuffleSeatPlanWheel('${this.escape(sec.id)}')">
                  🔀 Reshuffle Names
                </button>
              </div>
            </div>

            <div class="clean-panel" style="padding:16px;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <strong style="font-size:14px;">Eligible Learners on Wheel (${pool.length})</strong>
                <span style="font-size:11.5px;color:var(--text-muted);">${(this.pickedLearnerIds || []).length} already called</span>
              </div>
              <div style="max-height:360px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;">
                ${pool.map((l, idx) => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:rgba(148,163,184,0.08);border-radius:8px;font-size:12.5px;">
                    <span style="font-weight:700;">${idx + 1}. ${this.escape(l.lastName)}, ${this.escape(l.firstName)}</span>
                    <button type="button" class="cons-ext-mini-btn danger" onclick="app.removePickedLearnerManual('${this.escape(l.id)}')" title="Exclude from current spin">✕</button>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        ` : mode === 'horserace' ? `
          <div class="horserace-stage-card">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div>
                <h3 style="margin:0;font-size:18px;">🏇 Classroom Derby • Horse Racing Name Picker</h3>
                <div id="horseRaceLiveCommentary" style="font-size:13px;font-weight:700;color:#0D9488;margin-top:3px;">
                  ${this.escape(this.horseRaceCommentary)}
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="term-pills" style="padding:3px;">
                  <button
                    type="button"
                    class="term-pill-btn ${(this.horseRaceTrackMode || 'oval') === 'oval' ? 'active' : ''}"
                    onclick="app.setHorseRaceTrackMode('oval')"
                    ${this.horseRaceRunning ? 'disabled' : ''}
                  >
                    🏟️ Oval Track
                  </button>
                  <button
                    type="button"
                    class="term-pill-btn ${this.horseRaceTrackMode === 'straight' ? 'active' : ''}"
                    onclick="app.setHorseRaceTrackMode('straight')"
                    ${this.horseRaceRunning ? 'disabled' : ''}
                  >
                    🏁 Straight Sprint
                  </button>
                </div>
                <select
                  class="form-input"
                  style="width:auto;padding:6px 12px;font-weight:700;"
                  onchange="app.horseRaceCount=Number(this.value);app.prepareHorseRaceLanes(app.data.sections.find(s=>s.id==='${this.escape(sec.id)}'),true);app.render();setTimeout(()=>app.drawHorseRaceCanvas(),25);"
                >
                  <option value="6" ${this.horseRaceCount === 6 ? 'selected' : ''}>6 Horses (Fast Heat)</option>
                  <option value="8" ${this.horseRaceCount === 8 ? 'selected' : ''}>8 Horses (Standard Derby)</option>
                  <option value="12" ${this.horseRaceCount === 12 ? 'selected' : ''}>12 Horses (Grand Derby)</option>
                  <option value="999" ${this.horseRaceCount === 999 ? 'selected' : ''}>All ${pool.length} Learners</option>
                </select>
                <button
                  type="button"
                  class="btn btn-outline btn-sm"
                  onclick="app.prepareHorseRaceLanes(app.data.sections.find(s=>s.id==='${this.escape(sec.id)}'),true);app.render();setTimeout(()=>app.drawHorseRaceCanvas(),25);"
                  ${this.horseRaceRunning ? 'disabled' : ''}
                >
                  🔀 New Heat
                </button>
                <button
                  type="button"
                  class="btn btn-emerald"
                  onclick="app.startHorseRacePicker('${this.escape(sec.id)}')"
                  ${this.horseRaceRunning ? 'disabled' : ''}
                >
                  🏁 ${this.horseRaceRunning ? 'Racing...' : 'START HORSE RACE!'}
                </button>
              </div>
            </div>

            <div class="horserace-canvas-frame">
              <canvas id="horseRaceCanvas" class="horserace-canvas"></canvas>
            </div>

            <div id="horseRaceLiveLeaderboard" class="horserace-leaderboard-grid">
              ${[...(this.horseRacers || [])].sort((a, b) => (b.progress || 0) - (a.progress || 0)).map((r, i) => `
                <div class="horserace-lb-chip ${i === 0 && (r.progress || 0) > 0 ? 'leader' : ''}">
                  <span class="horserace-lane-badge" style="background:${r.color};">#${r.lane}</span>
                  <span class="horserace-lb-rank">${i === 0 && (r.progress || 0) > 0 ? '🥇' : i === 1 && (r.progress || 0) > 0 ? '🥈' : i === 2 && (r.progress || 0) > 0 ? '🥉' : `Lane ${r.lane}`}</span>
                  <span class="horserace-lb-name">${this.escape(r.name)}</span>
                  <span class="horserace-lb-pct">${r.finishOrder ? `FIN #${r.finishOrder}` : `${Math.round(r.progress || 0)}%`}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : `
          <div class="picker-stage">
            <h2 style="font-size:26px;margin:0 0 6px;">Who's Next for Recitation?</h2>
            <p style="font-size:13.5px;opacity:0.9;">${pool.length} of ${allLearners.length} learners in the active pool</p>
            <div class="picker-slot-box ${this.isSpinningPicker ? 'spinning' : ''}" id="pickerSlotBox">
              ${pickedObj ? `
                <div style="font-size:52px;margin-bottom:8px;">${this.renderAvatar(pickedObj.avatar, 68, '🌟')}</div>
                <div style="font-size:26px;font-weight:800;color:#4C1D95;">
                  ${this.escape(pickedObj.lastName)}, ${this.escape(pickedObj.firstName)}
                </div>
              ` : `
                <div style="font-size:48px;margin-bottom:8px;">🎲</div>
                <div style="font-size:18px;color:#64748B;">Click SPIN below to draw a learner</div>
              `}
            </div>
            <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
              <button class="btn btn-amber btn-lg" onclick="app.spinRandomLearnerPicker('${this.escape(sec.id)}')">
                🎲 SPIN / PICK RANDOM LEARNER
              </button>
            </div>
          </div>
        `}
      `;
    },

    // =========================================================================
    // 10. WHEEL OF FORTUNE (CUSTOM ITEMS, NUMBERS, NAMES, SAVED LISTS, RESHUFFLE & REMOVE WHEN CHOSEN)
    // =========================================================================
    wofActiveListId: '',
    wofItems: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'],
    wofRemovedItems: [],
    wofWinnersHistory: [],
    wofCurrentWinner: null,
    wofRemoveChosen: true,
    wofAngle: 0,
    wofSpinning: false,
    wofListTitleInput: 'Numbers 1–20',

    ensureWheelOfFortuneData() {
      if (!this.data) return;
      if (!Array.isArray(this.data.wheelOfFortuneLists) || !this.data.wheelOfFortuneLists.length) {
        const firstSec = this.data.sections?.[0];
        const secNames = firstSec && (firstSec.learners || []).length
          ? firstSec.learners.map(l => `${l.lastName}, ${l.firstName}`)
          : ['Dela Cruz, Juan', 'Reyes, Maria', 'Santos, Marco', 'Bautista, Clara'];
        this.data.wheelOfFortuneLists = [
          {
            id: 'wof-list-num30',
            title: 'Numbers 1 to 30',
            items: Array.from({ length: 30 }, (_, i) => String(i + 1))
          },
          {
            id: 'wof-list-sec',
            title: firstSec ? `${firstSec.name} Learners` : 'Sample Class Roster',
            items: secNames
          },
          {
            id: 'wof-list-prompts',
            title: 'Recitation & Activity Prompts',
            items: [
              'Summarize Today’s Lesson',
              'Give a Real-Life Example',
              'Solve on the Board',
              'Ask a Classmate a Question',
              'Bonus +2 Points!',
              'Define the Key Term',
              'Compare and Contrast',
              'Free Pass / Pick a Friend'
            ]
          }
        ];
      }
      if (!this.wofActiveListId && this.data.wheelOfFortuneLists.length) {
        const first = this.data.wheelOfFortuneLists[0];
        this.wofActiveListId = first.id;
        this.wofListTitleInput = first.title;
        this.wofItems = [...first.items];
      }
    },

    drawWheelOfFortuneCanvas() {
      this.ensureWheelOfFortuneData();
      const activeItems = (this.wofItems || []).filter(Boolean);
      this.drawWheelOnCanvasElement('wofMainCanvas', activeItems, this.wofAngle || 0);
    },

    loadSavedWofList(listId) {
      this.ensureWheelOfFortuneData();
      const found = (this.data.wheelOfFortuneLists || []).find(l => l.id === listId);
      if (!found) return;
      this.wofActiveListId = found.id;
      this.wofListTitleInput = found.title;
      this.wofItems = [...(found.items || [])];
      this.wofRemovedItems = [];
      this.wofCurrentWinner = null;
      this.toast(`🎡 Loaded list "${found.title}" (${this.wofItems.length} items)`);
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    saveCurrentWofList(asNew = false) {
      this.ensureWheelOfFortuneData();
      const titleEl = typeof document !== 'undefined' ? document.getElementById('wofListTitleField') : null;
      const title = (titleEl ? titleEl.value : this.wofListTitleInput || '').trim() || 'Custom Wheel List';
      this.wofListTitleInput = title;

      // Combine active items + any temporarily removed items so the full list is saved
      const fullItems = [...(this.wofItems || []), ...(this.wofRemovedItems || [])].map(s => String(s).trim()).filter(Boolean);
      if (!fullItems.length) {
        this.toast('⚠️ Add at least one item before saving the list.', 'error');
        return;
      }

      const existing = !asNew && this.wofActiveListId
        ? (this.data.wheelOfFortuneLists || []).find(l => l.id === this.wofActiveListId)
        : null;

      if (existing) {
        existing.title = title;
        existing.items = fullItems;
        this.saveData(`💾 Updated saved list "${title}" (${fullItems.length} items)!`);
      } else {
        const newList = {
          id: 'wof-list-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5),
          title,
          items: fullItems
        };
        this.data.wheelOfFortuneLists.push(newList);
        this.wofActiveListId = newList.id;
        this.saveData(`💾 Saved new Wheel of Fortune list "${title}" (${fullItems.length} items)!`);
      }
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    deleteSavedWofList(listId) {
      this.ensureWheelOfFortuneData();
      const target = (this.data.wheelOfFortuneLists || []).find(l => l.id === listId);
      if (!target) return;
      this.data.wheelOfFortuneLists = this.data.wheelOfFortuneLists.filter(l => l.id !== listId);
      if (this.recordDeletionTombstone) this.recordDeletionTombstone('wheelOfFortuneLists', listId);
      if (this.wofActiveListId === listId) {
        const next = this.data.wheelOfFortuneLists[0];
        this.wofActiveListId = next ? next.id : '';
        this.wofListTitleInput = next ? next.title : 'Custom Wheel';
        this.wofItems = next ? [...next.items] : ['1', '2', '3', '4', '5'];
        this.wofRemovedItems = [];
      }
      this.saveData(`🗑️ Deleted saved list "${target.title}".`);
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    updateWofItemsFromTextarea(rawText) {
      const lines = String(rawText || '')
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean);
      this.wofItems = lines;
      this.drawWheelOfFortuneCanvas();
    },

    addSingleWofItem(e) {
      if (e && e.preventDefault) e.preventDefault();
      const inp = typeof document !== 'undefined' ? document.getElementById('wofQuickAddInput') : null;
      const val = (inp ? inp.value : '').trim();
      if (!val) return;
      // Support comma-separated or single entry
      const parts = val.includes(',') ? val.split(',').map(s => s.trim()).filter(Boolean) : [val];
      this.wofItems = [...(this.wofItems || []), ...parts];
      if (inp) inp.value = '';
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    generateWofNumberPreset(maxNum) {
      const n = Math.max(2, Math.min(200, Number(maxNum) || 30));
      this.wofItems = Array.from({ length: n }, (_, i) => String(i + 1));
      this.wofRemovedItems = [];
      this.wofCurrentWinner = null;
      this.wofListTitleInput = `Numbers 1 to ${n}`;
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    loadSectionIntoWof(secId) {
      const sec = (this.data.sections || []).find(s => s.id === secId);
      if (!sec) return;
      this.wofItems = (sec.learners || []).map(l => `${l.lastName}, ${l.firstName}`);
      this.wofRemovedItems = [];
      this.wofCurrentWinner = null;
      this.wofListTitleInput = `${sec.name} Learners`;
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    reshuffleWofItems() {
      this.wofItems = [...(this.wofItems || [])].sort(() => Math.random() - 0.5);
      this.toast('🔀 Reshuffled Wheel of Fortune items!');
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    restoreRemovedWofItems() {
      if (!this.wofRemovedItems || !this.wofRemovedItems.length) return;
      this.wofItems = [...(this.wofItems || []), ...this.wofRemovedItems];
      this.wofRemovedItems = [];
      this.wofCurrentWinner = null;
      this.toast('🔄 Restored all removed items back to the wheel!');
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    removeCurrentWofWinnerManual() {
      if (!this.wofCurrentWinner) return;
      const idx = (this.wofItems || []).indexOf(this.wofCurrentWinner);
      if (idx !== -1) {
        const [removed] = this.wofItems.splice(idx, 1);
        if (!Array.isArray(this.wofRemovedItems)) this.wofRemovedItems = [];
        this.wofRemovedItems.push(removed);
      }
      this.wofCurrentWinner = null;
      this.render();
      setTimeout(() => this.drawWheelOfFortuneCanvas(), 20);
    },

    spinWheelOfFortune() {
      if (this.wofSpinning) return;
      const items = (this.wofItems || []).filter(Boolean);
      if (!items.length) {
        if (this.wofRemovedItems && this.wofRemovedItems.length) {
          this.restoreRemovedWofItems();
          return;
        }
        this.toast('⚠️ Add at least 2 items to spin the wheel.', 'error');
        return;
      }

      const count = items.length;
      const arc = (Math.PI * 2) / count;
      this.wofSpinning = true;
      const startAngle = this.wofAngle || 0;
      const extraSpins = (6 + Math.random() * 3) * Math.PI * 2;
      const duration = 4200;
      const startTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
      let lastSlice = -1;

      const step = now => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        const eased = 1 - Math.pow(1 - progress, 3.7);
        this.wofAngle = startAngle + extraSpins * eased;
        this.drawWheelOnCanvasElement('wofMainCanvas', items, this.wofAngle);

        const norm = ((Math.PI * 2) - (this.wofAngle % (Math.PI * 2))) % (Math.PI * 2);
        const curSlice = Math.floor(norm / arc) % count;
        if (curSlice !== lastSlice && progress < 0.97) {
          lastSlice = curSlice;
          if (this.playPickerTone) this.playPickerTone(440 + (curSlice % 7) * 40, 32);
        }

        if (progress < 1) {
          if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(step);
        } else {
          this.wofSpinning = false;
          const finalNorm = ((Math.PI * 2) - (this.wofAngle % (Math.PI * 2))) % (Math.PI * 2);
          const winIdx = Math.floor(finalNorm / arc) % count;
          const chosen = items[winIdx];
          this.wofCurrentWinner = chosen;
          if (!Array.isArray(this.wofWinnersHistory)) this.wofWinnersHistory = [];
          this.wofWinnersHistory.unshift(chosen);

          if (this.wofRemoveChosen) {
            const removeAt = this.wofItems.indexOf(chosen);
            if (removeAt !== -1) {
              const [rem] = this.wofItems.splice(removeAt, 1);
              if (!Array.isArray(this.wofRemovedItems)) this.wofRemovedItems = [];
              this.wofRemovedItems.push(rem);
            }
          }

          if (this.playPickerTone) {
            this.playPickerTone(587.33, 95);
            setTimeout(() => this.playPickerTone(880, 200), 105);
          }
          const leftAfter = (this.wofItems || []).filter(Boolean).length;
          this.render();
          setTimeout(() => {
            this.drawWheelOfFortuneCanvas();
            if (chosen) {
              this.showWheelWinnerPopup({
                source: 'wof',
                kicker: `🎉 WHEEL OF FORTUNE • ${this.wofListTitleInput || 'Chosen Item'}`,
                value: chosen,
                badgeNote: this.wofRemoveChosen
                  ? `Removed from wheel (${leftAfter} item${leftAfter === 1 ? '' : 's'} remaining)`
                  : `${leftAfter} items active on wheel`,
                canRemoveManual: !this.wofRemoveChosen,
                accentColor: '#4F46E5'
              });
            }
          }, 30);
        }
      };

      if (typeof requestAnimationFrame !== 'undefined') {
        requestAnimationFrame(step);
      } else {
        this.wofSpinning = false;
        const chosen = items[0];
        this.wofCurrentWinner = chosen;
        if (this.wofRemoveChosen) {
          this.wofItems.shift();
          this.wofRemovedItems.push(chosen);
        }
      }
    },

    renderWheelOfFortuneView() {
      this.ensureWheelOfFortuneData();
      const savedLists = this.data.wheelOfFortuneLists || [];
      const allSecs = this.data.sections || [];
      const activeItems = (this.wofItems || []).filter(Boolean);
      const removedCount = (this.wofRemovedItems || []).length;

      return `
        <div class="clean-workspace">
          <!-- TOP HEADER & SAVED LISTS BAR -->
          <div class="toolkit-control-card no-print">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
              <div>
                <h2 style="margin:0;font-size:20px;">🎡 Wheel of Fortune • Custom Spinner &amp; Saved Lists</h2>
              </div>

              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span style="font-size:12px;font-weight:700;color:var(--text-muted);">📂 Saved Lists:</span>
                <select
                  class="form-input"
                  style="width:auto;min-width:210px;padding:6px 12px;font-weight:700;"
                  onchange="app.loadSavedWofList(this.value)"
                >
                  ${savedLists.map(l => `<option value="${this.escape(l.id)}" ${l.id === this.wofActiveListId ? 'selected' : ''}>${this.escape(l.title)} (${(l.items || []).length} items)</option>`).join('')}
                </select>
                ${this.wofActiveListId && savedLists.length > 1 ? `
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.deleteSavedWofList('${this.escape(this.wofActiveListId)}')" title="Delete selected saved list">
                    🗑️ Delete List
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- SAVED LIST CHIPS FOR 1-CLICK SWITCHING -->
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
              ${savedLists.map(l => `
                <button
                  type="button"
                  class="dash-subj-pill ${l.id === this.wofActiveListId ? 'active' : ''}"
                  onclick="app.loadSavedWofList('${this.escape(l.id)}')"
                >
                  🎡 ${this.escape(l.title)} (${(l.items || []).length})
                </button>
              `).join('')}
            </div>
          </div>

          ${this.wofCurrentWinner ? `
            <div class="wheel-winner-banner">
              <div>
                <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#D97706;letter-spacing:0.06em;">
                  🎉 Wheel of Fortune Result
                </div>
                <div style="font-size:26px;font-weight:900;color:var(--text-main);margin-top:2px;">
                  ${this.escape(this.wofCurrentWinner)}
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                ${!this.wofRemoveChosen ? `
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.removeCurrentWofWinnerManual()">
                    ✖ Remove Item from Wheel
                  </button>
                ` : `<span style="font-size:12px;font-weight:700;color:#059669;">✓ Auto-removed from wheel</span>`}
                <button type="button" class="btn btn-primary btn-sm" onclick="app.spinWheelOfFortune()">
                  🎡 Spin Again
                </button>
              </div>
            </div>
          ` : ''}

          <div class="wheel-stage-grid">
            <!-- LEFT: SPINNING WHEEL CANVAS -->
            <div class="wheel-canvas-card">
              <canvas
                id="wofMainCanvas"
                width="420"
                height="420"
                class="wheel-spin-canvas"
                onclick="app.spinWheelOfFortune()"
                title="Click to spin the Wheel of Fortune!"
              ></canvas>

              <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:14px;">
                <button
                  type="button"
                  class="btn btn-primary btn-lg"
                  onclick="app.spinWheelOfFortune()"
                  ${this.wofSpinning ? 'disabled' : ''}
                >
                  🎡 ${this.wofSpinning ? 'Spinning...' : 'SPIN WHEEL!'}
                </button>
                <button type="button" class="btn btn-teal btn-lg" onclick="app.reshuffleWofItems()">
                  🔀 Reshuffle
                </button>
                ${removedCount > 0 ? `
                  <button type="button" class="btn btn-outline btn-lg" onclick="app.restoreRemovedWofItems()">
                    🔄 Restore Removed (${removedCount})
                  </button>
                ` : ''}
              </div>

              <div style="margin-top:12px;display:flex;justify-content:center;">
                <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;font-weight:700;cursor:pointer;">
                  <input
                    type="checkbox"
                    ${this.wofRemoveChosen ? 'checked' : ''}
                    onchange="app.wofRemoveChosen=this.checked;app.render();setTimeout(()=>app.drawWheelOfFortuneCanvas(),20);"
                  />
                  <span>Remove item when chosen already (${activeItems.length} active, ${removedCount} removed)</span>
                </label>
              </div>
            </div>

            <!-- RIGHT: ITEMS EDITOR, QUICK PRESETS & SAVE LIST CONTROLS -->
            <div style="display:flex;flex-direction:column;gap:14px;">
              <div class="clean-panel" style="padding:16px;">
                <div style="font-size:13.5px;font-weight:700;margin-bottom:8px;">💾 Save or Update List</div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <input
                    type="text"
                    id="wofListTitleField"
                    class="form-input"
                    style="flex:1;min-width:160px;"
                    value="${this.escape(this.wofListTitleInput)}"
                    placeholder="List name (e.g., Numbers 1-40, Quiz Topics)"
                    oninput="app.wofListTitleInput=this.value"
                  />
                  <button type="button" class="btn btn-emerald btn-sm" onclick="app.saveCurrentWofList(false)">
                    💾 Update List
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" onclick="app.saveCurrentWofList(true)">
                    ➕ Save as New List
                  </button>
                </div>

                <!-- QUICK PRESETS -->
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;">
                  <button type="button" class="clean-link-btn" onclick="app.generateWofNumberPreset(20)">1–20</button>
                  <button type="button" class="clean-link-btn" onclick="app.generateWofNumberPreset(30)">1–30</button>
                  <button type="button" class="clean-link-btn" onclick="app.generateWofNumberPreset(40)">1–40</button>
                  <button type="button" class="clean-link-btn" onclick="app.generateWofNumberPreset(50)">1–50</button>
                  ${allSecs.map(s => `
                    <button type="button" class="clean-link-btn" onclick="app.loadSectionIntoWof('${this.escape(s.id)}')">
                      Load ${this.escape(s.name)}
                    </button>
                  `).join('')}
                </div>
              </div>

              <div class="clean-panel" style="padding:16px;">
                <form onsubmit="app.addSingleWofItem(event)" style="display:flex;gap:8px;margin-bottom:10px;">
                  <input
                    type="text"
                    id="wofQuickAddInput"
                    class="form-input"
                    style="flex:1;"
                    placeholder="Type number, name, or item (comma-separated supported)..."
                  />
                  <button type="submit" class="btn btn-teal btn-sm">➕ Add</button>
                </form>

                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <label class="form-label" style="margin:0;">Active Wheel Items (${activeItems.length} — one per line)</label>
                  <button type="button" class="clean-link-btn" onclick="app.reshuffleWofItems()">🔀 Shuffle Lines</button>
                </div>
                <textarea
                  id="wofItemsTextarea"
                  class="form-textarea"
                  rows="9"
                  style="font-family:var(--font-mono);font-size:12.5px;"
                  oninput="app.updateWofItemsFromTextarea(this.value)"
                >${this.escape(activeItems.join('\n'))}</textarea>

                ${(this.wofWinnersHistory || []).length ? `
                  <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-soft);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <strong style="font-size:12px;">🏆 Picked History (${this.wofWinnersHistory.length})</strong>
                      <button type="button" class="clean-link-btn" onclick="app.wofWinnersHistory=[];app.render();setTimeout(()=>app.drawWheelOfFortuneCanvas(),20);">Clear</button>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      ${this.wofWinnersHistory.slice(0, 12).map((w, i) => `
                        <span style="font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:6px;background:rgba(13,148,136,0.12);color:#0F766E;">
                          #${this.wofWinnersHistory.length - i}: ${this.escape(w)}
                        </span>
                      `).join('')}
                    </div>
                  </div>
                ` : ''}
              </div>
            </div>
          </div>
        </div>
      `;
    },

    // =========================================================================
    // 11. GOOGLE SHEET DATABASE SYNC, TEACHER ACCESS CODE & OFFLINE AUTO-SYNC
    // =========================================================================
    sheetSyncModalTab: 'teacher', // 'teacher' | 'admin'
    _gsSyncInFlight: false,
    _gsSyncTimer: null,
    _gsAdminCodesList: null,
    _gsAdminPinDraft: '',
    _gsSyncStatusText: '',

    async initGoogleSheetSync() {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig) return;

      // Support optional ?sheetApi=...&teacherCode=... deep links (e.g. from Google Sites)
      try {
        const params = new URLSearchParams(window.location.search);
        const paramApi = params.get('sheetApi');
        const paramCode = params.get('teacherCode');
        let urlChanged = false;
        if (paramApi && /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/i.test(paramApi)) {
          Sync.saveSheetSyncConfig({ apiUrl: paramApi });
          params.delete('sheetApi');
          urlChanged = true;
        }
        if (paramCode) {
          Sync.saveSheetSyncConfig({ code: paramCode });
          params.delete('teacherCode');
          urlChanged = true;
        }
        if (urlChanged && typeof history !== 'undefined' && history.replaceState) {
          const next = window.location.pathname + (params.toString() ? '?' + params.toString() : '');
          history.replaceState({}, document.title, next);
        }
      } catch (_) {}

      this.updateGoogleSheetSyncBadges();

      // Bind automatic offline -> online reconnection sync + tab-return sync
      if (typeof window !== 'undefined' && !this._gsListenersBound) {
        this._gsListenersBound = true;
        window.addEventListener('online', () => {
          const cfg = Sync.getSheetSyncConfig();
          if (cfg.apiUrl && cfg.code) {
            this.toast('🌐 Back online! Auto-syncing your work with Google Sheet...');
            this.syncWithGoogleSheet('online-reconnect');
          } else {
            this.updateGoogleSheetSyncBadges();
          }
        });
        window.addEventListener('offline', () => {
          this.updateGoogleSheetSyncBadges();
        });
        if (typeof document !== 'undefined' && document.addEventListener) {
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && navigator.onLine !== false) {
              const cfg = Sync.getSheetSyncConfig();
              if (cfg.apiUrl && cfg.code) {
                this.syncWithGoogleSheet('tab-focus');
              }
            }
          });
        }
      }

      const cfg = Sync.getSheetSyncConfig();
      const requiresCodeGate = !!(cfg.isNativeGas || (typeof window !== 'undefined' && window.__JAL_OFFLINE_STANDALONE__) || (Sync.getDefaultGoogleSheetApiUrl && Sync.getDefaultGoogleSheetApiUrl()));
      const hasValidLocalSession = !!(cfg.code && cfg.sessionToken);

      if (cfg.apiUrl && hasValidLocalSession && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
        this.hideTeacherAccessGate();
        // Silent 2-way startup sync (merges any offline edits + pulls newer edits from other devices)
        this.syncWithGoogleSheet('startup');
      } else if (hasValidLocalSession && typeof navigator !== 'undefined' && navigator.onLine === false) {
        // Already authenticated earlier on this device -> allow 100% offline access!
        this.hideTeacherAccessGate();
      } else if (requiresCodeGate) {
        // Legacy v2 saved code without sessionToken -> ask for a one-time fresh sign-in with Passcode
        if (cfg.code && !cfg.sessionToken) {
          this._gsSyncStatusText = '🔒 Security upgrade: please sign in once with your Username & Passcode.';
        }
        // Silent warm-up ping (like Project GIYA) so Google Apps Script wakes up while teacher types!
        if (cfg.apiUrl && Sync.gsPing && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          Sync.gsPing(cfg.apiUrl).catch(() => {});
        }
        this.showTeacherAccessGate('teacher');
      }
    },

    _gateTab: 'teacher',
    _gateShowPrivacy: false,
    _gateShowPass: false,
    _gsAuthBusyText: '',
    _gsAdminToken: '',
    _gsAdminUsernameDraft: 'admin',

    showTeacherAccessGate(tab = 'teacher') {
      if (typeof document === 'undefined') return;
      this._gateTab = tab || 'teacher';
      this._gateShowPrivacy = false;
      let gate = document.getElementById('jalTeacherAccessGate');
      if (!gate) {
        gate = document.createElement('div');
        gate.id = 'jalTeacherAccessGate';
        gate.style.cssText = 'position:fixed;inset:0;z-index:99999;background:linear-gradient(145deg,#0F172A 0%,#134E4A 52%,#0F172A 100%);display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;';
        document.body.appendChild(gate);
      }
      gate.style.display = 'flex';
      this.renderTeacherAccessGate();
    },

    hideTeacherAccessGate() {
      if (typeof document === 'undefined') return;
      const gate = document.getElementById('jalTeacherAccessGate');
      if (gate) gate.style.display = 'none';
    },

    renderTeacherAccessGate() {
      const gate = typeof document !== 'undefined' ? document.getElementById('jalTeacherAccessGate') : null;
      const Sync = window.JalSyncEngine;
      if (!gate || !Sync) return;
      const cfg = Sync.getSheetSyncConfig();
      const tab = this._gateTab || 'teacher';
      const isAdminTab = tab === 'admin';
      const isAdminAuthed = !!this._gsAdminToken;
      const hasAutoUrl = !!(cfg.isNativeGas || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL));
      const busy = !!this._gsAuthBusyText;
      const cardMaxWidth = (isAdminTab && isAdminAuthed) ? '640px' : '440px';
      const accentColor = isAdminTab ? '#DC2626' : '#0D9488';

      gate.innerHTML = `
        <style>
          @keyframes jalSpin { to { transform: rotate(360deg); } }
        </style>
        <div style="position:relative;width:100%;max-width:${cardMaxWidth};background:#FFFFFF;color:#0F172A;border-radius:20px;box-shadow:0 24px 64px rgba(0,0,0,0.45);overflow:hidden;border:1px solid rgba(255,255,255,0.22);margin:auto;">
          <div style="height:6px;background:${accentColor};"></div>

          <div style="padding:22px 24px 20px;">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px;">
              <div>
                <div style="font-size:11px;font-weight:800;letter-spacing:0.07em;text-transform:uppercase;color:${accentColor};">
                  ${isAdminTab ? '🛡️ School Administrator Console' : 'DepEd K-12 Teacher Companion'}
                </div>
                <div style="font-size:23px;font-weight:900;color:#0F172A;line-height:1.15;margin-top:3px;">
                  🎓 JalNHS Teachers' Space
                </div>
                <div style="font-size:12.5px;font-weight:600;color:#64748B;margin-top:3px;">
                  Jaliobong National High School &bull; Cloud Sync &amp; Offline Ready
                </div>
              </div>
              ${isAdminTab && isAdminAuthed ? `
                <button type="button" onclick="app.gsAdminSignOut()" style="padding:7px 11px;border-radius:9px;border:1px solid #FECACA;background:#FEF2F2;color:#B91C1C;font-size:12px;font-weight:800;cursor:pointer;white-space:nowrap;">
                  🚪 Sign Out
                </button>
              ` : ''}
            </div>

            <div style="border-top:2px solid #E2E8F0;border-bottom:1px solid #E2E8F0;height:4px;margin-bottom:16px;"></div>

            ${this._gsSyncStatusText ? `
              <div style="padding:10px 12px;border-radius:11px;margin-bottom:14px;font-size:12.5px;font-weight:700;background:${this._gsSyncStatusText.startsWith('❌') ? '#FEF2F2' : '#F0FDFA'};border:1px solid ${this._gsSyncStatusText.startsWith('❌') ? '#FECACA' : '#99F6E4'};color:${this._gsSyncStatusText.startsWith('❌') ? '#991B1B' : '#0F172A'};" role="alert">
                ${this.escape(this._gsSyncStatusText)}
              </div>
            ` : ''}

            ${this._gateShowPrivacy ? `
              <div style="background:#F8FAFC;border:1.5px solid #CBD5E1;border-radius:14px;padding:16px;font-size:12.5px;line-height:1.6;color:#334155;">
                <div style="font-size:15px;font-weight:900;color:#0F172A;margin-bottom:8px;">🔒 Data Privacy Notice (RA 10173)</div>
                <p style="margin:0 0 8px;"><strong>Where your data is stored:</strong> All teacher rosters, SF1/Class Record imports, attendance records, grades, and Yes-Assess scanned answer sheets are stored strictly inside your school’s private Google Sheet &amp; Google Drive archive, plus encrypted/local browser storage on your own device for offline use.</p>
                <p style="margin:0 0 8px;"><strong>Account isolation:</strong> Every teacher signs in with an Admin-issued Username &amp; Passcode backed by a revocable server Session Token. Teachers can only access their own sections and archived files.</p>
                <p style="margin:0 0 12px;"><strong>Admin control:</strong> Your school Administrator can issue accounts, reset passcodes, disable access, or revoke active sessions across devices at any time.</p>
                <button type="button" onclick="app._gateShowPrivacy=false;app.renderTeacherAccessGate();" style="width:100%;padding:10px;border-radius:10px;border:none;background:#0F172A;color:#FFFFFF;font-weight:800;font-size:13px;cursor:pointer;">
                  ← Back to Sign-In
                </button>
              </div>
            ` : (!isAdminTab ? `
              <div>
                <div style="font-size:18px;font-weight:900;color:#0F172A;margin-bottom:4px;">Teacher Sign-In</div>
                <div style="font-size:12.5px;color:#64748B;margin-bottom:14px;">Enter the username and passcode issued by your school Administrator.</div>

                <form onsubmit="app.signInWithTeacherCode(event)" style="display:flex;flex-direction:column;gap:12px;">
                  ${!hasAutoUrl ? `
                    <div>
                      <label style="display:block;font-size:11px;font-weight:800;color:#475569;margin-bottom:4px;letter-spacing:0.04em;">SCHOOL GOOGLE SHEET API URL</label>
                      <input type="url" id="gsApiUrlInput" value="${this.escape(cfg.apiUrl)}" placeholder="https://script.google.com/macros/s/.../exec" required style="width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #CBD5E1;font-size:13px;box-sizing:border-box;" />
                    </div>
                  ` : `<input type="hidden" id="gsApiUrlInput" value="${this.escape(cfg.apiUrl)}" />`}

                  <div>
                    <label style="display:block;font-size:11px;font-weight:800;color:#475569;margin-bottom:4px;letter-spacing:0.04em;">USERNAME / TEACHER CODE</label>
                    <input
                      type="text"
                      id="gsTeacherCodeInput"
                      placeholder="e.g. JAL-ADMIN-001 or MARIA.SANTOS"
                      value="${this.escape(cfg.code)}"
                      autocomplete="username"
                      autocapitalize="characters"
                      spellcheck="false"
                      required
                      style="width:100%;padding:11px 13px;border-radius:11px;border:1.8px solid #CBD5E1;font-family:monospace;font-size:15px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#0F172A;box-sizing:border-box;"
                    />
                  </div>

                  <div>
                    <label style="display:block;font-size:11px;font-weight:800;color:#475569;margin-bottom:4px;letter-spacing:0.04em;">PASSCODE</label>
                    <div style="position:relative;">
                      <input
                        type="${this._gateShowPass ? 'text' : 'password'}"
                        id="gsTeacherPasscodeInput"
                        placeholder="Enter your passcode"
                        autocomplete="current-password"
                        required
                        style="width:100%;padding:11px 44px 11px 13px;border-radius:11px;border:1.8px solid #CBD5E1;font-size:15px;font-weight:700;color:#0F172A;box-sizing:border-box;"
                      />
                      <button type="button" onclick="app._gateShowPass=!app._gateShowPass;app.renderTeacherAccessGate();" title="Show/Hide Passcode" style="position:absolute;right:8px;top:50%;transform:translateY(-50%);border:none;background:transparent;font-size:16px;cursor:pointer;padding:4px 6px;">
                        ${this._gateShowPass ? '🙈' : '👁️'}
                      </button>
                    </div>
                  </div>

                  <button type="submit" style="width:100%;padding:12px 16px;border-radius:11px;border:none;background:#0D9488;color:#FFFFFF;font-size:15px;font-weight:900;cursor:pointer;box-shadow:0 6px 16px rgba(13,148,136,0.28);margin-top:2px;">
                    🔓 Sign In &amp; Sync My Workspace
                  </button>
                </form>

                <div style="margin-top:16px;padding-top:12px;border-top:1px solid #E2E8F0;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                  <button type="button" onclick="app._gateTab='admin';app._gsSyncStatusText='';app.renderTeacherAccessGate();" style="border:none;background:transparent;color:#0F766E;font-size:13px;font-weight:800;cursor:pointer;padding:2px 0;">
                    🛡️ Administrator sign-in
                  </button>
                  <button type="button" onclick="app._gateShowPrivacy=true;app.renderTeacherAccessGate();" style="border:none;background:transparent;color:#64748B;font-size:12.5px;font-weight:700;cursor:pointer;padding:2px 0;">
                    🔒 Data Privacy Notice
                  </button>
                </div>
              </div>
            ` : (!isAdminAuthed ? `
              <div>
                <div style="font-size:18px;font-weight:900;color:#991B1B;margin-bottom:4px;">🛡️ Administrator Sign-In</div>
                <div style="font-size:12.5px;color:#64748B;margin-bottom:14px;">For the School ICT / System Administrator only.</div>

                <form onsubmit="app.gsAdminSignIn(event)" style="display:flex;flex-direction:column;gap:12px;">
                  <div>
                    <label style="display:block;font-size:11px;font-weight:800;color:#475569;margin-bottom:4px;letter-spacing:0.04em;">ADMIN USERNAME</label>
                    <input type="text" id="gsAdminUsernameInput" value="${this.escape(this._gsAdminUsernameDraft || 'admin')}" placeholder="admin" autocomplete="username" required style="width:100%;padding:11px 13px;border-radius:11px;border:1.8px solid #CBD5E1;font-size:14.5px;font-weight:700;color:#0F172A;box-sizing:border-box;" />
                  </div>
                  <div>
                    <label style="display:block;font-size:11px;font-weight:800;color:#475569;margin-bottom:4px;letter-spacing:0.04em;">ADMIN PASSCODE</label>
                    <input type="password" id="gsAdminPinInput" placeholder="Enter Admin passcode" autocomplete="current-password" required style="width:100%;padding:11px 13px;border-radius:11px;border:1.8px solid #CBD5E1;font-size:14.5px;font-weight:700;color:#0F172A;box-sizing:border-box;" />
                  </div>
                  <button type="submit" style="width:100%;padding:12px 16px;border-radius:11px;border:none;background:#DC2626;color:#FFFFFF;font-size:15px;font-weight:900;cursor:pointer;box-shadow:0 6px 16px rgba(220,38,38,0.25);">
                    🔓 Sign In as Administrator
                  </button>
                </form>

                <div style="margin-top:16px;padding-top:12px;border-top:1px solid #E2E8F0;">
                  <button type="button" onclick="app._gateTab='teacher';app._gsSyncStatusText='';app.renderTeacherAccessGate();" style="border:none;background:transparent;color:#0F766E;font-size:13px;font-weight:800;cursor:pointer;padding:2px 0;">
                    ← Back to teacher sign-in
                  </button>
                </div>
              </div>
            ` : `
              <div style="display:flex;flex-direction:column;gap:12px;">
                <form onsubmit="app.gsAdminCreateTeacherCode(event)" style="padding:13px;border-radius:13px;border:1.5px solid #99F6E4;background:#F0FDFA;display:flex;flex-direction:column;gap:8px;">
                  <div style="font-size:13px;font-weight:900;color:#0F766E;">➕ Issue / Update Teacher Account</div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;">
                    <input type="text" id="gsAdminNewCodeInput" placeholder="Username / Code (e.g. MARIA.S)" required style="padding:8px 10px;border-radius:8px;border:1px solid #CBD5E1;font-family:monospace;font-weight:800;text-transform:uppercase;box-sizing:border-box;" />
                    <input type="text" id="gsAdminNewPassInput" placeholder="Passcode (blank = auto)" style="padding:8px 10px;border-radius:8px;border:1px solid #CBD5E1;font-family:monospace;font-weight:800;box-sizing:border-box;" />
                    <input type="text" id="gsAdminNewNameInput" placeholder="Teacher Full Name" required style="padding:8px 10px;border-radius:8px;border:1px solid #CBD5E1;box-sizing:border-box;" />
                    <input type="text" id="gsAdminNewSchoolInput" placeholder="School Name" value="Jaliobong National High School" style="padding:8px 10px;border-radius:8px;border:1px solid #CBD5E1;box-sizing:border-box;" />
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" onclick="app.generateRandomTeacherCode()" style="padding:8px 12px;border-radius:8px;border:1px solid #CBD5E1;background:#FFFFFF;font-weight:700;font-size:12px;cursor:pointer;">🎲 Generate Code &amp; Passcode</button>
                    <button type="submit" style="flex:1;padding:8px 12px;border-radius:8px;border:none;background:#0D9488;color:#FFFFFF;font-weight:800;font-size:12.5px;cursor:pointer;">💾 Save Teacher Account</button>
                  </div>
                </form>

                <div style="display:flex;align-items:center;justify-content:space-between;">
                  <strong style="font-size:13px;color:#0F172A;">Registered Teachers (${Array.isArray(this._gsAdminCodesList) ? this._gsAdminCodesList.length : 0})</strong>
                  <button type="button" onclick="app.gsAdminLoadCodes()" style="padding:5px 10px;border-radius:8px;border:1px solid #CBD5E1;background:#FFFFFF;font-size:12px;font-weight:700;cursor:pointer;">🔄 Refresh</button>
                </div>

                <div style="max-height:240px;overflow-y:auto;display:flex;flex-direction:column;gap:7px;">
                  ${(this._gsAdminCodesList || []).map(c => `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:11px;border:1px solid #E2E8F0;background:#F8FAFC;">
                      <div style="min-width:0;">
                        <div style="font-family:monospace;font-weight:900;font-size:13.5px;color:#0F172A;">
                          ${this.escape(c.code)}
                          <span style="font-family:monospace;font-size:11.5px;background:#E2E8F0;padding:2px 6px;border-radius:5px;margin-left:5px;">PIN: ${this.escape(c.passcode || '')}</span>
                        </div>
                        <div style="font-size:11.5px;color:#475569;margin-top:2px;">
                          ${this.escape(c.teacherName)} &bull; <strong>${c.status}</strong> &bull; ${c.activeSessionsCount || 0} device(s) signed in
                        </div>
                      </div>
                      <div style="display:flex;gap:5px;flex-wrap:wrap;">
                        <button type="button" onclick="app.copyTeacherCredentials('${this.escape(c.code)}','${this.escape(c.passcode || '')}','${this.escape(c.teacherName)}')" style="padding:5px 8px;border-radius:7px;border:1px solid #CBD5E1;background:#FFFFFF;font-size:11px;font-weight:700;cursor:pointer;">📋 Copy Login</button>
                        <button type="button" onclick="app.gsAdminRevokeTeacherSessions('${this.escape(c.code)}')" style="padding:5px 8px;border-radius:7px;border:1px solid #FDE68A;background:#FFFBEB;color:#92400E;font-size:11px;font-weight:700;cursor:pointer;">🔒 Revoke</button>
                        <button type="button" onclick="app.gsAdminToggleTeacherCode('${this.escape(c.code)}')" style="padding:5px 8px;border-radius:7px;border:1px solid #CBD5E1;background:#FFFFFF;font-size:11px;font-weight:700;cursor:pointer;">${c.status === 'ACTIVE' ? 'Disable' : 'Enable'}</button>
                      </div>
                    </div>
                  `).join('')}
                </div>

                <div style="padding-top:8px;border-top:1px solid #E2E8F0;">
                  <button type="button" onclick="app._gateTab='teacher';app._gsSyncStatusText='';app.renderTeacherAccessGate();" style="border:none;background:transparent;color:#0F766E;font-size:13px;font-weight:800;cursor:pointer;padding:2px 0;">
                    ← Switch to teacher sign-in
                  </button>
                </div>
              </div>
            `))}
          </div>

          ${busy ? `
            <div style="position:absolute;inset:0;background:rgba(255,255,255,0.93);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;z-index:20;">
              <div style="width:34px;height:34px;border:3.5px solid #CCFBF1;border-top-color:${accentColor};border-radius:50%;animation:jalSpin 0.75s linear infinite;"></div>
              <div style="font-size:14px;font-weight:800;color:#0F172A;">${this.escape(this._gsAuthBusyText)}</div>
            </div>
          ` : ''}
        </div>
      `;
    },

    async oneTapSyncNow() {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig) {
        if (this.openPhoneSyncModal) this.openPhoneSyncModal();
        return false;
      }
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) {
        this.openSheetSyncModal('teacher');
        return false;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        Sync.setSheetPendingSync(true);
        this.updateGoogleSheetSyncBadges();
        this.toast('✈️ You are offline — your work is saved locally. Go online and tap 🔄 Sync!');
        return false;
      }
      return await this.syncWithGoogleSheet('manual');
    },

    updateGoogleSheetSyncBadges(customState = null) {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig) return;
      const cfg = Sync.getSheetSyncConfig();
      const sideBadge = typeof document !== 'undefined' ? document.getElementById('badge-sheet-sync') : null;
      const topBtn = typeof document !== 'undefined' ? document.getElementById('topbarSyncPhoneBtn') : null;
      const quickBtns = typeof document !== 'undefined' ? Array.from(document.querySelectorAll('.jal-onetap-sync-btn')) : [];
      const savePill = typeof document !== 'undefined' ? document.getElementById('saveStatusPill') : null;
      const isOff = typeof navigator !== 'undefined' && navigator.onLine === false;

      const setQuickButtons = (label, stateClass, titleText, disabled = false) => {
        const targets = quickBtns.length ? quickBtns : (topBtn ? [topBtn] : []);
        targets.forEach(btn => {
          btn.textContent = label;
          btn.disabled = !!disabled;
          btn.title = titleText;
          btn.classList.remove('is-paired', 'is-syncing', 'is-pending', 'is-synced');
          if (stateClass) btn.classList.add(stateClass);
          btn.onclick = () => this.oneTapSyncNow();
        });
      };

      if (!cfg.apiUrl || !cfg.code) {
        if (sideBadge) {
          sideBadge.textContent = cfg.apiUrl ? 'Sign In' : 'Setup';
          sideBadge.style.background = '#0D9488';
        }
        setQuickButtons('🔄 Sync', '', 'Sign in once with your Teacher Code to enable 1-Tap Sync');
        return;
      }

      if (customState === 'syncing') {
        if (sideBadge) { sideBadge.textContent = 'Syncing...'; sideBadge.style.background = '#0284C7'; }
        if (savePill) savePill.textContent = '⏳ Syncing...';
        setQuickButtons('⏳ Syncing...', 'is-syncing', 'Syncing with Google Sheet...', true);
        return;
      }

      if (isOff || cfg.pendingSync) {
        if (sideBadge) {
          sideBadge.textContent = isOff ? 'Offline Q' : 'Pending';
          sideBadge.style.background = '#D97706';
        }
        if (savePill) savePill.textContent = isOff ? '✈️ Offline (Queued)' : '⏳ Tap Sync';
        setQuickButtons(
          isOff ? '✈️ Offline (Saved)' : '🔄 Sync Now •',
          'is-pending',
          isOff
            ? 'Saved offline — go online and tap to sync Phone & Desktop'
            : 'Tap once to sync your changes between Phone & Desktop (no code or QR needed!)'
        );
        return;
      }

      if (sideBadge) {
        sideBadge.textContent = cfg.code.length > 10 ? 'Synced' : cfg.code;
        sideBadge.style.background = '#059669';
      }
      if (savePill) savePill.textContent = '☁️ Sheet Synced';
      setQuickButtons(
        '🔄 Sync',
        'is-synced',
        `1-Tap Sync (${cfg.teacherName || cfg.code}) — tap anytime to sync Phone & Desktop immediately`
      );
    },

    queueGoogleSheetAutoSync() {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig) return;
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) return;

      Sync.setSheetPendingSync(true);
      this.updateGoogleSheetSyncBadges();

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return; // Safely queued locally; will auto-sync the moment device goes online!
      }

      if (this._gsSyncTimer) clearTimeout(this._gsSyncTimer);
      this._gsSyncTimer = setTimeout(() => {
        this._gsSyncTimer = null;
        this.syncWithGoogleSheet('auto-save');
      }, 2200);
    },

    async syncWithGoogleSheet(reason = 'manual') {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig) return false;
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) {
        if (reason === 'manual') this.openSheetSyncModal('teacher');
        return false;
      }
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        Sync.setSheetPendingSync(true);
        this.updateGoogleSheetSyncBadges();
        if (reason === 'manual') {
          this.toast('✈️ You are offline — your edits are saved locally and will auto-sync when online!');
        }
        return false;
      }
      if (this._gsSyncInFlight) return false;

      this._gsSyncInFlight = true;
      this.updateGoogleSheetSyncBadges('syncing');

      try {
        // Step 1: Pull remote snapshot so edits & deletions made on phone & desktop stay 100% consistent!
        const pulled = await Sync.gsPull(cfg.apiUrl, cfg.code);
        let workingData = this.data;
        let didMergeRemote = false;
        let adoptedRemoteDirectly = false;

        if (pulled && pulled.hasData && pulled.data && Array.isArray(pulled.data.sections)) {
          const remoteTime = Date.parse(pulled.updatedAt || pulled.data.lastUpdated || 0) || 0;
          const localTime = Date.parse((this.data && this.data.lastUpdated) || 0) || 0;

          if (!cfg.pendingSync && remoteTime > localTime + 500) {
            // No unsynced local edits & Google Sheet is strictly newer (e.g. other device deleted a section or marked attendance)
            // -> Fast-forward directly to the latest cloud snapshot so deletions reflect immediately!
            workingData = pulled.data;
            workingData.lastUpdated = pulled.updatedAt || pulled.data.lastUpdated || new Date().toISOString();
            didMergeRemote = true;
            adoptedRemoteDirectly = true;
          } else if (cfg.pendingSync || reason === 'manual' || reason === 'online-reconnect') {
            // Both devices may have edits -> Smart 2-way merge honoring all deletion tombstones (deletedIds)!
            workingData = Sync.mergeTeacherData(this.data, pulled.data);
            didMergeRemote = true;
          }
        }

        if (didMergeRemote) {
          this.data = workingData;
          this.ensureKeyStageAndSf1Data();
          this.ensureExamAndScannerData();
          this.ensureLessonLogData();
          if (this.ensureToolkitData) this.ensureToolkitData();
          // Clean up active pointers if a section, classroom, or exam was deleted on another device
          if (this.activeSectionId && !(this.data.sections || []).some(s => s.id === this.activeSectionId)) {
            this.activeSectionId = (this.data.sections && this.data.sections[0]) ? this.data.sections[0].id : null;
          }
          if (this.consolidatedSectionId && !(this.data.sections || []).some(s => s.id === this.consolidatedSectionId)) {
            this.consolidatedSectionId = (this.data.sections && this.data.sections[0]) ? this.data.sections[0].id : null;
          }
          if (this.activeClassroomId && !(this.data.classrooms || []).some(c => c.id === this.activeClassroomId)) {
            this.activeClassroomId = (this.data.classrooms && this.data.classrooms[0]) ? this.data.classrooms[0].id : null;
          }
          if (this.scannerExamId && !(this.data.exams || []).some(ex => ex.id === this.scannerExamId)) {
            this.scannerExamId = (this.data.exams && this.data.exams[0]) ? this.data.exams[0].id : null;
          }
          this.persistToBrowserStorage(this.data);
          if (this.rehydrateScanImagesFromIdb) this.rehydrateScanImagesFromIdb();
          this.renderSidebarBadges();
        }

        // Step 2: Push merged/latest state back to Google Sheet (skip redundant push when we just fast-forwarded to remote)
        const shouldPush = !adoptedRemoteDirectly && (cfg.pendingSync || reason === 'auto-save' || reason === 'manual' || reason === 'online-reconnect' || !pulled.hasData);
        let finalUpdatedAt = pulled.updatedAt || new Date().toISOString();
        if (shouldPush) {
          const pushed = await Sync.gsPush(cfg.apiUrl, cfg.code, this.data);
          finalUpdatedAt = (pushed && pushed.updatedAt) || new Date().toISOString();
          this.data.lastUpdated = finalUpdatedAt;
          this.persistToBrowserStorage(this.data);
        }

        Sync.setSheetPendingSync(false);
        Sync.saveSheetSyncConfig({
          teacherName: pulled.teacherName || cfg.teacherName,
          school: pulled.school || cfg.school,
          lastSyncedAt: finalUpdatedAt
        });
        this._gsSyncStatusText = `✅ Synced with Google Sheet at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
        this.updateGoogleSheetSyncBadges();

        if (didMergeRemote || reason === 'manual' || reason === 'online-reconnect') {
          this.render();
        }
        if (reason === 'manual' || reason === 'online-reconnect') {
          this.toast('✅ Synced! Your Phone & Desktop are now up to date.');
        }
        // Flush any queued SF1 / Class Record / Yes-Assess scan photos to Google Drive in the background
        if (typeof this.flushDriveUploadQueue === 'function') {
          this.flushDriveUploadQueue();
        }
        const modal = typeof document !== 'undefined' ? document.getElementById('modalSheetSync') : null;
        if (modal && modal.classList.contains('open')) {
          this.renderSheetSyncModal();
        }
        return true;
      } catch (err) {
        if (err && err.errorCode === 'SESSION_INVALID') {
          Sync.clearSheetTeacherCode();
          this._gsSyncStatusText = `🔒 ${err.message || 'Your session expired or was revoked. Please sign in again.'}`;
          this.updateGoogleSheetSyncBadges();
          this.showTeacherAccessGate('teacher');
          this.toast('🔒 Session expired or revoked — please sign in again.');
          return false;
        }
        Sync.setSheetPendingSync(true);
        this._gsSyncStatusText = `⚠️ ${err && err.message ? err.message : 'Sync paused (saved offline)'}`;
        this.updateGoogleSheetSyncBadges();
        if (reason === 'manual') {
          this.toast(this._gsSyncStatusText);
        }
        const modal = typeof document !== 'undefined' ? document.getElementById('modalSheetSync') : null;
        if (modal && modal.classList.contains('open')) {
          this.renderSheetSyncModal();
        }
        return false;
      } finally {
        this._gsSyncInFlight = false;
      }
    },

    async signInWithTeacherCode(e) {
      if (e && e.preventDefault) e.preventDefault();
      const Sync = window.JalSyncEngine;
      if (!Sync) return;

      const formScope = (e && e.target && e.target.querySelector) ? e.target : document;
      const urlEl = formScope.querySelector('#gsApiUrlInput') || document.getElementById('gsApiUrlInput');
      const codeEl = formScope.querySelector('#gsTeacherCodeInput') || document.getElementById('gsTeacherCodeInput');
      const passEl = formScope.querySelector('#gsTeacherPasscodeInput') || document.getElementById('gsTeacherPasscodeInput');
      const cfg = Sync.getSheetSyncConfig();
      const apiUrl = (urlEl ? urlEl.value.trim() : '') || cfg.apiUrl || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL) || (cfg.isNativeGas ? 'gas://native' : '');
      const code = Sync.normalizeTeacherAccessCode(codeEl ? codeEl.value : '');
      const passcode = passEl ? passEl.value.trim() : '';

      if (!apiUrl && !cfg.isNativeGas) {
        this.toast('⚠️ Please paste your Google Sheet Apps Script Web App URL first.');
        return;
      }
      if (!code || code.length < 3) {
        this.toast('⚠️ Please enter the Username / Teacher Code given by your Admin.');
        return;
      }
      if (!passcode) {
        this.toast('⚠️ Please enter your Passcode.');
        return;
      }

      this._gsAuthBusyText = 'Verifying credentials...';
      this._gsSyncStatusText = '';
      this.renderSheetSyncModal();
      this.renderTeacherAccessGate();

      try {
        const authRes = await Sync.gsAuth(apiUrl, code, passcode);
        const prevCode = cfg.code;
        Sync.saveSheetSyncConfig({
          apiUrl,
          code: authRes.code,
          sessionToken: authRes.sessionToken || '',
          teacherName: authRes.teacherName || '',
          school: authRes.school || ''
        });

        this._gsAuthBusyText = 'Loading your workspace...';
        this.renderTeacherAccessGate();

        // Pull teacher's data from Google Sheet using the new sessionToken
        const pulled = await Sync.gsPull(apiUrl, authRes.code, authRes.sessionToken);
        if (pulled && pulled.hasData && pulled.data && pulled.data.sections) {
          if (prevCode && prevCode === authRes.code) {
            this.data = Sync.mergeTeacherData(this.data, pulled.data);
          } else {
            this.data = pulled.data;
          }
          if (authRes.teacherName && this.data.teacherProfile) {
            this.data.teacherProfile.name = this.data.teacherProfile.name || authRes.teacherName;
          }
          this.ensureKeyStageAndSf1Data();
          this.ensureExamAndScannerData();
          this.ensureLessonLogData();
          if (this.ensureToolkitData) this.ensureToolkitData();
          this.persistToBrowserStorage(this.data);
          Sync.setSheetPendingSync(false);
        } else {
          // Brand-new teacher account -> initialize profile name & push workspace
          if (authRes.teacherName && this.data && this.data.teacherProfile) {
            this.data.teacherProfile.name = authRes.teacherName;
          }
          if (authRes.school && this.data && this.data.teacherProfile) {
            this.data.teacherProfile.schoolName = authRes.school;
          }
          await Sync.gsPush(apiUrl, authRes.code, this.data, authRes.sessionToken);
          Sync.setSheetPendingSync(false);
        }

        Sync.saveSheetSyncConfig({ lastSyncedAt: new Date().toISOString() });
        this._gsAuthBusyText = '';
        this._gsSyncStatusText = `✅ Signed in as ${authRes.teacherName || authRes.code} — 1-Tap Sync enabled!`;
        this.hideTeacherAccessGate();
        this.updateGoogleSheetSyncBadges();
        this.renderSidebarBadges();
        this.render();
        this.renderSheetSyncModal();
        this.toast(`🎉 Welcome, ${authRes.teacherName || authRes.code}! 1-Tap Sync is ready.`);
      } catch (err) {
        this._gsAuthBusyText = '';
        this._gsSyncStatusText = `❌ ${err && err.message ? err.message : 'Unable to sign in.'}`;
        this.renderSheetSyncModal();
        this.renderTeacherAccessGate();
      }
    },

    async signOutTeacherCode() {
      const Sync = window.JalSyncEngine;
      if (!Sync) return;
      if (!confirm('Sign out of this device? Your saved data stays safely in the Google Sheet (your other signed-in devices stay connected).')) return;
      const cfg = Sync.getSheetSyncConfig();
      if (cfg.apiUrl && cfg.code && cfg.sessionToken && Sync.gsLogout) {
        Sync.gsLogout(cfg.apiUrl, cfg.code, cfg.sessionToken).catch(() => {});
      }
      Sync.clearSheetTeacherCode();
      this._gsSyncStatusText = 'Signed out cleanly. Sign in with your Username & Passcode to reconnect.';
      this.updateGoogleSheetSyncBadges();
      this.closeModal('modalSheetSync');
      this.renderSheetSyncModal();
      const requiresCodeGate = !!(cfg.isNativeGas || (typeof window !== 'undefined' && window.__JAL_OFFLINE_STANDALONE__) || (Sync.getDefaultGoogleSheetApiUrl && Sync.getDefaultGoogleSheetApiUrl()));
      if (requiresCodeGate) this.showTeacherAccessGate('teacher');
      this.toast('🔓 Signed out of this device.');
    },

    async gsAdminSignIn(e) {
      if (e && e.preventDefault) e.preventDefault();
      const Sync = window.JalSyncEngine;
      if (!Sync) return;
      const formScope = (e && e.target && e.target.querySelector) ? e.target : document;
      const userEl = formScope.querySelector('#gsAdminUsernameInput') || document.getElementById('gsAdminUsernameInput');
      const pinEl = formScope.querySelector('#gsAdminPinInput') || document.getElementById('gsAdminPinInput');
      const cfg = Sync.getSheetSyncConfig();
      const apiUrl = cfg.apiUrl || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL) || (cfg.isNativeGas ? 'gas://native' : '');
      const adminUser = (userEl ? userEl.value.trim() : '') || this._gsAdminUsernameDraft || 'admin';
      const adminPass = (pinEl ? pinEl.value.trim() : '');
      if (!adminUser || !adminPass) {
        this.toast('⚠️ Enter both Admin username and Admin passcode.');
        return;
      }
      this._gsAdminUsernameDraft = adminUser;
      this._gsAuthBusyText = 'Verifying administrator...';
      this._gsSyncStatusText = '';
      this.renderTeacherAccessGate();
      this.renderSheetSyncModal();
      try {
        const res = await Sync.gsAdminLogin(apiUrl, adminUser, adminPass);
        this._gsAdminToken = res.adminToken || '';
        this._gsAdminPinDraft = '';
        this._gsAuthBusyText = 'Loading teacher accounts...';
        this.renderTeacherAccessGate();
        const listRes = await Sync.gsAdminListCodes(apiUrl, this._gsAdminToken);
        this._gsAdminCodesList = listRes.codes || [];
        this._gsAuthBusyText = '';
        this._gsSyncStatusText = `✅ Administrator signed in (${this._gsAdminCodesList.length} teacher account(s)).`;
      } catch (err) {
        this._gsAuthBusyText = '';
        this._gsAdminToken = '';
        this._gsSyncStatusText = `❌ ${err && err.message ? err.message : 'Admin authentication failed.'}`;
      }
      this.renderTeacherAccessGate();
      this.renderSheetSyncModal();
    },

    gsAdminSignOut() {
      const Sync = window.JalSyncEngine;
      const cfg = Sync && Sync.getSheetSyncConfig ? Sync.getSheetSyncConfig() : {};
      if (this._gsAdminToken && Sync && Sync.gsAdminLogout && cfg.apiUrl) {
        Sync.gsAdminLogout(cfg.apiUrl, this._gsAdminToken).catch(() => {});
      }
      this._gsAdminToken = '';
      this._gsAdminPinDraft = '';
      this._gsAdminCodesList = null;
      this._gsSyncStatusText = 'Administrator signed out.';
      this.renderTeacherAccessGate();
      this.renderSheetSyncModal();
    },

    async gsAdminLoadCodes() {
      const Sync = window.JalSyncEngine;
      if (!Sync) return;
      const cfg = Sync.getSheetSyncConfig();
      const apiUrl = cfg.apiUrl || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL) || (cfg.isNativeGas ? 'gas://native' : '');
      const authTok = this._gsAdminToken || this._gsAdminPinDraft;
      if (!authTok) {
        this.toast('⚠️ Sign in as Administrator first.');
        return;
      }
      this._gsAuthBusyText = 'Refreshing accounts...';
      this.renderTeacherAccessGate();
      try {
        const res = await Sync.gsAdminListCodes(apiUrl, authTok);
        this._gsAdminCodesList = res.codes || [];
        this._gsSyncStatusText = `✅ Loaded ${this._gsAdminCodesList.length} teacher account(s).`;
      } catch (err) {
        if (err && err.errorCode === 'ADMIN_INVALID') {
          this._gsAdminToken = '';
          this._gsAdminCodesList = null;
        }
        this._gsSyncStatusText = `❌ ${err && err.message ? err.message : 'Unable to load accounts.'}`;
      } finally {
        this._gsAuthBusyText = '';
      }
      this.renderSheetSyncModal();
      this.renderTeacherAccessGate();
    },

    // =========================================================================
    // 11B. GOOGLE DRIVE AUTO-ARCHIVE (SF1, CLASS RECORDS & YES-ASSESS SCANS)
    // =========================================================================
    _driveFlushInFlight: false,

    arrayBufferToBase64(buffer) {
      const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
      }
      return btoa(binary);
    },

    compressScanImageToJpegBase64(dataUrl) {
      return new Promise(resolve => {
        if (!dataUrl || typeof dataUrl !== 'string') {
          resolve('');
          return;
        }
        if (typeof Image === 'undefined' || typeof document === 'undefined') {
          resolve(dataUrl.replace(/^data:[^;]+;base64,/i, ''));
          return;
        }
        try {
          const img = new Image();
          img.onload = () => {
            try {
              const maxDim = 1100;
              let w = img.naturalWidth || img.width || 800;
              let h = img.naturalHeight || img.height || 1000;
              if (w > maxDim || h > maxDim) {
                const scale = maxDim / Math.max(w, h);
                w = Math.max(1, Math.round(w * scale));
                h = Math.max(1, Math.round(h * scale));
              }
              const canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              const ctx = canvas.getContext('2d');
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, w, h);
              ctx.drawImage(img, 0, 0, w, h);
              const jpegUrl = canvas.toDataURL('image/jpeg', 0.72);
              resolve(jpegUrl.replace(/^data:[^;]+;base64,/i, ''));
            } catch (_) {
              resolve(dataUrl.replace(/^data:[^;]+;base64,/i, ''));
            }
          };
          img.onerror = () => resolve(dataUrl.replace(/^data:[^;]+;base64,/i, ''));
          img.src = dataUrl;
        } catch (_) {
          resolve(dataUrl.replace(/^data:[^;]+;base64,/i, ''));
        }
      });
    },

    async archiveUploadedDocumentToDrive(category, fileName, arrayBuffer, mimeType = '', subfolder = '') {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig || !arrayBuffer) return;
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) return;
      if (arrayBuffer.byteLength > 10 * 1024 * 1024) {
        this.toast('ℹ️ File saved locally (skipped Drive archive: exceeds 10 MB).');
        return;
      }
      try {
        const base64Data = this.arrayBufferToBase64(arrayBuffer);
        const dateTag = new Date().toISOString().slice(0, 10);
        const safeOrig = String(fileName || 'document.xlsx').trim();
        const itemId = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const resolvedMime = mimeType || (/\.xls$/i.test(safeOrig)
          ? 'application/vnd.ms-excel'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        const queueItem = {
          id: itemId,
          category: category || 'SF1 & Class Records',
          subfolder: subfolder || '',
          fileName: `${dateTag}_${safeOrig}`,
          mimeType: resolvedMime,
          base64Data,
          queuedAt: new Date().toISOString()
        };
        if (typeof this.idbPut === 'function') {
          await this.idbPut('driveUploadQueue', itemId, queueItem);
        }
        if (typeof navigator === 'undefined' || navigator.onLine !== false) {
          this.flushDriveUploadQueue();
        }
      } catch (_) {}
    },

    async archiveScannedPaperToDrive(exam, scan) {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.getSheetSyncConfig || !exam || !scan || !scan.annotatedDataUrl) return;
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) return;
      try {
        const base64Data = await this.compressScanImageToJpegBase64(scan.annotatedDataUrl);
        if (!base64Data) return;
        const cleanLearner = String(scan.learnerName || 'Student').replace(/[^a-zA-Z0-9 _-]/g, '').trim().replace(/\s+/g, '_').slice(0, 50) || 'Student';
        const scoreTag = `${scan.score || 0}of${scan.hps || exam.itemCount || 0}`;
        const itemId = `scan_${exam.id}_${scan.id}`;
        const queueItem = {
          id: itemId,
          category: 'Yes-Assess Scanned Papers',
          subfolder: String(exam.title || 'Assessment').slice(0, 70),
          fileName: `${cleanLearner}_${scoreTag}.jpg`,
          mimeType: 'image/jpeg',
          base64Data,
          examId: exam.id,
          scanId: scan.id,
          queuedAt: new Date().toISOString()
        };
        if (typeof this.idbPut === 'function') {
          await this.idbPut('driveUploadQueue', itemId, queueItem);
        }
        if (typeof navigator === 'undefined' || navigator.onLine !== false) {
          this.flushDriveUploadQueue();
        }
      } catch (_) {}
    },

    async flushDriveUploadQueue() {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.gsUploadFile || !Sync.getSheetSyncConfig) return 0;
      if (this._driveFlushInFlight) return 0;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return 0;
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) return 0;
      if (typeof this.idbGetAllEntries !== 'function') return 0;

      this._driveFlushInFlight = true;
      let uploadedCount = 0;
      let linkedScanMeta = false;
      try {
        const entries = await this.idbGetAllEntries('driveUploadQueue');
        if (!entries || !entries.length) return 0;

        for (const entry of entries) {
          if (typeof navigator !== 'undefined' && navigator.onLine === false) break;
          const item = entry.value;
          if (!item || !item.base64Data) {
            await this.idbDelete('driveUploadQueue', entry.key);
            continue;
          }
          try {
            const res = await Sync.gsUploadFile(cfg.apiUrl, cfg.code, item);
            if (res && res.ok) {
              await this.idbDelete('driveUploadQueue', entry.key);
              uploadedCount++;
              // Attach Drive File ID + URL onto the scan record so Desktop & Phone can Review Paper!
              if (item.examId && item.scanId && this.data && Array.isArray(this.data.exams)) {
                const targetExam = this.data.exams.find(ex => ex.id === item.examId);
                const targetScan = targetExam && Array.isArray(targetExam.scans)
                  ? targetExam.scans.find(sc => sc.id === item.scanId)
                  : null;
                if (targetScan) {
                  targetScan.driveFileId = res.fileId;
                  targetScan.driveUrl = res.driveUrl;
                  linkedScanMeta = true;
                }
              }
            }
          } catch (uploadErr) {
            // Leave in IndexedDB queue to retry automatically next time online!
            console.warn('Drive archive deferred:', uploadErr && uploadErr.message ? uploadErr.message : uploadErr);
          }
        }

        if (linkedScanMeta) {
          this.persistToBrowserStorage(this.data);
          this.queueGoogleSheetAutoSync();
        }
        if (uploadedCount > 0) {
          this.toast(`📂 Archived ${uploadedCount} file${uploadedCount > 1 ? 's' : ''} to Google Drive!`);
        }
      } finally {
        this._driveFlushInFlight = false;
      }
      return uploadedCount;
    },

    async loadScanImageFromDrive(scan) {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.gsGetDriveFile || !scan || !scan.driveFileId) return '';
      const cfg = Sync.getSheetSyncConfig();
      if (!cfg.apiUrl || !cfg.code) return '';
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return '';
      try {
        const res = await Sync.gsGetDriveFile(cfg.apiUrl, cfg.code, scan.driveFileId);
        if (res && res.ok && res.base64Data) {
          const mime = res.mimeType || 'image/jpeg';
          const dataUrl = `data:${mime};base64,${res.base64Data}`;
          if (this.isSafeImageDataUrl && this.isSafeImageDataUrl(dataUrl)) {
            scan.annotatedDataUrl = dataUrl;
            if (scan.id && typeof this.idbPut === 'function') {
              await this.idbPut('scanImages', scan.id, dataUrl);
              scan._idbImage = true;
            }
            return dataUrl;
          }
        }
      } catch (_) {}
      return '';
    },

    async downloadOfflineAppFile() {
      const Sync = window.JalSyncEngine;
      const cfg = Sync && Sync.getSheetSyncConfig ? Sync.getSheetSyncConfig() : {};
      if (typeof window !== 'undefined' && window.__JAL_OFFLINE_STANDALONE__) {
        this.toast('✅ You are already running the Standalone Offline App! Just keep this HTML file saved on your Desktop or Phone.');
        return;
      }
      try {
        // 1. Inside Google Apps Script runtime -> build on server via Code.gs
        if (Sync && Sync.isGoogleAppsScriptRuntime && Sync.isGoogleAppsScriptRuntime() && Sync.gsGetOfflineAppHtml) {
          this.toast('⏳ Preparing your personal Offline App file (with Google Sheet Auto-Sync built in)...');
          const html = await Sync.gsGetOfflineAppHtml(cfg.code || '');
          if (!html || html.length < 5000) {
            throw new Error('Could not build offline app bundle.');
          }
          this._triggerHtmlFileDownload(
            html,
            cfg.code ? `JalNHS-Teachers-Space-${cfg.code}.html` : 'JalNHS-Teachers-Space-Offline.html'
          );
          this.toast('✅ Offline App downloaded! Open it anytime on Desktop or Phone — offline edits auto-sync to Google Sheet!');
          return;
        }

        // 2. On GitHub Pages / HTTPS / Localhost -> assemble clean 1-file Offline HTML right in the browser!
        if (typeof location !== 'undefined' && /^https?:$/i.test(location.protocol)) {
          this.toast('⏳ Packaging your standalone Offline App file (this takes 2 seconds)...');
          const fetchText = async path => {
            const res = await fetch(path, { cache: 'no-cache' });
            if (!res.ok) throw new Error(`Missing ${path}`);
            return await res.text();
          };
          const [rawIndex, rawCss, jsXlsx, jsZip, jsQr, jsSync, jsSample, jsExport, jsOmr, jsApp, jsToolkit] = await Promise.all([
            fetchText('./index.html'),
            fetchText('./styles.css'),
            fetchText('./xlsx.full.min.js').catch(() => ''),
            fetchText('./jszip.min.js').catch(() => ''),
            fetchText('./qr.js'),
            fetchText('./syncEngine.js'),
            fetchText('./sampleData.js'),
            fetchText('./depedExport.js'),
            fetchText('./omrScanner.js'),
            fetchText('./app.js'),
            fetchText('./teacherToolkit.js')
          ]);

          const bodyStart = rawIndex.indexOf('<body>');
          const scriptsStart = rawIndex.indexOf('<script src="./xlsx.full.min.js">');
          if (bodyStart === -1 || scriptsStart === -1) {
            throw new Error('Could not parse app shell for offline export.');
          }
          const bodyInner = rawIndex.slice(bodyStart + 6, scriptsStart);
          const safeJs = s => String(s || '').replace(/<\/script/gi, '<\\/script');
          const safeCss = String(rawCss || '').replace(/<\/style/gi, '<\\/style');
          const execUrl = (cfg && cfg.execUrl) || (Sync && Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : '');

          const standaloneHtml = [
            '<!DOCTYPE html>',
            '<html lang="en" data-theme="clean-layout">',
            '<head>',
            '  <meta charset="UTF-8" />',
            '  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />',
            "  <title>JalNHS Teachers' Space — Offline App</title>",
            '  <script>',
            '    window.__JAL_GAS_RUNTIME__ = false;',
            '    window.__JAL_OFFLINE_STANDALONE__ = true;',
            `    window.__JAL_GAS_EXEC_URL__ = ${JSON.stringify(execUrl || '')};`,
            '  <\/script>',
            `  <style>\n${safeCss}\n  </style>`,
            '</head>',
            '<body>',
            bodyInner,
            jsXlsx ? `<script>\n${safeJs(jsXlsx)}\n<\/script>` : '',
            jsZip ? `<script>\n${safeJs(jsZip)}\n<\/script>` : '',
            `<script>\n${safeJs(jsQr)}\n${safeJs(jsSync)}\n${safeJs(jsSample)}\n${safeJs(jsExport)}\n${safeJs(jsOmr)}\n<\/script>`,
            `<script>\n${safeJs(jsApp)}\n<\/script>`,
            `<script>\n${safeJs(jsToolkit)}\n<\/script>`,
            '</body>',
            '</html>'
          ].join('\n');

          this._triggerHtmlFileDownload(
            standaloneHtml,
            cfg.code ? `JalNHS-Teachers-Space-${cfg.code}.html` : 'JalNHS-Teachers-Space-Offline.html'
          );
          this.toast('✅ Offline App downloaded! Double-click it anytime on Desktop or Phone — 1-Tap Sync is built in!');
          return;
        }
        this.toast('ℹ️ Unable to build offline file from this location.');
      } catch (err) {
        this.toast('❌ ' + (err && err.message ? err.message : 'Unable to download offline app file.'));
      }
    },

    _triggerHtmlFileDownload(html, filename) {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'JalNHS-Teachers-Space-Offline.html';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);
    },

    generateRandomTeacherCode() {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let suffix = '';
      let pass = '';
      for (let i = 0; i < 4; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
      for (let i = 0; i < 6; i++) pass += chars[Math.floor(Math.random() * chars.length)];
      const code = `JAL-2026-${suffix}`;
      const gate = document.getElementById('jalTeacherAccessGate');
      const scope = (gate && gate.style.display !== 'none') ? gate : document;
      const inp = scope.querySelector('#gsAdminNewCodeInput') || document.getElementById('gsAdminNewCodeInput');
      const passInp = scope.querySelector('#gsAdminNewPassInput') || document.getElementById('gsAdminNewPassInput');
      if (inp) inp.value = code;
      if (passInp) passInp.value = pass;
      return code;
    },

    copyTeacherCredentials(code, passcode, name) {
      const msg = `JalNHS Teachers' Space Login (${name || code})\nUsername: ${code}\nPasscode: ${passcode}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(msg).then(() => {
          this.toast(`📋 Copied login for ${code} (Username + Passcode)!`);
        }).catch(() => {
          this.toast(`Username: ${code} | Passcode: ${passcode}`);
        });
      } else {
        this.toast(`Username: ${code} | Passcode: ${passcode}`);
      }
    },

    async gsAdminCreateTeacherCode(e) {
      if (e && e.preventDefault) e.preventDefault();
      const Sync = window.JalSyncEngine;
      if (!Sync) return;
      const cfg = Sync.getSheetSyncConfig();
      const apiUrl = cfg.apiUrl || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL) || (cfg.isNativeGas ? 'gas://native' : '');
      const formScope = (e && e.target && e.target.querySelector) ? e.target : document;
      const authTok = this._gsAdminToken || this._gsAdminPinDraft;
      const code = Sync.normalizeTeacherAccessCode((formScope.querySelector('#gsAdminNewCodeInput')?.value || '').trim());
      const passcode = (formScope.querySelector('#gsAdminNewPassInput')?.value || '').trim();
      const name = (formScope.querySelector('#gsAdminNewNameInput')?.value || '').trim();
      const school = (formScope.querySelector('#gsAdminNewSchoolInput')?.value || '').trim() || 'Jaliobong National High School';
      if ((!apiUrl && !cfg.isNativeGas) || !authTok || !code) {
        this.toast('⚠️ Sign in as Admin and enter a Username/Code (min 3 characters).');
        return;
      }
      this._gsAuthBusyText = 'Saving teacher account...';
      this.renderTeacherAccessGate();
      try {
        const res = await Sync.gsAdminUpsertCode(apiUrl, authTok, code, name || 'Teacher', school, 'ACTIVE', passcode);
        this.toast(`✅ Saved ${res.code} (Passcode: ${res.passcode})`);
        await this.gsAdminLoadCodes();
      } catch (err) {
        this._gsAuthBusyText = '';
        this.toast('❌ ' + (err && err.message ? err.message : 'Failed to save account.'));
        this.renderTeacherAccessGate();
      }
    },

    async gsAdminToggleTeacherCode(code) {
      const Sync = window.JalSyncEngine;
      if (!Sync) return;
      const cfg = Sync.getSheetSyncConfig();
      const apiUrl = cfg.apiUrl || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL) || (cfg.isNativeGas ? 'gas://native' : '');
      const authTok = this._gsAdminToken || this._gsAdminPinDraft;
      if (!apiUrl || !authTok) return;
      try {
        const res = await Sync.gsAdminToggleCode(apiUrl, authTok, code);
        this.toast(`🔄 Account ${code} is now ${res.status}`);
        await this.gsAdminLoadCodes();
      } catch (err) {
        this.toast('❌ ' + (err && err.message ? err.message : 'Failed to update account.'));
      }
    },

    async gsAdminRevokeTeacherSessions(code) {
      const Sync = window.JalSyncEngine;
      if (!Sync || !Sync.gsAdminRevokeSessions) return;
      if (!confirm(`Revoke all active phone & desktop sessions for ${code}? They will be asked to sign in again.`)) return;
      const cfg = Sync.getSheetSyncConfig();
      const apiUrl = cfg.apiUrl || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL) || (cfg.isNativeGas ? 'gas://native' : '');
      const authTok = this._gsAdminToken || this._gsAdminPinDraft;
      if (!apiUrl || !authTok) return;
      try {
        await Sync.gsAdminRevokeSessions(apiUrl, authTok, code);
        this.toast(`🔒 Revoked all active sessions for ${code}.`);
        await this.gsAdminLoadCodes();
      } catch (err) {
        this.toast('❌ ' + (err && err.message ? err.message : 'Failed to revoke sessions.'));
      }
    },

    openSheetSyncModal(tab = 'teacher') {
      if (this.mobileDrawerOpen) this.closeMobileDrawer();
      this.sheetSyncModalTab = tab || 'teacher';
      this.renderSheetSyncModal();
      this.openModal('modalSheetSync');
    },

    renderSheetSyncModal() {
      const body = typeof document !== 'undefined' ? document.getElementById('sheetSyncModalBody') : null;
      const Sync = window.JalSyncEngine;
      if (!body || !Sync || !Sync.getSheetSyncConfig) return;

      const cfg = Sync.getSheetSyncConfig();
      const isOff = typeof navigator !== 'undefined' && navigator.onLine === false;
      const tab = this.sheetSyncModalTab || 'teacher';
      const hasHardcodedUrl = !!(cfg.isNativeGas || (Sync.getDefaultGoogleSheetApiUrl ? Sync.getDefaultGoogleSheetApiUrl() : Sync.DEFAULT_GOOGLE_SHEET_API_URL));
      const canDownloadOffline = !!(cfg.isNativeGas && !(typeof window !== 'undefined' && window.__JAL_OFFLINE_STANDALONE__));

      body.innerHTML = `
        <div class="sync-mode-tabs" style="margin-bottom:14px;">
          <button type="button" class="sync-mode-tab ${tab === 'teacher' ? 'active' : ''}" onclick="app.sheetSyncModalTab='teacher';app.renderSheetSyncModal();">
            🔑 Teacher Access Code &amp; Sync
          </button>
          <button type="button" class="sync-mode-tab ${tab === 'admin' ? 'active' : ''}" onclick="app.sheetSyncModalTab='admin';app.renderSheetSyncModal();">
            🛡️ Admin: Manage Codes
          </button>
        </div>

        ${this._gsSyncStatusText ? `
          <div style="padding:10px 12px;border-radius:12px;margin-bottom:12px;font-size:12.5px;font-weight:700;background:rgba(13,148,136,0.1);border:1px solid rgba(13,148,136,0.3);color:var(--text-main);">
            ${this.escape(this._gsSyncStatusText)}
          </div>
        ` : ''}

        ${tab === 'teacher' ? `
          ${cfg.code ? `
            <div style="background:linear-gradient(135deg,#ECFDF5 0%,#F0F9FF 100%);border:2px solid #34D399;border-radius:16px;padding:14px 16px;margin-bottom:16px;">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div>
                  <div style="font-size:11px;font-weight:900;text-transform:uppercase;color:#047857;letter-spacing:0.05em;">
                    ${isOff ? '✈️ OFFLINE MODE — CHANGES QUEUED' : (cfg.pendingSync ? '⏳ PENDING AUTO-SYNC' : '☁️ CONNECTED TO GOOGLE SHEET')}
                  </div>
                  <div style="font-size:18px;font-weight:900;color:#0F172A;margin-top:2px;">
                    ${this.escape(cfg.teacherName || 'Teacher')} &bull; <code style="background:#FFFFFF;padding:2px 8px;border-radius:6px;border:1px solid #A7F3D0;">${this.escape(cfg.code)}</code>
                  </div>
                  <div style="font-size:12px;color:#475569;margin-top:3px;">
                    Use this exact code on both your <strong>Desktop</strong> and <strong>Phone</strong>. Offline edits sync automatically when you reconnect!
                    ${cfg.lastSyncedAt ? `<br/>Last synced: <strong>${new Date(cfg.lastSyncedAt).toLocaleString()}</strong>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-emerald btn-sm" onclick="app.syncWithGoogleSheet('manual')">🔄 Sync Now</button>
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.signOutTeacherCode()">Switch Code</button>
                </div>
              </div>
            </div>
          ` : ''}

          <form onsubmit="app.signInWithTeacherCode(event)" style="display:flex;flex-direction:column;gap:12px;">
            ${!hasHardcodedUrl ? `
              <div>
                <label style="display:block;font-size:11.5px;font-weight:800;color:var(--text-sub);margin-bottom:4px;">GOOGLE SHEET WEB APP URL (FROM ADMIN):</label>
                <input
                  type="url"
                  id="gsApiUrlInput"
                  class="form-control"
                  style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid var(--border-soft);background:var(--bg-surface);color:var(--text-main);font-size:12.5px;"
                  placeholder="https://script.google.com/macros/s/.../exec"
                  value="${this.escape(cfg.apiUrl)}"
                  required
                />
              </div>
            ` : `<input type="hidden" id="gsApiUrlInput" value="${this.escape(cfg.apiUrl)}" />`}

            <div>
              <label style="display:block;font-size:11.5px;font-weight:800;color:var(--text-sub);margin-bottom:4px;">USERNAME / TEACHER CODE:</label>
              <input
                type="text"
                id="gsTeacherCodeInput"
                class="form-control"
                style="width:100%;padding:11px 14px;border-radius:12px;border:2px solid #0D9488;background:var(--bg-surface);color:var(--text-main);font-family:var(--font-mono);font-size:15px;font-weight:900;letter-spacing:1.5px;text-transform:uppercase;"
                placeholder="e.g. JAL-ADMIN-001"
                value="${this.escape(cfg.code)}"
                required
              />
            </div>

            <div>
              <label style="display:block;font-size:11.5px;font-weight:800;color:var(--text-sub);margin-bottom:4px;">PASSCODE:</label>
              <input
                type="password"
                id="gsTeacherPasscodeInput"
                class="form-control"
                style="width:100%;padding:11px 14px;border-radius:12px;border:1.5px solid var(--border-soft);background:var(--bg-surface);color:var(--text-main);font-size:15px;font-weight:700;"
                placeholder="Enter your passcode"
                required
              />
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="submit" class="btn btn-primary" style="flex:1;background:#0D9488;border-color:#0F766E;font-weight:900;padding:11px;">
                🔑 ${cfg.code ? 'Verify &amp; Pull Latest Data' : 'Sign In &amp; Sync My Work'}
              </button>
              ${canDownloadOffline ? `
                <button type="button" class="btn btn-outline" style="font-weight:800;padding:11px 14px;" onclick="app.downloadOfflineAppFile()">
                  📥 Download Offline App
                </button>
              ` : ''}
            </div>
          </form>

          <div style="margin-top:14px;padding:12px 14px;border-radius:12px;background:rgba(148,163,184,0.08);border:1px solid var(--border-soft);font-size:12px;color:var(--text-muted);line-height:1.5;">
            <strong>How 1-Tap Sync Works:</strong><br/>
            • Sign in once on your Desktop &amp; Phone with your Username + Passcode.<br/>
            • Every grade, attendance mark, and Yes-Assess scan saves locally first (100% offline).<br/>
            • Just tap <strong>🔄 Sync</strong> anytime while online — no re-typing codes or QR scanning!
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${!this._gsAdminToken ? `
              <form onsubmit="app.gsAdminSignIn(event)" style="display:flex;flex-direction:column;gap:10px;">
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:800;color:var(--text-sub);margin-bottom:4px;">ADMIN USERNAME:</label>
                    <input type="text" id="gsAdminUsernameInput" class="form-control" style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid var(--border-soft);background:var(--bg-surface);color:var(--text-main);" value="${this.escape(this._gsAdminUsernameDraft || 'admin')}" required />
                  </div>
                  <div>
                    <label style="display:block;font-size:11.5px;font-weight:800;color:var(--text-sub);margin-bottom:4px;">ADMIN PASSCODE:</label>
                    <input type="password" id="gsAdminPinInput" class="form-control" style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid var(--border-soft);background:var(--bg-surface);color:var(--text-main);" placeholder="Enter Admin passcode" required />
                  </div>
                </div>
                <button type="submit" class="btn btn-primary" style="background:#DC2626;border-color:#B91C1C;font-weight:800;">🔓 Sign In as Administrator</button>
              </form>
            ` : `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <strong style="font-size:13px;color:#0F766E;">🛡️ Administrator Active</strong>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.gsAdminLoadCodes()">🔄 Refresh</button>
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.gsAdminSignOut()">🚪 Admin Sign Out</button>
                </div>
              </div>

              <form onsubmit="app.gsAdminCreateTeacherCode(event)" style="padding:12px;border-radius:14px;border:1.5px solid var(--border-soft);background:rgba(13,148,136,0.06);display:flex;flex-direction:column;gap:8px;">
                <strong style="font-size:13px;">➕ Issue / Update Teacher Account</strong>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;">
                  <input type="text" id="gsAdminNewCodeInput" class="form-control" style="padding:8px 10px;border-radius:8px;font-family:var(--font-mono);font-weight:800;text-transform:uppercase;" placeholder="Username / Code" required />
                  <input type="text" id="gsAdminNewPassInput" class="form-control" style="padding:8px 10px;border-radius:8px;font-family:var(--font-mono);font-weight:800;" placeholder="Passcode (blank = auto)" />
                  <input type="text" id="gsAdminNewNameInput" class="form-control" style="padding:8px 10px;border-radius:8px;" placeholder="Teacher Name" required />
                  <input type="text" id="gsAdminNewSchoolInput" class="form-control" style="padding:8px 10px;border-radius:8px;" placeholder="School Name" value="Jaliobong National High School" />
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="app.generateRandomTeacherCode()">🎲 Generate Code &amp; Passcode</button>
                  <button type="submit" class="btn btn-emerald btn-sm">💾 Save Account</button>
                </div>
              </form>

              <div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow-y:auto;">
                ${(this._gsAdminCodesList || []).map(c => `
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 12px;border-radius:10px;border:1px solid var(--border-soft);background:var(--bg-surface);">
                    <div>
                      <strong style="font-family:var(--font-mono);font-size:13.5px;color:var(--text-main);">${this.escape(c.code)}</strong>
                      <code style="font-size:11px;padding:1px 6px;border-radius:4px;background:rgba(148,163,184,0.16);margin-left:5px;">PIN: ${this.escape(c.passcode || '')}</code>
                      <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px;">${this.escape(c.teacherName)} &bull; ${c.status} &bull; ${c.activeSessionsCount || 0} device(s)</div>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-outline btn-sm" onclick="app.copyTeacherCredentials('${this.escape(c.code)}','${this.escape(c.passcode || '')}','${this.escape(c.teacherName)}')">📋 Copy Login</button>
                      <button type="button" class="btn btn-outline btn-sm" onclick="app.gsAdminRevokeTeacherSessions('${this.escape(c.code)}')">🔒 Revoke</button>
                      <button type="button" class="btn btn-outline btn-sm" onclick="app.gsAdminToggleTeacherCode('${this.escape(c.code)}')">${c.status === 'ACTIVE' ? 'Disable' : 'Enable'}</button>
                    </div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        `}
      `;
    }
  };

  window.TeacherToolkitMethods = TeacherToolkitMethods;
  if (window.app) {
    Object.assign(window.app, TeacherToolkitMethods);
  }
})();
