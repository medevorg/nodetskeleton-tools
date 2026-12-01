import { z } from "zod";
import { ZodToOpenAPI } from "../src/resources/ZodToOpenAPI";
import { TypeDescriber } from "../src/resources/TypeDescriber";
import { SchemasStore } from "../src/resources/SchemasStore";
import { ParameterIn, UrlParamDescriber } from "../src/resources/IApiDocGenerator";
import { PropTypeEnum } from "../src/resources/types";

enum GenreEnum {
  MALE = "male",
  FEMALE = "female",
}

enum UserTypeEnum {
  ADMIN = "admin",
  BASIC = "basic",
}

enum NumericLevelEnum {
  LOW = 0,
  HIGH = 1,
}

describe("ZodToOpenAPI", () => {
  it("should convert strings with length constraints using minLength and maxLength", () => {
    const zodSchema = z.object({
      uid: z.string().min(1),
      firstName: z.string().min(2).max(50),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        uid: { type: "string", required: true, minLength: 1 },
        firstName: { type: "string", required: true, minLength: 2, maxLength: 50 },
      },
      required: ["uid", "firstName"],
    });
  });

  it("should convert string formats email, url and uuid", () => {
    const zodSchema = z.object({
      email: z.string().email(),
      website: z.string().url(),
      identifier: z.string().uuid(),
      topLevelEmail: z.email(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        email: { type: "string", required: true, format: "email" },
        website: { type: "string", required: true, format: "uri" },
        identifier: { type: "string", required: true, format: "uuid" },
        topLevelEmail: { type: "string", required: true, format: "email" },
      },
      required: ["email", "website", "identifier", "topLevelEmail"],
    });
  });

  it("should convert string regex to pattern", () => {
    const zodSchema = z.object({
      subdomain: z.string().regex(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/, { message: "x" }),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        subdomain: {
          type: "string",
          required: true,
          pattern: "^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$",
        },
      },
      required: ["subdomain"],
    });
  });

  it("should convert numbers with inclusive constraints", () => {
    const zodSchema = z.object({
      age: z.number().min(18).max(99),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        age: { type: "number", minimum: 18, maximum: 99, required: true },
      },
      required: ["age"],
    });
  });

  it("should convert numbers with exclusive constraints", () => {
    const zodSchema = z.object({
      score: z.number().gt(0).lt(10),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        score: {
          type: "number",
          minimum: 0,
          maximum: 10,
          exclusiveMinimum: true,
          exclusiveMaximum: true,
          required: true,
        },
      },
      required: ["score"],
    });
  });

  it("should convert int numbers to integer type", () => {
    const zodSchema = z.object({
      id: z.number().int().min(1).max(2147483647),
      topLevelInt: z.int(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        id: { type: "integer", minimum: 1, maximum: 2147483647, required: true },
        topLevelInt: { type: "integer", required: true },
      },
      required: ["id", "topLevelInt"],
    });
  });

  it("should convert booleans", () => {
    const zodSchema = z.object({
      disabled: z.boolean(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        disabled: { type: "boolean", required: true },
      },
      required: ["disabled"],
    });
  });

  it("should convert arrays with item conversion", () => {
    const zodSchema = z.object({
      tags: z.array(z.string()),
      scores: z.array(z.number().int()),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        tags: { type: "array", items: { type: "string" }, required: true },
        scores: { type: "array", items: { type: "integer" }, required: true },
      },
      required: ["tags", "scores"],
    });
  });

  it("should convert array length constraints to minItems and maxItems", () => {
    const zodSchema = z.object({
      withMin: z.array(z.string()).min(1),
      withMax: z.array(z.string()).max(5),
      withExact: z.array(z.string()).length(3),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        withMin: { type: "array", items: { type: "string" }, minItems: 1, required: true },
        withMax: { type: "array", items: { type: "string" }, maxItems: 5, required: true },
        withExact: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3, required: true },
      },
      required: ["withMin", "withMax", "withExact"],
    });
  });

  it("should convert string enums with their options", () => {
    const zodSchema = z.object({
      status: z.enum(["active", "inactive"]),
      genre: z.enum(GenreEnum),
      genreNative: z.nativeEnum(GenreEnum),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        status: { type: "string", enum: ["active", "inactive"], required: true },
        genre: { type: "string", enum: ["male", "female"], required: true },
        genreNative: { type: "string", enum: ["male", "female"], required: true },
      },
      required: ["status", "genre", "genreNative"],
    });
  });

  it("should convert numeric enums without reverse mappings", () => {
    const zodSchema = z.object({
      level: z.nativeEnum(NumericLevelEnum),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        level: { type: "number", enum: [0, 1], required: true },
      },
      required: ["level"],
    });
  });

  it("should convert literals including multi-value literals", () => {
    const zodSchema = z.object({
      fixed: z.literal("fixed"),
      multi: z.literal(["a", "b"]),
      num: z.literal(42),
      nil: z.literal(null),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        fixed: { type: "string", enum: ["fixed"], required: true },
        multi: { type: "string", enum: ["a", "b"], required: true },
        num: { type: "number", enum: [42], required: true },
        nil: { type: "null", enum: [null], required: true },
      },
      required: ["fixed", "multi", "num", "nil"],
    });
  });

  it("should mark optional fields as not required", () => {
    const zodSchema = z.object({
      uid: z.string().min(1),
      lastName: z.string().optional(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        uid: { type: "string", required: true, minLength: 1 },
        lastName: { type: "string", required: false },
      },
      required: ["uid"],
    });
  });

  it("should mark nullable fields as nullable and not required", () => {
    const zodSchema = z.object({
      nullableField: z.string().nullable(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        nullableField: { type: "string", nullable: true, required: false },
      },
    });
  });

  it("should mark fields with default as not required", () => {
    const zodSchema = z.object({
      role: z.string().default("user"),
      uid: z.string(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        role: { type: "string", required: false },
        uid: { type: "string", required: true },
      },
      required: ["uid"],
    });
  });

  it("should convert dates to string with date-time format", () => {
    const zodSchema = z.object({
      createdAt: z.date(),
      updatedAt: z.date().optional(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        createdAt: { type: "string", format: "date-time", required: true },
        updatedAt: { type: "string", format: "date-time", required: false },
      },
      required: ["createdAt"],
    });
  });

  it("should return unknown for unsupported Zod types", () => {
    const zodSchema = z.object({
      unsupported: z.unknown(),
    });

    const transformed = ZodToOpenAPI.transform(zodSchema);

    expect(transformed).toEqual({
      type: PropTypeEnum.OBJECT,
      properties: { unsupported: { type: "unknown", required: true } },
      required: ["unsupported"],
    });
  });

  it("should handle complex schemas with mixed types", () => {
    const zodSchema = z.object({
      uid: z.string().min(1),
      firstName: z.string().min(2),
      lastName: z.string().optional(),
      email: z.string().email(),
      status: z.enum(["active", "inactive"]),
      age: z.number().min(18),
      isVerified: z.boolean(),
      metadata: z.array(z.string()),
      nullableField: z.string().nullable(),
    });

    const openAPISchema = ZodToOpenAPI.transform(zodSchema);

    expect(openAPISchema).toEqual({
      type: "object",
      properties: {
        uid: { type: "string", minLength: 1, required: true },
        firstName: { type: "string", minLength: 2, required: true },
        lastName: { type: "string", required: false },
        email: { type: "string", format: "email", required: true },
        status: { type: "string", enum: ["active", "inactive"], required: true },
        age: { type: "number", minimum: 18, required: true },
        isVerified: { type: "boolean", required: true },
        metadata: { type: "array", items: { type: "string" }, required: true },
        nullableField: { type: "string", nullable: true, required: false },
      },
      required: ["uid", "firstName", "email", "status", "age", "isVerified", "metadata"],
    });
  });
});

