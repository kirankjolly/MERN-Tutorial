/**
 * Batch Scheduling Logic:
 * - 3 batches per month
 * - Each batch has 7 days (7 topics)
 * - First batch starts on 1st of the month
 * - No classes on Sundays
 * - 2 days gap between batches
 */

// Topic names for each day
export const topics = [
  'Topic 1',
  'Topic 2',
  'Topic 3',
  'Topic 4',
  'Topic 5',
  'Topic 6',
  'Topic 7'
];

/**
 * Check if a date is Sunday
 */
const isSunday = (date) => {
  return date.getDay() === 0;
};

/**
 * Get next valid date (skip Sundays)
 */
const getNextValidDate = (date) => {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + 1);

  while (isSunday(nextDate)) {
    nextDate.setDate(nextDate.getDate() + 1);
  }

  return nextDate;
};

/**
 * Generate batch schedule for a given month and year
 * Returns array of batches with their dates
 */
export const generateMonthlySchedule = (year, month) => {
  const batches = [];

  // Start from the 1st of the month
  let currentDate = new Date(year, month - 1, 1);

  // If 1st is Sunday, start from next valid date
  if (isSunday(currentDate)) {
    currentDate = getNextValidDate(currentDate);
  }

  // Generate 3 batches
  for (let batchNum = 1; batchNum <= 3; batchNum++) {
    const batch = {
      batchNumber: batchNum,
      days: []
    };

    // Generate 7 days for each batch
    for (let day = 1; day <= 7; day++) {
      // Make sure we're still in the same month
      if (currentDate.getMonth() !== month - 1) {
        break;
      }

      batch.days.push({
        date: new Date(currentDate),
        day: day,
        topic: topics[day - 1],
        dayOfWeek: currentDate.toLocaleDateString('en-US', { weekday: 'short' })
      });

      // Move to next valid date
      currentDate = getNextValidDate(currentDate);
    }

    // Only add batch if it has days
    if (batch.days.length > 0) {
      batches.push(batch);
    }

    // Add 2 days gap after batch (skip Sundays)
    for (let i = 0; i < 2; i++) {
      currentDate = getNextValidDate(currentDate);
    }
  }

  return batches;
};

/**
 * Get all available slots for a specific month
 */
export const getAvailableSlots = (year, month) => {
  const batches = generateMonthlySchedule(year, month);
  const slots = [];

  batches.forEach(batch => {
    batch.days.forEach(day => {
      slots.push({
        date: day.date,
        day: day.day,
        topic: day.topic,
        batch: batch.batchNumber,
        month: month,
        year: year,
        dayOfWeek: day.dayOfWeek
      });
    });
  });

  return slots;
};

/**
 * Check if a specific date is a valid class date
 */
export const isValidClassDate = (date, year, month) => {
  const slots = getAvailableSlots(year, month);
  const dateStr = new Date(date).toISOString().split('T')[0];

  return slots.some(slot => {
    const slotDateStr = new Date(slot.date).toISOString().split('T')[0];
    return slotDateStr === dateStr;
  });
};

/**
 * Get slot details for a specific date
 */
export const getSlotDetails = (date, year, month) => {
  const slots = getAvailableSlots(year, month);
  const dateStr = new Date(date).toISOString().split('T')[0];

  return slots.find(slot => {
    const slotDateStr = new Date(slot.date).toISOString().split('T')[0];
    return slotDateStr === dateStr;
  });
};
