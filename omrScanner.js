/**
 * JalNHS Teachers' Space - Yes-Assess OMR Scanner & DepEd Mean Percentage Score (MPS) Engine
 * In-browser Optical Mark Recognition (OMR), bubble sheet generation,
 * real-time camera/photo grading, and official DepEd Item Analysis.
 * 100% Client-side, works offline on Desktop and Mobile!
 */

(function (window) {
  'use strict';

  const OMRScanner = {
    // -------------------------------------------------------------
    // TEMPLATE DEFINITIONS
    // -------------------------------------------------------------
    TEMPLATES: {
      '20_ITEMS': {
        id: '20_ITEMS',
        name: '20 Items (Quick Quiz / Summative Test)',
        itemCount: 20,
        choices: ['A', 'B', 'C', 'D'],
        columns: 2,
        itemsPerCol: 10,
        sheetsPerPage: 2, // Prints 2 sheets per Letter/A4 page (Paper Saver!)
        grid: {
          // Normalized [0..1] coordinates within sheet bounding box
          cols: [
            { startItem: 1, endItem: 10, leftU: 0.12, rightU: 0.48 },
            { startItem: 11, endItem: 20, leftU: 0.54, rightU: 0.90 }
          ],
          topV: 0.37,
          bottomV: 0.89
        }
      },
      '30_ITEMS': {
        id: '30_ITEMS',
        name: '30 Items (Unit Summative Test - Standard DepEd)',
        itemCount: 30,
        choices: ['A', 'B', 'C', 'D'],
        columns: 2,
        itemsPerCol: 15,
        sheetsPerPage: 1,
        grid: {
          cols: [
            { startItem: 1, endItem: 15, leftU: 0.12, rightU: 0.48 },
            { startItem: 16, endItem: 30, leftU: 0.54, rightU: 0.90 }
          ],
          topV: 0.36,
          bottomV: 0.92
        }
      },
      '50_ITEMS': {
        id: '50_ITEMS',
        name: '50 Items (Quarterly Examination / Unit Test)',
        itemCount: 50,
        choices: ['A', 'B', 'C', 'D'],
        columns: 2,
        itemsPerCol: 25,
        sheetsPerPage: 1,
        grid: {
          cols: [
            { startItem: 1, endItem: 25, leftU: 0.12, rightU: 0.48 },
            { startItem: 26, endItem: 50, leftU: 0.54, rightU: 0.90 }
          ],
          topV: 0.35,
          bottomV: 0.93
        }
      },
      '100_ITEMS': {
        id: '100_ITEMS',
        name: '100 Items (Departmental / Mock NAT Exam)',
        itemCount: 100,
        choices: ['A', 'B', 'C', 'D'],
        columns: 4,
        itemsPerCol: 25,
        sheetsPerPage: 1,
        grid: {
          cols: [
            { startItem: 1, endItem: 25, leftU: 0.08, rightU: 0.28 },
            { startItem: 26, endItem: 50, leftU: 0.31, rightU: 0.51 },
            { startItem: 51, endItem: 75, leftU: 0.54, rightU: 0.74 },
            { startItem: 76, endItem: 100, leftU: 0.77, rightU: 0.97 }
          ],
          topV: 0.35,
          bottomV: 0.93
        }
      }
    },

    // -------------------------------------------------------------
    // DEPED MASTERY CLASSIFICATION SCALE
    // -------------------------------------------------------------
    getDepedMasteryLevel(mpsPercent) {
      const p = Number(mpsPercent) || 0;
      if (p >= 86) {
        return {
          level: 'Mastered',
          badgeClass: 'mastery-mastered',
          color: '#059669',
          bg: '#ECFDF5',
          icon: '🌟',
          description: 'Learners have acquired full understanding of competencies.'
        };
      }
      if (p >= 66) {
        return {
          level: 'Moving Towards Mastery',
          badgeClass: 'mastery-moving',
          color: '#0284C7',
          bg: '#F0F9FF',
          icon: '📈',
          description: 'Learners show solid grasp, nearing high mastery level.'
        };
      }
      if (p >= 35) {
        return {
          level: 'Average Mastery',
          badgeClass: 'mastery-average',
          color: '#D97706',
          bg: '#FFFBEB',
          icon: '⚖️',
          description: 'Learners require reinforcement and follow-up activities.'
        };
      }
      if (p >= 15) {
        return {
          level: 'Very Low Mastery',
          badgeClass: 'mastery-low',
          color: '#EA580C',
          bg: '#FFF7ED',
          icon: '⚠️',
          description: 'Learners require targeted remedial assistance.'
        };
      }
      return {
        level: 'Absolutely No Mastery',
        badgeClass: 'mastery-none',
        color: '#DC2626',
        bg: '#FEF2F2',
        icon: '🚨',
        description: 'Critical intervention needed. Competencies not yet acquired.'
      };
    },

    // -------------------------------------------------------------
    // COMPUTE BUBBLE COORDINATES FOR A GIVEN TEMPLATE
    // -------------------------------------------------------------
    getBubbleGeometry(templateId) {
      const tmpl = this.TEMPLATES[templateId] || this.TEMPLATES['20_ITEMS'];
      const bubbles = []; // list of { item, choice, choiceIdx, u, v, radius }
      const choices = tmpl.choices;

      tmpl.grid.cols.forEach(col => {
        const count = col.endItem - col.startItem + 1;
        const vStep = (tmpl.grid.bottomV - tmpl.grid.topV) / (count - 1 || 1);
        const colWidth = col.rightU - col.leftU;
        // Reserve 25% of column width for item label (e.g. "12."), 75% for bubbles
        const labelWidth = colWidth * 0.22;
        const bubblesAreaStart = col.leftU + labelWidth;
        const bubblesAreaWidth = colWidth - labelWidth;
        const uStep = bubblesAreaWidth / (choices.length - 1 || 1);

        for (let idx = 0; idx < count; idx++) {
          const itemNum = col.startItem + idx;
          const v = tmpl.grid.topV + idx * vStep;

          choices.forEach((ch, cIdx) => {
            const u = bubblesAreaStart + cIdx * uStep;
            bubbles.push({
              item: itemNum,
              choice: ch,
              choiceIdx: cIdx,
              u: u,
              v: v,
              radiusU: (uStep * 0.32),
              radiusV: (vStep * 0.28)
            });
          });
        }
      });

      // Exact normalized centers of the 4 printed 45x45 fiducial squares on the 800x1100 SVG:
      // TL=(42.5, 42.5), TR=(757.5, 42.5), BL=(42.5, 1057.5), BR=(757.5, 1057.5)
      return {
        template: tmpl,
        bubbles: bubbles,
        fiducialBounds: {
          u0: 42.5 / 800,
          u1: 757.5 / 800,
          v0: 42.5 / 1100,
          v1: 1057.5 / 1100
        },
        corners: {
          tl: { u: 42.5 / 800, v: 42.5 / 1100 },
          tr: { u: 757.5 / 800, v: 42.5 / 1100 },
          bl: { u: 42.5 / 800, v: 1057.5 / 1100 },
          br: { u: 757.5 / 800, v: 1057.5 / 1100 }
        },
        // LRN / Student ID Grid (5 digits 0-9)
        lrnGrid: {
          startU: 0.65,
          endU: 0.92,
          topV: 0.18,
          bottomV: 0.38,
          digitsCount: 5
        }
      };
    },

    // -------------------------------------------------------------
    // GENERATE PRINTABLE ANSWER SHEET (SVG & HTML)
    // -------------------------------------------------------------
    generatePrintableSheetSvg(config) {
      const templateId = config.templateId || '20_ITEMS';
      const tmpl = this.TEMPLATES[templateId] || this.TEMPLATES['20_ITEMS'];
      const geom = this.getBubbleGeometry(templateId);
      const schoolName = config.schoolName || 'DEPARTMENT OF EDUCATION';
      const examTitle = config.examTitle || 'OFFICIAL SUMMATIVE TEST / QUARTERLY EXAM';
      const teacherName = config.teacherName || 'Subject Teacher';
      const sectionName = config.sectionName || '';
      const subject = config.subject || 'All Subjects';
      const studentName = config.studentName || '';
      const studentLrn = config.studentLrn || '';
      const sheetIndex = config.sheetIndex !== undefined ? config.sheetIndex + 1 : 1;
      const totalSheets = config.totalSheets || 1;

      // Coordinate dimensions for SVG (width: 800, height: 1100 standard 8.5x11 aspect ratio)
      const W = 800;
      const H = 1100;

      // 4 Black square corner fiducials (40x40 px with white target cross in center for high-contrast detection)
      const fiducialsSvg = `
        <!-- TOP-LEFT FIDUCIAL -->
        <rect x="20" y="20" width="45" height="45" fill="#000" rx="3" />
        <rect x="36" y="36" width="13" height="13" fill="#fff" />
        <!-- TOP-RIGHT FIDUCIAL -->
        <rect x="${W - 65}" y="20" width="45" height="45" fill="#000" rx="3" />
        <rect x="${W - 49}" y="36" width="13" height="13" fill="#fff" />
        <!-- BOTTOM-LEFT FIDUCIAL -->
        <rect x="20" y="${H - 65}" width="45" height="45" fill="#000" rx="3" />
        <rect x="36" y="${H - 49}" width="13" height="13" fill="#fff" />
        <!-- BOTTOM-RIGHT FIDUCIAL -->
        <rect x="${W - 65}" y="${H - 65}" width="45" height="45" fill="#000" rx="3" />
        <rect x="${W - 49}" y="${H - 49}" width="13" height="13" fill="#fff" />
      `;

      // Header SVG
      const headerSvg = `
        <!-- DEPED CREST & HEADER -->
        <g id="sheetHeader" transform="translate(80, 25)">
          <text x="${(W - 160) / 2}" y="20" text-anchor="middle" font-family="'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="700" fill="#4B5563" letter-spacing="1">REPUBLIC OF THE PHILIPPINES &#8226; DEPARTMENT OF EDUCATION</text>
          <text x="${(W - 160) / 2}" y="38" text-anchor="middle" font-family="'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="15" font-weight="900" fill="#111827" letter-spacing="0.5">${this.escapeXml(schoolName.toUpperCase())}</text>
          <text x="${(W - 160) / 2}" y="56" text-anchor="middle" font-family="'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="800" fill="#4338CA">${this.escapeXml(examTitle)}</text>
          <text x="${(W - 160) / 2}" y="72" text-anchor="middle" font-family="'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="600" fill="#6B7280">Subject: <tspan font-weight="800" fill="#1F2937">${this.escapeXml(subject)}</tspan> &#8226; Teacher: <tspan font-weight="800" fill="#1F2937">${this.escapeXml(teacherName)}</tspan></text>
        </g>

        <!-- STUDENT INFO BOX & SCORE BOX -->
        <g id="studentInfoBox" transform="translate(75, 110)">
          <!-- Left: Name & Section Lines -->
          <rect x="0" y="0" width="${W - 300}" height="76" fill="#F9FAFB" stroke="#9CA3AF" stroke-width="1.5" rx="6" />
          <text x="14" y="24" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="#374151">LEARNER NAME:</text>
          <text x="120" y="24" font-family="'Segoe UI', Arial, sans-serif" font-size="13" font-weight="900" fill="#111827">${this.escapeXml(studentName || '________________________________________')}</text>

          <text x="14" y="48" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="#374151">GRADE &amp; SEC:</text>
          <text x="120" y="48" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="800" fill="#111827">${this.escapeXml(sectionName || '________________')}</text>

          <text x="320" y="48" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="700" fill="#374151">DATE:</text>
          <text x="365" y="48" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="800" fill="#111827">________________</text>

          <text x="14" y="68" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="700" fill="#374151">LRN (12 Digits):</text>
          <text x="120" y="68" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="800" fill="#111827" letter-spacing="2">${this.escapeXml(studentLrn || '____________________')}</text>

          <!-- Right: Official Score Box -->
          <g transform="translate(${W - 280}, 0)">
            <rect x="0" y="0" width="130" height="76" fill="#EEF2FF" stroke="#4F46E5" stroke-width="2" rx="6" />
            <text x="65" y="20" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="800" fill="#3730A3" letter-spacing="1">RAW SCORE</text>
            <text x="65" y="54" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="28" font-weight="900" fill="#1E1B4B">/ ${tmpl.itemCount}</text>
          </g>
        </g>

        <!-- INSTRUCTIONS BAR -->
        <g transform="translate(75, 196)">
          <rect x="0" y="0" width="${W - 150}" height="32" fill="#FEF3C7" stroke="#F59E0B" stroke-width="1.2" rx="4" />
          <text x="${(W - 150) / 2}" y="20" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="800" fill="#92400E">
            SHADING INSTRUCTIONS: Shade completely like this ➔ <tspan font-weight="900" fill="#000">●</tspan>. Do NOT use check (✓) or X (✗). Use pencil or dark ink.
          </text>
        </g>

        <!-- EXAM PROTOCOL, BOOKLET SET & VERIFICATION PANEL (OCCUPIES AWKWARD SPACE ELEGANTLY) -->
        <g id="examProtocolPanel" transform="translate(75, 236)">
          <!-- BOX 1: TEST BOOKLET CODE / SET (LEFT) -->
          <g transform="translate(0, 0)">
            <rect x="0" y="0" width="190" height="84" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.3" rx="6" />
            <path d="M 0,6 Q 0,0 6,0 L 184,0 Q 190,0 190,6 L 190,22 L 0,22 Z" fill="#EEF2FF" stroke="#C7D2FE" stroke-width="1.3" />
            <text x="95" y="15" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-size="10" font-weight="900" fill="#3730A3" letter-spacing="0.8">TEST BOOKLET SET</text>
            <!-- Set A, B, C, D Bubbles -->
            <g transform="translate(14, 38)">
              <!-- Set A -->
              <circle cx="16" cy="0" r="8.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.4" />
              <text x="16" y="3.5" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="9" font-weight="900" fill="#1E293B">A</text>
              <text x="16" y="16" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="8" font-weight="800" fill="#475569">SET A</text>
              <!-- Set B -->
              <circle cx="58" cy="0" r="8.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.4" />
              <text x="58" y="3.5" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="9" font-weight="900" fill="#1E293B">B</text>
              <text x="58" y="16" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="8" font-weight="800" fill="#475569">SET B</text>
              <!-- Set C -->
              <circle cx="102" cy="0" r="8.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.4" />
              <text x="102" y="3.5" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="9" font-weight="900" fill="#1E293B">C</text>
              <text x="102" y="16" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="8" font-weight="800" fill="#475569">SET C</text>
              <!-- Set D -->
              <circle cx="146" cy="0" r="8.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.4" />
              <text x="146" y="3.5" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="9" font-weight="900" fill="#1E293B">D</text>
              <text x="146" y="16" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="8" font-weight="800" fill="#475569">SET D</text>
            </g>
            <text x="95" y="76" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="8.5" font-weight="700" fill="#64748B">Shade assigned test set</text>
          </g>

          <!-- BOX 2: DEPED EXAMINATION GUIDELINES (CENTER) -->
          <g transform="translate(200, 0)">
            <rect x="0" y="0" width="265" height="84" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.3" rx="6" />
            <path d="M 0,6 Q 0,0 6,0 L 259,0 Q 265,0 265,6 L 265,22 L 0,22 Z" fill="#F1F5F9" stroke="#CBD5E1" stroke-width="1.3" />
            <text x="132.5" y="15" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-size="10" font-weight="900" fill="#334155" letter-spacing="0.8">EXAMINATION GUIDELINES</text>
            <g transform="translate(12, 36)" font-family="'Segoe UI', Arial, sans-serif" font-size="8.5" font-weight="700" fill="#334155">
              <text x="0" y="0">&#8226; Use No. 2 pencil or dark blue/black pen</text>
              <text x="0" y="13">&#8226; Shade oval firmly &amp; completely (like &#9679;)</text>
              <text x="0" y="26">&#8226; Strictly NO erasures or duplicate choices</text>
              <text x="0" y="39">&#8226; Keep sheet clean: do not fold, tear, or stain</text>
            </g>
          </g>

          <!-- BOX 3: LEARNER PLEDGE & SIGNATURE (RIGHT) -->
          <g transform="translate(475, 0)">
            <rect x="0" y="0" width="175" height="84" fill="#F8FAFC" stroke="#94A3B8" stroke-width="1.3" rx="6" />
            <path d="M 0,6 Q 0,0 6,0 L 169,0 Q 175,0 175,6 L 175,22 L 0,22 Z" fill="#ECFDF5" stroke="#A7F3D0" stroke-width="1.3" />
            <text x="87.5" y="15" text-anchor="middle" font-family="'Segoe UI', Roboto, Arial, sans-serif" font-size="10" font-weight="900" fill="#065F46" letter-spacing="0.8">EXAM VERIFICATION</text>
            <text x="10" y="36" font-family="'Segoe UI', Arial, sans-serif" font-size="8.5" font-weight="800" fill="#475569">ROOM / SEAT NO:</text>
            <rect x="102" y="25" width="62" height="15" fill="#FFFFFF" stroke="#94A3B8" stroke-width="1" rx="3" />
            <text x="10" y="58" font-family="'Segoe UI', Arial, sans-serif" font-size="8" font-weight="700" fill="#475569">LEARNER SIGNATURE:</text>
            <line x1="10" y1="69" x2="165" y2="69" stroke="#334155" stroke-width="1" stroke-dasharray="2 2" />
            <text x="87.5" y="78" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="7.5" font-weight="600" fill="#64748B">Signature over Printed Name</text>
          </g>
        </g>
      `;

      // Question Column Headers
      let colHeadersSvg = '';
      tmpl.grid.cols.forEach(col => {
        const leftX = col.leftU * W;
        const rightX = col.rightU * W;
        const colW = rightX - leftX;
        const labelW = colW * 0.22;
        const bubblesStart = leftX + labelW;
        const bubblesW = colW - labelW;
        const uStep = bubblesW / (tmpl.choices.length - 1 || 1);

        colHeadersSvg += `
          <g transform="translate(${leftX}, ${tmpl.grid.topV * H - 32})">
            <rect x="0" y="0" width="${colW}" height="24" fill="#E0E7FF" rx="4" />
            <text x="8" y="16" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="900" fill="#312E81">ITEM</text>
            ${tmpl.choices.map((ch, idx) => `
              <text x="${labelW + idx * uStep}" y="16" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="11" font-weight="900" fill="#312E81">${ch}</text>
            `).join('')}
          </g>
        `;
      });

      // Item Bubbles
      let bubblesSvg = '';
      // Group bubbles by item for rendering row backgrounds and item labels
      const itemsMap = {};
      geom.bubbles.forEach(b => {
        if (!itemsMap[b.item]) itemsMap[b.item] = [];
        itemsMap[b.item].push(b);
      });

      Object.keys(itemsMap).forEach(itemNum => {
        const itemBubbles = itemsMap[itemNum];
        const first = itemBubbles[0];
        const last = itemBubbles[itemBubbles.length - 1];
        const y = first.v * H;
        const col = tmpl.grid.cols.find(c => Number(itemNum) >= c.startItem && Number(itemNum) <= c.endItem);
        const colLeftX = (col ? col.leftU : 0.1) * W;
        const colRightX = (col ? col.rightU : 0.45) * W;
        const isEven = Number(itemNum) % 2 === 0;

        // Subtle alternate row shading
        bubblesSvg += `
          <rect x="${colLeftX}" y="${y - 12}" width="${colRightX - colLeftX}" height="24" fill="${isEven ? '#F9FAFB' : '#FFFFFF'}" rx="3" />
          <text x="${colLeftX + 6}" y="${y + 4}" font-family="'Segoe UI', Arial, sans-serif" font-size="12" font-weight="800" fill="#374151">${itemNum}.</text>
        `;

        itemBubbles.forEach(b => {
          const bx = b.u * W;
          const by = b.v * H;
          const r = 9.5;
          bubblesSvg += `
            <g class="omr-bubble" data-item="${b.item}" data-choice="${b.choice}">
              <circle cx="${bx}" cy="${by}" r="${r}" fill="#FFFFFF" stroke="#1F2937" stroke-width="1.6" />
              <text x="${bx}" y="${by + 4}" text-anchor="middle" font-family="'Segoe UI', Arial, sans-serif" font-size="10.5" font-weight="800" fill="#374151">${b.choice}</text>
            </g>
          `;
        });
      });

      // Bottom Barcode / Sheet Code & Page Number
      const footerSvg = `
        <g transform="translate(80, ${H - 45})">
          <text x="0" y="16" font-family="'Segoe UI', Arial, sans-serif" font-size="10" font-weight="700" fill="#9CA3AF">
            JALNHS TEACHERS' SPACE &#8226; YES-ASSESS OFFICIAL OMR BUBBLE SHEET &#8226; FORM ID: YA-${templateId}-${config.examId ? config.examId.slice(-6).toUpperCase() : 'EXAM'}
          </text>
          <text x="${W - 160}" y="16" text-anchor="end" font-family="'Segoe UI', Arial, sans-serif" font-size="10" font-weight="700" fill="#9CA3AF">
            SHEET ${sheetIndex} OF ${totalSheets}
          </text>
        </g>
      `;

      return `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" class="omr-printable-svg" style="width:100%;height:auto;background:#fff;display:block;">
          <rect width="${W}" height="${H}" fill="#FFFFFF" />
          <!-- Alignment Border Grid -->
          <rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="none" stroke="#E5E7EB" stroke-width="1" stroke-dasharray="4 4" />
          ${fiducialsSvg}
          ${headerSvg}
          ${colHeadersSvg}
          ${bubblesSvg}
          ${footerSvg}
        </svg>
      `;
    },

    // -------------------------------------------------------------
    // PROJECTIVE HOMOGRAPHY (UNIT SQUARE -> QUADRILATERAL)
    // -------------------------------------------------------------
    computeSquareToQuadHomography(tl, tr, br, bl) {
      const dx1 = tr.x - br.x;
      const dy1 = tr.y - br.y;
      const dx2 = bl.x - br.x;
      const dy2 = bl.y - br.y;
      const sx = tl.x - tr.x + br.x - bl.x;
      const sy = tl.y - tr.y + br.y - bl.y;
      const denom = dx1 * dy2 - dx2 * dy1;

      if (Math.abs(denom) < 1e-6) {
        // Affine / bilinear fallback if degenerate
        return (fu, fv) => {
          const topX = (1 - fu) * tl.x + fu * tr.x;
          const topY = (1 - fu) * tl.y + fu * tr.y;
          const botX = (1 - fu) * bl.x + fu * br.x;
          const botY = (1 - fu) * bl.y + fu * br.y;
          return {
            x: (1 - fv) * topX + fv * botX,
            y: (1 - fv) * topY + fv * botY
          };
        };
      }

      const g = (sx * dy2 - dx2 * sy) / denom;
      const h = (dx1 * sy - sx * dy1) / denom;
      const a = tr.x - tl.x + g * tr.x;
      const b = bl.x - tl.x + h * bl.x;
      const c = tl.x;
      const d = tr.y - tl.y + g * tr.y;
      const e = bl.y - tl.y + h * bl.y;
      const f = tl.y;

      return (fu, fv) => {
        const w = g * fu + h * fv + 1;
        return {
          x: (a * fu + b * fv + c) / w,
          y: (d * fu + e * fv + f) / w
        };
      };
    },

    // -------------------------------------------------------------
    // OPTICAL MARK RECOGNITION (OMR) SCANNER ENGINE (HIGH ACCURACY)
    // -------------------------------------------------------------
    /**
     * Reads a bubble sheet from a source canvas or image element.
     * Preserves source aspect ratio, uses bullseye fiducial detection + 3D projective homography,
     * local adaptive paper brightness, and row-relative bubble contrast for >99% accuracy.
     */
    async scanSheet(source, exam, options = {}) {
      const templateId = exam.templateId || '20_ITEMS';
      const tmpl = this.TEMPLATES[templateId] || this.TEMPLATES['20_ITEMS'];
      const geom = this.getBubbleGeometry(templateId);
      const fb = geom.fiducialBounds;

      // 1. Preserve natural aspect ratio (never stretch phone photos!) and scale cleanly up to 1350px
      const workCanvas = document.createElement('canvas');
      const ctx = workCanvas.getContext('2d', { willReadFrequently: true });

      const srcW = source.videoWidth || source.naturalWidth || source.width || 800;
      const srcH = source.videoHeight || source.naturalHeight || source.height || 1100;
      const maxDim = 1350;
      const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
      const targetW = Math.max(400, Math.round(srcW * scale));
      const targetH = Math.max(400, Math.round(srcH * scale));

      workCanvas.width = targetW;
      workCanvas.height = targetH;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(source, 0, 0, targetW, targetH);

      // Extract full grayscale buffer once for fast, accurate analysis
      const fullImgData = ctx.getImageData(0, 0, targetW, targetH);
      const pixels = fullImgData.data;
      const gray = new Uint8Array(targetW * targetH);
      for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
        gray[i] = (pixels[p] * 77 + pixels[p + 1] * 150 + pixels[p + 2] * 29) >> 8;
      }

      // 2. Locate the 4 black-with-white-bullseye corner fiducials
      let corners = null;
      let fiducialsDetected = false;
      let alignmentQuality = 'Manual';

      if (options.normalizedCorners) {
        const nc = options.normalizedCorners;
        corners = {
          tl: { x: nc.tl.x * targetW, y: nc.tl.y * targetH },
          tr: { x: nc.tr.x * targetW, y: nc.tr.y * targetH },
          bl: { x: nc.bl.x * targetW, y: nc.bl.y * targetH },
          br: { x: nc.br.x * targetW, y: nc.br.y * targetH }
        };
        fiducialsDetected = true;
        alignmentQuality = 'Manual Fine-Tuned';
      } else if (options.corners) {
        corners = options.corners;
        fiducialsDetected = true;
        alignmentQuality = 'Manual';
      } else if (options.guideCorners) {
        // Live 4-Corner Viewfinder Guided Lock: refine each of the 4 target boxes to the exact printed square center!
        const guided = this.detectCornersNearGuides(gray, targetW, targetH, options.guideCorners);
        corners = guided.corners;
        fiducialsDetected = guided.lockedCount >= 3;
        alignmentQuality = guided.lockedCount === 4
          ? 'Exact (4/4 Box Locked)'
          : guided.lockedCount >= 2
          ? `Guided (${guided.lockedCount}/4 Locked)`
          : '4-Corner Frame Aligned';
      } else {
        const detected = this.detectFiducials(gray, targetW, targetH);
        if (detected && detected.corners) {
          corners = detected.corners;
          fiducialsDetected = true;
          alignmentQuality = detected.quality || 'High';
        } else {
          corners = {
            tl: { x: targetW * fb.u0, y: targetH * fb.v0 },
            tr: { x: targetW * fb.u1, y: targetH * fb.v0 },
            bl: { x: targetW * fb.u0, y: targetH * fb.v1 },
            br: { x: targetW * fb.u1, y: targetH * fb.v1 }
          };
          fiducialsDetected = false;
          alignmentQuality = 'Fallback Margin';
        }
      }

      // 3. Projective Homography from exact fiducial-frame coordinates -> photo pixels
      const projectFiducial = this.computeSquareToQuadHomography(
        corners.tl,
        corners.tr,
        corners.br,
        corners.bl
      );

      const uSpan = fb.u1 - fb.u0;
      const vSpan = fb.v1 - fb.v0;
      function mapUVtoXY(u, v) {
        const fu = (u - fb.u0) / uSpan;
        const fv = (v - fb.v0) / vSpan;
        return projectFiducial(fu, fv);
      }

      // Estimate actual sheet pixel scale from detected fiducial distances
      const topSpanPx = Math.hypot(corners.tr.x - corners.tl.x, corners.tr.y - corners.tl.y);
      const botSpanPx = Math.hypot(corners.br.x - corners.bl.x, corners.br.y - corners.bl.y);
      const leftSpanPx = Math.hypot(corners.bl.x - corners.tl.x, corners.bl.y - corners.tl.y);
      const rightSpanPx = Math.hypot(corners.br.x - corners.tr.x, corners.br.y - corners.tr.y);
      const sheetWpx = ((topSpanPx + botSpanPx) * 0.5) / uSpan;
      const sheetHpx = ((leftSpanPx + rightSpanPx) * 0.5) / vSpan;

      // Exact bubble radius in photo pixels (on 800x1100 SVG, bubble radius is 9.5px)
      const bubbleRadiusPx = Math.max(4, ((sheetWpx / 800) + (sheetHpx / 1100)) * 0.5 * 9.5);

      const sampleDiskStats = (cx, cy, rOuter, localWhiteRef) => {
        const r = Math.max(2, Math.round(rOuter));
        const x0 = Math.max(0, Math.round(cx - r));
        const x1 = Math.min(targetW - 1, Math.round(cx + r));
        const y0 = Math.max(0, Math.round(cy - r));
        const y1 = Math.min(targetH - 1, Math.round(cy + r));
        const rSq = r * r;
        let sum = 0;
        let count = 0;
        let darkCount = 0;
        const darkCutoff = localWhiteRef - 24;

        for (let py = y0; py <= y1; py++) {
          const dy = py - cy;
          const rowOff = py * targetW;
          for (let px = x0; px <= x1; px++) {
            const dx = px - cx;
            if (dx * dx + dy * dy <= rSq) {
              const gVal = gray[rowOff + px];
              sum += gVal;
              if (gVal < darkCutoff) darkCount++;
              count++;
            }
          }
        }
        return {
          mean: count ? sum / count : 255,
          fillRatio: count ? darkCount / count : 0
        };
      };

      const sampleLocalPaperWhite = (cx, cy, rBubble) => {
        // Sample 8 points in a ring just outside the bubble outline (1.55x to 1.85x radius)
        // Taking the 75th percentile ignores any neighboring lines or text!
        const ringVals = [];
        const rMin = rBubble * 1.45;
        const rMax = rBubble * 1.95;
        for (let a = 0; a < 12; a++) {
          const ang = (a * Math.PI * 2) / 12;
          for (const rr of [rMin, rMax]) {
            const px = Math.max(0, Math.min(targetW - 1, Math.round(cx + Math.cos(ang) * rr)));
            const py = Math.max(0, Math.min(targetH - 1, Math.round(cy + Math.sin(ang) * rr)));
            ringVals.push(gray[py * targetW + px]);
          }
        }
        ringVals.sort((a, b) => a - b);
        const p75 = ringVals[Math.floor(ringVals.length * 0.75)] || 240;
        return Math.max(115, p75);
      };

      // 4. Read each bubble's local contrast & fill ratio (strictly inside the printed circle outline!)
      const itemsMap = {};
      geom.bubbles.forEach(b => {
        const pt = mapUVtoXY(b.u, b.v);
        const localWhite = sampleLocalPaperWhite(pt.x, pt.y, bubbleRadiusPx);

        // Sample inner 62% core radius (avoids the printed black circle stroke at 100% radius!)
        // Also try 4 tiny +/- 1.5px micro-offsets in case of slight paper warp and pick darkest core
        const coreR = Math.max(2.5, bubbleRadiusPx * 0.62);
        const microShift = Math.max(1, bubbleRadiusPx * 0.14);
        const offsets = [
          [0, 0],
          [microShift, 0],
          [-microShift, 0],
          [0, microShift],
          [0, -microShift]
        ];
        let bestStats = { mean: 255, fillRatio: 0 };
        let bestScore = -1;
        for (let k = 0; k < offsets.length; k++) {
          const st = sampleDiskStats(pt.x + offsets[k][0], pt.y + offsets[k][1], coreR, localWhite);
          const darkness = Math.max(0, localWhite - st.mean);
          const sc = darkness * 0.65 + st.fillRatio * 100 * 0.35;
          if (sc > bestScore) {
            bestScore = sc;
            bestStats = st;
          }
        }

        const localDarkness = Math.max(0, localWhite - bestStats.mean);
        const bubbleData = {
          item: b.item,
          choice: b.choice,
          choiceIdx: b.choiceIdx,
          x: pt.x,
          y: pt.y,
          radius: bubbleRadiusPx,
          localWhite: localWhite,
          brightness: bestStats.mean,
          fillRatio: bestStats.fillRatio,
          darkness: localDarkness,
          markScore: bestScore
        };

        if (!itemsMap[b.item]) itemsMap[b.item] = [];
        itemsMap[b.item].push(bubbleData);
      });

      // 5. Evaluate answers per item using row-relative baseline subtraction
      // Sensitivity presets: 'light' (soft 2B pencil), 'standard' (default), 'strict' (dark ink)
      const sensMode = options.sensitivity || 'standard';
      const MIN_NET_SCORE = sensMode === 'light' ? 14 : sensMode === 'strict' ? 28 : 20;
      const MIN_ABS_DARKNESS = sensMode === 'light' ? 16 : sensMode === 'strict' ? 32 : 22;
      const DOUBLE_MARK_RATIO = 0.72; // 2nd bubble must be >= 72% as strong as 1st AND exceed threshold

      const answers = {};
      const answerStatus = {};
      let totalScore = 0;
      let ambiguousCount = 0;
      const key = exam.answerKey || {};

      Object.keys(itemsMap).forEach(itemStr => {
        const itemNum = Number(itemStr);
        if (itemNum > tmpl.itemCount) return;

        const choices = itemsMap[itemNum];
        choices.sort((a, b) => b.markScore - a.markScore);

        // Row baseline = median of the 2 lightest (unshaded) bubbles in this row
        // Automatically cancels out the printed letter ('A','B','C','D') and any local shadow!
        const lightest1 = choices[choices.length - 1]?.markScore || 0;
        const lightest2 = choices[choices.length - 2]?.markScore || lightest1;
        const rowBaseline = (lightest1 + lightest2) * 0.5;

        choices.forEach(c => {
          c.netScore = Math.max(0, c.markScore - rowBaseline);
        });

        const top1 = choices[0];
        const top2 = choices[1];

        const isMarked = top1 && top1.netScore >= MIN_NET_SCORE && top1.darkness >= MIN_ABS_DARKNESS;
        const isDoubleMarked =
          isMarked &&
          top2 &&
          top2.netScore >= MIN_NET_SCORE &&
          top2.darkness >= MIN_ABS_DARKNESS &&
          (top2.netScore >= top1.netScore * DOUBLE_MARK_RATIO || (top1.netScore - top2.netScore) < 10);

        let studentChoice = '-';
        let status = 'blank';
        const correctKey = String(key[itemNum] || key[String(itemNum)] || '').trim().toUpperCase();

        if (isDoubleMarked) {
          studentChoice = '*';
          status = 'multiple';
          ambiguousCount++;
        } else if (isMarked) {
          studentChoice = top1.choice;
          if (correctKey && studentChoice === correctKey) {
            status = 'correct';
            totalScore++;
          } else {
            status = 'incorrect';
          }
          if (top2 && (top1.netScore - top2.netScore) < 16) {
            ambiguousCount++;
          }
        } else {
          studentChoice = '-';
          status = 'blank';
        }

        answers[itemNum] = studentChoice;
        answerStatus[itemNum] = {
          choice: studentChoice,
          status: status,
          correctKey: correctKey,
          topDarkness: Number((top1?.darkness || 0).toFixed(1)),
          topNetScore: Number((top1?.netScore || 0).toFixed(1)),
          bubbles: choices
        };
      });

      const percentage = Number(((totalScore / tmpl.itemCount) * 100).toFixed(1));
      const mastery = this.getDepedMasteryLevel(percentage);

      // 6. Generate Crisp Annotated Review Canvas with Fiducial Boxes & Color-Coded Bubble Rings
      const overlayCanvas = document.createElement('canvas');
      overlayCanvas.width = targetW;
      overlayCanvas.height = targetH;
      const oCtx = overlayCanvas.getContext('2d');
      oCtx.drawImage(workCanvas, 0, 0);

      // Draw detected fiducial boxes & subtle quadrilateral frame
      oCtx.strokeStyle = fiducialsDetected ? '#10B981' : '#F59E0B';
      oCtx.lineWidth = Math.max(2, targetW / 320);
      oCtx.beginPath();
      oCtx.moveTo(corners.tl.x, corners.tl.y);
      oCtx.lineTo(corners.tr.x, corners.tr.y);
      oCtx.lineTo(corners.br.x, corners.br.y);
      oCtx.lineTo(corners.bl.x, corners.bl.y);
      oCtx.closePath();
      oCtx.stroke();

      const fBox = Math.max(20, Math.round(bubbleRadiusPx * 2.4));
      [corners.tl, corners.tr, corners.bl, corners.br].forEach(c => {
        oCtx.strokeStyle = fiducialsDetected ? '#3B82F6' : '#EF4444';
        oCtx.lineWidth = Math.max(2.5, targetW / 280);
        oCtx.strokeRect(c.x - fBox / 2, c.y - fBox / 2, fBox, fBox);
      });

      // Draw Green / Red / Gold Bubble Rings
      Object.keys(answerStatus).forEach(itemStr => {
        const itemNum = Number(itemStr);
        const stat = answerStatus[itemNum];
        const correctKey = stat.correctKey;
        const studentChoice = stat.choice;

        stat.bubbles.forEach(b => {
          if (b.choice === studentChoice && stat.status === 'correct') {
            oCtx.fillStyle = 'rgba(16, 185, 129, 0.42)';
            oCtx.beginPath();
            oCtx.arc(b.x, b.y, b.radius + 2.5, 0, Math.PI * 2);
            oCtx.fill();
            oCtx.strokeStyle = '#059669';
            oCtx.lineWidth = 2.5;
            oCtx.stroke();
          } else if (b.choice === studentChoice && (stat.status === 'incorrect' || stat.status === 'multiple')) {
            oCtx.fillStyle = 'rgba(239, 68, 68, 0.42)';
            oCtx.beginPath();
            oCtx.arc(b.x, b.y, b.radius + 2.5, 0, Math.PI * 2);
            oCtx.fill();
            oCtx.strokeStyle = '#DC2626';
            oCtx.lineWidth = 2.5;
            oCtx.stroke();
          } else if (b.choice === correctKey && stat.status !== 'correct') {
            oCtx.strokeStyle = '#F59E0B';
            oCtx.lineWidth = 2.5;
            oCtx.setLineDash([4, 3]);
            oCtx.beginPath();
            oCtx.arc(b.x, b.y, b.radius + 3.5, 0, Math.PI * 2);
            oCtx.stroke();
            oCtx.setLineDash([]);
          }
        });
      });

      // Score & Alignment Banner at bottom
      const bannerH = Math.max(58, Math.round(targetH * 0.065));
      oCtx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      oCtx.fillRect(16, targetH - bannerH - 12, targetW - 32, bannerH);
      oCtx.fillStyle = '#FFFFFF';
      const titlePx = Math.max(16, Math.round(targetW * 0.025));
      oCtx.font = `bold ${titlePx}px "Segoe UI", Arial, sans-serif`;
      oCtx.fillText(`RAW SCORE: ${totalScore} / ${tmpl.itemCount} (${percentage}%)`, 30, targetH - bannerH + Math.round(bannerH * 0.36));
      oCtx.font = `bold ${Math.max(12, Math.round(targetW * 0.016))}px "Segoe UI", Arial, sans-serif`;
      oCtx.fillStyle = fiducialsDetected ? '#34D399' : '#FBBF24';
      oCtx.fillText(
        `${mastery.icon} ${mastery.level.toUpperCase()}  •  Alignment: ${alignmentQuality}${ambiguousCount ? `  •  ${ambiguousCount} to review` : ''}`,
        30,
        targetH - bannerH + Math.round(bannerH * 0.72)
      );

      const normalizedCorners = {
        tl: { x: corners.tl.x / targetW, y: corners.tl.y / targetH },
        tr: { x: corners.tr.x / targetW, y: corners.tr.y / targetH },
        bl: { x: corners.bl.x / targetW, y: corners.bl.y / targetH },
        br: { x: corners.br.x / targetW, y: corners.br.y / targetH }
      };

      return {
        timestamp: new Date().toISOString(),
        examId: exam.id,
        templateId: templateId,
        itemCount: tmpl.itemCount,
        score: totalScore,
        hps: tmpl.itemCount,
        percentage: percentage,
        mastery: mastery,
        answers: answers,
        answerStatus: answerStatus,
        annotatedDataUrl: overlayCanvas.toDataURL('image/jpeg', 0.86),
        fiducialsDetected: fiducialsDetected,
        alignmentQuality: alignmentQuality,
        ambiguousCount: ambiguousCount,
        sensitivity: sensMode,
        normalizedCorners: normalizedCorners,
        confidence: fiducialsDetected ? (ambiguousCount === 0 ? 0.99 : 0.92) : 0.65
      };
    },

    // -------------------------------------------------------------
    // INTEGRAL-IMAGE BULLSEYE FIDUCIAL DETECTOR (LIGHTING & DESK PROOF)
    // -------------------------------------------------------------
    detectFiducials(gray, W, H) {
      if (!gray || !W || !H) return null;

      // Build 1-indexed integral image for O(1) rectangular brightness queries
      const stride = W + 1;
      const integral = new Int32Array(stride * (H + 1));
      for (let y = 0; y < H; y++) {
        let rowSum = 0;
        const gOff = y * W;
        const iOff = (y + 1) * stride;
        const prevOff = y * stride;
        for (let x = 0; x < W; x++) {
          rowSum += gray[gOff + x];
          integral[iOff + x + 1] = integral[prevOff + x + 1] + rowSum;
        }
      }

      const rectSum = (x0, y0, x1, y1) => {
        const ax = Math.max(0, Math.min(W, Math.round(x0)));
        const ay = Math.max(0, Math.min(H, Math.round(y0)));
        const bx = Math.max(ax, Math.min(W, Math.round(x1)));
        const by = Math.max(ay, Math.min(H, Math.round(y1)));
        const area = (bx - ax) * (by - ay);
        if (area <= 0) return { sum: 0, area: 0, mean: 255 };
        const sum =
          integral[by * stride + bx] -
          integral[ay * stride + bx] -
          integral[by * stride + ax] +
          integral[ay * stride + ax];
        return { sum, area, mean: sum / area };
      };

      const scoreBullseyeAt = (cx, cy, sz) => {
        const half = sz * 0.5;
        const innerHalf = sz * 0.145; // 13 / 45 = 0.289 width -> 0.145 half
        const outerHalf = sz * 0.72;
        if (cx - outerHalf < 0 || cy - outerHalf < 0 || cx + outerHalf >= W || cy + outerHalf >= H) {
          return -999;
        }
        const inner = rectSum(cx - innerHalf, cy - innerHalf, cx + innerHalf, cy + innerHalf);
        const sq = rectSum(cx - half, cy - half, cx + half, cy + half);
        const outer = rectSum(cx - outerHalf, cy - outerHalf, cx + outerHalf, cy + outerHalf);

        const ringArea = Math.max(1, sq.area - inner.area);
        const ringMean = (sq.sum - inner.sum) / ringArea;
        const haloArea = Math.max(1, outer.area - sq.area);
        const haloMean = (outer.sum - sq.sum) / haloArea;

        const outerContrast = haloMean - ringMean;
        const innerContrast = inner.mean - ringMean;

        // Must be a clear dark square surrounded by brighter paper with a bright white center bullseye!
        if (outerContrast < 32 || innerContrast < 22 || ringMean > 145) {
          return -999;
        }
        // Favor balanced, sharp contrast on both inside & outside
        return outerContrast * 1.15 + innerContrast * 1.05 - Math.abs(haloMean - inner.mean) * 0.25;
      };

      const minDim = Math.min(W, H);
      // Candidate fiducial widths (45/800 = 5.6% when full-frame; smaller if zoomed out, larger if zoomed in)
      const candidateSizes = [
        Math.max(14, Math.round(minDim * 0.032)),
        Math.max(18, Math.round(minDim * 0.044)),
        Math.max(22, Math.round(minDim * 0.056)),
        Math.max(28, Math.round(minDim * 0.072)),
        Math.max(34, Math.round(minDim * 0.090))
      ];

      const searchCorner = (xStart, xEnd, yStart, yEnd) => {
        let best = { score: -999, x: 0, y: 0, sz: 0 };
        const step = Math.max(3, Math.round(minDim * 0.005));

        for (let sIdx = 0; sIdx < candidateSizes.length; sIdx++) {
          const sz = candidateSizes[sIdx];
          const margin = Math.ceil(sz * 0.72) + 1;
          const x0 = Math.max(margin, Math.round(xStart));
          const x1 = Math.min(W - margin, Math.round(xEnd));
          const y0 = Math.max(margin, Math.round(yStart));
          const y1 = Math.min(H - margin, Math.round(yEnd));

          for (let cy = y0; cy <= y1; cy += step) {
            for (let cx = x0; cx <= x1; cx += step) {
              const sc = scoreBullseyeAt(cx, cy, sz);
              if (sc > best.score) {
                best = { score: sc, x: cx, y: cy, sz };
              }
            }
          }
        }

        if (best.score < 55) return null;

        // Fine 1px refinement around best coarse match + slight size tuning
        let refined = { ...best };
        const szRange = [Math.max(12, best.sz - 4), best.sz, best.sz + 4];
        for (let si = 0; si < szRange.length; si++) {
          const sz = szRange[si];
          for (let dy = -step; dy <= step; dy++) {
            for (let dx = -step; dx <= step; dx++) {
              const cx = best.x + dx;
              const cy = best.y + dy;
              const sc = scoreBullseyeAt(cx, cy, sz);
              if (sc > refined.score) {
                refined = { score: sc, x: cx, y: cy, sz };
              }
            }
          }
        }

        // Sub-pixel centroid refinement on the dark ring pixels of the matched square
        const half = Math.round(refined.sz * 0.55);
        const rx0 = Math.max(0, refined.x - half);
        const rx1 = Math.min(W - 1, refined.x + half);
        const ry0 = Math.max(0, refined.y - half);
        const ry1 = Math.min(H - 1, refined.y + half);
        const localMean = rectSum(rx0, ry0, rx1, ry1).mean;
        const darkCut = localMean - 22;
        let sumX = 0;
        let sumY = 0;
        let cnt = 0;
        for (let py = ry0; py <= ry1; py++) {
          const off = py * W;
          for (let px = rx0; px <= rx1; px++) {
            if (gray[off + px] < darkCut) {
              sumX += px;
              sumY += py;
              cnt++;
            }
          }
        }
        if (cnt > 25) {
          refined.x = sumX / cnt;
          refined.y = sumY / cnt;
        }
        return refined;
      };

      // Search generous 42% corner regions so even zoomed-out or slightly off-center phone photos lock on!
      const qW = W * 0.42;
      const qH = H * 0.42;
      const tl = searchCorner(0, qW, 0, qH);
      const tr = searchCorner(W - qW, W, 0, qH);
      const bl = searchCorner(0, qW, H - qH, H);
      const br = searchCorner(W - qW, W, H - qH, H);

      if (!tl || !tr || !bl || !br) return null;

      // Geometric sanity validation (must form a proper non-collapsed sheet quad)
      const topW = tr.x - tl.x;
      const botW = br.x - bl.x;
      const leftH = bl.y - tl.y;
      const rightH = br.y - tr.y;
      if (topW < W * 0.25 || botW < W * 0.25 || leftH < H * 0.25 || rightH < H * 0.25) {
        return null;
      }
      const wRatio = Math.max(topW, botW) / Math.min(topW, botW);
      const hRatio = Math.max(leftH, rightH) / Math.min(leftH, rightH);
      if (wRatio > 1.65 || hRatio > 1.65) {
        return null;
      }

      const avgScore = (tl.score + tr.score + bl.score + br.score) / 4;
      return {
        corners: {
          tl: { x: tl.x, y: tl.y },
          tr: { x: tr.x, y: tr.y },
          bl: { x: bl.x, y: bl.y },
          br: { x: br.x, y: br.y }
        },
        quality: avgScore >= 130 ? 'High (4/4 Locked)' : 'Good (4/4 Locked)'
      };
    },

    // -------------------------------------------------------------
    // FAST TARGETED 4-CORNER BOX LOCK DETECTOR (FOR LIVE CAMERA VIEWFINDER)
    // -------------------------------------------------------------
    /**
     * Checks each of the 4 viewfinder corner target boxes independently.
     * Supports both crisp bullseyes and slightly soft camera frames via local adaptive contrast.
     */
    detectCornersNearGuides(gray, W, H, expectedNormalizedCorners) {
      const nc = expectedNormalizedCorners || {
        tl: { x: 42.5 / 800, y: 42.5 / 1100 },
        tr: { x: 757.5 / 800, y: 42.5 / 1100 },
        bl: { x: 42.5 / 800, y: 1057.5 / 1100 },
        br: { x: 757.5 / 800, y: 1057.5 / 1100 }
      };

      const stride = W + 1;
      const integral = new Int32Array(stride * (H + 1));
      for (let y = 0; y < H; y++) {
        let rowSum = 0;
        const gOff = y * W;
        const iOff = (y + 1) * stride;
        const prevOff = y * stride;
        for (let x = 0; x < W; x++) {
          rowSum += gray[gOff + x];
          integral[iOff + x + 1] = integral[prevOff + x + 1] + rowSum;
        }
      }

      const rectSum = (x0, y0, x1, y1) => {
        const ax = Math.max(0, Math.min(W, Math.round(x0)));
        const ay = Math.max(0, Math.min(H, Math.round(y0)));
        const bx = Math.max(ax, Math.min(W, Math.round(x1)));
        const by = Math.max(ay, Math.min(H, Math.round(y1)));
        const area = (bx - ax) * (by - ay);
        if (area <= 0) return { sum: 0, area: 0, mean: 255 };
        const sum =
          integral[by * stride + bx] -
          integral[ay * stride + bx] -
          integral[by * stride + ax] +
          integral[ay * stride + ax];
        return { sum, area, mean: sum / area };
      };

      // Expected fiducial width in pixels relative to guide span
      const spanW = Math.max(80, ((nc.tr.x - nc.tl.x) * W));
      const estSz = Math.max(10, Math.round((spanW / 0.89375) * (45 / 800)));
      const sizeList = [
        Math.max(10, Math.round(estSz * 0.78)),
        estSz,
        Math.max(12, Math.round(estSz * 1.22))
      ];
      const searchRadX = Math.max(18, Math.round(W * 0.105));
      const searchRadY = Math.max(18, Math.round(H * 0.085));
      const step = Math.max(2, Math.round(estSz * 0.14));

      const scoreBoxAt = (cx, cy, sz) => {
        const half = sz * 0.5;
        const innerHalf = sz * 0.15;
        const outerHalf = sz * 0.78;
        if (cx - outerHalf < 0 || cy - outerHalf < 0 || cx + outerHalf >= W || cy + outerHalf >= H) {
          return -999;
        }
        const inner = rectSum(cx - innerHalf, cy - innerHalf, cx + innerHalf, cy + innerHalf);
        const sq = rectSum(cx - half, cy - half, cx + half, cy + half);
        const outer = rectSum(cx - outerHalf, cy - outerHalf, cx + outerHalf, cy + outerHalf);

        const ringArea = Math.max(1, sq.area - inner.area);
        const ringMean = (sq.sum - inner.sum) / ringArea;
        const haloArea = Math.max(1, outer.area - sq.area);
        const haloMean = (outer.sum - sq.sum) / haloArea;

        const outerContrast = haloMean - ringMean;
        const innerContrast = inner.mean - ringMean;
        if (outerContrast < 26 || ringMean > 155) return -999;

        // Reward crisp white center bullseye when visible, while still locking on blurry phone frames!
        const bullseyeBonus = innerContrast > 12 ? innerContrast * 0.85 : 0;
        return outerContrast * 1.2 + bullseyeBonus;
      };

      const refineCorner = key => {
        const ex = nc[key].x * W;
        const ey = nc[key].y * H;
        let best = { score: -999, x: ex, y: ey, sz: estSz };

        for (let si = 0; si < sizeList.length; si++) {
          const sz = sizeList[si];
          const x0 = Math.max(Math.ceil(sz * 0.8), Math.round(ex - searchRadX));
          const x1 = Math.min(W - Math.ceil(sz * 0.8) - 1, Math.round(ex + searchRadX));
          const y0 = Math.max(Math.ceil(sz * 0.8), Math.round(ey - searchRadY));
          const y1 = Math.min(H - Math.ceil(sz * 0.8) - 1, Math.round(ey + searchRadY));
          for (let cy = y0; cy <= y1; cy += step) {
            for (let cx = x0; cx <= x1; cx += step) {
              const sc = scoreBoxAt(cx, cy, sz);
              if (sc > best.score) best = { score: sc, x: cx, y: cy, sz };
            }
          }
        }

        if (best.score < 38) {
          return { locked: false, x: ex, y: ey, score: 0 };
        }

        // Fine 1px refinement
        let ref = { ...best };
        for (let dy = -step; dy <= step; dy++) {
          for (let dx = -step; dx <= step; dx++) {
            const sc = scoreBoxAt(best.x + dx, best.y + dy, best.sz);
            if (sc > ref.score) ref = { score: sc, x: best.x + dx, y: best.y + dy, sz: best.sz };
          }
        }

        // Sub-pixel dark-square centroid refinement
        const half = Math.max(5, Math.round(ref.sz * 0.56));
        const rx0 = Math.max(0, ref.x - half);
        const rx1 = Math.min(W - 1, ref.x + half);
        const ry0 = Math.max(0, ref.y - half);
        const ry1 = Math.min(H - 1, ref.y + half);
        const localMean = rectSum(rx0, ry0, rx1, ry1).mean;
        const darkCut = localMean - 18;
        let sumX = 0;
        let sumY = 0;
        let cnt = 0;
        for (let py = ry0; py <= ry1; py++) {
          const off = py * W;
          for (let px = rx0; px <= rx1; px++) {
            if (gray[off + px] < darkCut) {
              sumX += px;
              sumY += py;
              cnt++;
            }
          }
        }
        if (cnt > 12) {
          ref.x = sumX / cnt;
          ref.y = sumY / cnt;
        }
        return { locked: true, x: ref.x, y: ref.y, score: ref.score };
      };

      const tl = refineCorner('tl');
      const tr = refineCorner('tr');
      const bl = refineCorner('bl');
      const br = refineCorner('br');

      const lockedFlags = { tl: tl.locked, tr: tr.locked, bl: bl.locked, br: br.locked };
      const lockedCount = (tl.locked ? 1 : 0) + (tr.locked ? 1 : 0) + (bl.locked ? 1 : 0) + (br.locked ? 1 : 0);

      // If 3 of 4 corners locked cleanly, mathematically infer the 4th corner via parallelogram projection!
      if (lockedCount === 3) {
        if (!tl.locked) { tl.x = tr.x + bl.x - br.x; tl.y = tr.y + bl.y - br.y; }
        else if (!tr.locked) { tr.x = tl.x + br.x - bl.x; tr.y = tl.y + br.y - bl.y; }
        else if (!bl.locked) { bl.x = tl.x + br.x - tr.x; bl.y = tl.y + br.y - tr.y; }
        else if (!br.locked) { br.x = tr.x + bl.x - tl.x; br.y = tr.y + bl.y - tl.y; }
      }

      return {
        lockedCount,
        lockedFlags,
        corners: {
          tl: { x: tl.x, y: tl.y },
          tr: { x: tr.x, y: tr.y },
          bl: { x: bl.x, y: bl.y },
          br: { x: br.x, y: br.y }
        }
      };
    },

    // -------------------------------------------------------------
    // BRIGHTNESS SAMPLING HELPER
    // -------------------------------------------------------------
    sampleAverageBrightness(ctx, cx, cy, radius) {
      const r = Math.max(3, Math.round(radius));
      const x = Math.max(0, Math.min(ctx.canvas.width - r * 2, Math.round(cx - r)));
      const y = Math.max(0, Math.min(ctx.canvas.height - r * 2, Math.round(cy - r)));
      const d = r * 2;

      try {
        const imgData = ctx.getImageData(x, y, d, d);
        const data = imgData.data;
        let sum = 0;
        let count = 0;
        const rSq = r * r;

        for (let py = 0; py < d; py++) {
          for (let px = 0; px < d; px++) {
            const dx = px - r;
            const dy = py - r;
            if (dx * dx + dy * dy <= rSq) {
              const idx = (py * d + px) * 4;
              sum += 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
              count++;
            }
          }
        }
        return count ? sum / count : 255;
      } catch (_) {
        return 255;
      }
    },

    // -------------------------------------------------------------
    // SYNTHETIC TEST SHEET GENERATOR (FOR INSTANT DEMO SCANNING!)
    // -------------------------------------------------------------
    /**
     * Creates a realistic scanned test sheet on canvas with simulated shading
     * so teachers can test the OMR engine immediately with 1 click.
     */
    generateSyntheticSheetImage(exam, learner = null, options = {}) {
      const templateId = exam.templateId || '20_ITEMS';
      const tmpl = this.TEMPLATES[templateId] || this.TEMPLATES['20_ITEMS'];
      const geom = this.getBubbleGeometry(templateId);

      const canvas = document.createElement('canvas');
      const W = 800;
      const H = 1100;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // 1. Paper background with subtle texture
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // 2. Draw printable SVG onto canvas using Blob/Image
      const svgString = this.generatePrintableSheetSvg({
        templateId: templateId,
        schoolName: exam.schoolName || 'BATASAN HILLS NATIONAL HIGH SCHOOL',
        examTitle: exam.title || '1st Quarter Summative Test in Science',
        teacherName: exam.teacherName || 'Teacher',
        subject: exam.subject || 'Science',
        sectionName: exam.sectionName || 'Grade 8 - Darwin',
        studentName: learner ? `${learner.lastName}, ${learner.firstName}` : 'Dela Cruz, Juan M.',
        studentLrn: learner ? learner.lrn : '136458120001'
      });

      return new Promise((resolve, reject) => {
        const img = new Image();
        const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString);

        img.onload = () => {
          ctx.drawImage(img, 0, 0, W, H);

          // 3. Simulate Student Shading Marks!
          // We'll shade answers with ~85% accuracy (mostly correct, a couple wrong/blank)
          const key = exam.answerKey || {};
          const choices = tmpl.choices;

          geom.bubbles.forEach(b => {
            const correctKey = (key[b.item] || 'A').toUpperCase();
            let shouldShade = false;

            // Seeded deterministic test pattern for demo:
            // Item 1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20 are correct
            // Item 4 and 12 are incorrect
            if (b.item === 4) {
              shouldShade = b.choice === (correctKey === 'A' ? 'B' : 'A');
            } else if (b.item === 12) {
              shouldShade = b.choice === (correctKey === 'C' ? 'D' : 'C');
            } else {
              shouldShade = b.choice === correctKey;
            }

            if (shouldShade) {
              const bx = b.u * W;
              const by = b.v * H;
              const r = 9 * (options.slightJitter ? 0.95 : 1);

              // Draw realistic graphite pencil shading
              ctx.save();
              ctx.fillStyle = '#18181B'; // Dark graphite
              ctx.beginPath();
              ctx.arc(
                bx + (Math.random() * 1.5 - 0.75),
                by + (Math.random() * 1.5 - 0.75),
                r * 0.88,
                0,
                Math.PI * 2
              );
              ctx.fill();

              // Pencil texture overlay
              ctx.fillStyle = '#27272A';
              ctx.beginPath();
              ctx.arc(bx, by, r * 0.65, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          });

          resolve(canvas);
        };
        img.onerror = err => reject(err);
        img.src = dataUrl;
      });
    },

    // -------------------------------------------------------------
    // DEPED MEAN PERCENTAGE SCORE (MPS) & ITEM ANALYSIS ENGINE
    // -------------------------------------------------------------
    /**
     * Computes comprehensive DepEd Item Analysis and MPS statistics for an exam.
     * @param {Object} exam - The exam object.
     * @param {Array} scans - Array of student scan records.
     * @returns {Object} Full analytics report.
     */
    computeExamAnalytics(exam, scans = []) {
      const tmpl = this.TEMPLATES[exam.templateId] || this.TEMPLATES['20_ITEMS'];
      const itemCount = tmpl.itemCount;
      const key = exam.answerKey || {};
      const validScans = (scans || []).filter(s => s && s.answers);
      const N = validScans.length;

      if (N === 0) {
        return {
          totalTakers: 0,
          hps: itemCount,
          highestScore: 0,
          lowestScore: 0,
          totalRawScores: 0,
          meanScore: 0,
          mpsPercent: 0,
          standardDeviation: 0,
          passingCount: 0,
          passingRate: 0,
          mastery: this.getDepedMasteryLevel(0),
          itemAnalysis: [],
          topMasteredItems: [],
          leastMasteredItems: [],
          genderStats: { maleAvg: 0, femaleAvg: 0 }
        };
      }

      // Collect raw scores
      const scores = validScans.map(s => Number(s.score) || 0);
      const totalRaw = scores.reduce((sum, sc) => sum + sc, 0);
      const highestScore = Math.max(...scores);
      const lowestScore = Math.min(...scores);
      const meanScore = Number((totalRaw / N).toFixed(2));
      const mpsPercent = Number(((meanScore / itemCount) * 100).toFixed(2));

      // Standard Deviation: sqrt( sum( (x - mean)^2 ) / N )
      const variance = scores.reduce((acc, sc) => acc + Math.pow(sc - meanScore, 2), 0) / N;
      const standardDeviation = Number(Math.sqrt(variance).toFixed(2));

      // Passing threshold (75% or 60% standard)
      const passingThreshold = Math.ceil(itemCount * 0.75);
      const passingCount = scores.filter(sc => sc >= passingThreshold).length;
      const passingRate = Number(((passingCount / N) * 100).toFixed(1));

      // Item-by-item analysis
      const itemAnalysis = [];
      const choicesList = tmpl.choices;

      for (let i = 1; i <= itemCount; i++) {
        const correctKey = (key[i] || '').toUpperCase();
        let correctCount = 0;
        const distractorCounts = {};
        choicesList.forEach(c => distractorCounts[c] = 0);
        distractorCounts['Blank'] = 0;
        distractorCounts['Multiple'] = 0;

        validScans.forEach(s => {
          const ans = (s.answers && s.answers[i]) ? s.answers[i] : '-';
          if (ans === correctKey) {
            correctCount++;
          }
          if (distractorCounts[ans] !== undefined) {
            distractorCounts[ans]++;
          } else if (ans === '-') {
            distractorCounts['Blank']++;
          } else if (ans === '*') {
            distractorCounts['Multiple']++;
          } else {
            distractorCounts['Blank']++;
          }
        });

        // Difficulty / Mastery index: p = (Correct / N) * 100%
        const pIndex = Number(((correctCount / N) * 100).toFixed(1));
        const itemMastery = this.getDepedMasteryLevel(pIndex);

        itemAnalysis.push({
          itemNumber: i,
          correctKey: correctKey,
          correctCount: correctCount,
          incorrectCount: N - correctCount,
          difficultyIndex: pIndex,
          masteryLevel: itemMastery.level,
          masteryBadge: itemMastery.badgeClass,
          masteryColor: itemMastery.color,
          distractors: distractorCounts
        });
      }

      // Identify Top 5 Most Mastered and Top 5 Least Mastered Competencies
      const sortedByMastery = [...itemAnalysis].sort((a, b) => b.difficultyIndex - a.difficultyIndex);
      const topMasteredItems = sortedByMastery.slice(0, 5);
      const leastMasteredItems = [...sortedByMastery].reverse().slice(0, 5);

      return {
        totalTakers: N,
        hps: itemCount,
        highestScore: highestScore,
        lowestScore: lowestScore,
        totalRawScores: totalRaw,
        meanScore: meanScore,
        mpsPercent: mpsPercent,
        standardDeviation: standardDeviation,
        passingCount: passingCount,
        passingRate: passingRate,
        mastery: this.getDepedMasteryLevel(mpsPercent),
        itemAnalysis: itemAnalysis,
        topMasteredItems: topMasteredItems,
        leastMasteredItems: leastMasteredItems
      };
    },

    // -------------------------------------------------------------
    // EXPORT OFFICIAL DEPED ITEM ANALYSIS & MPS REPORT (.XLSX)
    // -------------------------------------------------------------
    exportItemAnalysisExcel(exam, analytics, teacherProfile = {}) {
      if (typeof window.XLSX === 'undefined') {
        alert('SheetJS (XLSX) library is still initializing. Please try again in a second.');
        return;
      }

      const wb = window.XLSX.utils.book_new();
      const schoolName = teacherProfile.schoolName || 'DEPARTMENT OF EDUCATION';
      const teacherName = teacherProfile.name || 'Subject Teacher';
      const sectionName = exam.sectionName || 'Grade 8';
      const subject = exam.subject || 'All Subjects';

      // Sheet 1: DepEd Item Analysis & MPS Summary
      const summaryRows = [
        ['REPUBLIC OF THE PHILIPPINES'],
        ['DEPARTMENT OF EDUCATION'],
        [schoolName.toUpperCase()],
        ['OFFICIAL ITEM ANALYSIS & MEAN PERCENTAGE SCORE (MPS) REPORT'],
        [''],
        ['Teacher:', teacherName, 'Subject:', subject, 'Date Generated:', new Date().toLocaleDateString()],
        ['Grade & Section:', sectionName, 'Exam Title:', exam.title, 'Total Items (HPS):', analytics.hps],
        [''],
        ['=== DEPED MPS SUMMARY STATISTICAL METRICS ==='],
        ['Metric Description', 'DepEd Standard Value', 'Interpretation / Remarks'],
        ['Total Number of Test Takers (N)', analytics.totalTakers, 'Enrolled & Tested'],
        ['Highest Possible Score (HPS)', analytics.hps, `${analytics.hps} Items`],
        ['Highest Recorded Score (HS)', analytics.highestScore, 'Top Performing Score'],
        ['Lowest Recorded Score (LS)', analytics.lowestScore, 'Needs Remediation'],
        ['Sum of Raw Scores (∑X)', analytics.totalRawScores, 'Total Aggregate'],
        ['Mean Score (X̄)', analytics.meanScore, 'Average Raw Score'],
        ['MEAN PERCENTAGE SCORE (MPS %)', `${analytics.mpsPercent}%`, analytics.mastery.level.toUpperCase()],
        ['Standard Deviation (SD)', analytics.standardDeviation, 'Score Dispersion'],
        ['Passing Rate (Score >= 75%)', `${analytics.passingRate}%`, `${analytics.passingCount} of ${analytics.totalTakers} Passed`],
        ['DepEd Official Mastery Classification', analytics.mastery.level, analytics.mastery.description],
        [''],
        ['=== DETAILED ITEM ANALYSIS & DISTRACTOR MATRIX ==='],
        [
          'Item No.',
          'Key',
          'No. of Correct',
          'No. of Incorrect',
          '% Correct (Difficulty Index)',
          'DepEd Mastery Interpretation',
          'Option A',
          'Option B',
          'Option C',
          'Option D',
          'Blank / Invalid'
        ]
      ];

      (analytics.itemAnalysis || []).forEach(it => {
        summaryRows.push([
          it.itemNumber,
          it.correctKey,
          it.correctCount,
          it.incorrectCount,
          `${it.difficultyIndex}%`,
          it.masteryLevel,
          it.distractors['A'] || 0,
          it.distractors['B'] || 0,
          it.distractors['C'] || 0,
          it.distractors['D'] || 0,
          (it.distractors['Blank'] || 0) + (it.distractors['Multiple'] || 0)
        ]);
      });

      summaryRows.push(
        [''],
        ['Prepared by:', teacherName, '', 'Noted by:', 'School Head / Principal'],
        ['Date:', new Date().toLocaleDateString(), '', 'Date:', '']
      );

      const wsSummary = window.XLSX.utils.aoa_to_sheet(summaryRows);
      window.XLSX.utils.book_append_sheet(wb, wsSummary, 'DepEd Item Analysis & MPS');

      // Sheet 2: Scanned Learner Scores
      const scanRows = [
        ['SCANNED LEARNERS SCORE SHEET'],
        ['Exam:', exam.title],
        ['Section:', sectionName],
        [''],
        ['Rank', 'LRN', 'Learner Full Name', 'Raw Score', 'HPS', 'Percentage (%)', 'DepEd Status', 'Scan Date']
      ];

      const sortedScans = [...(exam.scans || [])].sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0));
      sortedScans.forEach((sc, idx) => {
        const passed = sc.score >= Math.ceil(analytics.hps * 0.75);
        scanRows.push([
          idx + 1,
          sc.lrn || '',
          sc.learnerName || `Learner #${idx + 1}`,
          sc.score,
          analytics.hps,
          `${sc.percentage}%`,
          passed ? 'PASSED (Mastered)' : 'DID NOT MEET EXPECTATIONS',
          sc.timestamp ? new Date(sc.timestamp).toLocaleString() : ''
        ]);
      });

      const wsScans = window.XLSX.utils.aoa_to_sheet(scanRows);
      window.XLSX.utils.book_append_sheet(wb, wsScans, 'Learners Raw Scores');

      // Download workbook
      const cleanFileName = `DepEd_MPS_Item_Analysis_${(subject || 'Exam').replace(/[^a-zA-Z0-9]/g, '_')}_${(sectionName || '').replace(/[^a-zA-Z0-9]/g, '_')}.xlsx`;
      window.XLSX.writeFile(wb, cleanFileName);
    },

    // -------------------------------------------------------------
    // SHEET EXPORT & DOWNLOAD UTILITIES (PDF, PNG, SVG, ZIP, CLEAN PRINT)
    // Solves browser print clipping by letting teachers download print-ready files!
    // -------------------------------------------------------------
    /**
     * Converts an SVG string into a high-resolution offscreen canvas (e.g. 1600x2200 for crisp 300 DPI Letter paper).
     */
    async renderSvgToCanvas(svgString, width = 1600, height = 2200) {
      return new Promise((resolve, reject) => {
        // 1. Sanitize any non-XML named HTML entities
        let cleanSvg = String(svgString || '')
          .replace(/&bull;/g, '&#8226;')
          .replace(/&mdash;/g, '&#8212;')
          .replace(/&ndash;/g, '&#8211;')
          .replace(/&nbsp;/g, '&#160;')
          .replace(/&copy;/g, '&#169;');

        // 2. Ensure explicit width and height attributes exist on the root <svg>
        if (!/<svg\b[^>]*\bwidth\s*=/i.test(cleanSvg)) {
          cleanSvg = cleanSvg.replace(/<svg\b([^>]*)>/i, '<svg$1 width="800" height="1100">');
        }

        const img = new Image();
        // 3. Use standard data URI for fast, synchronous, universal SVG decoding
        const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(cleanSvg);

        let resolved = false;

        img.onload = () => {
          if (resolved) return;
          resolved = true;
          img.onload = null;
          img.onerror = null;
          try {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas);
          } catch (e) {
            reject(new Error('Canvas rasterization failed: ' + (e.message || e)));
          }
        };

        img.onerror = () => {
          // If data URI failed, attempt Blob URL fallback
          try {
            const svgBlob = new Blob([cleanSvg], { type: 'image/svg+xml;charset=utf-8' });
            const blobUrl = URL.createObjectURL(svgBlob);
            const fallbackImg = new Image();

            fallbackImg.onload = () => {
              if (resolved) return;
              resolved = true;
              URL.revokeObjectURL(blobUrl);
              fallbackImg.onload = null;
              fallbackImg.onerror = null;
              try {
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, width, height);
                ctx.drawImage(fallbackImg, 0, 0, width, height);
                resolve(canvas);
              } catch (e) {
                reject(new Error('Canvas rasterization failed: ' + (e.message || e)));
              }
            };

            fallbackImg.onerror = () => {
              if (resolved) return;
              resolved = true;
              URL.revokeObjectURL(blobUrl);
              reject(new Error('Unable to render SVG onto Canvas. Please ensure browser permissions allow image rendering.'));
            };

            fallbackImg.src = blobUrl;
          } catch (blobErr) {
            if (resolved) return;
            resolved = true;
            reject(new Error('SVG processing failed: ' + (blobErr.message || blobErr)));
          }
        };

        img.src = dataUri;
      });
    },

    /**
     * Generates a standard PDF 1.4 binary Blob from an array of canvas elements.
     * Works 100% client-side with zero external dependencies.
     */
    createPdfBlobFromCanvasList(canvasList, pageWidthPts = 612, pageHeightPts = 792) {
      const encoder = new TextEncoder();
      const chunks = [];
      let totalLength = 0;
      const offsets = [];

      function pushString(str) {
        const bytes = encoder.encode(str);
        chunks.push(bytes);
        totalLength += bytes.length;
      }

      function pushBytes(bytes) {
        chunks.push(bytes);
        totalLength += bytes.length;
      }

      function recordObjectStart(objNum) {
        offsets[objNum] = totalLength;
        pushString(objNum + ' 0 obj\n');
      }

      function recordObjectEnd() {
        pushString('endobj\n');
      }

      // PDF 1.4 Header with binary comment
      pushString('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

      const pageCount = canvasList.length;
      let nextObjNum = 3;
      const pageObjectRefs = [];

      const pageItems = canvasList.map((cvs, idx) => {
        const imgObjNum = nextObjNum++;
        const contentObjNum = nextObjNum++;
        const pageObjNum = nextObjNum++;
        pageObjectRefs.push(pageObjNum);

        // Convert canvas to high quality JPEG data URL
        const dataUrl = cvs.toDataURL('image/jpeg', 0.93);
        const base64 = dataUrl.split('base64,')[1];
        const binaryStr = window.atob(base64);
        const imgBytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          imgBytes[i] = binaryStr.charCodeAt(i);
        }

        return {
          imgBytes,
          width: cvs.width || 1600,
          height: cvs.height || 2200,
          imgObjNum,
          contentObjNum,
          pageObjNum,
          imName: 'Im' + (idx + 1)
        };
      });

      // 1. Catalog Object
      recordObjectStart(1);
      pushString('<< /Type /Catalog /Pages 2 0 R >>\n');
      recordObjectEnd();

      // 2. Pages Object
      recordObjectStart(2);
      const kidsStr = pageObjectRefs.map(n => n + ' 0 R').join(' ');
      pushString('<< /Type /Pages /Kids [' + kidsStr + '] /Count ' + pageCount + ' >>\n');
      recordObjectEnd();

      // Write objects for each page
      pageItems.forEach(item => {
        // Image XObject
        recordObjectStart(item.imgObjNum);
        const imgDict = '<< /Type /XObject /Subtype /Image /Width ' + item.width + ' /Height ' + item.height + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + item.imgBytes.length + ' >>\nstream\n';
        pushString(imgDict);
        pushBytes(item.imgBytes);
        pushString('\nendstream\n');
        recordObjectEnd();

        // Content stream - Fit image into 8.5 x 11 inch page with 14pt margin (0.2in margin)
        const margin = 14;
        const availW = pageWidthPts - margin * 2;
        const availH = pageHeightPts - margin * 2;
        const imgAspect = item.width / item.height;
        const pageAspect = availW / availH;
        let drawW, drawH, drawX, drawY;

        if (imgAspect > pageAspect) {
          drawW = availW;
          drawH = availW / imgAspect;
          drawX = margin;
          drawY = margin + (availH - drawH) / 2;
        } else {
          drawH = availH;
          drawW = availH * imgAspect;
          drawX = margin + (availW - drawW) / 2;
          drawY = margin;
        }

        const streamContent = 'q\n' + drawW.toFixed(2) + ' 0 0 ' + drawH.toFixed(2) + ' ' + drawX.toFixed(2) + ' ' + drawY.toFixed(2) + ' cm\n/' + item.imName + ' Do\nQ\n';
        recordObjectStart(item.contentObjNum);
        const contentBytes = encoder.encode(streamContent);
        pushString('<< /Length ' + contentBytes.length + ' >>\nstream\n' + streamContent + 'endstream\n');
        recordObjectEnd();

        // Page Object
        recordObjectStart(item.pageObjNum);
        pushString('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pageWidthPts + ' ' + pageHeightPts + '] /Resources << /XObject << /' + item.imName + ' ' + item.imgObjNum + ' 0 R >> /ProcSet [/PDF /Text /ImageC] >> /Contents ' + item.contentObjNum + ' 0 R >>\n');
        recordObjectEnd();
      });

      // Cross-reference table (xref)
      const xrefOffset = totalLength;
      const totalObjects = nextObjNum;
      pushString('xref\n0 ' + totalObjects + '\n');
      pushString('0000000000 65535 f \n');
      for (let i = 1; i < totalObjects; i++) {
        const off = String(offsets[i] || 0).padStart(10, '0');
        pushString(off + ' 00000 n \n');
      }

      // Trailer
      pushString('trailer\n<< /Size ' + totalObjects + ' /Root 1 0 R >>\nstartxref\n' + xrefOffset + '\n%%EOF\n');

      // Assemble final Uint8Array
      const merged = new Uint8Array(totalLength);
      let pos = 0;
      for (const c of chunks) {
        merged.set(c, pos);
        pos += c.length;
      }

      return new Blob([merged], { type: 'application/pdf' });
    },

    /**
     * Triggers a browser download of a given Blob.
     */
    triggerDownload(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
    },

    /**
     * Download answer sheets as a print-ready PDF file (single or multi-page).
     */
    async downloadAnswerSheetsPdf(configs, filename = 'AnswerSheet.pdf', onProgress = null) {
      const configList = Array.isArray(configs) ? configs : [configs];
      const canvases = [];
      for (let i = 0; i < configList.length; i++) {
        if (onProgress) onProgress(i + 1, configList.length);
        const svgStr = this.generatePrintableSheetSvg(configList[i]);
        const cvs = await this.renderSvgToCanvas(svgStr, 1600, 2200);
        canvases.push(cvs);
      }
      const pdfBlob = this.createPdfBlobFromCanvasList(canvases);
      this.triggerDownload(pdfBlob, filename);
      return pdfBlob;
    },

    /**
     * Download answer sheet(s) as High-Res PNG or ZIP archive.
     */
    async downloadAnswerSheetsPng(configs, baseFilename = 'AnswerSheet', onProgress = null) {
      const configList = Array.isArray(configs) ? configs : [configs];

      // If single sheet, direct PNG download
      if (configList.length === 1) {
        const svgStr = this.generatePrintableSheetSvg(configList[0]);
        const cvs = await this.renderSvgToCanvas(svgStr, 1600, 2200);
        cvs.toBlob(blob => {
          this.triggerDownload(blob, `${baseFilename}.png`);
        }, 'image/png');
        return;
      }

      // If multiple sheets (roster), package into ZIP archive using JSZip
      if (!window.JSZip) {
        throw new Error('JSZip library is still loading. Please try again in a moment.');
      }
      const zip = new window.JSZip();
      for (let i = 0; i < configList.length; i++) {
        if (onProgress) onProgress(i + 1, configList.length);
        const cfg = configList[i];
        const svgStr = this.generatePrintableSheetSvg(cfg);
        const cvs = await this.renderSvgToCanvas(svgStr, 1600, 2200);
        const dataUrl = cvs.toDataURL('image/png');
        const b64 = dataUrl.split('base64,')[1];
        const padIndex = String(i + 1).padStart(2, '0');
        const studentClean = (cfg.studentName || `Sheet_${i + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_');
        zip.file(`${padIndex}_${studentClean}.png`, b64, { base64: true });
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      this.triggerDownload(zipBlob, `${baseFilename}.zip`);
      return zipBlob;
    },

    /**
     * Download raw SVG vector sheet.
     */
    downloadAnswerSheetSvg(config, filename = 'AnswerSheet.svg') {
      const svgStr = this.generatePrintableSheetSvg(config);
      const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      this.triggerDownload(blob, filename);
    },

    /**
     * Opens a clean print popup window that is 100% free of app stylesheets,
     * ensuring full-page portrait printing with zero cut-off.
     */
    openCleanPrintWindow(configs, title = "JalNHS Teachers' Space - Yes-Assess Answer Sheets") {
      const configList = Array.isArray(configs) ? configs : [configs];
      const svgs = configList.map(cfg => this.generatePrintableSheetSvg(cfg));

      const printWin = window.open('', '_blank', 'width=950,height=1000,menubar=no,toolbar=no,location=no,status=no');
      if (!printWin) {
        alert('Popup blocker prevented opening the print window. Please allow popups or use "Download PDF" instead.');
        return;
      }

      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${this.escapeXml(title)}</title>
  <style>
    @page {
      size: portrait letter;
      margin: 0.25in;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #525659;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    }
    .print-bar {
      position: sticky;
      top: 0;
      background: #1E293B;
      color: #fff;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      z-index: 100;
    }
    .print-btn {
      background: #EC4899;
      color: #fff;
      border: none;
      border-radius: 8px;
      padding: 9px 20px;
      font-weight: 800;
      font-size: 14px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 2px 8px rgba(236,72,153,0.4);
    }
    .print-btn:hover {
      background: #DB2777;
    }
    .close-btn {
      background: #334155;
      color: #CBD5E1;
      border: none;
      border-radius: 8px;
      padding: 9px 16px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
    .close-btn:hover {
      background: #475569;
      color: #fff;
    }
    .sheets-stream {
      padding: 24px 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
    }
    .sheet-page {
      background: #fff;
      width: 8.5in;
      height: 11in;
      box-shadow: 0 8px 24px rgba(0,0,0,0.3);
      padding: 0.25in;
      display: flex;
      align-items: center;
      justify-content: center;
      page-break-after: always;
      break-after: page;
      page-break-inside: avoid;
      break-inside: avoid;
    }
    .sheet-page:last-child {
      page-break-after: auto;
      break-after: auto;
    }
    .sheet-page svg {
      width: 100%;
      height: 100%;
      display: block;
    }
    @media print {
      html, body {
        background: #fff !important;
      }
      .no-print {
        display: none !important;
      }
      .sheets-stream {
        padding: 0 !important;
        gap: 0 !important;
      }
      .sheet-page {
        width: 100% !important;
        height: 100% !important;
        max-width: none !important;
        max-height: none !important;
        box-shadow: none !important;
        padding: 0 !important;
        margin: 0 !important;
      }
    }
  </style>
</head>
<body>
  <div class="print-bar no-print">
    <div>
      <strong style="font-size:15px;">📄 ${this.escapeXml(title)}</strong>
      <span style="font-size:12px;color:#94A3B8;margin-left:12px;">${configList.length} Sheet${configList.length > 1 ? 's' : ''} &#8226; DepEd Portrait Letter Standard</span>
    </div>
    <div style="display:flex;gap:10px;">
      <button class="print-btn" onclick="window.print()">🖨️ Print All Sheets (Full Page)</button>
      <button class="close-btn" onclick="window.close()">✕ Close</button>
    </div>
  </div>
  <div class="sheets-stream">
    ${svgs.map(s => `<div class="sheet-page">${s}</div>`).join('')}
  </div>
</body>
</html>`;

      printWin.document.open();
      printWin.document.write(html);
      printWin.document.close();
    },

    // -------------------------------------------------------------
    // UTILITY: ESCAPE XML / HTML
    // -------------------------------------------------------------
    escapeXml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
    }
  };

  // Attach to global window
  window.OMRScanner = OMRScanner;

})(typeof window !== 'undefined' ? window : this);
