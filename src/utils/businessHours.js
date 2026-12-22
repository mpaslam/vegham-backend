const DAYS_OF_WEEK = [
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
      'sunday',
];

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const isPlainObject = (value) =>
      Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const toMinutes = (timeStr) => {
      const [hours, minutes] = timeStr.split(':').map(Number);
      return hours * 60 + minutes;
};

const getDefaultBusinessHours = () => ({
      monday: { isOpen: true, openTime: '09:00', closeTime: '21:00' },
      tuesday: { isOpen: true, openTime: '09:00', closeTime: '21:00' },
      wednesday: { isOpen: true, openTime: '09:00', closeTime: '21:00' },
      thursday: { isOpen: true, openTime: '09:00', closeTime: '21:00' },
      friday: { isOpen: true, openTime: '09:00', closeTime: '21:00' },
      saturday: { isOpen: true, openTime: '09:00', closeTime: '21:00' },
      sunday: { isOpen: false, openTime: null, closeTime: null },
});

/**
 * Validate a single day's schedule object.
 * Returns { error } on invalid input, or { value } with normalized fields.
 */
const validateDaySchedule = (day, schedule) => {
      if (!isPlainObject(schedule)) {
            return { error: `Business hours for ${day} must be an object` };
      }

      if (typeof schedule.isOpen !== 'boolean') {
            return { error: `isOpen for ${day} must be a boolean` };
      }

      if (!schedule.isOpen) {
            const openTime = schedule.openTime === undefined || schedule.openTime === ''
                  ? null
                  : schedule.openTime;
            const closeTime = schedule.closeTime === undefined || schedule.closeTime === ''
                  ? null
                  : schedule.closeTime;

            if (openTime !== null && (typeof openTime !== 'string' || !TIME_24H_REGEX.test(openTime))) {
                  return { error: `openTime for ${day} must be in 24-hour HH:mm format or null` };
            }

            if (closeTime !== null && (typeof closeTime !== 'string' || !TIME_24H_REGEX.test(closeTime))) {
                  return { error: `closeTime for ${day} must be in 24-hour HH:mm format or null` };
            }

            return {
                  value: {
                        isOpen: false,
                        openTime: null,
                        closeTime: null,
                  },
            };
      }

      if (typeof schedule.openTime !== 'string' || !TIME_24H_REGEX.test(schedule.openTime)) {
            return { error: `openTime for ${day} must be in 24-hour HH:mm format` };
      }

      if (typeof schedule.closeTime !== 'string' || !TIME_24H_REGEX.test(schedule.closeTime)) {
            return { error: `closeTime for ${day} must be in 24-hour HH:mm format` };
      }

      if (toMinutes(schedule.closeTime) <= toMinutes(schedule.openTime)) {
            return { error: `closeTime for ${day} must be later than openTime` };
      }

      return {
            value: {
                  isOpen: true,
                  openTime: schedule.openTime,
                  closeTime: schedule.closeTime,
            },
      };
};

/**
 * Validate incoming businessHours and merge with existingHours (or defaults).
 */
const validateAndMergeBusinessHours = (input, existingHours = null) => {
      if (!isPlainObject(input)) {
            return { error: 'businessHours must be an object' };
      }

      const keys = Object.keys(input);
      if (keys.length === 0) {
            return { error: 'businessHours must include at least one day' };
      }

      for (const key of keys) {
            if (!DAYS_OF_WEEK.includes(key)) {
                  return { error: `Invalid day in businessHours: ${key}` };
            }
      }

      const defaults = getDefaultBusinessHours();
      const base = isPlainObject(existingHours) ? existingHours : {};
      const merged = {};

      for (const day of DAYS_OF_WEEK) {
            if (Object.prototype.hasOwnProperty.call(input, day)) {
                  const result = validateDaySchedule(day, input[day]);
                  if (result.error) {
                        return { error: result.error };
                  }
                  merged[day] = result.value;
            } else if (base[day]) {
                  merged[day] = {
                        isOpen: Boolean(base[day].isOpen),
                        openTime: base[day].openTime ?? null,
                        closeTime: base[day].closeTime ?? null,
                  };
            } else {
                  merged[day] = defaults[day];
            }
      }

      return { businessHours: merged };
};

module.exports = {
      DAYS_OF_WEEK,
      TIME_24H_REGEX,
      getDefaultBusinessHours,
      validateAndMergeBusinessHours,
};
