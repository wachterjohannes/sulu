const translate = jest.fn<[string, Record<string, any> | null | undefined], string>((key: string) => key);
const setTranslations = jest.fn<[Record<string, any>, string | null | undefined], void>();
const clearTranslations = jest.fn<[], void>();

export {
    clearTranslations,
    setTranslations,
    translate,
};
