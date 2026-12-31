export type MessageType = {
    collapsed: boolean,
    command?: string,
    displayActions?: boolean,
    expert?: string,
    text: string,
    title?: string,
    type: 'text_line' | 'text_area' | 'text_editor',
};

export type RequestErrorType = {
    messageKey: string | null | undefined,
    prompt: string,
    title: string | null | undefined,
};

export type ExpertType = {
    description?: string,
    name: string,
    options: {
        predefinedPrompts?: Array<{
            icon?: string | null | undefined,
            name: string,
            prompt: string,
        }>,
    },
    uuid: string,
};
