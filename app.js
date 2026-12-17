/**
 * 做二休二輪班月曆 (E1 / E3 輪替)
 *
 * 基準規則：
 * - 2027-01-01、2027-01-02 為 E1 班上班、E3 班休假
 * - 四日循環 (0,1: E1 上班 / E3 休假；2,3: E1 休假 / E3 上班)
 * - 年分選擇器最多顯示 2 年，基準年從 2026 起算，當年分超過 2026 時自動向後推兩年
 */

const BASE_ANCHOR_YEAR = 2026;
const MAX_YEAR_SPAN = 2;
const MS_PER_DAY = 86_400_000;

/**
 * Verified Taiwan CWA lunar month start dates (初一) from 2025-12-20 through 2028-01-26.
 * Ensures 100% accuracy for 2026–2027 (avoiding ICU off-by-one midnight new moons such as 2027-02-06).
 */
const LUNAR_MONTH_STARTS = [
  ['2025-12-20', 2025, '十一月'],
  ['2026-01-19', 2025, '十二月'],
  ['2026-02-17', 2026, '正月'],
  ['2026-03-19', 2026, '二月'],
  ['2026-04-17', 2026, '三月'],
  ['2026-05-17', 2026, '四月'],
  ['2026-06-15', 2026, '五月'],
  ['2026-07-15', 2026, '六月'],
  ['2026-08-13', 2026, '七月'],
  ['2026-09-12', 2026, '八月'],
  ['2026-10-11', 2026, '九月'],
  ['2026-11-10', 2026, '十月'],
  ['2026-12-09', 2026, '十一月'],
  ['2027-01-08', 2026, '十二月'],
  ['2027-02-06', 2027, '正月'],
  ['2027-03-08', 2027, '二月'],
  ['2027-04-07', 2027, '三月'],
  ['2027-05-06', 2027, '四月'],
  ['2027-06-05', 2027, '五月'],
  ['2027-07-04', 2027, '六月'],
  ['2027-08-02', 2027, '七月'],
  ['2027-09-01', 2027, '八月'],
  ['2027-09-30', 2027, '九月'],
  ['2027-10-29', 2027, '十月'],
  ['2027-11-28', 2027, '十一月'],
  ['2027-12-28', 2027, '十二月'],
  ['2028-01-26', 2028, '正月'],
].map(([iso, lunarYear, monthName]) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { epochDay: Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY), lunarYear, monthName };
});

const LUNAR_DAY_NAMES = [
  '', '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
];

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const ZODIAC_ANIMALS = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];

/**
 * Taiwan official calendar holidays (2026 & 2027 DGPA 辦公日曆表).
 * Saturdays & Sundays are also marked as red calendar rest days automatically.
 */
const OFFICIAL_HOLIDAYS = {
  // 2026 (民國 115 年)
  '2026-01-01': '元旦',
  '2026-02-14': '春節連假',
  '2026-02-15': '小年夜',
  '2026-02-16': '除夕',
  '2026-02-17': '春節初一',
  '2026-02-18': '春節初二',
  '2026-02-19': '春節初三',
  '2026-02-20': '小年夜補假',
  '2026-02-21': '春節連假',
  '2026-02-22': '春節連假',
  '2026-02-27': '和平紀念日補假',
  '2026-02-28': '和平紀念日',
  '2026-04-03': '兒童節補假',
  '2026-04-04': '兒童節',
  '2026-04-05': '清明節',
  '2026-04-06': '清明節補假',
  '2026-05-01': '勞動節',
  '2026-06-19': '端午節',
  '2026-09-25': '中秋節',
  '2026-09-28': '教師節',
  '2026-10-09': '國慶日補假',
  '2026-10-10': '國慶日',
  '2026-10-25': '臺灣光復節',
  '2026-10-26': '光復節補假',
  '2026-12-25': '行憲紀念日',

  // 2027 (民國 116 年)
  '2027-01-01': '元旦',
  '2027-02-04': '小年夜',
  '2027-02-05': '除夕',
  '2027-02-06': '春節初一',
  '2027-02-07': '春節初二',
  '2027-02-08': '春節初三',
  '2027-02-09': '初一補假',
  '2027-02-10': '初二補假',
  '2027-02-28': '和平紀念日',
  '2027-03-01': '和平紀念日補假',
  '2027-04-04': '兒童節',
  '2027-04-05': '清明節',
  '2027-04-06': '兒童節補假',
  '2027-04-30': '勞動節補假',
  '2027-05-01': '勞動節',
  '2027-06-09': '端午節',
  '2027-09-15': '中秋節',
  '2027-09-28': '教師節',
  '2027-10-10': '國慶日',
  '2027-10-11': '國慶日補假',
  '2027-10-25': '臺灣光復節',
  '2027-12-24': '行憲紀念日補假',
  '2027-12-25': '行憲紀念日',
  '2027-12-31': '元旦補假',
};

