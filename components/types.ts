export type SampleValue = string | number | boolean | null;

export interface Field {
    id: string;
    name: string;
    /** The datatype chosen from the dropdown (an id in utils/datatypes.ts),
     * or "" until one is. */
    datatype: string;
    /** What the service stores: string, number or boolean. Follows datatype. */
    type: string;
    /** This column's value in each sample record, in record order. */
    samples: SampleValue[];
}

export type Fields = Array<Field>;

export interface ColumnErrors {
    name?: string;
    type?: string;
}

/** Valid columns and their sample records, ready to send to the service. */
export interface MockApiDraft {
    columns: { title: string; type: string }[];
    /** Keyed by snake_case key, without an id. */
    records: Record<string, SampleValue>[];
}

/** What an owner can change after generating. */
export interface MockApiSettings {
    name: string;
    allowed_domains: string[];
}

/** A Mock API as the service returns it. */
export interface MockApi extends MockApiSettings {
    id: string;
    api_key: string;
    columns: { title: string; key: string; type: string }[];
    record_count: number;
    created_at: string;
}

export enum ValueTypes {
    Name = "NAME",
    Type = "TYPE",
    RemoveField = "REMOVE_FIELD",
}

export interface ApiGeneratorComponentProps {
    fields: Fields;
    /** In the same order as fields. */
    errors?: ColumnErrors[];
    fieldHandlerFn?(handlerType: ValueTypes, value: string, id?: string): void;
}

export interface GithubAuthBtnProps {
    isLogin: boolean;
}

export interface QuotesProps {
    quote: string;
}

export interface AuthFields {
    fullName: string;
    email: string;
    password: string;
}

export enum AuthField {
    FullName = "FULLNAME",
    Email = "EMAIL",
    Password = "PASSWORD"
}

export interface VerifyMailModal {
    isModalOpen: boolean;
    email: string;
}

export interface PasswordResetPanelProps {
    title: string;
    description: string;
    children: React.ReactNode;
}

export interface ResetPasswordFormProps {
    tokenHash: string;
}