describe("TypeDescriber.describeZodObject", () => {
  beforeEach(() => {
    SchemasStore.dispose();
  });

  it("should describe a Zod object schema as an OpenAPI schema", () => {
    const zodSchema = z.object({
      name: z.string().min(1),
      userName: z.string().optional(),
      email: z.string().email(),
    });

    const openAPISchema = TypeDescriber.describeZodObject("User", zodSchema, PropTypeEnum.OBJECT);

    expect(openAPISchema).toBeInstanceOf(TypeDescriber);
    expect(openAPISchema.type).toBe(PropTypeEnum.OBJECT);
    expect(openAPISchema.schema.name).toBe("User");
    expect(openAPISchema.schema.type).toBe(PropTypeEnum.OBJECT);
    expect(openAPISchema.schema.properties).toEqual({
      name: { type: "string", minLength: 1, nullable: false },
      userName: { type: "string", nullable: false },
      email: { type: "string", nullable: false, format: "email" },
    });
  });

  it("should keep enum, items, zero minimum, minLength and pattern in the schemas store", () => {
    const zodSchema = z.object({
      name: z.string().min(1).max(255),
      genre: z.nativeEnum(GenreEnum),
      userType: z.nativeEnum(UserTypeEnum).optional(),
      fields: z.array(z.enum(["id", "name"])).min(1).optional(),
      subdomain: z.string().regex(/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/, { message: "x" }),
      age: z.number().min(0).max(120),
    });

    TypeDescriber.describeZodObject("UserDto", zodSchema);

    const stored = SchemasStore.get();
    expect(stored.UserDto).toBeDefined();
    expect(stored.UserDto.properties.genre.enum).toEqual(["male", "female"]);
    expect(stored.UserDto.properties.userType.enum).toEqual(["admin", "basic"]);
    expect(stored.UserDto.properties.fields.items).toEqual({
      type: "string",
      enum: ["id", "name"],
    });
    expect(stored.UserDto.properties.fields.minItems).toBe(1);
    expect(stored.UserDto.properties.subdomain.pattern).toBe("^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$");
    expect(stored.UserDto.properties.age.minimum).toBe(0);
    expect(stored.UserDto.properties.age.maximum).toBe(120);
    expect(stored.UserDto.properties.name.minLength).toBe(1);
    expect(stored.UserDto.properties.name.maxLength).toBe(255);
    expect(stored.UserDto.required).toEqual(["name", "genre", "subdomain", "age"]);
  });
});

