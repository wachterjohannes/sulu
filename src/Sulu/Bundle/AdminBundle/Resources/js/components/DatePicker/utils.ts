/** The constructor of "Date" adds 1900 to the years from 0 to 99. */
export const createDate = (year: number, month: number, day: number): Date => {
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month, day);

    return date;
};

/** Uses the last day of the resulting month if it is shorter. */
export const addMonths = (date: Date, amount: number): Date => {
    const result = new Date(date);
    result.setDate(1);
    result.setMonth(result.getMonth() + amount);
    const lastDay = createDate(result.getFullYear(), result.getMonth() + 1, 0).getDate();
    result.setDate(Math.min(date.getDate(), lastDay));

    return result;
};
