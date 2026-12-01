export { ZodObject } from "zod";

export enum PropTypeEnum {
  STRING = "string",
  NUMBER = "number",
  INTEGER = "integer",
  BOOLEAN = "boolean",
  OBJECT = "object",
  ARRAY = "array",
  DATE = "date",
  NULL = "null",
  UNDEFINED = "undefined",
  PRIMITIVE = "primitive",
  UNKNOWN = "unknown",
}

export enum PropFormatEnum {
  INT_64 = "int64",
  INT_32 = "int32",
  FLOAT = "float",
  DATE_TIME = "date-time",
  DATE = "date",
  TIME = "time",
  EMAIL = "email",
  URI = "uri",
  UUID = "uuid",
  PASSWORD = "password",
  TEXT = "text",
  BASE64 = "base64",
}

export type ClassProperty = {
  type: PropTypeEnum;
  format?: PropFormatEnum;
  nullable?: boolean;
  readonly?: boolean;
  required?: boolean;
  minimum?: number;
  maximum?: number;
  exclusiveMinimum?: boolean;
  exclusiveMaximum?: boolean;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  pattern?: string;
  items?: ClassProperty;
  enum?: (string | number | boolean | null)[];
  $ref?: string;
};

export type OpenAPISchema = {
  type: PropTypeEnum;
  format?: PropFormatEnum;
  properties: Record<string, ClassProperty>;
  items?: ClassProperty;
  required?: string[];
  enum?: string[];
};
