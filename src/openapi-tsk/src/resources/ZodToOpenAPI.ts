import { ClassProperty, PropTypeEnum, PropFormatEnum, OpenAPISchema } from "./types";
import type * as core from "zod/v4/core";

export class ZodToOpenAPI {
  private static applyStringFormat(target: ClassProperty, format: string | undefined): void {
    if (format === "email") target.format = PropFormatEnum.EMAIL;
    else if (format === "url") target.format = PropFormatEnum.URI;
    else if (format === "uuid") target.format = PropFormatEnum.UUID;
  }

  private static convertString(def: core.$ZodStringDef): ClassProperty {
    const stringSchema: ClassProperty = { type: PropTypeEnum.STRING };

    // Top-level format schemas (z.email(), z.uuid(), z.url()) carry the format on the schema def itself;
    // the cast is safe because $ZodStringFormatDef extends $ZodStringDef.
    this.applyStringFormat(stringSchema, (def as core.$ZodStringFormatDef).format);

    for (const check of def.checks ?? []) {
      const checkDef = check._zod.def;
      // Each cast below is narrowed by the `check` discriminant of $ZodCheckDef.
      if (checkDef.check === "min_length") {
        stringSchema.minLength = (checkDef as core.$ZodCheckMinLengthDef).minimum;
      } else if (checkDef.check === "max_length") {
        stringSchema.maxLength = (checkDef as core.$ZodCheckMaxLengthDef).maximum;
      } else if (checkDef.check === "string_format") {
        const formatDef = checkDef as core.$ZodCheckStringFormatDef;
        if (formatDef.format === "regex" && formatDef.pattern) {
          stringSchema.pattern = formatDef.pattern.source;
        } else {
          this.applyStringFormat(stringSchema, formatDef.format);
        }
      }
    }

    return stringSchema;
  }

  private static convertNumber(def: core.$ZodNumberDef): ClassProperty {
    const numberSchema: ClassProperty = { type: PropTypeEnum.NUMBER };

    // Top-level z.int() carries format "safeint" on the schema def itself;
    // the implicit safe-integer bounds are not emitted, only the integer type.
    if ((def as core.$ZodNumberFormatDef).format === "safeint") {
      numberSchema.type = PropTypeEnum.INTEGER;
    }

    for (const check of def.checks ?? []) {
      const checkDef = check._zod.def;
      // Each cast below is narrowed by the `check` discriminant of $ZodCheckDef.
      if (checkDef.check === "greater_than") {
        const greaterThan = checkDef as core.$ZodCheckGreaterThanDef;
        numberSchema.minimum = Number(greaterThan.value);
        if (!greaterThan.inclusive) numberSchema.exclusiveMinimum = true;
      } else if (checkDef.check === "less_than") {
        const lessThan = checkDef as core.$ZodCheckLessThanDef;
        numberSchema.maximum = Number(lessThan.value);
        if (!lessThan.inclusive) numberSchema.exclusiveMaximum = true;
      } else if (
        checkDef.check === "number_format" &&
        (checkDef as core.$ZodCheckNumberFormatDef).format === "safeint"
      ) {
        numberSchema.type = PropTypeEnum.INTEGER;
      }
    }

    return numberSchema;
  }

  private static convertArray(def: core.$ZodArrayDef): ClassProperty {
    const arraySchema: ClassProperty = {
      type: PropTypeEnum.ARRAY,
      items: this.convert(def.element),
    };

    for (const check of def.checks ?? []) {
      const checkDef = check._zod.def;
      // Each cast below is narrowed by the `check` discriminant of $ZodCheckDef.
      if (checkDef.check === "min_length") {
        arraySchema.minItems = (checkDef as core.$ZodCheckMinLengthDef).minimum;
      } else if (checkDef.check === "max_length") {
        arraySchema.maxItems = (checkDef as core.$ZodCheckMaxLengthDef).maximum;
      } else if (checkDef.check === "length_equals") {
        const length = (checkDef as core.$ZodCheckLengthEqualsDef).length;
        arraySchema.minItems = length;
        arraySchema.maxItems = length;
      }
    }

    return arraySchema;
  }

  private static convertEnum(schema: core.$ZodType): ClassProperty {
    // $ZodEnumInternals.values is a Set of the enum own values; TypeScript numeric enum
    // reverse mappings are already filtered out (unlike Object.values(def.entries)).
    const values = [...(schema as core.$ZodEnum)._zod.values].filter(
      (value): value is string | number =>
        typeof value === "string" || typeof value === "number",
    );
    const first = values[0];

    return {
      type: typeof first === "number" ? PropTypeEnum.NUMBER : PropTypeEnum.STRING,
      enum: values,
    };
  }

  private static convertLiteral(def: core.$ZodLiteralDef<core.util.Literal>): ClassProperty {
    const values = def.values.filter(
      (value): value is string | number | boolean | null =>
        value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean",
    );
    const first = def.values[0];
    const type =
      first === null
        ? PropTypeEnum.NULL
        : typeof first === "string"
          ? PropTypeEnum.STRING
          : typeof first === "number"
            ? PropTypeEnum.NUMBER
            : typeof first === "boolean"
              ? PropTypeEnum.BOOLEAN
              : PropTypeEnum.UNKNOWN;

    return { type, enum: values };
  }

  private static convert(schema: core.$ZodType): ClassProperty {
    const def = schema?._zod?.def;
    if (!def) {
      throw new Error("Zod Schema is undefined or null");
    }

    switch (def.type) {
      case "string":
        // Narrowed by the `type` discriminant of $ZodTypeDef.
        return this.convertString(def as core.$ZodStringDef);
      case "number":
        return this.convertNumber(def as core.$ZodNumberDef);
      case "boolean":
        return { type: PropTypeEnum.BOOLEAN };
      case "array":
        return this.convertArray(def as core.$ZodArrayDef);
      case "enum":
        return this.convertEnum(schema);
      case "literal":
        return this.convertLiteral(def as core.$ZodLiteralDef<core.util.Literal>);
      case "optional":
        return this.convert((def as core.$ZodOptionalDef).innerType);
      case "nullable": {
        const nullableSchema = this.convert((def as core.$ZodNullableDef).innerType);
        return { ...nullableSchema, nullable: true };
      }
      case "date":
        return { type: PropTypeEnum.STRING, format: PropFormatEnum.DATE_TIME };
      case "default":
        return this.convert((def as core.$ZodDefaultDef).innerType);
      default:
        console.error(`(openapi-tsk) Unsupported Zod type: ${schema.constructor.name}`);
        return { type: PropTypeEnum.UNKNOWN };
    }
  }

  static transform(zodSchema: core.$ZodObject): OpenAPISchema {
    const shape = zodSchema?._zod?.def?.shape;
    if (!shape) {
      throw new Error(
        "ZodToOpenAPI only accepts ZodObject as input. Please provide a valid ZodObject.",
      );
    }

    const properties: Record<string, ClassProperty> = {};
    const required: string[] = [];

    for (const [key, value] of Object.entries(shape)) {
      const propertySchema = this.convert(value);
      const wrapperType = value._zod.def.type;

      if (wrapperType === "optional" || wrapperType === "nullable" || wrapperType === "default") {
        propertySchema.required = false;
      } else {
        propertySchema.required = true;
        required.push(key);
      }
      properties[key] = propertySchema;
    }

    return {
      type: PropTypeEnum.OBJECT,
      properties,
      ...(required.length > 0 && { required }),
    };
  }
}
