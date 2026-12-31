export type Condition = {
    condition: Record<string, any>,
    type: string | null | undefined,
};

export type Rule = {
    conditions: Array<Condition>,
    frequency: number,
    title: string,
};

export type RuleType = {
    name: string,
    type: {
        name: string,
        options: Record<string, any>,
    },
};

export type RuleTypes = {[key: string]: RuleType};

export type RuleTypeProps = {
    onChange: (value: Record<string, any>) => void,
    options: Record<string, any>,
    value: Record<string, any>,
};