/** Fixed solar national holidays as fallback for 2028+ when the 2-year window shifts forward. */
const FIXED_SOLAR_HOLIDAYS_TW = {
  '01-01': '元旦',
  '02-28': '和平紀念日',
  '04-04': '兒童節',
  '05-01': '勞動節',
  '09-28': '教師節',
  '10-10': '國慶日',
  '10-25': '臺灣光復節',
  '12-25': '行憲紀念日',
};

/**
 * Japan official national holidays (国民の祝日 2026 & 2027, 内閣府).
 */
const OFFICIAL_HOLIDAYS_JP = {
  // 2026 (令和 8 年)
  '2026-01-01': '元日',
  '2026-01-12': '成人の日',
  '2026-02-11': '建国記念の日',
  '2026-02-23': '天皇誕生日',
  '2026-03-20': '春分の日',
  '2026-04-29': '昭和の日',
  '2026-05-03': '憲法記念日',
  '2026-05-04': 'みどりの日',
  '2026-05-05': 'こどもの日',
  '2026-05-06': '振替休日',
  '2026-07-20': '海の日',
  '2026-08-11': '山の日',
  '2026-09-21': '敬老の日',
  '2026-09-22': '国民の休日',
  '2026-09-23': '秋分の日',
  '2026-10-12': 'スポーツの日',
  '2026-11-03': '文化の日',
  '2026-11-23': '勤労感謝の日',

  // 2027 (令和 9 年)
  '2027-01-01': '元日',
  '2027-01-11': '成人の日',
  '2027-02-11': '建国記念の日',
  '2027-02-23': '天皇誕生日',
  '2027-03-21': '春分の日',
  '2027-03-22': '振替休日',
  '2027-04-29': '昭和の日',
  '2027-05-03': '憲法記念日',
  '2027-05-04': 'みどりの日',
  '2027-05-05': 'こどもの日',
  '2027-07-19': '海の日',
  '2027-08-11': '山の日',
  '2027-09-20': '敬老の日',
  '2027-09-23': '秋分の日',
  '2027-10-11': 'スポーツの日',
  '2027-11-03': '文化の日',
  '2027-11-23': '勤労感謝の日',
};

const FIXED_SOLAR_HOLIDAYS_JP = {
  '01-01': '元日',
  '02-11': '建国記念の日',
  '02-23': '天皇誕生日',
  '04-29': '昭和の日',
  '05-03': '憲法記念日',
  '05-04': 'みどりの日',
  '05-05': 'こどもの日',
  '08-11': '山の日',
  '11-03': '文化の日',
  '11-23': '勤労感謝の日',
};

const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

const hasNativeTemporal =
  typeof globalThis.Temporal?.PlainDate?.from === 'function' &&
  typeof globalThis.Temporal?.PlainYearMonth?.from === 'function' &&
  typeof globalThis.Temporal?.Now?.plainDateISO === 'function';

function getTodayPlainDate() {
  if (hasNativeTemporal) {
    const today = globalThis.Temporal.Now.plainDateISO();
    return { year: today.year, month: today.month, day: today.day };
  }
  const now = new Date();
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  };
}

