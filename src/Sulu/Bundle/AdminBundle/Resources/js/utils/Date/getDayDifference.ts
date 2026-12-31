const getDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;

/**
 * Number of calendar days between two dates, e.g. 1 if the date is on the day after the reference.
 */
export default function getDayDifference(date: Date, reference: Date = new Date()): number {
    return getDay(date) - getDay(reference);
}
