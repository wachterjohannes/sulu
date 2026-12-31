const translate = jest.fn<string, [string, (Record<string, any> | null)?]>((key: string) => key);
const setTranslations = jest.fn<void, [Record<string, any>, (string | null)?]>();
const clearTranslations = jest.fn<void, []>();

export {
    clearTranslations,
    setTranslations,
    translate,
};