function toEpochDay(year, month, day) {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

function diffDaysFromAnchor(year, month, day) {
  if (hasNativeTemporal) {
    const anchor = globalThis.Temporal.PlainDate.from({ year: 2027, month: 1, day: 1 });
    const target = globalThis.Temporal.PlainDate.from({ year, month, day });
    return anchor.until(target, { largestUnit: 'day' }).days;
  }
  return toEpochDay(year, month, day) - toEpochDay(2027, 1, 1);
}

function getDayOfWeek(year, month, day) {
  if (hasNativeTemporal) {
    const isoDay = globalThis.Temporal.PlainDate.from({ year, month, day }).dayOfWeek;
    return isoDay === 7 ? 0 : isoDay;
  }
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

function getDaysInMonth(year, month) {
  if (hasNativeTemporal) {
    return globalThis.Temporal.PlainYearMonth.from({ year, month, calendar: 'iso8601' }).daysInMonth;
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function addDays(year, month, day, delta) {
  if (hasNativeTemporal) {
    const d = globalThis.Temporal.PlainDate.from({ year, month, day }).add({ days: delta });
    return { year: d.year, month: d.month, day: d.day };
  }
  const shifted = new Date(Date.UTC(year, month - 1, day + delta));
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function formatDateKey(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Format a lunar year number (e.g. 2026 -> 丙午馬年) from the sexagenary cycle. */
function formatSexagenaryYear(lunarYear) {
  const stem = HEAVENLY_STEMS[((lunarYear - 4) % 10 + 10) % 10];
  const branchIdx = ((lunarYear - 4) % 12 + 12) % 12;
  const branch = EARTHLY_BRANCHES[branchIdx];
  const animal = ZODIAC_ANIMALS[branchIdx];
  return `${stem}${branch}${animal}年`;
}

function normalizeLunarMonthName(rawMonth) {
  return rawMonth.replace('冬月', '十一月').replace('臘月', '十二月');
}

/** Get lunar { lunarYear, monthName, dayName, fullMonthDay, shortLabel } for any Gregorian date. */
export function getLunarDateInfo(year, month, day) {
  const targetEpoch = toEpochDay(year, month, day);
  const firstEntry = LUNAR_MONTH_STARTS[0];
  const lastEntry = LUNAR_MONTH_STARTS[LUNAR_MONTH_STARTS.length - 1];

  if (targetEpoch >= firstEntry.epochDay && targetEpoch < lastEntry.epochDay + 29) {
    let matched = firstEntry;
    for (let i = LUNAR_MONTH_STARTS.length - 1; i >= 0; i -= 1) {
      if (targetEpoch >= LUNAR_MONTH_STARTS[i].epochDay) {
        matched = LUNAR_MONTH_STARTS[i];
        break;
      }
    }
    const lunarDay = targetEpoch - matched.epochDay + 1;
    const dayName = LUNAR_DAY_NAMES[lunarDay] ?? `${lunarDay}`;
    return {
      lunarYear: matched.lunarYear,
      monthName: matched.monthName,
      dayName,
      fullMonthDay: `${matched.monthName}${dayName}`,
      shortLabel: lunarDay === 1 ? matched.monthName : dayName,
    };
  }

  // Fallback for dates outside lookup window via Intl Chinese calendar
  const fmt = new Intl.DateTimeFormat('zh-Hant-TW', {
    calendar: 'chinese',
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const parts = fmt.formatToParts(new Date(Date.UTC(year, month - 1, day, 12)));
  const related = parts.find((p) => p.type === 'relatedYear');
  const monthPart = parts.find((p) => p.type === 'month');
  const dayPart = parts.find((p) => p.type === 'day');

  const lunarYear = related ? Number(related.value) : year;
  const monthName = monthPart ? normalizeLunarMonthName(monthPart.value) : '';
  const lunarDay = dayPart ? Number(dayPart.value) : 1;
  const dayName = LUNAR_DAY_NAMES[lunarDay] ?? `${lunarDay}`;

  return {
    lunarYear,
    monthName,
    dayName,
    fullMonthDay: `${monthName}${dayName}`,
    shortLabel: lunarDay === 1 ? monthName : dayName,
  };
}

/** Get the lunar year number for a given Gregorian date. */
export function getLunarYearNumber(year, month, day) {
  return getLunarDateInfo(year, month, day).lunarYear;
}

/** Get a concise lunar year display string for a calendar month (handles CNY boundary months). */
export function getMonthLunarYearLabel(year, month) {
  const startLunar = getLunarYearNumber(year, month, 1);
  const endLunar = getLunarYearNumber(year, month, getDaysInMonth(year, month));
  if (startLunar === endLunar) {
    return `農曆 ${formatSexagenaryYear(startLunar)}`;
  }
  return `農曆 ${formatSexagenaryYear(startLunar)} → ${formatSexagenaryYear(endLunar)}`;
}

/**
 * Determine shift statuses for both E1 and E3 on a given date.
 * 2027-01-01 (index 0) and 2027-01-02 (index 1) -> E1 上班, E3 休假.
 * 2027-01-03 (index 2) and 2027-01-04 (index 3) -> E1 休假, E3 上班.
 */
export function getShiftStatus(year, month, day) {
  const diff = diffDaysFromAnchor(year, month, day);
  const cycleIndex = ((diff % 4) + 4) % 4;
  const e1Working = cycleIndex < 2;
  return {
    E1: e1Working,
    E3: !e1Working,
    cycleIndex,
  };
}

/** Check whether a date is a normal calendar holiday/weekend (red number) for 'TW' or 'JP'. */
export function getCalendarHolidayInfo(year, month, day, region = 'TW') {
  const dateKey = formatDateKey(year, month, day);
  const dow = getDayOfWeek(year, month, day);
  const isWeekend = dow === 0 || dow === 6;

  let holidayName = null;
  if (region === 'JP') {
    holidayName = OFFICIAL_HOLIDAYS_JP[dateKey] ?? null;
    if (!holidayName && year > 2027) {
      holidayName = FIXED_SOLAR_HOLIDAYS_JP[dateKey.slice(5)] ?? null;
    }
  } else {
    holidayName = OFFICIAL_HOLIDAYS[dateKey] ?? null;
    if (!holidayName && year > 2027) {
      holidayName = FIXED_SOLAR_HOLIDAYS_TW[dateKey.slice(5)] ?? null;
    }
  }

  return {
    isRedDate: isWeekend || Boolean(holidayName),
    isWeekend,
    holidayName,
    weekdayName: WEEKDAY_NAMES[dow],
  };
}

/** Return the earliest selectable month for a given year (current month for current year, else Jan). */
export function getEarliestMonthForYear(year, today) {
  return year === today.year ? today.month : 1;
}

/** Return selectable months [minMonth..12] for a given year. */
export function getSelectableMonths(year, today) {
  const minMonth = getEarliestMonthForYear(year, today);
  return Array.from({ length: 12 - minMonth + 1 }, (_, idx) => minMonth + idx);
}

/** Check whether a (year, month) pair is within the allowed future/current window. */
export function isSelectableYearMonth(year, month, availableYears, today) {
  if (!availableYears.includes(year)) return false;
  return month >= getEarliestMonthForYear(year, today) && month <= 12;
}

/** Compute the 2-year window starting from max(2026, currentYear). */
export function getAvailableYears(currentYear) {
  const startYear = Math.max(BASE_ANCHOR_YEAR, currentYear);
  return Array.from({ length: MAX_YEAR_SPAN }, (_, idx) => startYear + idx);
}

/** Build the 5-week or 6-week grid rows for the given year & month. */
function buildMonthWeeks(year, month) {
  const firstDow = getDayOfWeek(year, month, 1);
  const daysInMonth = getDaysInMonth(year, month);
  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7;

  const cells = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dateObj = addDays(year, month, 1, i - firstDow);
    cells.push({
      ...dateObj,
      isCurrentMonth: dateObj.year === year && dateObj.month === month,
    });
  }

  const weeks = [];
  for (let start = 0; start < cells.length; start += 7) {
    weeks.push(cells.slice(start, start + 7));
  }
  return weeks;
}

function initApp() {
  const today = getTodayPlainDate();
  const availableYears = getAvailableYears(today.year);

  const initialYear = availableYears.includes(today.year) ? today.year : availableYears[0];
  const initialMonth = today.month;

  const state = {
    year: initialYear,
    month: initialMonth,
    shift: 'E1',
    holidayRegion: 'TW',
    selectedDate: { ...today },
    availableYears,
    today,
  };

  const yearSelect = document.getElementById('year-select');
  const monthSelect = document.getElementById('month-select');
  const monthPickerBtn = monthSelect.querySelector('button');
  const todayBtn = document.getElementById('today-btn');
  const jpHolidayBtn = document.getElementById('jp-holiday-btn');
  const holidayLegendLabelEl = document.getElementById('holiday-legend-label');
  const lunarYearBadgeEl = document.getElementById('lunar-year-badge');
  const calendarGrid = document.getElementById('calendar-grid');
  const monthStatsEl = document.getElementById('month-stats');
  const detailContainerEl = document.getElementById('day-detail');
  const shiftRadios = document.querySelectorAll('input[name="shift"]');

  function populateMonthOptions() {
    const months = getSelectableMonths(state.year, state.today);
    if (!months.includes(state.month)) {
      state.month = months[0];
    }
    const monthOptions = months.map((m) => {
      const opt = document.createElement('option');
      opt.value = String(m);
      opt.textContent = `${m} 月`;
      return opt;
    });
    monthSelect.replaceChildren(...(monthPickerBtn ? [monthPickerBtn] : []), ...monthOptions);
    monthSelect.value = String(state.month);
  }

  function populateSelectors() {
    const yearOptions = state.availableYears.map((yr) => {
      const opt = document.createElement('option');
      opt.value = String(yr);
      opt.textContent = `${yr} 年`;
      return opt;
    });
    yearSelect.append(...yearOptions);
    yearSelect.value = String(state.year);

    populateMonthOptions();
  }

  function renderSelectedDetail(targetDate) {
    const { year, month, day } = targetDate;
    const holidayInfo = getCalendarHolidayInfo(year, month, day, state.holidayRegion);
    detailContainerEl.textContent = `${year}年${month}月${day}日 週${holidayInfo.weekdayName}`;
  }

  function renderCalendar() {
    const weeks = buildMonthWeeks(state.year, state.month);
    const otherShift = state.shift === 'E1' ? 'E3' : 'E1';

    lunarYearBadgeEl.textContent = getMonthLunarYearLabel(state.year, state.month);
    holidayLegendLabelEl.textContent =
      state.holidayRegion === 'JP' ? '週六日／日本國定假日' : '週六日／國定假日';

    let workCount = 0;
    let offCount = 0;

    const weekNodes = weeks.map((week) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'calendar-week';
      rowEl.setAttribute('role', 'row');

      const cellNodes = week.map((cell) => {
        const shifts = getShiftStatus(cell.year, cell.month, cell.day);
        const isWork = shifts[state.shift];
        const holidayInfo = getCalendarHolidayInfo(cell.year, cell.month, cell.day, state.holidayRegion);
        const lunarInfo = getLunarDateInfo(cell.year, cell.month, cell.day);

        if (cell.isCurrentMonth) {
          if (isWork) workCount += 1;
          else offCount += 1;
        }

        const isToday =
          cell.year === state.today.year &&
          cell.month === state.today.month &&
          cell.day === state.today.day;

        const isSelected =
          cell.year === state.selectedDate.year &&
          cell.month === state.selectedDate.month &&
          cell.day === state.selectedDate.day;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'gridcell');
        btn.className = [
          'day-cell',
          isWork ? 'is-work' : 'is-off',
          cell.isCurrentMonth ? '' : 'is-outside-month',
          holidayInfo.isRedDate ? 'is-calendar-holiday' : '',
          isToday ? 'is-today' : '',
          isSelected ? 'is-selected' : '',
        ]
          .filter(Boolean)
          .join(' ');

        const statusText = isWork ? '上班' : '休假';
        const otherStatusText = shifts[otherShift] ? '上班' : '休假';
        const holidayAria = holidayInfo.holidayName
          ? `，${holidayInfo.holidayName}`
          : holidayInfo.isWeekend
            ? '，週末紅字休假日'
            : '';

        btn.setAttribute(
          'aria-label',
          `${cell.year}年${cell.month}月${cell.day}日 農曆${lunarInfo.fullMonthDay} 星期${holidayInfo.weekdayName}${holidayAria}，${state.shift}班 ${statusText}，${otherShift}班 ${otherStatusText}`,
        );
        btn.setAttribute('aria-pressed', String(isSelected));

        const topRow = document.createElement('div');
        topRow.className = 'day-cell-top';

        const dayLead = document.createElement('div');
        dayLead.className = 'day-lead';

        const dayNum = document.createElement('span');
        dayNum.className = 'day-number';
        dayNum.textContent = String(cell.day);
        dayLead.append(dayNum);

        if (isToday) {
          const todayTag = document.createElement('span');
          todayTag.className = 'today-dot';
          todayTag.textContent = '今';
          dayLead.append(todayTag);
        }

        const lunarFullEl = document.createElement('span');
        lunarFullEl.className = 'lunar-date lunar-full';
        lunarFullEl.textContent = lunarInfo.fullMonthDay;

        const lunarShortEl = document.createElement('span');
        lunarShortEl.className = 'lunar-date lunar-short';
        lunarShortEl.setAttribute('aria-hidden', 'true');
        lunarShortEl.textContent = lunarInfo.shortLabel;

        topRow.append(dayLead, lunarFullEl, lunarShortEl);
        btn.append(topRow);

        if (holidayInfo.holidayName) {
          const holidayLabel = document.createElement('div');
          holidayLabel.className = 'holiday-name';
          holidayLabel.textContent = holidayInfo.holidayName;
          btn.append(holidayLabel);
        }

        const bottomRow = document.createElement('div');
        bottomRow.className = 'day-cell-bottom';

        const shiftBadge = document.createElement('span');
        shiftBadge.className = 'shift-badge';
        shiftBadge.textContent = statusText;

        const altHint = document.createElement('span');
        altHint.className = 'alt-shift-hint';
        altHint.textContent = `${otherShift}${otherStatusText === '上班' ? '上' : '休'}`;

        bottomRow.append(shiftBadge, altHint);
        btn.append(bottomRow);

        btn.addEventListener('click', () => {
          state.selectedDate = { year: cell.year, month: cell.month, day: cell.day };
          if (
            !cell.isCurrentMonth &&
            isSelectableYearMonth(cell.year, cell.month, state.availableYears, state.today)
          ) {
            state.year = cell.year;
            state.month = cell.month;
            yearSelect.value = String(state.year);
            populateMonthOptions();
          }
          renderAll();
        });

        return btn;
      });

      rowEl.append(...cellNodes);
      return rowEl;
    });

    calendarGrid.replaceChildren(...weekNodes);

    const workPill = document.createElement('span');
    workPill.className = 'stat-pill stat-work';
    workPill.textContent = `${state.shift} 上班 ${workCount} 天`;

    const offPill = document.createElement('span');
    offPill.className = 'stat-pill stat-off';
    offPill.textContent = `${state.shift} 休假 ${offCount} 天`;

    monthStatsEl.replaceChildren(workPill, offPill);
  }

  function renderAll() {
    renderCalendar();
    renderSelectedDetail(state.selectedDate);
  }

  function selectDefaultDayForMonth() {
    if (state.year === state.today.year && state.month === state.today.month) {
      state.selectedDate = { ...state.today };
    } else {
      state.selectedDate = { year: state.year, month: state.month, day: 1 };
    }
  }

  yearSelect.addEventListener('change', () => {
    state.year = Number(yearSelect.value);
    state.month = getEarliestMonthForYear(state.year, state.today);
    populateMonthOptions();
    selectDefaultDayForMonth();
    renderAll();
  });

  monthSelect.addEventListener('change', () => {
    const chosen = Number(monthSelect.value);
    const minMonth = getEarliestMonthForYear(state.year, state.today);
    state.month = Math.max(chosen, minMonth);
    monthSelect.value = String(state.month);
    selectDefaultDayForMonth();
    renderAll();
  });

  for (const radio of shiftRadios) {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        state.shift = radio.value;
        renderAll();
      }
    });
  }

  todayBtn.addEventListener('click', () => {
    state.year = state.availableYears.includes(state.today.year)
      ? state.today.year
      : state.availableYears[0];
    state.month = getEarliestMonthForYear(state.year, state.today);
    state.selectedDate = { ...state.today };
    yearSelect.value = String(state.year);
    populateMonthOptions();
    renderAll();
  });

  jpHolidayBtn.addEventListener('click', () => {
    state.holidayRegion = state.holidayRegion === 'TW' ? 'JP' : 'TW';
    jpHolidayBtn.setAttribute('aria-pressed', String(state.holidayRegion === 'JP'));
    renderAll();
  });

  populateSelectors();
  renderAll();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp, { once: true });
  } else {
    initApp();
  }
}