describe("TypeDescriber.describeUrlParam", () => {
  const createParam = (paramIn: ParameterIn, required?: boolean): UrlParamDescriber => {
    const param: UrlParamDescriber = {
      name: "limit",
      in: paramIn,
      description: "Limit results",
      schema: { type: PropTypeEnum.NUMBER },
    };
    if (required !== undefined) param.required = required;

    return param;
  };

  it("should require a path parameter when required is omitted", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.PATH));

    expect(param.required).toBe(true);
  });

  it("should require a path parameter even when required is false", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.PATH, false));

    expect(param.required).toBe(true);
  });

  it("should not require a query parameter when required is omitted", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.QUERY));

    expect(param.required).toBe(false);
  });

  it("should keep an explicitly required query parameter as required", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.QUERY, true));

    expect(param.required).toBe(true);
  });

  it("should keep an explicitly optional query parameter as optional", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.QUERY, false));

    expect(param.required).toBe(false);
  });

  it("should not require a header parameter when required is omitted", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.HEADER));

    expect(param.required).toBe(false);
  });

  it("should default allowEmptyValue and deprecated to false", () => {
    const param = TypeDescriber.describeUrlParam(createParam(ParameterIn.QUERY));

    expect(param.allowEmptyValue).toBe(false);
    expect(param.deprecated).toBe(false);
  });
});
