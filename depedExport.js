// =========================================================================
// ClassCraft PH — Official DepEd SF1 & SF2 Template Exporter (.xlsx)
// Uses lossless OpenXML patching via JSZip so 100% of DepEd seals/logos,
// cell borders, fonts, alignments, and print setups remain untouched!
// =========================================================================

window.DepEdTemplateExporter = {
  SF2_DAY_COLS: [
    // Week 1 (M, T, W, TH, F, S)
    'H', 'J', 'K', 'L', 'M', 'N',
    // Week 2 (M, T, W, TH, F, S)
    'P', 'Q', 'R', 'S', 'T', 'V',
    // Week 3 (M, T, W, TH, F, S)
    'W', 'Y', 'AA', 'AC', 'AD', 'AE',
    // Week 4 (M, T, W, TH, F, S)
    'AG', 'AH', 'AK', 'AL', 'AM', 'AN',
    // Week 5 (M, T, W, TH, F, S)
    'AP', 'AQ', 'AR', 'AS', 'AU', 'AX'
  ],

  escapeXml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  },

  // Set a single cell value inside sheet1.xml while preserving its exact s="..." style attribute
  setXmlCell(xml, cellRef, value, type = 's') {
    const re = new RegExp(`<c r="${cellRef}"([^/>]*)(?:/>|>[\\s\\S]*?<\\/c>)`);
    return xml.replace(re, (match, attrs) => {
      const styleMatch = attrs.match(/\bs="(\d+)"/);
      const styleAttr = styleMatch ? ` s="${styleMatch[1]}"` : '';
      if (value === '' || value === null || value === undefined) {
        return `<c r="${cellRef}"${styleAttr}/>`;
      }
      if (type === 'n' && !isNaN(Number(value))) {
        return `<c r="${cellRef}"${styleAttr}><v>${Number(value)}</v></c>`;
      }
      return `<c r="${cellRef}"${styleAttr} t="inlineStr"><is><t>${this.escapeXml(value)}</t></is></c>`;
    });
  },

  colLettersToIndex(letters) {
    let n = 0;
    for (let i = 0; i < letters.length; i++) {
      n = n * 26 + (letters.charCodeAt(i) - 64);
    }
    return n;
  },

  // Set a cell value inside sheet XML; if the <c> tag does not yet exist in <row>, insert it in column order
  upsertXmlCell(xml, cellRef, value, type = 's', defaultStyle = '') {
    const existsRe = new RegExp(`<c r="${cellRef}"(?:/>|>[\\s\\S]*?</c>)`);
    if (existsRe.test(xml)) {
      return this.setXmlCell(xml, cellRef, value, type);
    }
    if (value === '' || value === null || value === undefined) {
      return xml;
    }
    const m = cellRef.match(/^([A-Z]+)(\d+)$/);
    if (!m) return xml;
    const [, targetCol, rowNum] = m;
    const targetIdx = this.colLettersToIndex(targetCol);
    const styleAttr = defaultStyle !== '' ? ` s="${defaultStyle}"` : '';
    const newCell =
      type === 'n' && !isNaN(Number(value))
        ? `<c r="${cellRef}"${styleAttr}><v>${Number(value)}</v></c>`
        : `<c r="${cellRef}"${styleAttr} t="inlineStr"><is><t>${this.escapeXml(value)}</t></is></c>`;

    const rowRe = new RegExp(`(<row r="${rowNum}"[^>]*>)([\\s\\S]*?)(</row>)`);
    return xml.replace(rowRe, (full, openTag, inner, closeTag) => {
      const cellRe = /<c r="([A-Z]+)\d+"/g;
      let match;
      let insertPos = inner.length;
      while ((match = cellRe.exec(inner)) !== null) {
        if (this.colLettersToIndex(match[1]) > targetIdx) {
          insertPos = match.index;
          break;
        }
      }
      return openTag + inner.slice(0, insertPos) + newCell + inner.slice(insertPos) + closeTag;
    });
  },

  // Build a Learner Row XML (<row r="R" ...>) for SF1 using exact template styles
  buildSf1LearnerRowXml(r) {
    return (
      `<row r="${r}" spans="1:62" ht="28.05" customHeight="1">` +
      `<c r="A${r}" s="66"/><c r="B${r}" s="67"/>` +
      `<c r="C${r}" s="47"/><c r="D${r}" s="48"/><c r="E${r}" s="48"/><c r="F${r}" s="48"/><c r="G${r}" s="48"/><c r="H${r}" s="48"/><c r="I${r}" s="48"/><c r="J${r}" s="49"/>` +
      `<c r="K${r}" s="2"/>` +
      `<c r="L${r}" s="68"/><c r="M${r}" s="69"/><c r="N${r}" s="70"/>` +
      `<c r="O${r}" s="63"/><c r="P${r}" s="64"/>` +
      `<c r="Q${r}" s="47"/><c r="R${r}" s="48"/><c r="S${r}" s="48"/><c r="T${r}" s="49"/>` +
      `<c r="U${r}" s="47"/><c r="V${r}" s="48"/><c r="W${r}" s="48"/><c r="X${r}" s="48"/><c r="Y${r}" s="49"/>` +
      `<c r="Z${r}" s="47"/><c r="AA${r}" s="48"/><c r="AB${r}" s="48"/><c r="AC${r}" s="48"/><c r="AD${r}" s="49"/>` +
      `<c r="AE${r}" s="47"/><c r="AF${r}" s="49"/>` +
      `<c r="AG${r}" s="47"/><c r="AH${r}" s="48"/><c r="AI${r}" s="48"/><c r="AJ${r}" s="49"/>` +
      `<c r="AK${r}" s="47"/><c r="AL${r}" s="48"/><c r="AM${r}" s="48"/><c r="AN${r}" s="48"/><c r="AO${r}" s="49"/>` +
      `<c r="AP${r}" s="47"/><c r="AQ${r}" s="49"/>` +
      `<c r="AR${r}" s="47"/><c r="AS${r}" s="48"/><c r="AT${r}" s="48"/><c r="AU${r}" s="49"/>` +
      `<c r="AV${r}" s="47"/><c r="AW${r}" s="49"/>` +
      `<c r="AX${r}" s="60"/><c r="AY${r}" s="61"/><c r="AZ${r}" s="62"/>` +
      `<c r="BA${r}" s="63"/><c r="BB${r}" s="64"/>` +
      `<c r="BC${r}" s="63"/><c r="BD${r}" s="65"/><c r="BE${r}" s="65"/><c r="BF${r}" s="65"/><c r="BG${r}" s="65"/><c r="BH${r}" s="65"/><c r="BI${r}" s="65"/><c r="BJ${r}" s="64"/>` +
      `</row>`
    );
  },

  // Build a Subtotal Row XML (<row r="R" ...>) for SF1 using exact template styles
  buildSf1TotalRowXml(r) {
    const midCols = [
      'D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z',
      'AA','AB','AC','AD','AE','AF','AG','AH','AI','AJ','AK','AL','AM','AN','AO','AP','AQ','AR','AS','AT','AU','AV','AW','AX','AY','AZ',
      'BA','BB','BC','BD','BE','BF','BG','BH','BI'
    ];
    return (
      `<row r="${r}" spans="1:62" ht="19.95" customHeight="1">` +
      `<c r="A${r}" s="45"/><c r="B${r}" s="46"/><c r="C${r}" s="47"/>` +
      midCols.map(c => `<c r="${c}${r}" s="48"/>`).join('') +
      `<c r="BJ${r}" s="49"/></row>`
    );
  },

  buildSf1LearnerRowMerges(r) {
    const pairs = [
      ['A','B'], ['C','J'], ['L','N'], ['O','P'], ['Q','T'], ['U','Y'],
      ['Z','AD'], ['AE','AF'], ['AG','AJ'], ['AK','AO'], ['AP','AQ'],
      ['AR','AU'], ['AV','AW'], ['AX','AZ'], ['BA','BB'], ['BC','BJ']
    ];
    return pairs.map(([c1, c2]) => `<mergeCell ref="${c1}${r}:${c2}${r}"/>`).join('');
  },

  buildSf1TotalRowMerges(r) {
    return `<mergeCell ref="A${r}:B${r}"/><mergeCell ref="C${r}:BJ${r}"/>`;
  },

  // Populate SF1 xml string from section & teacherProfile
  populateSf1Xml(xml, section, teacherProfile, males, females) {
    const prof = teacherProfile || {};
    const sec = section || {};
    const keyStage = window.getSectionKeyStage ? window.getSectionKeyStage(sec) : 'ks3';
    const isShs = keyStage === 'ks4';

    // Determine where the Male Subtotal row goes between Row 20 and Row 60
    const maxFemaleStart = Math.max(21, 60 - Math.max(females.length, 1));
    const maleTotalRow = Math.min(maxFemaleStart, Math.max(31, 20 + males.length));

    // Rebuild rows 20..60 and their merges cleanly so any class size works seamlessly
    const startRow20Idx = xml.indexOf('<row r="20"');
    const endRow60Idx = xml.indexOf('</row>', xml.indexOf('<row r="60"')) + 6;
    if (startRow20Idx !== -1 && endRow60Idx > startRow20Idx) {
      let rowsXml = '';
      for (let r = 20; r <= 60; r++) {
        if (r === maleTotalRow) {
          rowsXml += this.buildSf1TotalRowXml(r);
        } else {
          rowsXml += this.buildSf1LearnerRowXml(r);
        }
      }
      xml = xml.slice(0, startRow20Idx) + rowsXml + xml.slice(endRow60Idx);
    }

    // Update <mergeCells> for rows 20..60
    xml = xml.replace(/<mergeCells count="\d+">([\s\S]*?)<\/mergeCells>/, (full, inner) => {
      // Keep all merges NOT in rows 20..60
      const kept = [];
      const reMerge = /<mergeCell ref="([A-Z]+)(\d+):([A-Z]+)(\d+)"\/>/g;
      let m;
      while ((m = reMerge.exec(inner)) !== null) {
        const r1 = Number(m[2]);
        const r2 = Number(m[4]);
        if (r1 >= 20 && r2 <= 60) continue;
        kept.push(m[0]);
      }
      let dynamicMerges = '';
      for (let r = 20; r <= 60; r++) {
        if (r === maleTotalRow) {
          dynamicMerges += this.buildSf1TotalRowMerges(r);
        } else {
          dynamicMerges += this.buildSf1LearnerRowMerges(r);
        }
      }
      const allMerges = kept.join('') + dynamicMerges;
      const newCount = (allMerges.match(/<mergeCell /g) || []).length;
      return `<mergeCells count="${newCount}">${allMerges}</mergeCells>`;
    });

    // 1. Header Adaptation for Key Stages 1-3 vs Key Stage 4 (SHS)
    if (isShs) {
      xml = this.setXmlCell(xml, 'H3', 'School Form 1 School Register for Senior High School (SF1-SHS)', 's');
      xml = this.setXmlCell(xml, 'G9', 'Semester', 's');
      xml = this.setXmlCell(xml, 'I9', sec.semester || 'First Semester', 's');
      xml = this.setXmlCell(xml, 'AL10', 'Track and Strand', 's');
      xml = this.setXmlCell(xml, 'AQ11', sec.trackStrand || 'Academic Track - STEM', 's');
      xml = this.setXmlCell(xml, 'P15', 'Course (for TVL only)', 's');
      xml = this.setXmlCell(xml, 'T16', sec.tvlCourse || '', 's');
    } else {
      const ksMeta = (window.KEY_STAGES && window.KEY_STAGES[keyStage]) || { shortLabel: 'Basic Education' };
      xml = this.setXmlCell(xml, 'H3', `School Form 1 (SF 1) School Register — ${ksMeta.shortLabel}`, 's');
      xml = this.setXmlCell(xml, 'G9', 'Key Stage', 's');
      xml = this.setXmlCell(xml, 'I9', ksMeta.shortLabel || 'K to 12', 's');
      xml = this.setXmlCell(xml, 'AL10', 'Curriculum / Program', 's');
      xml = this.setXmlCell(xml, 'AQ11', sec.trackStrand || 'MATATAG / K to 12 Basic Education', 's');
      xml = this.setXmlCell(xml, 'P15', 'Class Adviser', 's');
      xml = this.setXmlCell(xml, 'T16', prof.name || '', 's');
      xml = this.setXmlCell(xml, 'AC64', 'Beginning of\nSchool Year', 's');
      xml = this.setXmlCell(xml, 'AF64', 'End of\nSchool Year', 's');
      xml = this.setXmlCell(xml, 'AM71', 'Beginning of School Year Date:', 's');
      xml = this.setXmlCell(xml, 'AY70', 'End of School Year Date:', 's');
    }

    // 2. Common School & Section Headers
    xml = this.setXmlCell(xml, 'I5', prof.schoolName || 'Mabini National High School', 's');
    xml = this.setXmlCell(xml, 'S5', prof.schoolId || '305412', 's');
    xml = this.setXmlCell(xml, 'AA5', prof.district || 'District I', 's');
    xml = this.setXmlCell(xml, 'AO6', prof.division || 'Schools Division Office', 's');
    xml = this.setXmlCell(xml, 'AW6', prof.region || 'Region', 's');
    xml = this.setXmlCell(xml, 'S9', sec.schoolYear || prof.schoolYear || '2026-2027', 's');
    xml = this.setXmlCell(xml, 'AD9', sec.gradeLevel || 'Grade 7', 's');
    xml = this.setXmlCell(xml, 'I16', sec.name || '', 's');

    // Helper to write a learner into row R
    const writeLearnerRow = (r, l) => {
      const midPart = l.middleName
        ? `, ${l.middleName}`
        : l.middleInitial
        ? `, ${l.middleInitial}.`
        : '';
      const extPart = l.nameExt ? `, ${l.nameExt}` : '';
      const formattedName = `${l.lastName || ''}, ${l.firstName || ''}${extPart}${midPart}`;

      xml = this.setXmlCell(xml, `A${r}`, l.lrn || '', 's');
      xml = this.setXmlCell(xml, `C${r}`, formattedName, 's');
      xml = this.setXmlCell(xml, `K${r}`, l.gender === 'Female' ? 'F' : 'M', 's');
      xml = this.setXmlCell(xml, `L${r}`, l.birthDate || '06/15/2012', 's');
      xml = this.setXmlCell(xml, `O${r}`, l.age !== undefined && l.age !== '' ? l.age : 14, 'n');
      xml = this.setXmlCell(xml, `Q${r}`, l.religion || 'Roman Catholic', 's');
      xml = this.setXmlCell(xml, `U${r}`, l.addressStreet || 'Purok 1, Poblacion', 's');
      xml = this.setXmlCell(xml, `Z${r}`, l.addressBrgy || 'San Isidro', 's');
      xml = this.setXmlCell(xml, `AE${r}`, l.addressCity || (prof.division || 'City/Municipality'), 's');
      xml = this.setXmlCell(xml, `AG${r}`, l.addressProvince || (prof.region || 'Metro Manila'), 's');
      xml = this.setXmlCell(xml, `AK${r}`, l.fatherName || `${l.lastName || ''}, Roberto`, 's');
      xml = this.setXmlCell(xml, `AP${r}`, l.motherName || `Santos, Maria`, 's');
      xml = this.setXmlCell(xml, `AR${r}`, l.guardianName || '', 's');
      xml = this.setXmlCell(xml, `AV${r}`, l.guardianRelation || 'Parent', 's');
      xml = this.setXmlCell(xml, `AX${r}`, l.contactNumber || '0917-000-0000', 's');
      xml = this.setXmlCell(xml, `BA${r}`, l.learningModality || 'Face to Face', 's');
      xml = this.setXmlCell(xml, `BC${r}`, l.sf1Remarks || '', 's');
    };

    // 3. Write Male Learners
    males.slice(0, maleTotalRow - 20).forEach((l, idx) => {
      writeLearnerRow(20 + idx, l);
    });

    // Male Subtotal Row
    xml = this.setXmlCell(xml, `A${maleTotalRow}`, males.length, 'n');
    xml = this.setXmlCell(xml, `C${maleTotalRow}`, '<=== TOTAL MALE', 's');

    // 4. Write Female Learners
    const femaleStartRow = maleTotalRow + 1;
    females.slice(0, 61 - femaleStartRow).forEach((l, idx) => {
      writeLearnerRow(femaleStartRow + idx, l);
    });

    // Female Subtotal & Combined Rows (Rows 61 and 62)
    xml = this.setXmlCell(xml, 'A61', females.length, 'n');
    xml = this.setXmlCell(xml, 'C61', '<=== TOTAL FEMALE', 's');
    xml = this.setXmlCell(xml, 'A62', males.length + females.length, 'n');
    xml = this.setXmlCell(xml, 'C62', '<=== COMBINED', 's');

    // 5. Summary Registration Table & Adviser Signature
    xml = this.setXmlCell(xml, 'AC66', males.length, 'n');
    xml = this.setXmlCell(xml, 'AF66', males.length, 'n');
    xml = this.setXmlCell(xml, 'AC69', females.length, 'n');
    xml = this.setXmlCell(xml, 'AF69', females.length, 'n');
    xml = this.setXmlCell(xml, 'AC72', males.length + females.length, 'n');
    xml = this.setXmlCell(xml, 'AF72', males.length + females.length, 'n');
    xml = this.setXmlCell(xml, 'AM65', (prof.name || 'Class Adviser').toUpperCase(), 's');

    const todayStr = new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    xml = this.setXmlCell(xml, 'A75', `Generated on: ${todayStr} via JalNHS Teachers' Space`, 's');

    return xml;
  },

  // Populate Official JHS / Key Stage 3 SF1 xml (templates/SF1_JHS_Official_Template.xlsx)
  populateJhsSf1Xml(xml, section, teacherProfile, males, females) {
    const prof = teacherProfile || {};
    const sec = section || {};

    const shortSection =
      String(sec.name || '')
        .replace(/^Grade\s*\d+\s*[-–—:]?\s*/i, '')
        .replace(/^Kinder\s*[-–—:]?\s*/i, '')
        .trim() || String(sec.name || '');

    // 1. Official JHS SF1 Header Box Cells (Row 4 & Row 6)
    const schoolIdVal = prof.schoolId || '304687';
    xml = this.setXmlCell(xml, 'H4', schoolIdVal, !isNaN(Number(schoolIdVal)) ? 'n' : 's');
    xml = this.setXmlCell(xml, 'N4', prof.division || 'Agusan del Norte', 's');
    xml = this.setXmlCell(xml, 'U4', prof.district || 'Kitcharao District', 's');

    xml = this.setXmlCell(xml, 'F6', prof.schoolName || 'Jaliobong National High School', 's');
    xml = this.setXmlCell(xml, 'P6', sec.schoolYear || prof.schoolYear || '2026-2027', 's');
    xml = this.setXmlCell(xml, 'U6', sec.gradeLevel || 'Grade 7', 's');
    xml = this.setXmlCell(xml, 'X6', shortSection, 's');

    // 2. Write Male + Female Learners into Rows 10..58 (49 formatted template slots)
    const combinedLearners = [...males, ...females].slice(0, 49);
    const valUpdates = {};
    const jhsClearCols = ['B', 'C', 'G', 'H', 'I', 'J', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'T', 'V', 'X', 'Y', 'Z', 'AA'];

    for (let idx = 0; idx < 49; idx++) {
      const r = 10 + idx;
      const l = combinedLearners[idx];
      if (!l) {
        jhsClearCols.forEach(col => {
          valUpdates[`${col}${r}`] = { val: '', type: 's' };
        });
        continue;
      }

      const midPart = l.middleName
        ? `, ${l.middleName}`
        : l.middleInitial
        ? `, ${l.middleInitial}.`
        : '';
      const extPart = l.nameExt ? `, ${l.nameExt}` : '';
      const formattedName = `${l.lastName || ''}, ${l.firstName || ''}${extPart}${midPart}`;

      valUpdates[`B${r}`] = { val: l.lrn || '', type: 's' };
      valUpdates[`C${r}`] = { val: formattedName, type: 's' };
      valUpdates[`G${r}`] = { val: l.gender === 'Female' ? 'F' : 'M', type: 's' };
      valUpdates[`H${r}`] = { val: l.birthDate || '06/15/2013', type: 's' };
      valUpdates[`I${r}`] = {
        val: l.age !== undefined && l.age !== '' && !isNaN(Number(l.age)) ? Number(l.age) : 13,
        type: 'n'
      };
      valUpdates[`J${r}`] = { val: l.birthPlace || l.addressProvince || prof.division || '', type: 's' };
      valUpdates[`L${r}`] = { val: l.motherTongue || '', type: 's' };
      valUpdates[`M${r}`] = { val: l.ethnicGroup || '', type: 's' };
      valUpdates[`N${r}`] = { val: l.religion || 'Roman Catholic', type: 's' };
      valUpdates[`O${r}`] = { val: l.addressStreet || 'Purok 1, Poblacion', type: 's' };
      valUpdates[`P${r}`] = { val: l.addressBrgy || 'Jaliobong', type: 's' };
      valUpdates[`Q${r}`] = { val: l.addressCity || prof.division || 'Kitcharao', type: 's' };
      valUpdates[`R${r}`] = { val: l.addressProvince || prof.region || 'Agusan del Norte', type: 's' };
      valUpdates[`T${r}`] = { val: l.fatherName || '', type: 's' };
      valUpdates[`V${r}`] = { val: l.motherName || '', type: 's' };
      valUpdates[`X${r}`] = { val: l.guardianName || '', type: 's' };
      valUpdates[`Y${r}`] = { val: l.guardianRelation || 'Parent', type: 's' };
      valUpdates[`Z${r}`] = { val: l.contactNumber || '', type: 's' };
      valUpdates[`AA${r}`] = { val: l.sf1Remarks || '', type: 's' };
    }

    xml = this.batchPatchXmlCells(xml, valUpdates, {});

    // 3. Summary Registration Table & Signatories (Rows 61-63)
    const maleCount = males.length;
    const femaleCount = females.length;
    const totalCount = maleCount + femaleCount;

    xml = this.setXmlCell(xml, 'T61', maleCount, 'n');
    xml = this.setXmlCell(xml, 'U61', maleCount, 'n');
    xml = this.setXmlCell(xml, 'T62', femaleCount, 'n');
    xml = this.setXmlCell(xml, 'U62', femaleCount, 'n');
    xml = this.setXmlCell(xml, 'T63', totalCount, 'n');
    xml = this.setXmlCell(xml, 'U63', totalCount, 'n');

    xml = this.upsertXmlCell(xml, 'W61', (prof.name || sec.adviserName || 'Class Adviser').toUpperCase(), 's', '114');
    if (prof.schoolHead) {
      xml = this.upsertXmlCell(xml, 'Z61', String(prof.schoolHead).toUpperCase(), 's', '114');
    }

    return xml;
  },

  // Populate SF2 xml string from section, attendance, monthPrefix, and teacherProfile
  populateSf2Xml(xml, section, teacherProfile, males, females, monthPrefix, secAttendance) {
    const prof = teacherProfile || {};
    const sec = section || {};
    const [yearNum, monthNum] = monthPrefix.split('-').map(Number);
    const monthDateObj = new Date(yearNum || 2026, (monthNum || 11) - 1, 1);
    const monthName = monthDateObj.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
    const shortMonthName = monthDateObj.toLocaleDateString('en-US', { month: 'long' }).toUpperCase();

    // 1. Header Cells
    xml = this.setXmlCell(xml, 'H4', prof.schoolId || '305412', 's');
    xml = this.setXmlCell(xml, 'O4', sec.schoolYear || prof.schoolYear || '2026-2027', 's');
    xml = this.setXmlCell(xml, 'AF4', monthName, 's');
    xml = this.setXmlCell(xml, 'H5', prof.schoolName || 'Mabini National High School', 's');
    xml = this.setXmlCell(xml, 'AF5', sec.gradeLevel || 'Grade 7', 's');
    xml = this.setXmlCell(xml, 'AZ5', sec.name || '', 's');

    // 2. Map dates of the month into the 30 M/T/W/TH/F/S columns
    const recordedDates = Object.keys(secAttendance || {})
      .filter(d => d.startsWith(monthPrefix) && Object.keys(secAttendance[d] || {}).length > 0)
      .sort();

    // Clear all 30 date headers on Row 7 first
    this.SF2_DAY_COLS.forEach(col => {
      xml = this.setXmlCell(xml, `${col}7`, '', 's');
    });

    // Assign each recorded date (and calendar weekdays) to a slot 0..29
    const slotToDate = {};
    const usedSlots = new Set();

    // First map recorded dates so every recorded day is guaranteed a column
    recordedDates.forEach((dateStr, idx) => {
      const dt = new Date(dateStr + 'T12:00:00');
      const dayOfMonth = dt.getDate();
      let dow = dt.getDay(); // 0=Sun, 1=Mon..6=Sat
      if (dow === 0) dow = 6; // Put Sunday in Saturday slot if logged
      const weekIdx = Math.min(4, Math.floor((dayOfMonth - 1) / 7));
      let slotIdx = weekIdx * 6 + (dow - 1);
      while (usedSlots.has(slotIdx) && slotIdx < 29) slotIdx++;
      if (usedSlots.has(slotIdx)) slotIdx = idx % 30;
      usedSlots.add(slotIdx);
      slotToDate[slotIdx] = { dateStr, dayNum: dayOfMonth };
    });

    // Write day numbers in Row 7 for active slots
    Object.keys(slotToDate).forEach(sIdx => {
      const col = this.SF2_DAY_COLS[Number(sIdx)];
      const info = slotToDate[sIdx];
      if (col && info) {
        xml = this.setXmlCell(xml, `${col}7`, info.dayNum, 'n');
      }
    });

    // 3. Clear & Populate Male Learners (Rows 9 to 37)
    const dailyMalePresent = {};
    const dailyFemalePresent = {};
    Object.keys(slotToDate).forEach(sIdx => {
      dailyMalePresent[sIdx] = 0;
      dailyFemalePresent[sIdx] = 0;
    });

    let totalMaleAbsentMonth = 0;
    let totalMalePresentMonth = 0;
    let maleConsec5 = 0;

    for (let i = 0; i < 29; i++) {
      const r = 9 + i;
      const l = males[i];
      if (!l) {
        xml = this.setXmlCell(xml, `A${r}`, '', 's');
        xml = this.setXmlCell(xml, `C${r}`, '', 's');
        this.SF2_DAY_COLS.forEach(col => {
          xml = this.setXmlCell(xml, `${col}${r}`, '', 's');
        });
        xml = this.setXmlCell(xml, `AZ${r}`, '', 's');
        xml = this.setXmlCell(xml, `BB${r}`, '', 's');
        xml = this.setXmlCell(xml, `BD${r}`, '', 's');
        continue;
      }

      const fullName = `${l.lastName || ''}, ${l.firstName || ''}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
      xml = this.setXmlCell(xml, `A${r}`, i + 1, 'n');
      xml = this.setXmlCell(xml, `C${r}`, fullName, 's');

      let absentCount = 0;
      let presentCount = 0;
      let streakAbsent = 0;
      let maxStreakAbsent = 0;

      this.SF2_DAY_COLS.forEach((col, sIdx) => {
        const slotInfo = slotToDate[sIdx];
        if (!slotInfo) {
          xml = this.setXmlCell(xml, `${col}${r}`, '', 's');
          return;
        }
        const st = (secAttendance[slotInfo.dateStr] && secAttendance[slotInfo.dateStr][l.id]) || 'Present';
        if (st === 'Absent') {
          xml = this.setXmlCell(xml, `${col}${r}`, 'x', 's');
          absentCount++;
          streakAbsent++;
          if (streakAbsent > maxStreakAbsent) maxStreakAbsent = streakAbsent;
        } else if (st === 'Late') {
          xml = this.setXmlCell(xml, `${col}${r}`, 'L', 's');
          presentCount++;
          dailyMalePresent[sIdx] = (dailyMalePresent[sIdx] || 0) + 1;
          streakAbsent = 0;
        } else if (st === 'Excused') {
          xml = this.setXmlCell(xml, `${col}${r}`, 'E', 's');
          presentCount++;
          dailyMalePresent[sIdx] = (dailyMalePresent[sIdx] || 0) + 1;
          streakAbsent = 0;
        } else {
          // Present = blank cell in DepEd SF2
          xml = this.setXmlCell(xml, `${col}${r}`, '', 's');
          presentCount++;
          dailyMalePresent[sIdx] = (dailyMalePresent[sIdx] || 0) + 1;
          streakAbsent = 0;
        }
      });

      if (maxStreakAbsent >= 5) maleConsec5++;
      totalMaleAbsentMonth += absentCount;
      totalMalePresentMonth += presentCount;

      xml = this.setXmlCell(xml, `AZ${r}`, absentCount, 'n');
      xml = this.setXmlCell(xml, `BB${r}`, presentCount, 'n');
      xml = this.setXmlCell(xml, `BD${r}`, l.sf1Remarks || '', 's');
    }

    // Row 38: Male Total Per Day
    xml = this.setXmlCell(xml, 'A38', males.length, 'n');
    xml = this.setXmlCell(xml, 'C38', '<=== MALE | TOTAL Per Day ===>', 's');
    this.SF2_DAY_COLS.forEach((col, sIdx) => {
      if (slotToDate[sIdx]) {
        xml = this.setXmlCell(xml, `${col}38`, dailyMalePresent[sIdx] || 0, 'n');
      } else {
        xml = this.setXmlCell(xml, `${col}38`, '', 's');
      }
    });
    xml = this.setXmlCell(xml, 'AZ38', totalMaleAbsentMonth, 'n');
    xml = this.setXmlCell(xml, 'BB38', totalMalePresentMonth, 'n');

    // 4. Clear & Populate Female Learners (Rows 39 to 66)
    let totalFemaleAbsentMonth = 0;
    let totalFemalePresentMonth = 0;
    let femaleConsec5 = 0;

    for (let i = 0; i < 28; i++) {
      const r = 39 + i;
      const l = females[i];
      if (!l) {
        xml = this.setXmlCell(xml, `A${r}`, '', 's');
        xml = this.setXmlCell(xml, `C${r}`, '', 's');
        this.SF2_DAY_COLS.forEach(col => {
          xml = this.setXmlCell(xml, `${col}${r}`, '', 's');
        });
        xml = this.setXmlCell(xml, `AZ${r}`, '', 's');
        xml = this.setXmlCell(xml, `BB${r}`, '', 's');
        xml = this.setXmlCell(xml, `BD${r}`, '', 's');
        continue;
      }

      const fullName = `${l.lastName || ''}, ${l.firstName || ''}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
      xml = this.setXmlCell(xml, `A${r}`, i + 1, 'n');
      xml = this.setXmlCell(xml, `C${r}`, fullName, 's');

      let absentCount = 0;
      let presentCount = 0;
      let streakAbsent = 0;
      let maxStreakAbsent = 0;

      this.SF2_DAY_COLS.forEach((col, sIdx) => {
        const slotInfo = slotToDate[sIdx];
        if (!slotInfo) {
          xml = this.setXmlCell(xml, `${col}${r}`, '', 's');
          return;
        }
        const st = (secAttendance[slotInfo.dateStr] && secAttendance[slotInfo.dateStr][l.id]) || 'Present';
        if (st === 'Absent') {
          xml = this.setXmlCell(xml, `${col}${r}`, 'x', 's');
          absentCount++;
          streakAbsent++;
          if (streakAbsent > maxStreakAbsent) maxStreakAbsent = streakAbsent;
        } else if (st === 'Late') {
          xml = this.setXmlCell(xml, `${col}${r}`, 'L', 's');
          presentCount++;
          dailyFemalePresent[sIdx] = (dailyFemalePresent[sIdx] || 0) + 1;
          streakAbsent = 0;
        } else if (st === 'Excused') {
          xml = this.setXmlCell(xml, `${col}${r}`, 'E', 's');
          presentCount++;
          dailyFemalePresent[sIdx] = (dailyFemalePresent[sIdx] || 0) + 1;
          streakAbsent = 0;
        } else {
          xml = this.setXmlCell(xml, `${col}${r}`, '', 's');
          presentCount++;
          dailyFemalePresent[sIdx] = (dailyFemalePresent[sIdx] || 0) + 1;
          streakAbsent = 0;
        }
      });

      if (maxStreakAbsent >= 5) femaleConsec5++;
      totalFemaleAbsentMonth += absentCount;
      totalFemalePresentMonth += presentCount;

      xml = this.setXmlCell(xml, `AZ${r}`, absentCount, 'n');
      xml = this.setXmlCell(xml, `BB${r}`, presentCount, 'n');
      xml = this.setXmlCell(xml, `BD${r}`, l.sf1Remarks || '', 's');
    }

    // Row 67: Female Total Per Day & Row 68: Combined Total Per Day
    xml = this.setXmlCell(xml, 'A67', females.length, 'n');
    xml = this.setXmlCell(xml, 'C67', '<=== FEMALE | TOTAL Per Day ===>', 's');
    xml = this.setXmlCell(xml, 'A68', males.length + females.length, 'n');
    xml = this.setXmlCell(xml, 'C68', 'Combined TOTAL Per Day', 's');

    this.SF2_DAY_COLS.forEach((col, sIdx) => {
      if (slotToDate[sIdx]) {
        const mPres = dailyMalePresent[sIdx] || 0;
        const fPres = dailyFemalePresent[sIdx] || 0;
        xml = this.setXmlCell(xml, `${col}67`, fPres, 'n');
        xml = this.setXmlCell(xml, `${col}68`, mPres + fPres, 'n');
      } else {
        xml = this.setXmlCell(xml, `${col}67`, '', 's');
        xml = this.setXmlCell(xml, `${col}68`, '', 's');
      }
    });

    xml = this.setXmlCell(xml, 'AZ67', totalFemaleAbsentMonth, 'n');
    xml = this.setXmlCell(xml, 'BB67', totalFemalePresentMonth, 'n');
    xml = this.setXmlCell(xml, 'AZ68', totalMaleAbsentMonth + totalFemaleAbsentMonth, 'n');
    xml = this.setXmlCell(xml, 'BB68', totalMalePresentMonth + totalFemalePresentMonth, 'n');

    // 5. Right-Side SF2 Monthly Summary Box (Rows 70 to 107)
    const numSchoolDays = recordedDates.length;
    const totalReg = males.length + females.length;
    const adaMale = numSchoolDays > 0 ? Number((totalMalePresentMonth / numSchoolDays).toFixed(2)) : males.length;
    const adaFemale = numSchoolDays > 0 ? Number((totalFemalePresentMonth / numSchoolDays).toFixed(2)) : females.length;
    const adaTotal = Number((adaMale + adaFemale).toFixed(2));

    const pctMale = males.length > 0 ? Number(((adaMale / males.length) * 100).toFixed(1)) : 100;
    const pctFemale = females.length > 0 ? Number(((adaFemale / females.length) * 100).toFixed(1)) : 100;
    const pctTotal = totalReg > 0 ? Number(((adaTotal / totalReg) * 100).toFixed(1)) : 100;

    xml = this.setXmlCell(xml, 'AZ70', `Month : ${shortMonthName}`, 's');
    xml = this.setXmlCell(xml, 'BC70', `No. of Days of Classes: ${numSchoolDays}`, 's');

    // Enrolment as of 1st Friday of October
    xml = this.setXmlCell(xml, 'BE73', males.length, 'n');
    xml = this.setXmlCell(xml, 'BG73', females.length, 'n');
    xml = this.setXmlCell(xml, 'BH73', totalReg, 'n');

    // Late Enrolment
    xml = this.setXmlCell(xml, 'BE75', 0, 'n');
    xml = this.setXmlCell(xml, 'BG75', 0, 'n');
    xml = this.setXmlCell(xml, 'BH75', 0, 'n');

    // Registered Learners as of end of month
    xml = this.setXmlCell(xml, 'BE79', males.length, 'n');
    xml = this.setXmlCell(xml, 'BG79', females.length, 'n');
    xml = this.setXmlCell(xml, 'BH79', totalReg, 'n');

    // Percentage of Enrolment
    xml = this.setXmlCell(xml, 'BE83', 100, 'n');
    xml = this.setXmlCell(xml, 'BG83', 100, 'n');
    xml = this.setXmlCell(xml, 'BH83', 100, 'n');

    // Average Daily Attendance (ADA)
    xml = this.setXmlCell(xml, 'BE87', adaMale, 'n');
    xml = this.setXmlCell(xml, 'BG87', adaFemale, 'n');
    xml = this.setXmlCell(xml, 'BH87', adaTotal, 'n');

    // Percentage of Attendance for the month
    xml = this.setXmlCell(xml, 'BE89', pctMale, 'n');
    xml = this.setXmlCell(xml, 'BG89', pctFemale, 'n');
    xml = this.setXmlCell(xml, 'BH89', pctTotal, 'n');

    // 5 Consecutive Days Absent, NLPA, Transferred Out/In
    xml = this.setXmlCell(xml, 'BE90', maleConsec5, 'n');
    xml = this.setXmlCell(xml, 'BG90', femaleConsec5, 'n');
    xml = this.setXmlCell(xml, 'BH90', maleConsec5 + femaleConsec5, 'n');

    xml = this.setXmlCell(xml, 'BE91', 0, 'n');
    xml = this.setXmlCell(xml, 'BG91', 0, 'n');
    xml = this.setXmlCell(xml, 'BH91', 0, 'n');

    xml = this.setXmlCell(xml, 'BE93', 0, 'n');
    xml = this.setXmlCell(xml, 'BG93', 0, 'n');
    xml = this.setXmlCell(xml, 'BH93', 0, 'n');

    xml = this.setXmlCell(xml, 'BE96', 0, 'n');
    xml = this.setXmlCell(xml, 'BG96', 0, 'n');
    xml = this.setXmlCell(xml, 'BH96', 0, 'n');

    // Adviser & School Head Printed Names
    xml = this.setXmlCell(xml, 'BA100', (prof.name || 'Class Adviser').toUpperCase(), 's');
    xml = this.setXmlCell(xml, 'BA106', (prof.schoolHead || 'School Principal / Head').toUpperCase(), 's');

    return xml;
  },

  // In-memory template cache so subsequent exports are instantaneous and offline-ready
  _templateCache: {},

  // Ultra-resilient template loader that supports relative paths, root paths, base paths, and offline buffers
  async loadTemplateArrayBuffer(relPath) {
    const cleanRel = String(relPath || '').replace(/^\.?\//, '');
    if (this._templateCache[cleanRel]) {
      return this._templateCache[cleanRel].slice(0);
    }

    const candidates = [
      `./${cleanRel}`,
      cleanRel,
      `/${cleanRel}`
    ];

    if (typeof window !== 'undefined' && window.location) {
      const base = window.location.origin + window.location.pathname.replace(/\/[^/]*$/, '/');
      candidates.push(`${base}${cleanRel}`);
      // In case the host unzipped Windows paths with backslashes
      const backslashRel = cleanRel.replace(/\//g, '%5C');
      candidates.push(`./${backslashRel}`);
      candidates.push(`${base}${backslashRel}`);
    }

    for (const url of candidates) {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.ok) {
          const buf = await res.arrayBuffer();
          if (buf && buf.byteLength > 1000) {
            this._templateCache[cleanRel] = buf;
            return buf.slice(0);
          }
        }
      } catch (_) {
        // try next candidate path
      }
    }

    // Check if the teacher previously uploaded an ECR template (.xlsx) matching JHS or SHS
    if (cleanRel.includes('ECR') && window._lastUploadedEcrTemplateBuffers) {
      const targetKind = cleanRel.includes('JHS') ? 'jhs' : 'shs';
      const typedBuf = window._lastUploadedEcrTemplateBuffers[targetKind];
      if (typedBuf) {
        return typedBuf.slice(0);
      }
    }

    const isFileProto = typeof window !== 'undefined' && window.location && window.location.protocol === 'file:';
    throw new Error(
      isFileProto
        ? `Running locally via file:// prevents browsers from fetching files. Please open via the local server or upload the web folder to Netlify, or upload your E-Class Record (.xlsx) directly into the app!`
        : `Could not load official template "${cleanRel}". Please verify that your website includes the templates folder.`
    );
  },

  // Cross-browser, rock-solid Blob downloader
  // Works seamlessly on Desktop (Chrome, Edge, Firefox, Safari) and Mobile (iOS Safari, Android Chrome)
  triggerBlobDownload(blob, filename) {
    if (!blob) {
      console.error('triggerBlobDownload: Missing blob object');
      return;
    }

    // 1. IE / Legacy Edge
    if (window.navigator && typeof window.navigator.msSaveOrOpenBlob === 'function') {
      window.navigator.msSaveOrOpenBlob(blob, filename);
      return;
    }

    // 2. Standard Blob Object URL download with DOM attachment
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.position = 'fixed';
    a.style.top = '-9999px';
    a.style.left = '-9999px';
    a.style.opacity = '0';
    a.style.pointerEvents = 'none';
    a.href = url;
    a.download = filename;
    a.setAttribute('download', filename);
    a.rel = 'noopener';
    a.target = '_blank';
    document.body.appendChild(a);

    // Yield to the browser rendering loop before dispatching click
    setTimeout(() => {
      try {
        const clickEvt = new MouseEvent('click', {
          bubbles: true,
          cancelable: true,
          view: window
        });
        a.dispatchEvent(clickEvt);
      } catch (_) {
        a.click();
      }

      // CRITICAL: Do NOT revoke URL immediately!
      // In Chromium, WebKit (iOS/Safari), and Firefox, synchronous revocation cancels the download before it starts!
      setTimeout(() => {
        try {
          if (a.parentNode) a.parentNode.removeChild(a);
          URL.revokeObjectURL(url);
        } catch (_) {}
      }, 60000);
    }, 20);
  },

  async exportOfficialSf1(section, teacherProfile, males, females) {
    if (!window.JSZip) {
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 100));
        if (window.JSZip) break;
      }
      if (!window.JSZip) {
        throw new Error('JSZip library is still loading. Please refresh the page.');
      }
    }
    const keyStage =
      section?.keyStage && section.keyStage !== 'all'
        ? section.keyStage
        : window.getKeyStageFromGrade
        ? window.getKeyStageFromGrade(section?.gradeLevel)
        : 'ks4';
    const isJhsTemplate = keyStage !== 'ks4';
    const templatePath = isJhsTemplate
      ? 'templates/SF1_JHS_Official_Template.xlsx'
      : 'templates/SF1_Official_Template.xlsx';

    const buf = await this.loadTemplateArrayBuffer(templatePath);
    const zip = await window.JSZip.loadAsync(buf);
    let xml = await zip.file('xl/worksheets/sheet1.xml').async('string');
    xml = isJhsTemplate
      ? this.populateJhsSf1Xml(xml, section, teacherProfile, males, females)
      : this.populateSf1Xml(xml, section, teacherProfile, males, females);
    zip.file('xl/worksheets/sheet1.xml', xml);

    const outBlob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
    const safeSec = (section.name || 'Section').replace(/[^a-z0-9]/gi, '_');
    const safeSy = (section.schoolYear || 'SY').replace(/[^a-z0-9-]/gi, '_');
    const ksTag = isJhsTemplate ? 'JHS' : 'SHS';
    this.triggerBlobDownload(outBlob, `DepEd_SF1_${ksTag}_${safeSec}_${safeSy}.xlsx`);
  },

  async exportOfficialSf2(section, teacherProfile, males, females, monthPrefix, secAttendance) {
    if (!window.JSZip) {
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 100));
        if (window.JSZip) break;
      }
      if (!window.JSZip) {
        throw new Error('JSZip library is still loading. Please refresh the page.');
      }
    }
    const buf = await this.loadTemplateArrayBuffer('templates/SF2_Official_Template.xlsx');
    const zip = await window.JSZip.loadAsync(buf);
    let xml = await zip.file('xl/worksheets/sheet1.xml').async('string');
    xml = this.populateSf2Xml(xml, section, teacherProfile, males, females, monthPrefix, secAttendance);
    zip.file('xl/worksheets/sheet1.xml', xml);

    const outBlob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });
    const safeSec = (section.name || 'Section').replace(/[^a-z0-9]/gi, '_');
    this.triggerBlobDownload(outBlob, `DepEd_SF2_Attendance_${safeSec}_${monthPrefix}.xlsx`);
  },

  // =========================================================================
  // SMART DEPED SF1 (.xls / .xlsx) IMPORTER
  // Reads School Info, Section Details, Key Stage (1-4), and Male/Female
  // Learners directly from an uploaded DepEd LIS SF1 or SF1-SHS Excel file!
  // =========================================================================
  parseSf1Workbook(wb, filename = '') {
    const XLSXLib = window.XLSX || (typeof require !== 'undefined' ? require('xlsx') : null);
    if (!XLSXLib || !wb || !wb.SheetNames || !wb.SheetNames.length) {
      throw new Error('Could not read Excel workbook.');
    }

    const sheetName = wb.SheetNames[0];
    const ws = wb.Sheets[sheetName];
    const range = ws['!ref'] ? XLSXLib.utils.decode_range(ws['!ref']) : { s: { r: 0, c: 0 }, e: { r: 100, c: 62 } };
    const maxR = Math.min(range.e.r, 250);
    const maxC = Math.min(range.e.c, 65);

    const getCellText = (r, c) => {
      const addr = XLSXLib.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (!cell || cell.v === undefined || cell.v === null) return '';
      if (cell.w !== undefined && String(cell.w).trim() !== '') return String(cell.w).trim();
      return String(cell.v).trim();
    };

    const getAddrText = addr => {
      const cell = ws[addr];
      if (!cell || cell.v === undefined || cell.v === null) return '';
      if (cell.w !== undefined && String(cell.w).trim() !== '') return String(cell.w).trim();
      return String(cell.v).trim();
    };

    const isKnownHeaderLabel = txt => {
      return /^(school\s*name|school\s*id|district|division|region|semester|school\s*year|grade\s*level|track\s*and\s*strand|section|course|key\s*stage|curriculum|class\s*adviser)/i.test(
        txt.trim()
      );
    };

    // Scan rows 0..17 for a label and return the value cell to its right
    const findHeaderAfterLabel = labelRegex => {
      for (let r = 0; r <= Math.min(18, maxR); r++) {
        for (let c = 0; c <= maxC; c++) {
          const txt = getCellText(r, c);
          if (!txt) continue;
          if (labelRegex.test(txt)) {
            // Check inline "Label: Value" first
            const colonSplit = txt.split(':');
            if (colonSplit.length > 1 && colonSplit.slice(1).join(':').trim()) {
              return colonSplit.slice(1).join(':').trim();
            }
            // Look right on row r and row r+1, stopping if another header label is reached
            for (let dc = 1; dc <= 12; dc++) {
              const vSame = getCellText(r, c + dc);
              if (vSame) {
                if (isKnownHeaderLabel(vSame)) break;
                return vSame;
              }
              const vNext = getCellText(r + 1, c + dc);
              if (vNext && !isKnownHeaderLabel(vNext)) return vNext;
            }
          }
        }
      }
      return '';
    };

    // 1. Extract School & Section Header Metadata (checking both JHS SF1 & SHS SF1-SHS layouts)
    const titleBanner = getAddrText('H3') || getAddrText('A1') || getAddrText('C3') || sheetName;
    const hasJhsHeaderMarkers =
      /^lrn$/i.test(getAddrText('B8')) && /sex/i.test(getAddrText('G8'));
    const isShsSheet =
      (/shs|senior\s*high|sf1-shs/i.test(titleBanner) ||
        /shs/i.test(sheetName) ||
        /^track\s*and\s*strand/i.test(getAddrText('AJ11') || getAddrText('AJ10')) ||
        !!getAddrText('AQ11')) &&
      !hasJhsHeaderMarkers;

    const schoolName = isShsSheet
      ? getAddrText('I5') || findHeaderAfterLabel(/^school\s*name/i)
      : getAddrText('F6') || getAddrText('I5') || findHeaderAfterLabel(/^school\s*name/i);
    const schoolId = isShsSheet
      ? getAddrText('S5') || findHeaderAfterLabel(/^school\s*id/i)
      : getAddrText('H4') || getAddrText('S5') || findHeaderAfterLabel(/^school\s*id/i);
    const district = isShsSheet
      ? getAddrText('AA5') || findHeaderAfterLabel(/^district/i)
      : getAddrText('U4') || getAddrText('AA5') || findHeaderAfterLabel(/^district/i);
    const division = isShsSheet
      ? getAddrText('AO6') || findHeaderAfterLabel(/^division/i)
      : getAddrText('N4') || getAddrText('AO6') || findHeaderAfterLabel(/^division/i);
    const region = getAddrText('AW6') || findHeaderAfterLabel(/^region/i);
    const semester = isShsSheet
      ? getAddrText('I9') || findHeaderAfterLabel(/^semester/i) || 'First Semester'
      : 'Full Year / Trimester';
    const schoolYear = isShsSheet
      ? getAddrText('S9') || findHeaderAfterLabel(/^school\s*year/i) || '2026-2027'
      : getAddrText('P6') || getAddrText('S9') || findHeaderAfterLabel(/^school\s*year/i) || '2026-2027';
    const rawGrade = isShsSheet
      ? getAddrText('AD9') || findHeaderAfterLabel(/^grade\s*level/i)
      : getAddrText('U6') || getAddrText('AD9') || findHeaderAfterLabel(/^grade\s*level/i);
    const trackStrand =
      getAddrText('AQ11') ||
      getAddrText('AQ10') ||
      findHeaderAfterLabel(/^(track\s*and\s*strand|curriculum)/i) ||
      (isShsSheet ? 'Academic Track - STEM' : 'MATATAG / K to 12 Basic Education');
    const sectionNameRaw = isShsSheet
      ? getAddrText('I16') || findHeaderAfterLabel(/^section/i)
      : getAddrText('X6') || getAddrText('I16') || findHeaderAfterLabel(/^section/i);
    const tvlCourse = getAddrText('T16') || findHeaderAfterLabel(/^course/i);

    // Normalize Grade Level
    let gradeLevel = isShsSheet ? 'Grade 11' : 'Grade 7';
    if (rawGrade) {
      if (/kinder/i.test(rawGrade)) {
        gradeLevel = 'Kinder';
      } else {
        const gNumMatch = rawGrade.match(/\b(1[0-2]|[1-9])\b/);
        if (gNumMatch) {
          gradeLevel = `Grade ${gNumMatch[1]}`;
        }
      }
    }
    const keyStage = window.getKeyStageFromGrade
      ? window.getKeyStageFromGrade(gradeLevel)
      : isShsSheet
      ? 'ks4'
      : 'ks3';

    // Default column indices (matches official SF1-SHS template; dynamically adapted below for JHS/Elem)
    const colMap = {
      lrn: 0,           // A (SHS) / B (JHS)
      name: 2,          // C
      sex: 10,          // K (SHS) / G (JHS)
      birth: 11,        // L (SHS) / H (JHS)
      age: 14,          // O (SHS) / I (JHS)
      birthPlace: -1,   // J (JHS)
      motherTongue: -1, // L (JHS)
      ethnicGroup: -1,  // M (JHS)
      religion: 16,     // Q (SHS) / N (JHS)
      street: 20,       // U (SHS) / O (JHS)
      brgy: 25,         // Z (SHS) / P (JHS)
      city: 30,         // AE (SHS) / Q (JHS)
      province: 32,     // AG (SHS) / R (JHS)
      father: 36,       // AK (SHS) / T (JHS)
      mother: 41,       // AP (SHS) / V (JHS)
      guardian: 43,     // AR (SHS) / X (JHS)
      relation: 47,     // AV (SHS) / Y (JHS)
      contact: 49,      // AX (SHS) / Z (JHS)
      modality: 52,     // BA (SHS)
      remarks: 54       // BC (SHS) / AA (JHS)
    };

    // Scan rows 6..22 (0-indexed 5..22) to adapt column indices for JHS (rows 8-9) or SHS (rows 18-19)
    // Stop immediately after the LRN header row + 1 sub-header row so learner data (e.g., "Purok 2") is never misread as headers.
    let detectedStartRow = null;
    let lrnHeaderRow = null;
    for (let r = 5; r <= Math.min(22, maxR); r++) {
      if (lrnHeaderRow !== null && r > lrnHeaderRow + 1) break;
      for (let c = 0; c <= maxC; c++) {
        const h = getCellText(r, c);
        if (!h) continue;
        if (/^lrn$/i.test(h)) {
          colMap.lrn = c;
          lrnHeaderRow = r;
          detectedStartRow = Math.max(detectedStartRow || 0, r + 2);
        } else if (/^name\b/i.test(h) && c <= 6) {
          colMap.name = c;
        } else if (/^sex\b/i.test(h)) {
          colMap.sex = c;
        } else if (/^birth\s*date/i.test(h)) {
          colMap.birth = c;
        } else if (/^age\b/i.test(h)) {
          colMap.age = c;
        } else if (/birth\s*place/i.test(h)) {
          colMap.birthPlace = c;
        } else if (/mother\s*tongue/i.test(h)) {
          colMap.motherTongue = c;
        } else if (/^ip\b|ethnic\s*group/i.test(h)) {
          colMap.ethnicGroup = c;
        } else if (/religi/i.test(h)) {
          colMap.religion = c;
        } else if (/house\s*#|street\s*\/\s*sitio|sitio\s*\/\s*purok/i.test(h)) {
          colMap.street = c;
          detectedStartRow = Math.max(detectedStartRow || 0, r + 1);
        } else if (/^barangay$/i.test(h)) {
          colMap.brgy = c;
        } else if (/municipality|city/i.test(h)) {
          colMap.city = c;
        } else if (/^province$/i.test(h)) {
          colMap.province = c;
        } else if (/father's\s*name/i.test(h)) {
          colMap.father = c;
        } else if (/mother's\s*maiden/i.test(h)) {
          colMap.mother = c;
        } else if (/^name\b/i.test(h) && c >= 20) {
          colMap.guardian = c;
        } else if (/^relationship$/i.test(h) || /^relation-?\s*ship$/i.test(h)) {
          colMap.relation = c;
        } else if (/contact\s*number/i.test(h)) {
          colMap.contact = c;
        } else if (/learning\s*modality/i.test(h)) {
          colMap.modality = c;
        } else if (/^remarks$/i.test(h)) {
          colMap.remarks = c;
        }
      }
    }
    const learnerStartRow = detectedStartRow !== null ? detectedStartRow : isShsSheet ? 19 : 9;

    // Helper to format Excel date value
    const formatBirthDate = rawVal => {
      if (!rawVal) return '';
      const str = String(rawVal).trim();
      if (/^\d{4,5}$/.test(str)) {
        // Excel serial date
        const epoch = new Date(Date.UTC(1899, 11, 30));
        epoch.setUTCDate(epoch.getUTCDate() + Number(str));
        const mm = String(epoch.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(epoch.getUTCDate()).padStart(2, '0');
        const yyyy = epoch.getUTCFullYear();
        return `${mm}/${dd}/${yyyy}`;
      }
      return str;
    };

    // 2. Scan Learner Rows
    const learners = [];
    let currentGenderGroup = 'Male';
    let adviserName = '';

    for (let r = learnerStartRow; r <= maxR; r++) {
      const rowTextJoined = [];
      for (let c = 0; c <= Math.min(20, maxC); c++) {
        const t = getCellText(r, c);
        if (t) rowTextJoined.push(t);
      }
      const lineSummary = rowTextJoined.join(' ');

      // Stop if we reached Legend / Footer
      if (
        /^legend:\s*list\s*and\s*code/i.test(lineSummary) ||
        /list\s*and\s*code\s*of\s*indicators/i.test(lineSummary) ||
        /generated\s*on:/i.test(lineSummary)
      ) {
        break;
      }

      // Check if this row is the Male Subtotal row -> switch default gender to Female!
      if (/total\s*male|<===\s*male/i.test(lineSummary)) {
        currentGenderGroup = 'Female';
        continue;
      }
      if (/total\s*female|<===\s*combined|<===\s*female/i.test(lineSummary)) {
        continue;
      }

      const rawLrn = getCellText(r, colMap.lrn).replace(/\s+/g, '');
      let rawName = getCellText(r, colMap.name);
      if (!rawName && colMap.name !== 2) rawName = getCellText(r, 2);
      if (!rawName && colMap.name !== 1) rawName = getCellText(r, 1);

      // Skip rows that have neither a valid LRN nor a valid Learner Name
      const hasValidLrn = /^\d{10,14}$/.test(rawLrn);
      const isNoiseRow =
        !rawName ||
        /^<===/i.test(rawName) ||
        /^(total|combined|registered|indicator|prepared\s*by|signature|male|female)/i.test(rawName);

      if (!hasValidLrn && isNoiseRow) {
        continue;
      }
      if (isNoiseRow && !rawName) {
        continue;
      }

      // Parse Name: "Last Name, First Name, Name Extension, Middle Name"
      const parts = rawName
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
      let lastName = '';
      let firstName = '';
      let nameExt = '';
      let middleName = '';

      if (parts.length >= 4) {
        lastName = parts[0];
        firstName = parts[1];
        nameExt = parts[2];
        middleName = parts.slice(3).join(' ');
      } else if (parts.length === 3) {
        lastName = parts[0];
        firstName = parts[1];
        if (/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(parts[2])) {
          nameExt = parts[2];
        } else {
          middleName = parts[2];
        }
      } else if (parts.length === 2) {
        lastName = parts[0];
        firstName = parts[1];
        // Check if First Name ends with Middle Initial like "Juan Miguel R."
        const mMatch = firstName.match(/^(.*)\s+([A-Za-z])\.?$/);
        if (mMatch) {
          firstName = mMatch[1].trim();
          middleName = mMatch[2].toUpperCase();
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

      const middleInitial = middleName ? middleName.replace(/\.$/, '')[0].toUpperCase() : '';
      const rawSex = getCellText(r, colMap.sex).toUpperCase();
      let gender = currentGenderGroup;
      if (rawSex.startsWith('F') || rawSex === 'FEMALE') {
        gender = 'Female';
        currentGenderGroup = 'Female';
      } else if (rawSex.startsWith('M') || rawSex === 'MALE') {
        gender = 'Male';
      }

      const birthDate = formatBirthDate(getCellText(r, colMap.birth));
      const ageRaw = getCellText(r, colMap.age);
      const age = ageRaw && !isNaN(Number(ageRaw)) ? Number(ageRaw) : keyStage === 'ks4' ? 17 : 13;
      const birthPlace = colMap.birthPlace >= 0 ? getCellText(r, colMap.birthPlace) : '';
      const motherTongue = colMap.motherTongue >= 0 ? getCellText(r, colMap.motherTongue) : '';
      const ethnicGroup = colMap.ethnicGroup >= 0 ? getCellText(r, colMap.ethnicGroup) : '';
      const religion = getCellText(r, colMap.religion) || 'Roman Catholic';
      const addressStreet = getCellText(r, colMap.street);
      const addressBrgy = getCellText(r, colMap.brgy);
      const addressCity = getCellText(r, colMap.city);
      const addressProvince = getCellText(r, colMap.province);
      const fatherName = getCellText(r, colMap.father);
      const motherName = getCellText(r, colMap.mother);
      const guardianName = getCellText(r, colMap.guardian);
      const guardianRelation = getCellText(r, colMap.relation) || 'Parent';
      const contactNumber = getCellText(r, colMap.contact);
      const learningModality = getCellText(r, colMap.modality) || 'Face to Face';
      const sf1Remarks = getCellText(r, colMap.remarks);

      const avatars = window.LEARNER_AVATARS || ['🦁', '🚀', '🌟', '🐼', '🦊', '🦋'];
      const avatar = avatars[learners.length % avatars.length];

      learners.push({
        id: 'lrn-sf1-' + Date.now() + '-' + learners.length + '-' + Math.random().toString(36).slice(2, 5),
        lrn: hasValidLrn ? rawLrn : `136458${String(100001 + learners.length).slice(-6)}`,
        lastName: lastName || 'Learner',
        firstName: firstName || 'Student',
        middleName,
        middleInitial,
        nameExt,
        gender,
        birthDate: birthDate || '06/15/2012',
        age,
        birthPlace,
        motherTongue,
        ethnicGroup,
        religion,
        addressStreet,
        addressBrgy,
        addressCity,
        addressProvince,
        fatherName,
        motherName,
        guardianName,
        guardianRelation,
        contactNumber,
        learningModality,
        sf1Remarks,
        avatar,
        status: 'Active'
      });
    }

    // Check Adviser Name in AM65 (SHS) or W61 (JHS) if present
    adviserName = (isShsSheet ? getAddrText('AM65') : getAddrText('W61')) || getAddrText('AM65') || getAddrText('W61') || '';
    if (/^\(signature|prepared\s*by/i.test(adviserName)) adviserName = '';

    // Clean fallback for Section Name if blank in template
    const cleanFileBase = String(filename || '')
      .replace(/\.(xlsx|xls)$/i, '')
      .replace(/^DepEd_SF1_/i, '')
      .replace(/_/g, ' ')
      .trim();
    const finalSectionName =
      sectionNameRaw ||
      (cleanFileBase && !/official\s*template/i.test(cleanFileBase)
        ? cleanFileBase
        : `${gradeLevel} - Imported SF1`);

    return {
      isShsSheet,
      keyStage,
      gradeLevel,
      sectionName: finalSectionName,
      schoolYear: schoolYear || '2026-2027',
      semester: semester || 'First Semester',
      trackStrand,
      tvlCourse,
      schoolInfo: {
        schoolName,
        schoolId,
        district,
        division,
        region,
        adviserName
      },
      learners
    };
  },

  // =========================================================================
  // OFFICIAL TRIMESTER E-CLASS RECORD (SHS / KEY STAGE 3) EXPORT & IMPORT
  // Template: ./templates/ECR_SHS_Official_Template.xlsx
  // Worksheets:
  //   sheet1.xml = INSTRUCTIONS
  //   sheet2.xml = INPUT DATA
  //   sheet3.xml = TERM 1
  //   sheet4.xml = TERM 2
  //   sheet5.xml = TERM 3
  //   sheet6.xml = AVE
  //   sheet7.xml = Helper(IMPORTANT!)
  // =========================================================================

  // Fast single-pass XML cell & formula cache patcher (processes huge sheets in <30ms)
  batchPatchXmlCells(xml, valueUpdates = {}, formulaUpdates = {}) {
    // Group updates by row number so we only touch rows that actually have changes
    const targetRows = new Set();
    Object.keys(valueUpdates).forEach(ref => {
      const m = ref.match(/\d+$/);
      if (m) targetRows.add(m[0]);
    });
    Object.keys(formulaUpdates).forEach(ref => {
      const m = ref.match(/\d+$/);
      if (m) targetRows.add(m[0]);
    });

    return xml.replace(/<row r="(\d+)"([^>]*)>([\s\S]*?)<\/row>/g, (rowMatch, rowNum, rowAttrs, rowInner) => {
      if (!targetRows.has(rowNum)) return rowMatch;

      // Only scan columns A..AZ (plus XFD if present at the very end) so we skip thousands of blank 3-letter columns
      const threeLetterMatch = rowInner.match(/<c r="(?!XFD)[A-Z]{3}\d+"/);
      const splitIdx = threeLetterMatch ? threeLetterMatch.index : rowInner.length;
      const headPart = rowInner.slice(0, splitIdx);
      const tailPart = rowInner.slice(splitIdx);

      const patchSegment = seg =>
        seg.replace(
          /<c r="([A-Z]+\d+)"([^/>]*)(?:\/>|>([\s\S]*?)<\/c>)/g,
          (cMatch, ref, cAttrs, cInner) => {
            if (Object.prototype.hasOwnProperty.call(valueUpdates, ref)) {
              const { val, type } = valueUpdates[ref];
              const styleMatch = cAttrs.match(/\bs="(\d+)"/);
              const styleAttr = styleMatch ? ` s="${styleMatch[1]}"` : '';
              if (val === '' || val === null || val === undefined) {
                return `<c r="${ref}"${styleAttr}/>`;
              }
              if (type === 'n' && !isNaN(Number(val))) {
                return `<c r="${ref}"${styleAttr}><v>${Number(val)}</v></c>`;
              }
              return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t>${this.escapeXml(val)}</t></is></c>`;
            }

            if (Object.prototype.hasOwnProperty.call(formulaUpdates, ref) && cInner) {
              const { val, isStr } = formulaUpdates[ref];
              const fMatch = cInner.match(/<f(?:\s[^>]*)?>[\s\S]*?<\/f>|<f(?:\s[^>]*)?\/>/);
              if (!fMatch) return cMatch;
              const fTag = fMatch[0];
              const cleanAttrs = cAttrs.replace(/\s+t="[^"]*"/g, '');
              if (val === '' || val === null || val === undefined) {
                return `<c r="${ref}"${cleanAttrs} t="str">${fTag}<v/></c>`;
              }
              if (isStr) {
                return `<c r="${ref}"${cleanAttrs} t="str">${fTag}<v>${this.escapeXml(val)}</v></c>`;
              }
              return `<c r="${ref}"${cleanAttrs}>${fTag}<v>${val}</v></c>`;
            }

            return cMatch;
          }
        );

      const patchedHead = patchSegment(headPart);
      const patchedTail = Object.prototype.hasOwnProperty.call(formulaUpdates, `XFD${rowNum}`)
        ? patchSegment(tailPart)
        : tailPart;

      return `<row r="${rowNum}"${rowAttrs}>${patchedHead}${patchedTail}</row>`;
    });
  },

  // Format learner name for Official E-Class Record INPUT DATA ("LASTNAME, FIRSTNAME M.")
  formatEcrLearnerName(l) {
    if (!l) return '';
    const last = String(l.lastName || '').trim().toUpperCase();
    const first = String(l.firstName || '').trim().toUpperCase();
    const ext = String(l.nameExt || '').trim().toUpperCase();
    const mi = l.middleInitial
      ? String(l.middleInitial).trim().replace(/\.$/, '').toUpperCase() + '.'
      : l.middleName
      ? String(l.middleName).trim()[0].toUpperCase() + '.'
      : '';
    return `${last}, ${first}${ext ? ' ' + ext : ''}${mi ? ' ' + mi : ''}`.trim();
  },

  // Determine the best matching Official E-Class Record Subject Type string
  resolveEcrSubjectType(cls) {
    const validTypes = [
      'Core Subject (All Tracks)',
      'Academic Elective (All Other Electives)',
      'Academic Elective (Field Experience / Exposure, and Sports and Arts)',
      'TechPro Elective (All Other Electives)',
      'TechPro Elective (Work Immersion)'
    ];
    if (cls?.ecrSubjectType && validTypes.includes(cls.ecrSubjectType)) {
      return cls.ecrSubjectType;
    }
    const w = cls?.weights || { ww: 20, pt: 50, st: 15, te: 15 };
    const stTe = (Number(w.st) || 0) + (Number(w.te) || 0);
    if (Number(w.ww) === 15 && Number(w.pt) === 70) {
      return 'Academic Elective (Field Experience / Exposure, and Sports and Arts)';
    }
    if (Number(w.ww) === 15 && Number(w.pt) === 65) {
      return 'TechPro Elective (All Other Electives)';
    }
    if (Number(w.ww) === 20 && Number(w.pt) === 80 && stTe === 0) {
      return 'TechPro Elective (Work Immersion)';
    }
    return 'Core Subject (All Tracks)';
  },

  async populateEcrWorkbookZip(zip, classroom, section, teacherProfile, males, females, isJhsTemplate = false) {
    const cls = classroom || {};
    const sec = section || {};
    const prof = teacherProfile || {};

    // 1. Force full formula recalculation when opened in Excel
    if (zip.file('xl/workbook.xml')) {
      let wbXml = await zip.file('xl/workbook.xml').async('string');
      wbXml = wbXml.replace(/<calcPr([^/>]*)\/>/, (m, attrs) => {
        const cleaned = attrs.replace(/\s*fullCalcOnLoad="[^"]*"/g, '');
        return `<calcPr${cleaned} fullCalcOnLoad="1"/>`;
      });
      // Open on TERM 1 tab (index 2) by default
      wbXml = wbXml.replace(/activeTab="\d+"/, 'activeTab="2"');
      zip.file('xl/workbook.xml', wbXml);
    }

    // 2. Patch sheet2.xml (INPUT DATA)
    let s2 = await zip.file('xl/worksheets/sheet2.xml').async('string');
    // Remove sheetProtection so the teacher can freely edit cells in Excel without password lock
    s2 = s2.replace(/<sheetProtection[^>]*\/>/g, '');

    const gradeNumMatch = String(sec.gradeLevel || (isJhsTemplate ? '7' : '11')).match(/\d+/);
    const parsedGradeNum = gradeNumMatch ? Number(gradeNumMatch[0]) : isJhsTemplate ? 7 : 11;
    const gradeNum = isJhsTemplate ? Math.min(10, Math.max(7, parsedGradeNum)) : parsedGradeNum;
    const shortSection =
      String(sec.name || (isJhsTemplate ? 'MAXWELL' : 'SHELDON'))
        .replace(/^Grade\s*\d+\s*[-–—:]?\s*/i, '')
        .replace(/^Kinder\s*[-–—:]?\s*/i, '')
        .trim() || String(sec.name || (isJhsTemplate ? 'MAXWELL' : 'SHELDON'));

    const trackRaw = String(sec.trackStrand || 'ACADEMIC').toUpperCase();
    const trackVal = trackRaw.includes('TVL') || trackRaw.includes('TECHPRO') ? 'TECHPRO' : 'ACADEMIC';
    const subjectTypeVal = this.resolveEcrSubjectType(cls);
    const subjectNameVal = String(cls.subjectName || (isJhsTemplate ? 'FILIPINO' : 'GENERAL MATHEMATICS')).toUpperCase();
    const teacherNameVal = String(prof.name || 'JHON LLOYD Z. BANTIGUE').toUpperCase();

    const schoolIdVal = prof.schoolId || '304687';
    const s2ValUpdates = {
      F10: { val: String(prof.region || 'CARAGA').toUpperCase(), type: 's' },
      F11: { val: String(prof.division || 'AGUSAN DEL NORTE').toUpperCase(), type: 's' },
      F13: { val: schoolIdVal, type: !isNaN(Number(schoolIdVal)) ? 'n' : 's' },
      F14: { val: String(prof.schoolName || 'JALIOBONG NATIONAL HIGH SCHOOL').toUpperCase(), type: 's' },
      F16: { val: String(sec.schoolYear || prof.schoolYear || '2026-2027'), type: 's' },
      F22: { val: teacherNameVal, type: 's' },
      F24: { val: gradeNum, type: 'n' },
      F28: { val: subjectNameVal, type: 's' },
      F30: { val: '', type: 's' }
    };
    if (isJhsTemplate) {
      // JHS INPUT DATA uses F26 for Section and leaves F23/F25 blank spacer rows
      s2ValUpdates.F26 = { val: shortSection.toUpperCase(), type: 's' };
    } else {
      s2ValUpdates.F23 = { val: trackVal, type: 's' };
      s2ValUpdates.F25 = { val: shortSection.toUpperCase(), type: 's' };
      s2ValUpdates.F26 = { val: subjectTypeVal, type: 's' };
    }

    // Populate Male (L11..L60) and Female (O11..O60) learner names in INPUT DATA
    for (let i = 0; i < 50; i++) {
      const rowNum = 11 + i;
      const mLearner = males[i];
      const fLearner = females[i];
      s2ValUpdates[`L${rowNum}`] = { val: mLearner ? this.formatEcrLearnerName(mLearner) : '', type: 's' };
      s2ValUpdates[`O${rowNum}`] = { val: fLearner ? this.formatEcrLearnerName(fLearner) : '', type: 's' };
    }
    s2 = this.batchPatchXmlCells(s2, s2ValUpdates, {});
    zip.file('xl/worksheets/sheet2.xml', s2);

    // 3. Compute weights & patch Helper(IMPORTANT!) for SHS custom weights
    const w = cls.weights || { ww: 20, pt: 50, st: 15, te: 15 };
    const wwDec = Number(((Number(w.ww) || 0) / 100).toFixed(4));
    const ptDec = Number(((Number(w.pt) || 0) / 100).toFixed(4));
    const qaDec = Number((((Number(w.st) || 0) + (Number(w.te) || 0)) / 100).toFixed(4));

    if (!isJhsTemplate && zip.file('xl/worksheets/sheet7.xml')) {
      let s7 = await zip.file('xl/worksheets/sheet7.xml').async('string');
      const typeRowMap = {
        'Core Subject (All Tracks)': 2,
        'Academic Elective (All Other Electives)': 3,
        'Academic Elective (Field Experience / Exposure, and Sports and Arts)': 4,
        'TechPro Elective (All Other Electives)': 5,
        'TechPro Elective (Work Immersion)': 6
      };
      const targetHelperRow = typeRowMap[subjectTypeVal] || 2;
      const s7Updates = {};
      s7Updates[`CL${targetHelperRow}`] = { val: wwDec, type: 'n' };
      s7Updates[`CM${targetHelperRow}`] = { val: ptDec, type: 'n' };
      s7Updates[`CN${targetHelperRow}`] = { val: qaDec, type: 'n' };
      s7 = this.batchPatchXmlCells(s7, s7Updates, {});
      zip.file('xl/worksheets/sheet7.xml', s7);
    }

    // 4. Patch TERM 1 (sheet3.xml), TERM 2 (sheet4.xml), TERM 3 (sheet5.xml)
    const termSheetFiles = {
      1: 'xl/worksheets/sheet3.xml',
      2: 'xl/worksheets/sheet4.xml',
      3: 'xl/worksheets/sheet5.xml'
    };
    const wwCols = ['F', 'G', 'H', 'I', 'J'];
    const ptCols = ['N', 'O', 'P'];
    const stCols = ['T', 'U'];
    const teCols = ['V'];
    const allScoreCols = [...wwCols, ...ptCols, ...stCols, ...teCols];
    const formulaCols = ['K', 'L', 'M', 'Q', 'R', 'S', 'W', 'X', 'Y', 'Z', 'AA', 'AB'];

    const termTransmutedByLearner = { 1: {}, 2: {}, 3: {} };

    for (const termNum of [1, 2, 3]) {
      const sheetPath = termSheetFiles[termNum];
      if (!zip.file(sheetPath)) continue;
      let tXml = await zip.file(sheetPath).async('string');
      const termRec = (cls.terms && cls.terms[termNum]) || { ww: { items: [] }, pt: { items: [] }, st: { items: [] }, te: { items: [] }, scores: {} };
      const scoresMap = termRec.scores || {};

      const valUpdates = {};
      const fUpdates = {
        G4: { val: String(prof.region || 'CARAGA').toUpperCase(), isStr: true },
        R4: { val: String(prof.division || 'AGUSAN DEL NORTE').toUpperCase(), isStr: true },
        G5: { val: String(prof.schoolName || 'JALIOBONG NATIONAL HIGH SCHOOL').toUpperCase(), isStr: true },
        R5: { val: schoolIdVal, isStr: isNaN(Number(schoolIdVal)) },
        Z5: { val: String(sec.schoolYear || prof.schoolYear || '2026-2027'), isStr: true },
        K7: { val: `${gradeNum} - ${shortSection.toUpperCase()}`, isStr: true }
      };
      if (isJhsTemplate) {
        fUpdates.T7 = { val: subjectNameVal, isStr: true };
        fUpdates.T8 = { val: teacherNameVal, isStr: true };
        valUpdates.F9 = { val: `WRITTEN/ ORAL WORKS (${Math.round(wwDec * 100)}%)`, type: 's' };
        valUpdates.N9 = { val: `PRODUCT/ PERFORMANCE TASKS (${Math.round(ptDec * 100)}%)`, type: 's' };
        valUpdates.T9 = { val: `SUMMATIVE TESTS/ TERM EXAMINATION (${Math.round(qaDec * 100)}%)`, type: 's' };
      } else {
        fUpdates.S7 = { val: teacherNameVal, isStr: true };
        fUpdates.Z7 = { val: subjectNameVal, isStr: true };
        fUpdates.S8 = { val: trackVal, isStr: true };
        fUpdates.Z8 = { val: subjectTypeVal, isStr: true };
      }

      // Clear Row 11 HPS score columns first
      allScoreCols.forEach(col => {
        valUpdates[`${col}11`] = { val: '', type: 's' };
      });

      const allLearners = [...males, ...females];
      const hasAnyScoreForItem = itemId =>
        allLearners.some(l => {
          const v = scoresMap[l.id]?.[itemId];
          return v !== undefined && v !== null && v !== '';
        });

      const compDefs = [
        { key: 'ww', cols: wwCols },
        { key: 'pt', cols: ptCols },
        { key: 'st', cols: stCols },
        { key: 'te', cols: teCols }
      ];

      // Determine active items and their HPS per column
      const colItemMap = {}; // col -> { items: [...], hps: number }
      compDefs.forEach(({ key, cols }) => {
        const items = termRec[key]?.items || [];
        items.forEach((it, idx) => {
          const targetCol = cols[Math.min(idx, cols.length - 1)];
          const active = it.hasExplicitHps === true || hasAnyScoreForItem(it.id);
          if (!active) return;
          if (!colItemMap[targetCol]) {
            colItemMap[targetCol] = { items: [], hps: 0 };
          }
          colItemMap[targetCol].items.push(it);
          colItemMap[targetCol].hps += Number(it.hps) || 0;
        });
      });

      // Write Row 11 HPS values for active columns
      Object.entries(colItemMap).forEach(([col, info]) => {
        if (info.hps > 0) {
          valUpdates[`${col}11`] = { val: info.hps, type: 'n' };
        }
      });

      const wwHpsTotal = wwCols.reduce((s, c) => s + (colItemMap[c]?.hps || 0), 0);
      const ptHpsTotal = ptCols.reduce((s, c) => s + (colItemMap[c]?.hps || 0), 0);
      const qaHpsTotal = [...stCols, ...teCols].reduce((s, c) => s + (colItemMap[c]?.hps || 0), 0);

      fUpdates.K11 = { val: wwHpsTotal > 0 ? wwHpsTotal : '', isStr: false };
      fUpdates.Q11 = { val: ptHpsTotal > 0 ? ptHpsTotal : '', isStr: false };
      fUpdates.W11 = { val: qaHpsTotal > 0 ? qaHpsTotal : '', isStr: false };
      if (isJhsTemplate) {
        valUpdates.M11 = { val: wwDec, type: 'n' };
        valUpdates.S11 = { val: ptDec, type: 'n' };
        valUpdates.Y11 = { val: qaDec, type: 'n' };
      } else {
        fUpdates.M11 = { val: wwDec, isStr: false };
        fUpdates.S11 = { val: ptDec, isStr: false };
        fUpdates.Y11 = { val: qaDec, isStr: false };
      }

      const populateLearnerTermRow = (rowNum, learner) => {
        if (!learner) {
          fUpdates[`B${rowNum}`] = { val: 0, isStr: false };
          allScoreCols.forEach(col => {
            valUpdates[`${col}${rowNum}`] = { val: '', type: 's' };
          });
          formulaCols.forEach(col => {
            fUpdates[`${col}${rowNum}`] = { val: '', isStr: false };
          });
          return;
        }

        const lName = this.formatEcrLearnerName(learner);
        fUpdates[`B${rowNum}`] = { val: lName, isStr: true };
        const lScores = scoresMap[learner.id] || {};

        allScoreCols.forEach(col => {
          const info = colItemMap[col];
          if (!info || !info.items.length) {
            valUpdates[`${col}${rowNum}`] = { val: '', type: 's' };
            return;
          }
          let sumScore = 0;
          let countScored = 0;
          info.items.forEach(it => {
            const raw = lScores[it.id];
            if (raw !== undefined && raw !== null && raw !== '' && !isNaN(Number(raw))) {
              sumScore += Number(raw);
              countScored++;
            }
          });
          if (countScored > 0) {
            valUpdates[`${col}${rowNum}`] = { val: sumScore, type: 'n' };
          } else {
            valUpdates[`${col}${rowNum}`] = { val: '', type: 's' };
          }
        });

        const sumCols = cols => {
          let tot = 0;
          let cnt = 0;
          cols.forEach(c => {
            const info = colItemMap[c];
            if (!info) return;
            info.items.forEach(it => {
              const raw = lScores[it.id];
              if (raw !== undefined && raw !== null && raw !== '' && !isNaN(Number(raw))) {
                tot += Number(raw);
                cnt++;
              }
            });
          });
          return cnt > 0 ? tot : '';
        };

        const kVal = sumCols(wwCols);
        const lVal = kVal !== '' && wwHpsTotal > 0 ? Number(((kVal / wwHpsTotal) * 100).toFixed(2)) : '';
        const mVal = lVal !== '' ? Number((lVal * wwDec).toFixed(2)) : '';

        const qVal = sumCols(ptCols);
        const rVal = qVal !== '' && ptHpsTotal > 0 ? Number(((qVal / ptHpsTotal) * 100).toFixed(2)) : '';
        const sVal = rVal !== '' ? Number((rVal * ptDec).toFixed(2)) : '';

        const wVal = sumCols([...stCols, ...teCols]);
        const xVal = wVal !== '' && qaHpsTotal > 0 ? Number(((wVal / qaHpsTotal) * 100).toFixed(2)) : '';
        const yVal = xVal !== '' ? Number((xVal * qaDec).toFixed(2)) : '';

        const allThreePresent = mVal !== '' && sVal !== '' && yVal !== '';
        const zVal = allThreePresent ? Number((mVal + sVal + yVal).toFixed(2)) : '';
        const transFn =
          cls.transmutationMode === 'do8_2015'
            ? window.transmuteDepEdGrade
            : window.transmuteSshsTrimesterGrade || window.transmuteDepEdGrade;
        const aaVal =
          zVal !== ''
            ? cls.useTransmutation !== false && transFn
              ? transFn(zVal)
              : Math.round(zVal)
            : '';
        const abVal =
          aaVal !== '' && window.getEcrLetterAndDescriptor
            ? window.getEcrLetterAndDescriptor(aaVal).letter
            : '';

        if (aaVal !== '') {
          termTransmutedByLearner[termNum][learner.id] = aaVal;
        }

        fUpdates[`K${rowNum}`] = { val: kVal, isStr: false };
        fUpdates[`L${rowNum}`] = { val: lVal, isStr: false };
        fUpdates[`M${rowNum}`] = { val: mVal, isStr: false };
        fUpdates[`Q${rowNum}`] = { val: qVal, isStr: false };
        fUpdates[`R${rowNum}`] = { val: rVal, isStr: false };
        fUpdates[`S${rowNum}`] = { val: sVal, isStr: false };
        fUpdates[`W${rowNum}`] = { val: wVal, isStr: false };
        fUpdates[`X${rowNum}`] = { val: xVal, isStr: false };
        fUpdates[`Y${rowNum}`] = { val: yVal, isStr: false };
        fUpdates[`Z${rowNum}`] = { val: zVal, isStr: false };
        fUpdates[`AA${rowNum}`] = { val: aaVal, isStr: false };
        fUpdates[`AB${rowNum}`] = { val: abVal, isStr: true };
      };

      for (let i = 0; i < 50; i++) {
        populateLearnerTermRow(13 + i, males[i]);
        populateLearnerTermRow(64 + i, females[i]);
      }

      tXml = this.batchPatchXmlCells(tXml, valUpdates, fUpdates);
      zip.file(sheetPath, tXml);
    }

    // 5. Patch AVE sheet (sheet6.xml) cached formula values
    if (zip.file('xl/worksheets/sheet6.xml')) {
      let aveXml = await zip.file('xl/worksheets/sheet6.xml').async('string');
      const aveFUpdates = {
        D5: { val: String(prof.region || 'CARAGA').toUpperCase(), isStr: true },
        P5: { val: String(prof.division || 'AGUSAN DEL NORTE').toUpperCase(), isStr: true },
        AB5: { val: schoolIdVal, isStr: isNaN(Number(schoolIdVal)) },
        D6: { val: String(prof.schoolName || 'JALIOBONG NATIONAL HIGH SCHOOL').toUpperCase(), isStr: true },
        AB6: { val: String(sec.schoolYear || prof.schoolYear || '2026-2027'), isStr: true },
        N9: { val: `${gradeNum} - ${shortSection.toUpperCase()}`, isStr: true },
        Z9: { val: subjectNameVal, isStr: true }
      };
      if (isJhsTemplate) {
        aveFUpdates.Z10 = { val: teacherNameVal, isStr: true };
      } else {
        aveFUpdates.I10 = { val: teacherNameVal, isStr: true };
        aveFUpdates.Z10 = { val: subjectTypeVal, isStr: true };
      }

      const populateAveRow = (rowNum, learner) => {
        if (!learner) {
          aveFUpdates[`B${rowNum}`] = { val: 0, isStr: false };
          ['H', 'P', 'V', 'Z', 'AC', 'XFD'].forEach(col => {
            aveFUpdates[`${col}${rowNum}`] = { val: '', isStr: false };
          });
          return;
        }
        aveFUpdates[`B${rowNum}`] = { val: this.formatEcrLearnerName(learner), isStr: true };
        const t1 = termTransmutedByLearner[1][learner.id] ?? '';
        const t2 = termTransmutedByLearner[2][learner.id] ?? '';
        const t3 = termTransmutedByLearner[3][learner.id] ?? '';
        const allT = t1 !== '' && t2 !== '' && t3 !== '';
        const avg = allT ? Math.round((Number(t1) + Number(t2) + Number(t3)) / 3) : '';
        const desc =
          avg !== '' && window.getEcrLetterAndDescriptor
            ? window.getEcrLetterAndDescriptor(avg).descriptor
            : '';

        aveFUpdates[`H${rowNum}`] = { val: t1, isStr: false };
        aveFUpdates[`P${rowNum}`] = { val: t2, isStr: false };
        aveFUpdates[`V${rowNum}`] = { val: t3, isStr: false };
        aveFUpdates[`Z${rowNum}`] = { val: avg, isStr: false };
        aveFUpdates[`XFD${rowNum}`] = { val: avg, isStr: false };
        aveFUpdates[`AC${rowNum}`] = { val: desc, isStr: true };
      };

      for (let i = 0; i < 50; i++) {
        populateAveRow(13 + i, males[i]);
        populateAveRow(64 + i, females[i]);
      }

      aveXml = this.batchPatchXmlCells(aveXml, {}, aveFUpdates);
      zip.file('xl/worksheets/sheet6.xml', aveXml);
    }

    return zip;
  },

  async exportOfficialEcr(classroom, section, teacherProfile) {
    if (!window.JSZip) {
      for (let i = 0; i < 20; i++) {
        await new Promise(r => setTimeout(r, 100));
        if (window.JSZip) break;
      }
      if (!window.JSZip) {
        throw new Error('JSZip library is still loading. Please check your internet connection and refresh.');
      }
    }

    const keyStage =
      section?.keyStage && section.keyStage !== 'all'
        ? section.keyStage
        : window.getSectionKeyStage
        ? window.getSectionKeyStage(section)
        : window.getKeyStageFromGrade
        ? window.getKeyStageFromGrade(section?.gradeLevel)
        : 'ks4';
    const isJhsTemplate = keyStage !== 'ks4';
    const templatePath = isJhsTemplate
      ? 'templates/ECR_JHS_Official_Template.xlsx'
      : 'templates/ECR_SHS_Official_Template.xlsx';

    const arrayBuffer = await this.loadTemplateArrayBuffer(templatePath);
    const zip = await window.JSZip.loadAsync(arrayBuffer);

    const learners = (section && section.learners) || [];
    const sortFn = (a, b) =>
      `${a.lastName || ''}, ${a.firstName || ''}`.localeCompare(`${b.lastName || ''}, ${b.firstName || ''}`);
    const males = learners.filter(l => l.gender === 'Male').sort(sortFn);
    const females = learners.filter(l => l.gender === 'Female').sort(sortFn);

    await this.populateEcrWorkbookZip(zip, classroom, section, teacherProfile, males, females, isJhsTemplate);

    const outBlob = await zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    const cleanSubj = String(classroom?.subjectName || 'Subject').replace(/[^a-z0-9]/gi, '_');
    const cleanSec = String(section?.name || 'Section').replace(/[^a-z0-9]/gi, '_');
    const ksTag = isJhsTemplate ? 'JHS' : 'SHS';
    const fileName = `DepEd_ECR_${ksTag}_Trimester_${cleanSubj}_${cleanSec}.xlsx`;

    this.triggerBlobDownload(outBlob, fileName);
    return fileName;
  },

  // =========================================================================
  // OFFICIAL TRIMESTER E-CLASS RECORD (.XLSX / .XLS) PARSER / IMPORTER
  // Reads INPUT DATA, TERM 1, TERM 2, TERM 3 from the official ECR template
  // =========================================================================
  parseEcrNameString(rawName) {
    const clean = String(rawName || '').trim();
    if (!clean || clean === '0') return null;

    let lastName = '';
    let firstName = '';
    let middleName = '';
    let middleInitial = '';
    let nameExt = '';

    if (clean.includes(',')) {
      const parts = clean.split(',').map(s => s.trim());
      lastName = parts[0] || '';
      let rest = parts.slice(1).join(' ').trim();

      // Extract trailing middle initial like "JAMES SATHUR A."
      const miMatch = rest.match(/^(.*?)\s+([A-Za-z])\.?$/);
      if (miMatch) {
        firstName = miMatch[1].trim();
        middleInitial = miMatch[2].toUpperCase();
        middleName = middleInitial;
      } else {
        firstName = rest;
      }
    } else {
      const words = clean.split(/\s+/);
      if (words.length >= 2) {
        lastName = words[words.length - 1];
        firstName = words.slice(0, -1).join(' ');
      } else {
        lastName = clean;
      }
    }

    // Check for JR., SR., III in firstName
    const extMatch = firstName.match(/^(.*?)\s+(JR\.?|SR\.?|II|III|IV|V)$/i);
    if (extMatch) {
      firstName = extMatch[1].trim();
      nameExt = extMatch[2].toUpperCase();
    }

    const toTitleCase = str =>
      String(str || '')
        .toLowerCase()
        .replace(/(?:^|\s|-)\S/g, ch => ch.toUpperCase());

    if (!lastName) return null;
    return {
      lastName: toTitleCase(lastName),
      firstName: toTitleCase(firstName) || '—',
      middleName: toTitleCase(middleName),
      middleInitial,
      nameExt
    };
  },

  parseEcrWorkbook(wb, filename = '') {
    const XLSX = window.XLSX;
    if (!XLSX || !wb || !wb.SheetNames || !wb.SheetNames.length) {
      throw new Error('Invalid E-Class Record Excel workbook.');
    }

    const inputSheetName = wb.SheetNames.find(n => /input\s*data/i.test(n));
    const term1SheetName = wb.SheetNames.find(n => /term\s*1|1st\s*term|quarter\s*1|q1/i.test(n));
    const term2SheetName = wb.SheetNames.find(n => /term\s*2|2nd\s*term|quarter\s*2|q2/i.test(n));
    const term3SheetName = wb.SheetNames.find(n => /term\s*3|3rd\s*term|quarter\s*3|q3/i.test(n));
    const aveSheetName = wb.SheetNames.find(n => /^ave$/i.test(n.trim()) || /summary|average|final/i.test(n));

    if (!inputSheetName && !term1SheetName) {
      throw new Error('This file does not appear to be an Official DepEd E-Class Record (missing INPUT DATA or TERM 1 tab).');
    }

    const getVal = (ws, addr) => {
      if (!ws || !ws[addr]) return '';
      const c = ws[addr];
      const v = c.v !== undefined && c.v !== null ? String(c.v).trim() : String(c.w || '').trim();
      return v;
    };

    const wsInput = inputSheetName ? wb.Sheets[inputSheetName] : null;
    const wsT1 = term1SheetName ? wb.Sheets[term1SheetName] : null;
    const wsT2 = term2SheetName ? wb.Sheets[term2SheetName] : null;

    // Detect JHS vs SHS E-Class Record Template
    const inputTitle = getVal(wsInput, 'D3');
    const labelB23 = getVal(wsInput, 'B23') || getVal(wsInput, 'C23');
    const labelB26 = getVal(wsInput, 'B26') || getVal(wsInput, 'C26');
    const rawGradeInput = getVal(wsInput, 'F24');
    const rawGradeMatch = String(rawGradeInput).match(/\d+/);
    const rawGradeNum = rawGradeMatch ? Number(rawGradeMatch[0]) : null;
    const isJhsTemplate =
      /for\s*jhs|\bjhs\b/i.test(inputTitle) ||
      (!/track/i.test(labelB23) && /^section$/i.test(labelB26)) ||
      (rawGradeNum !== null && rawGradeNum >= 7 && rawGradeNum <= 10);

    // 1. Extract School, Teacher, Section & Subject metadata
    const region = getVal(wsInput, 'F10') || getVal(wsT1, 'G4') || 'CARAGA';
    const division = getVal(wsInput, 'F11') || getVal(wsT1, 'R4') || 'AGUSAN DEL NORTE';
    const schoolId = getVal(wsInput, 'F13') || getVal(wsT1, 'R5') || '304687';
    const schoolName = getVal(wsInput, 'F14') || getVal(wsT1, 'G5') || 'JALIOBONG NATIONAL HIGH SCHOOL';
    const schoolYear = getVal(wsInput, 'F16') || getVal(wsT1, 'Z5') || '2026-2027';
    const teacherName =
      getVal(wsInput, 'F22') ||
      (isJhsTemplate ? getVal(wsT1, 'T8') : getVal(wsT1, 'S7')) ||
      'JHON LLOYD Z. BANTIGUE';
    const trackRaw = isJhsTemplate ? '' : getVal(wsInput, 'F23') || getVal(wsT1, 'S8') || 'ACADEMIC';
    const gradeRaw = rawGradeInput || (isJhsTemplate ? '7' : '11');
    const secNameShort = isJhsTemplate
      ? getVal(wsInput, 'F26') || getVal(wsInput, 'F25') || 'MAXWELL'
      : getVal(wsInput, 'F25') || 'SHELDON';
    const subjectType = isJhsTemplate
      ? 'Core Subject (All Tracks)'
      : getVal(wsInput, 'F26') || getVal(wsT1, 'Z8') || 'Core Subject (All Tracks)';
    const customSubject = getVal(wsInput, 'F30');
    const subjectNameRaw =
      customSubject ||
      getVal(wsInput, 'F28') ||
      (isJhsTemplate ? getVal(wsT1, 'T7') : getVal(wsT1, 'Z7')) ||
      (isJhsTemplate ? 'FILIPINO' : 'GENERAL MATHEMATICS');

    const gradeNumMatch = String(gradeRaw).match(/\d+/);
    const gradeNum = gradeNumMatch ? Number(gradeNumMatch[0]) : isJhsTemplate ? 7 : 11;
    const gradeLevel = `Grade ${gradeNum}`;
    const keyStage =
      gradeNum >= 11 ? 'ks4' : gradeNum >= 7 ? 'ks3' : gradeNum >= 4 ? 'ks2' : 'ks1';

    const fullSectionName =
      secNameShort.toLowerCase().includes('grade')
        ? secNameShort
        : `${gradeLevel} - ${secNameShort}`;

    const trackStrand =
      keyStage === 'ks4'
        ? trackRaw.toUpperCase().includes('TECH') || trackRaw.toUpperCase().includes('TVL')
          ? 'TVL / TechPro Track'
          : 'Academic Track'
        : 'MATATAG / K to 12 Basic Education';

    // Map Subject Type / JHS Term Weights to component weights (WW, PT, ST, TE)
    let weights = { ww: 20, pt: 50, st: 15, te: 15 };
    if (isJhsTemplate) {
      const readPct = addr => {
        const raw = Number(getVal(wsT1, addr) || getVal(wsT2, addr));
        if (!raw || isNaN(raw)) return null;
        return raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
      };
      const wWw = readPct('M11');
      const wPt = readPct('S11');
      const wQa = readPct('Y11');
      if (wWw !== null && wPt !== null && wQa !== null && wWw + wPt + wQa === 100) {
        const stShare = Math.round(wQa / 2);
        weights = { ww: wWw, pt: wPt, st: stShare, te: wQa - stShare };
      }
    } else if (/field\s*experience|sports\s*and\s*arts/i.test(subjectType)) {
      weights = { ww: 15, pt: 70, st: 10, te: 5 };
    } else if (/techpro.*all\s*other/i.test(subjectType)) {
      weights = { ww: 15, pt: 65, st: 10, te: 10 };
    } else if (/work\s*immersion/i.test(subjectType)) {
      weights = { ww: 20, pt: 80, st: 0, te: 0 };
    }

    // 2. Extract Male (50 slots) and Female (50 slots) Learners
    const learners = [];
    const maleSlots = []; // { slotIndex, learner }
    const femaleSlots = []; // { slotIndex, learner }
    const avatars = window.LEARNER_AVATARS || ['🦁', '🚀', '🌟', '🐼', '🦊', '🦋'];

    for (let i = 0; i < 50; i++) {
      const mRaw = wsInput ? getVal(wsInput, `L${11 + i}`) : getVal(wsT1, `B${13 + i}`);
      const mParsed = this.parseEcrNameString(mRaw);
      if (mParsed) {
        const lrnObj = {
          id: `lrn-ecr-m-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          lrn: `136458${String(200001 + learners.length).slice(-6)}`,
          ...mParsed,
          gender: 'Male',
          birthDate: gradeNum >= 11 ? '05/14/2009' : '06/15/2013',
          age: gradeNum >= 11 ? 17 : 13,
          religion: 'Roman Catholic',
          addressCity: division,
          addressProvince: region,
          learningModality: 'Face to Face',
          avatar: avatars[learners.length % avatars.length],
          status: 'Active'
        };
        learners.push(lrnObj);
        maleSlots.push({ slotIndex: i, learner: lrnObj });
      }
    }

    for (let i = 0; i < 50; i++) {
      const fRaw = wsInput ? getVal(wsInput, `O${11 + i}`) : getVal(wsT1, `B${64 + i}`);
      const fParsed = this.parseEcrNameString(fRaw);
      if (fParsed) {
        const lrnObj = {
          id: `lrn-ecr-f-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 5)}`,
          lrn: `136458${String(200001 + learners.length).slice(-6)}`,
          ...fParsed,
          gender: 'Female',
          birthDate: gradeNum >= 11 ? '08/20/2009' : '09/18/2013',
          age: gradeNum >= 11 ? 17 : 13,
          religion: 'Roman Catholic',
          addressCity: division,
          addressProvince: region,
          learningModality: 'Face to Face',
          avatar: avatars[learners.length % avatars.length],
          status: 'Active'
        };
        learners.push(lrnObj);
        femaleSlots.push({ slotIndex: i, learner: lrnObj });
      }
    }

    // 3. Extract Term 1, Term 2, Term 3 HPS & Learner Scores
    const wwCols = ['F', 'G', 'H', 'I', 'J'];
    const ptCols = ['N', 'O', 'P'];
    const stCols = ['T', 'U'];
    const teCols = ['V'];

    const parseTermSheet = ws => {
      const buildItems = (cols, prefix, labelPrefix, defaultHps) =>
        cols.map((col, idx) => {
          const rawHps = ws ? getVal(ws, `${col}11`) : '';
          const numHps = Number(rawHps);
          const hasExplicitHps = rawHps !== '' && !isNaN(numHps) && numHps > 0;
          return {
            id: `${prefix}${idx + 1}`,
            label: `${labelPrefix}${idx + 1}`,
            hps: hasExplicitHps ? numHps : defaultHps,
            hasExplicitHps
          };
        });

      const wwItems = buildItems(wwCols, 'ww', 'WW ', 20);
      const ptItems = buildItems(ptCols, 'pt', 'PT ', 30);
      const stItems = buildItems(stCols, 'st', 'SA ', 30);
      const teItems = [
        (() => {
          const rawHps = ws ? getVal(ws, 'V11') : '';
          const numHps = Number(rawHps);
          const hasExplicitHps = rawHps !== '' && !isNaN(numHps) && numHps > 0;
          return {
            id: 'te1',
            label: 'TE',
            hps: hasExplicitHps ? numHps : 50,
            hasExplicitHps
          };
        })()
      ];

      const scores = {};
      let totalScoresCount = 0;

      const cachedGrades = {};
      const readRowScores = (rowNum, learnerId) => {
        if (!ws) return;
        scores[learnerId] = {};
        const readGroup = (cols, items) => {
          cols.forEach((col, idx) => {
            const raw = getVal(ws, `${col}${rowNum}`);
            if (raw !== '' && !isNaN(Number(raw))) {
              scores[learnerId][items[idx].id] = Number(raw);
              totalScoresCount++;
            }
          });
        };
        readGroup(wwCols, wwItems);
        readGroup(ptCols, ptItems);
        readGroup(stCols, stItems);
        readGroup(teCols, teItems);

        const rawAA = getVal(ws, `AA${rowNum}`);
        if (rawAA !== '' && !isNaN(Number(rawAA))) {
          const g = Number(rawAA);
          if (g >= 50 && g <= 100) cachedGrades[learnerId] = Math.round(g);
        }
      };

      maleSlots.forEach(({ slotIndex, learner }) => readRowScores(13 + slotIndex, learner.id));
      femaleSlots.forEach(({ slotIndex, learner }) => readRowScores(64 + slotIndex, learner.id));

      return {
        ww: { items: wwItems },
        pt: { items: ptItems },
        st: { items: stItems },
        te: { items: teItems },
        scores,
        cachedGrades,
        totalScoresCount
      };
    };

    const terms = {
      1: parseTermSheet(wsT1),
      2: parseTermSheet(term2SheetName ? wb.Sheets[term2SheetName] : null),
      3: parseTermSheet(term3SheetName ? wb.Sheets[term3SheetName] : null)
    };

    // 4. Extract Final / Term Grades per Learner (prefers AVE / cached TERM AA values, falls back to computing from raw item scores)
    const wsAve = aveSheetName ? wb.Sheets[aveSheetName] : null;
    const parseValidGrade = raw => {
      if (raw === '' || raw === null || raw === undefined) return null;
      const n = Number(raw);
      if (!isFinite(n) || n < 50 || n > 100) return null;
      return Math.round(n);
    };
    const computeFallbackTermGrade = (termData, learnerId) => {
      if (!termData) return null;
      const lScores = (termData.scores && termData.scores[learnerId]) || {};
      const wwHps = termData.ww.items.reduce((s, it) => s + (Number(it.hps) || 0), 0);
      const ptHps = termData.pt.items.reduce((s, it) => s + (Number(it.hps) || 0), 0);
      const stHps = termData.st.items.reduce((s, it) => s + (Number(it.hps) || 0), 0);
      const teHps = termData.te.items.reduce((s, it) => s + (Number(it.hps) || 0), 0);
      const sumGrp = items => {
        let tot = 0;
        let cnt = 0;
        items.forEach(it => {
          const v = lScores[it.id];
          if (v !== undefined && v !== null && v !== '' && !isNaN(Number(v))) {
            tot += Number(v);
            cnt++;
          }
        });
        return { tot, cnt };
      };
      const ww = sumGrp(termData.ww.items);
      const pt = sumGrp(termData.pt.items);
      const qaItems = [...termData.st.items, ...termData.te.items];
      const qa = sumGrp(qaItems);
      const qaHps = stHps + teHps;
      const qaWeight = (Number(weights.st) || 0) + (Number(weights.te) || 0);
      const anyScore = ww.cnt > 0 || pt.cnt > 0 || qa.cnt > 0;
      if (!anyScore) return null;

      let weightedSum = 0;
      let activeWeight = 0;
      if (ww.cnt > 0 && wwHps > 0 && weights.ww > 0) {
        weightedSum += (ww.tot / wwHps) * weights.ww;
        activeWeight += weights.ww;
      }
      if (pt.cnt > 0 && ptHps > 0 && weights.pt > 0) {
        weightedSum += (pt.tot / ptHps) * weights.pt;
        activeWeight += weights.pt;
      }
      if (qa.cnt > 0 && qaHps > 0 && qaWeight > 0) {
        weightedSum += (qa.tot / qaHps) * qaWeight;
        activeWeight += qaWeight;
      }
      if (activeWeight <= 0) return null;
      const initialGrade = Number(((weightedSum / activeWeight) * 100).toFixed(2));
      const transFn = window.transmuteSshsTrimesterGrade || window.transmuteDepEdGrade;
      return transFn ? transFn(initialGrade) : Math.round(initialGrade);
    };

    const extractedGradesByLearnerId = {};
    const collectGradesForSlot = (rowNum, learner) => {
      const aveT1 = wsAve ? parseValidGrade(getVal(wsAve, `H${rowNum}`)) : null;
      const aveT2 = wsAve ? parseValidGrade(getVal(wsAve, `P${rowNum}`)) : null;
      const aveT3 = wsAve ? parseValidGrade(getVal(wsAve, `V${rowNum}`)) : null;
      const aveFinal = wsAve ? parseValidGrade(getVal(wsAve, `Z${rowNum}`)) : null;

      const t1 = aveT1 !== null ? aveT1 : (terms[1].cachedGrades[learner.id] ?? computeFallbackTermGrade(terms[1], learner.id));
      const t2 = aveT2 !== null ? aveT2 : (terms[2].cachedGrades[learner.id] ?? computeFallbackTermGrade(terms[2], learner.id));
      const t3 = aveT3 !== null ? aveT3 : (terms[3].cachedGrades[learner.id] ?? computeFallbackTermGrade(terms[3], learner.id));

      let finalGrade = aveFinal;
      if (finalGrade === null) {
        const present = [t1, t2, t3].filter(v => typeof v === 'number');
        if (present.length > 0) {
          finalGrade = Math.round(present.reduce((s, v) => s + v, 0) / present.length);
        }
      }

      extractedGradesByLearnerId[learner.id] = {
        t1: t1 !== null ? t1 : null,
        t2: t2 !== null ? t2 : null,
        t3: t3 !== null ? t3 : null,
        final: finalGrade !== null ? finalGrade : null
      };
    };

    maleSlots.forEach(({ slotIndex, learner }) => collectGradesForSlot(13 + slotIndex, learner));
    femaleSlots.forEach(({ slotIndex, learner }) => collectGradesForSlot(64 + slotIndex, learner));

    return {
      templateKind: isJhsTemplate ? 'jhs' : 'shs',
      schoolInfo: {
        schoolName,
        schoolId,
        division,
        region,
        schoolYear,
        teacherName
      },
      sectionInfo: {
        name: fullSectionName,
        shortName: secNameShort,
        gradeLevel,
        keyStage,
        schoolYear,
        semester: 'First Semester',
        trackStrand
      },
      classroomInfo: {
        subjectName: subjectNameRaw,
        ecrSubjectType: subjectType,
        weights,
        useTransmutation: true,
        transmutationMode: 'sshs_trimester',
        combineStTe: true
      },
      learners,
      terms,
      extractedGradesByLearnerId
    };
  },

  // =========================================================================
  // DEPED CONSOLIDATED MASTER SUMMARY OF GRADES (.XLSX) EXPORTER
  // Generates a comprehensive multi-subject master grade sheet with:
  // - DepEd Official School & Section Headers
  // - Two-tier multi-subject layout
  // - Learner ratings per learning area / subject
  // - General Average, Failed count, Action Taken (PROMOTED/REMEDIAL/RETAINED)
  // - DepEd DO 36 s. 2016 Academic Distinctions
  // - Male/Female gender grouping with subtotal averages & section averages
  // - Promotional status summary statistics matrix
  // - DepEd Sign-off block (Adviser & Principal)
  // =========================================================================
  exportConsolidatedMasterXlsx(section, classrooms, teacherProfile, learnersSummary, options = {}) {
    if (!window.XLSX) {
      throw new Error('XLSX library not loaded. Please ensure xlsx.full.min.js is present.');
    }

    const sec = section || {};
    const prof = teacherProfile || {};
    const clss = classrooms || [];
    const enriched = learnersSummary || [];

    const wb = window.XLSX.utils.book_new();
    const wsData = [];
    const merges = [];

    const totalSubjs = clss.length;
    const endSubjCol = 3 + totalSubjs;
    const lastCol = Math.max(7, endSubjCol + 4);

    const termKey = options.termKey || 'final';
    const termLabel = options.termLabel || (termKey === 'final' ? 'Final Rating (All Terms 1–3 Cumulative)' : `Term ${termKey}`);
    const isFinalRating = termKey === 'final';

    // Row 0-3: Official DepEd School Header
    wsData.push(['Republic of the Philippines']);
    wsData.push(['Department of Education']);
    wsData.push([
      `${prof.region || 'NCR'} • Schools Division of ${prof.division || 'Quezon City'} • ${prof.district || 'District I'}`
    ]);
    wsData.push([
      `${prof.schoolName || 'School Name'} • School ID: ${prof.schoolId || '—'}`
    ]);
    wsData.push([]);
    wsData.push([`CONSOLIDATED SUMMARY OF GRADES ACROSS ALL SUBJECTS — ${termLabel.toUpperCase()}`]);
    wsData.push([
      `Grade & Section: ${sec.name || '—'}`,
      '',
      '',
      '',
      `School Year: ${sec.schoolYear || prof.schoolYear || '2026-2027'}`,
      '',
      `Grading Scope: ${termLabel}`
    ]);
    wsData.push([
      `Class Adviser: ${prof.name || 'Teacher'}`,
      '',
      '',
      '',
      `Total Enrolled: ${sec.learners?.length || enriched.length}`,
      '',
      `Date Generated: ${new Date().toLocaleDateString('en-PH', { month: 'long', day: 'numeric', year: 'numeric' })}`
    ]);
    wsData.push([]);

    // Header Tier 1 (Row 9)
    const tier1 = ['LEARNER BASIC INFORMATION', '', '', ''];
    for (let i = 0; i < totalSubjs; i++) {
      tier1.push(i === 0 ? `LEARNING AREAS / SUBJECTS (${isFinalRating ? 'FINAL RATINGS' : `TERM ${termKey} RATINGS`})` : '');
    }
    tier1.push('CONSOLIDATED EVALUATION', '', '', '');
    wsData.push(tier1);

    // Header Tier 2 (Row 10)
    const tier2 = [
      'NO.',
      'LRN',
      "LEARNER'S FULL NAME (Last Name, First Name, M.I.)",
      'GENDER'
    ];
    clss.forEach(c => {
      tier2.push((c.subjectName || 'Subject').toUpperCase());
    });
    tier2.push(
      'GENERAL AVERAGE',
      'FAILED SUBJ.',
      'ACTION TAKEN',
      'ACADEMIC DISTINCTION'
    );
    wsData.push(tier2);

    // Merges for header titles
    merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: lastCol } });
    merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: lastCol } });
    merges.push({ s: { r: 2, c: 0 }, e: { r: 2, c: lastCol } });
    merges.push({ s: { r: 3, c: 0 }, e: { r: 3, c: lastCol } });
    merges.push({ s: { r: 5, c: 0 }, e: { r: 5, c: lastCol } });

    // Merges for Tier 1
    merges.push({ s: { r: 9, c: 0 }, e: { r: 9, c: 3 } });
    if (totalSubjs > 0) {
      merges.push({ s: { r: 9, c: 4 }, e: { r: 9, c: endSubjCol } });
      merges.push({ s: { r: 9, c: endSubjCol + 1 }, e: { r: 9, c: lastCol } });
    }

    // Separate males and females
    const males = enriched.filter(x => (x.learner?.gender || '').toLowerCase() === 'male');
    const females = enriched.filter(x => (x.learner?.gender || '').toLowerCase() === 'female');

    const appendGroupRows = (genderLabel, groupItems) => {
      const bannerRowIdx = wsData.length;
      wsData.push([`${genderLabel.toUpperCase()} (${groupItems.length} LEARNERS)`]);
      merges.push({ s: { r: bannerRowIdx, c: 0 }, e: { r: bannerRowIdx, c: lastCol } });

      groupItems.forEach((item, idx) => {
        const l = item.learner;
        const fullName = `${l.lastName || ''}, ${l.firstName || ''}${l.middleInitial ? ' ' + l.middleInitial + '.' : ''}`;
        const row = [
          idx + 1,
          l.lrn ? String(l.lrn) : '',
          fullName,
          l.gender || genderLabel
        ];

        clss.forEach(c => {
          const sGrade = item.subjectGrades && item.subjectGrades[c.id];
          row.push(sGrade && typeof sGrade.finalGrade === 'number' ? sGrade.finalGrade : '—');
        });

        row.push(
          typeof item.generalAverage === 'number' ? item.generalAverage : '—',
          typeof item.failedCount === 'number' ? item.failedCount : 0,
          item.actionTaken || 'PROMOTED',
          item.distinction?.label || 'Passed'
        );
        wsData.push(row);
      });

      // Group Average Row
      if (groupItems.length > 0 && totalSubjs > 0) {
        const avgRow = ['', '', `${genderLabel.toUpperCase()} AVERAGE`, ''];
        clss.forEach(c => {
          const grades = groupItems
            .map(x => x.subjectGrades?.[c.id]?.finalGrade)
            .filter(g => typeof g === 'number' && !isNaN(g));
          const avg = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
          avgRow.push(avg !== '—' ? Number(avg) : '—');
        });

        const genAvgs = groupItems
          .map(x => x.generalAverage)
          .filter(g => typeof g === 'number' && !isNaN(g));
        const overallGroupAvg = genAvgs.length ? (genAvgs.reduce((a, b) => a + b, 0) / genAvgs.length).toFixed(1) : '—';
        avgRow.push(overallGroupAvg !== '—' ? Number(overallGroupAvg) : '—');
        avgRow.push('', '', '');
        wsData.push(avgRow);
      }
    };

    appendGroupRows('Male', males);
    wsData.push([]);
    appendGroupRows('Female', females);

    // Section Overall Average Row
    if (enriched.length > 0 && totalSubjs > 0) {
      wsData.push([]);
      const secAvgRow = ['', '', 'SECTION OVERALL AVERAGE', ''];
      clss.forEach(c => {
        const grades = enriched
          .map(x => x.subjectGrades?.[c.id]?.finalGrade)
          .filter(g => typeof g === 'number' && !isNaN(g));
        const avg = grades.length ? (grades.reduce((a, b) => a + b, 0) / grades.length).toFixed(1) : '—';
        secAvgRow.push(avg !== '—' ? Number(avg) : '—');
      });
      const genAvgs = enriched
        .map(x => x.generalAverage)
        .filter(g => typeof g === 'number' && !isNaN(g));
      const secGenAvg = genAvgs.length ? (genAvgs.reduce((a, b) => a + b, 0) / genAvgs.length).toFixed(1) : '—';
      secAvgRow.push(secGenAvg !== '—' ? Number(secGenAvg) : '—');
      secAvgRow.push('', '', '');
      wsData.push(secAvgRow);
    }

    // Summary Statistics Matrix (DepEd DO 8 / DO 36 Format)
    wsData.push([]);
    const statsStart = wsData.length;
    wsData.push(['SUMMARY OF PROMOTIONAL STATUS & ACADEMIC DISTINCTIONS']);
    merges.push({ s: { r: statsStart, c: 0 }, e: { r: statsStart, c: 3 } });

    wsData.push(['INDICATOR / CATEGORY', 'MALE', 'FEMALE', 'TOTAL']);

    const calcCounts = fn => {
      const m = males.filter(fn).length;
      const f = females.filter(fn).length;
      return [m, f, m + f];
    };

    const countPromoted = calcCounts(x => x.actionTaken === 'PROMOTED');
    const countRemedial = calcCounts(x => x.actionTaken === 'REMEDIAL' || (x.failedCount >= 1 && x.failedCount <= 2));
    const countRetained = calcCounts(x => x.actionTaken === 'RETAINED' || x.failedCount >= 3 || x.generalAverage < 75);

    const countHighest = calcCounts(x => x.distinction?.tier === 'highest');
    const countHigh = calcCounts(x => x.distinction?.tier === 'high');
    const countHonors = calcCounts(x => x.distinction?.tier === 'honors');

    const rowLabelPromoted = isFinalRating ? 'Promoted (No Deficiencies)' : `Passed Term ${termKey} (No Deficiencies)`;
    const rowLabelRemedial = isFinalRating ? 'Conditional / Remedial (1–2 Deficiencies)' : `At-Risk / Deficient in Term ${termKey} (1–2 Failed Subjects)`;
    const rowLabelRetained = isFinalRating ? 'Retained (3+ Deficiencies or Gen Avg < 75)' : `Critical At-Risk in Term ${termKey} (3+ Failed or Gen Avg < 75)`;

    wsData.push([rowLabelPromoted, countPromoted[0], countPromoted[1], countPromoted[2]]);
    wsData.push([rowLabelRemedial, countRemedial[0], countRemedial[1], countRemedial[2]]);
    wsData.push([rowLabelRetained, countRetained[0], countRetained[1], countRetained[2]]);
    wsData.push([`With Highest Honors (98–100 & no grade < 85)`, countHighest[0], countHighest[1], countHighest[2]]);
    wsData.push([`With High Honors (95–97 & no grade < 85)`, countHigh[0], countHigh[1], countHigh[2]]);
    wsData.push([`With Honors (90–94 & no grade < 85)`, countHonors[0], countHonors[1], countHonors[2]]);
    wsData.push(['TOTAL ENROLLED LEARNERS', males.length, females.length, enriched.length]);

    // Signatures
    wsData.push([]);
    wsData.push([]);
    wsData.push([
      'Prepared by:',
      '',
      '',
      '',
      'Certified Correct:',
      '',
      ''
    ]);
    wsData.push([
      prof.name || 'Class Adviser',
      '',
      '',
      '',
      prof.schoolHead || 'School Principal / Head',
      '',
      ''
    ]);
    wsData.push([
      'Class Adviser',
      '',
      '',
      '',
      'Principal / School Head',
      '',
      ''
    ]);

    const ws = window.XLSX.utils.aoa_to_sheet(wsData);
    ws['!merges'] = merges;

    // Set Column Widths
    const cols = [
      { wch: 6 },  // No
      { wch: 18 }, // LRN
      { wch: 34 }, // Full Name
      { wch: 10 }  // Gender
    ];
    for (let i = 0; i < totalSubjs; i++) {
      cols.push({ wch: 20 });
    }
    cols.push(
      { wch: 18 }, // Gen Avg
      { wch: 14 }, // Failed Subj
      { wch: 18 }, // Action Taken
      { wch: 26 }  // Distinction
    );
    ws['!cols'] = cols;

    window.XLSX.utils.book_append_sheet(wb, ws, 'Consolidated Grades');

    const wbout = window.XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const outBlob = new Blob([wbout], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });

    const cleanSec = (sec.name || 'Section').replace(/[^a-z0-9]/gi, '_');
    const cleanSy = (sec.schoolYear || prof.schoolYear || 'SY').replace(/[^a-z0-9-]/gi, '_');
    const termTag = isFinalRating ? 'Final_Rating' : `Term_${termKey}`;
    const fileName = `DepEd_Consolidated_Grades_${cleanSec}_${termTag}_${cleanSy}.xlsx`;

    this.triggerBlobDownload(outBlob, fileName);
    return fileName;
  }
};
